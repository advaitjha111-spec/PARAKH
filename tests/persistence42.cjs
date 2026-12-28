// Embedded PostgreSQL by default. --neon explicitly opts into the configured database. All writes use one connection and are rolled back.
// Google identity is injected here only. No real learner or browser account is used.
const assert=require('node:assert/strict')
const pg=require('pg')
const {randomUUID}=require('node:crypto')
const {chromium}=require('playwright-core')
const {REVISION}=require('../web/engine')
const live=process.argv.includes('--neon')
if(live)assert(process.env.DATABASE_URL)
function localClient(){
 const {PGlite}=require('@electric-sql/pglite')
 const db=new PGlite()
 return {
  connect:()=>db.exec(fs.readFileSync(path.join(__dirname,'../db/031-accounts.sql'),'utf8')),
  async query(sql,args){
   const result=await db.query(sql,args)
   return {...result,rowCount:result.rows.length||result.affectedRows||0}
  },
  end:()=>db.close()
 }
}
const client=live?new pg.Client({connectionString:process.env.DATABASE_URL}):localClient()
const fs=require('node:fs'),path=require('node:path')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'parakh42-'))
const file=path.join(dir,'cache.db')
function cached(sql){
 const sqlite=new(require('node:sqlite').DatabaseSync)(file,{readOnly:true})
 try{return sqlite.prepare(sql).get().n}finally{sqlite.close()}
}
let failure='',base,app,browser
const prefix='test-'+randomUUID()
let pending=Promise.resolve()
class TransactionPool extends require('events').EventEmitter{
 query(sql,args){
  if(failure==='zero'&&sql.includes('INSERT INTO parakh.vivas'))return Promise.resolve({rowCount:0})
  if(failure&&sql.includes(failure))return Promise.reject(Error('Simulated outage'))
  const result=pending.then(()=>client.query(sql,args))
  pending=result.catch(()=>{})
  return result
 }
 async end(){}
}
pg.Pool=TransactionPool
const {create}=require('../server/main.cts')
async function start(){
 app=create({dbFile:file,key:'fixture',request:async(url,options)=>{
  const question=JSON.parse(JSON.parse(options.body).messages[1].content)
  const content=question.answer?JSON.stringify({level:'partial',observation:question.answer,feedback:'Review this step.',question:'Which value was returned?',step:1}):'Where did the total change?'
  return Response.json({choices:[{message:{content}}]})
 },accounts:{clientId:'test',url:live?process.env.DATABASE_URL:'local',
  verify:async token=>({sub:prefix+token.split('.')[0],nonce:token.split('.')[1],name:'Fixture'})}})
 await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
 base='http://127.0.0.1:'+app.address().port
}
const stop=()=>new Promise(ok=>app.close(ok))
const get=(ctx,path='health')=>ctx.request.get(base+'/api/'+path)
const post=(ctx,path,data,session='guest')=>ctx.request.post(base+'/api/'+path,{data,headers:{origin:base,'X-Parakh-Session':session}})
async function login(ctx,who){
 await get(ctx)
 const {nonce}=await (await get(ctx,'auth/challenge')).json()
 assert.equal((await post(ctx,'auth/google',{credential:who+'.'+nonce,nonce})).status(),200)
 return (await (await get(ctx)).json()).student
}
;(async()=>{
 await client.connect()
 await client.query('BEGIN')
 try{
  await start()
  browser=await chromium.launch({channel:'chrome'})
  const [a,b,c]=await Promise.all([1,2,3].map(()=>browser.newContext()))
  const one=await login(a,'alice')
  assert.equal(one.runs.length,0)
  const save=body=>post(a,'runs',body,one.session)
  const data={array:[-2,-1],task:1,requestId:randomUUID()}
  failure='INSERT INTO parakh.runs'
  assert.equal((await save(data)).status(),502)
  assert.equal(cached('SELECT count(*) n FROM attempt'),0)
  failure=''
  assert.equal((await (await get(a)).json()).student.runs.length,0)
  const result=await save(data)
  assert.equal(result.status(),200)
  const {id}=await result.json()
  assert.equal((await (await save(data)).json()).id,id)
  assert.equal((await save({...data,array:[0,1]})).status(),409)
  failure='UPDATE parakh.runs'
  assert.equal((await post(a,'reveal',{id},one.session)).status(),502)
  assert.equal(cached('SELECT revealed n FROM attempt'),0)
  failure=''
  assert.equal((await (await get(a,'history')).json())[0].revealed,0)
  assert.equal((await post(a,'reveal',{id},one.session)).status(),200)
  assert.equal((await (await get(a,'history')).json())[0].revealed,1)
  const student=(await client.query('SELECT id FROM parakh.students WHERE google_sub=$1',[prefix+'alice'])).rows[0].id
  await client.query(`INSERT INTO parakh.runs(id,student,created,revision,request,body,failed)
   SELECT gen_random_uuid(),$1,$2::bigint+n,$3,'bulk-'||n,$4::jsonb,true FROM generate_series(1,55) n`,
   [student,Date.now(),REVISION,JSON.stringify({array:data.array,task:1,round:1})])
  await stop()
  fs.unlinkSync(file)
  await start()
  const other=await login(b,'alice')
  assert.equal(other.runs.length,56)
  assert.deepEqual(other.runs.at(-1).a,data.array)
  assert.equal(cached('SELECT count(*) n FROM attempt'),0)
  assert.equal((await get(b,'history/'+id)).status(),200)
  assert.equal(cached('SELECT revealed n FROM attempt'),1)
  assert.equal((await (await save(data)).json()).id,id)
  const second=await login(c,'bob')
  assert.equal((await get(c,'history/'+id)).status(),404)
  assert.equal((await post(c,'reveal',{id},second.session)).status(),404)
  assert.equal((await post(c,'runs',data,other.session)).status(),409)
  failure='JOIN parakh.students'
  assert.equal((await get(a)).status(),503)
  assert.equal((await save(data)).status(),503)
  const offline=await a.newPage()
  await offline.goto(base+'/lab')
  await offline.waitForSelector('#continueGuest',{timeout:9000})
  assert.match(await offline.innerText('#accountMessage'),/temporarily unavailable/)
  await offline.click('#continueGuest')
  await offline.waitForSelector('#desk')
  await offline.close()
  failure=''
  assert.equal((await (await get(a)).json()).student.session,one.session)
  const params={id,language:'English'}
  const viva=async data=>(await post(a,'viva',{...params,...data},one.session)).json()
  const question=await viva({})
  assert(question.ticket)
  failure='zero'
  const incomplete=await viva({ticket:question.ticket,answer:'The initial value won.'})
  assert(incomplete.unsaved)
  failure=''
  const final=await viva({ticket:incomplete.ticket,answer:'Zero won.'})
  assert(final.done&&!final.unsaved)
  assert.equal((await (await get(b)).json()).student.vivas.length,1)
  const round={task:0,array:[5,5,5],target:5}
  assert.equal((await save({...round,round:2})).status(),409)
  assert.equal((await save(round)).status(),200)
  assert.equal((await post(b,'runs',{...round,round:2},other.session)).status(),200)
  console.log('Zero-row Viva reported unsaved, follow-up saved, cross-device round unlock passed')
  const page=await a.newPage()
  page.setDefaultTimeout(12000)
  await page.goto(base+'/dashboard')
  await page.waitForSelector('#avatar[aria-label="Profile · Fixture"]')
  await page.click('#avatar')
  await page.waitForSelector('#cloudHistory button')
  await page.goto(base+'/lab')
  await page.waitForSelector('#avatar[aria-label="Profile · Fixture"]')
  await page.fill('#values','5,5,5')
  failure='INSERT INTO parakh.runs'
  await page.click('.controls button[type=submit]')
  await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('retry syncing'))
  failure=''
  await page.reload()
  await page.waitForSelector('#avatar[aria-label="Profile · Fixture"]')
  await page.click('#avatar')
  await page.getByText(/Retry saving/).click()
  await page.waitForFunction(()=>!Object.keys(localStorage).some(k=>k.startsWith('parakh.pending.')))
  await page.waitForSelector('#avatar[aria-label="Profile · Fixture"]')
  await page.evaluate(()=>localStorage.setItem('parakh.v2',JSON.stringify({runs:[{at:1,i:1,a:[-13,-11]}],done:[]})))
  const count=async()=>Number((await client.query('SELECT count(*) n FROM parakh.runs WHERE student=$1',[student])).rows[0].n)
  const original=await count()
  for(let n=0;n<2;n++){
   await page.click('#avatar')
   const loaded=page.waitForEvent('load')
   await page.getByText(/Import guest tests/).click()
   await page.click('#continueDecision')
   await loaded
   await page.waitForSelector('#avatar[aria-label="Profile · Fixture"]')
   assert.equal(await count(),original+1)
  }
  console.log('Browser retry after reload and duplicate-safe guest import passed')
  await client.query('DELETE FROM parakh.sessions WHERE student=$1',[student])
  await a.clearCookies({name:'parakh'})
  const recovery=await get(a)
  assert.equal((await recovery.json()).student,null)
  assert.equal(recovery.headersArray().filter(h=>h.name.toLowerCase()==='set-cookie').length,2)
  assert.equal((await save(data)).status(),409)
  assert.equal((await post(a,'runs',data)).status(),200)
  assert.equal((await post(c,'auth/logout',{},second.session)).status(),200)
  assert.equal((await (await get(c)).json()).student,null)
  console.log(live?'Neon':'PGlite','passed restart, >50 replay, idempotency, conflicts, failed run/reveal, outage, cross-device isolation, session recovery and logout')
 }finally{
  if(browser)await browser.close()
  if(app?.listening)await stop()
  await client.query('ROLLBACK')
  assert.equal((await client.query('SELECT 1 FROM parakh.students WHERE google_sub=$1',[prefix+'alice'])).rowCount,0)
  console.log('Rollback verified')
  await client.end()
  if(fs.existsSync(file))fs.unlinkSync(file)
  fs.rmdirSync(dir)
 }
})().catch(e=>{console.error(e.name,e.code||'',e.actual,e.expected,e.stack.split('\n').filter(l=>l.includes('persistence42.cjs')).slice(0,3));process.exitCode=1})
