const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const app=require('../server/main.cts').create({dbFile:':memory:',key:'fixture',request:async()=>{throw Error('Unexpected provider call')}})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const p=await browser.newPage({viewport:{width:1020,height:668}})
  const requests=[]
  p.on('request',r=>{if(r.method()==='POST')requests.push(r)})
  await p.goto('http://127.0.0.1:'+app.address().port+'/playground/')
  await p.fill('#code',`#include <iostream>
int main(){
 int data[]={-6,3,7,9,15};
 int low=0, high=4;
 while(low<=high){
   int pivot=(low+high)/2;
   int item=data[pivot]; // watch: data, low, high, pivot, item
   if(item==9)break;
   if(item<9)low=pivot+1;
   else high=pivot-1;
 }
}`)
  await p.click('#trace')
  await p.waitForSelector('#timeline[open]',{timeout:130000})
  assert.equal(await p.textContent('.atIndex small'),'[2]')
  assert.deepEqual(await p.locator('.movingIndex').allTextContents(),['low','pivot','high'])
  assert.match(await p.textContent('#stepSummary'),/value is 7/)
  assert.equal(await p.locator('#stepLanguage option').count(),11)
  for(const width of [1020,390,320]){
   await p.setViewportSize({width,height:668})
   assert(await p.evaluate(()=>['timeline','stepSpeech'].every(id=>{
    const e=document.getElementById(id)
    return e.scrollWidth<=e.clientWidth+1
   })))
  }
  assert.equal(requests.length,0)
  await p.route('**/api/translate',async route=>{
   await new Promise(ok=>setTimeout(ok,350))
   await route.fulfill({json:{ticket:'old',text:'stale'}})
  })
  await p.selectOption('#stepLanguage','hi-IN')
  await p.click('#stepListen')
  await p.click('#after')
  await p.waitForTimeout(500)
  assert.equal(await p.textContent('#stepCaption'),'')
  assert.equal(requests.length,1)
  assert(!requests[0].postData().includes('iostream'))
  assert.equal(await p.textContent('.atIndex small'),'[3]')
  assert.match(await p.textContent('#stepSummary'),/value is 9/)
  console.log('Binary search, responsive trace, privacy, stale audio cancellation passed')
 }finally{await browser.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
