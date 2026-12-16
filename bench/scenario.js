export const items = {
  plate: {name:'빈 플레이트', origin:'D8', shape:'얕은 홈이 여러 줄 있는 납작한 판이에요.'},
  bottle: {name:'모형 병', origin:'C5', shape:'둥근 뚜껑과 넓은 몸통을 찾아보세요.'},
  tube: {name:'빈 튜브', origin:'A7', shape:'아래쪽이 뾰족한 작은 통이에요.'}
}

export const tasks = [
  {item:'bottle',from:'C5',to:'B2',title:'모형 병 옮기기',detail:'둥근 뚜껑이 위로 오게 B2에 세워요.'},
  {item:'plate',from:'D8',to:'A1',title:'빈 플레이트 옮기기',detail:'홈이 여러 줄 있는 판을 A1에 놓아요.'},
  {item:'plate',from:'A1',to:'C5',title:'플레이트 배치하기',detail:'C5 안에 평평하게, 홈이 위로 오게 놓아요.'},
  {item:'plate',from:'C5',to:'C5',title:'위치와 방향 확인',detail:'C5 안에 있고 홈이 위를 향하나요?'},
  {item:'plate',from:'C5',to:'C5',title:'배치 완료',detail:'사용자 확인 완료 · 병 B2 / 판 C5 / 튜브 A7'}
]

export function layout(step){
  const positions=Object.fromEntries(Object.entries(items).map(([id,item])=>[id,item.origin]))
  for(const task of tasks.slice(0,step)) positions[task.item]=task.to
  return positions
}

export function locationText(cell){
  return cell[0]+'행 '+cell.slice(1)+'열'
}

export function instruction(step){
  const task=tasks[step]
  return {
    title:step===4?task.title:(step+1)+' / 4   '+task.title,
    detail:task.detail,
    cell:task.from,
    to:task.to,
    item:task.item,
    view:step<3?'move':step===3?'check':'done'
  }
}

export function locate(step,cell){
  const item=Object.keys(items).find(id=>layout(step)[id]===cell)
  return {title:cell+'   '+(items[item]?.name||'빈 자리'),detail:locationText(cell)+' · '+(items[item]?.shape||'배치도에서 비어 있는 칸이에요.'),item,cell,view:'find'}
}

export function explain(step,intent){
  const task=tasks[step]
  const current=instruction(step)
  switch(intent){
    case 'orientation':
      return {...current,view:'orientation',cell:task.to,title:task.item==='plate'?'평평하게 · 홈이 위로':'세워서 · 뚜껑이 위로',
        detail:task.item==='plate'?'홈이 보이는 면을 위로 두세요.':'넓은 바닥이 아래를 향하게 놓으세요.'}
    case 'check':
      return {...current,view:'check',cell:task.to,title:task.to+' 안에 놓았나요?',
        detail:task.item==='plate'?'판이 평평하고 홈이 위를 향하나요?':'병이 서 있고 뚜껑이 위를 향하나요?'}
    case 'next': return instruction(Math.min(4,step+1))
    case 'why': return {...current,title:'C5를 비워 두는 이유',detail:'빈 플레이트를 마지막에 C5에 놓기 위해서예요.'}
    case 'overview': return {...current,title:'전체 순서 · 모형 배치',detail:'병 C5 → B2   /   판 D8 → A1 → C5   /   확인'}
    default: return current
  }
}
