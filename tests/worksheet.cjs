const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {create}=require('../server/main.cts')
const {parseFields}=require('../server/worksheet.cts')
const live=process.argv.includes('--live')
if(live)assert(process.env.SARVAM_API_KEY)
const hosted=process.argv.includes("--hosted")
assert(!(hosted&&live))
let scans=0,uploads=0
const server=hosted?null:create({dbFile:':memory:',key:live?process.env.SARVAM_API_KEY:'mock',request:async(url,opts)=>{
 assert(url.startsWith('https://api.sarvam.ai/doc-ai/v1/job/'))
 if(url.endsWith('/extract')){
  scans++
  assert.equal(opts.body.get('file').name,'input.jpg')
 }
 if(live){
  const response=await fetch(url,opts)
  const data=await response.clone().json().catch(()=>({}))
  console.log(url.split('/').at(-1),response.status,data.status??Object.keys(data))
  if(!response.ok)console.log(String(data.message||data.error?.message||data.detail?.[0]?.msg||'').slice(0,110))
  return response
 }
 return Response.json(url.endsWith('/extract')?{job_id:'sample'}:url.endsWith('/status')?{status:'completed'}:{result:{values:'[-12, -2, -2, 8, 19]',target:'-2'}})
}})
;(async()=>{
 for(const values of ['','0,,1','1,2.5','1,10001','+1;2','<script>',Array(21).fill(1).join(',')])assert.equal(parseFields({values}),null)
 assert.deepEqual(parseFields({values:'−2, 0',target:'unknown'}),{array:[-2,0],target:null})
 const browser=await chromium.launch({channel:'chrome'})
 try{
  if(server)await new Promise(done=>server.listen(0,'127.0.0.1',done))
  const p=await browser.newPage({viewport:{width:1020,height:615},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const root=hosted?'https://parakh-lab-wkzo.onrender.com':'http://127.0.0.1:'+server.address().port
  p.on('request',r=>{if(r.url()===root+'/api/worksheet'&&r.method()==='POST')uploads++})
  await p.goto(root+'/lab',{timeout:90000})
  const png=require('node:fs').readFileSync(require('node:path').join(__dirname,'../docs/parakh-sample.png'))
  if(hosted&&(await (await p.request.get(root+'/api/health')).json()).google)await p.click('#continueGuest')
  await p.waitForSelector('#photoInput')
  for(const width of [320,390,620,900,960,1020,1366]){
   await p.setViewportSize({width,height:615})
   const box=await p.locator('#photoInput').boundingBox()
   const run=await p.locator('.controls button[type=submit]').boundingBox()
   assert(box.y===run.y&&run.x>=box.x+box.width&&run.x+run.width<=width&&box.height===run.height&&box.y+box.height<615,'Scan placement '+width)
   if(process.env.SCAN_SHOTS)await p.screenshot({path:process.env.SCAN_SHOTS+'/top'+width+'.jpg',clip:{x:0,y:0,width,height:420}})
  }
  if(!hosted)assert.equal((await p.request.post(root+'/api/worksheet',{data:{}})).status(),415)
  if(!hosted)assert.equal((await p.request.post(root+'/api/worksheet',{headers:{'Content-Type':'image/jpeg'},data:Buffer.from('invalid')})).status(),400)
  const original=await p.inputValue('#values')
  const choose=async()=>{
   await p.click('#photoInput')
   await p.setInputFiles('#scanFile',{buffer:png,mimeType:'image/png',name:'worksheet.png'})
   await p.waitForSelector('#scanPreview')
  }
  await choose()
  await p.keyboard.press('Escape')
  assert.equal(uploads,0)
  await choose()
  assert.equal(uploads,0)
  const response=p.waitForResponse(r=>r.url().endsWith('/api/worksheet'),{timeout:40000})
  await p.click('#scanRead')
  const r=await response
  assert.equal(r.status(),200)
  await p.waitForSelector('#scanReview')
  assert.equal(uploads,1)
  if(!hosted)assert.equal(scans,1)
  assert.equal(await p.inputValue('#scanValues'),'-12, -2, -2, 8, 19')
  assert.equal(await p.inputValue('#scanGoal'),'-2')
  assert.equal(await p.inputValue('#values'),original)
  for(const [width,height] of [[320,568],[390,844],[1020,615]]){
   await p.setViewportSize({width,height})
   assert(await p.locator('#worksheet').evaluate(d=>d.scrollWidth<=d.clientWidth))
   if(process.env.SCAN_SHOTS)await p.screenshot({path:process.env.SCAN_SHOTS+'/scan'+width+'.jpg'})
  }
  await p.fill('#scanValues','9, 1')
  await p.click('#scanReview button')
  assert.match(await p.innerText('#scanStatus'),/sorted/)
  await p.fill('#scanValues','-12,-2,-2,8,20')
  await p.click('#scanReview button')
  assert.equal(await p.inputValue('#values'),'-12, -2, -2, 8, 20')
  assert.equal(await p.inputValue('#goal'),'-2')
  assert(await p.isHidden('#report'))
  await p.click('.controls button[type=submit]')
  await p.waitForSelector('#askStep')
  assert.equal(await p.innerText('#expected'),'1')
  assert.equal(await p.innerText('#actual'),'2')
  assert.deepEqual(errors,[])
  console.log(hosted?'Render':live?'LIVE':'Fixture','worksheet passed: consent, negatives, duplicates, review, editing, validation, explicit run')
 }finally{await browser.close();server?.close()}
})()
