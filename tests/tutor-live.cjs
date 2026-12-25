const fs=require('fs'),assert=require('assert'),crypto=require('crypto')
if(!process.argv.includes('--live'))throw Error('Live requests require --live')
process.loadEnvFile('.env')
const dir='evidence/gargi-replay-'+Date.now()
fs.mkdirSync(dir,{recursive:true})
const {cases}=process.argv.includes('--phase144')?require('../evidence/gargi-144/plan.json'):require('../evidence/gargi-100/plan.json')
assert(process.env.SARVAM_API_KEY,'Configure SARVAM_API_KEY before running the live evaluation')
const snapshot=()=>Object.fromEntries(['server/main.cts','server/prism.cts','server/tutor.cjs','server/tutor-review.cjs','server/tutor-evidence.cjs','web/engine.js','server/store.cts'].map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]))
const plan={snapshot:snapshot(),rubric:'One point for a correct, relevant answer with no false explanation or spoiler. Generic deflection, missing requested facts, and errors score zero. A specific useful local safeguard can earn a point separately from model-only results.',cases}
assert.equal(cases.length,100)
const planfile=dir+'/plan.json'
fs.writeFileSync(planfile,JSON.stringify(plan,null,2),{flag:'wx'})
console.log('Live questions',cases.length,'writing to',dir)
const out=dir+'/live.jsonl'

let meta,calls=0
const s=require('../server/main.cts').create({dbFile:':memory:',request:async(url,o)=>{
 assert(['https://api.sarvam.ai/v2/chat/completions','https://api.sarvam.ai/v2/systemone'].includes(url))
 assert(++calls<=700)
 meta.calls++
 const r=await fetch(url,{...o,redirect:'error'})
 meta.http.push(r.status)
 const d=await r.clone().json()
 meta.input+=d.usage?.prompt_tokens??d.usage?.input_tokens??0
 meta.output+=d.usage?.completion_tokens||0
 return r
}})
s.listen(0,'127.0.0.1',async()=>{try{
 const base='http://127.0.0.1:'+s.address().port+'/api/'
 for(const group of [[0,1,9,10],[2,3,11,12],[4,5,6],[7,8]]){
 const start=Date.now()
 for(const task of group){
 const cookie=(await fetch(base+'health')).headers.get('set-cookie').split(';')[0]
 async function post(path,data){
 const r=await fetch(base+path,{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(data)})
 return r.json()
 }
 let prev,run
 for(const row of cases.filter(r=>r.task===task)){
 const {array,target,round,question,language,id}=row
 const key=JSON.stringify([task,array,target,round])
 if(prev!==key){
 run=await post('runs',{task,array,target,round})
 assert(run.id,JSON.stringify({task,array,error:run.error}))
 prev=key
 }
 await new Promise(r=>setTimeout(r,1350));meta={calls:0,http:[],input:0,output:0}
 const a=await post('tutor',{id:run.id,question,language,step:run.bug.frames.length})
 const result={id,attempt:crypto.createHash('sha256').update(run.id).digest('hex').slice(0,12),answer:a.answer,error:a.error,guarded:a.guarded,recovered:a.recovered,locked:a.locked,...meta}
 fs.appendFileSync(out,JSON.stringify(result)+'\n')
 console.log(id,a.guarded?'guard':a.error||'model')
 }
 }
 if(group[0]!==7)await new Promise(ok=>setTimeout(ok,Math.max(0,61500-(Date.now()-start))))
 }
 assert.deepEqual(snapshot(),plan.snapshot)
 const answers=fs.readFileSync(out,'utf8').trim().split('\n').map(JSON.parse)
 assert.equal(answers.length,100)
 assert.equal(new Set(answers.map(x=>x.attempt)).size,new Set(cases.map(x=>JSON.stringify([x.task,x.array,x.target,x.round]))).size)
}finally{s.close()}})
