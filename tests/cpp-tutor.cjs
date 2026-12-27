const assert=require('node:assert/strict')
const {create,observations,conflict}=require('../server/cpp-tutor.cjs')
const snapshot={
 prior:{step:2,line:1,values:{x:'4',a:'[9,4,0]'}},
 selected:{step:3,line:2,values:{x:'-3',a:'[9,-3,0]'}}
}
const input={source:'int main(){int x=4,a[]={9,4,0};\na[1]=x-=7;}',stdin:'',expected:'',result:'Trace complete',
 language:'English',question:'What happened here?',previous:'',snapshot}
const t=observations(snapshot,input.source)
assert.deepEqual(t.changes.map(c=>c.name),['x','a[1]'])
assert.ok(conflict('At step 3, a[1] was 4.',t))
assert.ok(!conflict('At step 2, a[1] was 4.',t))
assert.ok(!conflict('For C++ integers, 7 / 2 = 3.',t))
const reply=content=>({choices:[{message:{content}}]})
async function check(){
 const {enabled}=require('../server/cpp-tutor.cjs')
 assert.equal(enabled({RENDER:'true'}),true)
 assert.equal(enabled({RENDER:'true',PARAKH_CPP_REVIEW:'0'}),false)
 assert.equal(enabled({PARAKH_CPP_REVIEW:' 1 '}),true)
 assert.equal(enabled({}),false)
 for(const label of ['SUPPORT','REJECT','CORRECT\nrecursive']){
  const calls=[]
  const revise=create(async(_,p)=>{
   calls.push(p.model)
   const content=calls.length===1?'original':calls.length===2?'CORRECT\nnew explanation':label
   return {choices:[{finish_reason:'stop',message:{content}}]}
  },null,true)
  const {body}=await revise('one',input)
  assert.deepEqual(calls,['glm5.3-flash','deepseekv4.1-flash-1214','gemma4'])
  assert.equal(body.answer==='new explanation',label==='SUPPORT')
  assert.equal(body.guarded,label!=='SUPPORT')
  assert.doesNotMatch(body.answer,/original/)
 }
 for(const [label,review] of [['SUPPORT','supported'],['REJECT','withheld'],['UNSURE','withheld'],
  ['SUPPORT plus extra','unavailable'],['length','unavailable'],['quota','unavailable'],['timeout','unavailable']]){
  const models=[]
  const reviewed=create(async(route,payload,signal)=>{
   models.push(payload.model)
   if(payload.model==='glm5.3-flash')return reply('Draft explanation')
   assert.equal(route,'v2/chat/completions')
   assert.ok(signal instanceof AbortSignal)
   const {draft,evidence}=JSON.parse(payload.messages[1].content)
   assert.equal(draft,'Draft explanation')
   assert.deepEqual(evidence.trace,t)
   if(['timeout','quota'].includes(label))throw Error(label)
   return {choices:[{finish_reason:label==='length'?'length':'stop',message:{content:label==='length'?'SUPPORT':label}}]}
  },null,true)
  const [first,second]=await Promise.all([reviewed('one',input),reviewed('one',input)])
  assert.deepEqual(models,['glm5.3-flash','deepseekv4.1-flash-1214'])
  assert.deepEqual(first,second)
  assert.equal(first.body.review,review)
  assert.equal(first.body.guarded,review!=='supported')
  assert.equal(first.body.answer.includes('Draft explanation'),review==='supported')
  if(first.body.guarded)assert.match(first.body.answer,/from 4 to -3/)
 }
 const rejected=create(async(_,p)=>p.model==='deepseekv4.1-flash-1214'
  ?{choices:[{finish_reason:'stop',message:{content:'REJECT'}}]}:reply('Bad draft'),
  async text=>'translated '+text,true)
 const fallback=await rejected('one',{...input,language:'Hindi',snapshot:null})
 assert.equal(fallback.body.guarded,true)
 assert.match(fallback.body.answer,/^translated /)
 assert.doesNotMatch(fallback.body.answer,/Bad draft/)
 let calls=0
 const ask=create(async(_,body)=>{
  calls++
  assert.deepEqual(JSON.parse(body.messages[1].content).trace,t)
  return reply('At step 3, x was 4.')
 })
 const [a,b,c]=await Promise.all([ask('one',input),ask('one',input),ask('two',input)])
 assert.equal(calls,4)
 assert.deepEqual(a,b)
 assert.ok(c.body.guarded)
 assert.match(a.body.answer,/from 4 to -3/)
 assert.equal((await ask('one',{...input,snapshot:{selected:{...snapshot.selected,line:99}}})).status,422)
 assert.equal(calls,4)
 let retries=0
 const recover=create(async()=>++retries===1?{choices:[{finish_reason:'length'}]}:reply('At step 3, x was -3.'))
 assert.equal((await recover('one',input)).body.guarded,false)
 assert.equal(retries,2)
 let quota=0
 const limit=create(async()=>{quota++;throw Error('quota')})
 await assert.rejects(limit('one',input),/quota/)
 assert.equal(quota,1)
 const seen=[]
 const app=require('../server/main.cts').create({dbFile:':memory:',key:'fixture',request:async(_,options)=>{
  const data=JSON.parse(JSON.parse(options.body).messages[1].content)
  seen.push(data)
  return Response.json(reply('Review the recorded values.'))
 }})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const base='http://127.0.0.1:'+app.address().port
  const cookie=(await fetch(base+'/api/health?view=session')).headers.get('set-cookie').split(';')[0]
  for(const result of ['Compilation error','Runtime error','Time limit exceeded','No run yet','Output differs','Trace complete']){
   const r=await fetch(base+'/api/cpp/ask',{method:'POST',headers:{cookie,'Content-Type':'application/json'},
    body:JSON.stringify({...input,result,snapshot:result==='Trace complete'?snapshot:null})})
   assert.equal(r.status,200)
   assert.equal(seen.at(-1).browserReport,result)
   assert.deepEqual(seen.at(-1).trace,result==='Trace complete'?t:null)
  }
 }finally{app.close()}
 console.log('C++ tutor checks passed for observation conflicts, isolation, quota, retries and six report states')
}
check()
