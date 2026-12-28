const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const app=require('../server/main.cts').create({dbFile:':memory:',key:''})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  for(const width of [320,1020]){
   const p=await browser.newPage({viewport:{width,height:720},permissions:['clipboard-read','clipboard-write']})
   p.setDefaultTimeout(5000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto('http://127.0.0.1:'+app.address().port+'/dashboard')
   if(await p.locator('#continueGuest').count())await p.click('#continueGuest')
   await p.waitForSelector('#mastery button')
   await p.click('#weekPlan summary')
   const brief=()=>p.inputValue('#weekBrief')
   const fresh=await brief()
   assert.equal(fresh.split('\n').length,14)
   await p.evaluate(()=>{
    logbook=[{i:2,a:[54321],at:Date.now(),fail:false}]
    ratings=[{task:2,level:'partial',step:2,runId:'private-test'}]
    dashboard()
   })
   const summary=await brief()
   assert.match(summary,/1 attempts?, Viva partial/)
   assert.doesNotMatch(summary,/54321|private-test/)
   await p.click('#weekCopy')
   assert.equal((await p.evaluate(()=>navigator.clipboard.readText())).replace(/\r/g,''),summary)
   const set=async text=>{await p.fill('#weekReply',text);await p.click('#weekImport')}
   const buttons=p.locator('#weekDays button')
   for(const input of ['1 | incomplete','100 | bad '.repeat(7),'0 | text '.repeat(7)]){
    await set(input)
    assert.equal(await buttons.count(),0)
   }
   const rows=Array.from({length:7},(_,i)=>(i+3)+' | Explain step '+i+' <img src=x> '+('x'.repeat(60)))
   for(const sep of [' ','\n']){
    if(await p.isVisible('#weekEdit'))await p.click('#weekEdit')
    await set(rows.join(sep))
    assert(await p.isHidden('#weekSetup'))
    assert(await buttons.first().evaluate(el=>el===document.activeElement))
    assert.equal(await buttons.count(),7)
    assert.equal(await p.locator('#weekDays img').count(),0)
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   }
   await p.click('#weekEdit')
   await p.fill('#weekReply','Unfinished draft')
   await p.click('#weekCancel')
   assert(await p.isVisible('#weekDays'))
   assert.equal(await buttons.count(),7)
   await buttons.first().click()
   await p.waitForSelector('#values')
   assert.equal(await p.evaluate(()=>task),2)
   assert.deepEqual(errors,[])
   console.log(width,'Cowork summary, privacy, clipboard, import, layout and navigation passed')
   await p.close()
  }
 }finally{await browser.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
