import http from 'node:http'
import https from 'node:https'
import {spawn,execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs'
import {networkInterfaces,tmpdir,homedir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import qr from 'qrcode'
import {guide,parseCommand} from './guide.js'

const root=fileURLToPath(new URL('.',import.meta.url))
const python=root+'.vision/bin/python'
if(!existsSync(python))throw Error('counter/.vision/bin/python을 찾을 수 없어요. counter/README.md에 따라 Python 환경을 설정하세요.')
const worker=spawn(python,['detect.py'],{cwd:root,stdio:['pipe','pipe','inherit']})
const key=randomBytes(18).toString('hex')
const ip=process.env.DRINK_IP||Object.values(networkInterfaces()).flat().find(a=>a.family==='IPv4'&&!a.internal&&!a.address.startsWith('169.254.'))?.address||'127.0.0.1'
const phone='https://'+ip+':5201/camera?key='+key
const hudKey=randomBytes(18).toString('hex')
const hudCode=await qr.toDataURL('http://'+ip+':5200/hud?key='+hudKey,{width:400})
const code=await qr.toDataURL(phone,{width:300})
const tmp=mkdtempSync(tmpdir()+'/counter-')
let tls
try{
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN='+ip,'-addext','subjectAltName=IP:'+ip+',DNS:localhost','-keyout',tmp+'/key','-out',tmp+'/cert'],{stdio:'ignore'})
  tls={key:readFileSync(tmp+'/key'),cert:readFileSync(tmp+'/cert')}
}finally{rmSync(tmp,{recursive:true,force:true})}

let ready=false,pending,watchdog,preview,recent=[],epoch=0
const clients=new Set()
const diagnostics={frames:0,benches:0,lastFrame:null,events:[]}
function logCamera(event){
  diagnostics.events.push({time:new Date().toISOString(),event,frames:diagnostics.frames})
  if(diagnostics.events.length>40)diagnostics.events.shift()
}
const state={bench:false,objects:[],phase:'idle',command:null,picked:null,source:'대기',ms:0}
function publish(){
  const data='data: '+JSON.stringify({...state,...guide(state),ready})+'\n\n'
  for(const res of clients)res.write(data)
}
function clear(cameraNotice=""){
  epoch++
  clearTimeout(watchdog)
  recent=[]
  preview=null
  Object.assign(state,{objects:[],bench:false,source:'대기',ms:0,rawPreview:false,cameraNotice})
  publish()
}
function failed(){
  ready=false
  pending?.reject(Error('인식기 연결 오류'))
  pending=null
  clear()
}
worker.on('error',failed)
worker.on('close',failed)
worker.stdin.on('error',failed)
process.on('exit',()=>worker.kill())
const lines=createInterface({input:worker.stdout})
lines.on('line',line=>{
  if(line==='READY'){ready=true;publish();return}
  if(!pending||!line.startsWith('{'))return
  const request=pending
  pending=null
  try{request.resolve(JSON.parse(line))}catch(e){request.reject(e)}
})

async function analyze(image,source){
  if(!ready||pending) throw Error('인식기 준비 중')
  const live=source==='실시간'
  if(!live && state.source==='실시간') throw Error('촬영을 중지한 뒤 사진을 선택하세요.')
  if(state.source!==source) {
    const switching=state.source!=='대기'
    if(switching) Object.assign(state,{command:null,phase:'idle',picked:null})
    clear()
  }
  const ticket=epoch
  const start=Date.now()
  const result=await new Promise((resolve,reject)=>{
    pending={resolve,reject}
    worker.stdin.write(image.toString('base64')+'\n')
  })
  if(ticket!==epoch)return
  if(result.error)throw Error('사진을 읽을 수 없어요.')
  state.source=source
  state.ms=Date.now()-start
  state.bench=Boolean(result.preview)
  state.rawPreview=live&&!state.bench
  preview=state.rawPreview?image.toString('base64'):result.preview
  state.objects=result.objects
  if(!live || !state.bench) recent=[]
  else {
    // Confirm each cell independently, allowing a single dropped detection.
    const now=Date.now()
    recent=recent.filter(frame=>now-frame.time<450).slice(-2)
    recent.push({time:now,objects:result.objects})
    const votes=new Map()
    for(const frame of recent){
      for(const obj of frame.objects){
        const key=obj.cell+obj.kind
        votes.set(key,{obj,count:1+(votes.get(key)?.count||0)})
      }
    }
    state.objects=[...votes.values()].filter(v=>v.count>=2)
      .map(v=>v.obj).sort((a,b)=>a.cell.localeCompare(b.cell))
  }
  if(state.command && state.phase==='pick' && !state.command.target &&
     state.objects.filter(o=>o.kind==='cup').length>1) state.command.choose=true
  if(live){
    clearTimeout(watchdog)
    if(!diagnostics.lastFrame||Date.now()-diagnostics.lastFrame>3000)logCamera('receiving')
    diagnostics.lastFrame=Date.now()
    diagnostics.frames++
    if(state.bench)diagnostics.benches++
    watchdog=setTimeout(()=>{
      logCamera('timeout')
      clear('3초간 영상이 없어요. 휴대폰에서 카메라 페이지를 다시 열어 주세요.')
    },3000)
  }
  publish()
}

function control(body){
  if(body.action==='cancel'){
    Object.assign(state,{command:null,picked:null,phase:'idle'})
  }else if(body.action==='command'){
    const command=parseCommand(String(body.text).trim().slice(0,140))
    if(!command) throw Error('예시처럼 커피와 컵을 지정하세요. 좌표는 A1~B4입니다.')
    command.choose=!command.target && state.objects.filter(o=>o.kind==='cup').length>1
    Object.assign(state,{command,picked:null,phase:'pick'})
  }else if(body.action==='choose' && state.command){
    if(!state.objects.some(o=>o.cell===body.cell&&o.kind==='cup'))throw Error('컵 위치를 다시 확인하세요.')
    state.command.target=body.cell
  }else if(body.action==='back'){
    if(state.phase==='pick' && state.command?.second) state.command.second=false
    state.phase=state.command?'pick':'idle'
    state.picked=null
  }else if(body.action==='tap'){
    const {card}=guide(state)
    if(body.mode!==card.mode||body.source!==card.source||body.target!==card.target) return
    if(card.mode==='pick'){
      state.picked=card.source
      state.command.target=card.target
      state.phase='pour'
    }else if(card.mode==='pour'){
      if(state.command.mix && !state.command.second){
        state.command.second=true
        state.phase='pick'
        state.picked=null
      }else state.phase='done'
    }
  }
  publish()
}
const files=['index.html','app.js','style.css','draw.js','guide.js']
async function handle(req,res){
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  const url=new URL(req.url,'http://localhost')
  const path=url.pathname.slice(1)
  const admin=req.socket.remoteAddress==='127.0.0.1'
  const device=url.searchParams.get('key')===hudKey
  const camera=url.searchParams.get('key')===key
  if(!admin && !device && !camera && !files.includes(path) && !['bridge.js','sdk.js'].includes(path)) return res.writeHead(403).end()
  if(path==='camera-log'&&admin)return res.end(JSON.stringify({...diagnostics,ready,source:state.source,ms:state.ms,objects:state.objects}))
  if(path==='config'&&admin)return res.end(JSON.stringify({ip,code,hudCode}))
  if(path==='events'&&(admin||device)){
    res.writeHead(200,{'Content-Type':'text/event-stream'})
    clients.add(res)
    res.on('close',()=>clients.delete(res))
    publish()
    return
  }
  if(path==='preview'&&admin){
    if(!preview)return res.writeHead(204).end()
    return res.writeHead(200,{'Content-Type':'image/jpeg'}).end(Buffer.from(preview,'base64'))
  }
  if(req.method==='POST' && req.headers['x-counter']==='1'){
    let size=0
    const chunks=[]
    for await(const chunk of req){
      size+=chunk.length
      if(size>650000)return res.writeHead(413).end()
      chunks.push(chunk)
    }
    const body=Buffer.concat(chunks)
    if(path==='frame'&&(camera||admin)){
      try{await analyze(body,'실시간')}catch(e){logCamera('frame-error');throw e}
    }else if(path==='camera-event'&&(camera||admin)){
      const event=body.toString()
      if(['opened','hidden','muted','unmuted','ended','stalled','camera-error'].includes(event))logCamera(event)
    }else if(path==='stop'&&(camera||admin)){
      logCamera('stopped')
      if(state.source==='실시간'||pending)clear('휴대폰에서 촬영을 중지했어요.')
    }
    else if(path==='control'&&(admin||device)){
      const action=JSON.parse(body.toString())
      if(!admin && !['tap','back'].includes(action.action))return res.writeHead(403).end()
      control(action)
    }
    else if(admin&&/^(433[456]|434[012])$/.test(path)){
      const file=homedir()+'/Downloads/'+(path.startsWith('434')?'dummylab/':'')+'IMG_'+path+'.HEIC'
      if(!existsSync(file))throw Error('Downloads에 해당 HEIC 사진이 없어요.')
      const dir=mkdtempSync(tmpdir()+'/desk-')
      try{
        execFileSync('sips',['-Z','640','-s','format','jpeg',file,'--out',dir+'/desk.jpg'])
        await analyze(readFileSync(dir+'/desk.jpg'),'사진 '+path)
      }finally{rmSync(dir,{recursive:true,force:true})}
    }else return res.writeHead(403).end()
    return res.end('ok')
  }
  let name=path
  if(path==='camera'||(path==='hud'&&device)||(admin&&['','hud'].includes(path)))name='index.html'
  const extras={'bridge.js':'../bench/bridge.js','sdk.js':'../node_modules/@evenrealities/even_hub_sdk/dist/index.js'}
  if(!files.includes(name)&&!Object.hasOwn(extras,name))return res.writeHead(404).end()
  res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html; charset=utf-8')
  res.end(readFileSync(root+(extras[name]||name)))
}
const serve=(req,res)=>handle(req,res).catch(e=>res.writeHead(400).end(e.message))
http.createServer(serve).listen(5200,'0.0.0.0')
https.createServer(tls,serve).listen(5201,'0.0.0.0')
console.log('Coffee bench http://127.0.0.1:5200/ · phone '+ip)
