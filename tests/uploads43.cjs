const assert=require('node:assert/strict')
const {create}=require('../server/main.cts')
const began=Promise.withResolvers(),cancelled=Promise.withResolvers()
let image
const app=create({key:'fixture',dbFile:':memory:',request:async(url,options)=>{
 if(url.endsWith('/speech-to-text')){
  began.resolve()
  return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>{
   cancelled.resolve()
   reject(options.signal.reason)
  },{once:true}))
 }
 if(url.endsWith('/extract')){
  image=Buffer.from(await options.body.get('file').arrayBuffer())
  return Response.json({job_id:'local'})
 }
 if(url.endsWith('/status'))return Response.json({status:'completed'})
 if(url.endsWith('/results'))return Response.json({result:{values:'−7 0 0 42',target:'−7'}})
 throw Error('Unexpected request')
}})
;(async()=>{
 await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
 try{
  const base='http://127.0.0.1:'+app.address().port+'/api/'
  const cookie=(await fetch(base+'health')).headers.get('set-cookie').split(';')[0]
  const post=(path,body,type,signal)=>fetch(base+path,{method:'POST',headers:{cookie,'Content-Type':type},body,signal})
  const controller=new AbortController()
  const pending=post('speech',Buffer.alloc(128),'audio/webm',controller.signal).catch(e=>e.name)
  const timeout=AbortSignal.timeout(4000)
  const failure=new Promise((_,reject)=>timeout.addEventListener('abort',()=>reject(Error('Upload did not abort'))))
  await Promise.race([began.promise,failure])
  controller.abort()
  assert.equal(await pending,'AbortError')
  await Promise.race([cancelled.promise,failure])
  const frame=Buffer.concat([Buffer.from([255,216,255]),Buffer.alloc(120),Buffer.from([255,217])])
  const scan=await post('worksheet',Buffer.concat([frame,Buffer.alloc(16)]),'image/jpeg')
  assert.deepEqual(await scan.json(),{array:[-7,0,0,42],target:-7})
  assert.deepEqual(image,frame)
  assert.equal((await post('worksheet',frame.subarray(0,-2),'image/jpeg')).status,400)
  console.log('Speech cancellation, worksheet padding, incomplete image rejection and numeric extraction passed')
 }finally{app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
