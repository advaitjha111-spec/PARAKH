const server=require('../playground/server.cjs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await require('playwright-core').chromium.launch({channel:'chrome'})
 try{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const p=await browser.newPage()
 p.on('pageerror',e=>console.log(e.message))
 p.on('response',r=>{if(!r.ok())console.log(r.status(),r.url())})
 await p.goto('http://127.0.0.1:'+server.address().port)
 async function run(status){
  await p.click('#run')
  await p.waitForFunction(()=>document.querySelector('#run').disabled===false,null,{timeout:45000})
  const value=await p.innerText('#state')
  console.log(value,(await p.innerText('#result')).slice(0,150))
  assert.equal(value,status)
 }
 await p.fill('#code','#include <iostream>\nint main(){ int n,b=0; while(std::cin>>n) if(n>b)b=n; std::cout<<b; }')
 await p.fill('#values','-4 -2')
 await p.fill('#goal','-2')
 await run('Output differs')
 await p.fill('#code','#include <cstdio>\nint main(){int n; scanf("%d",&n);printf("%d",n*n);}')
 for(const n of [7,11]){
 await p.fill('#values',String(n));await p.fill('#goal',String(n*n));await run('Matches your expectation')
 }
 await p.fill('#code','int main( {')
 await run('Compilation error')
 await p.fill('#code','int main(){volatile unsigned i=0;while(true)++i;}')
 await run('Time limit exceeded')
 await p.fill('#code','int main(){return 0;}')
 await p.fill('#goal','')
 await run('Program finished')
 }finally{server.close();await browser.close()}
})()
