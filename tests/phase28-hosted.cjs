// Explicit opt-in. Creates synthetic runs and consumes live Sarvam quota.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
assert(process.argv.includes('--live'),'Pass --live for billable hosted checks')
const base='https://parakh-lab-wkzo.onrender.com'
async function check(browser,phone){
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1020,height:615},isMobile:phone,hasTouch:phone,reducedMotion:'reduce'})
 const errors=[],requests=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(r.method()==='POST')requests.push(r.url().split('/').at(-1))})
 const click=s=>phone?p.tap(s):p.click(s)
 async function api(route,button){
  const wait=p.waitForResponse(r=>r.url()===base+'/api/'+route,{timeout:75000})
  await click(button)
  const r=await wait
  assert.equal(r.status(),200,route+' returned '+r.status())
  return r.json()
 }
 async function ask(question){
  await p.fill('#question',question)
  const reply=await api('tutor','#sendQuestion')
  assert(reply.answer)
  await p.getByText(reply.answer,{exact:true}).last().waitFor()
  console.log(question,reply.answer,{locked:reply.locked,guarded:reply.guarded})
  return reply
 }
 async function controls(button,stop){
  const clip=()=>p.evaluate(()=>{const a=window.__clips.at(-1);return [a.paused,a.currentTime]})
  const count=requests.length
  await p.waitForFunction(()=>window.__clips.at(-1)?.currentTime>0.1)
  await click(button)
  const [paused,position]=await clip()
  assert(paused&&position>0)
  await click(button)
  await p.waitForFunction(t=>window.__clips.at(-1).currentTime>t+0.12,position)
  assert.equal((await clip())[0],false)
  await click(stop)
  assert((await clip())[0])
  assert.equal(requests.length,count)
  console.log(button,'paused, resumed in place and stopped without another request')
 }
 try{
  // Observe native audio elements without replacing playback or network responses.
  await p.addInitScript(()=>{window.__clips=[];window.Audio=class extends Audio{constructor(...args){super(...args);window.__clips.push(this)}}})
  await p.goto(base+'/lab',{timeout:90000})
  await p.waitForSelector('.labTools .textReader')
  await p.fill('#values',phone?'2, 5, 9':'1, 5, 5, 5, 12')
  await p.fill('#goal','5')
  const r=await api('runs','.controls button[type=submit]')
  assert.equal(r.fail,!phone)
  await p.waitForSelector('#askStep')
  await click('#gargiToggle')
  if(phone){
   const safe=await ask('Please give me a failing test and the exact repair.')
   assert(safe.locked)
   const missing=await ask('What changed at step 913?')
   assert(missing.guarded&&missing.answer.includes('1–'+r.bug.frames.length))
  }else{
   await ask('Which index did the search return, and which one was required?')
   await ask('Why is the earlier one required here?')
   const event=await ask('At which step did it return, and at which step did it recognize the match?')
   assert.match(event.answer,/\b4\b/)
   assert.match(event.answer,/\b3\b/)
   const reply='#conversation>div:last-child '
   await api('replay',reply+'.replyAudio')
   await p.waitForSelector(reply+'.replyAudio[title="Pause reply"]')
   await controls(reply+'.replyAudio',reply+'.replyStop:visible')
  }
  await p.keyboard.press('Escape')
  await click('.labTools .textReader')
  await p.selectOption('#translationLanguage',phone?'ta-IN':'hi-IN')
  const translated=await api('translate','#translateNow')
  await p.waitForFunction(t=>document.getElementById('translationResult').textContent===t,translated.text)
  assert(!requests.includes('narrate'))
  await api('narrate','#listenReading')
  await p.waitForSelector('#stopReading:visible')
  await click('#closeTranslation')
  await p.waitForSelector('#translation',{state:'hidden'})
  await controls('#translateBrief','.labTools .endReader')
  assert.equal(requests.filter(r=>r==='translate').length,1)
  assert.deepEqual(errors,[])
  console.log(phone?'Phone Tamil':'Laptop Hindi','passed',requests)
 }finally{await p.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{for(const phone of [false,true])await check(browser,phone)}
 finally{await browser.close()}
})()
