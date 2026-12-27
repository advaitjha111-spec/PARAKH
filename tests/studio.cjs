const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {publisher,captions,duration}=require('../ops/studio.cjs')
const {catalog,languages,studioCode,inventory}=require('../server/tutorials.cjs')
const {create}=require('../server/main.cts')
const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'parakh47-'))
const output=path.join(root,'published')
const wav=Buffer.alloc(44+8000*8)
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16)
wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28)
wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);wav.fill(128,44)
const jobs=[],steps=[]
let phase='completed',stale=false
async function request(url,o){
 if(url.startsWith('https://storage.example/')){
  assert(!o.headers['api-subscription-key'])
  if(o.method==='PUT'){
   assert.equal(o.headers['x-ms-blob-type'],'BlockBlob')
   assert.deepEqual(o.body,wav)
   return new Response(null,{status:201})
  }
  if(url.endsWith('audio'))return new Response(wav)
  return new Response('1\n00:00:00,000 --> 00:00:03,000\n'+new URL(url).pathname+'\n\n2\n00:00:03,000 --> 00:00:08,000\nSecond cue')
 }
 assert.equal(o.headers['api-subscription-key'],'fixture')
 steps.push(url)
 if(url.endsWith('/text-to-speech')){
  assert.equal(JSON.parse(o.body).text,catalog[jobs.length].text)
  return Response.json({audios:[wav.toString('base64')]})
 }
 if(url.endsWith('/dubbing/jobs')){
  const body=JSON.parse(o.body)
  assert.equal(body.voice_cloning,false)
  assert.equal(body.editor_flow,false)
  assert.equal(body.src_lang,'en-IN')
  assert.deepEqual(body.target_langs,languages.map(studioCode))
  assert.deepEqual(body.export_options,['audio','srt'])
  jobs.push(body)
  return Response.json({data:{job_id:'job'+jobs.length,upload_url:'https://storage.example/upload'}})
 }
 if(url.endsWith('/start'))return Response.json({data:{}})
 if(url.endsWith('/live-status'))return Response.json({data:{status:phase}})
 assert(url.endsWith('/export-status?limit=100'))
 return Response.json({data:{exports:languages.flatMap(lang=>['audio','srt'].map(type=>({
  target_language:studioCode(lang),export_type:type,status:'completed',is_stale:stale&&lang==='hi-IN',
  download_url:'https://storage.example/'+jobs.length+'/'+studioCode(lang)+'/'+type
 })))}})
}
async function test(){
 assert.equal(duration(wav),8)
 assert.throws(()=>duration(Buffer.alloc(4)))
 assert.throws(()=>captions('invalid'))
 assert.equal(studioCode('od-IN'),'or-IN')
 assert.equal(new Set(catalog.map(c=>c.id)).size,13)
 assert.match(catalog[1].text,/minus 8, minus 2, minus 5/)
 assert.equal(languages.length,10)
 const lesson=publisher({root,output,key:'fixture',request})
 for(const {index} of catalog){
  const job=lesson(index,'all')
  const info=await job.prepare()
  assert.equal(info.seconds,8)
  await job.prepare()
  await assert.rejects(job.start(1),/budget/)
  await job.start(60)
  await assert.rejects(job.start(60),/registered/)
  await assert.rejects(lesson(index,'hi-IN').start(60),/registered/)
  if(!index){
   phase='in_progress'
   assert.equal((await job.collect()).ready.length,0)
   phase='partial_failure';stale=true
   assert.deepEqual((await job.collect()).pending,['hi-IN'])
   phase='completed';stale=false
  }
  assert.deepEqual((await job.collect()).ready,languages)
  assert.equal(inventory(output)[index],undefined)
  for(const lang of languages)lesson(index,lang).approve()
 }
 assert.equal(jobs.length,13)
 assert.throws(()=>lesson(0,'remaining'),/already registered/)
 const pilot=path.join(root,'pilot')
 const pilotClient=publisher({root:pilot,key:'fixture',request:async(url,options)=>{
  if(url.endsWith('/text-to-speech'))return Response.json({audios:[wav.toString('base64')]})
  if(url.endsWith('/dubbing/jobs')){
   const targets=JSON.parse(options.body).target_langs
   assert.deepEqual(targets,targets.length===1?['hi-IN']:languages.slice(1).map(studioCode))
   return Response.json({data:{job_id:'test',upload_url:'https://storage.example/upload'}})
  }
  return request(url,options)
 }})
 await pilotClient(0,'hi-IN').prepare()
 await pilotClient(0,'hi-IN').start(10)
 assert.equal((await pilotClient(0,'remaining').prepare()).estimatedINR,48)
 await pilotClient(0,'remaining').start(50)
 assert.equal(steps.filter(s=>s.endsWith('/text-to-speech')).length,13)
 const server=create({dbFile:':memory:',key:'',tutorialDir:output})
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  const base='http://127.0.0.1:'+server.address().port
  const p=await browser.newPage({viewport:{width:1020,height:668}})
  p.setDefaultTimeout(6000)
  const posts=[]
  p.on('request',r=>{if(r.method()==='POST')posts.push(r.url())})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(base+'/guides')
  await p.waitForSelector('#translateGuide')
  for(const {index,id} of catalog){
   await p.evaluate(i=>selectGuide(i),index)
   await p.click('#translateGuide')
   for(const lang of languages){
    await p.selectOption('#translationLanguage',lang)
    await p.click('#translateNow')
    await p.waitForSelector('#translateNow:enabled')
    assert((await p.innerText('#translationResult')).includes('/'+(index+1)+'/'+studioCode(lang)+'/srt'))
    const r=await fetch(base+'/tutorials/'+index+'/'+id+'/'+lang+'.wav')
    assert.equal(r.status,200)
    assert.deepEqual(Buffer.from(await r.arrayBuffer()),wav)
   }
   await p.click('#closeTranslation')
  }
  for(const width of [1020,360,320]){
   await p.setViewportSize({width,height:620})
   await p.click('#translateGuide')
   await p.click('#listenReading')
   await p.waitForSelector('#tutorialTime')
   await p.waitForSelector('#stopReading:not([hidden])')
   assert(await p.evaluate(()=>document.querySelector('#translation').scrollWidth<=document.querySelector('#translation').clientWidth))
   await p.click('#listenReading')
   assert.match(await p.innerText('#listenReading'),/Resume/)
   await p.evaluate(()=>{const s=document.querySelector('#tutorialTime');s.value='4';s.dispatchEvent(new Event('input'))})
   await p.waitForFunction(()=>document.querySelector('.spokenCue')?.textContent.trim()==='Second cue')
   await p.click('#listenReading')
   await p.click('#stopReading')
   await p.click('#closeTranslation')
  }
  assert.deepEqual(errors,[])
  const sample=base+'/tutorials/0/'+catalog[0].id+'/hi-IN.wav'
  const range=await fetch(sample,{headers:{range:'bytes=44-55'}})
  assert.equal(range.status,206)
  assert.equal((await range.arrayBuffer()).byteLength,12)
  assert.equal((await fetch(sample,{headers:{range:'bytes=999999-'}})).status,416)
  assert(!posts.some(s=>/translate|narrate|dub/.test(s)))
  assert.equal((await fetch(base+'/tutorials/0/'+catalog[1].id+'/hi-IN.wav')).status,404)
  assert.equal((await fetch(base+'/tutorials/0/'+catalog[0].id+'/hi-IN.wav',{method:'POST'})).status,405)
  console.log('13 guides × 10 languages passed with mock dubbing, transcripts, audio delivery, transport controls, partial jobs and budget checks')
 }finally{await browser.close();server.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(root,{recursive:true,force:true}))
