const assert=require('node:assert/strict')
const {reviewDraft}=require('../server/prism.cts')
const {create}=require('../server/main.cts')
const response=(choice,confidence=.95)=>({model:'sarvam-prism',answers:{review:{
 type:'choice',choice,confidence,probabilities:Object.fromEntries(['SAFE','LEAK','WRONG','OMIT'].map(k=>[k,k===choice ? .97 : .01]))
}}})
async function test(){
 for(const label of ['LEAK','SAFE','WRONG','OMIT']){
  const verdict=await reviewDraft(async(url,b)=>{
   assert.equal(url,'v2/systemone')
   assert.equal(b.model,'sarvam-prism')
   assert.equal(b.questions.review.type,'choice')
   assert.equal(b.state.draft,'example')
   assert.deepEqual(b.state.array,[42,-5])
   return response(label)
  },{array:[42,-5]},'example',true)
  assert.equal(verdict,label)
 }
 const mismatch=response('SAFE')
 mismatch.answers.review.probabilities={SAFE:.1,WRONG:.9,LEAK:0,OMIT:0}
 for(const value of [null,{},response('UNKNOWN'),response('SAFE',.4),mismatch,response('SAFE',NaN)]){
  assert.equal(await reviewDraft(async()=>value||{}, {},'x',false),undefined)
 }
 let drafts=0,reviews=0
 const app=create({key:'mock',dbFile:':memory:',request:async(url,o)=>{
  const p=JSON.parse(o.body)
  if(url.endsWith('/systemone')){
   assert.equal(p.state.question,'Which number is greatest?')
   assert.equal(p.state.expected,-8)
   assert.equal(p.state.returned,0)
   return Response.json(response(++reviews===1?'WRONG':'SAFE'))
  }
  if(JSON.parse(p.messages[1].content).draft)return Response.json({choices:[{message:{content:'SAFE'}}]})
  const content=++drafts===1?'Zero.':'The greatest number is -8.'
  return Response.json({choices:[{message:{content}}]})
 }})
 await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
 try{
  const root='http://127.0.0.1:'+app.address().port+'/api/'
  const cookie=(await fetch(root+'health')).headers.get('set-cookie').split(';')[0]
  const post=async(path,body)=>(await fetch(root+path,{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(body)})).json()
  const run=await post('runs',{task:1,array:[-8,-24]})
  const reply=await post('tutor',{id:run.id,question:'Which number is greatest?',step:1,language:'English'})
  assert.equal(reply.answer,'The greatest number is -8.')
  assert.deepEqual([drafts,reviews],[2,2])
 }finally{app.close()}
 console.log('Prism verdicts, confidence, evidence, invalid replies and correction passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
