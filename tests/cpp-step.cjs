const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const live=process.argv.includes('--live')
if(live)assert(process.env.SARVAM_API_KEY)
const app=require('../server/main.cts').create({dbFile:':memory:',key:live?process.env.SARVAM_API_KEY:'fixture'})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(r=>app.listen(0,'127.0.0.1',r))
  const p=await browser.newPage({viewport:{width:1020,height:615}})
  p.setDefaultTimeout(35000)
  const bodies=[]
  p.on('request',r=>{if(r.url().endsWith('/api/cpp/ask'))bodies.push(r.postDataJSON())})
  let withheld=false
  if(!live)await p.route('**/api/cpp/ask',r=>r.fulfill({json:withheld
   ?{answer:'Review the trace.',guarded:true,review:'withheld'}
   :{answer:'Test response',guarded:false,review:'supported'}}))
  await p.goto('http://127.0.0.1:'+app.address().port+'/playground/')
  await p.waitForSelector('#askCpp')
  async function ask(q){
   if(q)await p.fill('#question',q)
   const [r]=await Promise.all([p.waitForResponse(r=>r.url().endsWith('/api/cpp/ask')),p.click('#send')])
   assert.equal(r.status(),200)
   await p.waitForSelector('#send:enabled')
   console.log(bodies.at(-1).question,(await r.json()).answer)
  }
  const samples=[
   ['int sum=11;\nint delta=-6;\nsum+=delta;\ncout<<sum;',3,'sum','What would the same statement produce if delta were positive six?'],
   ['int a[]={13,7,19};\na[1]+=a[0];\ncout<<a[1];',2,'a','Which array positions were left untouched?'],
   ['int mask=10;\nmask^=3;\ncout<<mask;',2,'mask','What happens if I repeat that operation once more?']
  ]
  for(const [body,step,key,follow] of samples){
   const count=bodies.length
   await p.fill('#code','#include <iostream>\nusing namespace std;\nint main(){\n'+body+'\n}')
   await p.click('#trace')
   await p.waitForSelector('#timeline[open]')
   for(let i=1;i<step;i++)await p.click('#after')
   await p.click('#askSnapshot')
   await p.click('#stepContext button')
   assert.equal(bodies.length,count)
   assert((await p.inputValue('#question')).includes(' '+key+' '))
   await ask()
   assert.equal(bodies.at(-1).previous,'')
   const snap=bodies.at(-1).snapshot
   assert.equal(snap.selected.step,step)
   assert.notEqual(snap.selected.values[key],snap.prior.values[key])
   await ask(follow)
   const prior=JSON.parse(bodies.at(-1).previous)
   assert.equal(prior[0].question,bodies.at(-2).question)
   assert.ok(prior[0].answer)
   if(!live){
    assert.match(await p.innerText('#askStatus'),/second model/)
    withheld=true
    await ask('Is this change guaranteed?')
    assert.doesNotMatch(await p.innerText('#askStatus'),/second model/)
    withheld=false
    await ask('Can you explain the earlier change again?')
    assert.equal(JSON.parse(bodies.at(-1).previous).length,2)
   }
   await p.click('#dismiss')
   assert(await p.isVisible('#timeline'))
   await p.click('#closeTrace')
   await p.click('#askCpp')
   assert(!await p.isVisible('#stepContext'))
   assert.equal(await p.innerText('#answer'),'')
   await p.click('#dismiss')
   await p.setViewportSize({width:360,height:720})
  }
 }finally{await browser.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
