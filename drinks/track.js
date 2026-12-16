function cost(old,obj) {
  const distance=Math.hypot(obj.x-old.x,obj.y-old.y)/Math.max(old.w,old.h)
  const color=Math.hypot(...obj.color.map((value,i)=>value-old.color[i]))/100
  return distance+color+(obj.bottle===old.bottle?0:0.5)
}

function assign(previous,objects) {
  const candidates=[]
  previous.forEach((old,i)=>{
    objects.forEach(obj=>candidates.push({i,obj,score:cost(old,obj)}))
  })
  const matches=new Map()
  const used=new Set()
  for(const {i,obj,score} of candidates.sort((a,b)=>a.score-b.score)){
    if(score>1.65 || matches.has(i)||used.has(obj)) continue
    matches.set(i,obj)
    used.add(obj)
  }
  return previous.map((old,i)=>matches.get(i)||null)
}

export function preview(objects,observedAt){
  const visible=objects.slice().sort((a,b)=>a.x-b.x).slice(0,3)
  return {observedAt,local:true,preview:true,objects:visible.map((obj,i)=>({
    id:'candidate'+i,name:obj.proposed?'용기 후보':obj.bottle?'병':'컵·캔 후보',
    points:obj.points,edges:obj.edges
  }))}
}

export class PourTracker {
  constructor(){
    this.home=null
    this.last=null
    this.stable=0
    this.clearMotion()
  }
  clearMotion(){
    this.started=0
    this.tilted=false
    this.returned=0
    this.lastTilt=0
  }
  observe(objects,step,now){
    if(!this.home){
      const visible=objects.slice().sort((a,b)=>a.x-b.x)
      const cups=visible.filter(item=>!item.bottle)
      const cup=cups.length===1?cups[0]:visible[1]
      if(visible.length!==3||!cup||cup.bottle){
        this.stable=0
        return null
      }
      const drinks=visible.filter(item=>item!==cup)
      const ordered=[cup,...drinks]
      if(this.last && ordered.every((obj,i)=>cost(this.last[i],obj)<0.4)) this.stable++
      else this.stable=1
      this.last=ordered
      if(this.stable>=3) this.home=ordered.slice()
    }
    const matched=this.home?assign(this.last,objects):this.last
    const [cup,first,second]=matched
    const scene={observedAt:now,local:true,objects:[]}
    matched.forEach((obj,i)=>{
      if(!obj) return
      this.last[i]=obj
      const id=i?String(i):'cup'
      const name=i?'음료 '+i:'컵'
      scene.objects.push({id,name,points:obj.points,edges:obj.edges})
    })
    const result={scene,note:'위치 확인 중'}
    if(!step){
      const proposed=matched.some(obj=>obj?.proposed)
      result.ready=Boolean(this.home&&cup&&first&&second&&!proposed)
      if(proposed && cup && first && second) result.note='음료가 맞으면 배치 확인을 누르세요'
      return result
    }
    if(!this.home || !cup || !matched[step]){
      if(now-this.lastTilt>1500) this.clearMotion()
      result.note='컵과 음료를 보여 주세요'
      return result
    }
    const target=matched[step]
    const home=this.home[step]
    const other=matched[3-step]
    const lifted=(obj,base)=>obj.y<base.y-base.h*.18
    const overCup=obj=>Math.abs(obj.x-cup.x)<(obj.w+cup.w)*.7 && obj.y<cup.y-cup.h*.32
    const tilted=obj=>obj.tilt>48 && obj.w>obj.h*.88
    if(other && lifted(other,this.home[3-step]) && overCup(other)){
      this.clearMotion()
      return {...result,note:'다른 음료 감지 · 잠시 멈추세요'}
    }
    if(now-this.lastTilt>3000) this.clearMotion()
    if(lifted(target,home)&&overCup(target)&&tilted(target)){
      if(!this.started||now-this.lastTilt>500) this.started=now
      this.lastTilt=now
      this.returned=0
      if(now-this.started>=400) this.tilted=true
      result.note='컵 위 기울임 감지'
    }else if(this.tilted){
      const down=target.tilt<28 && !lifted(target,home) && !overCup(target)
      this.returned=down?this.returned+1:0
      result.finished=this.returned>=2
      result.note='음료를 내려놓으세요'
    }else{
      this.started=0
      result.note=lifted(target,home)?'들어 올림 · 컵 위로 이동':'위치 추적 중'
    }
    result.pouring=this.tilted
    return result
  }
}
