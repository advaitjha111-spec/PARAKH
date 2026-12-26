const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {create}=require('../server/main.cts')
const app=create({dbFile:':memory:',key:''})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const base=process.env.CHECK_SITE||'http://127.0.0.1:'+app.address().port
  for(const width of [320,390,1020,1366]){
   const p=await browser.newPage({viewport:{width,height:width<400?760:660},reducedMotion:'reduce'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(12000)
   await p.goto(base+'/dashboard',{timeout:90000})
   if(await p.locator('#continueGuest').count())await p.click('#continueGuest')
   else if(process.env.CHECK_SITE)await p.click('#continueGuest')
   await p.waitForSelector('#mastery button')
   const totals=()=>p.innerText('#practiceTotals')
   assert.match(await totals(),/0 days.*0 of 13/)
   assert.equal(await p.locator('#mastery button').count(),13)
   const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width)
   await fit()
   const goHome=()=>p.getByRole('button',{name:'Dashboard',exact:true}).first().click()
   await p.locator('.feature button').click()
   const test=async input=>{
    await p.fill('#values',input)
    const done=p.waitForResponse(r=>r.url().endsWith('/api/runs'))
    await p.click('.controls button[type=submit]')
    assert.equal((await done).status(),200)
    await goHome()
   }
   await test('1, 3, 5, 9')
   await p.reload()
   await p.waitForSelector('#mastery button')
   assert.match(await totals(),/1 day .*0 of 13/)
   await p.click('.feature button')
   assert.equal(await p.inputValue('#values'),'1, 3, 5, 9')
   await test('1, 5, 5, 5, 9')
   assert.match(await p.innerText('.feature .mono'),/round 2/i)
   await p.click('#savedCases button')
   await p.waitForSelector('#analysis')
   await goHome()
   assert.equal(await p.locator('.stats strong').first().innerText(),'2')
   await p.click('.feature button')
   await test('5, 8')
   assert.match(await totals(),/1 day .*1 of 13/)
   await fit()
   if(process.env.DASH_CAPTURE)await p.screenshot({path:process.env.DASH_CAPTURE+width+'.png',fullPage:true})
   if(!process.env.CHECK_SITE){
    assert.deepEqual(await p.evaluate(()=>{
     const days=[1,2,3,5].map(d=>({at:+new Date(2026,0,4-d,22)}))
     return [4,5,6].map(d=>streakCount(days,new Date(2026,0,d)))
    }),[3,0,0])
    await p.evaluate(()=>{
     loadStudent({name:'Test Learner',session:'fixture',runs:[{i:1,at:Date.now(),fail:true,a:[-3,-2],id:'one'},{i:0,at:Date.now(),fail:true,a:[1,5,5,5,9],t:5,id:'two'}],progress:[{task:1,highest:1},{task:0,highest:1}],vivas:[{task:0,step:2,level:'retry',runId:'two'}]})
    })
    assert.match(await p.innerText('#practiceTitle'),/Test/)
    assert.match(await p.innerText('.focus h3'),/First occurrence/)
    await p.click('.grid .focus button')
    assert.equal(await p.inputValue('#values'),'1, 5, 5, 5, 9')
    assert.equal(await p.evaluate(()=>pos),1)
    await goHome()
    await p.click('#ratingList button')
    assert.equal(await p.inputValue('#values'),'1, 5, 5, 5, 9')
    assert.equal(await p.evaluate(()=>pos),1)
    await goHome()
    for(let j=0;j<13;j++){
     await p.evaluate(i=>{logbook=[{i,at:Date.now(),fail:false}];activity()},j)
     await fit()
    }
   }
   assert.deepEqual(errors,[])
   await p.close()
   console.log(width,'dashboard progress, resume, replay and layout passed')
  }
 }finally{await browser.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
