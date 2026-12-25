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
 if(pre)$('gmsg').textContent='Use the separate input below for your prediction.'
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
 if(run.receipt){
  try{await api('reveal',{id:run.receipt})}
  catch{$('reference').querySelector('p').textContent='Session expired. Run the case again.';return}
 }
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
 const descriptions=[]
 for(let side of openDiff?[0,1]:[0]){
 let panel=$(side?'reference':'candidate'),d=side?showing.ref:showing.bug,k=Math.min(cursor,d.frames.length-1),f=d.frames[k],base=Math.max(0,Math.min(f.line-2,d.lines.length-5))
 panel.innerHTML='<div class="row"><b>'+(side?'Corrected':'Challenge')+' code</b><small>'+(cursor>k?'Finished':'Step '+(k+1))+'</small></div><pre></pre><div class="chips"></div><p></p>'
 d.lines.slice(base,base+5).forEach((line,j)=>{let e=document.createElement('code');e.textContent=String(base+j+1).padStart(2,'0')+'  '+line;e.classList.toggle('now',base+j===f.line);panel.querySelector('pre').append(e)})
 panel.querySelector('p').textContent=f.msg
 descriptions.push((side?'Corrected':'Challenge')+' line '+(f.line+1)+'. '+f.msg)
 for(let [key,v] of Object.entries({...f.v,...(k===d.frames.length-1?{return:d.value}:{})})){let e=document.createElement('span');e.textContent=key+' = '+v;panel.querySelector('.chips').append(e)}
 }
 $('unified').setAttribute('aria-valuetext','Step '+(cursor+1)+' of '+(+$('unified').max+1)+'. '+descriptions.join(' '))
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
let tutorEpoch=0,tutorBusy=false
const suggestionCache=new Map()
let suggestionVersion=0
function clearSuggestions(){
 suggestionVersion++
 $('suggestions').replaceChildren()
 $('suggest').disabled=false
}
async function suggestQuestions(){
 if(!provider||!latest?.receipt||$('report').hidden||tutorBusy)return
 stop()
 clearSuggestions()
 const version=suggestionVersion,step=pos+1,language=$('answerLanguage').value
 const key=step+'-'+language,box=$('suggestions')
 $('suggest').disabled=true
 box.textContent='Reading step '+step+'…'
 try{
  let questions=suggestionCache.get(key)
  if(!questions){
   const response=await fetch('/api/suggestions',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:latest.receipt,step,language})})
   if(!response.ok)throw Error(response.status===429?'Please wait a minute before retrying.':'')
   questions=(await response.json()).questions
  }
  if(version!==suggestionVersion||step!==pos+1)return
  suggestionCache.set(key,questions)
  box.replaceChildren()
  for(const question of questions){
   const button=document.createElement('button')
   button.type='button'
   button.textContent=question
   button.onclick=()=>{
    $('question').value=question
    clearSuggestions()
    $('question').focus()
   }
   box.append(button)
  }
 }catch(error){
  if(version===suggestionVersion)box.textContent='Suggestions unavailable. You can still type a question. '+(error.message.startsWith('Please wait')?error.message:'')
 }finally{if(version===suggestionVersion)$('suggest').disabled=false}
}
function resetTutor(){
 suggestionCache.clear()
 clearSuggestions()
 $('askStep').hidden=true
 tutorEpoch++;tutorBusy=false
 $('conversation').replaceChildren()
 $('question').value=$('tutorStatus').textContent=''
}
function refreshTutor(){
 const saved=provider&&latest?.receipt&&!$('report').hidden
 $('askStep').hidden=!saved
 $('suggest').hidden=!saved||tutorBusy
 $('question').disabled=$('sendQuestion').disabled=tutorBusy||!saved
 $('tutorContext').textContent=!connected?'Open the local server to ask Gargi.':!provider?'AI replies are offline. You can still enter a test.':!saved?'Run a test first. Gargi will use the saved result.':
 'Step '+(pos+1)+' / '+tasks[task]+' / Expected '+latest.want+' / Returned '+latest.got
}
function gargiMode(ask){
 cancelMedia()
 $('tutorForm').hidden=!ask
 $('caseEntry').hidden=ask
 $('askTab').setAttribute('aria-pressed',ask)
 $('caseTab').setAttribute('aria-pressed',!ask)
 refreshTutor()
}
function appendTurn(label,text,replyId){
 const row=document.createElement('div'),name=document.createElement('strong'),message=document.createElement('p')
 name.textContent=label;message.textContent=text
 row.append(name,message)
 if(replyId){
  const listen=document.createElement('button')
  listen.type='button';listen.textContent='Listen'
  listen.onclick=()=>speakReply(replyId)
  row.append(listen)
 }
 $('conversation').append(row)
 $('conversation').scrollTop=$('conversation').scrollHeight
}
async function askGargi(event){
 event.preventDefault()
 const question=$('question').value.trim(),run=latest,epoch=tutorEpoch
 if(!question||tutorBusy||!run?.receipt||$('report').hidden||!provider)return
 stop();cancelMedia()
 const step=pos+1
 clearSuggestions()
 tutorBusy=true;refreshTutor()
 $('tutorStatus').textContent='Checking step '+step+'…'
 try{
  const response=await fetch('/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({id:run.receipt,question,step,language:$('answerLanguage').value})})
  if(epoch!==tutorEpoch)return
  if(!response.ok)throw Error(response.status===429?'Please wait a minute before asking again.':response.status===404?'Run the test again to refresh this session.':'Gargi could not answer. Your test result is unchanged.')
  const data=await response.json()
  if(epoch!==tutorEpoch)return
  learning(task).help=true
  appendTurn('You',question)
  appendTurn('Gargi',data.answer,data.replyId)
  $('question').value=''
  $('tutorStatus').textContent=data.locked?'Solution locked. You can ask about this run.':''
 }catch(err){if(epoch===tutorEpoch)$('tutorStatus').textContent=err.message}
 finally{if(epoch===tutorEpoch){tutorBusy=false;refreshTutor()}}
}
function setupGargi(){
 $('tutorForm').onsubmit=askGargi
 const panel=$('gargiPanel')
 $('suggest').onclick=suggestQuestions
 $('askStep').onclick=()=>{
  stop()
  if(!panel.matches(':popover-open'))panel.showPopover()
  else gargiMode(true)
  suggestQuestions()
 }
 $('answerLanguage').onchange=()=>{
  const active=$('suggestions').hasChildNodes()
  clearSuggestions()
  if(active)suggestQuestions()
 }
 panel.addEventListener('toggle',event=>{
  if(event.newState!=='open'||panel.contains(document.activeElement))return
  const field=$('tutorForm').hidden?$('said'):$('question')
  if(!field.disabled)field.focus({preventScroll:true})
  else panel.querySelector('button').focus({preventScroll:true})
 })
 panel.addEventListener('beforetoggle',event=>{
  if(event.newState==='closed'){clearSuggestions();cancelMedia();return}
  stop()
  gargiMode(Boolean(provider&&latest?.receipt&&!$('report').hidden))
  $('said').placeholder=$('goal').disabled?'Example: minus four, minus two':'2, 5, 5, 8 target 5'
  $('gargiStatus').textContent=provider?'Say “comma” between numbers. Check the array before using it.':'Voice is offline. Type your test case above.'
  $('talk').disabled=$('locale').disabled=!provider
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
let mediaEpoch=0,busyMic=false
function cancelMedia(){
 mediaEpoch++
 recording?.()
 playing?.pause()
 $('wave').classList.remove('pulse')
}
document.getElementById('locale').addEventListener('change',cancelMedia)
let connected=false,provider=false,playing,recording
async function api(path,body,type='application/json'){
 const r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':type},body:type==='application/json'?JSON.stringify(body):body})
 if(!r.ok)throw Error('Service unavailable. Type your input or try again.')
 return r.json()
}
async function voice(topic=false){
 let msg=$(topic?'genError':'gargiStatus'),button=$(topic?'topicMic':'micText'),original=topic?'🎙 Speak topic':'Speak'
 if(recording){recording();return}
 if(busyMic)return
 if(!provider||!navigator.mediaDevices||!window.MediaRecorder){msg.textContent='Voice is unavailable. Type your input instead.';return}
 if(!confirm('Send up to 10 seconds of microphone audio to Sarvam for transcription?'))return
 busyMic=true;const epoch=mediaEpoch
 let stream,timeout,session=task,round=second
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:true})
 if(epoch!==mediaEpoch)return
 let m=new MediaRecorder(stream),parts=[]
 m.ondataavailable=e=>parts.push(e.data)
 let done=new Promise((ok,bad)=>{m.onstop=ok;m.onerror=bad})
 recording=()=>{if(m.state==='recording')m.stop()};timeout=setTimeout(recording,10000)
 m.start();button.textContent='Stop';$('wave').classList.add('pulse');msg.textContent='Listening…';await done
 stream.getTracks().forEach(t=>t.stop());recording=null;if(epoch!==mediaEpoch)return;button.textContent='…';msg.textContent='Transcribing…'
 let r=await api('speech?lang='+$('locale').value,new Blob(parts),m.mimeType)
 if(epoch!==mediaEpoch)return
 if(topic?!$('gen').hidden:!$('desk').hidden&&session===task&&round===second){
 msg.textContent=''
 if(topic){$('custom').value=r.transcript;topicChanged()}else{$('said').value=r.transcript;previewGargi();msg.textContent='Check each number. If digits merged, say “comma” between them or edit the text.'}
 }
 }catch(e){if(epoch===mediaEpoch)msg.textContent='Could not transcribe. Check microphone access or type instead.'}
 finally{busyMic=false;clearTimeout(timeout);stream?.getTracks().forEach(t=>t.stop());recording=null;button.textContent=original;$('wave').classList.remove('pulse')}
}
async function speakReply(replyId){
 if(!provider){$('gargiStatus').textContent='Audio is offline. You can read the feedback above.';return}
 try{
 playing?.pause()
 const epoch=++mediaEpoch
 const r=await api('replay',{replyId})
 if(epoch!==mediaEpoch)return
 playing=new Audio('data:audio/wav;base64,'+r.audio)
 playing.onended=playing.onpause=()=>$('wave').classList.remove('pulse')
 await playing.play();$('wave').classList.add('pulse')
 }catch{$('tutorStatus').textContent='Audio unavailable. Try asking again.'}
}
function boot(){
 setupGargi()
 ready=true
 if(location.protocol.startsWith('http'))fetch('/api/health').then(r=>r.json()).then(r=>{connected=r.version===2;provider=connected&&!!r.voice;refreshTutor()}).catch(()=>{})
 let pages={landing:()=>openExtra('landing'),dashboard:home,lab:()=>lab(0),challenges:library,generate:generator,guides:guide,results:()=>latest?results():lab()}
 let restoring=false
 async function route(){let path=location.hash.slice(2)||location.pathname.slice(1)
 if(/^results\/[a-f0-9-]{36}$/.test(path)){
  restoring=true
  const hash=location.hash,id=path.slice(8)
  try{
   const res=await fetch('/api/history/'+id)
   if(!res.ok)throw Error()
   const data=await res.json()
   if(location.hash!==hash)return
   lab(data.task,data.round===2,data.array,data.target);latest.receipt=id;results()
  }catch{if(location.hash===hash){lab();$('notice').textContent='Saved run unavailable. Try a new case.'}}
  finally{restoring=false}
  return
 }
 ;(Object.hasOwn(pages,path)?pages[path]:pages.landing)()}
 let previousScreen
 function update(){
 let m=document.querySelector('main:not([hidden])'),name=({desk:'lab',catalog:'challenges',analysis:'results',gen:'generate'})[m.id]||m.id||'dashboard'
 for(const button of document.querySelectorAll('header nav button')){
  if(button.classList.contains('active'))button.setAttribute('aria-current','page')
  else button.removeAttribute('aria-current')
 }
 if(previousScreen&&previousScreen!==m&&(previousScreen.contains(document.activeElement)||document.activeElement===document.body)){
  const title=m.querySelector('h1')
  if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
 }
 previousScreen=m
 if(restoring)return
 let url='#/'+name+(name==='results'&&showing?.receipt?'/'+showing.receipt:'')
 if(location.hash!==url){try{history.pushState(null,'',url)}catch{location.hash=url}}
 if(name!=='lab')playing?.pause()
 if(!['lab','generate'].includes(name))recording?.()
 }
 lab();route();update()
 let observer=new MutationObserver(update)
 document.querySelectorAll('main').forEach(m=>observer.observe(m,{attributes:true,attributeFilter:['hidden']}))
 window.onpopstate=route
}
