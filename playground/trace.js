// Instrument only the disposable Trace run. A watch comment opts out of automatic selection.
function instrument(source,tag){
 const edits=[],manual=[],scopes=[]
 const masked=source.replace(/^\s*#.*$|\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/gm,(s,pos)=>{
  const watch=s.match(/^\/\/\s*watch:\s*(.*)$/)
  if(watch){
   const names=new Set()
   for(const item of watch[1].split(',')){
    const m=item.trim().match(/^([A-Za-z_]\w*)(?:\[\s*([A-Za-z_]\w*|\d+)\s*\])?$/)
    if(!m)throw Error('Use a variable or a simple index, such as // watch: a[i], sum.')
    names.add(m[1])
    if(m[2]&&!/^\d+$/.test(m[2]))names.add(m[2])
   }
   if(names.size>10)throw Error('Watch up to ten variables at each statement.')
   manual.push([pos,[...names]])
  }
  return s.replace(/[^\n]/g,' ')
 })
 let sites=0
 function mark(pos,names,condition=''){
  if(!names.length)return
  if(++sites>240)throw Error('More than 240 trace sites. Use fewer // watch: comments to select the steps you need.')
  const line=source.slice(0,pos).split('\n').length
  const writes=names.slice(-10).map(n=>'pk_trace::put("'+n+'",'+n+');').join('')
  edits.push([pos,' if('+condition+'pk_trace::count<100){++pk_trace::count;std::fprintf(stderr,"'+tag+line+'");'+writes+'std::fprintf(stderr,"|end\\n");} '])
 }
 if(manual.length)for(const [pos,names] of manual){
  const prefix=masked.slice(0,pos)
  const branch=prefix.match(/\b(?:if\s*\((?:[^(){};]|\([^(){};]*\))*\)|else\b(?!\s*if\b))\s*([^\s;{}][^;{}]*;)\s*$/)
  if(branch&&!/^\s*if\b/.test(branch[1])){
   const left=prefix.lastIndexOf(branch[1])
   edits.push([left,'{ '])
   mark(pos,names)
   edits.push([pos,' } '])
  }else if(/^\s*else\b/.test(masked.slice(pos))&&!/\}\s*$/.test(prefix)){
   throw Error('Put braces around the watched if branch so the else stays attached.')
  }else mark(pos,names)
 }
 else{
  let start=0,depth=0,init=0
  const vars=()=>[...new Map(scopes.flatMap(s=>[...s]))].filter(([,ready])=>ready).map(([name])=>name)
  for(let i=0;i<masked.length;i++){
   const c=masked[i]
   if(c==='(')depth++
   if(c===')')depth--
   if(depth||!';{}'.includes(c))continue
   const s=masked.slice(start,i).trim()
   if(c==='{'&&(init||/=\s*$/.test(s)||/\]\s*$/.test(s)&&/\bint\b/.test(s))){init++;continue}
   if(init){if(c==='}')init--;continue}
   start=i+1
   if(c==='{'){
    if(!scopes.length&&!/\bmain\s*\([^)]*\)\s*$/.test(s))continue
    const scope=new Map()
    scopes.push(scope)
    const loop=s.match(/^for\s*\(\s*(?:(?:unsigned|long|auto|int|size_t)\s+)+(\w+)\s*[=:]/)
    if(loop)scope.set(loop[1],true)
    const read=s.match(/^(?:while|if)\s*\(\s*(?:std::)?cin\s*>>\s*(\w+)\s*\)$/)
    if(read)scope.set(read[1],true)
    if(/^(?:for|if|while|else|do)\b/.test(s))mark(i+1,vars())
    continue
   }
   if(!scopes.length)continue
   if(c==='}'){scopes.pop();continue}
   const decl=s.match(/^(?:(?:const|unsigned|signed|long|int|short|bool|char|double|float|size_t|auto|(?:std::)?vector\s*<\s*int\s*>)\s+)+(.+)$/s)
   if(decl){
    for(const item of decl[1].replace(/\{[^{}]*\}|\([^()]*\)/g,'{}').split(',')){
     const m=item.match(/^\s*(\w+)\s*(?:\[[^\]]*\]\s*)?(?:=(?!=)|\{)/)
     const name=item.trim().match(/^\w+/)?.[0]
     if(name)scopes.at(-1).set(name,!!m)
    }
   }
   const assigned=s.match(/^([A-Za-z_]\w*)\s*=(?!=)/)
   if(assigned&&scopes.at(-1).has(assigned[1]))scopes.at(-1).set(assigned[1],true)
   const input=s.match(/^((?:std::)?cin)(?:\s*>>\s*[A-Za-z_]\w*)+$/)
   if(input){
    const names=s.split('>>').slice(1).map(x=>x.trim())
    mark(i+1,[...new Set([...vars(),...names])],input[1]+' && ')
    continue
   }
   // Do not split an unbraced if/else or inject into a loop header.
   if(/^(?:if|else)\b/.test(s)&&/^\s*else\b/.test(masked.slice(i+1)))continue
   if(!/^(for|while|do|switch|return|break|continue|goto|throw)\b/.test(s))mark(i+1,vars())
  }
 }
 if(!edits.length)return null
 for(const [i,text] of edits.reverse())source=source.slice(0,i)+text+source.slice(i)
 return '#include <cstdio>\n#include <type_traits>\n#include <vector>\n'+
 'namespace pk_trace { int count=0;\n'+
 'template<class T> void value(T x){if constexpr(std::is_floating_point_v<T>)std::fprintf(stderr,"%.9g",(double)x);else if constexpr(std::is_signed_v<T>)std::fprintf(stderr,"%lld",(long long)x);else std::fprintf(stderr,"%llu",(unsigned long long)x);}\n'+
 'template<class T> void put(const char*n,const T& x){if constexpr(std::is_arithmetic_v<T>){std::fprintf(stderr,"|%s=",n);value(x);}}\n'+
 'template<class T> void seq(const char*n,const T& a,size_t len){std::fprintf(stderr,"|%s=[",n);for(size_t i=0;i<len&&i<16;++i){if(i)std::fprintf(stderr,",");value(a[i]);}std::fprintf(stderr,len>16?",...]":"]");}\n'+
 'template<class T,size_t N> void put(const char*n,const T(&a)[N]){if constexpr(std::is_arithmetic_v<T>)seq(n,a,N);}\n'+
 'template<class T> void put(const char*n,const std::vector<T>&a){if constexpr(std::is_arithmetic_v<T>)seq(n,a,a.size());}}\n#line 1 "main.cpp"\n'+source
}

window.addEventListener('cppchange',()=>{
 const replay=document.getElementById('reopen')
 replay.hidden=true
 replay.onclick=null
})
function showTrace(frames,source){
 const modal=el('timeline'),seek=el('seek'),play=el('play')
 const lines=source.split('\n')
 if(!frames.length)return finish('No snapshots','No watched location ran. Add // watch: x after a statement where x has a value.')
 let index=0,clock
 const expressions=source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"/g,s=>s.replace(/[^\n]/g,' ')).split('\n')
 const tracked=new Map(),arrays=new Set(),indices=new Set()
 for(const frame of frames){
  for(const [key,v=''] of frame.values){
   if(v.startsWith('['))arrays.add(key)
   else if(/^-?\d+$/.test(v))indices.add(key)
  }
 }
 const controls=el('trackControls')
 controls.replaceChildren()
 for(const array of arrays){
  const used=new Set()
  for(const expr of expressions){
   for(const m of expr.matchAll(/\b(\w+)\s*\[\s*([^\]]+)\]/g)){
    if(m[1]===array)for(const name of m[2].match(/[a-zA-Z_]\w*/g)||[])if(indices.has(name))used.add(name)
   }
  }
  if(!used.size)continue
  const label=document.createElement('label'),select=document.createElement('select')
  label.textContent='Track on '+array+' '
  select.add(new Option('Auto','auto'))
  select.add(new Option('Off',''))
  for(const key of used)select.add(new Option(key,key))
  select.onchange=()=>{
   pause()
   if(select.value==='auto')tracked.delete(array)
   else tracked.set(array,select.value)
   draw(index)
  }
  label.append(select)
  controls.append(label)
 }
 function setPlayback(running){
  play.textContent=running?'Pause':'Play'
  play.dataset.running=String(running)
  play.setAttribute('aria-label',play.textContent+' execution trace')
 }
 setPlayback(false)
 function pause(){clearInterval(clock);clock=null;setPlayback(false)}
 function draw(i){
  index=i
  seek.value=i
  const {line,values}=frames[i],prev=new Map(frames[i-1]?.values)
  el('position').textContent='Step '+(i+1)+' / '+frames.length+' · Line '+line
  el('statement').textContent=lines[line-1]?.trim()
  const changes=[]
  const list=el('watches')
  const focus=[]
  const scalars=new Map(values)
  const statement=expressions[line-1]||''
  const accesses=Array.from(statement.matchAll(/\b(\w+)\s*\[\s*(\w+)\s*\]/g))
  // Show the operands of a simple midpoint expression only if the recorded values agree.
  const bounds=new Map()
  for(const match of expressions.slice(0,line).join('\n').matchAll(/\b(\w+)\s*=\s*\(\s*(\w+)\s*\+\s*(\w+)\s*\)\s*(?:\/\s*2|>>\s*1)\s*;/g)){
   const [,middle,left,right]=match
   const [lo,mid,hi]=[left,middle,right].map(key=>Number(scalars.get(key)))
   if([lo,mid,hi].every(Number.isSafeInteger)&&lo<=mid&&mid<=hi&&Math.floor((lo+hi)/2)===mid)bounds.set(middle,[left,right])
  }
  const priorPositions=new Map(Array.from(list.querySelectorAll('.movingIndex'),marker=>[marker.dataset.array,marker.getBoundingClientRect()]))
  list.replaceChildren()
  if(!values.length)list.textContent='Use numbers, numeric arrays or vectors here.'
  for(const [name,val=''] of values){
   const row=document.createElement('div'),label=document.createElement('strong')
   label.textContent=name
   row.append(label)
   const split=v=>v?.replace(/^\[|\]$/g,'').split(',')
   const old=split(prev.get(name))
   const inferred=accesses.filter(m=>m[1]===name&&indices.has(m[2])).map(m=>m[2])
   const pointer=tracked.has(name)?tracked.get(name):inferred[0]
   const keys=tracked.has(name)?[pointer]:[...new Set([...inferred,...(bounds.get(pointer)||[])])]
   const current=pointer&&scalars.get(pointer)
   if(pointer)row.className='trackedArray'
   split(val).forEach((x,k)=>{
    const cell=document.createElement('span')
    cell.textContent=x||'[]'
    if(val.startsWith('[')&&x&&x!=='...'){
     const sub=document.createElement('small')
     sub.textContent='['+k+']'
     cell.append(sub)
     const here=keys.filter(key=>key&&scalars.get(key)===String(k))
     if(here.length){
      cell.classList.add(here.includes(pointer)?'atIndex':'boundIndex')
      const marker=document.createElement('b')
      marker.className='movingIndex'
      marker.dataset.array=name+':'+here[0]
      if(here.includes(pointer)){
       const ends=bounds.get(pointer)
       if(ends)focus.push('The midpoint of indices '+scalars.get(ends[0])+' and '+scalars.get(ends[1])+' is '+k+'.')
       focus.push('At index '+k+', the value is '+x+'.')
      }
      marker.textContent=here.join(' · ')
      marker.title=here.join(' = ')+' = '+k
      cell.append(marker)
     }
    }
    if(i&&old?.[k]!==x){
     cell.classList.add('changed')
     if(x!=='...'){
      const key=name+(val.startsWith('[')?'['+k+']':'')
      changes.push(key+'  '+(old?.[k]??'new')+' → '+x)
     }
    }
    row.append(cell)
   })
   if(pointer&&!row.querySelector('.atIndex')){
    const msg=document.createElement('small')
    msg.textContent=current==null?pointer+' is out of scope':pointer+' = '+current+' is outside the displayed cells'
    row.append(msg)
   }
   list.append(row)
  }
  el('difference').textContent=!i?'First snapshot':changes.length?changes.slice(0,4).join('   ·   ')+(changes.length>4?'   +'+(changes.length-4)+' more':''):'No displayed values changed'
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(const marker of list.querySelectorAll('.movingIndex')){
    const old=priorPositions.get(marker.dataset.array)
    if(!old)continue
    const next=marker.getBoundingClientRect()
    const dx=old.left-next.left,dy=old.top-next.top
    if(dx||dy)marker.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],{duration:310,easing:'cubic-bezier(.2,.8,.2,1)'})
   }
  }
  const summary=describeStep(values,prev,focus)
  el('stepSummary').textContent=summary.replaceAll('`','')
  modal.dataset.summary=summary
  modal.dispatchEvent(new Event('stepchange'))
  el('before').disabled=i===0
  el('after').disabled=i===frames.length-1
  if(el('after').disabled)pause()
 }
 el('askSnapshot').onclick=()=>{
  pause()
  const snapshot=i=>({step:i+1,line:frames[i].line,values:Object.fromEntries(frames[i].values)})
  window.dispatchEvent(new CustomEvent('cppsnapshot',{detail:{
   selected:snapshot(index),prior:index?snapshot(index-1):null
  }}))
 }
 modal.onclose=pause
 modal.onpauseTrace=pause
 el('reopen').hidden=false
 el('reopen').onclick=()=>modal.showModal()
 seek.max=frames.length-1
 seek.oninput=()=>{pause();draw(+seek.value)}
 el('before').onclick=()=>{pause();draw(index-1)}
 el('after').onclick=()=>{pause();draw(index+1)}
 play.disabled=frames.length<2
 play.onclick=()=>{
  if(clock)return pause()
  modal.dispatchEvent(new Event('stepchange'))
  if(index===frames.length-1)draw(0)
  setPlayback(true)
  clock=setInterval(()=>draw(index+1),850)
 }
 el('closeTrace').onclick=()=>modal.close()

 draw(0)
 modal.showModal()
}

function describeStep(values,previous,focus){
 const changed=[],present=[]
 for(const [key,value=''] of values){
  const name='`'+key+'`'
  const old=previous.get(key)
  if(value.startsWith('[')){
   const before=old?.slice(1,-1).split(',')
   const cells=value.slice(1,-1).split(',').filter(x=>x&&x!=='...')
   cells.forEach((x,k)=>{
    if(before && before[k]!==x)changed.push('At index '+k+', '+name+' now holds '+x+'.')
   })
   present.push(name+' shows '+cells.length+' values.')
  }else if(old!==undefined && old!==value){
   changed.push(name+' changed from '+old+' to '+value+'.')
  }else if(old===undefined)present.unshift(name+' is '+value+'.')
 }
 const facts=focus.length>=2 ? focus : [...focus,...changed,...present]
 if(!facts.length)return values.length?'The displayed values stayed the same.':'No numeric values were recorded here.'
 const parts=[]
 for(const fact of facts.slice(0,4)){
  if(parts.join(' ').length+fact.length>=398)break
  parts.push(fact)
 }
 return parts.join(' ')||'Inspect the recorded values for this step.'
}
