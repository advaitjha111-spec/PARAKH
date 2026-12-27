// Opt in only: real, metered Voice Agents calls via PARAKH and synthetic Bulbul speech.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {once}=require('node:events'),{setTimeout:delay}=require('node:timers/promises')
const {WebSocket}=require('ws'),{tasks,verify,judge}=require('../web/engine')
const root=process.env.VIVA_TEST_DIR
assert(process.argv.includes('--live')&&root&&process.env.SARVAM_API_KEY&&process.env.SARVAM_VOICE_API_KEY)
fs.mkdirSync(root,{recursive:true})
const prompts={
 English:['I noticed a mismatch.','What did my code return, and what was expected?'],
 Hindi:['मुझे एक अंतर दिखा।','मेरे कोड ने क्या लौटाया और सही उत्तर क्या था?'],
 Hinglish:['मुझे एक mismatch दिखा।','इस test में actual output और expected output क्या थे?']
}
const file=name=>path.join(root,name)
async function speech(language,i){
 const f=file(language+i+'.wav')
 if(!fs.existsSync(f)){
  const r=await fetch('https://api.sarvam.ai/text-to-speech',{method:'POST',signal:AbortSignal.timeout(20000),
   headers:{'api-subscription-key':process.env.SARVAM_API_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({text:prompts[language][i],model:'bulbul:v4-flash',speaker:process.env.SARVAM_SPEAKER||'shubh_enhi_ads',language_code:language==='English'?'en-IN':'hi-IN'})})
  assert(r.ok,'speech HTTP '+r.status)
  fs.writeFileSync(f,Buffer.from((await r.json()).audios[0],'base64'))
 }
 const b=fs.readFileSync(f),rate=b.readUInt32LE(24),p=b.indexOf('data')+8
 assert(p>7&&b.readUInt16LE(22)===1&&b.readUInt16LE(34)===16&&rate>0)
 const samples=Buffer.alloc(2*Math.floor((b.length-p)/2*16000/rate))
 for(let n=0;n<samples.length/2;n++)samples.writeInt16LE(b.readInt16LE(p+2*Math.floor(n*rate/16000)),2*n)
 let l=0,h=samples.length
 while(l<h&&Math.abs(samples.readInt16LE(l))<240)l+=2
 while(h>l&&Math.abs(samples.readInt16LE(h-2))<240)h-=2
 assert(h-l>4000)
 return samples.subarray(Math.max(0,l-640),h+640)
}
const app=require('../server/main.cts').create({dbFile:':memory:'})
let base
async function test(task,language,parts){
 const seed=1200+task+100*Object.keys(prompts).indexOf(language)
 const {target,witness:{array}}=verify(task,0,seed)
 const {expected,returned,fail}=judge(task,array,target,1)
 assert(fail)
 const cookie=(await fetch(base+'/api/health')).headers.get('set-cookie').split(';')[0]
 const post=async(route,body)=>{
  const r=await fetch(base+'/api/'+route,{method:'POST',headers:{cookie,origin:base,'Content-Type':'application/json'},body:JSON.stringify(body)})
  assert(r.ok,'local '+route+' '+r.status)
  return r.json()
 }
 const {id}=await post('runs',{task,array,...(target==null?{}:{target})})
 const {ticket}=await post('viva/live',{id,language})
 const ws=new WebSocket(base.replace('http:','ws:')+'/api/viva/stream',{headers:{cookie,origin:base}})
 const key=task+'-'+language
 const gap=[480,640,800][task%3]
 const input=Buffer.concat([parts[0],Buffer.alloc(gap*32),parts[1]])
 const row={task,name:tasks[task],language,seed,array,target,returned,expected,gap,events:[]}
 const t=performance.now(),now=()=>Math.round(performance.now()-t)
 let ready=false,closed=false,start=0,sent=0,last=0,playUntil=0,caption=false
 const welcome=[],answer=[]
 ws.on('close',(_,reason)=>{closed=true;row.closed=reason.toString()})
 ws.on('message',(buf,binary)=>{
  const ms=now()
  if(binary){
   if(!start)welcome.push(buf)
   else answer.push(buf)
   let power=0
   for(let i=0;i<buf.length;i+=2)power+=buf.readInt16LE(i)**2
   if(Math.sqrt(2*power/buf.length)>1400){
    if(start&&!row.firstAudio)row.firstAudio=ms
    last=ms;playUntil=ms+buf.length/32
   }
  }else{
   const m=JSON.parse(buf)
   if(m.event==='ready')ready=true
   if(m.event==='caption'&&m.who==='Gargi'&&start)caption=true
   if(m.event==='interrupt')playUntil=ms
   row.events.push({ms,...m})
  }
 })
 await once(ws,'open');ws.send(ticket)
 try{
  while(!closed&&now()<39000){
   if(ready&&ws.readyState===1){
    if(!start&&welcome.reduce((n,v)=>n+v.length,0)>185600&&last&&now()>playUntil+950&&now()-last>1100)row.start=start=now()
    if(start&&sent<input.length){
     ws.send(input.subarray(sent,sent+1280));sent+=1280
     if(sent>=input.length)row.end=now()+40
    }else ws.send(Buffer.alloc(1280))
    if(caption&&row.end&&row.firstAudio&&now()>row.end+1800&&now()>playUntil+450&&now()-last>1350)break
   }
   await delay(40)
  }
 }finally{ws.close()}
 row.duration=now()
 row.latency=row.firstAudio&&row.end?row.firstAudio-row.end:null
 row.greetingBytes=Buffer.concat(welcome).length
 row.replyBytes=Buffer.concat(answer).length
 for(const [part,data] of [['hello',welcome],['reply',answer]])fs.writeFileSync(file(key+'-'+part+'.pcm'),Buffer.concat(data))
 fs.writeFileSync(file(key+'.json'),JSON.stringify(row,null,2))
 console.log(key,row.latency,row.events.filter(x=>x.event==='caption').map(x=>x.who).join(','),row.closed||'')
 return row
}
async function run(){
 app.listen(0,'127.0.0.1');await once(app,'listening')
 base='http://127.0.0.1:'+app.address().port
 try{
  const spoken={}
  for(const language of Object.keys(prompts))spoken[language]=await Promise.all([speech(language,0),speech(language,1)])
  for(let i=Number(process.argv[3]||0);i<Number(process.argv[4]||tasks.length);i++){
   const rows=await Promise.all(Object.keys(prompts).map(async (language,k)=>{
    const report=file(i+'-'+language+'.json')
    if(fs.existsSync(report)){
     const old=JSON.parse(fs.readFileSync(report))
     if(!process.argv.includes('--retry-failed')||old.events.some(e=>e.who==='Gargi')&&old.replyBytes)return null
     const backup=file('retry-'+Date.now())
     fs.mkdirSync(backup)
     for(const suffix of ['.json','-hello.pcm','-reply.pcm']){
      const name=i+'-'+language+suffix
      if(fs.existsSync(file(name)))fs.renameSync(file(name),path.join(backup,name))
     }
    }
    await delay(k*1100)
    return test(i,language,spoken[language])
   }))
   if(rows.filter(Boolean).length&&rows.filter(Boolean).every(r=>!r.end))throw Error('No replies, stopping')
  }
 }finally{app.close()}
}
run().catch(e=>{console.error(e.message.slice(0,90));process.exitCode=1})
