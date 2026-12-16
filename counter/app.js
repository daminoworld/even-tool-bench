import {draw} from './draw.js'
const $=selector=>document.querySelector(selector)
const status=message=>$('#status').textContent=message
const error=message=>$('#error').textContent=message
const camera=location.pathname==='/camera'
const hud=location.pathname==='/hud'
async function post(path,body,signal){
  const r=await fetch('/'+path+location.search,{method:'POST',headers:{'X-Counter':'1'},body,signal})
  if(r.status===403)throw Error('관리자 화면의 새 QR을 스캔하세요.')
  if(!r.ok)throw Error(await r.text()||'연결을 확인하세요.')
  error('')
}
if(camera){
  $('article').hidden=false
  const video=$('video')
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('2d')
  let active=false,opening=false,flight,wake,streamId=0,lastTime=-1,lastMove=0
  const button=$('#start')
  function report(event){
    fetch('/camera-event'+location.search,{method:'POST',headers:{'X-Counter':'1'},body:event,keepalive:true}).catch(()=>{})
  }
  async function preventSleep(){
    if(!active||document.hidden||!navigator.wakeLock||wake&&!wake.released)return
    try{
      wake=await navigator.wakeLock.request('screen')
      if(!active)wake.release()
    }catch{}
  }
  function release(){
    streamId++
    flight?.abort()
    flight=null
    video.srcObject?.getTracks().forEach(t=>t.stop())
    video.srcObject=null
    lastTime=-1
  }
  function stop(){
    active=false
    release()
    wake?.release()
    wake=null
    status('촬영 대기')
    button.textContent='카메라 켜기'
    post('stop').catch(()=>{})
  }
  async function openCamera(){
    if(opening||!active||document.hidden)return
    opening=true
    release()
    const id=streamId
    status('카메라 연결 중')
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
      if(id!==streamId||document.hidden){
        stream.getTracks().forEach(t=>t.stop())
        return
      }
      video.srcObject=stream
      lastMove=performance.now()
      const track=stream.getVideoTracks()[0]
      track.onmute=()=>report('muted')
      track.onunmute=()=>report('unmuted')
      track.onended=()=>report('ended')
      video.play().catch(()=>{})
      preventSleep()
      report('opened')
    }catch(e){
      if(id!==streamId)return
      report('camera-error')
      if(e.name==='NotAllowedError'||e.name==='NotFoundError')stop()
      error('카메라를 열 수 없어요. Safari 카메라 권한과 다른 앱의 카메라 사용 여부를 확인하세요.')
      lastMove=performance.now()
    }finally{opening=false}
  }
  async function capture(){
    if(!active||document.hidden||opening||flight)return
    const start=performance.now()
    const track=video.srcObject?.getVideoTracks()[0]
    if(!track||track.readyState==='ended'||track.muted||video.paused||video.readyState<2||!video.videoWidth||video.currentTime===lastTime){
      if(video.paused&&track)video.play().catch(()=>{})
      if(start-lastMove>3000){
        report('stalled')
        openCamera()
      }
      return
    }
    lastTime=video.currentTime
    lastMove=start
    const ctrl=new AbortController()
    flight=ctrl
    const timeout=setTimeout(()=>ctrl.abort(),2200)
    try{
      const scale=640/Math.max(video.videoWidth,video.videoHeight)
      canvas.width=Math.round(video.videoWidth*scale)
      canvas.height=Math.round(video.videoHeight*scale)
      context.drawImage(video,0,0,canvas.width,canvas.height)
      const jpeg=await new Promise((resolve,reject)=>{
        ctrl.signal.onabort=()=>reject(Error('전송 시간 초과'))
        canvas.toBlob(resolve,'image/jpeg',.88)
      })
      if(!jpeg)throw Error('영상 변환 실패')
      await post('frame',jpeg,ctrl.signal)
      if(flight===ctrl)status('연결됨 · '+Math.round(performance.now()-start)+' ms')
    }catch(e){
      if(flight===ctrl){
        status('전송 재시도 중')
        error(ctrl.signal.aborted?'응답 지연 · 자동 재시도 중':e.message)
      }
    }finally{
      clearTimeout(timeout)
      if(flight===ctrl)flight=null
    }
  }
  status('촬영 대기')
  button.onclick=()=>{
    if(active)return stop()
    active=true
    button.textContent='촬영 중지'
    openCamera()
  }
  setInterval(capture,110)
  function visibility(){
    if(!active)return
    if(document.hidden){
      report('hidden')
      release()
      status('카메라 일시 정지')
    }else if(!video.srcObject)openCamera()
  }
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pageshow',visibility)
  window.addEventListener('pagehide',()=>{if(active)release()})
}else{
  $('main').hidden=false
  let state,sendHud,loading=false,latest=0
  const control=(action,extra={})=>{
    const {source,target,mode}=state.card
    return post('control',JSON.stringify({action,source,target,mode,...extra})).catch(e=>error(e.message))
  }
  if(!hud){
  const config=await(await fetch('/config')).json()
  $('#qr').src=config.code
  $('#ip').textContent=config.ip+':5201 · 임시 HTTPS 인증서'
  $('#hudqr').src=config.hudCode
  }else{
    $('main section').hidden=true
    $('form').hidden=true
    $('#cancel').hidden=true
    $('#choices').hidden=true
    const {connect}=await import('/bridge.js')
    connect(control,status,draw).then(send=>{sendHud=send;if(state)sendHud(state)}).catch(()=>status('G2 연결 오류'))
  }
  function photo(){
    const img=$('#desk')
    const visible=state.bench||state.rawPreview
    $('#empty').hidden=visible
    img.hidden=!visible
    if(!visible){
      if(state.cameraNotice){
        $('#empty').textContent=state.cameraNotice
        return
      }
      $('#empty').textContent=state.source==='대기'?'카메라를 연결하거나 사진을 선택하세요.':'손잡이와 네 모서리를 확인하세요.'
      return
    }
    latest++
    if(loading)return
    loading=true
    const id=latest
    img.onload=img.onerror=()=>{
      loading=false
      if(id!==latest)photo()
    }
    img.src='/preview?v='+Date.now()
  }
  const xs=[0,105,240,380,500],ys=[0,136,280]
  function grid(){
    const overlay=$('#overlay')
    overlay.replaceChildren()
    if(!state.bench)return
    for(let i=0;i<8;i++){
      const x=i%4,y=Math.floor(i/4)
      const cell=(y?'B':'A')+(x+1)
      const tile=document.createElement('span')
      tile.textContent=cell
      Object.assign(tile.style,{left:xs[x]/5+'%',top:ys[y]/2.8+'%',width:(xs[x+1]-xs[x])/5+'%',height:(ys[y+1]-ys[y])/2.8+'%'})
      const labels=state.objects.filter(o=>o.cell===cell).map(o=>o.kind==='cup'?'컵':o.kind==='cider'?'사이다':'커피병')
      if(labels.length){
        const tag=document.createElement('b')
        tag.textContent=labels.join(' · ')
        tile.className='found'
        tile.append(tag)
      }
      overlay.append(tile)
    }
  }
  let choiceKey
  function render(){
    if(!hud)status(!state.ready?'모델 준비 중':state.rawPreview?'영상 수신 중 · 손잡이와 네 모서리를 보여 주세요':state.source)
    $('#speed').textContent=state.ms?'맥 분석 '+state.ms+' ms':''
    if(!hud){photo();grid()}
    $('#title').textContent=state.title
    $('#detail').textContent=state.detail
    $('#nav').textContent=state.nav
    $('#command').textContent=state.command?'요청 · '+state.command.text:'컵이 여러 개면 좌표를 선택하세요. 예: 커피를 B2 컵에 따라 줘'
    const {cups,mode}=state.card
    const key=JSON.stringify([cups,state.command?.target,state.phase])
    if(key!==choiceKey){
      choiceKey=key
      $('#choices').replaceChildren()
      if(state.command&&!state.command.second&&state.phase==='pick')for(const cell of cups){
        const b=document.createElement('button')
        b.textContent=cell+' 컵'
        b.classList.toggle('selected',state.command.target===cell)
        b.onclick=()=>control('choose',{cell})
        $('#choices').append(b)
      }
    }
    $('#tap').disabled=!['pick','pour'].includes(mode)
    $('#tap').textContent=mode==='pour'?'따르기 완료':'집기 시작'
    $('#back').disabled=!state.picked
    $('#cancel').disabled=!state.command
    for(const b of $('#photos').children){
      b.disabled=state.source==='실시간'
      b.classList.toggle('selected',state.source.endsWith(b.dataset.id))
    }
    draw($('canvas'),state)
    sendHud?.(state)
  }
  const events=new EventSource('/events'+location.search)
  events.onmessage=e=>{state=JSON.parse(e.data);render()}
  events.onerror=()=>status('서버 재연결 중')
  $('form').onsubmit=e=>{e.preventDefault();control('command',{text:$('input').value})}
  for(const action of ['tap','back','cancel'])$('#'+action).onclick=()=>control(action)
  for(const b of $('#photos').children)b.onclick=()=>post(b.dataset.id).catch(e=>error(e.message))
}
