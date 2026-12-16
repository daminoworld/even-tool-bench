/** Read-only Codex app-server connection adapted from AIGlassesHackathon. */
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'

export interface CodexSettings {
  command: string
  model: string
  effort: string
  instructions: string
}

/** 이만큼 아무 글자도 오지 않으면 포기한다. */
const SILENCE_MS = 15_000
/** 준비 요청에는 금방 답해야 한다. 답이 없으면 Codex가 멈춘 것이라 새로 켠다. */
const REPLY_MS = 10_000

/** Codex가 답을 주지 못한 것. 답은 왔는데 글이 틀린 것과 가려야 한다. */
export class CodexError extends Error {}

const DISABLED = [
  'apps', 'browser_use', 'browser_use_external', 'code_mode_host', 'computer_use', 'goals', 'hooks', 'image_generation',
  'in_app_browser', 'mentions_v2', 'multi_agent', 'plugins', 'remote_plugin', 'shell_snapshot', 'shell_tool',
]

interface Message {
  id?: number
  method?: string
  result?: unknown
  error?: { message?: string }
  params?: Record<string, unknown>
}

export class Codex {
  private readonly child: ChildProcessWithoutNullStreams
  private readonly pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>()
  private readonly listeners = new Set<(message: Message) => void>()
  private nextId = 0
  readonly ready: Promise<void>
  closed = false
  private readonly cwd = mkdtempSync(join(tmpdir(), 'drink-guide-'))
  private readonly settings: CodexSettings

  constructor(settings: CodexSettings) {
    this.settings = settings
    const flags = DISABLED.flatMap((name) => ['--disable', name])
    this.child = spawn(settings.command, ['app-server', ...flags, '-c', 'mcp_servers={}'], { cwd: this.cwd })
    this.child.stderr.resume()
    // 꺼진 프로그램에 쓰면 나는 오류. 잡지 않으면 개발 서버까지 꺼진다.
    this.child.stdin.on('error', () => this.fail('Codex 연결이 끊겼어요'))
    this.child.on('error', () => this.fail('Codex CLI를 켜지 못했어요'))
    this.child.on('close', () => {
      this.fail('Codex 연결이 끊겼어요')
      rmSync(this.cwd, { recursive: true, force: true })
    })
    createInterface({ input: this.child.stdout }).on('line', (line) => this.receive(line))
    this.ready = this.call('initialize', { clientInfo: { name: 'drink-guide', title: 'Drink Guide', version: '0.1.0' } }).then(() => {
      this.child.stdin.write(`${JSON.stringify({ method: 'initialized' })}\n`)
    })
    this.ready.catch(() => {})
  }

  private fail(reason: string) {
    this.closed = true
    for (const { reject } of this.pending.values()) reject(new CodexError(reason))
    this.pending.clear()
    for (const listener of this.listeners) listener({ method: 'closed' })
  }

  private receive(line: string) {
    let message: Message
    try {
      message = JSON.parse(line) as Message
    } catch {
      return
    }
    const waiting = message.id !== undefined && !message.method ? this.pending.get(message.id) : undefined
    if (waiting) {
      this.pending.delete(message.id!)
      if (message.error) waiting.reject(new CodexError(message.error.message ?? 'Codex 오류'))
      else waiting.resolve(message.result)
      return
    }
    for (const listener of this.listeners) listener(message)
  }

  private call(method: string, params: unknown): Promise<unknown> {
    const id = ++this.nextId
    if (this.closed) return Promise.reject(new CodexError('Codex 연결이 끊겼어요'))
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => this.close('Codex가 멈춰서 새로 켜요'), REPLY_MS)
      this.pending.set(id, {
        resolve: (value) => (clearTimeout(timer), resolve(value)),
        reject: (error) => (clearTimeout(timer), reject(error)),
      })
      this.child.stdin.write(`${JSON.stringify({ id, method, params })}\n`)
    })
  }

  async ask(prompt: string, outputSchema: unknown, images: string[] = []): Promise<unknown> {
    await this.ready
    const { thread } = (await this.call('thread/start', {
      model: this.settings.model,
      cwd: this.cwd,
      approvalPolicy: 'never',
      sandbox: 'read-only',
      ephemeral: true,
      baseInstructions: this.settings.instructions,
    })) as { thread: { id: string } }

    let answer = ''
    let stop = () => {}
    const finished = new Promise<void>((resolve, reject) => {
      const giveUp = () => reject(new CodexError('시간이 너무 오래 걸렸어요'))
      let timer = setTimeout(giveUp, SILENCE_MS)
      const listener = ({ method, params }: Message) => {
        if (method === 'closed') reject(new CodexError('Codex 연결이 끊겼어요'))
        if (params?.threadId !== thread.id) return
        if (method === 'item/agentMessage/delta') {
          answer += String(params.delta ?? '')
          clearTimeout(timer)
          timer = setTimeout(giveUp, SILENCE_MS)
        }
        if (method === 'turn/completed') {
          const turn = params.turn as { status?: string; error?: { message?: string } }
          if (turn.status === 'completed') resolve()
          else reject(new CodexError(turn.error?.message?.slice(0, 160) ?? 'Codex가 답하지 못했어요'))
        }
      }
      this.listeners.add(listener)
      stop = () => {
        clearTimeout(timer)
        this.listeners.delete(listener)
      }
    })
    finished.catch(() => {})
    let turnId: string | undefined
    try {
      const started = (await this.call('turn/start', {
        threadId: thread.id,
        input: [{ type: 'text', text: prompt, text_elements: [] }, ...images.map(url => ({ type: 'image', url }))],
        effort: this.settings.effort,
        summary: 'none',
        outputSchema,
      })) as { turn?: { id: string } }
      turnId = started.turn?.id
      await finished
      return JSON.parse(answer)
    } catch (error) {
      // 포기한 질문이 뒤에서 계속 돌면 다음 질문까지 막힌다.
      if (turnId) this.call('turn/interrupt', { threadId: thread.id, turnId }).catch(() => {})
      throw error
    } finally {
      stop()
    }
  }

  close(reason = 'Codex를 껐어요') {
    this.fail(reason)
    this.child.kill()
  }
}
