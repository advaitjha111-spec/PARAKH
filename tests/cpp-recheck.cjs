// Reuse only real compiler artifacts from the frozen baseline, never its answers.
const fs=require('fs'), assert=require('assert/strict')
assert(process.argv.includes('--live')&&process.env.SARVAM_API_KEY)
const app=require('../server/main.cts').create({dbFile:':memory:'})
const dir='evidence/cpp-gargi-100/',out='evidence/cpp-36/'
fs.mkdirSync(out,{recursive:true})
const plan=JSON.parse(fs.readFileSync(dir+'plan.json'))
const baseline=fs.readFileSync(dir+'answers.jsonl','utf8').trim().split('\n').map(JSON.parse)
const file=out+'answers.jsonl'
assert(!fs.existsSync(file),'Never overwrite an evaluation')
;(async()=>{
 await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
 const base='http://127.0.0.1:'+app.address().port+'/api/'
 const cookie=(await fetch(base+'health')).headers.get('set-cookie').split(';')[0]
 for(const [index,item] of plan.entries()){
  let previous=''
  for(const {id,question,language} of item.questions){
   const start=Date.now()
   const {result,state}=baseline.find(r=>r.id===id)
   const body={source:item.source,stdin:item.input,expected:item.goal,result:state+'\n'+result,previous,language,question}
   const r=await fetch(base+'cpp/ask',{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
   const {answer,error}=await r.json()
   if(answer)previous=(question+'\n'+answer).slice(0,2400)
   fs.appendFileSync(file,JSON.stringify({index,id,status:r.status,answer,error,ms:Date.now()-start})+'\n')
   console.log(id,r.status,Date.now()-start)
   await new Promise(ok=>setTimeout(ok,Math.max(0,6200-Date.now()+start)))
  }
 }
})().finally(()=>app.close())
