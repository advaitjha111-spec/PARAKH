const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const app=require('../server/main.cts').create({dbFile:':memory:',key:''})
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const base=process.env.CHECK_SITE||'http://127.0.0.1:'+app.address().port
  for(const width of [390,1366]){
   const p=await b.newPage({viewport:{width,height:760}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   let start,auth
   const scripts=new Promise(ok=>start=ok),session=new Promise(ok=>auth=ok)
   await p.route('**/engine.js',async r=>{await scripts;await r.continue()})
   await p.route('**/api/health',async r=>{await session;await r.continue()})
   await p.addInitScript(()=>{
    window.flashes=[]
    new MutationObserver(records=>{
     for(const r of records)if(r.target.matches('main:not(#landing)')&&r.oldValue!==null)window.flashes.push(r.target.id||'dashboard')
    }).observe(document,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['hidden']})
   })
   const loading=p.goto(base+'/',{timeout:90000})
   await p.waitForSelector('#heroSwitch',{timeout:85000})
   const inspect=async()=>{
    assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('main:not([hidden])')].map(m=>m.id)),['landing'])
    assert(await p.isHidden('body>header'))
    assert.deepEqual(await p.evaluate(()=>window.flashes),[])
    return p.evaluate(()=>[document.querySelector('#floatRig').getCTM().f,...Array.from(document.querySelectorAll('#floatRig image'),x=>x.getAttribute('y'))])
   }
   const initial=await inspect()
   start()
   await loading
   const mounted=await inspect()
   assert.deepEqual(initial.slice(1),mounted.slice(1))
   const response=p.waitForResponse(r=>r.url().endsWith('/api/health'))
   auth()
   await response
   await p.waitForFunction(()=>!accountLoading)
   await p.waitForFunction(()=>location.hash==='#/landing')
   await inspect()
   assert.deepEqual(errors,[])
   console.log(width,'landing only before scripts, during account lookup and at startup')
   await p.close()
  }
 }finally{await b.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
