const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {create}=require('../server/main.cts')
const app=create({dbFile:':memory:',accounts:{clientId:'fixture',url:'postgresql://localhost:1/unused'}})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const root=process.env.CHECK_SITE||'http://127.0.0.1:'+app.address().port
  for(const [width,path] of [[320,''],[390,'lab'],[1020,'challenges'],[1366,'guides'],[720,'generate'],[900,'dashboard']]){
   const p=await browser.newPage({viewport:{width,height:720},reducedMotion:'reduce'})
   p.setDefaultTimeout(10000)
   if(!process.env.CHECK_SITE)await p.route('https://accounts.google.com/**',r=>r.abort())
   await p.goto(root+'/'+path,{timeout:90000})
   if(!path){
    await p.waitForSelector('#landingAccount')
    if(!process.env.CHECK_SITE){
     const checks=await p.evaluate(async()=>{
      const icon=new Image()
      icon.src=document.querySelector('link[rel=icon]').href
      await icon.decode()
      const nav=document.querySelector('#landing'),account=document.querySelector('#landingAccount')
      const original=nav.className,label=account.textContent,checks=[]
      for(const theme of ['','cream','rust']){
       nav.classList.remove('cream','rust')
       if(theme)nav.classList.add(theme)
       for(const text of ['Sign in','Profile','Reconnect']){
        account.textContent=text
        const box=account.getBoundingClientRect()
        checks.push(getComputedStyle(account).color===getComputedStyle(nav.querySelector('.topstrip')).color&&
         box.left>=nav.querySelector('.brand').getBoundingClientRect().right&&box.right<=nav.querySelector('.enterlab').getBoundingClientRect().left)
       }
      }
      account.textContent=label
      nav.className=original
      return checks
     })
     assert(checks.every(Boolean),'account contrast and placement across landing themes')
    }
    const box=await p.locator('.enterlab').first().boundingBox()
    assert(box.x+box.width<=width)
    await p.click('.enterlab')
   }
   await p.waitForSelector('#continueGuest')
   const choice=p.getByRole('dialog',{name:/Welcome to PARAKH/})
   assert(await choice.isVisible())
   assert(await choice.evaluate(el=>el.scrollWidth<=el.clientWidth))
   assert(await p.isHidden('#desk'))
   assert.equal(await choice.getByText('Guest progress stays in this browser.',{exact:true}).count(),1)
   assert(await p.evaluate(()=>document.querySelector('#profileName').getBoundingClientRect().bottom<=document.querySelector('.googleLaunch').getBoundingClientRect().top))
   if(!process.env.CHECK_SITE&&width===390){
    await p.route('**/api/auth/challenge',route=>route.fulfill({status:503,json:{}}))
    await p.click('.googleLaunch')
    await p.getByText(/Sign-in did not finish/).waitFor()
    assert(await p.isEnabled('#continueGuest'))
    assert(await p.isEnabled('.googleLaunch'))
   }
   if(!path){
    await p.keyboard.press('Escape')
    await p.waitForSelector('#modal',{state:'hidden'})
    await p.click('#landingAccount')
    await p.waitForSelector('#continueGuest')
    assert(await choice.isVisible())
    await p.click('#close')
    await p.click('.enterlab')
    await p.waitForSelector('#continueGuest')
   }
   await p.click('#continueGuest')
   await p.waitForFunction(name=>location.hash==='#/'+name,path||'lab')
   assert(await p.isHidden('#modal'))
   await p.goto(root+'/lab')
   await p.waitForSelector('#desk')
   assert(await p.isHidden('#modal'))
   await p.close()
   console.log(width,path||'home','passed')
  }
 }finally{await browser.close();app.close()}
})()
