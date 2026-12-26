// Each case runs in a fresh worker. The suite and report stay in memory.
;(()=>{
 const dialog=el('batch'),rows=el('caseRows'),summary=el('summary'),save=el('saveReport')
 let cancel=null, running=false, report=''
 function resetReport(){
  report=''
  save.hidden=true
  summary.textContent=''
  for(const node of rows.querySelectorAll('.verdict'))node.replaceChildren()
 }
 function lock(value){
  running=value
  for(const field of rows.querySelectorAll('textarea,button'))field.disabled=value
  el('addCase').disabled=value||rows.childElementCount>=8
  el('runBatch').textContent=value?'Stop':'Run all ↗'
 }
 function add(input='',prediction=''){
  if(running||rows.childElementCount>=8)return
  resetReport()
  const row=document.createElement('div')
  row.className='caseRow'
  row.innerHTML='<div class="caseTitle"><strong></strong><button>Remove</button></div><div class="caseFields"><label>Input<textarea rows="2" maxlength="8192"></textarea></label><label>Expected output<textarea rows="2" maxlength="4096"></textarea></label></div><div class="verdict"></div>'
  const [a,b]=row.querySelectorAll('textarea')
  a.value=input;b.value=prediction
  function number(){
   Array.from(rows.children).forEach((item,i)=>{
    item.querySelector('strong').textContent='Case '+(i+1)
    item.querySelector('button').hidden=rows.childElementCount===1
   })
   lock(false)
  }
  row.querySelector('button').onclick=()=>{row.remove();resetReport();number()}
  row.oninput=resetReport
  rows.append(row)
  number()
  return a
 }
 function execute(source,stdin){
  return new Promise(resolve=>{
   let worker,timeout,done=false
   function end(data){
    if(done)return
    done=true
    clearTimeout(timeout)
    worker?.terminate()
    cancel=null
    resolve(data)
   }
   cancel=()=>end({status:'Stopped'})
   try{
    worker=new Worker('worker.js')
    timeout=setTimeout(()=>end({status:'Compiler startup timed out'}),120000)
    worker.onerror=()=>end({status:'Runner unavailable'})
    worker.onmessage=({data})=>{
     if(!data.ready)return end(data)
     assets=data.assets||assets
     clearTimeout(timeout)
     timeout=setTimeout(()=>end({status:'Time limit exceeded',text:'Compilation and execution exceeded 10 seconds.'}),10000)
    }
    worker.postMessage({source,stdin,assets})
   }catch{end({status:'Runner unavailable'})}
  })
 }
 function difference(expected,actual){
  let i=0
  while(expected[i]===actual[i]&&i<expected.length)i++
  const prefix=expected.slice(0,i).split('\n')
  const at=s=>i===s.length?'end of output':JSON.stringify(s[i])
  return 'Line '+prefix.length+', column '+(prefix.at(-1).length+1)+' · expected '+at(expected)+', got '+at(actual)
 }
 el('suite').disabled=!!active
 el('suite').onclick=()=>{
  if(active)return
  if(!rows.children.length)add(el('values').value,el('goal').value)
  dialog.showModal()
 }
 el('addCase').onclick=()=>add()?.focus()
 el('closeBatch').onclick=()=>dialog.close()
 dialog.onclose=()=>cancel?.()
 window.addEventListener('pagehide',()=>cancel?.())
 window.addEventListener('resetcases',()=>{rows.replaceChildren();resetReport()})
 code.addEventListener('input',resetReport)
 el('runBatch').onclick=async()=>{
  if(running){cancel?.();return}
  const source=code.value
  if(!source.trim()){summary.textContent='Add a program in the editor first.';return}
  resetReport()
  lock(true)
  const results=[]
  let pass=0,fail=0,unchecked=0,errors=0,stopped=false
  try{
   for(const [i,row] of Array.from(rows.children).entries()){
    const [input,goal]=Array.from(row.querySelectorAll('textarea'),t=>t.value)
    const pending='Running case '+(i+1)+' of '+rows.childElementCount
    summary.textContent=pending
    const box=row.querySelector('.verdict')
    box.textContent=pending
    const data=await execute(source,input)
    const expected=goal.trimEnd(),actual=(data.text||'').trimEnd()
    let label=data.status,detail=''
    if(label==='Done'){
     if(!expected){unchecked++;label='Unchecked'}
     else if(expected===actual){pass++;label='Passed'}
     else{fail++;label='Mismatch';detail=difference(expected,actual)}
    }else if(label==='Stopped')stopped=true
    else errors++
    const title=document.createElement('strong'),pre=document.createElement('pre')
    title.textContent=label
    title.className=label==='Passed'?'pass':label==='Unchecked'?'neutral':'fail'
    pre.textContent=(detail?detail+'\n':'')+(data.status==='Done'?'Output\n':'')+(data.text||'(empty)')+(data.stderr?'\nStandard error\n'+data.stderr:'')
    box.replaceChildren(title,pre)
    const load=document.createElement('button')
    load.textContent=data.status==='Done'?'Trace this case ↗':'Load in editor ↗'
    load.disabled=true
    load.onclick=()=>{
     dialog.close()
     el('values').value=input;el('goal').value=goal
     el('values').dispatchEvent(new Event('input'))
     if(data.status==='Done')run(true)
    }
    box.append(load)
    results.push(['Case '+(i+1)+' · '+label,'Input',input||'(empty)','Expected',expected||'(unchecked)',pre.textContent].join('\n'))
    if(['Stopped','Compilation error','Compiler startup timed out','Runner unavailable'].includes(label))break
   }
   const skipped=rows.childElementCount-results.length
   summary.textContent=pass+' passed · '+fail+' mismatched · '+errors+(errors===1?' error · ':' errors · ')+unchecked+' unchecked'+(skipped?' · '+skipped+' skipped':'')+(stopped?' · stopped':'')
   report=['PARAKH | C++ debugging report',summary.textContent,'Trailing whitespace ignored. Comparisons use your predictions.','Source\n'+source,...results].join('\n\n')
   save.hidden=false
  }finally{lock(false)}
 }
 save.onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}))
  a.download='parakh-debug-report.txt'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
})()
