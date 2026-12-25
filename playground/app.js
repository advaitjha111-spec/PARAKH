const el=id=>document.getElementById(id)
let active,timer
function finish(status,text=''){
 clearTimeout(timer)
 active?.terminate()
 active=null
 el('state').textContent=status
 el('result').textContent=text
 el('stop').disabled=true
 el('run').disabled=false
}
function run(){
 const source=el('code').value,stdin=el('values').value
 if(!source.trim())return finish('Enter a C++ program first')
 const worker=active=new Worker('/worker.js')
 el('run').disabled=true
 el('stop').disabled=false
 el('state').textContent='Loading compiler…'
 el('result').textContent=''
 timer=setTimeout(()=>finish('Compiler startup timed out'),30000)
 worker.onerror=()=>finish('Runner unavailable')
 worker.onmessage=({data})=>{
  if(active!==worker)return
  if(data.ready){
   clearTimeout(timer)
   el('state').textContent='Compiling and running…'
   timer=setTimeout(()=>finish('Time limit exceeded','Compilation and execution share a 10 second limit.'),10000)
   return
  }
  if(data.status!=='Done')return finish(data.status,data.text)
  const expected=el('goal').value.trimEnd()
  const actual=data.text.trimEnd()
  finish(expected?(actual===expected?'Matches your expectation':'Output differs'):'Program finished',
    (expected?'Expected\n'+expected+'\n\n':'')+'Output\n'+(actual||'(empty)'))
 }
 worker.postMessage({source,stdin})
}
el('reset').onclick=()=>{
 el('code').value='#include <iostream>\nusing namespace std;\n\nint main() {\n  int x, best = 0;\n  while (cin >> x) {\n    if (x > best) best = x;\n  }\n  cout << best;\n}'
 el('values').value='-4 -2'
 el('goal').value='-2'
 finish('Ready')
}
el('stop').onclick=()=>finish('Stopped')
el('run').onclick=run
for(const id of ['values','goal','code'])el(id).oninput=()=>finish('Ready')
el('reset').click()
