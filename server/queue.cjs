const {Worker,parentPort,workerData}=require('node:worker_threads')
if(parentPort&&workerData?.verify){
 try{parentPort.postMessage({proof:require('../web/engine').verify(...workerData.verify)})}
 catch{parentPort.postMessage({invalid:true})}
}
module.exports=function queue(){
 const pending=new Map(),waiting=[]
 let worker
 function pump(){
  if(worker||!waiting.length)return
  const job=waiting.shift()
  worker=new Worker(__filename,{workerData:{verify:job.args}})
  const lease=setTimeout(()=>worker?.terminate(),5000)
  let result
  worker.on('message',data=>result=data)
  worker.on('error',()=>{})
  worker.once('exit',()=>{
   clearTimeout(lease);worker=null
   if(!result&&!job.retried){
    job.retried=true
    setTimeout(()=>{waiting.push(job);pump()},20+Math.random()*60)
   }else{
    pending.delete(job.id)
    if(result?.proof)job.resolve(result.proof)
    else job.reject(Error(result?'invalid proposal':'worker unavailable'))
   }
   pump()
  })
 }
 return {
  kill:()=>worker?.terminate(),
  run(args){
   const id=JSON.stringify(args)
   if(pending.has(id))return pending.get(id)
   if(pending.size>=8)return Promise.reject(Error('busy'))
   const promise=new Promise((resolve,reject)=>waiting.push({args,id,resolve,reject}))
   pending.set(id,promise);pump()
   return promise
  }
 }
}
