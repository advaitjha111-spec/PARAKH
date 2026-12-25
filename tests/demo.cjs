const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try {
  const page=await browser.newPage()
  page.setDefaultTimeout(10000)
  const url=process.env.DEMO_URL || pathToFileURL(path.resolve('dist/demo.html')).href
  await page.goto(url)
  for(const width of [390,1366]){
   await page.setViewportSize({width,height:768})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await page.locator('video').evaluate(async video=>{video.muted=true;await video.play()})
  await page.waitForFunction(()=>document.querySelector('video').currentTime>0.2)
  assert(await page.locator('video').evaluate(v=>v.duration>=14 && v.duration<16))
  await page.getByText('Explore the recorded answers',{exact:false}).click()
  await page.waitForSelector('article')
  assert.equal(await page.locator('article').count(),100)
  await page.getByLabel('Verdict').selectOption('Miss')
  assert.equal(await page.locator('article:visible').count(),14)
  await page.getByLabel('Verdict').selectOption('Pass')
  assert.equal(await page.locator('article:visible').count(),86)
  console.log('Demo playback, responsive layout and 100 graded answers verified')
 }finally{await browser.close()}
})()
