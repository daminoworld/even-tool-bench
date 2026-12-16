// Clamp an isolated spike only when both adjacent vertices agree
// and the measured image edges also end well before that vertex.
function trimSpikes({points,edges}){
  if(edges.length<30) return points
  const bounds=[0,1].map(axis=>{
    const values=edges.map(p=>p[axis]).sort((a,b)=>a-b)
    return [values[Math.floor(values.length*.02)],values[Math.floor(values.length*.98)]]
  })
  return points.map((point,i)=>point.map((v,axis)=>{
    const [low,high]=bounds[axis]
    const margin=Math.max(6,(high-low)*.3)
    const prev=points[(i+points.length-1)%points.length][axis]
    const next=points[(i+1)%points.length][axis]
    if(v<low-margin && Math.min(prev,next)>v+margin) return Math.min(prev,next,low)
    if(v>high+margin && Math.max(prev,next)<v-margin) return Math.max(prev,next,high)
    return v
  }))
}

export function draw(canvas,state,mono=false) {
  const c=canvas.getContext('2d')
  const {step,view,scene}=state
  const focus=step===0||step===3||view==='cup'?'cup':String(step)
  const objects=(scene?.objects||[]).filter(o=>step===0||o.id==='cup'||o.id===String(step)).map(o=>({...o,points:trimSpikes(o)}))
  const bright=mono?'white':'#c5ff82'
  const dim=mono?'#999':'#9dbab6'
  c.fillStyle=mono?'black':'#102824'
  c.fillRect(0,0,560,144)
  c.textAlign='center'
  c.font='bold 15px sans-serif'
  if(!objects.length){
    c.fillStyle=dim
    c.fillText(scene?'컵과 음료를 찾고 있어요':'카메라 화면 대기 중',280,77)
    return
  }
  const all=objects.flatMap(o=>o.points)
  const xs=all.map(p=>p[0]),ys=all.map(p=>p[1])
  const cx=(Math.min(...xs)+Math.max(...xs))/2
  const cy=(Math.min(...ys)+Math.max(...ys))/2
  const scale=Math.min(490/(Math.max(...xs)-Math.min(...xs)),108/(Math.max(...ys)-Math.min(...ys)))
  const project=([x,y])=>[280+(x-cx)*scale,59+(y-cy)*scale]
  c.lineJoin='round'
  const labels=[]
  for(const obj of objects){
    const active=scene.preview||obj.id===focus
    const points=obj.points.map(project)
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
    const x=(Math.min(...xs)+Math.max(...xs))/2
    c.beginPath()
    points.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v))
    c.closePath()
    c.fillStyle=active?(mono?'#333':'#294c36'):(mono?'#111':'#1a3533')
    c.fill()
    c.strokeStyle=active?bright:dim
    c.lineWidth=active?3:1.5
    c.stroke()
    c.fillStyle=active?(mono?'#aaa':'#85b368'):(mono?'#555':'#60837c')
    for(const point of obj.edges){
      const [u,v]=project(point)
      c.fillRect(u,v,1.3,1.3)
    }
    if(active){
      c.strokeStyle=bright
      c.lineWidth=2.5
      for(const [u,dx] of [[Math.min(...xs)-6,1],[Math.max(...xs)+6,-1]]){
        for(const [v,dy] of [[Math.min(...ys)-3,1],[Math.max(...ys)+3,-1]]){
          c.beginPath()
          c.moveTo(u+dx*8,v)
          c.lineTo(u,v)
          c.lineTo(u,v+8*dy)
          c.stroke()
        }
      }
    }
    labels.push({x,text:scene.preview||obj.id==='cup'||obj.name.startsWith('음료 ')?obj.name:obj.id+' '+obj.name,color:active?bright:dim})
  }
  labels.sort((a,b)=>a.x-b.x)
  let left=4
  for(const label of labels){
    const width=Math.min(126,c.measureText(label.text).width)
    label.x=Math.max(left+width/2,label.x)
    left=label.x+width/2+10
  }
  const shift=Math.max(0,left-566)
  for(const label of labels){
    c.fillStyle=label.color
    c.fillText(label.text,label.x-shift,138,126)
  }
}
