// Opt-in only. One real session per content type. Up to ten requests per minute per session.
const {chromium}=require('playwright-core')
const {create}=require('../server/main.cts')
const {translationLanguages}=require('../web/engine')
const assert=require('node:assert/strict')
assert(process.env.HOSTED_TEST==='1'||process.env.SARVAM_API_KEY)
const locales=Object.keys(translationLanguages).filter(l=>!process.env.READING_ONLY||process.env.READING_ONLY.split(',').includes(l))
assert(locales.length)
const kinds=process.argv.slice(2)
assert(kinds.length&&kinds.every(k=>['hint','guide','report','audio','step'].includes(k)))
const server=create({dbFile:':memory:'})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 let failed=false
 try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  for(const kind of kinds){
   const size=kind==='audio'||process.env.READ_ALOUD?5:10
   for(let batch=0;batch<locales.length;batch+=size){
    const p=await browser.newPage({viewport:{width:1020,height:668},reducedMotion:'reduce'})
    await p.goto((process.env.HOSTED_TEST==='1'?'https://parakh-lab-wkzo.onrender.com':'http://127.0.0.1:'+server.address().port)+'/lab')
    if(process.env.HOSTED_TEST==='1'){
     await p.waitForSelector('#continueGuest:visible,#translateBrief:visible')
     if(await p.isVisible('#continueGuest'))await p.click('#continueGuest')
    }
    await p.waitForSelector('#translateBrief')
    if(kind==='guide'){
     await p.evaluate(()=>guide())
     await p.click('#translateGuide')
    }else if(kind==='audio'){
     await p.click('#translateBrief')
    }else{
     await p.fill('#values',kind==='hint'?'2, 5, 8':'2, 5, 5, 5, 8')
     await p.click('.controls button[type=submit]')
     await p.waitForSelector('#askStep')
     if(kind==='step'){await p.click('#translateBrief')}
     else if(kind==='hint'){await p.click('#nextAction');await p.click('#translateHint')}
     else{await p.click('#viewRun');await p.click('#translateReport')}
    }
    const targets=locales.slice(batch,batch+size)
    for(const target of targets){
     await p.selectOption('#translationLanguage',target)
     const done=p.waitForResponse(r=>r.url().endsWith('/api/translate'))
     await p.click('#translateNow')
     const response=await done
     if(!response.ok()){failed=true;console.log(kind,target,response.status());continue}
     const data=await response.json()
     if(kind==='step')assert.match(data.original,/Step \d+\./)
     await p.waitForFunction(text=>document.querySelector('#translationResult').textContent===text,data.text)
     let duration=0
     if(kind==='audio'||process.env.READ_ALOUD){
      const ready=p.waitForResponse(r=>r.url().endsWith('/api/narrate'))
      await p.click('#listenReading')
      const audio=await ready
      if(!audio.ok()){failed=true;console.log(kind,target,audio.status());continue}
      await p.waitForFunction(()=>document.querySelector('#listenReading').textContent==='Pause')
      const wav=Buffer.from((await audio.json()).audio,'base64')
      assert.equal(wav.toString('ascii',0,4),'RIFF')
      duration=+(wav.length/wav.readUInt32LE(28)).toFixed(1)
      assert(duration>0.5&&wav.some((x,i)=>i>1000&&x!==0))
      await p.click('#stopReading')
     }
     console.log(kind,target,'OK',data.text.length,duration)
     if(process.env.READING_SHOTS&&target==='hi-IN')await p.screenshot({path:process.env.READING_SHOTS+'/'+kind+'.jpg',quality:92})
    }
    await p.close()
   }
  }
 }finally{await browser.close();server.close()}
 if(failed)process.exitCode=1
})()
