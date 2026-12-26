// Opt in with npm run test:deployed. Creates two synthetic attempts, no AI requests.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const origin='https://parakh-lab-wkzo.onrender.com'
async function check(browser,width,height){
 const phone=width<600
 const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion:'no-preference'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(15000)
 const click=selector=>phone?page.tap(selector):page.click(selector)
 try{
  const response=await page.goto(origin,{timeout:90000})
  assert.equal(response.status(),200)
  const ready=await page.request.get(origin+'/readyz')
  assert.equal((await ready.json()).ready,true)
  const health=await page.request.get(origin+'/api/health')
  assert.equal((await health.json()).voice,true,'Gargi is disabled')
  await page.waitForSelector('#heroSwitch')
  await page.waitForFunction(()=>document.querySelector('#labels').style.opacity==='0')
  await page.mouse.wheel(0,Math.round(height*.56))
  await page.waitForFunction(()=>document.querySelector('#labels').style.opacity==='1')
  assert.equal((await page.locator('.opening').boundingBox()).y,0)
  await page.mouse.wheel(0,Math.round(height*.25))
  await page.waitForFunction(()=>document.querySelector('.opening').getBoundingClientRect().top<0)
  await click('.enterlab')
  if((await health.json()).google)await click('#continueGuest')
  await page.waitForSelector('#values')
  await click('header nav button:has-text("Challenges")')
  await page.fill('#query','first occurrence')
  await click('#randomBtn')
  await page.waitForSelector('#desk')
  assert.equal(await page.innerText('#nameLab'),'First occurrence')
  await page.fill('#values','2, 5, 5, 5, 8')
  await page.fill('#goal','5')
  const saved=page.waitForResponse(r=>r.url()===origin+'/api/runs'&&r.request().method()==='POST')
  await click('.controls button[type=submit]')
  const result=await saved
  assert.equal(result.status(),200)
  const run=await result.json()
  assert.deepEqual([run.expected,run.returned],[1,2])
  await page.waitForSelector('#askStep')
  await click('#gargiToggle')
  await page.waitForSelector('#question')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#gargiPanel',{state:'hidden'})
  if(phone){
   await click('#codeToggle')
   assert.equal(await page.getAttribute('#codeToggle','aria-expanded'),'true')
  }
  await click('#viewRun')
  await page.waitForURL('**/results/'+run.id)
  await page.reload()
  await page.waitForSelector('#analysis')
  await page.press('#unified','Home')
  assert.match(await page.getAttribute('#unified','aria-valuetext'),/^Step 1 of .*Corrected line/)
  await click('#jump')
  assert.match(await page.getAttribute('#unified','aria-valuetext'),/^Step 4 of /)
  assert.deepEqual(errors,[])
  console.log(width+'x'+height+' passed: scroll, Surprise me, server verdict, Gargi panel, saved replay and divergence')
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const [w,h] of [[1020,615],[390,844]])await check(browser,w,h)
 }finally{await browser.close()}
})().catch(error=>{console.error(error.message.replace(/[a-f0-9-]{36}/ig,'[run]'));process.exitCode=1})
