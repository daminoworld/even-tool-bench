import http from 'node:http'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {setTimeout as pause} from 'node:timers/promises'
import qr from 'qrcode'


const base='http://127.0.0.1:5200'
const {ip}=await (await fetch(base+'/config')).json()
const url='http://'+ip+':5202/'
const key=randomBytes(18).toString('hex')
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const script=read('device-client.js')
  .replace("import * as sdk from '@evenrealities/even_hub_sdk'",()=>`const sdk={};(function(exports){${read('../node_modules/@evenrealities/even_hub_sdk/dist/index.cjs')}
})(sdk)`)
  .replace("import {draw} from './draw.js'",()=>read('draw.js').replace('export function draw','function draw'))
const html=`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{background:#101610;color:#c4ff98;font:18px system-ui;padding:16px}canvas{width:100%}p{color:white}</style>
<h2>BENCH · G2</h2><p id="status">글래스 연결 준비</p>
<h3 id="title"></h3><canvas width="560" height="144"></canvas><p id="detail"></p>
<script>window.benchKey=${JSON.stringify(key)};window.onerror=function(){document.getElementById('status').textContent='스크립트 오류'}</script>
<script>${script}</script></html>`
const image=await qr.toDataURL(url,{width:440})
let status='Even 앱에서 QR을 스캔하세요.'
const page=`<!doctype html><meta charset=utf-8><title>G2 연결</title><style>body{text-align:center;font:20px system-ui;background:#101610;color:white}img{width:min(400px,70vw)}p{color:#c4ff98}</style><h2>Even Hub · Scan QR</h2><img src="${image}"><p id="s"></p><a style="color:white" href="${base}" target="_blank">관리자 화면 열기</a><script>setInterval(async()=>document.querySelector('#s').textContent=await(await fetch('/status')).text(),600)</script>`
function report(stage){
  status=new Date().toLocaleTimeString('ko-KR')+' · '+stage
  console.log(status)
}
let latest
async function relay(){
  for(;;){
    try{
      const source=await fetch(base+'/events')
      const stream=source.body.pipeThrough(new TextDecoderStream())
      let buffer=''
      for await(const chunk of stream){
        buffer+=chunk
        while(buffer.includes('\n\n')){
          const end=buffer.indexOf('\n\n')
          latest=buffer.slice(6,end)
          buffer=buffer.slice(end+2)
        }
      }
    }catch{}
    latest=null
    await pause(800)
  }
}
relay()
async function handle(req,res){
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type','text/html; charset=utf-8')
  const local=req.socket.remoteAddress==='127.0.0.1'
  if(req.url==='/qr'&&local)return res.end(page)
  if(req.url==='/status'&&local)return res.end(status)
  if(req.url==='/'){
    report('페이지 요청 도착')
    return res.end(html)
  }
  if(req.headers['x-bench-device']!==key)return res.writeHead(403).end()
  if(req.url==='/report'){
    const stage=decodeURIComponent(req.headers['x-stage']||'').slice(0,90)
    report(stage)
    return res.end()
  }
  if(req.url==='/state'){
    if(!latest)return res.writeHead(503).end()
    res.setHeader('Content-Type','application/json')
    return res.end(latest)
  }
  if(req.url==='/tap'){
    let body=''
    for await(const chunk of req){
      body+=chunk
      if(body.length>800)return res.writeHead(413).end()
    }
    const data=JSON.parse(body)
    if(!['tap','back'].includes(data.action))return res.writeHead(400).end()
    await fetch(base+'/control',{method:'POST',headers:{'X-Counter':'1'},body})
    return res.end()
  }
  res.writeHead(404).end()
}
http.createServer((req,res)=>handle(req,res).catch(()=>res.writeHead(503).end())).listen(5202,'0.0.0.0')
console.log('http://127.0.0.1:5202/qr')
