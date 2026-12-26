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
  assert(await page.locator('video').evaluate(v=>v.duration>=88 && v.duration<96))
  if(!process.env.DEMO_URL)await page.goto(url+'?lang=hi')
  else await page.getByRole('link',{name:'हिन्दी'}).click()
  await page.locator('video').evaluate(async v=>{v.muted=true;await v.play()})
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.2)
  assert(await page.locator('video').evaluate(v=>v.src.endsWith('parakh-hi.mp4')&&v.duration>88))
  await page.getByText('Explore the recorded answers',{exact:false}).click()
  await page.waitForSelector('article')
  assert.equal(await page.locator('article').count(),100)
  await page.getByLabel('Verdict').selectOption('Miss')
  assert.equal(await page.locator('article:visible').count(),13)
  await page.getByLabel('Verdict').selectOption('Pass')
  assert.equal(await page.locator('article:visible').count(),87)
  console.log('Demo playback, responsive layout and 100 graded answers verified')
 }finally{await browser.close()}
})()
