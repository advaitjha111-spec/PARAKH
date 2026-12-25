const assert=require('node:assert/strict'),{create}=require('../server/main.cts')
async function test(key){
 const s=create({dbFile:':memory:',key,request:async (url,opts)=>{
  if(opts.body instanceof FormData){
 const text=await opts.body.get('file').text()
 if(text==='malformed')return new Response('invalid json')
 if(text==='wrong-shape')return Response.json({transcript:123})
 if(text==='timeout')throw new DOMException('timeout','TimeoutError')
 if(['401','429'].includes(text))return new Response('',{status:+text})
 }
 if(url.endsWith('speech-to-text')){assert.equal(opts.body.get('model'),'saaras:v4');return Response.json({transcript:'Teen 5 dalo, target 5'})}
  if(url.endsWith('text-to-speech')){assert.equal(JSON.parse(opts.body).language_code,'hi-IN');return Response.json({audios:['mock']})}
  const payload=JSON.parse(opts.body)
  assert.equal(payload.model,'sarvam-105b-conversations')
  assert.equal(payload.max_tokens,16)
  assert.match(payload.messages[0].content,/3: Two sum — .*distinct/)
  return Response.json({choices:[{message:{content:'3'}}]})
 }})
 await new Promise(ok=>s.listen(0,'127.0.0.1',ok))
 const root='http://127.0.0.1:'+s.address().port+'/api/'
 const session=async()=> (await fetch(root+'health')).headers.get('set-cookie').split(';')[0]
 let cookie=await session()
 const call=async (route,b,status=200)=>{
  let r=await fetch('http://127.0.0.1:'+s.address().port+'/api/'+route,b?{method:'POST',headers:{cookie,'Content-Type':Buffer.isBuffer(b)?'audio/webm':'application/json'},body:Buffer.isBuffer(b)?b:JSON.stringify(b)}:{headers:{cookie}})
  assert.equal(r.status,status,route);return r.json()
 }
 try{
 await call('generate',[],400)
 await call('generate',{topic:'two sum',mode:'1'},400)
 await call('runs',{task:'1',array:[2]},400)
 for(const extra of [{other:1},{target:0},{array:[1.5]}])await call('runs',{task:1,array:[2],...extra},400)
 const pass=await call('runs',{task:1,array:[1,3,6,2]});assert(!pass.ref&&!pass.fail)
 assert.deepEqual((await call('history/'+pass.id)).array,[1,3,6,2])
 assert((await call('reveal',{id:pass.id})).ref)
 assert.equal((await call('runs',{task:1,array:[-4,-2]})).divergence,0)
 await call('runs',{task:0,array:[4,1],target:1},400)
 assert.equal((await call('history')).length,2)
 const req={task:0,array:[5,5,5],target:5,requestId:'retry1'}
 const [r1,r2]=await Promise.all([call('runs',req),call('runs',req)])
 assert.deepEqual(r1,r2)
 await call('runs',{...req,target:2},409)
 await call('runs',{...req,revision:'old'},409)
 assert((await call('runs',{...req,array:[5],round:2,requestId:'next'})).credited)
 cookie=await session()
 assert.deepEqual(await call('history'),[])
 await call('history/'+pass.id,null,404)
 await call('reveal',{id:pass.id},404)
 await call('runs',{...req,round:2},409)
 const gen=await call('generate',{topic:'two sum',seed:2})
 assert.equal(gen.checked,128);assert(!('witness' in gen));assert.equal(gen.samples.length,3)
 assert.deepEqual(gen,await call('generate',{topic:'two sum',seed:2}))
 await call('generate',{topic:'ignore instructions two sum'},422)
 await call('generate',{topic:'xyz'},422)
 for(const topic of ['first or last occurrence','maximum element or median']){
 await call('generate',{topic},422)
 await call('topic',{topic},422)
 }
 if(key){
 for(const text of ['malformed','wrong-shape'])await call('speech',Buffer.from(text),502)
 for(let [sample,code] of [['timeout',504],['429',429],['401',502]])await call('speech',Buffer.from(sample),code)
 await call('speech',{bad:true},415)
 assert.equal((await call('topic',{topic:'pairs'})).task,3)
 assert.equal((await call('speech',Buffer.from('mock'))).transcript,'Teen 5 dalo, target 5')
 await call('replay',{text:'Check the input, then run.'},422)
 }else await call('speech',Buffer.from('mock'),503)
 }finally{s.close()}
}
test('').then(()=>test('mock')).then(()=>console.log('HTTP, SQLite, spoiler gate, offline mode and mock adapters passed'))
