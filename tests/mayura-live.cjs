// Opt-in test. Sends one public challenge brief per language to Sarvam.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {translationLanguages}=require('../web/engine')
assert(process.env.SARVAM_API_KEY,'Set SARVAM_API_KEY locally')
const server=require('../server/main.cts').create({dbFile:':memory:'})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  const p=await browser.newPage({viewport:{width:1020,height:668}})
  await p.goto('http://127.0.0.1:'+server.address().port+'/lab')
  await p.click('#translateBrief')
  const results=[]
  for(const [target,name] of Object.entries(translationLanguages)){
   await p.selectOption('#translationLanguage',target)
   const wait=p.waitForResponse(r=>r.url().endsWith('/api/translate'))
   await p.click('#translateNow')
   const response=await wait
   const data=await response.json()
   if(response.ok()){
    assert.equal(data.target,target)
    await p.waitForFunction(t=>document.querySelector('#translationResult').textContent===t,data.text)
   }
   results.push({name,target,status:response.status(),text:data.text})
   console.log(name,response.status(),data.text||'unavailable')
   if(response.status()===429)break
  }
  assert.equal(results.filter(r=>r.status===200).length,10)
 }finally{await browser.close();server.close()}
})()
