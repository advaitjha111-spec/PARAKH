const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({reducedMotion:'reduce'})
 await p.goto(pathToFileURL(path.resolve(__dirname,'../Open-Parakh.html')).href)
 await p.evaluate(()=>document.fonts.ready)
 const issues=[]
 for(const [width,height] of [[320,568],[360,640],[375,667],[390,844],[430,932],[640,360],[768,1024],[800,620],[900,700],[1024,768],[1280,800],[1366,768],[1440,900],[1920,1080],[2560,1440]]){
 await p.setViewportSize({width,height})
 const errors=await p.evaluate(()=>{
 const rect=e=>e.getBoundingClientRect(),errors=[]
 const overlaps=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom
 for(const scene of document.querySelectorAll('.opening,.finalScene')){
 const art=rect(scene.querySelector('#heroSwitch,.lastSwitch')),footer=rect(scene.querySelector('.sfoot')),frame=rect(scene)
 const nav=rect(document.querySelector('.snav'))
 for(const item of scene.querySelectorAll('.copy h1,.copy h2,.copy p,.copy button,.copy .over')){
 const box=rect(item)
 if(overlaps(box,art)||overlaps(box,footer)||box.top-frame.top<nav.height||box.right>innerWidth||item.scrollWidth>item.clientWidth+2)errors.push(item.tagName+' '+item.textContent.slice(0,20))
 }
 if(overlaps(art,footer)||art.height<140||art.top-frame.top<nav.height)errors.push('art bounds '+art.height)
 }
 return errors
 })
 if(errors.length)issues.push({width,height,errors})
 if([390,1366].includes(width))await p.screenshot({path:path.resolve(__dirname,'../evidence/hero-'+width+'.jpg'),quality:85})
 }
 if(issues.length){console.log(issues);process.exitCode=1}else console.log('Both landing layouts clear at all 15 sizes')
 }finally{await b.close()}
})()
