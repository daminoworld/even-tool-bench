// The luminance plane belongs to the final, separate camera frame.
// Only strokes inside the three detected silhouettes leave the server.
export function extractScene(detections,frame) {
  if(!frame || !Array.isArray(detections)) return null
  const {w,h}=frame
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>360||h>360) return null
  const pixels=Buffer.from(frame.gray,'base64')
  if(pixels.length!==w*h) return null
  // Some predictions use native pixel coordinates on one axis.
  // Pick the interpretation that aligns most boundaries with image gradients.
  function alignment(sx,sy){
    let sum=0,count=0
    for(const {outline,visible} of detections){
      if(!visible || !Array.isArray(outline)||outline.length<6||outline.length>32) continue
      for(let i=0;i<outline.length;i+=2){
        const j=(i+2)%outline.length
        for(let t=0;t<1;t+=.1){
          const x=Math.round((outline[i]*(1-t)+outline[j]*t)*sx)
          const y=Math.round((outline[i+1]*(1-t)+outline[j+1]*t)*sy)
          count++
          if(x<2||y<2||x>=w-2||y>=h-2) continue
          const k=y*w+x
          sum+=Math.min(100,Math.abs(pixels[k-2]-pixels[k+2])+Math.abs(pixels[k-2*w]-pixels[k+2*w]))
        }
      }
    }
    return sum/Math.max(1,count)
  }
  let sx=w/1000,sy=h/1000
  let best=alignment(sx,sy)
  for(const [x,y] of [[1,1],[1,h/1000],[w/1000,1]]){
    const score=alignment(x,y)
    if(score>best+12){
      best=score
      sx=x
      sy=y
    }
  }
  const objects=[]
  for(const {id,name,outline,visible} of detections){
    if(!visible||!['cup','1','2'].includes(id)||objects.some(o=>o.id===id)) continue
    if(!Array.isArray(outline)||outline.length<6||outline.length>32||outline.length%2||
       !outline.every(v=>Number.isFinite(v)&&v>=0&&v<=1000)) continue
    const points=[]
    for(let i=0;i<outline.length;i+=2) points.push([Math.round(outline[i]*sx),Math.round(outline[i+1]*sy)])
    if(points.some(([x,y])=>x>w||y>h)) continue
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
    if(Math.max(...xs)-Math.min(...xs)<5||Math.max(...ys)-Math.min(...ys)<8) continue
    const edges=[]
    for(let y=Math.max(1,Math.min(...ys));y<Math.min(h-1,Math.max(...ys));y++){
      const intersections=[]
      for(let i=0;i<points.length;i++){
        const [x1,y1]=points[i], [x2,y2]=points[(i+1)%points.length]
        if((y1>y)!==(y2>y)) intersections.push(x1+(y-y1)*(x2-x1)/(y2-y1))
      }
      intersections.sort((a,b)=>a-b)
      for(let i=0;i+1<intersections.length;i+=2){
        const end=Math.min(w-1,intersections[i+1])
        for(let x=Math.max(1,Math.ceil(intersections[i]));x<end;x++){
          const k=y*w+x
          const strength=Math.abs(pixels[k+1]-pixels[k-1])+Math.abs(pixels[k+w]-pixels[k-w])
          if(strength>62) edges.push([x,y,strength])
        }
      }
    }
    edges.sort((a,b)=>b[2]-a[2])
    objects.push({id,name:id==='cup'?'컵':name.slice(0,10),points,edges:edges.slice(0,650).map(([x,y])=>[x,y])})
  }
  return {objects}
}
