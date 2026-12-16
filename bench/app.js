import {draw} from './draw.js'
import {tasks} from './scenario.js'
import {connect} from './bridge.js'
const $=selector=>document.querySelector(selector)
let state,sendHud
const status=text=>$('#status').textContent=text
async function act(action,question){
  if(!state) return
  try{
    const result=await fetch('/act',{method:'POST',headers:{'X-Bench':'1'},body:JSON.stringify({action,question,step:state.step})})
    if(!result.ok) throw Error()
  }catch{status('서버 연결 확인')}
}
function render(){
  const {step,card,question,source,busy}=state
  const nav=busy?'질문을 해석하고 있어요':question?'탭 · 작업으로 돌아가기':step===4?'사용자가 직접 확인했어요':'탭 · 완료 확인     두 번 탭 · 이전'
  $('#title').textContent=card.title
  $('#detail').textContent=card.detail
  $('#nav').textContent=nav
  $('#back').disabled=!step
  $('#examples').lastElementChild.hidden=step!==3
  $('#tap').textContent=question?'작업으로 돌아가기':step===4?'다시 시연하기':step===3?'위치와 방향 확인 완료':'옮겼어요 →'
  $('#reply').textContent=question?(busy?'“'+question+'”\n답변을 준비하고 있어요.':(source==='ai'?'AI · ':'')+'“'+question+'”\n'+card.detail):'위치, 생김새, 놓는 방향을 물어보세요.\n카메라 없이 직접 확인한 내용으로 진행해요.'
  $('ol').replaceChildren(...tasks.slice(0,4).map((item,i)=>{
    const row=document.createElement('li')
    row.classList.toggle('active',i===step)
    const route=document.createElement('span')
    route.textContent=i===3?'C5':item.from+' → '+item.to
    row.append((i<step?'✓ ':i+1+'  ')+item.title,route)
    return row
  }))
  draw($('canvas'),state)
  sendHud?.({...state,title:card.title,detail:card.detail,nav})
}
const events=new EventSource('/events')
events.onerror=()=>status('다시 연결 중')
events.onopen=()=>status('벤치 연결됨')
events.onmessage=e=>{state=JSON.parse(e.data);render()}
$('#tap').onclick=()=>act(state?.step===4&&!state.question?'reset':'tap')
$('#back').onclick=()=>act('back')
$('#reset').onclick=()=>act('reset')
function ask(text){
  if(text.trim()) act('ask',text.trim())
}
$('form').onsubmit=e=>{
  e.preventDefault()
  ask($('input').value)
  $('input').value=''
}
for(const q of ['튜브는 어디야?','C5 보여줘','빈 플레이트는 어디야?','눕혀? 세워?','이렇게 하면 맞아?','다음은 뭐야?','전체 순서 알려줘','C5 안이고 홈도 위야']){
  const button=document.createElement('button')
  button.textContent=q
  button.onclick=()=>ask(q)
  $('#examples').append(button)
}
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
if(!Speech){
  $('#mic').disabled=true
  $('#info').textContent='음성은 맥의 Chrome에서 사용할 수 있어요. 여기서는 입력창이나 예시 질문을 눌러보세요.'
}
$('#mic').onclick=()=>{
  const recognition=new Speech()
  recognition.lang='ko-KR'
  recognition.onstart=()=>{
    $('#mic').disabled=true
    $('#mic span').textContent='듣고 있어요…'
    $('#info').textContent='질문하거나 “완료”라고 말하세요.'
  }
  recognition.onresult=e=>{
    const text=e.results[0][0].transcript
    $('#info').textContent='인식한 말 · '+text
    ask(text)
  }
  recognition.onerror=()=>$('#info').textContent='마이크 권한을 확인하거나 질문을 입력하세요.'
  recognition.onend=()=>{
    $('#mic').disabled=false
    $('#mic span').textContent='음성으로 질문'
  }
  recognition.start()
}
if(location.pathname==='/hud'){
  connect(act,status).then(send=>{sendHud=send;if(state)render()}).catch(()=>status('G2 연결 확인'))
}
