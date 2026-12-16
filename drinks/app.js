import {draw} from './draw.js'
import {guide} from './menu.js'

const $ = selector=>document.querySelector(selector)
const hud = location.pathname==='/hud'
let key = new URLSearchParams(location.search).get('key')
if(!key && ['localhost','127.0.0.1'].includes(location.hostname)){
  const connection = await (await fetch('/connect')).json()
  key=connection.token
  document.querySelectorAll('figure img').forEach((img,i)=>img.src=connection.codes[i])
  $('#codes').hidden=hud
  $('#network').textContent='같은 Wi-Fi에서 연결하세요. 카메라용 임시 인증서 주소는 '+connection.ip+':5193 입니다.'
}
if(hud){
  $('#devices').hidden=true
  $('#controls').hidden=true
}
let state,sendHud,frames=[],connected=false
const events=new EventSource('/events?key='+key)
events.onerror=()=>{
  connected=false
  $('#status').textContent='연결 끊김 · QR을 확인하세요'
}
events.onmessage=event=>{
  const next=JSON.parse(event.data)
  if(state?.version!==next.version) frames=[]
  state=next
  connected=true
  render()
}
function render(){
  const {step,answer,view,note,pouring}=state
  const {labels,title,detail}=guide(state)
  const name=labels[step]
  const urgent=note.startsWith('다른 음료')
  const action=urgent?'잠시 멈추세요 · 음료 확인':pouring?'병을 내려놓으세요':title
  const heading=(step===3?'완료':(step+1)+' / 3  ·  '+name)
  $('#stage').textContent=heading
  $('#title').textContent=action
  $('#detail').textContent=answer||detail
  const time=state.scene?.observedAt
  const status=time?note+' · '+new Date(time).toTimeString().slice(0,8)+' 기준':note
  $('#status').textContent=status
  $('#steps').replaceChildren(...labels.map((label,i)=>{
    const item=document.createElement('span')
    item.textContent=label
    item.className=i===step?'active':i<step?'done':''
    return item
  }))
  $('#back').disabled=step===0
  $('#next').disabled=step===3||Boolean(state.scene?.preview)
  $('#next').textContent=step===0?'배치 확인':'직접 완료 확인'
  draw($('#scene'),state,hud)
  sendHud?.({step,view,scene:state.scene,top:(step===3?'완료':(step+1)+' / 3')+'   '+action,bottom:answer||detail,foot:status})
}
async function post(data,version=state?.version){
  if(!connected) throw Error('연결을 확인하세요')
  const result=await fetch('/input?key='+key,{method:'POST',body:JSON.stringify({...data,version})})
  if(!result.ok) throw Error('전송 실패 · QR을 확인하세요')
}
function command(action){
  post({action}).catch(e=>$('#message').textContent=e.message)
}
for(const action of ['hint','reset','back','next']) $('#'+action).onclick=()=>command(action)
async function ask(question){
  if(!question.trim()) return
  $('#message').textContent='질문 중 · '+question
  try {
    await post({question,image:frames.length?strip(frames.slice(-1)):undefined})
    $('#message').textContent=question
  } catch(e){ $('#message').textContent=e.message }
}
$('form').onsubmit=e=>{
  e.preventDefault()
  ask($('#question').value)
  $('#question').value=''
}
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
$('#mic').onclick=()=>{
  if(!Recognition) {
    $('#message').textContent='음성 인식을 지원하지 않는 브라우저예요. 질문을 입력하세요.'
    return
  }
  const speech=new Recognition()
  speech.lang='ko-KR'
  speech.onresult=e=>ask(e.results[0][0].transcript)
  speech.onerror=()=>$('#message').textContent='마이크 권한을 확인하거나 질문을 입력하세요.'
  speech.onend=()=>$('#mic').textContent='마이크로 질문'
  speech.start()
  $('#mic').textContent='듣고 있어요…'
}
function strip(images){
  const canvas=document.createElement('canvas')
  canvas.width=images[0].width*images.length
  canvas.height=images[0].height
  const ctx=canvas.getContext('2d')
  images.forEach((frame,i)=>ctx.drawImage(frame,i*frame.width,0))
  return canvas.toDataURL('image/jpeg',.75)
}
const video=$('video')
let timer,working=false,lastSent=0,lastDetail=-Infinity
function stop(){
  if(video.srcObject && connected){
    fetch('/input?key='+key,{method:'POST',keepalive:true,body:JSON.stringify({version:state.version,action:'stop'})}).catch(()=>{})
  }
  clearInterval(timer)
  video.srcObject?.getTracks().forEach(track=>track.stop())
  video.srcObject=null
  video.classList.remove('on')
  frames=[]
  $('#start').textContent='카메라 켜기'
  $('#feedback').textContent='촬영 중지'
}
function luminance(frame){
  const w=frame.width,h=frame.height
  const pixels=frame.getContext('2d').getImageData(0,0,w,h).data
  let gray=''
  for(let i=0;i<pixels.length;i+=4){
    gray+=String.fromCharCode((pixels[i]*77+pixels[i+1]*150+pixels[i+2]*29)>>8)
  }
  return {w,h,gray:btoa(gray)}
}
function capture(){
  if(!connected || !video.videoWidth || state.step===3) return
  const frame=document.createElement('canvas')
  const scale=360/Math.max(video.videoWidth,video.videoHeight)
  frame.width=Math.round(video.videoWidth*scale)
  frame.height=Math.round(video.videoHeight*scale)
  frame.getContext('2d').drawImage(video,0,0,frame.width,frame.height)
  if(frames.length && (frames[0].width!==frame.width||frames[0].height!==frame.height)) frames=[]
  const now=performance.now()
  if(now-lastSent<400 && frames.length) frames.pop()
  else lastSent=now
  frames.push(frame)
  if(frames.length>5) frames.shift()
  if(working) return
  working=true
  const data={action:'live',image:strip([frame])}
  if((!state.scene?.local || state.scene.preview) && now-lastDetail>1600){
    lastDetail=now
    data.frame=luminance(frame)
    if(frames.length>1) data.history=strip(frames.slice(0,-1))
  }
  post(data).then(()=>{
    if(video.srcObject) $('#feedback').textContent='프레임 왕복 '+Math.round(performance.now()-now)+' ms'
  }).catch(e=>$('#feedback').textContent=e.message).finally(()=>working=false)
}
$('#start').onclick=async()=>{
  if(video.srcObject) return stop()
  try {
    video.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
    video.classList.add('on')
    await video.play()
    $('#start').textContent='촬영 중지'
    timer=setInterval(capture,150)
  } catch {
    stop()
    $('#feedback').textContent='카메라 권한과 HTTPS 연결을 확인하세요.'
  }
}
window.addEventListener('pagehide',stop)

if(hud) initHud().catch(()=>$('#status').textContent='Even 앱 연결을 확인하세요')
async function initHud(){
  const sdk=await import('/sdk.js')
  const bridge=await sdk.waitForEvenAppBridge()
  const boxes=[['top',4,43],['bottom',197,46],['foot',246,40]]
  const layout={
    containerTotalNum:5,
    textObject:boxes.map(([name,y,h],i)=>new sdk.TextContainerProperty({
      containerID:i+1,containerName:name,xPosition:8,yPosition:y,width:560,height:h,
      paddingLength:2,borderWidth:0,textColor:i===2?2:4,content:' ',isEventCapture:i===0?1:0
    })),
    imageObject:[0,1].map(i=>new sdk.ImageContainerProperty({
      containerID:i+4,containerName:'tile'+i,xPosition:8+280*i,yPosition:49,width:280,height:144
    }))
  }
  const result=await bridge.createStartUpPageContainer(new sdk.CreateStartUpPageContainer(layout))
  if(result!==0 && !await bridge.rebuildPageContainer(new sdk.RebuildPageContainer(layout))) throw Error('HUD')
  let pending,busy=false,last={},lastTap=-1000,lastImage='',imageTime=0
  bridge.onEvenHubEvent(e=>{
    const event=e.textEvent??e.sysEvent
    if(!event || performance.now()-lastTap<450) return
    lastTap=performance.now()
    if(event.eventType===3) bridge.shutDownPageContainer(1)
    else if((event.eventType??0)===0) command('hint')
  })
  sendHud=async snapshot=>{
    pending=snapshot
    if(busy) return
    busy=true
    try{
      while(pending){
        const current=pending
        pending=null
        for(const [i,[name]] of boxes.entries()){
          if(last[name]===current[name]) continue
          const content=current[name]
          const ok=await bridge.textContainerUpgrade(new sdk.TextContainerUpgrade({
            containerID:i+1,containerName:name,content,contentOffset:0,contentLength:content.length
          }))
          if(!ok) throw Error('text')
        }
        const key=JSON.stringify([current.step,current.view,current.scene?.objects.map(o=>[
          o.id,o.name,o.points.map(([x,y])=>[Math.round(x/6),Math.round(y/6)])
        ])])
        const changed=last.step!==current.step||last.view!==current.view||Boolean(current.scene)!==Boolean(last.scene)
        if(changed || (key!==lastImage && performance.now()-imageTime>=450)){
          const started=performance.now()
          const canvas=document.createElement('canvas')
          canvas.width=560
          canvas.height=144
          draw(canvas,current,true)
          for(let i=0;i<2;i++){
            const tile=document.createElement('canvas')
            tile.width=280
            tile.height=144
            tile.getContext('2d').drawImage(canvas,-i*280,0)
            const imageData=Array.from(atob(tile.toDataURL().split(',')[1]),ch=>ch.charCodeAt(0))
            const uploaded=await bridge.updateImageRawData(new sdk.ImageRawDataUpdate({containerID:i+4,containerName:'tile'+i,imageData}))
            if(uploaded!==sdk.ImageRawDataUpdateResult.success) throw Error(uploaded)
          }
          imageTime=performance.now()
          post({action:'hud',ok:true,count:current.scene?.objects.length||0,ms:Math.round(imageTime-started)}).catch(()=>{})
          lastImage=key
        }
        last=current
      }
    }catch(e){last={};lastImage='';post({action:'hud',ok:false}).catch(()=>{});$('#status').textContent='HUD 갱신 오류';console.error(e)}
    finally{busy=false}
  }
  if(state) render()
}
