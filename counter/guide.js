export function parseCommand(text){
  const input=text.replace(/[\s-]/g,'').toUpperCase()
  const mix=/사이다|소다|CIDER/.test(input)
  if(!/커피|아메리카노|COFFEE/.test(input)||(!mix&&(!/컵|잔|CUP/.test(input)||!/따|부어|붓|넣|담|옮겨|POUR/.test(input)))) return null
  const cells=input.match(/[A-Z]\d+/g)||[]
  if(cells.some(cell=>!/^([AB][1-4])$/.test(cell))) return null
  const cup=input.match(/([AB][1-4])(?:에있는|의|번)?(?:컵|잔|CUP)/)?.[1]
  const source=input.match(/([AB][1-4])(?:에있는|의|번)?(?:커피|아메리카노|COFFEE)/)?.[1]
  const target=cup||cells.find(c=>c!==source)
  return {text,source,target,mix}
}

export function guide(state){
  const {objects,phase,command,bench}=state
  const coffees=objects.filter(o=>o.kind==='coffee').map(o=>o.cell)
  const cups=objects.filter(o=>o.kind==='cup').map(o=>o.cell)
  const cans=objects.filter(o=>o.kind==='cider').map(o=>o.cell)
  const second=Boolean(command?.second)
  const available=second?cans:coffees
  const drink=second?'사이다 캔':'커피병'
  const source=state.picked||(!second&&command?.source)||(available.length===1?available[0]:null)
  const target=command?.target||(!command?.choose && cups.length===1?cups[0]:null)
  const card={coffees,cups,cans,source,target,second}
  function show(title,detail,nav,mode='wait'){
    return {card:{...card,mode},title,detail,nav}
  }
  if(phase==='done') return show('작업 완료',command.mix?target+' 커피사이다 완성':'커피를 '+target+' 컵에 따랐어요.','작업자 확인 완료','done')
  if(!bench) return show('벤치 확인 중','손잡이와 책상 네 모서리를 보여 주세요.','카메라 연결과 촬영 각도 확인')
  if(!command) return show('벤치 위치 안내','커피 '+(coffees.join(' · ')||'찾는 중')+'    컵 '+(cups.join(' · ')||'찾는 중'),'관리자 지시 대기')
  if(!state.picked && (!source||!available.includes(source))){
    return show(drink+' 확인 중',second?'파란 사이다 캔을 보여 주세요.':'검은 커피병을 보여 주세요.','위치 확인 전 대기')
  }
  if(!target && cups.length>0 && (command.choose||cups.length>1)) return show('컵 선택 대기','컵 '+cups.join(' · '),'관리자 화면에서 컵을 선택하세요.')
  if(!target || !cups.includes(target)||target===source) return show('컵 확인 중',target?target+'에 있는 컵을 확인해 주세요.':'종이컵을 벤치에 놓아 주세요.','위치 확인 전 대기')
  const n=second?3:1
  const total=command.mix?4:2
  if(phase==='pour') return show((n+1)+' / '+total+'   '+target+' 컵에 따르기',target+(second?' 컵에 사이다를 천천히 따르세요.':' 컵에 커피를 조금 따르세요.'),'탭 · 따르기 완료','pour')
  return show(n+' / '+total+'   '+source+' '+drink+' 집기',source+' '+drink+' → '+target+' 컵','탭 · 집기 시작','pick')
}
