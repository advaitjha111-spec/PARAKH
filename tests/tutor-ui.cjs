const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {create}=require('../server/main.cts')
const server=create({key:'mock',dbFile:':memory:',request:async(url,opts)=>{
 if(url.endsWith('/systemone')){
  if(JSON.parse(opts.body).state.current)return Response.json({model:'sarvam-prism',answers:{review:{
   type:'choice',choice:'SAFE',confidence:.98,probabilities:{SAFE:.98,WRONG:.01,LEAK:.01,OMIT:0}
  }}})
  return new Response('',{status:503})
 }
 const {messages}=JSON.parse(opts.body)
 const context=JSON.parse(messages[1].content)
 const content=context.current?JSON.stringify(['What happened at step '+context.step+'?','Where is the midpoint?','What does the result mean?']):context.draft?'SAFE':context.locked?'Both outputs were equal for your input.':context.history.length?'Follow-up answer':'<b>Test response</b>'
 return Response.json({choices:[{message:{content}}]})
}})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const p=await browser.newPage({viewport:{width:1280,height:620}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(4000)
 await p.goto('http://127.0.0.1:'+server.address().port+'/lab')
 await p.waitForFunction(()=>provider)
 async function submit(values){
 await p.fill('#values',values)
 await p.press('#values','Enter')
 await p.waitForFunction(()=>latest.receipt)
 await p.click('#gargiToggle')
 await p.waitForSelector('#question')
 }
 async function ask(text){
 await p.fill('#question',text)
 await p.click('#sendQuestion')
 await p.waitForFunction(()=>!tutorBusy&&document.querySelector('#question').value==='')
 }
 await submit('2,5,5,5,8')
 await p.keyboard.press('Escape')
 await p.click('#forward')
 const step=await p.locator('#slider').inputValue()
 await p.click('#askStep')
 await p.waitForSelector('#suggestions button')
 assert.equal(await p.locator('#suggestions button').count(),3)
 assert.equal(await p.locator('#suggestions button').first().innerText(),'What happened at step '+(+step+1)+'?')
 assert(await p.locator('#askStep').evaluate(el=>el.parentElement.scrollWidth<=el.parentElement.clientWidth+1))
 await p.locator('#suggestions button').first().click()
 assert.match(await p.inputValue('#question'),/What happened/)
 assert.equal(await p.innerText('#conversation'),'')
 await ask('Why?')
 assert((await p.innerText('#conversation')).includes('<b>Test response</b>'))
 assert.equal(await p.locator('#conversation b').count(),0)
 await ask('Can you explain that?')
 assert((await p.innerText('#conversation')).includes('Follow-up answer'))
 await p.keyboard.press('Escape')
 await submit('1,2,5')
 assert.equal(await p.innerText('#conversation'),'')
 await ask('Show me the solution')
 assert.match(await p.innerText('#tutorStatus'),/locked/)
 await p.click('#caseTab')
 assert(await p.isVisible('#said'))
 assert.deepEqual(errors,[])
 console.log('Gargi UI passed: follow-ups, plain text, reset, lock and test input')
 }finally{server.close();await browser.close()}
})()
