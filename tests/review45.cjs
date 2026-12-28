const assert=require('node:assert/strict')
const calls=[]
const app=require('../server/main.cts').create({dbFile:':memory:',key:'fixture',hosting:{accept:()=>true,quota:()=>async()=>true},request:async(url,options)=>{
 calls.push(options.body)
 if(url.endsWith('dictate'))return Response.json({degraded:false,text:'Polished',transcript:'raw'})
 if(url.endsWith('completions')&&JSON.parse(options.body).model==='sarvam-105b')return Response.json({choices:[{finish_reason:'length',message:{content:'Incomplete'}}]})
 if(url.endsWith('completions'))return Response.json({choices:[{message:{content:'Review the recorded values.'}}]})
 return Response.json({audios:['AA==']})
}})
async function check(){
 await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
 try{
  const base='http://127.0.0.1:'+app.address().port
  const guest=async()=> (await fetch(base+'/api/health?view=session')).headers.get('set-cookie').split(';')[0]
  const a=await guest(),b=await guest()
  const post=async(cookie,path,data,status=200)=>{
   const r=await fetch(base+'/api/'+path,{method:'POST',headers:{cookie,'Content-Type':Buffer.isBuffer(data)?'audio/wav':'application/json'},body:Buffer.isBuffer(data)?data:JSON.stringify(data)})
   const json=await r.json()
   assert.equal(r.status,status,path+JSON.stringify(json))
   return json
  }
  const redirect=await fetch(base+'/playground',{redirect:'manual'})
  assert.equal(redirect.status,302)
  assert.equal(redirect.headers.get('location'),'/playground/')
  const speech=await post(a,'speech?purpose=question',Buffer.alloc(500))
  assert.equal(speech.transcript,'Polished')
  const {answer,ticket}=await post(a,'cpp/ask',{source:'int main(){}',question:'What is printed?',language:'English',stdin:'',expected:'',result:'No run yet',previous:''})
  assert(ticket&&answer)
  const before=calls.length
  await post(b,'cpp/listen',{ticket},422)
  await post(b,'cpp/listen',{text:'Arbitrary text'},422)
  await post(b,'cpp/listen',{cppStep:'Arbitrary text'},422)
  await post(b,'translate',{cppStep:'Arbitrary text',target:'hi-IN'},422)
  assert.equal(calls.length,before)
  await post(a,'cpp/listen',{ticket})
  assert.equal(JSON.parse(calls.at(-1)).text,answer)
  await post(a,'cpp/listen',{kind:'result',status:'Program finished',output:'Arbitrary text',language:'Hindi'})
  assert.equal(JSON.parse(calls.at(-1)).language_code,'hi-IN')
  assert(!calls.at(-1).includes('Arbitrary'))
  await post(a,'cpp/listen',{kind:'result',status:'Output differs',output:'Expected\n-2\n\nOutput\n0'})
  assert(JSON.parse(calls.at(-1)).text.includes('Expected -2. Output 0'))
  await post(a,'cpp/listen',{cppStep:'The midpoint of indices 0 and 4 is 2. At index 2, the value is -5.'})
  await post(a,'cpp/listen',{cppStep:'`best` changed from -3 to 2.'})
  const c=await guest()
  const ask={source:'int main(){}',question:'Why?',language:'English',stdin:'',expected:'',result:'No run yet',previous:''}
  const count=calls.length
  // Each truncated draft needs a second provider call. Eight pairs fill the burst.
  for(let i=0;i<8;i++)await post(c,'cpp/ask',ask)
  await post(c,'cpp/ask',ask,429)
  assert.equal(calls.length-count,16)
  console.log('Restricted C++ playback, ticket isolation, trace validation, redirect and Dictate passed')
 }finally{app.close()}
}
check()
