const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {judge}=require('../web/engine')
const {create}=require('../server/main.cts')
const script=require('../web/walkthrough')
const app=create({dbFile:':memory:',key:'',accounts:{clientId:'fixture',url:'postgresql://localhost:1/unused'}})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const root=process.env.CHECK_SITE||'http://127.0.0.1:'+app.address().port
  const p=await browser.newPage()
  const errors=[],writes=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(r.method()==='POST')writes.push(new URL(r.url()).pathname)})
  p.setDefaultTimeout(9000)
  // Observe real browser decoding and speed up playback without simulating media events.
  await p.addInitScript(()=>{
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=function(){
    if(this.src.includes('/demo/')){
     window.clip=this
     this.playbackRate=3
    }
    return play.call(this)
   }
  })
  await p.goto(root+'/',{timeout:100000})
  const click=name=>p.click('#walk [data-action='+name+']')
  const ready=()=>p.waitForFunction(()=>window.clip?.currentTime>0&&!clip.paused)
  const values=()=>p.locator('#walkKeys span').evaluateAll(nodes=>nodes.map(n=>Number(n.textContent)))
  await p.click('#watchDemo')
  await ready()
  await click('play')
  assert(await p.evaluate(()=>clip.paused))
  const positive=await values()
  await click('next')
  const result=async a=>{
   const r=judge(1,a,null)
   assert.deepEqual(await p.locator('#walkDetail b').allTextContents(),[String(r.expected),String(r.returned)])
  }
  await result(positive)
  await click('next')
  await click('next')
  const negative=await values()
  assert.deepEqual(negative,positive.map(n=>-n))
  await result(negative)
  await click('back')
  await click('language')
  for(const [width,height] of [[320,568],[390,844],[640,360],[1020,615],[1366,768]]){
   await p.setViewportSize({width,height})
   assert(await p.locator('#walk').evaluate(d=>d.scrollWidth<=d.clientWidth&&d.scrollHeight<=d.clientHeight+1),'overflow '+width)
  }
  await click('play')
  await ready()
  await click('mute')
  assert(await p.evaluate(()=>clip.paused))
  await click('mute')
  await ready()
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>clip.paused&&!document.querySelector('#walk').open)
  await p.click('#watchDemo')
  for(const lang of ['hi','en']){
   if(lang==='en'){await click('language');await click('play')}
   for(let i=0;i<script[lang].length;i++){
    await p.waitForFunction(([lang,i])=>document.querySelector('#walk').lang===lang&&document.querySelector('#walkCount').textContent.includes((i+1)+' /')&&clip.src.includes('/demo/'+lang+'-')&&!clip.paused&&clip.currentTime>0,[lang,i])
    assert.equal(await p.textContent('#walkText'),script[lang][i][1])
    if(i===4)await p.waitForSelector('#walkKeys .current',{timeout:4000})
   }
   await p.waitForFunction(()=>clip.ended&&document.querySelector('#walk [data-action=play]').textContent.includes('↻'))
   console.log(lang,'all clips played and trace advanced')
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(writes,[])
  await click('next')
  if(await p.locator('#landingAccount').evaluate(el=>!el.hidden))await p.click('#continueGuest')
  await p.waitForSelector('#desk')
  assert.equal(await p.textContent('#nameLab'),'Maximum element')
  assert.deepEqual(errors,[])
  if(!process.env.CHECK_SITE){
   const g=await browser.newPage()
   g.setDefaultTimeout(6000)
   await g.route('**/api/auth/challenge',r=>r.fulfill({json:{nonce:'test',clientId:'fixture'}}))
   await g.route('**/api/auth/google',r=>r.fulfill({json:{ok:true}}))
   await g.goto(root+'/')
   await g.evaluate(()=>{
    window.google={accounts:{id:{
     initialize:({callback})=>callback({credential:'mock'}),
     renderButton:()=>{}
    }}}
   })
   await g.click('#watchDemo')
   for(const step of script.en)await g.click('#walk [data-action=next]')
   await g.click('.googleLaunch')
   await g.waitForURL('**/lab?practice=maximum*',{waitUntil:'commit'})
   // No account was created by the mock, so confirm the gate again.
   await g.click('#continueGuest')
   await g.waitForSelector('#desk')
   assert.equal(await g.textContent('#nameLab'),'Maximum element')
   await g.close()
  }
  console.log('Real verdicts, controls, layouts, guest handoff and no demo writes passed')
 }finally{await browser.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
