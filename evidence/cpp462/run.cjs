const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('assert')
const dir=__dirname+'/',plan=require('./plan.json'),remote=process.argv.includes('--render')
process.env.PARAKH_CPP_REVIEW='1'
let models=[]
const app=remote?null:require('../../server/main.cts').create({dbFile:':memory:',request:async (url,opts)=>{
 const response=await fetch(url,opts)
 models.push([JSON.parse(opts.body).model,response.status])
 return response
}})
const out=dir+(remote?'render':'local')+'.jsonl'
assert(process.argv.includes('--live'))
const hash=require('crypto').createHash('sha256').update(fs.readFileSync(dir+'plan.json')).digest('hex')
const done=fs.existsSync(out)?fs.readFileSync(out,'utf8').trim().split('\n').map(JSON.parse):[]
assert(done.every(x=>x.hash===hash))
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 if(app)await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
 const base=remote?'https://parakh-lab-wkzo.onrender.com':'http://127.0.0.1:'+app.address().port
 const p=await browser.newPage()
 p.setDefaultTimeout(90000)
 await p.goto(base+'/playground/')
 let last='',next=0
 assert.equal((await (await p.request.get(base+'/api/health')).json()).cppReview,true)
 for(const q of plan){
 if((remote&&q.id!==plan.find(t=>t.task===q.task).id)||done.some(x=>x.id===q.id))continue
 if(last!==q.source+q.goal){
 await p.fill('#code',q.source);await p.fill('#values','');await p.fill('#goal',q.goal)
 await p.click('#run');await p.waitForSelector('#run:enabled')
 last=q.source+q.goal
 }
 const state=await p.innerText('#state'),result=await p.innerText('#result')
 console.log(q.id,state,result.slice(0,35))
 assert.equal(state,({analysis:'Matches your expectation',mismatch:'Output differs',runtime:'Runtime error',compile:'Compilation error'})[q.kind])
 await p.click('#askCpp')
 await p.fill('#question',q.question)
 await sleep(Math.max(0,next-Date.now()))
 next=Date.now()+(remote?20500:6200)
 models=[]
 const [res]=await Promise.all([p.waitForResponse(r=>r.url()===base+'/api/cpp/ask'),p.click('#send')])
 const {answer,guarded,review,error}=await res.json()
 await p.waitForSelector('#send:enabled')
 const previous=res.request().postDataJSON().previous
 fs.appendFileSync(out,JSON.stringify({hash,models,id:q.id,state,result,status:res.status(),answer,guarded,review,error,previous:!!previous})+'\n')
 console.log(q.id,res.status(),review)
 if(res.status()===429)throw Error(error)
 await p.click('#dismiss')
 }
 }finally{await browser.close();app?.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
