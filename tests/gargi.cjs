const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(3000)
 await p.goto(pathToFileURL(resolve('Open-Parakh.html')).href+'#/lab')
 await p.evaluate(()=>document.fonts.ready)
 for(const [width,height] of [[1280,620],[1024,576],[1093,540],[1366,768],[960,540],[390,844]]){
 await p.setViewportSize({width,height})
 await p.evaluate(()=>lab(0))
 const button=p.locator('#gargiToggle')
 assert(!await p.isVisible('#gargiPanel'))
 const start=await p.locator('#values').inputValue()
 const bounds=await p.locator('.workspace').boundingBox()
 if(process.env.GARGI_SHOTS&&width===1280)await p.screenshot({path:'evidence/lab-compact.jpg',quality:94})
 await button.click()
 await p.fill('#said','Teen 5 dalo, target 5')
 assert.equal(await p.inputValue('#values'),start)
 assert.deepEqual(await p.locator('.workspace').boundingBox(),bounds)
 if(process.env.GARGI_SHOTS&&width===1280)await p.screenshot({path:'evidence/gargi-open.jpg',quality:94})
 await p.keyboard.press('Escape')
 assert(!await p.isVisible('#gargiPanel'))
 assert.equal(await p.inputValue('#values'),start)
 await button.click()
 await p.fill('#said','two target')
 assert(await p.isDisabled('#applyCase'))
 await p.fill('#said','Teen 5 dalo, target 5')
 await p.click('#applyCase')
 assert.equal(await p.inputValue('#values'),'5, 5, 5')
 assert(!await p.isVisible('#gargiPanel'))
 if(width<901)continue
 const issues=await p.evaluate(()=>{
 const bad=[]
 for(let i=0;i<tasks.length;i++){
 const set=generateSet(i,1,72)
 lab(i,false,evaluateGen(set).witness.array,set.t)
 for(const sel of ['.controls label','#viewRun','#nextAction','.controls [type=submit]','#forward']){
 const e=document.querySelector(sel),r=e.getBoundingClientRect(),parent=e.parentElement.getBoundingClientRect()
 if(r.top<parent.top-1||r.bottom>parent.bottom+1||r.right>parent.right+1||r.bottom>innerHeight)bad.push([i,sel])
 }
 if(document.body.scrollHeight>innerHeight+1)bad.push([i,'height'])
 }
 return bad
 })
 console.log(width,height,issues.slice(0,4))
 errors.push(...issues)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
