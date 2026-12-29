// One-shot public release probe. No login, student writes, AI requests or continuous polling.
const {setTimeout:wait}=require('node:timers/promises')
const root='https://parakh-lab-wkzo.onrender.com'
const checks=[
 ['/',html=>html.includes('id="watchDemo"')],
 ['/readyz',body=>JSON.parse(body).ready===true],
 ['/walkthrough.js',body=>body.includes('walkScript')],
 ['/lab',html=>html.includes('id="desk"')]
]
async function probe(origin=root,delay=wait){
 let transient=false
 for(const [path,valid] of checks){
  for(let attempt=1;attempt<=3;attempt++){
   const start=Date.now()
   const response=await fetch(origin+path,{redirect:'error',signal:AbortSignal.timeout(90000)})
   const body=await response.text()
   console.log(new Date().toISOString(),path,response.status,Date.now()-start+'ms','attempt',attempt)
   if([502,503,504].includes(response.status)&&attempt<3){
    transient=true
    await delay(10000*attempt)
    continue
   }
   if(response.status!==200||!valid(body))throw Error('Unavailable or unexpected content at '+path)
   break
  }
 }
 if(transient)throw Error('Recovered after a gateway or availability error. Check the timestamps above.')
}
module.exports=probe
if(require.main===module)probe().catch(error=>{console.error(error.message);process.exitCode=1})
