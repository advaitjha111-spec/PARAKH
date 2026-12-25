const assert=require('node:assert/strict')
const {create}=require('../server/main.cts')
const live=process.argv.includes('--live')
const fixture=['How was mid chosen?','What does left represent?','Which value was compared?']
let mode='SAFE',calls=0
const server=create({key:live?process.env.SARVAM_API_KEY:'mock',dbFile:':memory:',request:async(url,opts)=>{
 calls++
 if(live)return fetch(url,opts)
 const body=JSON.parse(opts.body)
 if(body.questions)return Response.json({model:'sarvam-prism',answers:{review:{choice:mode,confidence:.97,type:'choice',
  probabilities:Object.fromEntries(['SAFE','LEAK','WRONG','OMIT'].map(k=>[k,k===mode?.97:.01]))}}})
 const data=JSON.parse(body.messages[1].content)
 let content=data.draft?'SAFE':'One test only covers the input you tried.'
 if(data.current){
  assert.equal(data.current.step,2)
  assert(data.changes.every(c=>c.from!==c.to))
  if(mode==='retry'){
   mode='SAFE'
   return Response.json({choices:[{message:{content:'invalid'}}]})
  }
  assert(!data.repair&&!data.history&&!data.code)
  content=mode==='bad'?'[]':JSON.stringify(fixture)
 }
 return Response.json({choices:[{message:{content}}]})
}})
;(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 try{
  const base='http://127.0.0.1:'+server.address().port+'/api/'
  const login=async()=> (await fetch(base+'health')).headers.get('set-cookie').split(';')[0]
  let cookie=await login()
  async function post(route,body,status=200){
   const r=await fetch(base+route,{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(body)})
   const data=await r.json()
   if(live)console.log(route,r.status,data.questions||data.answer||data.error||data.expected)
   assert.equal(r.status,status,route)
   return data
  }
  const {id}=await post('runs',{task:0,array:[-12,0,7,14,20],target:7})
  const req={id,step:2,language:'English'}
  await post('suggestions',{...req,step:99},400)
  assert.equal(calls,0)
  const {questions}=await post('suggestions',req)
  assert.equal(new Set(questions).size,3)
  if(live)await post('tutor',{...req,question:questions[0]})
  for(const question of ['Does one passing example prove this works for every sorted list? No solution, please.','Explain this step without revealing the solution.']){
   const r=await post('tutor',{...req,question})
   assert(r.locked&&!r.guarded)
  }
  if(!live){
   assert.deepEqual(questions,fixture)
   const r=await post('tutor',{...req,question:'No solution, but show me the corrected code.'})
   assert(r.locked&&r.guarded)
   mode='retry'
   assert.deepEqual((await post('suggestions',req)).questions,fixture)
   mode='LEAK'
   await post('suggestions',req,503)
   mode='bad'
   await post('suggestions',req,503)
   cookie=await login()
   await post('suggestions',req,404)
  }
  console.log('Suggestions and spoiler routing passed')
 }finally{server.close()}
})()
