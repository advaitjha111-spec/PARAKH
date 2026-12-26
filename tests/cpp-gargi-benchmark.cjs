const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const {chromium}=require('playwright-core')
const dir='evidence/cpp-gargi-100/',plan=JSON.parse(fs.readFileSync(dir+'plan.json'))
assert(process.argv.includes('--live')&&process.env.SARVAM_API_KEY)
const hosted='https://parakh-lab-wkzo.onrender.com'
const app=require('../server/main.cts').create({dbFile:':memory:'})
const hash=()=>crypto.createHash('sha256').update(fs.readFileSync(dir+'plan.json')).digest('hex')
const frozen=hash()
const answers=dir+'answers.jsonl'
const prior=fs.existsSync(answers)?fs.readFileSync(answers,'utf8').trim().split('\n').map(JSON.parse):[]
assert(prior.every(r=>r.hash===frozen))
const wait=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const local='http://127.0.0.1:'+app.address().port
  let p,base,next=0
  for(const [index,item] of plan.entries()){
   if(item.questions.every(q=>prior.some(r=>r.id===q.id)))continue
   const url=item.task===0?hosted:local
   if(url!==base){
    await p?.close()
    base=url
    p=await browser.newPage()
    p.setDefaultTimeout(90000)
    await p.goto(base+'/playground/')
    await p.waitForSelector('#askCpp:visible')
   }
   await p.fill('#code',item.source)
   await p.fill('#values',item.input)
   await p.fill('#goal',item.goal)
   await p.click('#run')
   await p.waitForSelector('#run:enabled',{timeout:150000})
   const state=await p.innerText('#state'),result=await p.innerText('#result')
   console.log(index,state,result.slice(0,75))
   assert.equal(state,({wrong:'Output differs',edge:'Matches your expectation',compile:'Compilation error',runtime:item.out==='timeout'?'Time limit exceeded':'Runtime error'})[item.kind])
   if(item.kind==='wrong')assert.equal(result.trimEnd().split('Output\n').pop(),item.out)
   if(item.kind==='runtime'&&item.out!=='timeout')assert(result.includes('code '+item.out))
   await p.click('#askCpp')
   for(const q of item.questions){
    if(prior.some(r=>r.id===q.id))continue
    await p.selectOption('#lang',q.language)
    await p.fill('#question',q.question)
    await wait(Math.max(0,next-Date.now()))
    assert.equal(hash(),frozen)
    next=Date.now()+6200
    const start=Date.now()
    const [res]=await Promise.all([p.waitForResponse(r=>r.url()===base+'/api/cpp/ask'),p.click('#send')])
    const body=await res.json().catch(()=>({error:'No JSON response'}))
    await p.waitForSelector('#send:enabled')
    if(body.answer)assert.equal((await p.textContent('#answer')).trim(),body.answer.trim())
    fs.appendFileSync(answers,JSON.stringify({id:q.id,index,hash:frozen,site:base===hosted?'Render':'local',state,result,status:res.status(),ms:Date.now()-start,answer:body.answer,error:body.error})+'\n')
    console.log(q.id,res.status(),Date.now()-start)
   }
   await p.click('#dismiss')
  }
 }finally{await browser.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
