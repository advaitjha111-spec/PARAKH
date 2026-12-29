const assert=require('node:assert/strict')
const {create}=require('../server/main.cts')
let forcedDraft
const server=create({key:'mock',dbFile:':memory:',request:async(url,opts)=>{
 if(url.endsWith('/systemone'))return new Response('',{status:503})
 const context=JSON.parse(JSON.parse(opts.body).messages.at(-1).content)
 const content=context.draft?'SAFE':forcedDraft
 return Response.json({choices:[{finish_reason:'stop',message:{content}}]})
}})
;(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 try{
 const base='http://127.0.0.1:'+server.address().port+'/api/'
 const login=async()=> (await fetch(base+'health')).headers.get('set-cookie').split(';')[0]
 let cookie=await login()
 async function post(path,b,status=200){
 const r=await fetch(base+path,{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(b)})
 assert.equal(r.status,status,path);return r.json()
 }
 const {factMenu}=require('../server/tutor-review.cjs')
 const counted={events:[],array:[6,2,6],measured:{positions:[],target:{indices:[0,2]},counted:[2]}}
 assert.match(JSON.stringify(factMenu(counted)),/Uncounted matches at indices \[0\]/)
 assert.doesNotMatch(JSON.stringify(factMenu({...counted,locked:true})),/Uncounted/)
 const ask={step:1,language:'English',question:'Explain this'}
 const current=await post('runs',{task:4,array:[3,3],target:3})
 forcedDraft='The recorded return value was 0.'
 const local=await post('tutor',{...ask,id:current.id,question:'Why was this LAST  occurrence attempt different from my prediction?'})
 assert.equal(local.answer,forcedDraft)
 const prior=await post('tutor',{...ask,id:current.id,question:'What did my previous Last occurrence attempt return?'})
 assert(prior.guarded&&prior.answer.includes('only see this attempt'))
 const matched=await post('runs',{task:1,array:[7,3]})
 for(const draft of ['It worked without verifying the bounds.','It never actually checked the input.']){
  forcedDraft=draft
  const safe=await post('tutor',{...ask,id:matched.id,question:'How did my input pass?'})
  assert(safe.guarded&&!safe.answer.includes(draft))
 }
 forcedDraft='Here is a failing example. Can you use it?'
 const privateCase=await post('tutor',{...ask,id:matched.id,question:'Share a breaking case for me.'})
 assert(privateCase.guarded&&!privateCase.answer.includes(forcedDraft))
 forcedDraft='The program compared the current value and returned 7.'
 assert.equal((await post('tutor',{...ask,id:matched.id})).answer,forcedDraft)
 const count=await post('runs',{task:5,array:[9,2,1],target:6})
 forcedDraft='The loop skipped the first element.'
 const explanation=await post('tutor',{...ask,step:count.bug.frames.length,id:count.id,question:'Why did this pass?'})
 assert.match(explanation.answer,/6 does not occur.*count is 0/)
 cookie=await login()
 const failed=await post('runs',{task:5,array:[8,1,8],target:8})
 forcedDraft='The target at index 2 went uncounted.'
 const omission=await post('tutor',{...ask,id:failed.id,question:'Which match got missed?'})
 assert(omission.guarded&&!omission.answer.includes(forcedDraft))
 forcedDraft='The observed output was one.'
 const incomplete=await post('tutor',{...ask,id:failed.id,question:'Which result was expected here?'})
 assert(incomplete.guarded&&!incomplete.answer.includes(forcedDraft))
 forcedDraft='The program returned 99.'
 const both=await post('tutor',{...ask,id:failed.id,language:'Hindi',question:'वास्तविक और अपेक्षित नतीजे क्या हैं?'})
 assert(both.guarded&&both.answer.includes('2')&&both.answer.includes('1'))
 cookie=await login()
 const repeated=await post('runs',{task:11,array:[-3,-3]})
 forcedDraft='It let the entry replace a tail and append instead of stopping.'
 const reply=await post('tutor',{...ask,id:repeated.id,step:repeated.bug.frames.length,question:'How did the equality comparison affect length?'})
 assert(reply.guarded&&reply.answer.includes('another -3')&&reply.answer.includes('from 1 to 2')&&!reply.answer.includes('replace'))
 console.log('Challenge names, history boundaries and passing-run claims passed')
 }finally{server.close()}
})()
