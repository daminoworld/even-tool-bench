export function guide({step,scene,drinks}) {
  const cup=scene?.objects.find(item=>item.id==='cup')
  const target=scene?.objects.find(item=>item.id===String(step))
  const names=[1,2].map(id=>drinks[id]||scene?.objects.find(o=>o.id===String(id))?.name||'음료 '+id)
  const labels=['준비',...names,'완료']
  if(scene?.preview) return {labels,title:'보이는 용기 '+scene.objects.length+'개',detail:'두 음료 사이에 컵을 놓아 주세요'}
  const missing=scene?.objects.length===3?'컵과 음료 위치 확인':!cup?'컵을 화면에 보여 주세요':'음료 두 개를 함께 보여 주세요'
  if(step===0) return {labels,title:missing,detail:'처음 보인 두 음료를 왼쪽부터 1, 2로 정해요'}
  if(step===3) return {labels,title:'두 음료를 담았어요',detail:'완성된 컵을 보여 주세요'}
  const name=names[step-1]
  const title=!cup||!target?'컵과 '+name+' 확인 중':name+' → 컵에 조금 따르세요'
  return {labels,title,detail:!target||!cup?'컵과 음료가 가려지지 않게 해 주세요':'한 번만 붓고 음료를 내려놓으세요'}
}
