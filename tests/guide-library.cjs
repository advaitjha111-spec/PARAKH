'use strict'
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {catalog,languages,digest}=require('../server/tutorials.cjs')
async function check(){
 const server=process.argv[2]?null:require('../server/main.cts').create({key:'fixture',dbFile:':memory:',request:async()=>{throw Error('Unexpected provider call')}})
 if(server)await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const base=process.argv[2]||'http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844}})
  p.setDefaultTimeout(12000)
  const errors=[],calls=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const Native=window.Audio
   window.Audio=class extends Native{constructor(...args){super(...args);window.currentClip=this}}
  })
  if(server){
   const sample=require('node:fs').readFileSync('tutorials/'+catalog[0].id+'/hi-IN.wav').toString('base64')
   await p.route('**/api/translate',route=>{
    const {lesson,target}=route.request().postDataJSON()
    const ticket=lesson.index+'/'+target
    calls.push(ticket)
    return route.fulfill({json:{ticket,text:ticket}})
   })
   await p.route('**/api/narrate',route=>{
    calls.push(route.request().postDataJSON().ticket)
    return route.fulfill({json:{audio:sample}})
   })
  }
  await p.goto(base+'/guides',{timeout:90000})
  if(!server){
   await p.waitForSelector('#translateGuide:visible,#continueGuest:visible')
   if(await p.isVisible('#continueGuest'))await p.click('#continueGuest')
  }
  await p.waitForSelector('#translateGuide')
  for(const {index,id} of catalog){
   const prefix=base+'/tutorials/'+index+'/'+id+'/hi-IN'
   const meta=await (await fetch(prefix+'.json')).json()
   const wav=Buffer.from(await (await fetch(prefix+'.wav')).arrayBuffer())
   assert.equal(digest(wav),meta.sha256)
   assert.equal((await fetch(prefix+'.wav',{headers:{Range:'bytes=44-55'}})).status,206)
   let end=0
   for(const c of meta.cues){
    assert(c.start>=end&&c.end>c.start&&c.end<=meta.seconds+.01&&c.text.trim())
    end=c.end
   }
   await p.evaluate(i=>selectGuide(i),index)
   await p.click('#translateGuide')
   await p.selectOption('#translationLanguage','hi-IN')
   await p.click('#listenReading')
   await p.waitForFunction(()=>window.currentClip?.currentTime>0&&!currentClip.paused&&document.querySelector('.spokenCue'))
   const actual=await p.evaluate(()=>[currentClip.src,currentClip.duration])
   assert.equal(actual[0],prefix+'.wav')
   assert(Math.abs(actual[1]-meta.seconds)<.02)
   await p.click('#stopReading')
   assert.equal(calls.length,0)
   if(server)for(const lang of languages.filter(s=>s!=='hi-IN')){
    await p.selectOption('#translationLanguage',lang)
    await p.click('#listenReading')
    await p.waitForFunction(()=>window.currentClip?.currentTime>0&&!currentClip.paused)
    assert.deepEqual(calls.splice(0),[index+'/'+lang,index+'/'+lang])
    await p.click('#stopReading')
   }
   await p.click('#closeTranslation')
   console.log(index,meta.seconds,'seconds passed')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close();server?.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
