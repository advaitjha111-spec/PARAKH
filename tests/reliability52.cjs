'use strict'
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {createLimits}=require('../server/limits.cts')
const {create}=require('../server/main.cts')
const {verify}=require('../web/engine')

function timing(){
 let now=0
 const rules=createLimits(()=>now)
 // Speech, then draft/review, correction and playback for three exchanges.
 for(const calls of [1,4,4,5]){
  assert.equal(rules.action('a'),0)
  for(let i=0;i<calls;i++)assert.equal(rules.provider('a'),0)
 }
 for(let i=0;i<6;i++)assert.equal(rules.action('a'),0)
 assert.equal(rules.action('a'),60000)
 for(let i=0;i<2;i++)assert.equal(rules.provider('a'),0)
 assert(rules.provider('a')>0)
 for(let i=0;i<14;i++)assert.equal(rules.provider('b'),0)
 assert.equal(rules.provider('c'),60000)
 now=59999
 assert.equal(rules.action('a'),1)
 assert.equal(rules.provider('c'),1)
 now++
 assert.equal(rules.action('a'),0)
 for(let i=0;i<10;i++)assert.equal(rules.provider('a'),0)
 assert.equal(rules.provider('a'),6000)
 now+=6000
 assert.equal(rules.provider('a'),0)
}

async function grading(){
 const db=new DatabaseSync(':memory:')
 const store=require('../server/store.cts')(db)
 const reply=(status,data)=>({status,...data})
 const {witness:{array}}=verify(1,0,37)
 try{
  for(const [p,confidence,expected] of [
    [.85,.7,'supported'],[.8,.6,'supported'],[.79,.58,'unconfirmed'],
    [.95,.81,'unconfirmed'],[.05,.9,'retry'],[NaN,1,'unconfirmed']
  ]){
   const owner=String(p)
   const {id}=store.run(owner,'/api/runs',{task:1,array},reply)
   let unavailable=true
   const viva=require('../server/viva.cts').createViva(db,async(path,body)=>{
    if(path==='v2/systemone'){
     assert(body.state.referenceReport)
     if(unavailable)throw Error('quota')
     return {model:'sarvam-prism',answers:{credit:{type:'choice',choice:p>.5?'SUPPORTED':'INCOMPLETE',
      confidence,probabilities:{SUPPORTED:p,INCOMPLETE:1-p}}}}
    }
    const input=JSON.parse(body.messages[1].content)
    assert(!input.referenceReport)
    if(input.previousExchange)return {choices:[{message:{content:JSON.stringify({
      step:1,level:'partial',observation:input.previousExchange.answer,feedback:'The initial value matters.'
    })}}]}
    const content=input.answer?JSON.stringify({step:1,level:'supported',feedback:'The initial value matters.',question:'What would happen with an entirely different array?'}):'Why did this fail?'
    return {choices:[{message:{content}}]}
   })
   const turn=extra=>viva(owner,{id,language:'English',...extra},reply)
   const {ticket}=await turn({})
   const input={ticket,answer:'The initial value exceeds every entry.'}
   await assert.rejects(turn(input),/quota/)
   unavailable=false
   const graded=await turn(input)
   assert.equal(graded.assessment.level,expected)
   assert.match(graded.question,/step 1, how did line/)
   assert.doesNotMatch(graded.question,/different array/)
   assert.equal((await turn(input)).status,410)
   const last=await turn({ticket:graded.ticket,answer:'Could you repeat the question?'})
   assert.equal(last.assessment.level,'retry')
  }
 }finally{db.close()}
}

async function hosted(){
 let calls=0,allow=true
 const app=create({key:'fixture',dbFile:':memory:',hosting:{accept:()=>true,quota:()=>()=>allow},
  request:async()=>{calls++;return Response.json({choices:[{message:{content:'3'}}]})}})
 await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
 try{
  const base='http://127.0.0.1:'+app.address().port
  const cookie=(await fetch(base+'/api/health')).headers.get('set-cookie').split(';')[0]
  const post=()=>fetch(base+'/api/topic',{method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify({topic:'pairs'})})
  allow=false
  const daily=await post()
  assert.equal(daily.status,429)
  assert.equal((await daily.json()).scope,'daily')
  assert(+daily.headers.get('retry-after')>0)
  allow=true
  for(let i=0;i<9;i++)assert.equal((await post()).status,200)
  const limited=await post()
  assert.equal(limited.status,429)
  assert(+limited.headers.get('retry-after')>0&&+limited.headers.get('retry-after')<=60)
  assert.equal(calls,9)
 }finally{app.close()}
}
timing()
grading().then(hosted).then(()=>console.log('Prism calibration, ticket recovery, burst and daily limits passed'))
