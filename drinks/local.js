import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'

const directory=fileURLToPath(new URL('.',import.meta.url))
const worker=spawn(directory+'.vision/bin/python',['detect.py'],{cwd:directory,stdio:['pipe','pipe','inherit']})
let ready=false
let pending
function close(){
  ready=false
  pending?.(null)
}
worker.on('error',close)
worker.on('close',close)
worker.stdin.on('error',close)
createInterface({input:worker.stdout}).on('line',line=>{
  if(line==='READY'){
    ready=true
    console.log('Local drink detector ready')
  }else if(line.startsWith('[')){
    pending?.(JSON.parse(line))
  }
})
process.on('exit',()=>worker.kill())

export function detect(image){
  if(!ready||pending) return null
  return new Promise(resolve=>{
    const timer=setTimeout(()=>{worker.kill();close()},2500)
    pending=objects=>{
      clearTimeout(timer)
      pending=null
      resolve(objects)
    }
    worker.stdin.write(image.slice(image.indexOf(',')+1)+'\n')
  })
}
