const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {translate}=require('../server/mayura.cts')
const {tasks,readChallenge,challengeBrief,translationLanguages}=require('../web/engine')
const {create}=require('../server/main.cts')
let calls=0
const server=create({key:'mock',dbFile:':memory:',request:async(url,options)=>{
 if(url.endsWith('/text-to-speech')){
  assert.equal(JSON.parse(options.body).text,'परीक्षण -1')
  return Response.json({audios:['UklGRg==']})
 }
 assert.equal(url,'https://api.sarvam.ai/translate')
 const data=JSON.parse(options.body)
 assert.equal(data.model,'mayura:v1')
 assert.equal(data.target_language_code,'hi-IN')
 if(calls)return Response.json({translated_text:'जाँच '+data.input})
 assert.equal(data.input,readChallenge(0).replace('−1','«-1»'))
 calls++
 return Response.json({translated_text:'परीक्षण -1'})
}})
;(async()=>{
 assert.equal(Object.keys(translationLanguages).length,10)
 for(const i of tasks.keys())assert.ok(challengeBrief(i).length)
 const src='Compare a[mid] and [3, -8] using '+String.fromCharCode(96)+'x++'+String.fromCharCode(96)
 const echo=async(_,body)=>({translated_text:'जाँच '+body.input})
 assert.equal(await translate(src,'hi-IN',echo,false),'जाँच '+src)
 for(const bad of ['','test -1','जाँच 1','जाँच -2'])await assert.rejects(translate('Check -1','hi-IN',async()=>({translated_text:bad}),true))
 await assert.rejects(translate(src,'hi-IN',async()=>({translated_text:'जाँच 3 -8'}),false))
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  const origin='http://127.0.0.1:'+server.address().port
  const p=await browser.newPage({reducedMotion:'reduce'})
  p.setDefaultTimeout(4000)
  await p.goto(origin+'/lab')
  await p.waitForSelector('#translateBrief')
  for(const data of [{target:'hi-IN',input:'arbitrary'},{task:0,target:'xx-IN'},{task:42,target:'hi-IN'},{replyId:'missing',target:'hi-IN'},{target:'hi-IN',task:1,input:'override'}]){
   const r=await p.request.post(origin+'/api/translate',{data})
   assert([400,422].includes(r.status()))
  }
  assert.equal(calls,0)
  for(const [width,height] of [[960,540],[1020,668],[390,844],[320,568]]){
   await p.setViewportSize({width,height})
   await p.click('#translateBrief')
   assert.equal(await p.locator('#translationLanguage option').count(),10)
   assert.equal(await p.innerText('#translationOriginal'),readChallenge(0))
   assert(await p.evaluate(()=>document.querySelector('#translation').scrollWidth<=document.querySelector('#translation').clientWidth))
   if(width===960){
    const done=p.waitForResponse(r=>r.url().endsWith('/api/translate'))
    await p.click('#translateNow')
    const {ticket}=await (await done).json()
    const other=await browser.newPage()
    await other.goto(origin+'/lab')
    const post=(page,route,data)=>page.request.post(origin+'/api/'+route,{data})
    assert.equal((await post(other,'narrate',{ticket})).status(),422)
    assert.equal((await post(p,'narrate',{ticket})).status(),200)
    const {id}=await (await post(p,'runs',{task:0,array:[2,5,8],target:5,requestId:'testing'})).json()
    assert.ok(id)
    const get=(source,page=p)=>post(page,'translate',{target:'hi-IN',...source})
    assert.equal((await get({report:id},other)).status(),422)
    const locked=await (await get({report:id})).json()
    assert.ok(locked.original.endsWith('expose a bug.'))
    assert.equal((await get({trace:{id,step:10000}})).status(),422)
    const selected=await (await get({trace:{id,step:1}})).json()
    assert.ok(selected.original.endsWith('Step 1. Start with the whole array.'))
    await other.close()
    await p.waitForSelector('#translationResult:not(:empty):lang(hi-IN)')
    await p.selectOption('#translationLanguage','bn-IN')
    assert.equal(await p.innerText('#translationResult'),'')
    await p.selectOption('#translationLanguage','hi-IN')
    assert.equal(await p.innerText('#translationResult'),'परीक्षण -1')
    assert.equal(calls,1)
   }
   await p.keyboard.press('Escape')
   await p.waitForSelector('#translation',{state:'hidden'})
  }
  console.log('Mayura UI, validation, protected values, session scope and cached selection passed')
 }finally{server.close();await browser.close()}
})()
