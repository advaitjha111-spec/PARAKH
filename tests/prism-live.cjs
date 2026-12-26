const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
if(!process.argv.includes('--live')||!process.env.SARVAM_API_KEY)throw Error('Explicit --live and server key required')
const phase34=process.argv.includes("--phase34")
const plan=phase34?"evidence/gargi-34/plan.json":process.argv.includes('--phase28')?'evidence/gargi-28/plan.json':'evidence/gargi-18/plan.json'
const {cases}=JSON.parse(fs.readFileSync(plan))
const files=[plan,'web/engine.js',...fs.readdirSync('server').sort().map(f=>'server/'+f)]
const hashes=()=>Object.fromEntries(files.map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]))
const snapshot=hashes()
const dir='evidence/gargi-replay-'+Date.now()
fs.mkdirSync(dir)
fs.writeFileSync(dir+'/snapshot.json',JSON.stringify(snapshot,null,2))
const {AsyncLocalStorage}=require('node:async_hooks')
const tags=new AsyncLocalStorage()
let count=0
const server=require('../server/main.cts').create({dbFile:':memory:',request:async(url,opts)=>{
 const m=tags.getStore()
 assert(['https://api.sarvam.ai/v2/systemone','https://api.sarvam.ai/v2/chat/completions'].includes(url))
 assert(++count<=600)
 const r=await fetch(url,{...opts,redirect:'error'})
 const d=await r.clone().json().catch(()=>({}))
 const review=d.answers?.review
 m.calls.push({model:url.endsWith('systemone')?'Prism':'105B',status:r.status,input:d.usage?.input_tokens??d.usage?.prompt_tokens,output:d.usage?.output_tokens??d.usage?.completion_tokens,choice:review?.choice,confidence:review?.confidence})
 return r
}})
const [handler]=server.listeners('request')
const meta=new Map()
server.removeListener('request',handler)
server.on('request',(req,res)=>tags.run(meta.get(req.headers['x-case']),()=>handler(req,res)))
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
server.listen(0,'127.0.0.1',async()=>{try{
 console.log(dir)
 const base='http://127.0.0.1:'+server.address().port+'/api/'
 async function taskGroup(t){
 const cookie=(await fetch(base+'health')).headers.get('set-cookie').split(';')[0]
 let last,run
 for(const row of cases.filter(c=>c.task===t)){
  const {id,task,array,target,question,language}=row
  const data={id,calls:[]}
  meta.set(String(id),data)
  const post=async(path,b)=>(await fetch(base+path,{method:'POST',headers:{cookie,'content-type':'application/json','x-case':String(id)},body:JSON.stringify(b)})).json()
  const k=JSON.stringify([array,target])
  if(k!==last){run=await post('runs',{task,array,target});assert(run.id);last=k}
  const a=await post('tutor',{id:run.id,question,language,step:row.step??run.bug.frames.length})
  fs.appendFileSync(dir+'/live.jsonl',JSON.stringify({...data,answer:a.answer,error:a.error,guarded:a.guarded,recovered:a.recovered,locked:a.locked})+'\n')
  console.log(id,a.error||data.calls.map(c=>c.choice||c.status).join(','))
  await sleep(phase34||process.argv.includes('--phase28')?1700:700)
 }
 }
 for(const group of [[0,1,9,10],[2,3,11,12],[4,5,6],[7,8]]){
 const start=Date.now()
 await Promise.all(group.map(taskGroup))
 if(group[0]!==7)await sleep(Math.max(0,62000-(Date.now()-start)))
 }
 assert.deepEqual(hashes(),snapshot)
 console.log('Finished',count)
}finally{server.close()}})
