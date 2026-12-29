const assert=require('node:assert/strict')
const {selectedFacts,factMenu,reviewPrompt}=require('../server/tutor-review.cjs')
const {evidence}=require('../server/tutor-evidence.cjs')
const {judge}=require('../web/engine')
const {DatabaseSync}=require('node:sqlite')
const db=new DatabaseSync(':memory:')
const store=require('../server/store.cts')(db)
const menu=[['a','2'],['b','7']]
assert.equal(selectedFacts('2, 1',menu),'b — 7. a — 2')
assert.equal(selectedFacts('1,1',menu),'a — 2')
for(const choice of ['0','-1','3','10000','2,3','1,1,2','1;2','1 extra','1.5','SAFE','<script>','']){
 assert.equal(selectedFacts(choice,menu),undefined)
}
assert.match(reviewPrompt(true,true),/Protect the solution/)
for(const [task,array,target] of [[3,[4,4,7],8],[8,[9,3,3,9]],[9,[0,0,0],0],[1,[-2,-9]],[6,[6,8,10,16]]]){
 const {bug,expected,returned}=judge(task,array,target,1)
 const events=bug.frames.map((f,i)=>({state:f.v,step:i+1,note:f.msg}))
 const measured=evidence(task,array,target,events,expected,returned)
 const options=factMenu({array,measured,events,returned,expected,target})
 assert(options.length>0)
 for(const [label,value] of options)assert.doesNotMatch(label+value,/undefined|NaN|Infinity|\[object Object\]/)
}
const run=store.run('q','/api/runs',{task:1,array:[-17,-8,-10]},(_,r)=>r)
const req={id:run.id,language:'English',step:1,question:'How wide is the range of values?'}
async function check(verdict,selection){
 let drafts=0,reviews=0,selections=0
 const ask=require('../server/tutor.cjs')(db,async(_,p)=>{
  if(p.model==='sarvam-prism')return {}
  const c=JSON.parse(p.messages[1].content)
  let content
  if(c.observations){
   selections++
   assert(!c.draft&&!c.code&&!c.repair)
   content=selection||String(c.observations.find(x=>x[1].includes('spread'))[0])
  }else if(c.draft){
   reviews++
   content=verdict
  }else{
   drafts++
   assert(!c.absoluteOutputDifference)
   content='The range spans 9.'
  }
  return {choices:[{finish_reason:'stop',message:{content}}]}
 }).ask
 const response=await ask('q',req,(_,r)=>r)
 if(verdict==='SAFE'){
  assert.equal(response.answer,'The range spans 9.')
  assert.deepEqual([drafts,reviews,selections],[1,1,0])
 }else{
  assert.deepEqual([drafts,reviews,selections],[1,1,1])
  assert(response.guarded)
  assert.doesNotMatch(response.answer,/arbitrary|The range spans/)
  if(!selection){
   assert(response.recovered)
   assert.match(response.answer,/-17, -8, 9/)
  }else assert(!response.recovered)
 }
}
;(async()=>{
 await check('SAFE')
 await check('WRONG')
 await check('SAFE but unsupported','arbitrary output')
 const blocked=require('../server/tutor.cjs')(db,async(_,p)=>{
  if(p.model==='sarvam-prism')return {}
  const c=JSON.parse(p.messages[1].content)
  return {choices:[{message:{content:c.draft?'WRONG':'Incorrect draft'}}]}
 }).ask
 const focused=await blocked('q',{...req,step:2,question:'What was best here?'},(_,r)=>r)
 assert(focused.guarded)
 assert.match(focused.answer,/#2 .*best/)
 db.close()
 console.log('Review verdicts, bounded selection, arithmetic scope and rejection checks passed')
})()

{
 const check=require('../server/tutor-evidence.cjs').contradiction
 const frames=[{v:{l:4}},{v:{l:2}},{v:{l:2}}]
 assert.ok(check('At step 3, the left boundary l was set to 2.',[],frames))
 assert.ok(check('Step 2: l changed to 7.',[],frames))
 assert.ok(!check('At step 2, l moved to 2.',[],frames))
 assert.ok(!check('At step 3, l is 2.',[],frames))
}

for(const [task,array] of [[10,[16,3,15]],[11,[6,6,3]]]){
 const {bug,expected,returned}=judge(task,array)
 const events=bug.frames.map((f,i)=>({state:f.v,step:i+1,note:f.msg,operation:f.op}))
 const m=evidence(task,array,undefined,events,expected,returned)
 if(task===10)assert.deepEqual(m.minimumGapPairs.map(p=>p.originalIndices),[[0,2]])
 else assert.deepEqual(m.tailWrites.map(w=>w.operation),['append','append','replace'])
}

{
 const check=require('../server/tutor-evidence.cjs').contradiction
 const result={expected:-6.5,returned:-6}
 assert.ok(check('The output is smaller by 0.5.',[],[],result))
 assert.ok(!check('The output is larger by 0.5.',[],[],result))
}
