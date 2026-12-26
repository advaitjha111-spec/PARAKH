const {chromium}=require('playwright-core'), assert=require('node:assert/strict')
;(async()=>{
 const server=require('../server/main.cts').create({key:'',dbFile:':memory:'})
 if(!process.env.TEST_URL)await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const width of [390,768,1366,1920,683]){
 const p=await browser.newPage({viewport:{width,height:width===1366?768:width===683?384:844},reducedMotion:'reduce',hasTouch:width<800})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const response=await p.goto(process.env.TEST_URL||'http://127.0.0.1:'+server.address().port)
 if(response)assert(response.ok(), 'Preview returned HTTP '+response.status())
 // Exercise the same entry point a visitor uses, including narrow screens.
 const nav=p.locator('#landing .snav')
 assert.equal(await nav.locator('.langs').count(),0,'Retired language badge returned')
 const open=nav.getByRole('button',{name:/open lab/i})
 await open.waitFor({state:'visible',timeout:5000})
 const rect=await open.boundingBox()
 assert(rect.x>=0 && rect.x+rect.width<=width+1,'Open lab is clipped at '+width+'px')
 await open.click({trial:true,timeout:5000})
 await p.evaluate(async()=>{
  const keys=document.querySelectorAll('#samplekeys img,#traceKeys img')
  if(keys.length!==10)throw Error('Missing keycaps')
  await Promise.all([...document.images].map(i=>i.decode()))
  await Promise.all([...document.querySelectorAll('svg image')].map(el=>{
   const img=new Image();img.src=el.href.baseVal;return img.decode()
  }))
 })
 for(let [name,act] of Object.entries({landing:'',lab:'',results:'results()',dashboard:'home()',challenges:'library()',generate:'generator()',guides:'guide()'})){
 if(name==='lab')await open.click({timeout:5000})
 else if(act)await p.evaluate(act)
 await p.waitForTimeout(70)
 let state=await p.evaluate(()=>[location.hash,document.documentElement.scrollWidth,document.body.scrollHeight])
 console.log(width,...state)
 assert.equal(state[0],'#/'+name)
 if(name==='lab'){assert.equal(await p.evaluate(()=>document.activeElement.id),'nameLab');await p.keyboard.press('Tab');assert(await p.evaluate(()=>document.activeElement!==document.body));await p.evaluate(()=>{lab(1,false,Array(20).fill(-10000));if(!document.querySelector('#src .now')||$('values').value.split(',').length!==20)throw Error('trace')})}
 if(name==='lab')await p.evaluate(()=>{
 lab(12,false,[0,-1]);results();lab(12,true,[-1,0]);results();lab(0);const previous=[$('values').value,$('goal').value];$('said').value='two, three';parseDraft();if($('values').value!==previous[0]||$('goal').value!==previous[1]||!$('notice').textContent.includes('target'))throw Error('missing target should retain input and display an error');for(let [s,x] of [['Teen 5 dalo, target 5','5, 5, 5'],['two, five, eight target five','2, 5, 8']]){
 $('said').value=s;parseDraft();if($('values').value!==x||$('goal').value!='5')throw Error(s)}
 lab(1);results();if(!document.querySelector('.learn').hidden)throw Error('locked');if($('insight').textContent)throw Error('spoiler');$('reference').querySelector('button').click();if(!openDiff)throw Error('reveal')
 lab(1,false,[-4,-2]);results();if(splitAt!==0)throw Error('split')
 lab(0,false,[2,5,5,5,8],5)
 })
 if(name==='guides')await p.evaluate(()=>{
 for(let i=0;i<tasks.length;i++){
 selectGuide(i);const state=learning(i)
 if(String(state.before)===String(state.transfer))throw Error('duplicate')
 state.stage=2;state.help=true;drawGuide()
 $('prediction').value=String(oracleGen(i,state.transfer,state.t));$('reasoning').value='Reviewed the entire input';gradePrediction()
 if(state.independent)throw Error('assisted')
 }
 selectGuide(0)
 })
 if(name==='generate'){await p.click('#generate');await p.waitForFunction(()=>document.querySelector('#genState').textContent==='Checks passed',null,{timeout:4000})}
 if(process.env.SHOTS&&[390,1366].includes(width))await p.screenshot({path:'evidence/'+name+width+'.jpg',quality:76})
 }
 assert.deepEqual(errors,[])
 await p.close()
 }
 }finally{if(server.listening)server.close();await browser.close()}
})()
