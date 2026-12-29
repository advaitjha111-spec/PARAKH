// Explicit opt-in. Set QUESTION_WAV to a synthetic English recording.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const hosted=process.argv.includes('--hosted')
assert(process.argv.includes('--live')&&process.env.QUESTION_WAV&&(hosted||process.env.SARVAM_API_KEY))
const app=!hosted&&require('../server/main.cts').create({dbFile:':memory:'})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+process.env.QUESTION_WAV+'%noloop']})
 try{
  if(app)await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const base=hosted?'https://parakh-lab-wkzo.onrender.com':'http://127.0.0.1:'+app.address().port
  const p=await browser.newPage({viewport:{width:1020,height:615}})
  p.setDefaultTimeout(35000)
  const posts=[],errors=[]
  p.on('pageerror',e=>errors.push(e.message))

  p.on('request',r=>{if(r.method()==='POST')posts.push(new URL(r.url()).pathname)})
  p.on('response',r=>{if(r.url().includes('/api/'))console.log(new URL(r.url()).pathname,r.status())})
  await p.addInitScript(()=>{window.clips=[];window.Audio=class extends Audio{constructor(...a){super(...a);clips.push(this)}}})
  await p.goto(base+'/playground/',{timeout:90000})
  if(hosted){
   await p.waitForSelector('#continueGuest:visible,#askCpp:visible')
   if(await p.isVisible('#continueGuest'))await p.click('#continueGuest')
  }
  await p.waitForSelector('#askCpp:visible')
  await p.waitForLoadState('load')
  async function mic(id){
   await p.click(id+'Mic')
   await p.click('#voiceAccept')
   await p.waitForSelector(id+'Mic[aria-pressed=true]')
   await p.waitForTimeout(3500)
   await p.click(id+'Mic')
   await p.waitForFunction(id=>document.querySelector(id).value.trim(),id)
   console.log(id,await p.inputValue(id))
  }
  async function listen(btn,stop){
   const [response]=await Promise.all([p.waitForResponse(r=>r.url().endsWith('/cpp/listen')),p.click(btn).then(()=>p.click('#voiceAccept'))])
   assert.equal(response.status(),200)
   await p.waitForFunction(btn=>document.querySelector(btn).textContent==='Pause'&&clips.at(-1).currentTime>0.1,btn)
   await p.click(btn)
   assert(await p.evaluate(()=>clips.at(-1).paused))
   await p.click(btn)
   await p.waitForFunction(()=>!clips.at(-1).paused)
   await p.click(stop)
   assert(await p.evaluate(()=>clips.at(-1).paused))
  }
  async function ask(text){
   await p.fill('#question',text)
   const [r]=await Promise.all([p.waitForResponse(r=>r.url().endsWith('/cpp/ask')),p.click('#send')])
   assert.equal(r.status(),200)
   const answer=(await r.json()).answer
   await p.waitForFunction(answer=>document.querySelector('#answer').textContent===answer,answer)
   console.log(answer)
  }
  for(const width of [320,390,1020]){
   await p.setViewportSize({width,height:650})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  await mic('#values')
  await mic('#goal')
  await p.fill('#code','#include <iostream>\nint main(){int n,b=0;while(std::cin>>n)if(n>b)b=n;std::cout<<b;}')
  await p.fill('#values','-9 -13 -4')
  await p.fill('#goal','-4')
  await p.click('#run')
  await p.waitForSelector('#run:enabled',{timeout:145000})
  assert.equal(await p.innerText('#state'),'Output differs')
  assert.deepEqual(posts,['/api/speech','/api/speech'])
  await listen('#readResult','#haltOutput')
  await p.click('#askCpp')
  await mic('#question')
  await ask('Why is zero printed even though every number is negative?')
  await listen('#readAnswer','#haltAnswer')
  await p.selectOption('#lang','Hindi')
  await ask('इसमें सही सबसे बड़ा मान क्या है और क्यों?')
  await listen('#readAnswer','#haltAnswer')
  await p.click('#dismiss')
  await p.fill('#code','int main(){int n=7 return n;}')
  await p.click('#run')
  await p.waitForSelector('#run:enabled')
  assert.equal(await p.innerText('#state'),'Compilation error')
  await listen('#readResult','#haltOutput')
  await p.click('#askCpp')
  assert.equal(await p.innerText('#answer'),'')
  await p.selectOption('#lang','English')
  await ask('What caused the first compiler error?')
  assert.deepEqual(errors,[])
  console.log('Three microphone fields, local execution, contextual help and four playback cycles passed')
 }finally{await browser.close();if(app)app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
