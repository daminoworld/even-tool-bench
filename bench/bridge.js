import {draw} from './draw.js'

export async function connect(onAction,status,renderDiagram=draw){
  const sdk=await import('/sdk.js')
  const bridge=await sdk.waitForEvenAppBridge()
  const boxes=[['title',2,39],['detail',189,48],['nav',241,44]]
  const layout={
    containerTotalNum:5,
    textObject:boxes.map(([name,y,h],i)=>new sdk.TextContainerProperty({
      containerID:i+1,containerName:name,xPosition:8,yPosition:y,width:560,height:h,
      paddingLength:1,borderWidth:0,textColor:i===2?2:4,content:' ',isEventCapture:i===0?1:0
    })),
    imageObject:[0,1].map(i=>new sdk.ImageContainerProperty({
      containerID:i+4,containerName:'tile'+i,xPosition:8+280*i,yPosition:42,width:280,height:144
    }))
  }
  const result=await bridge.createStartUpPageContainer(new sdk.CreateStartUpPageContainer(layout))
  if(result!==0 && !await bridge.rebuildPageContainer(new sdk.RebuildPageContainer(layout))) throw Error('HUD 초기화 실패')
  let pending,busy=false,last={},lastTap=-1000
  bridge.onEvenHubEvent(e=>{
    const event=e.textEvent??e.sysEvent
    if(!event || performance.now()-lastTap<380) return
    lastTap=performance.now()
    if(event.eventType===3) onAction('back')
    else if((event.eventType??0)===0) onAction('tap')
  })
  return async snapshot=>{
    pending=snapshot
    if(busy) return
    busy=true
    try{
      while(pending){
        const current=pending
        pending=null
        for(const [i,[name]] of boxes.entries()){
          if(last[name]===current[name]) continue
          const content=current[name]
          const ok=await bridge.textContainerUpgrade(new sdk.TextContainerUpgrade({
            containerID:i+1,containerName:name,content,contentOffset:0,contentLength:content.length
          }))
          if(!ok) throw Error('텍스트 갱신 실패')
        }
        if(JSON.stringify(last.card)!==JSON.stringify(current.card)||last.step!==current.step){
          const canvas=document.createElement('canvas')
          canvas.width=560
          canvas.height=144
          renderDiagram(canvas,current,true)
          for(let i=0;i<2;i++){
            const tile=document.createElement('canvas')
            tile.width=280
            tile.height=144
            tile.getContext('2d').drawImage(canvas,-i*280,0)
            const imageData=Array.from(atob(tile.toDataURL().split(',')[1]),ch=>ch.charCodeAt(0))
            const uploaded=await bridge.updateImageRawData(new sdk.ImageRawDataUpdate({containerID:i+4,containerName:'tile'+i,imageData}))
            if(uploaded!==sdk.ImageRawDataUpdateResult.success) throw Error(uploaded)
          }
        }
        last=current
        status('G2 연결됨')
      }
    }catch(error){last={};status('HUD 갱신 오류');console.error(error)}
    finally{busy=false}
  }
}
