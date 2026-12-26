const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {Worker}=require('node:worker_threads')
const {once}=require('node:events')
const {WebSocketServer,WebSocket}=require('ws')
const {create}=require('../server/main.cts')
const {bundle}=require('../server/live-viva.cts')
const {tasks,verify,judge}=require('../web/engine')
const env={SARVAM_VOICE_API_KEY:'test-secret',SARVAM_VOICE_ORG_ID:'org',SARVAM_VOICE_WORKSPACE_ID:'workspace',SARVAM_VOICE_APP_ID:'app'}
const mock=new WebSocketServer({host:'127.0.0.1',port:0})
let frames=0,interrupts=0,contexts=[]
const code=bundle()
function launch(key,config){
 const addr='ws://127.0.0.1:'+mock.address().port+'/?fixture=1'
 // Substitute only the signed URL lookup. The installed SDK handles both directions.
 return new Worker(`
  globalThis.fetch=async(url,options)=>{
   if(!url.startsWith('https://apps.sarvam.ai/api/app-runtime/orgs/org/workspaces/workspace/apps/app/url')||
     options.headers['X-API-Key']!=='test-secret')throw Error('Invalid signed URL request')
   return Response.json({url:${JSON.stringify(addr)},reference_id:'fixture'})
  }
 `+code,{eval:true,env:{},workerData:{key,config}})
}
mock.on('connection',ws=>{
 let sent=false
 const emit=(type,data={})=>ws.send(JSON.stringify({type,...data}))
 ws.on('message',raw=>{
  const msg=JSON.parse(raw)
  if(msg.type==='client.action.interaction_start'){
   const data=JSON.parse(msg.agent_variables.run_context)
   contexts.push({data,language:msg.agent_variables.reply_language,initial:msg.initial_language_name})
   emit('server.action.interaction_connected',{interaction_id:'fixture'})
  }
  if(msg.type==='client.media.audio_chunk'){
   frames++
   assert.equal(msg.sample_rate,16000)
   if(sent)return
   sent=true
   emit('server.event.transcription',{role:'user',content:'My explanation'})
   emit('server.event.transcription',{role:'bot',content:'Which decision led to the mismatch?'})
   emit('server.media.audio_chunk',{status:'pending',audio_base64:msg.audio_base64,sample_rate:16000})
   setTimeout(()=>{if(ws.readyState===1){interrupts++;emit('server.event.user_interrupt')}},100)
  }
 })
})
const app=create({dbFile:':memory:',key:'mock',voiceEnv:env,voiceStart:launch,request:async()=>{throw Error('No real calls')}})
const listen=s=>new Promise(ok=>s.listen(0,'127.0.0.1',ok))
const root=s=>'http://127.0.0.1:'+s.address().port
async function test(){
 const off=create({dbFile:':memory:',voiceEnv:{},key:'mock'})
 await listen(off)
 try{assert.ok(!(await (await fetch(root(off)+'/api/health')).json()).liveViva)}finally{off.close()}
 await listen(app)
 const base=root(app)
 const wsURL=base.replace('http:','ws:')+'/api/viva/stream'
 const session=async()=>{
  const health=await fetch(base+'/api/health')
  const data=await health.json()
  assert.equal(data.liveViva,true)
  assert.ok(!JSON.stringify(data).includes('test-secret'))
  return health.headers.get('set-cookie').split(';')[0]
 }
 const post=async(cookie,path,data,expected=200)=>{
  const r=await fetch(base+'/api/'+path,{method:'POST',headers:{cookie,origin:base,'content-type':'application/json'},body:JSON.stringify(data)})
  const reply=await r.json()
  assert.equal(r.status,expected,JSON.stringify(reply))
  return reply
 }
 async function call(cookie,ticket,expectClose){
  const ws=new WebSocket(wsURL,{headers:{cookie,origin:base}})
  const events=[],binary=[]
  const closed=once(ws,'close')
  ws.on('message',(raw,isBinary)=>{
   if(isBinary)return binary.push(raw)
   const m=JSON.parse(raw)
   events.push(m)
   if(m.event==='ready')ws.send(Buffer.alloc(1280,1))
   if(m.event==='interrupt')ws.close()
  })
  await once(ws,'open')
  ws.send(ticket)
  const timeout=setTimeout(()=>ws.terminate(),4000)
  const [,reason]=await closed
  clearTimeout(timeout)
  if(expectClose)return assert.equal(reason.toString(),expectClose)
  assert.ok(events.some(e=>e.event==='ready'),reason.toString())
  assert.ok(events.some(e=>e.event==='interrupt'))
  assert.deepEqual(events.filter(e=>e.event==='caption').map(e=>e.who),['You','Gargi'])
  assert.deepEqual(binary[0],Buffer.alloc(1280,1))
 }
 const evil=new WebSocket(wsURL,{origin:'https://invalid.example'})
 await once(evil,'error')
 for(let task=0;task<tasks.length;task++){
  const cookie=await session()
  const {target,witness:{array}}=verify(task,0,71+task)
  const {id}=await post(cookie,'runs',{task,array,...(target==null?{}:{target})})
  const language=['English','Hindi','Hinglish'][task%3]
  const request={id,language,expected:'injected',array:[999]}
  if(!task){
   const pass=await post(cookie,'runs',{task:0,array:[2,5,7],target:5})
   await post(cookie,'viva/live',{...request,id:pass.id},409)
   await post(await session(),'viva/live',request,404)
  }
  const {ticket}=await post(cookie,'viva/live',request)
  if(!task)await call(await session(),ticket,'invalid')
  await call(cookie,ticket)
  if(!task)await call(cookie,ticket,'invalid')
  const last=contexts.at(-1)
  assert.equal(last.language,language)
  assert.equal(last.initial,language==='Hinglish'?'Hindi':language)
  const actual=judge(task,array,target,1)
  assert.equal(last.data.algorithm,tasks[task])
  assert.deepEqual(last.data.array,array)
  assert.deepEqual(last.data.expected,actual.expected)
  assert.deepEqual(last.data.returned,actual.returned)
  assert.ok(last.data.trace.length&&last.data.steps===actual.bug.frames.length)
 }
 console.log('SDK, transcript, audio, interruption, session and run checks passed across',contexts.length,'algorithms')
 const browser=await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
 try{
  const p=await browser.newPage()
  p.setDefaultTimeout(6500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(base+'/lab')
  await p.waitForSelector('#photoInput')
  await p.fill('#values','5,5,5')
  await p.click('.controls button[type=submit]')
  await p.click('#openViva')
  await p.click('#startCall')
  await p.waitForSelector('#liveCaptions p')
  for(const width of [320,390,1024]){
   await p.setViewportSize({width,height:620})
   assert.ok(await p.locator('#viva').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
  }
  await p.click('#muteCall')
  assert.equal(await p.getAttribute('#muteCall','aria-pressed'),'true')
  await p.click('#muteCall')
  await p.click('#endCall')
  assert.ok(await p.isEnabled('#vivaSend'))
  await p.click('#startCall')
  await p.waitForSelector('#liveCaptions p')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#viva',{state:'hidden'})
  await p.click('#openViva')
  await p.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('blocked','NotAllowedError')}})
  await p.click('#startCall')
  await p.waitForFunction(()=>document.querySelector('#vivaStatus').textContent.includes('blocked'))
  assert.ok(await p.isEnabled('#vivaSend'))
  assert.deepEqual(errors,[])
  console.log('Browser AudioWorklet, captions, mute, end, reopen, Escape and denied permission passed',frames,interrupts)
 }finally{await browser.close()}
}
test().finally(()=>{app.close();for(const c of mock.clients)c.terminate();mock.close()})
