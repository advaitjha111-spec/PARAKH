const el=id=>document.getElementById(id)
const code=el('code'),starter='#include <iostream>\n\nint main() {\n    \n    return 0;\n}\n'
let active,timer,assets
function finish(status,text='',tone=''){
 clearTimeout(timer)
 active?.terminate()
 active=null
 el('state').textContent=status
 el('result').textContent=text
 el('result').parentElement.dataset.result=tone
 el('stop').disabled=true
 el('suite').disabled=!el('suite').onclick
 el('trace').disabled=el('run').disabled=false
}
function run(tracing=false){
 if(el('batch').open)return
 if(active)return
 window.dispatchEvent(new Event('cppchange'))
 const source=code.value,stdin=el('values').value,expected=el('goal').value.trimEnd()
 if(!source.trim())return finish('Source required','Enter a complete C++ program.','error')
 let worker
 try{worker=active=new Worker('worker.js')}
 catch{return finish('Runner unavailable','Use a browser with Web Worker support.','error')}
 el('suite').disabled=el('trace').disabled=el('run').disabled=true
 el('stop').disabled=false
 el('state').textContent=assets?'Starting compiler…':'Loading compiler…'
 el('result').parentElement.dataset.result=''
 el('result').textContent=assets?'Using the compiler already loaded in this tab.':'The first run downloads about 29 MB. You can stop at any time.'
 if(matchMedia('(max-width:760px)').matches)el('stop').scrollIntoView({block:'start'})
 timer=setTimeout(()=>finish('Compiler startup timed out','Check your connection and retry.','error'),120000)
 worker.onerror=()=>{if(active===worker)finish('Runner unavailable','Refresh the page and try again.','error')}
 worker.onmessage=({data})=>{
  if(active!==worker)return
  if(data.ready){
   assets=data.assets||assets
   clearTimeout(timer)
   el('state').textContent='Compiling and running…'
   el('result').textContent=''
   timer=setTimeout(()=>finish('Time limit exceeded','Compilation and execution share a 10 second limit.','error'),10000)
   return
  }
  if(tracing){
   if(data.status!=='Done')return finish('Trace · '+data.status,data.text+'\nTry Run test without instrumentation.','error')
   finish('Trace complete',data.text||'(empty)')
   return showTrace(data.frames,source)
  }
  if(data.status!=='Done')return finish(data.status,data.text,'error')
  const actual=data.text.trimEnd()
  const match=expected===actual
  finish(expected?(match?'Matches your expectation':'Output differs'):'Program finished',
    (expected&&!match?'Expected\n'+expected+'\n\nOutput\n':'')+(data.text||'(empty)')+(data.stderr?'\n\nStandard error\n'+data.stderr:''),
    expected?(match?'match':'error'):'')
 }
 if(tracing){
  const tag='PK'+crypto.getRandomValues(new Uint32Array(2)).join('')
  let instrumented
  try{instrumented=instrument(source,tag)}
  catch(error){return finish('Check trace settings',error.message,'error')}
  if(!instrumented)return finish('No snapshots','Add // watch: x after a statement where x has a value, then trace again.')
  worker.postMessage({source:instrumented,stdin,assets,tag})
 }else worker.postMessage({source,stdin,assets})
}
function lines(){
 el('numbers').textContent=code.value.split('\n').map((_,i)=>i+1).join('\n')
 el('numbers').scrollTop=code.scrollTop
}
const example = [`#include <iostream>

// Read four numbers from Standard input.
int main() {
    int a[4];
    for (int &x : a) {
        if (!(std::cin >> x)) return 1;
    }

    // Use Trace to watch the total change.
    int sum = 0;
    for (int i = 0; i < 4; ++i) {
        sum += a[i]; // watch: a, i, sum
    }
    std::cout << sum;
    return 0;
}
`, '3 -2 5 4', '10']
const fields = [code, el('values'), el('goal')]
let draft
el('tryExample').onclick = async () => {
 const restoring = !!draft
 if (restoring && fields.some((field,i)=>field.value!==example[i]) &&
     !await decide('Restore your draft?', 'This discards changes to the example and restores your program and inputs.', 'Restore draft')) return
 const next = draft || example
 draft = restoring ? null : fields.map(field=>field.value)
 fields.forEach((field,i)=>{ field.value = next[i] })
 code.scrollTop = code.scrollLeft = 0
 code.dispatchEvent(new Event('input'))
 el('tryExample').textContent = restoring ? 'Try example' : 'Restore draft'
 finish('Ready', restoring ? 'Your program and inputs are back.' :
   'Run test to check the sum. For a replay, click Trace, choose i under Track on a and press Play.')
}
function reset(){
 draft = null
 el('tryExample').textContent = 'Try example'
 window.dispatchEvent(new Event('resetcases'))
 window.dispatchEvent(new Event('cppchange'))
 code.value=starter
 el('values').value=el('goal').value=''
 lines()
 finish('Ready','Write your program, add input if needed, then run the test.')
}
el('reset').onclick=async()=>{
 if((draft||code.value!==starter||el('values').value||el('goal').value)&&!await decide('Clear the editor?',draft ? 'The example and your saved draft will be removed.' : 'The program, input and expected output will be removed.', 'Clear editor'))return
 reset()
 code.focus()
 code.setSelectionRange(starter.indexOf('    \n')+4,starter.indexOf('    \n')+4)
}
el('stop').onclick=()=>finish('Stopped')
el('trace').onclick=()=>run(true)
el('run').onclick=()=>run()
for(const field of fields)field.oninput=()=>{window.dispatchEvent(new Event('cppchange'));if(field===code)lines();finish('Ready')}
code.onscroll=()=>{el('numbers').scrollTop=code.scrollTop}
document.addEventListener('keydown',e=>{if(!el('batch').open&&!el('timeline').open&&!el('helper').open&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run()}})
window.addEventListener('pagehide',()=>{if(active)finish('Stopped')})
if(location.pathname==='/')el('back').hidden=true
reset()
