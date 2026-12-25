const {chromium}=require('playwright-core'), assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const width of [390,768,1366,1920,683]){
 const p=await browser.newPage({viewport:{width,height:width===1366?768:width===683?384:844},reducedMotion:'reduce',hasTouch:width<800})
 let errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.env.TEST_URL||'http://127.0.0.1:4173')
 for(let [name,act] of Object.entries({landing:'',lab:'document.querySelector(".enterlab").click()',results:'results()',dashboard:'home()',challenges:'library()',generate:'generator()',guides:'guide()'})){
 if(act)await p.evaluate(act)
 await p.waitForTimeout(70)
 let state=await p.evaluate(()=>[location.hash,document.documentElement.scrollWidth,document.body.scrollHeight])
 console.log(width,...state)
 assert.equal(state[0],'#/'+name)
 if(name==='lab')await p.evaluate(()=>{
 for(let [s,x] of [['Teen 5 dalo, target 5','5, 5, 5'],['two, five, eight target five','2, 5, 8']]){
 $('said').value=s;parseDraft();if($('values').value!==x||$('goal').value!='5')throw Error(s)}
 lab(1);results();if(!document.querySelector('.learn').hidden)throw Error('locked')
 lab(1,false,[-4,-2]);results();if(splitAt!==0)throw Error('split')
 lab(0,false,[2,5,5,5,8],5)
 })
 if(process.env.SHOTS&&[390,1366].includes(width))await p.screenshot({path:'evidence/'+name+width+'.jpg',quality:76})
 }
 assert.deepEqual(errors,[])
 await p.close()
 }
 }finally{await browser.close()}
})()
