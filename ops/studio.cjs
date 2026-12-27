'use strict'
// Offline publisher only. No job creation or signed URLs in the learner API.
const fs=require('node:fs'),path=require('node:path')
const {catalog,languages,studioCode,digest,published}=require('../server/tutorials.cjs')
const api='https://api.sarvam.ai'
const studio=api+'/dubbing/jobs'
function duration(wav){
 if(wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE')throw Error('Expected WAV')
 let rate=0,bytes=0
 for(let i=12;i+8<=wav.length;){
  const name=wav.toString('ascii',i,i+4),size=wav.readUInt32LE(i+4)
  i+=8
  if(i+size>wav.length)throw Error('Truncated audio')
  if(name==='fmt '&&size>=16)rate=wav.readUInt32LE(i+8)
  if(name==='data')bytes=size
  i+=size+(size%2)
 }
 if(!rate||bytes<rate||bytes/rate>600)throw Error('Expected 1–600 seconds of audio')
 return bytes/rate
}
function captions(srt){
 const stamp=s=>s.split(':').reduce((v,t)=>v*60+Number(t.replace(',','.')),0)
 const cues=srt.trim().split(/\r?\n\s*\r?\n/).map(block=>{
  const lines=block.split(/\r?\n/)
  if(/^\d+$/.test(lines[0].trim()))lines.shift()
  const m=/^(\d+:\d\d:\d\d[,.]\d+)\s*-->\s*(\d+:\d\d:\d\d[,.]\d+)/.exec(lines.shift())
  const text=lines.join(' ').replace(/<[^>]*>/g,'').trim()
  if(!m||!text||!(stamp(m[2])>stamp(m[1])))throw Error('Invalid captions')
  return {start:stamp(m[1]),end:stamp(m[2]),text}
 })
 if(cues.some((cue,i)=>i&&cue.start<cues[i-1].start))throw Error('Unordered captions')
 return cues
}
function write(file,data){
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file+'.tmp',data)
 fs.renameSync(file+'.tmp',file)
}
function publisher({root=path.resolve('.studio'),output=published,key=process.env.SARVAM_API_KEY,request=fetch}={}){
 async function call(url,body){
  if(!key)throw Error('Set SARVAM_API_KEY locally')
  const r=await request(url,{method:body?'POST':'GET',headers:{'api-subscription-key':key,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(30000)})
  if(!r.ok)throw Error('Sarvam HTTP '+r.status)
  return r.json()
 }
 async function transfer(url,wav){
  if(new URL(url).protocol!=='https:')throw Error('Expected a secure storage URL')
  const r=await request(url,{method:wav?'PUT':'GET',headers:wav?{'x-ms-blob-type':'BlockBlob','Content-Type':'audio/wav'}:{},body:wav,redirect:'error',signal:AbortSignal.timeout(90000)})
  if(!r.ok)throw Error('Storage HTTP '+r.status)
  if(!wav)return Buffer.from(await r.arrayBuffer())
 }
 function lesson(index,choice){
  const guide=catalog[index]
  if(!guide||!Number.isInteger(index))throw Error('Choose a guide index from the plan')
  if(!['all','remaining',...languages].includes(choice))throw Error('Choose a language from the plan')
  const dir=path.join(root,guide.id),source=path.join(dir,'source.wav')
  const state=path.join(dir,choice+'.job.json')
  const registered=()=>fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>f.endsWith('.job.json')).flatMap(f=>JSON.parse(fs.readFileSync(path.join(dir,f))).targets):[]
  const targets=choice==='remaining'?(fs.existsSync(state)?JSON.parse(fs.readFileSync(state)).targets:languages.filter(lang=>!registered().includes(lang))):choice==='all'?languages:[choice]
  if(!targets.length)throw Error('All languages already registered')
  const save=job=>write(state,JSON.stringify(job))
  const load=()=>JSON.parse(fs.readFileSync(state,'utf8'))
  const staged=lang=>path.join(dir,'preview',lang)
  const cost=()=>Math.ceil(duration(fs.readFileSync(source)))*targets.length*40/60
  async function prepare(){
   write(path.join(dir,'source.txt'),guide.text)
   if(!fs.existsSync(source)){
    const result=await call(api+'/text-to-speech',{model:'bulbul:v4-flash',speaker:process.env.SARVAM_SPEAKER||'shubh_enhi_ads',language_code:'en-IN',text:guide.text})
    const wav=Buffer.from(result.audios[0],'base64')
    duration(wav)
    write(source,wav)
   }
   return {seconds:duration(fs.readFileSync(source)),estimatedINR:cost(),source}
  }
  async function start(maxINR){
   if(!Number.isFinite(maxINR)||maxINR<cost())throw Error('Dubbing estimate exceeds your per-job budget')
   const wav=fs.readFileSync(source)
   if(fs.existsSync(state)){
    const job=load()
    if(job.stage!=='uploaded'||job.source!==digest(wav))throw Error('Job already registered. Check status before retrying.')
    return begin(job)
   }
   const lock=path.join(dir,'creating.lock')
   fs.closeSync(fs.openSync(lock,'wx'))
   try{
    if(registered().some(lang=>targets.includes(lang)))throw Error('Target already registered')
    const {data}=await call(studio,{job_name:'PARAKH-'+guide.id,src_lang:'en-IN',target_langs:targets.map(studioCode),num_speakers:1,voice_cloning:false,voice_id:'ishita',editor_flow:false,export_options:['audio','srt']})
    if(!data.job_id)throw Error('Missing job identifier')
    const job={id:data.job_id,targets,stage:'created',source:digest(wav)}
    save(job)
    await transfer(data.upload_url,wav)
    job.stage='uploaded'
    save(job)
    return await begin(job)
   }finally{fs.unlinkSync(lock)}
  }
  async function begin(job){
   await call(studio+'/'+encodeURIComponent(job.id)+'/start',{})
   job.stage='started'
   save(job)
   return {id:job.id,stage:job.stage}
  }
  async function collect(){
   const job=load(),base=studio+'/'+encodeURIComponent(job.id)
   const {data}=await call(base+'/live-status')
   const result={status:data.status,ready:[],pending:[...targets]}
   if(!['completed','partial_failure'].includes(data.status))return result
   const response=await call(base+'/export-status?limit=100')
   for(const lang of targets){
    const find=type=>response.data.exports?.find(e=>e.target_language===studioCode(lang)&&e.export_type===type&&e.status==='completed'&&!e.is_stale&&e.download_url)
    const audio=find('audio'),srt=find('srt')
    if(!audio||!srt)continue
    const wav=await transfer(audio.download_url)
    const seconds=duration(wav)
    const cues=captions((await transfer(srt.download_url)).toString('utf8'))
    if(cues.at(-1).start>=seconds)throw Error('Captions beyond audio')
    write(staged(lang)+'.wav',wav)
    write(staged(lang)+'.json',JSON.stringify({cues,seconds,sha256:digest(wav)}))
    result.ready.push(lang)
   }
   result.pending=targets.filter(l=>!result.ready.includes(l))
   return result
  }
  function approve(){
   if(targets.length!==1)throw Error('Review one language at a time')
   const prefix=staged(choice),dest=path.join(output,guide.id,choice)
   const wav=fs.readFileSync(prefix+'.wav'),metadata=JSON.parse(fs.readFileSync(prefix+'.json'))
   if(metadata.sha256!==digest(wav)||metadata.seconds!==duration(wav)||!metadata.cues?.length)throw Error('Preview mismatch')
   write(dest+'.wav',wav)
   write(dest+'.json',JSON.stringify(metadata))
   return {index,language:choice,seconds:metadata.seconds}
  }
  return {prepare,start,collect,approve}
 }
 return lesson
}
module.exports={publisher,duration,captions}
if(require.main===module)(async()=>{
 const [op='plan',n,lang='all',budget]=process.argv.slice(2)
 if(op==='plan'){
  const rows=catalog.map(({index,name,id,text})=>{
   const words=text.split(/\s+/).length
   const file=path.resolve('.studio',id,'source.wav')
   const seconds=fs.existsSync(file)?Math.ceil(duration(fs.readFileSync(file))):Math.ceil(words*60/150)
   return {index,name,words,seconds,measured:fs.existsSync(file),estimatedINR:Math.ceil(seconds*languages.length*40/60)}
  })
  console.table(rows)
  console.log('Estimated INR for all targets at INR 40/min, assuming 150 words/min for missing recordings, excluding TTS:',rows.reduce((n,row)=>n+row.estimatedINR,0))
  console.log('Targets:',languages.join(', '))
  return
 }
 if(op==='scripts'){
  write(path.resolve('.studio/scripts.json'),JSON.stringify(catalog,null,2))
  console.log('Wrote '+catalog.length+' English guide scripts to .studio/scripts.json')
  return
 }
 const job=publisher()(Number(n),lang)
 if(!['prepare','start','collect','approve'].includes(op))throw Error('Unknown operation')
 console.log(await job[op](Number(budget)))
})().catch(e=>{console.error(String(e.message).replace(/https?:\/\/\S+/g,'[private URL]'));process.exitCode=1})
