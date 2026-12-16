import {layout} from './scenario.js'

export function draw(canvas,{step,card},mono=false){
  const ctx=canvas.getContext('2d')
  const ink=mono?'#fff':'#c2ff88'
  const muted=mono?'#888':'#609363'
  const grid=mono?'#666':'#3d7047'
  const fill=mono?'#333':'#143a20'
  const black=mono?'black':'#07140d'
  ctx.fillStyle=black
  ctx.fillRect(0,0,560,144)
  ctx.lineJoin='round'
  function path(points,stroke=ink,inside=null,width=2){
    ctx.beginPath()
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
    if(inside){ctx.closePath();ctx.fillStyle=inside;ctx.fill()}
    ctx.strokeStyle=stroke
    ctx.lineWidth=width
    ctx.stroke()
  }
  function oval(x,y,w,h,color=ink,inside=black){
    ctx.beginPath()
    ctx.ellipse(x,y,w,h,0,0,Math.PI*2)
    ctx.fillStyle=inside
    ctx.fill()
    ctx.strokeStyle=color
    ctx.lineWidth=1.6
    ctx.stroke()
  }
  function label(text,x,y,size,color=ink){
    ctx.fillStyle=color
    ctx.textAlign='center'
    ctx.font='bold '+size+'px sans-serif'
    ctx.fillText(text,x,y)
  }
  function arrow(x,y,u,v){
    const angle=Math.atan2(v-y,u-x)
    const tip=d=>[u-9*Math.cos(angle+d),v-9*Math.sin(angle+d)]
    path([[x,y],[u,v]],ink,null,3)
    path([tip(.55),[u,v],tip(-.55)],ink,null,3)
  }
  function cell(code){
    const row=code.charCodeAt(0)-65
    const col=Number(code.slice(1))-1
    const x=57+25*col-row*6
    const y=25+25*row
    return {x:x+9.5,y:y+12.5,corners:[[x,y],[x+25,y],[x+19,y+25],[x-6,y+25]]}
  }
  path([[33,125],[283,125],[283,136],[33,136]],grid,fill,1)
  path([[283,125],[307,25],[307,36],[283,136]],grid,fill,1)
  const target=card.to||card.cell
  for(const row of 'ABCD'){
    for(let col=1;col<=10;col++){
      const id=row+col
      const tile=cell(id)
      path(tile.corners,grid,black,1)
      const active=target===id
      if(row==='A'){
        if(active||col===Number(target.slice(1))){ctx.fillStyle=ink;ctx.fillRect(tile.x-8,1,22,20)}
        label(col,tile.x+3,17,15,col===Number(target.slice(1))?black:ink)
      }
      if(col===1){
        const on=row===target[0]
        if(on){ctx.fillStyle=ink;ctx.fillRect(tile.x-39,tile.y-10,20,20)}
        label(row,tile.x-29,tile.y+6,16,on?black:ink)
      }
    }
  }
  for(const code of new Set([card.cell,target])) path(cell(code).corners,ink,fill,2.5)
  for(const [id,code] of Object.entries(layout(step))){
    const {x,y}=cell(code)
    const color=id===card.item?ink:muted
    if(id==='plate'){
      path([[x-6,y-5],[x+9,y-5],[x+6,y+5],[x-9,y+5]],color,black)
      for(let i=-1;i<=1;i++) oval(x+i*4,y,1,1,color)
    }else if(id==='tube') path([[x-4,y-8],[x+4,y-8],[x+4,y+3],[x,y+8],[x-4,y+3]],color,black)
    else path([[x-3,y-7],[x+3,y-7],[x+3,y-3],[x+6,y-1],[x+6,y+7],[x-6,y+7],[x-6,y-1],[x-3,y-3]],color,black)
  }
  const start=cell(card.cell),end=cell(target)
  if(card.cell!==target){
    const a=Math.atan2(end.y-start.y,end.x-start.x)
    arrow(start.x+12*Math.cos(a),start.y+12*Math.sin(a),end.x-11*Math.cos(a),end.y-11*Math.sin(a))
  }else{
    const side=end.x<170?1:-1
    arrow(end.x+side*48,end.y,end.x+side*16,end.y)
  }
  path([[322,3],[322,141]],grid,null,1)
  path([[352,102],[387,73],[535,73],[501,102]],muted,fill)
  path([[352,102],[501,102],[501,139],[352,139]],ink,black)
  path([[501,102],[535,73],[535,110],[501,139]],muted,fill)
  label(card.cell===target?target:card.cell+' → '+target,426,130,24)
  if(card.item==='plate'){
    path([[380,68],[410,38],[508,38],[478,68]],ink,fill)
    path([[380,68],[478,68],[478,85],[380,85]],ink,black)
    path([[478,68],[508,38],[508,55],[478,85]],ink,fill)
    for(let j=0;j<3;j++)for(let i=0;i<5;i++) oval(397+i*18+j*9,63-j*10,5,2.7)
    arrow(443,3,443,31)
    if(card.view==='orientation')label('홈',468,23,16)
  }else if(card.item){
    const tube=card.item==='tube', w=tube?14:32
    const base=tube?[[456,66],[442,91],[428,66]]:[[474,86],[442,91],[410,86]]
    path([[428,14],[456,14],[456,30],[442+w,40],...base,[442-w,40],[428,30]],ink,fill)
    if(!tube)oval(442,85,32,6)
    oval(442,17,16,5,ink,fill)
    path([[426,17],[426,8],[458,8],[458,17]],ink,fill)
    oval(442,8,16,5)
    if(tube)for(let i=0;i<4;i++)path([[449,39+i*7],[455,39+i*7]],ink,null,1)
    else label(card.cell,442,67,20)
    arrow(519,53,442+w+8,53)
  }else arrow(443,20,443,80)
}
