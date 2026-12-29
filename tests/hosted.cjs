const {hosted}=require('../server/hosted.cts')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {once}=require('node:events')
async function test(){
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'parakh-host-'))
 const env={PARAKH_ORIGIN:'https://lab.example.org',PARAKH_DB:path.join(dir,'lab.db'),SARVAM_API_KEY:'fixture'}
 let app,calls=0,cookie
 async function start(remoteQuota){
  app=hosted(env,async(url,options)=>{
   calls++
   const review=JSON.parse(options.body).model==='deepseekv4.1-flash-1214'
   return Response.json({choices:[{finish_reason:'stop',message:{content:review?'SUPPORT':'3'}}]})
  },remoteQuota)
  app.listen(0,'127.0.0.1')
  await once(app,'listening')
 }
 const stop=()=>new Promise(resolve=>app.close(resolve))
 function call(route,method='GET',extra={},payload={topic:'pairs'}){
  const headers={host:'lab.example.org','content-type':'application/json',...extra}
  return new Promise((resolve,reject)=>{
   const req=http.request({hostname:'127.0.0.1',port:app.address().port,path:route,method,headers},res=>{
    let body=''
    res.on('data',c=>body+=c)
    res.on('end',()=>resolve({code:res.statusCode,headers:res.headers,body:JSON.parse(body)}))
   })
   req.on('error',reject)
   req.end(method==='POST'?JSON.stringify(payload):undefined)
  })
 }
 try{
  for(const bad of [{PARAKH_ORIGIN:'http://lab.example.org'},{PARAKH_ORIGIN:'https://lab.example.org/test'},{PARAKH_DB:':memory:'},{SARVAM_DAILY_CALLS:'-1'},{SARVAM_DAILY_CALLS:'1',SARVAM_API_KEY:''}])
   assert.throws(()=>hosted({...env,...bad}))
  await start()
  assert.equal((await call('/readyz')).code,200)
  assert.equal((await call('/readyz','GET',{host:'unknown.example.org'})).code,403)
  const launch={origin:'https://advaitjha111-spec.github.io'}
  const probe=await call('/readyz','GET',launch)
  assert.equal(probe.code,200)
  assert.deepEqual(probe.body,{ready:true})
  assert.equal(probe.headers['access-control-allow-origin'],launch.origin)
  assert.equal(probe.headers['access-control-allow-credentials'],undefined)
  assert.equal(probe.headers['set-cookie'],undefined)
  for(const route of ['/api/health','/api/history','/','/readyz?extra'])
   assert.equal((await call(route,'GET',launch)).code,403)
  assert.equal((await call('/readyz','POST',launch)).code,403)
  assert.equal((await call('/readyz','GET',{origin:launch.origin+'.invalid'})).code,403)
  assert.equal((await call('/readyz','GET',{...launch,host:'wrong.example'})).code,403)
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
  assert.equal((await call('/api/health')).body.cppReview,true)
  assert.equal((await call('/readyz')).code,200)
  assert.equal(await post({cookie,origin}),429)
  assert.equal(reservations,1)
  assert.equal(calls,1)
  await stop()
  await start(async()=>{throw Error('counter unavailable')})
  const outage=await call('/api/topic','POST',{cookie,origin})
  assert.equal(outage.code,503)
  assert(Number(outage.headers['retry-after'])>0)
  assert(!JSON.stringify(outage.body).includes('counter unavailable'))
  assert.equal((await call('/readyz')).code,200)
  assert.equal(calls,1)
  await stop()
  await start(async()=>true)
  assert.equal(await post({cookie,origin}),200)
  assert.equal(calls,2)
  await stop()
  let remaining=3
  await start(async()=>remaining-->0)
  const cpp=()=>call('/api/cpp/ask','POST',{cookie,origin},{
   source:'int main(){return 3;}',question:'What is the exit code?',result:'No run yet',
   stdin:'',expected:'',language:'English',previous:''
  })
  assert.equal((await cpp()).body.review,'supported')
  assert.equal(calls,4)
  const limited=await cpp()
  assert.equal(limited.body.review,'unavailable')
  assert.equal(limited.body.guarded,true)
  assert.equal(calls,5)
  await stop()
  // Six reviewed submissions cost twelve provider calls but only six learner actions.
  let approvals=0
  await start(async()=>{approvals++;return true})
  for(let i=0;i<6;i++)assert.equal((await cpp()).body.review,'supported')
  assert.equal(approvals,12)
  assert.equal(calls,17)
  await stop()
  env.PARAKH_CPP_REVIEW='0'
  await start(async()=>true)
  assert.equal((await call('/api/health')).body.cppReview,false)
  assert.equal((await cpp()).body.review,undefined)
  assert.equal(calls,18)
  console.log('Render URL, remote call cap and quota outage handling passed')
  console.log('Hosted origin, session, disabled-by-default provider and persistent quota passed')
 }finally{
  if(app?.listening)await stop()
  fs.rmSync(dir,{recursive:true,force:true})
 }
}
test().catch(e=>{console.error(e);process.exitCode=1})
