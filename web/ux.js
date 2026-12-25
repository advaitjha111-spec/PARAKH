let paused=null,cursor=0,splitAt=-1,openDiff=false,logbook=[],negativeRound=false,roundTwo=false,solved=new Set(),ready=false
try{
 const data=JSON.parse(localStorage.getItem('parakh.v2'))
 if(data){logbook=data.runs.filter(r=>Number.isInteger(r.i)&&tasks[r.i]&&Number.isFinite(r.at));negativeRound=data.negativeRound===true;roundTwo=data.roundTwo===true;solved=new Set(data.done)}
}catch{}
const sessions=new Map()
function learning(i){
 if(!sessions.has(i)){
  const {pool,t}=generateSet(i,0,crypto.getRandomValues(new Uint32Array(1))[0])
  const [before,transfer]=pool.filter(a=>a.length>2&&String(a)!==String(book[i][0]))
  sessions.set(i,{before,transfer,t,stage:0,help:false,attempts:0,correct:0,independent:false})
 }
 return sessions.get(i)
}
function renderPrediction(){
 const state=learning(gi),pre=state.stage===0
 $('prediction').value=$('reasoning').value=''
 $('predict').hidden=![0,2].includes(state.stage)
 $('questionCase').textContent=(pre?'Before practice':'Fresh case')+' · '+tasks[gi]+' '+labelCase(pre?state.before:state.transfer,gi,state.t)
 $('assessment').textContent=state.note||''
 $('choices').hidden=$('gquiz').hidden=pre
 if(pre)$('gmsg').textContent='Predict the expected output below before stepping through the example.'
}
function skipPrediction(){
 const state=learning(gi)
 state.help=true
 state.note=state.stage===2?'Expected '+oracleGen(gi,state.transfer,state.t)+'. Review the worked example.':'Follow the steps, then answer the quick check.'
 state.stage++;drawGuide()
}
function gradePrediction(){
 const state=learning(gi),pre=state.stage===0
 if(![0,2].includes(state.stage)||!$('reasoning').value.trim())return
 const expected=oracleGen(gi,pre?state.before:state.transfer,state.t)
 const ok=$('prediction').value.trim().toLowerCase()===String(expected)
 if(ok)state.correct++
 if(!pre){state.attempts++;state.independent=ok&&!state.help&&state.attempts===1}
 state.note=ok?(pre?'Correct. Try the worked example.':'Correct prediction. Explain the rule to a peer.'):'Expected '+expected+'. Revisit '+book[gi][2]+' and try the Lab.'
 state.stage++
 drawGuide()
}
function manual(d){
 cancelTour()
 let marks=[0,1,2.6,5.5]
 if(d)paused=marks[Math.max(0,Math.min(3,traceStage+d))]
 else if(paused!==null||performance.now()-traceStart>=5500){traceStart=performance.now()-(paused!==null&&paused<5.5?paused:0)*1000;paused=null}
 else paused=(performance.now()-traceStart)/1000
 traceStep(paused??0)
}
function statusOf(i){return solved.has(i)?'Solved':(i===0&&roundTwo||i===12&&negativeRound)?'Round 2':'Round 1'}
function remember(run,fail){

 if(!ready)return
 if(run&&fail&&!second){if(task===0)roundTwo=true;if(task===12)negativeRound=true}
 if(run){const state=learning(task);if(!state.found){state.runs=(state.runs||0)+1;state.found=fail}logbook.unshift({at:Date.now(),i:task,fail});logbook.length=Math.min(5000,logbook.length)}
 try{localStorage.setItem('parakh.v2',JSON.stringify({runs:logbook,negativeRound,roundTwo,done:[...solved]}))}catch{}
}
function activity(){
 let start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-(start.getDay()+6)%7-7*$('week').selectedIndex)
 let days='Mon Tue Wed Thu Fri Sat Sun'.split(' '),runs=days.map(()=>{let t=+start;start.setDate(start.getDate()+1);return logbook.filter(r=>r.at>=t&&r.at<+start)})
 document.querySelector('.stats').innerHTML=[['Test runs',runs.flat().length],['Bugs found',runs.flat().filter(r=>r.fail).length],['Active days',runs.filter(r=>r.length).length]].map(([k,v])=>'<div><strong>'+v+'</strong><span>'+k+'</span></div>').join('')
 document.querySelector('.bars').innerHTML=runs.map((v,i)=>'<div tabindex="0" class="bar" data-v="'+v.length+' runs"><i><u style="height:'+Math.min(90,v.length*18)+'px"></u></i>'+days[i]+'</div>').join('')
 let ids=[...new Set(logbook.map(r=>r.i))].slice(0,3)
 $('historyList').innerHTML=ids.map(i=>'<button class="line" onclick="pick('+i+')"><i>'+String(i+1).padStart(2,'0')+'</i><strong>'+tasks[i]+'</strong><span>'+specs[i][2]+'</span><b>'+statusOf(i)+'</b>↗</button>').join('')||'<p>Run your first test to see your activity here.</p>'
 document.querySelector('.feature .mono').textContent='First occurrence / '+statusOf(0)
 document.querySelector('.feature p').textContent=solved.has(0)?'You caught both bugs. Try a new input.':roundTwo?'Can you break the fix with another sorted array?':'Find a test that makes binary search return the wrong index.'
 document.querySelector('.feature button').textContent=(solved.has(0)?'Replay':roundTwo?'Resume':'Start')+' challenge ↗'
}
async function revealRun(){
 const run=showing
 if(showing===run){learning(run.id).help=true;startDiff(true)}
}
function startDiff(unlock){
 if(unlock)fillReview(showing)
 openDiff=unlock
 document.querySelector('.learn').hidden=!unlock
 splitAt=unlock?divergence(showing.bug,showing.ref):-1
 let max=Math.max(showing.bug.frames.length,unlock?showing.ref.frames.length:0)-1
 $('unified').max=max
 $('jump').hidden=splitAt<0
 $('jump').textContent='First state difference · '+(splitAt+1)
 $('unified').style.background=splitAt<0?'#505050':'linear-gradient(to right,#555 0%,#555 '+Math.max(0,100*splitAt/max-1)+'%,#ff5727 '+100*splitAt/max+'%,#555 '+Math.min(100,100*splitAt/max+1)+'%)'
 if(!unlock)$('reference').innerHTML='<h3>Corrected code locked</h3><p>Keep testing, or reveal the solution and code review.</p><button class="pill outline" onclick="revealRun()">Reveal spoiler</button>'
 syncStep(splitAt<0?0:splitAt)
}
function syncStep(n){
 cursor=Math.max(0,Math.min(n,+$('unified').max));$('unified').value=cursor
 $('eventLabel').textContent=(cursor+1)+' / '+(+$('unified').max+1)
 for(let side of openDiff?[0,1]:[0]){
 let panel=$(side?'reference':'candidate'),d=side?showing.ref:showing.bug,k=Math.min(cursor,d.frames.length-1),f=d.frames[k],base=Math.max(0,Math.min(f.line-2,d.lines.length-5))
 panel.innerHTML='<div class="row"><b>'+(side?'Corrected':'Challenge')+' code</b><small>'+(cursor>k?'Finished':'Step '+(k+1))+'</small></div><pre></pre><div class="chips"></div><p></p>'
 d.lines.slice(base,base+5).forEach((line,j)=>{let e=document.createElement('code');e.textContent=String(base+j+1).padStart(2,'0')+'  '+line;e.classList.toggle('now',base+j===f.line);panel.querySelector('pre').append(e)})
 panel.querySelector('p').textContent=f.msg
 for(let [key,v] of Object.entries({...f.v,...(k===d.frames.length-1?{return:d.value}:{})})){let e=document.createElement('span');e.textContent=key+' = '+v;panel.querySelector('.chips').append(e)}
 }
}
function previewGargi(){
 $('applyCase').disabled=true
 $('parsed').textContent=''
 if(!$('said').value.trim())return
 try{
  const {array,target:t}=parseUtterance($('said').value)
  if(!$('goal').disabled&&t===null)throw Error('Include the target, for example “target 5”.')
  if($('goal').disabled&&t!==null)throw Error('This exercise only needs the array.')
  if(!validGen(task,array,t??0))throw Error([0,4].includes(task)?'Sort the array from smallest to largest.':task===2?'Include two different values.':'Enter at least two numbers.')
  $('parsed').textContent='['+array.join(', ')+']'+(t===null?'':' / Target '+t)
  $('applyCase').disabled=false
 }catch(e){$('parsed').textContent=e.message}
}
function applyGargi(){
 previewGargi()
 if($('applyCase').disabled)return
 parseDraft()
 $('gargiPanel').hidePopover()
 $('values').focus()
}
function setupGargi(){
 const panel=$('gargiPanel')
 panel.addEventListener('beforetoggle',event=>{
  $('said').placeholder=$('goal').disabled?'Example: minus four, minus two':'Teen 5 dalo, target 5'
  $('gargiStatus').textContent='Check the array before using it.'
  previewGargi()
 })
}
function parseDraft(){
 dirty()
 try{
 let {array,target:t}=parseUtterance($('said').value)
 if(!$('goal').disabled&&t===null)throw Error('Include a target or enter the array manually.')
 if($('goal').disabled&&t!==null)throw Error('Remove the target for this problem.')
 $('values').value=array.join(', ');if(t!==null)$('goal').value=t
 $('parsed').textContent='['+array.join(', ')+']'+($('goal').disabled?'':' · target '+$('goal').value)
 $('notice').textContent='Review the values before running.'
 }catch(e){$('parsed').textContent='';$('values').value='';$('notice').textContent=e.message}
}
function boot(){
 setupGargi()
 ready=true
 let pages={landing:()=>openExtra('landing'),dashboard:home,lab:()=>lab(0),challenges:library,generate:generator,guides:guide,results:()=>latest?results():lab()}
 async function route(){let path=location.hash.slice(2)||location.pathname.slice(1)
 ;(Object.hasOwn(pages,path)?pages[path]:pages.landing)()}
 function update(){
 let m=document.querySelector('main:not([hidden])'),name=({desk:'lab',catalog:'challenges',analysis:'results',gen:'generate'})[m.id]||m.id||'dashboard'
 let url='#/'+name
 if(location.hash!==url){try{history.pushState(null,'',url)}catch{location.hash=url}}
 }
 lab();route();update()
 let observer=new MutationObserver(update)
 document.querySelectorAll('main').forEach(m=>observer.observe(m,{attributes:true,attributeFilter:['hidden']}))
 window.onpopstate=route
}
