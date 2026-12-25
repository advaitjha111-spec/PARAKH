const {create}=require('../server/main.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const service=create({key:'',dbFile:':memory:'})
 await new Promise(ok=>service.listen(0,'127.0.0.1',ok))
 try{
 const base='http://127.0.0.1:'+service.address().port+'/api/'
 const cookie=(await fetch(base+'health')).headers.get('set-cookie').split(';')[0]
 const post=(path,body)=>fetch(base+path,{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(5000)})
 for(let n of [1,5,20]){
  const start=performance.now(),times=[]
  let rejected=0,timeouts=0
  await Promise.all(Array.from({length:5},async()=>{
   for(let k=0;k<40;k++){
    const t=performance.now()
    try{
     const r=await post('runs',{task:1,array:Array(n).fill(-2)})
     if(!r.ok)rejected++
     else assert((await r.json()).credited)
    }catch(e){if(e.name==='TimeoutError')timeouts++;else throw e}
    times.push(performance.now()-t)
   }
  }))
  times.sort((a,b)=>a-b)
  console.log(JSON.stringify({n,requests:200,concurrency:5,rps:Math.round(200000/(performance.now()-start)),p50:times[99],p95:times[189],p99:times[197],rss:process.memoryUsage().rss,rejected,timeouts}))
  assert.equal(rejected+timeouts,0)
 }
 if(service.queue){
 const q=service.queue
 const job=q.run([1,1,77])
 assert.equal(job,q.run([1,1,77]))
 await q.kill()
 assert.equal((await job).seed,77)
 const results=await Promise.allSettled(Array.from({length:20},(_,i)=>q.run([1,0,i])))
 assert(results.some(r=>r.status==='rejected'&&r.reason.message==='busy'))
 console.log('Recovery, duplicate coalescing and bounded queue passed')
 }
 }finally{service.close()}
})()
