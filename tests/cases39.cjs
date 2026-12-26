const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs')
const app=require('../server/main.cts').create({dbFile:':memory:',key:''})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const base='http://127.0.0.1:'+app.address().port
  const p=await browser.newPage({viewport:{width:360,height:740}})
  p.on('pageerror',e=>console.error(e.message))
  await p.goto(base+'/playground/')
  const seed=17+Math.floor(Math.random()*100)
  await p.fill('#code','#include <iostream>\nint main(){int x=0;std::cin>>x;if(x<0)return 7;std::cout<<x*x;}')
  await p.fill('#values',String(seed))
  await p.fill('#goal',String(seed*seed))
  await p.click('#suite')
  for(const [a,b] of [['4','15'],['-2','0'],['9','']]){
   await p.click('#addCase')
   const fields=p.locator('.caseRow').last().locator('textarea')
   await fields.first().fill(a);await fields.last().fill(b)
  }
  await p.click('#runBatch')
  await p.waitForSelector('#saveReport:visible',{timeout:90000})
  const result=await p.innerText('#summary')
  console.log(result)
  assert.match(result,/1 passed · 1 mismatched · 1 error · 1 unchecked/)
  assert(await p.evaluate(()=>document.querySelector('#batch').scrollWidth<=document.querySelector('#batch').clientWidth))
  const [download]=await Promise.all([p.waitForEvent('download'),p.click('#saveReport')])
  const report=fs.readFileSync(await download.path(),'utf8')
  assert(report.includes('Line 1, column 2')&&report.includes('Runtime error')&&report.includes(String(seed*seed)))
  await p.locator('.caseRow').nth(1).locator('.verdict button').click()
  await p.waitForSelector('#timeline[open]')
  assert.equal(await p.inputValue('#values'),'4')
  await p.click('#closeTrace')
  await p.fill('#code','int main(){bad}')
  await p.click('#suite')
  assert(!await p.isVisible('#saveReport'))
  await p.click('#runBatch')
  await p.waitForSelector('#saveReport:visible')
  assert.match(await p.innerText('#summary'),/3 skipped/)
  await p.click('#runBatch');await p.click('#runBatch')
  assert.match(await p.innerText('#summary'),/stopped/)
  await p.goto(base+'/lab')
  await p.waitForSelector('#desk:visible')
  for(const reducedMotion of ['no-preference','reduce']){
   await p.emulateMedia({reducedMotion})
   for(const id of ['guides','desk']){
    const animations=await p.evaluate(id=>{
     if(id==='guides')guide();else lab(0)
     return document.getElementById(id).getAnimations({subtree:true}).filter(x=>x.animationName==='parakhEnter').length
    },id)
    assert.equal(animations>0,reducedMotion==='no-preference')
   }
  }
  console.log('Case replay, report, errors, stop, motion and reduced motion passed')
 }finally{await browser.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})