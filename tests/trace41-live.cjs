const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
assert(process.argv.includes('--live')&&process.env.SARVAM_API_KEY)
const app=require('../server/main.cts').create({dbFile:':memory:'})
const locales=Object.keys(require('../web/engine').translationLanguages)
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const p=await browser.newPage({viewport:{width:1020,height:668}})
  p.on('pageerror',e=>console.error(e.message))
  p.on('response',r=>{if(!r.ok())console.log(r.url(),r.status())})
  await p.goto('http://127.0.0.1:'+app.address().port+'/playground/')
  await p.click('#tryExample')
  await p.click('#trace')
  await p.waitForSelector('#timeline[open]',{timeout:140000})
  await p.click('#after')
  console.log(await p.textContent('#stepSummary'))
  assert.equal(await p.textContent('.atIndex small'),'[1]')
  const results=[]
  const chosen=process.env.TRACE_ONLY?.split(',')||locales
  for(const [n,id] of chosen.entries()){
   if(n&&n%5===0)await p.waitForTimeout(61000)
   await p.selectOption('#stepLanguage',id)
   await p.click('#stepListen')
   await p.waitForFunction(()=>!document.querySelector('#stepListen').disabled)
   if(await p.textContent('#stepListen')==='Play voice')await p.click('#stepListen')
   const text=await p.textContent('#stepCaption')
   console.log(id,await p.textContent('#stepListen'),text)
   if(await p.textContent('#stepListen')!=='Pause voice')continue
   await p.click('#stepListen')
   assert.equal(await p.textContent('#stepListen'),'Resume')
   await p.click('#stepListen')
   await p.waitForFunction(()=>document.querySelector('#stepListen').textContent==='Pause voice')
   await p.click('#stepStop')
   results.push(id)
  }
  assert.deepEqual(results,chosen)
 }finally{await browser.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
