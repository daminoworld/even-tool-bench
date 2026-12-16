import * as sdk from '@evenrealities/even_hub_sdk'
import {draw} from './draw.js'
const $=id=>document.getElementById(id)
const headers={'X-Bench-Device':window.benchKey}
function report(stage){
  $('status').textContent=stage
  fetch('/report',{headers:{...headers,'X-Stage':encodeURIComponent(stage)}}).catch(()=>{})
}
let current,bridge,lastTap=-1000
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
function layout(graphics){
  const textObject=['BENCH · G2','작업대 연결 중','지시를 기다려 주세요'].map((content,i)=>new sdk.TextContainerProperty({
    containerID:i+1,containerName:['title','detail','nav'][i],content,
    xPosition:8,yPosition:[2,189,241][i],width:560,height:[39,48,44][i],
    paddingLength:1,borderWidth:0,textColor:i===2?2:4,isEventCapture:i===0?1:0
  }))
  const imageObject=graphics?[0,1].map(i=>new sdk.ImageContainerProperty({
    containerID:i+4,containerName:'tile'+i,xPosition:8+280*i,yPosition:42,width:280,height:144
  })):[]
  return {containerTotalNum:textObject.length+imageObject.length,textObject,imageObject}
}
async function run(){
  report('웹 실행 · Even 브리지 대기')
  bridge=await sdk.waitForEvenAppBridge()
  report('브리지 연결 · 첫 화면 요청')
  const result=await bridge.createStartUpPageContainer(new sdk.CreateStartUpPageContainer(layout(false)))
  if(result!==0&&!await bridge.rebuildPageContainer(new sdk.RebuildPageContainer(layout(false))))throw Error('첫 화면 생성 실패 '+result)
  report('첫 텍스트 화면 연결됨')
  bridge.onEvenHubEvent(e=>{
    const input=e.textEvent??e.sysEvent
    if(!input||!current||performance.now()-lastTap<420)return
    const type=input.eventType??0
    if(type!==0&&type!==3)return
    lastTap=performance.now()
    const {source,target,mode}=current.card
    fetch('/tap',{method:'POST',headers,body:JSON.stringify({action:type===3?'back':'tap',mode,source,target})}).catch(()=>report('탭 전송 실패'))
  })
  let graphics=false
  try{graphics=await bridge.rebuildPageContainer(new sdk.RebuildPageContainer(layout(true)))}catch{}
  let previous={},lastImage='',lastReport=''
  while(true){
    try{
      const response=await fetch('/state',{headers,cache:'no-store'})
      if(!response.ok)throw Error('관리자 서버 연결 대기')
      current=await response.json()
      const {title,detail,nav,card}=current
      $('title').textContent=title
      $('detail').textContent=detail
      const canvas=document.querySelector('canvas')
      draw(canvas,current,true)
      for(const [i,name] of ['title','detail','nav'].entries()){
        const content=current[name]
        if(previous[name]===content)continue
        const ok=await bridge.textContainerUpgrade(new sdk.TextContainerUpgrade({containerID:i+1,containerName:name,content,contentOffset:0,contentLength:content.length}))
        if(!ok)throw Error('텍스트 전송 실패')
      }
      previous={title,detail,nav}
      const signature=JSON.stringify(card)
      if(graphics&&signature!==lastImage){
        for(let i=0;i<2;i++){
          const tile=document.createElement('canvas')
          tile.width=280
          tile.height=144
          tile.getContext('2d').drawImage(canvas,-i*280,0)
          const imageData=Array.from(atob(tile.toDataURL().split(',')[1]),ch=>ch.charCodeAt(0))
          const result=await bridge.updateImageRawData(new sdk.ImageRawDataUpdate({containerID:i+4,containerName:'tile'+i,imageData}))
          if(result!==sdk.ImageRawDataUpdateResult.success){graphics=false;break}
        }
        lastImage=signature
      }
      const stage=(graphics?'G2 도식 전송 성공 · ':'G2 텍스트 전송 성공 · ')+title
      if(lastReport!==stage){report(stage);lastReport=stage}
    }catch(e){
      if(lastReport!==e.message){report(e.message);lastReport=e.message}
    }
    await pause(160)
  }
}
run().catch(e=>report('오류 · '+e.message))
