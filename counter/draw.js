export function draw(canvas,{card},mono=false){
  const c=canvas.getContext('2d')
  const ink=mono?'white':'#c2ff88',dim=mono?'#888':'#679c72',bg=mono?'black':'#07140d'
  const {cups,coffees,cans,second,source,target,mode}=card
  c.fillStyle=bg
  c.fillRect(0,0,560,144)
  function label(text,x,y,size,color=ink){
    c.fillStyle=color
    c.font='bold '+size+'px sans-serif'
    c.textAlign='center'
    c.fillText(text,x,y)
  }
  function line(points,color=ink,width=2){
    c.beginPath()
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
    c.strokeStyle=color
    c.lineWidth=width
    c.stroke()
  }
  function object(coffee,x,y,scale,color,angle=0){
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(scale,scale)
    if(coffee==='can'){
      line([[-14,-22],[14,-22],[16,-17],[16,17],[14,22],[-14,22],[-16,17],[-16,-17],[-14,-22]],color,3)
      line([[-14,-16],[14,-16]],color)
      label('S',0,9,23,color)
    }else if(coffee){
      line([[-9,-26],[9,-26],[9,-16],[16,-10],[16,23],[11,26],[-11,26],[-16,23],[-16,-10],[-9,-16],[-9,-26]],color,3)
      line([[-9,-20],[9,-20]],color,3)
      line([[-14,-3],[14,-3],[14,16],[-14,16]],color)
    }else{
      line([[-19,-17],[-13,21],[13,21],[19,-17]],color,3)
      c.beginPath()
      c.ellipse(0,-17,19,5,0,0,2*Math.PI)
      c.strokeStyle=color
      c.stroke()
    }
    c.restore()
  }
  for(let i=0;i<8;i++){
    const code=(i<4?'A':'B')+(i%4+1)
    const x=5+(i%4)*81,y=i<4?5:74
    const active=code===(mode==='pick'?source:target)
    const coffee=cans.includes(code)?'can':coffees.includes(code),cup=cups.includes(code)
    const color=active||cup||coffee?ink:dim
    c.lineWidth=active?3:1
    c.strokeStyle=active?ink:dim
    c.fillStyle=active?(mono?'#444':'#214626'):bg
    c.fillRect(x,y,75,63)
    c.strokeRect(x,y,75,63)
    label(code,x+19,y+23,18,color)
    if(cup||coffee)object(coffee,x+53,y+38,.76,color)
  }
  if(mode==='pick'||mode==='pour'){
    object(second?'can':true,384,54,1.35,ink,mode==='pour'?1.98:0)
    object(false,499,62,1.42,ink)
    if(mode==='pour')line([[419,67],[440,67],[460,67],[468,59]],ink,3)
    else line([[420,55],[464,55],[452,44],[464,55],[452,66]],ink,3)
    label(source+' → '+target,444,130,28)
  }else if(mode==='done'){
    line([[409,58],[432,81],[478,27]],ink,5)
    label(target+' 완료',444,126,25)
  }else{
    label('커피   '+(coffees.join(' ')||'–'),445,35,19)
    label('사이다   '+(cans.join(' ')||'–'),445,74,19)
    label('컵   '+(cups.join(' ')||'–'),445,115,19)
  }
}
