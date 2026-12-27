'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {DatabaseSync}=require('node:sqlite')
const {chromium}=require('playwright-core')
const {create}=require('../server/main.cts')
const {temporary}=require('../server/temporary.cts')
const {contradiction}=require('../server/tutor-evidence.cjs')
const {judge,tasks,hasRepair,usesTarget,verify}=require('../web/engine')
const listen=async app=>{
 await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
 return 'http://127.0.0.1:'+app.address().port
}
const close=app=>new Promise(ok=>app.close(ok))
async function quota(limit){
 let used=0,calls=0
 const app=create({dbFile:':memory:',key:'fixture',hosting:{accept:()=>true,quota:()=>()=>used<limit&&++used},
 request:async url=>{
  calls++
  return Response.json(url.endsWith('/extract')?{job_id:'test'}:url.endsWith('/status')?{status:'completed'}:{result:{values:'-5 8'}})
 }})
 const base=await listen(app)
 try{
  const cookie=(await fetch(base+'/api/health')).headers.get('set-cookie').split(';')[0]
  const body=Buffer.alloc(128)
  body.set([255,216,255]);body.set([255,217],126)
  const r=await fetch(base+'/api/worksheet',{method:'POST',headers:{cookie,'content-type':'image/jpeg'},body})
  assert.equal(r.status,limit>=3?200:429)
  assert.equal(used,Math.min(limit,3))
  assert.equal(calls,used)
 }finally{await close(app)}
}
async function restart(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'parakh48-'))
 const file=path.join(dir,'state.db')
 let db=new DatabaseSync(file)
 const reply=(status,body)=>({status,...body})
 const completion=content=>({choices:[{finish_reason:'stop',message:{content}}]})
 try{
  const store=require('../server/store.cts')(db)
  const issue=()=>{let cookie;store.identity({method:'GET',headers:{}},{appendHeader:(_,s)=>cookie=s.split(';')[0]});return cookie}
  const existing=issue()
  const active=store.identity({method:'POST',headers:{cookie:existing}},{})
  const evicted=issue()
  for(let n=0;n<2048;n++)issue()
  assert.equal(db.prepare('SELECT count(*) n FROM guest_pending').get().n,2048)
  assert.equal(db.prepare('SELECT count(*) n FROM learner').get().n,1)
  assert.equal(store.identity({method:'POST',headers:{cookie:evicted}},{}),null)
  assert.equal(store.identity({method:'POST',headers:{cookie:existing}},{}),active)
  const {id}=store.run('student','/api/runs',{task:1,array:[-7,-5]},reply)
  const viva=provider=>require('../server/viva.cts').createViva(db,provider)
  const b={id,language:'English'}
  const start=await viva(async()=>completion('How does the first comparison affect your result?'))('student',b,reply)
  assert(start.ticket)
  const items=()=>temporary(db,'reading',2)
  items().set('student','ticket',{text:'guide'})
  db.close()
  db=new DatabaseSync(file)
  assert.equal(items().get('other','ticket'),undefined)
  assert.equal(items().get('student','ticket').text,'guide')
  const resume=viva(async endpoint=>{
   assert.notEqual(endpoint,'v2/systemone','A directly contradicted claim cannot earn credit')
   return completion(JSON.stringify({level:'supported',feedback:'The actual result is 7.',step:1,question:'What changed on the next comparison?'}))
  })
  assert.equal((await resume('student',b,reply)).ticket,start.ticket)
  const next=await resume('student',{...b,ticket:start.ticket,answer:'The program returned 72.'},reply)
  assert.equal(next.assessment.level,'unconfirmed')
  assert(!next.assessment.feedback.includes('result is 7'))
  assert.equal((await resume('student',{...b,ticket:start.ticket,answer:'again'},reply)).status,410)
  db.exec('UPDATE temporary_items SET expires=0')
  assert.equal(items().get('student','ticket'),undefined)
  for(let n=1;n<=3;n++)items().set('student',String(n),n)
  assert.deepEqual(items().list('student'),[2,3])
 }finally{db.close();fs.rmSync(dir,{recursive:true,force:true})}
}
async function rounds(){
 const app=process.env.CHECK_SITE?null:create({dbFile:':memory:',key:''})
 const base=process.env.CHECK_SITE||await listen(app)
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1020,height:615},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(app?5000:25000)
  await p.goto(base+'/lab',{timeout:90000})
  if(!app)await p.click('#continueGuest')
  await p.waitForFunction(()=>ready&&connected)
  const run=async(round=1)=>{
   const [res]=await Promise.all([p.waitForResponse(r=>r.url().endsWith('/api/runs')&&r.status()===200&&r.request().postDataJSON().round===round),p.click('.controls button[type=submit]')])
   assert.equal(res.status(),200)
   const result=await res.json()
   assert.equal(result.credited,true)
   await p.waitForFunction(id=>latest.receipt===id,result.id)
  }
  for(const [i,name] of tasks.entries()){
   const {target,witness:{array}}=verify(i,0,47+i)
   const result=judge(i,array,target)
   assert(contradiction('The expected output is 10000000.',array,result.bug.frames,result))
   assert(!contradiction('The program returned '+result.returned+'.',array,result.bug.frames,result))
   if(!hasRepair(i))continue
   let witness
   for(let x=-3;x<=3&&!witness;x++)for(let y=x;y<=3&&!witness;y++){
    for(const t of usesTarget.includes(i)?[x,y,x+y,0]:[0]){
     if(!judge(i,[x,y],t).fail&&judge(i,[x,y],t,2).fail){witness={a:[x,y],t};break}
    }
   }
   assert(witness,name)
   await p.evaluate(([i,a,t])=>lab(i,false,a,t),[i,array,target])
   await run()
   await p.click('#nextAction')
   assert(await p.evaluate(()=>second))
   await p.context().clearCookies()
   await p.reload()
   await p.waitForFunction(()=>ready&&connected)
   assert.equal(await p.evaluate(i=>statusOf(i),i),'Round 2')
   await p.evaluate(i=>pick(i),i)
   await p.fill('#values',witness.a.join(', '))
   if(usesTarget.includes(i))await p.fill('#goal',String(witness.t))
   await run(2)
   assert.equal(await p.evaluate(i=>statusOf(i),i),'Solved')
   await p.evaluate(()=>results())
   assert((await p.innerText('#insight')).length>0)
   console.log(name,'both rounds and replay passed')
  }
  await p.reload()
  await p.waitForFunction(()=>ready&&connected)
  assert(await p.evaluate(()=>tasks.every((_,i)=>!hasRepair(i)||statusOf(i)==='Solved')))
  assert.deepEqual(errors,[])
 }finally{await browser.close();if(app)await close(app)}
}
;(async()=>{
 for(const n of [0,1,2,3])await quota(n)
 await restart()
 console.log('Quota boundaries, Viva recovery, owner isolation, stale ticket, expiry and retention passed')
 await rounds()
})().catch(e=>{console.error(e);process.exitCode=1})
