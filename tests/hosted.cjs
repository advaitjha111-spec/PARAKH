const {hosted}=require('../server/hosted.cts')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {once}=require('node:events')
async function test(){
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'parakh-host-'))
 const env={PARAKH_ORIGIN:'https://lab.example.org',PARAKH_DB:path.join(dir,'lab.db'),SARVAM_API_KEY:'fixture'}
 let app,calls=0,cookie
 async function start(remoteQuota){
  app=hosted(env,async()=>{calls++;return Response.json({choices:[{message:{content:'3'}}]})},remoteQuota)
  app.listen(0,'127.0.0.1')
  await once(app,'listening')
 }
 const stop=()=>new Promise(resolve=>app.close(resolve))
 function call(route,method='GET',extra={}){
  const headers={host:'lab.example.org','content-type':'application/json',...extra}
  return new Promise((resolve,reject)=>{
   const req=http.request({hostname:'127.0.0.1',port:app.address().port,path:route,method,headers},res=>{
    let body=''
    res.on('data',c=>body+=c)
    res.on('end',()=>resolve({code:res.statusCode,headers:res.headers,body:JSON.parse(body)}))
   })
   req.on('error',reject)
   req.end(method==='POST'?JSON.stringify({topic:'pairs'}):undefined)
  })
 }
 try{
  for(const bad of [{PARAKH_ORIGIN:'http://lab.example.org'},{PARAKH_ORIGIN:'https://lab.example.org/test'},{PARAKH_DB:':memory:'},{SARVAM_DAILY_CALLS:'-1'},{SARVAM_DAILY_CALLS:'1',SARVAM_API_KEY:''}])
   assert.throws(()=>hosted({...env,...bad}))
  await start()
  assert.equal((await call('/readyz')).code,200)
  assert.equal((await call('/readyz','GET',{host:'unknown.example.org'})).code,403)
  const session=await call('/api/health')
  assert.equal(session.body.voice,false)
  const header=session.headers['set-cookie'][0]
  for(const flag of ['Secure','HttpOnly','SameSite=Strict'])assert(header.includes(flag))
  cookie=header.split(';')[0]
  const origin=env.PARAKH_ORIGIN
  const post=headers=>call('/api/topic','POST',headers).then(r=>r.code)
  assert.equal(await post({origin,cookie}),503)
  await stop()
  env.SARVAM_DAILY_CALLS='1'
  await start()
  assert.equal(await post({origin}),401)
  assert.equal(await post({cookie}),403)
  assert.equal(await post({cookie,origin:'https://other.example.org'}),403)
  assert.equal(await post({cookie,origin}),200)
  await stop()
  await start()
  assert.equal(await post({cookie,origin}),429)
  assert.equal(calls,1)
  await stop()
  env.RENDER='true'
  env.RENDER_EXTERNAL_URL=origin
  delete env.PARAKH_ORIGIN
  assert.throws(()=>hosted(env),/persistent quota/)
  let reservations=0
  await start(async()=>{reservations++;return false})
  assert.equal((await call('/readyz')).code,200)
  assert.equal(await post({cookie,origin}),429)
  assert.equal(reservations,1)
  assert.equal(calls,1)
  await stop()
  await start(async()=>{throw Error('counter unavailable')})
  assert.equal(await post({cookie,origin}),502)
  assert.equal(calls,1)
  await stop()
  await start(async()=>true)
  assert.equal(await post({cookie,origin}),200)
  assert.equal(calls,2)
  console.log('Render URL, remote call cap and quota outage handling passed')
  console.log('Hosted origin, session, disabled-by-default provider and persistent quota passed')
 }finally{
  if(app?.listening)await stop()
  fs.rmSync(dir,{recursive:true,force:true})
 }
}
test().catch(e=>{console.error(e);process.exitCode=1})
