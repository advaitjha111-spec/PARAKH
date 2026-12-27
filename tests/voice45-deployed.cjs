// Opt-in smoke test against the public Lab. Only synthetic voice45-live fixtures.
const {chromium}=require('playwright-core')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const origin='https://parakh-lab-wkzo.onrender.com'
const language=process.argv[3]
assert(process.argv[2]==='--live'&&['English','Hindi','Hinglish'].includes(language))
const clips=[0,1].map(i=>fs.readFileSync(path.join(process.env.VIVA_TEST_DIR,language+i+'.wav')).toString('base64'))
async function test(){
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-fake-device-for-media-stream']})
 try{
  const page=await browser.newPage({viewport:{width:1020,height:630}})
  page.setDefaultTimeout(18000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.name))
  page.on('response',r=>{if(r.url().startsWith(origin+'/api/')&&!r.ok())console.log(new URL(r.url()).pathname,r.status())})
  await page.addInitScript(({clips,origin})=>{
   if(location.origin!==origin||window.top!==window)return
   navigator.mediaDevices.getUserMedia=async()=>{
    const ctx=new AudioContext()
    await ctx.resume()
    const stream=ctx.createMediaStreamDestination()
    const sounds=await Promise.all(clips.map(async data=>{
     const node=ctx.createBufferSource()
     node.buffer=await ctx.decodeAudioData(Uint8Array.from(atob(data),ch=>ch.charCodeAt(0)).buffer)
     node.connect(stream)
     return node
    }))
    window.playTestSpeech=()=>{
     const t=ctx.currentTime
     sounds[0].start(t)
     sounds[1].start(t+sounds[0].buffer.duration+0.45)
     return 1000*(sounds[0].buffer.duration+0.45+sounds[1].buffer.duration)
    }
    return stream.stream
   }
  },{clips,origin})
  const audio=[],events=[]
  page.on('websocket',ws=>{
   ws.on('framereceived',({payload})=>{
    if(typeof payload==='string'){
     const msg=JSON.parse(payload)
     events.push({at:Date.now(),event:msg.event,who:msg.who})
    }else{
     let energy=0
     for(let i=0;i<payload.length;i+=2)energy+=payload.readInt16LE(i)**2
     if(Math.sqrt(2*energy/payload.length)>1400)audio.push(Date.now())
    }
   })
  })
  const health=await page.request.get(origin+'/api/health?view=session',{timeout:90000})
  const state=await health.json()
  assert(state.liveViva,'Voice practice disabled')
  await page.goto(origin+'/lab',{waitUntil:'domcontentloaded'})
  if(state.google)await page.click('#continueGuest')
  await page.waitForSelector('#values')
  assert.equal(await page.innerText('#nameLab'),'First occurrence')
  await page.fill('#values','2, 5, 5, 5, 8')
  await page.fill('#goal','5')
  const saved=page.waitForResponse(r=>r.url()===origin+'/api/runs')
  await page.click('.controls button[type=submit]')
  const run=await (await saved).json()
  assert.deepEqual([run.expected,run.returned],[1,2])
  await page.click('#openViva')
  await page.selectOption('#vivaLang',language)
  await page.click('#startCall')
  try{
   await page.waitForSelector('#muteCall:visible')
   const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
   const ready=Date.now()
   while(Date.now()-ready<13500&&(!audio.length||Date.now()-ready<7200||Date.now()-audio.at(-1)<1000))await wait(100)
   assert(audio.length,'No greeting audio')
   await page.click('#muteCall')
   assert.equal(await page.getAttribute('#muteCall','aria-pressed'),'true')
   await page.click('#muteCall')
   assert.equal(await page.getAttribute('#muteCall','aria-pressed'),'false')
   const sent=Date.now(),duration=await page.evaluate(()=>window.playTestSpeech())
   await page.waitForFunction(()=>document.querySelectorAll('#liveCaptions p').length>=2,null,{timeout:25000})
   await wait(2500)
   const messages=await page.locator('#liveCaptions p').allTextContents()
   const onset=audio.find(t=>t>=sent)
   console.log(language,{expected:run.expected,returned:run.returned,messages,delayMs:Math.round(onset-sent-duration),errors})
   assert(onset>=sent+duration-180,'Missing or early answer audio')
   assert.equal(events.filter(e=>e.who==='Gargi').length,1)
   assert.equal(messages.length,2)
   assert.deepEqual(errors,[])
   await page.click('#endCall')
   await page.waitForSelector('#startCall:visible')
   assert(await page.isEnabled('#vivaSend'))
  }catch(e){
   console.log('Voice status:',(await page.innerText('#vivaStatus')).slice(0,120))
   throw e
  }
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e.name,e.message.split('\n')[0].slice(0,150));process.exitCode=1})
