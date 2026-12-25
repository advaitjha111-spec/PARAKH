const {chromium}=require('playwright-core')
;(async()=>{
const s=require('../server/main.cts').create({key:'mock',dbFile:':memory:'})
await new Promise(ok=>s.listen(0,'127.0.0.1',ok))
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1280,height:620},reducedMotion:'reduce'})
await p.goto('http://127.0.0.1:'+s.address().port+'/lab')
await p.evaluate(()=>document.fonts.ready)
const assert=require('node:assert/strict')
const failures=[]
for(const [width,height] of [[960,540],[1024,576],[1280,620],[1366,680],[1440,900]]){
 await p.setViewportSize({width,height})
 const issues=await p.evaluate(()=>{
  const misses={}
  function check(selector,i){
   const el=document.querySelector(selector),rect=el.getBoundingClientRect()
   if(!rect.height||rect.bottom>innerHeight+1||rect.right>innerWidth+1||rect.top<0)
    (misses[selector]??=[]).push([i,Math.round(rect.bottom)])
  }
  for(let i=0;i<tasks.length;i++){
   const set=generateSet(i,1,72)
   lab(i,false,evaluateGen(set).witness.array,set.t)
   $('askStep').hidden=false
   $('notice').textContent='Counterexample saved.'
   seek(1)
   for(const selector of ['#values','#askStep','#forward','#viewRun','#nextAction','.controls [type=submit]'])check(selector,i)
   results()
   check('#analysis .sync',i)
  }
  generator()
  check('#generate',0)
  guide()
  check('#predict button',0)
  return misses
 })
 console.log(width,JSON.stringify(issues))
 if(Object.keys(issues).length)failures.push(width)
}
assert.deepEqual(failures,[])
}finally{await b.close();s.close()}
})()
