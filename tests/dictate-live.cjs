const fs=require('node:fs'),assert=require('node:assert/strict')
assert(process.argv.includes('--live')&&process.env.SARVAM_API_KEY)
const app=require('../server/main.cts').create({dbFile:':memory:',request:async(url,opt)=>{
 const r=await fetch(url,opt)
 console.log(new URL(url).pathname,r.status)
 if(!r.ok){const d=await r.clone().json().catch(()=>({}));console.log(d.error?.code||d.error?.type||'provider error')}
 return r
}})
;(async()=>{
 await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
 const base='http://127.0.0.1:'+app.address().port+'/api/'
 const cookie=(await fetch(base+'health')).headers.get('set-cookie').split(';')[0]
 const post=(path,body,type)=>fetch(base+path,{method:'POST',headers:{cookie,'Content-Type':type},body})
 for(const [purpose,lang,language,text] of [['question','en-IN','English','Why is my array index still zero?'],['viva','hi-IN','Hindi','मैंने पहला मान लिया क्योंकि सभी नंबर नेगेटिव हैं।']]){
  const file=require('node:path').join(require('node:os').tmpdir(),'parakh40-'+purpose+'.wav')
  if(!fs.existsSync(file)){
   const voice=await fetch('https://api.sarvam.ai/text-to-speech',{method:'POST',headers:{'api-subscription-key':process.env.SARVAM_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({text,model:'bulbul:v4-flash',speaker:process.env.SARVAM_SPEAKER||'shubh_enhi_ads',language_code:lang})})
   assert.equal(voice.status,200)
   fs.writeFileSync(file,Buffer.from((await voice.json()).audios[0],'base64'))
  }
  const r=await post('speech?purpose='+purpose+'&lang='+lang,fs.readFileSync(file),'audio/wav')
  assert.equal(r.status,200)
  const d=await r.json()
  console.log(purpose,d)
  assert(d.transcript&&d.raw&&!d.degraded)
 }
 const {chromium}=require('playwright-core')
 const clip=require('node:path').join(require('node:os').tmpdir(),'parakh40-question.wav')
 const browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+clip]})
 try{
  const page=await browser.newPage()

  const sent=[]
  page.on('request',r=>{if(r.method()==='POST')sent.push(r.url())})
  await page.goto(new URL('/playground/',base).href)
  await page.click('#askCpp')
  await page.click('#questionMic')
  await page.click('#voiceAccept')
  await page.waitForSelector('#questionMic[aria-pressed=true]')
  await page.waitForTimeout(2900)
  await page.click('#questionMic')
  await page.waitForFunction(()=>document.querySelector('#question').value.trim(),null,{timeout:21000})
  const text=await page.inputValue('#question')
  console.log('WebM draft',text)
  assert.match(text,/index/i)
  assert(sent.length===1&&sent[0].includes('purpose=question'))
  await page.fill('#question','Edited question')
  assert.equal(sent.length,1)
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>app.close())
