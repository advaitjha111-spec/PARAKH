const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const app=require('../server/main.cts').create({key:'mock',dbFile:':memory:',request:async()=>{throw Error('offline')}})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const url='http://127.0.0.1:'+app.address().port
  const p=await browser.newPage({reducedMotion:'reduce'})
  p.setDefaultTimeout(4500)
  p.on('dialog',d=>d.accept())
  await p.route('**/api/cpp/ask',r=>r.fulfill({json:{answer:'Check the loop condition.',ticket:'local'}}))
  await p.route('**/api/cpp/listen',r=>r.fulfill({json:{audio:'AA=='}}))
  await p.addInitScript(()=>{
   window.Audio=class{
    paused=true
    constructor(src){this.src=src}
    async play(){this.paused=false}
    pause(){this.paused=true}
   }
  })
  for(const [width,height] of [[320,568],[390,844],[1024,576],[1366,768]]){
   await p.setViewportSize({width,height})
   for(const route of ['','lab','generate','guides','dashboard','challenges','playground/']){
    await p.goto(url+'/'+route)
    await p.waitForSelector(route==='playground/'?'#askCpp':'#translateBrief',{state:'attached'})
    await p.waitForTimeout(130)
    const issues=await p.evaluate(()=>{
     const problems=[]
     for(const el of document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea')){
      const r=el.getBoundingClientRect()
      if(!r.width||!r.height||!el.checkVisibility()||el.closest('[inert]'))continue
      const label=el.getAttribute('aria-label')||el.innerText?.trim()||el.labels?.[0]?.innerText||el.title
      const key=el.id||label?.slice(0,14)||el.className
      if(!label)problems.push('unnamed '+key)
      if((r.right>innerWidth+1||r.left< -1)&&!el.closest('[role=tablist]'))problems.push('outside '+key)
      if(el.tagName==='BUTTON'&&(r.height<24||r.width<24))problems.push('tiny '+key)
     }
     return [...new Set(problems)]
    })
    assert.deepEqual(issues,[],width+' /'+route+' '+issues.join(', '))
    if(route==='playground/'){
     await p.waitForSelector('#askCpp')
     await p.click('#askCpp')
     for(const id of ['readResult','readAnswer','stepListen','haltOutput','haltAnswer','stepStop','questionMic','valuesMic','goalMic']){
      assert.equal(await p.locator('#'+id+' svg[aria-hidden=true]').count(),1,id)
      assert.ok(await p.getAttribute('#'+id,'aria-label'),id)
     }
     assert.ok(await p.evaluate(()=>helper.scrollWidth<=helper.clientWidth+1))
     await p.fill('#question','Why does this loop stop?')
     await p.click('#send')
     await p.click('#readAnswer')
     await p.keyboard.press('Escape')
     await p.waitForSelector('#voiceConsent',{state:'hidden'})
     await p.click('#readAnswer')
     await p.click('#voiceAccept')
     await p.waitForSelector('#readAnswer[aria-label="Pause Gargi reply"]')
     await p.click('#readAnswer')
     await p.waitForSelector('#readAnswer[aria-label="Resume Gargi reply"]')
     await p.click('#readAnswer')
     await p.click('#haltAnswer')
     assert.equal(await p.evaluate(()=>document.activeElement.id),'readAnswer')
     assert.equal(await p.getAttribute('#readAnswer','aria-label'),'Listen to Gargi reply')
     await p.keyboard.press('Escape')
     await p.waitForSelector('#helper',{state:'hidden'})
    }
   }
  }
  console.log('Seven routes at four sizes passed control names, minimum sizes, boundaries and playground voice icon checks')
 }finally{await browser.close();app.close()}
})()
