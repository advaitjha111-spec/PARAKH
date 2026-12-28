const assert = require('node:assert/strict')
const db = new (require('node:sqlite').DatabaseSync)(':memory:')
const store = require('../server/store.cts')(db)
const {verify,tasks} = require('../web/engine')
const {contradiction} = require('../server/tutor-evidence.cjs')
const respond = (status,body)=>({status,...body})
const completion = content=>({choices:[{finish_reason:'stop',message:{content}}]})

async function test(){
  for(const text of ['9 - 5 = 2','8 ÷ 2 = 7','3 / 0 = 0','index 1 pe value 9','इंडेक्स १ पर मान ९'])
    assert.ok(contradiction(text,[9,3],[]),text)
  for(const text of ['9 - 5 = 4','8 ÷ 2 = 4','After sorting, value at index 1 is 9. Value at index 1 is 3.'])
    assert.ok(!contradiction(text,[9,3],[]),text)
  for(let task=0;task<tasks.length;task++){
    const owner='learner-'+task
    const {target,witness:{array}}=verify(task,0,37+task)
    const {id,status}=store.run(owner,'/api/runs',{task,array,...(target==null?{}:{target})},respond)
    assert.equal(status,200)
    let calls=0
    const viva=require('../server/viva.cts').createViva(db,async(path,b)=>{
      calls++
      if(path==='v2/systemone'){
        if(task%4===0)throw Error('offline')
        const support=[0,.6,.95,.95][task%4]
        return {model:'sarvam-prism',answers:{credit:{type:'choice',choice:'SUPPORTED',
          confidence:task%4===2?.81:2*support-1,probabilities:{SUPPORTED:support,INCOMPLETE:1-support}}}}
      }
      const ctx=JSON.parse(b.messages[1].content)
      assert.deepEqual(ctx.array,array)
      if(!ctx.answer){
        assert.ok(!ctx.comparison)
        return completion('What happened over the index range [0, '+(array.length-1)+']?')
      }
      assert.ok(ctx.comparison.observed)
      if(ctx.previousExchange)assert.equal(ctx.previousExchange.answer,'first response')
      else assert.equal(ctx.answer,'first response')
      return completion(JSON.stringify({level:ctx.previousExchange?'supported':'retry',
        feedback:ctx.previousExchange?'9 - 3 = 99':'The learner gave an unrelated example.',step:ctx.trace.length,question:'Which decision mattered here?'}))
    })
    const ask=(extra={},who=owner)=>viva(who,{id,language:['English','Hindi','Hinglish'][task%3],...extra},respond)
    const start=await ask()
    assert.equal(start.status,200)
    assert.equal((await ask()).ticket,start.ticket)
    assert.equal((await ask({},'other')).status,404)
    assert.equal(calls,1)
    const answer={ticket:start.ticket,answer:'first response'}
    const next=await ask(answer)
    assert.equal(next.assessment.level,'retry')
    assert.ok(next.assessment.feedback.includes(String(next.assessment.step)))
    assert.doesNotMatch(next.assessment.feedback,/unrelated example/)
    assert.equal((await ask(answer)).status,410)
    const last=await ask({ticket:next.ticket,answer:'second response'})
    assert.equal(last.done,true)
    assert.equal(last.assessment.level,task%4===3?'supported':'unconfirmed')
    assert.ok(last.assessment.feedback && !last.assessment.feedback.includes('9 - 3 = 99'))
    assert.equal(calls,4)
    if(task===1){
      let requests=0,context
      const {ask:tutor}=require('../server/tutor.cjs')(db,async(_,body)=>{
        requests++
        if(body.model==='sarvam-prism')return {}
        const c=JSON.parse(body.messages[1].content)
        if(c.draft)return completion('SAFE')
        context=c
        return completion('The trace records a comparison.')
      })
      const question=()=>tutor(owner,{id,language:'English',step:1,question:'Does the loop check the last position?'},respond)
      const [first,second]=await Promise.all([question(),question()])
      assert.equal(first.status,200)
      assert.deepEqual(first,second)
      assert.ok(context.code && context.executedLines.length)
      assert.equal(requests,3)

      let attempts=0
      const bounded=require('../server/tutor.cjs')(db,async(_,body)=>{
        attempts++
        if(body.model==='sarvam-prism')return {model:body.model,answers:{review:{
          type:'choice',choice:'SAFE',confidence:.97,probabilities:{SAFE:.97,WRONG:.01,OMIT:.01,LEAK:.01}
        }}}
        return completion(JSON.parse(body.messages[1].content).draft?'WRONG':'Unverified draft')
      })
      const result=await bounded.ask(owner,{id,step:1,language:'English',question:'How wide is the range of values?'},respond)
      assert.equal(attempts,5)
      assert.ok(result.guarded)
      assert.doesNotMatch(result.answer,/Unverified draft/)
    }
  }
  console.log('Viva lifecycle and evidence across '+tasks.length+' algorithms, tutor deduplication and arithmetic passed')
}
test().finally(()=>db.close())
