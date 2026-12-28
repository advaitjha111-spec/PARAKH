function hasRetryAdvice(response){
 return response.status===429||response.status===503&&response.headers.has('Retry-After')
}
function limitMessage(response,data){
 const seconds=Number(response.headers.get('Retry-After'))
 if(response.status===503&&seconds>0)return 'Gargi is temporarily unavailable. Try again in '+seconds+' seconds. You can still run tests.'
 if(data?.scope==='daily')return 'Daily AI allowance used. It resets at 00:00 UTC. You can still run tests.'
 if(seconds>0)return 'Please try again in '+seconds+(seconds===1?' second.':' seconds.')
 return 'Gargi is busy. Try again shortly.'
}
let ratings=[]
let paused=null,cursor=0,splitAt=-1,openDiff=false,logbook=[],unlockedRepairs=new Set(),solved=new Set(),ready=false
try{
 const data=JSON.parse(localStorage.getItem('parakh.v2'))
 if(data){ratings=Array.isArray(data.ratings)?data.ratings.filter(v=>v&&Number.isInteger(v.task)&&tasks[v.task]&&Number.isInteger(v.step)):[];logbook=data.runs.filter(r=>Number.isInteger(r.i)&&tasks[r.i]&&Number.isFinite(r.at));solved=new Set(data.done)
 unlockedRepairs=new Set(data.unlockedRepairs||[])
 if(data.negativeRound)unlockedRepairs.add(12)
 if(data.roundTwo)unlockedRepairs.add(0)
 if(!data.unlockedRepairs)for(const i of solved)if(hasRepair(i)&&!unlockedRepairs.has(i)){solved.delete(i);unlockedRepairs.add(i)}}
}catch{}
let student=null,googleEnabled=false,accountLoading=location.protocol.startsWith('http')
let accountUnavailable=false
async function labRequest(path,opts={}){
 const headers=new Headers(opts.headers)
 if(student)headers.set('X-Parakh-Session',student.session)
 let response=await fetch(path,{...opts,headers})
 if(opts.method==='POST'&&path==='/api/runs'&&response.status===401&&!student){
  const health=await fetch('/api/health')
  if(health.ok&&!(await health.json()).student)response=await fetch(path,{...opts,headers})
 }
 // An expired guest cookie can lose its server-side unlock. Resubmit the
 // original counterexample once so the server checks it under the new cookie.
 if(!student&&path==='/api/runs'&&response.status===409&&
    (await response.clone().json().catch(()=>({}))).error==='complete round one'){
  const body=JSON.parse(opts.body)
  const proof=logbook.find(r=>r.i===body.task&&!r.second&&r.fail&&Array.isArray(r.a))
  if(proof&&body.round===2){
   const first={task:body.task,array:proof.a,round:1,revision:REVISION,requestId:'recover-'+body.requestId}
   if(usesTarget.includes(body.task))first.target=proof.t
   const restored=await fetch(path,{...opts,headers,body:JSON.stringify(first)})
   if(restored.ok&&(await restored.json()).credited)response=await fetch(path,{...opts,headers})
  }
 }
 if(student&&opts.method==='POST'&&(response.status===401||response.status===409)){
  const problem=await response.clone().json().catch(()=>({}))
  if(response.status===401||problem.error==='Account changed. Reload the page.'){
   $('landingAccount').textContent='Reconnect'
   accountUnavailable=true
  }
 }
 return response
}
// Keep each unsent test under its own account-scoped key so tabs cannot overwrite each other.
function pendingPrefix(){return 'parakh.pending.'+student.storageKey+'.'}
function unsentRuns(){
 if(!student?.storageKey)return []
 try{return Object.keys(localStorage).filter(k=>k.startsWith(pendingPrefix()))
  .map(k=>JSON.parse(localStorage.getItem(k))).filter(Boolean).sort((a,b)=>a.at-b.at)}
 catch{return []}
}
function queueTest(data){
 if(!student?.storageKey)return
 try{localStorage.setItem(pendingPrefix()+data.requestId,JSON.stringify({at:Date.now(),data}));return true}
 catch{return false}
}
function clearTest(data){
 if(student?.storageKey)try{localStorage.removeItem(pendingPrefix()+data.requestId)}catch{}
}
async function saveTest(data){
 const queued=queueTest(data)
 try{
  const result=await api('runs',data)
  clearTest(data)
  return result
 }catch(error){
  if(error.permanent)clearTest(data)
  error.queued=queued&&!error.permanent
  throw error
 }
}
function guestTests(){
 try{
  const runs=JSON.parse(localStorage.getItem('parakh.v2'))?.runs||[]
  return runs.filter(r=>Array.isArray(r.a)&&Number.isInteger(r.i)&&tasks[r.i]).reverse()
 }catch{return []}
}
async function importGuest(){
 const guest=guestTests()
 for(const r of guest){
  const bytes=new TextEncoder().encode(JSON.stringify([r.at,r.i,r.a,r.t,r.second]))
  const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
  await api('runs',{requestId:'guest-'+key,revision:REVISION,task:r.i,array:r.a,
   ...(usesTarget.includes(r.i)?{target:r.t}:{}),round:r.second?2:1})
 }
}
function loadStudent(s){
 if(!student||student.storageKey!==s.storageKey){
  weeklyPlan=[]
  $('weekDays').replaceChildren()
  for(const key of ['weekBrief','weekReply'])$(key).value=''
  $('weekMessage').textContent=''
 }
 student=s
 logbook=s.runs
 ratings=s.vivas.slice()
 solved=new Set()
 unlockedRepairs.clear()
 for(const {task:i,highest} of s.progress){
  if(hasRepair(i))unlockedRepairs.add(i)
  if(highest===2||!hasRepair(i))solved.add(i)
 }
 $('avatar').textContent=Array.from(s.name)[0].toUpperCase()
 $('avatar').setAttribute('aria-label','Profile · '+s.name)
 activity()
}
let resumeFeature=null,guestChosen=false
try{guestChosen=sessionStorage.getItem('parakh.guest')==='1'}catch{}
function chooseGuest(){
 guestChosen=true
 try{sessionStorage.setItem('parakh.guest','1')}catch{}
 modal.close()
 const resume=resumeFeature
 resumeFeature=null
 resume?.()
}
function accountChange(){
 try{localStorage.setItem('parakh.sessionChanged',crypto.randomUUID())}catch{}
 try{sessionStorage.removeItem('parakh.guest')}catch{}
 if(!student&&resumeFeature&&!resumeFeature.destination&&!location.hash.includes('landing'))location.reload()
 else location.replace(student?'/':resumeFeature?.destination||'/dashboard')
}
window.addEventListener('storage',e=>{if(e.key==='parakh.sessionChanged')location.reload()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
async function profile(before=false){
 const auth=student
 show(before?'Welcome to PARAKH':'Profile','<section id="studentCard"><div class="identity"><h2 id="profileName"></h2></div><p id="accountMessage" role="status"></p><div id="accountActions"></div><div id="cloudHistory"></div><div id="accountSettings"></div></section>')
 const card=$('studentCard'),name=$('profileName'),settings=$('accountSettings')
 const message=$('accountMessage'),actions=$('accountActions'),list=$('cloudHistory')
 card.className=auth?'memberCard':'signInCard'
 modal.setAttribute('aria-labelledby','profileName')
 modal.addEventListener('close',()=>modal.removeAttribute('aria-labelledby'),{once:true})
 name.textContent=auth?auth.name:before||googleEnabled?'Welcome to PARAKH':'Guest profile'
 name.tabIndex=-1
 name.focus({preventScroll:true})
 const icon=path=>'<svg aria-hidden="true" width="19" height="19" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
 const button=(label,fn,parent=actions)=>{
  const b=document.createElement('button')
  b.className='pill outline';b.textContent=label;b.onclick=fn;parent.append(b)
  return b
 }
 if(auth||(!before&&$('landing').hidden)){
  const contrast=button('High contrast',()=>{
   contrast.setAttribute('aria-pressed',String(document.body.classList.toggle('lite')))
  },settings)
  contrast.setAttribute('aria-pressed',String(document.body.classList.contains('lite')))
  contrast.insertAdjacentHTML('afterbegin',icon('M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 3v18M15 6v12M18 8v8'))
 }
 if(auth){
  const initials=document.createElement('span')
  initials.className='profileInitials'
  initials.setAttribute('aria-hidden','true')
  initials.textContent=auth.name.trim().split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]).join('').toUpperCase()
  name.before(initials)
  name.insertAdjacentHTML('afterend','<span class="sessionLabel">Signed in with Google</span>')
  const out=button('Sign out',async()=>{
   out.disabled=true
   try{await api('auth/logout',{});accountChange()}
   catch{message.textContent='Could not sign out. Try again.';out.disabled=false}
  },settings)
  out.insertAdjacentHTML('afterbegin',icon('M10 4H4v16h6M9 12h12m-4-4 4 4-4 4'))
  const pending=unsentRuns()
  const retry=async(fn,b)=>{
   b.disabled=true
   try{await fn();location.reload()}
   catch{b.disabled=false;message.textContent='Progress could not finish syncing. Check your connection and retry.'}
  }
  if(pending.length){
   message.textContent='Some tests are only saved on this device.'
   const sync=button('Retry saving '+pending.length+' tests',()=>retry(async()=>{
    for(const item of pending){
     const result=await api('runs',item.data)
     if(result.id)clearTest(item.data)
    }
   },sync))
  }
  const count=guestTests().length
  if(count){
   const copy=button('Import guest tests ('+count+')',async()=>{
    if(await decide('Copy guest tests?', 'Only import your own work from this browser. Viva grades stay separate.', 'Import tests'))retry(importGuest,copy)
   })
  }
  if(accountUnavailable)button('Reconnect account',()=>location.reload())
  try{
   const res=await labRequest('/api/health?view=profile')
   if(!res.ok){
    if(res.status===503&&!accountUnavailable)button('Reconnect account',()=>location.reload())
    throw Error()
   }
   const s=(await res.json()).student
   if(!s||s.session!==auth.session){location.reload();return}
   if(!list.isConnected)return
   list.replaceChildren()
   const heading=text=>{const h=document.createElement('h3');h.textContent=text;list.append(h)}
   const row=(label,value,open)=>{
    const el=open?button('',open,list):document.createElement('p')
    el.className='activityRow'
    el.textContent=label
    const result=document.createElement('span')
    result.textContent=value
    el.append(result)
    if(open)el.insertAdjacentHTML('beforeend',icon('M9 6l6 6-6 6'))
    else list.append(el)
   }
   heading('Recent tests')
   if(!s.runs.length)list.append('Run your first test to see it here.')
   for(const r of s.runs.slice(0,5))row(tasks[r.i],r.fail?'Bug found':'Passed',()=>location.assign('/lab#/results/'+r.id))
   heading('Viva feedback')
   if(!s.vivas.length)list.append('Find a counterexample to unlock Viva.')
   for(const v of s.vivas)row(tasks[v.task]+', step '+v.step,({supported:'Well explained',partial:'Partly explained',retry:'Revisit',unconfirmed:'Unverified'})[v.level])
  }catch{list.textContent='Could not refresh saved activity. Reopen your profile to retry.'}
  return
 }
 const artwork=document.createElement('div')
 artwork.className='accountArt'
 artwork.setAttribute('aria-hidden','true')
 for(const key of document.querySelectorAll('.feature .keys img'))artwork.append(key.cloneNode())
 card.prepend(artwork)
 name.insertAdjacentHTML('beforeend','<span>.</span>')
 actions.after(message)
 const guest=button('Continue as guest',chooseGuest)
 guest.id='continueGuest'
 guest.insertAdjacentHTML('beforeend',icon('M5 12h14m-6-6 6 6-6 6'))
 guest.insertAdjacentHTML('afterend','<p class="guestNote">Guest progress stays in this browser.</p>')
 if(accountUnavailable){
  message.textContent='Account storage is temporarily unavailable. You can practise locally or retry.'
  button('Retry connection',()=>location.reload())
  return
 }
 if(!googleEnabled){if(accountLoading)message.textContent='Checking sign-in availability.';return}
 name.insertAdjacentHTML('afterend','<p class="syncNote">Save your tests and Viva feedback. Pick up where you left off on any device.</p>')
 const divider=document.createElement('span')
 divider.className='accountDivider'
 divider.textContent='or'
 guest.before(divider)
 const launch=button('Sign in with Google',async()=>{
  launch.disabled=true
  message.textContent='Connecting to Google…'
  const slot=document.createElement('div')
  slot.className='googleSlot'
  const retry=()=>{
   slot.remove();launch.hidden=launch.disabled=false
   message.textContent='Sign-in did not finish. Try again or continue as a guest.'
  }
  try{
   const challenge=await (await labRequest('/api/auth/challenge')).json()
   if(!challenge?.nonce)throw Error()
   if(!window.google?.accounts?.id)await new Promise((resolve,reject)=>{
    const tag=document.createElement('script')
    tag.src='https://accounts.google.com/gsi/client'
    tag.onload=resolve;tag.onerror=reject;document.head.append(tag)
    setTimeout(reject,12000)
   })
   if(!actions.isConnected||!modal.open)return
   actions.prepend(slot)
   google.accounts.id.initialize({client_id:challenge.clientId,nonce:challenge.nonce,auto_select:false,callback:async({credential})=>{
    if(!actions.isConnected||!modal.open)return
    message.textContent='Verifying your Google account…'
    try{await api('auth/google',{credential,nonce:challenge.nonce});accountChange()}
    catch{retry()}
   }})
   google.accounts.id.renderButton(slot,{theme:'outline',size:'large',shape:'pill',text:'continue_with',width:Math.min(400,Math.floor(actions.clientWidth))})
   launch.hidden=true
   message.textContent=''
  }catch{retry()}
 })
 launch.classList.add('googleLaunch')
 launch.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path fill="var(--g-blue)" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.74 3.27-8.09Z"/><path fill="var(--g-green)" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.05-3.71 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"/><path fill="var(--g-gold)" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88Z"/><path fill="var(--g-red)" d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z"/></svg>')
 actions.prepend(launch)
 // Load Google Identity Services only after the student chooses Google.
}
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
 const ok=normalizeDigits($('prediction').value).trim().toLowerCase()===String(expected)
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
function statusOf(i){return solved.has(i)?'Solved':unlockedRepairs.has(i)?'Round 2':'Round 1'}
function remember(run,fail,a,t){

 if(!ready)return
 if(run&&fail&&!second&&hasRepair(task))unlockedRepairs.add(task)
 let entry
 if(run){const state=learning(task);if(!state.found){state.runs=(state.runs||0)+1;state.found=fail}entry={at:Date.now(),i:task,fail,a,t,second};logbook.unshift(entry);logbook.length=Math.min(5000,logbook.length)}
 if(run)storeGuest()
 return entry
}
function storeGuest(){
 if(!student&&!accountLoading)try{localStorage.setItem('parakh.v2',JSON.stringify({runs:logbook,ratings,unlockedRepairs:[...unlockedRepairs],done:[...solved]}))}catch{}
}
function activity(){
 let start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-(start.getDay()+6)%7-7*$('week').selectedIndex)
 let days='Mon Tue Wed Thu Fri Sat Sun'.split(' '),runs=days.map(()=>{let t=+start;start.setDate(start.getDate()+1);return logbook.filter(r=>r.at>=t&&r.at<+start)})
 document.querySelector('.stats').innerHTML=[['Test runs',runs.flat().length],['Failing tests',runs.flat().filter(r=>r.fail).length],['Active days',runs.filter(r=>r.length).length]].map(([k,v])=>'<div><strong>'+v+'</strong><span>'+k+'</span></div>').join('')
 document.querySelector('.bars').innerHTML=runs.map((v,i)=>'<div tabindex="0" class="bar" data-v="'+v.length+' runs"><i><u style="height:'+Math.min(90,v.length*18)+'px"></u></i>'+days[i]+'</div>').join('')
 let ids=[...new Set(logbook.map(r=>r.i))].slice(0,3)
 $('historyList').innerHTML=ids.map(i=>'<button class="line" onclick="pick('+i+')"><i>'+String(i+1).padStart(2,'0')+'</i><strong>'+tasks[i]+'</strong><span>'+specs[i][2]+'</span><b>'+statusOf(i)+'</b>↗</button>').join('')||'<p>Run your first test to see your activity here.</p>'
 dashboard()
}

function streakCount(runs,now=new Date()){
 // Map local dates to calendar days so 23- and 25-hour days count once.
 const day=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000
 const dates=new Set(runs.map(r=>day(new Date(r.at))))
 let end=day(now),count=0
 if(!dates.has(end))end--
 while(dates.has(end-count))count++
 return count
}
// Keep the imported plan in this tab only. Clear it on identity changes.
let weeklyPlan=[]
function prepareWeek(stats,resume){
 const brief=$('weekBrief'),reply=$('weekReply'),message=$('weekMessage'),days=$('weekDays')
 const summary=stats.map(x=>{
  const rating=['retry','partial','supported'].includes(x.viva?.level)?x.viva.level:'unrated'
  return (x.i+1)+' '+x.name+', '+x.label+', '+x.runs.length+(x.runs.length===1?' attempt':' attempts')+', Viva '+rating+' — '+challengeBrief(x.i)
 })
 brief.value=['Make a seven-day PARAKH debugging plan. Output exactly seven plain lines, one per day in order. Each line must be the supplied numeric topic ID, a pipe |, then a short task with one question and a completion check. No heading, markdown, answers or code. Prioritize weak Viva explanations and unfinished repairs. Space out reviews. Use only these task descriptions. Ask for predictions and checks in the trace. Do not assume an implementation, invent constraints or assert that a technique is impossible.',...summary].join('\n')
 const setup=$('weekSetup'),edit=$('weekEdit'),cancel=$('weekCancel')
 const viewPlan=show=>{
  setup.hidden=show
  edit.hidden=!show
  cancel.hidden=!weeklyPlan.length
  days.hidden=!show
  $('weekCopyStatus').textContent=''
  message.textContent=show?'Choose a day to open its challenge. Check suggestions against the trace. Reloading clears the plan.':''
 }
 edit.onclick=()=>{viewPlan(false);brief.focus()}
 cancel.onclick=()=>{viewPlan(true);edit.focus()}
 $('weekCopy').onclick=async()=>{
  try{
   await navigator.clipboard.writeText(brief.value)
   $('weekCopyStatus').textContent='Copied. Paste the summary into a new Cowork chat and send it.'
  }catch{
   brief.focus()
   brief.select()
   $('weekCopyStatus').textContent='Copy the selected summary manually.'
  }
 }
 const render=()=>{
  days.replaceChildren()
  weeklyPlan.forEach(({topic,text},i)=>{
   const b=document.createElement('button'),title=document.createElement('strong'),task=document.createElement('span')
   b.type='button'
   b.className='studyRow'
   title.textContent='Day '+(i+1)+' · '+stats[topic].name+' ↗'
   task.textContent=text
   b.append(title,task)
   b.onclick=()=>resume(stats[topic])
   days.append(b)
  })
 }
 $('weekImport').onclick=()=>{
  // Cowork may collapse line breaks when copying a formatted response.
  const parts=reply.value.trim().split(/(?:^|\s+)(\d+)\s*\|\s*/)
  const next=[]
  if(parts.length===15&&!parts[0]){
   for(let j=1;j<parts.length;j+=2){
    const topic=Number(parts[j])-1,text=parts[j+1].trim()
    if(!stats[topic]||!text||text.length>900||text.includes('|'))break
    next.push({topic,text})
   }
  }
  if(next.length!==7){
   message.textContent='Ask Cowork for seven lines, each starting with a topic number from your summary followed by | and a task.'
   return
  }
  weeklyPlan=next
  render()
  viewPlan(true)
  days.firstElementChild.focus()
 }
 render()
 viewPlan(weeklyPlan.length>0)
}

function dashboard(){
 const current=logbook[0],last=current?.i??0
 const stats=tasks.map((name,i)=>{
  const runs=logbook.filter(r=>r.i===i),viva=ratings.find(v=>v.task===i)
  const done=solved.has(i),next=statusOf(i)==='Round 2'
  const label=done?'Solved':next?'Round 2':runs.length?'Practising':'New'
  return {i,name,runs,viva,done,next,label}
 })
 const firstName=student?.name.trim().split(/\s+/)[0]
 $('practiceTitle').textContent=firstName?firstName+'’s practice':'Your practice'
 const streak=streakCount(logbook)
 const complete=stats.filter(x=>x.done).length
 $('practiceTotals').textContent=streak+' day'+(streak===1?'':'s')+' in a row    /    '+complete+' of '+tasks.length+' solved'
 const focus=stats[last],hero=document.querySelector('.feature')
 const resume=x=>{
  const r=x.runs[0]
  if(r?.a&&(x.done||Boolean(r.second)===x.next))lab(x.i,!!r.second,r.a,r.t)
  else pick(x.i)
 }
 hero.querySelector('.mono').textContent=(current?'Last practised':'Start here')+' / '+focus.label
 hero.querySelector('h2').textContent=focus.name
 hero.querySelector('p').textContent=focus.done?'Review the trace or test another input.':focus.next?'You found the first bug. Can you break the fix?':challengeBrief(last)
 const action=hero.querySelector('button')
 action.textContent=(focus.done?'Replay':current?'Continue':'Start')+' challenge ↗'
 prepareWeek(stats,resume)
 action.onclick=()=>resume(focus)
 const choices=stats.filter(x=>x.i!==last)
 const weak=choices.find(x=>['retry','partial'].includes(x.viva?.level))
 const unfinished=choices.filter(x=>!x.done&&x.runs.length).sort((a,b)=>b.runs.length-a.runs.length)
 const fresh=choices.filter(x=>!x.done&&!x.runs.length)
 const suggested=weak||unfinished[0]||fresh.find(x=>specs[x.i][2]===specs[last][2]&&current)||fresh.find(x=>specs[x.i][1]==='Easy')||fresh[0]||choices.sort((a,b)=>(a.runs[0]?.at||0)-(b.runs[0]?.at||0))[0]
 const panel=document.querySelector('.grid .focus')
 panel.querySelector('h3').textContent=suggested.name
 panel.querySelector('p').textContent=weak?'Revisit step '+weak.viva.step+' from your Viva and explain what changed.':
   unfinished.length?'You started this challenge. '+(suggested.next?'Test the revised code.':'Try another input to expose the bug.'):
   fresh.length?(current&&specs[suggested.i][2]===specs[last][2]?'Use the same technique in a new challenge.':'Try a new '+specs[suggested.i][2].toLowerCase()+' problem.'):'Review the algorithm you practised least recently.'
 panel.querySelector('button').onclick=()=>weak?reviewViva(weak.viva):resume(suggested)
 const row=(parent,title,detail,fn)=>{
  const b=document.createElement('button'),name=document.createElement('strong'),sub=document.createElement('span')
  b.className='studyRow';name.textContent=title;sub.textContent=detail
  b.append(name,sub);b.onclick=fn;parent.append(b)
 }
 const mastery=$('mastery'),saved=$('savedCases'),feedback=$('ratingList')
 for(const el of [mastery,saved,feedback])el.replaceChildren()
 for(const x of stats){
  const count=x.runs.length
  row(mastery,x.name,(count?count+' test'+(count===1?'':'s')+' · ':'')+x.label,()=>resume(x))
  if(x.done)mastery.lastChild.classList.add('completed')
  mastery.lastChild.style.setProperty('--rounds',x.done?'100%':x.next?'50%':'0%')
 }
 function replay(r){
  lab(r.i,!!r.second,r.a,r.t)
  if(student)latest.receipt=r.id
  results()
 }
 function reviewViva(v){
  const r=logbook.find(r=>r.id&&r.id===v.runId&&r.a)
  if(!r){if(!Number.isInteger(v.task))return;pick(v.task);$('notice').textContent='This older trace is unavailable. Try the challenge again.';return}
  lab(r.i,!!r.second,r.a,r.t)
  if(student){latest.receipt=r.id;refreshTutor()}
  seek(v.step-1)
 }
 const cases=logbook.filter(r=>r.fail&&r.a).slice(0,5)
 for(const r of cases)row(saved,tasks[r.i],labelCase(r.a,r.i,r.t),()=>replay(r))
 if(!cases.length)saved.textContent='Your next failing input will appear here.'
 for(const v of ratings.slice(0,5)){
  const level={supported:'Well explained',partial:'Partly explained',retry:'Revisit the trace',unconfirmed:'Unverified'}[v.level]
  row(feedback,tasks[v.task],'Step '+v.step+' · '+level,()=>reviewViva(v))
 }
 if(!ratings.length)feedback.textContent='Find a bug and try Gargi Viva to see your ratings.'
 const milestones=[logbook.length&&'First test',logbook.some(r=>r.fail)&&'Bug finder',ratings.some(v=>v.level==='supported')&&'Trace explained',complete===tasks.length&&'All solved'].filter(Boolean)
 $('milestones').textContent=milestones.join('   /   ')||'Run a test to earn your first milestone.'
}

async function revealRun(){
 const run=showing
 if(run.receipt){
  try{await api('reveal',{id:run.receipt})}
  catch{$('reference').querySelector('p').textContent='Could not save this reveal. Check your connection and try again.';return}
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
  const error=labInputError(array.map(String),array,String(t??0))
  if(error)throw Error(error)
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
 $('suggest').textContent='Suggest questions'
 $('suggest').setAttribute('aria-expanded','false')
}
async function suggestQuestions(){
 if(!provider||!latest?.receipt||$('report').hidden||tutorBusy)return
 stop()
 clearSuggestions()
 const version=suggestionVersion,step=pos+1,language=$('answerLanguage').value
 const key=step+'-'+language,box=$('suggestions')
 $('suggest').disabled=true
 $('suggest').setAttribute('aria-expanded','true')
 box.textContent='Reading step '+step+'…'
 try{
  let questions=suggestionCache.get(key)
  if(!questions){
   const response=await labRequest('/api/suggestions',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:latest.receipt,step,language})})
   if(!response.ok)throw Error(hasRetryAdvice(response)?limitMessage(response,await response.json()):'')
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
  if(document.activeElement===document.body)box.querySelector('button')?.focus({preventScroll:true})
 }catch(error){
  if(version===suggestionVersion){$('suggest').textContent='Dismiss';box.textContent='Suggestions unavailable. You can still type a question. '+(error.message.startsWith('Please wait')?error.message:'')}
 }finally{if(version===suggestionVersion)$('suggest').disabled=false}
}
function resetTutor(){
 if($('viva').open)$('viva').close()
 $('openViva').hidden=true
 suggestionCache.clear()
 clearSuggestions()
 $('askStep').hidden=true
 tutorEpoch++;tutorBusy=false
 $('conversation').replaceChildren()
 $('question').value=$('tutorStatus').textContent=''
}
function refreshTutor(){
 const saved=provider&&latest?.receipt&&!$('report').hidden
 $('openViva').hidden=!(saved&&latest.fail)
 $('askStep').hidden=!saved
 $('suggest').hidden=!saved||tutorBusy
 $('questionMic').disabled=$('question').disabled=$('sendQuestion').disabled=tutorBusy||!saved
 $('tutorContext').textContent=!connected?'Open the local server to ask Gargi.':!provider?'AI replies are offline. You can still enter a test.':!saved?'Run a test first. Gargi will use the saved result.':
 'Step '+(pos+1)+' / '+tasks[task]+' / Expected '+latest.want+' / Returned '+latest.got
}
function gargiMode(ask,preserveReading=false){
 if(!preserveReading)cancelMedia()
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
  listen.type='button'
  listen.className='replyAudio'
  listen.innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6M19 5a10 10 0 0 1 0 14"/></svg>'
  mediaButton(listen,'Play reply')
  listen.onclick=()=>speakReply(replyId,listen)
  const translate=document.createElement('button')
  translate.type='button'
  translate.className='translateReply'
  translate.textContent='Translate reply'
  translate.onclick=()=>{
   $('conversation').querySelector('[data-current]')?.removeAttribute('data-current')
   translate.dataset.current='yes'
   openTranslation({replyId},text)
  }
  row.append(listen,translate)
 }
 $('conversation').append(row)
 $('conversation').scrollTop=$('conversation').scrollHeight
 return row
}
async function askGargi(event){
 event.preventDefault()
 const question=$('question').value.trim(),run=latest,epoch=tutorEpoch
 if(!question||tutorBusy||!run?.receipt||$('report').hidden||!provider)return
 stop();cancelMedia()
 const audioTurn=mediaEpoch
 const step=pos+1
 clearSuggestions()
 tutorBusy=true;refreshTutor()
 $('tutorStatus').textContent='Checking step '+step+'…'
 try{
  const response=await labRequest('/api/tutor',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({id:run.receipt,question,step,language:$('answerLanguage').value})})
  if(epoch!==tutorEpoch)return
  if(!response.ok)throw Error(hasRetryAdvice(response)?limitMessage(response,await response.json()):response.status===404?'Run the test again to refresh this session.':'Gargi could not answer. Your test result is unchanged.')
  const data=await response.json()
  if(epoch!==tutorEpoch)return
  learning(task).help=true
  suggestionCache.clear()
  clearSuggestions()
  appendTurn('You',question)
  const reply=appendTurn('Gargi',data.answer,data.replyId)
  if(data.replyId&&$('autoSpeak').checked&&audioTurn===mediaEpoch&&$('gargiPanel').matches(':popover-open')&&!$('tutorForm').hidden)void speakReply(data.replyId,reply.querySelector('.replyAudio'))
  $('question').value=''
  $('tutorStatus').textContent=data.locked?'Solution locked. You can ask about this run.':''
 }catch(err){if(epoch===tutorEpoch)$('tutorStatus').textContent=err.message}
 finally{if(epoch===tutorEpoch){tutorBusy=false;refreshTutor()}}
}
function setupGargi(){
 $('autoSpeak').onchange=()=>{if(!$('autoSpeak').checked&&activeSpeaker?.classList.contains('replyAudio'))cancelMedia()}
 $('tutorForm').onsubmit=askGargi
 const panel=$('gargiPanel')
 $('suggest').onclick=()=>{if($('suggestions').hasChildNodes())clearSuggestions();else suggestQuestions()}
 $('question').addEventListener('input',clearSuggestions)
 $('tutorForm').addEventListener('keydown',event=>{
  if(event.key==='Escape'&&$('suggestions').hasChildNodes()){event.preventDefault();clearSuggestions();$('question').focus()}
 })
 $('askStep').onclick=()=>{
  stop()
  if(!panel.matches(':popover-open'))panel.showPopover()
  else gargiMode(true)
  suggestQuestions()
 }
 $('answerLanguage').onchange=()=>{
  cancelMedia()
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
  if(event.newState==='closed'){clearSuggestions();if(!$('translation').open)cancelMedia();return}
  stop()
  gargiMode(Boolean(provider&&latest?.receipt&&!$('report').hidden),!!reading?.anchor.classList.contains('translateReply'))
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
 }catch(e){$('parsed').textContent='';$('notice').textContent=e.message}
}
let mediaEpoch=0,busyMic=false,activeSpeaker,activeMic
function mediaButton(button,label,active=false){
 button.title=label
 button.setAttribute('aria-label',label)
 button.setAttribute('aria-pressed',String(active))
}
let speechUpload
function cancelMedia(){
 speechUpload?.abort()
 cancelReading()
 mediaEpoch++
 recording?.()
 playing?.pause()
 if(activeSpeaker){
  mediaButton(activeSpeaker,'Play reply')
  activeSpeaker.innerHTML=speakerIcon
  activeSpeaker.parentElement.querySelector('.replyStop')?.remove()
 }
 playing=null
 activeSpeaker=null
 if(activeMic&&activeMic.status.textContent===activeMic.note)activeMic.status.textContent=''
 activeMic=null
 $('wave').classList.remove('pulse')
}
document.getElementById('locale').addEventListener('change',cancelMedia)
let connected=false,provider=false,playing,recording,guideTracks={}
function refreshGuideAudio(){
 const hasDub=!!guideTracks[gi]
 $('translateGuide').hidden=!provider&&!hasDub
 $('translateGuide').title=hasDub?'Listen to the dubbed tutorial':'Listen to the guide'
}
async function api(path,body,type='application/json',signal){
 const r=await labRequest('/api/'+path,{signal,method:'POST',headers:{'Content-Type':type},body:type==='application/json'?JSON.stringify(body):body})
 if(!r.ok){
  const error=Error('Service unavailable. Type your input or try again.')
  error.permanent=[400,404,413,422].includes(r.status)
  throw error
 }
 return r.json()
}
async function voice(field){
 const viva=field==='vivaAnswer',topic=field==='custom',ask=field==='question',input=$(field)
 const msg=$(viva?'vivaStatus':topic?'genError':ask?'tutorStatus':'gargiStatus'),button=$(viva?'vivaMic':topic?'topicMic':ask?'questionMic':'talk')
 const original=button.title
 if(recording){recording();return}
 if(busyMic)return
 if(!provider||!navigator.mediaDevices||!window.MediaRecorder){msg.textContent='Voice is unavailable. Type your input instead.';return}
 if(!await decide('Use your microphone?',ask||viva?'Send up to 10 seconds of audio to Sarvam Dictate? Review the wording before sending.':'Send up to 10 seconds of microphone audio to Sarvam for transcription?', 'Record audio'))return
 cancelMedia()
 if(ask)clearSuggestions()
 const draft=input.value
 const lang=ask||viva?($(viva?'vivaLang':'answerLanguage').value==='English'?'en-IN':'hi-IN'):$('locale').value
 busyMic=true;const epoch=mediaEpoch
 function progress(note){
  activeMic={status:msg,note}
  msg.textContent=note
 }
 progress('Waiting for microphone access...')
 let stream,timeout,session=task,round=second
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:true})
 if(epoch!==mediaEpoch)return
 let m=new MediaRecorder(stream),parts=[]
 m.ondataavailable=e=>parts.push(e.data)
 let done=new Promise((ok,bad)=>{m.onstop=ok;m.onerror=bad})
 recording=()=>{if(m.state==='recording')m.stop()};timeout=setTimeout(recording,10000)
 m.start();mediaButton(button,'Stop recording',true);$('wave').classList.add('pulse');progress('Listening...');await done
 clearTimeout(timeout)
 stream.getTracks().forEach(t=>t.stop());recording=null
 if(epoch!==mediaEpoch)return
 mediaButton(button,'Transcribing')
 progress('Transcribing...')
 speechUpload=new AbortController()
 const r=await api('speech?lang='+lang+(viva?'&purpose=viva':ask?'&purpose=question':''),new Blob(parts),m.mimeType||parts[0]?.type||'audio/webm',speechUpload.signal)
 if(epoch!==mediaEpoch)return
 if(topic?!$('gen').hidden:!$('desk').hidden&&session===task&&round===second){
  if(input.value!==draft){msg.textContent='Your edits were kept. Tap the microphone to try again.';return}
  if(!r.transcript?.trim()||r.transcript.length>input.maxLength){msg.textContent='Try a shorter recording or type directly.';return}
  msg.textContent=''
  input.value=r.transcript
  if(viva){input.focus();msg.textContent='Check the transcript before sending.'}
  else if(topic)topicChanged()
  else if(ask){clearSuggestions();input.focus();msg.textContent='Review your question before sending.'}
  else{previewGargi();msg.textContent='Check each number. Say "comma" between numbers or edit the text.'}
  if(ask||viva){
   if(r.degraded)msg.textContent='Raw transcript only. Review it before sending.'
   else if(r.raw&&r.raw!==r.transcript){
    const restore=document.createElement('button')
    restore.type='button'
    restore.textContent='Use original transcript'
    restore.onclick=()=>{
     if(input.value!==r.transcript)return void(msg.textContent='Your edits were kept.')
     input.value=r.raw
     msg.textContent='Original transcript restored. Review before sending.'
     input.focus()
    }
    if(r.raw.length<=input.maxLength)msg.append(' ',restore)
   }
  }
 }
 }catch(e){if(epoch===mediaEpoch)msg.textContent='Could not transcribe. Check microphone access or type instead.'}
 finally{
  busyMic=false;clearTimeout(timeout);stream?.getTracks().forEach(t=>t.stop());recording=null
  mediaButton(button,original)
  if(epoch===mediaEpoch){activeMic=null;$('wave').classList.remove('pulse')}
 }
}
async function speakReply(replyId,button){
 if(activeSpeaker===button&&playing){
  if(playing.paused){
   const clip=playing
   try{await clip.play()}catch{if(playing===clip)cancelMedia();return}
   if(playing!==clip)return
  }else playing.pause()
  paintReply(button)
  return
 }
 const stop=activeSpeaker===button
 cancelMedia()
 if(stop)return
 if(!provider){$('tutorStatus').textContent='Audio is offline. Read the reply above.';return}
 activeSpeaker=button
 mediaButton(button,'Cancel playback',true)
 const epoch=mediaEpoch
 try{
  const r=await api('replay',{replyId})
  if(epoch!==mediaEpoch)return
  playing=new Audio('data:audio/wav;base64,'+r.audio)
  playing.onended=()=>{if(epoch===mediaEpoch)cancelMedia()}
  await playing.play()
  if(epoch===mediaEpoch){
   const end=document.createElement('button')
   end.type='button';end.className='replyStop';end.innerHTML=stopIcon+'Stop'
   end.onclick=()=>{cancelMedia();button.focus({preventScroll:true})}
   button.parentElement.append(end)
   paintReply(button)
  }
 }catch(error){
  if(epoch===mediaEpoch){cancelMedia();$('tutorStatus').textContent=error.name==='NotAllowedError'?'Tap the speaker to play this reply.':'Audio unavailable. Try again.'}
 }
}
const stopIcon='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="2" y="2" width="12" height="12" rx="2"/></svg>'
const speakerIcon='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6M19 5a10 10 0 0 1 0 14"/></svg>'
const transportIcon=paused=>'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="'+(paused?'M6 3L21 12L6 21Z':'M5 4h5v16H5zM14 4h5v16h-5z')+'"/></svg>'
function paintReply(button){
 mediaButton(button,playing.paused?'Resume reply':'Pause reply')
 button.innerHTML=transportIcon(playing.paused)
 $('wave').classList.toggle('pulse',!playing.paused)
}
let reading=null
function cancelReading(){
 reading?.dispose()
 reading=null
}
function attachReader(button){
 const group=document.createElement('span')
 group.className='readingTools'
 const translate=document.createElement('button')
 translate.type='button';translate.className='textReader'
 translate.title='Translate text';translate.setAttribute('aria-label',translate.title)
 translate.innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"><path d="M2 5h12M8 2v3M5 8c1 4 4 6 7 7M12 5c-1 6-5 10-10 12M12 21l5-13 5 13M14 17h6"/></svg>'
 const end=document.createElement('button')
 end.type='button';end.className='endReader';end.hidden=true
 end.title='Stop audio';end.setAttribute('aria-label',end.title)
 end.innerHTML=stopIcon
 button.before(group)
 group.append(translate,button,end)
 const open=button.onclick
 button.onclick=()=>reading?.anchor===button&&reading.active()?reading.toggle():open()
 translate.onclick=()=>{
  if(reading?.anchor===button&&reading.active())reading.show()
  else open()
  if($('translation').open){
   $('translationHeading').textContent='Translate '+$('translation').dataset.section
   $('translateNow').focus()
  }
 }
 end.onclick=()=>{reading?.stop();button.focus({preventScroll:true})}
}
function addHintReader(){
 if(reading?.anchor.id==='translateHint')cancelReading()
 if(!provider)return
 const button=document.createElement('button')
 button.className='reader'
 button.id='translateHint'
 button.innerHTML=speakerIcon+'Listen'
 button.onclick=()=>openLesson('hint',task,second?2:1)
 $('hintBox').append(button)
 attachReader(button)
}
function openLesson(kind,index,round){
 openTranslation({lesson:{kind,index,round}},readLesson(kind,index,round))
}
function openTranslation(source,original){
 const anchor=source.replyId?document.querySelector('#conversation .translateReply[data-current]'):$(source.report?'translateReport':source.lesson?.kind==='guide'?'translateGuide':source.lesson?'translateHint':'translateBrief')
 const identity=JSON.stringify(source)
 if(reading?.identity===identity&&reading.anchor===anchor){reading.show();return}
 stop()
 cancelMedia()
 const dialog=$('translation'),select=$('translationLanguage'),output=$('translationResult'),submit=$('translateNow')
 const listen=$('listenReading'),status=$('readingStatus')
 const isReply=!!source.replyId
 const section=isReply?'reply':source.lesson?.kind||('report' in source?'report':'challenge')
 const tracks=section==='guide'?guideTracks[source.lesson.index]:null
 const scrub=$('tutorialScrub'),slider=$('tutorialTime'),clock=$('tutorialClock')
 const brand=dialog.querySelector('small'),help=dialog.querySelector('small:last-child')
 const standardHelp='Translate shows text only. Play uses Sarvam speech. Close this window to keep listening while you read.'
 const timeLabel=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 function transcript(data){
  if(!data?.cues){output.textContent=data?.text||'';return}
  output.replaceChildren(...data.cues.map(c=>{
   const span=document.createElement('span')
   span.textContent=c.text+' '
   return span
  }))
 }
 function trackTime(clip,data){
  if(audio!==clip)return
  slider.value=clip.currentTime
  clock.textContent=timeLabel(clip.currentTime)+' / '+timeLabel(data.seconds)
  data.cues.forEach((c,i)=>output.children[i]?.classList.toggle('spokenCue',clip.currentTime>=c.start&&clip.currentTime<c.end))
 }
 dialog.dataset.section=section
 $('translationHeading').textContent=(isReply?'Translate ':'Listen to ')+section
 $('translationOriginal').textContent=original
 const cache=new Map()
 const markup=anchor.innerHTML,originalLabel=anchor.getAttribute('aria-label'),originalTitle=anchor.title
 const end=$('stopReading')
 const outsideStop=isReply?document.createElement('button'):anchor.parentElement.querySelector('.endReader')
 if(isReply){
  outsideStop.type='button';outsideStop.className='replyStop';outsideStop.innerHTML=stopIcon+'Stop'
  outsideStop.onclick=()=>{reset();anchor.focus({preventScroll:true})};anchor.after(outsideStop)
 }
 let version=0,audio=null,preparing=false,captionFrame=0
 function paint(){
  const active=!!audio||preparing
  const label=audio?(audio.paused?'Resume':'Pause'):preparing?'Cancel':'Play'
  const icon=audio?transportIcon(audio.paused):preparing?stopIcon:transportIcon(true)
  listen.innerHTML=icon+label
  end.hidden=!audio
  outsideStop.hidden=!audio
  if(!isReply)anchor.parentElement?.classList.toggle('isReading',!!audio)
  anchor.innerHTML=active?icon+'<span>'+label+'</span>':markup
  anchor.title=active?label+' audio':originalTitle
  if(active||originalLabel)anchor.setAttribute('aria-label',active?label+' audio':originalLabel)
  else anchor.removeAttribute('aria-label')
 }
 function reset(){
  version++
  cancelAnimationFrame(captionFrame)
  if(audio){audio.onended=null;audio.ontimeupdate=null;audio.onplaying=null;audio.onpause=null;audio.pause();audio=null}
  scrub.hidden=true
  slider.oninput=null
  for(const el of output.querySelectorAll('.spokenCue'))el.classList.remove('spokenCue')
  preparing=false;paint()
  submit.disabled=false
  status.textContent=''
 }
 select.onchange=()=>{
  reset()
  const dub=tracks?.[select.value]
  brand.textContent=dub?'Sarvam Content Studio':'Sarvam Mayura'
  $('translationOriginal').textContent=dub?tutorialScript(source.lesson.index):original
  submit.textContent=dub?'Transcript':'Translate'
  if(help)help.textContent=dub?'Follow the highlighted captions or close this window to listen while you practise.':standardHelp
  if(!provider&&!dub){submit.disabled=true;listen.disabled=true;status.textContent='Choose a language with a published tutorial.'}
  else listen.disabled=false
  output.lang=select.value==='od-IN'?'or-IN':select.value
  transcript(cache.get(select.value))
 }
 for(const option of select.options)option.disabled=!provider&&!tracks?.[option.value]
 if(select.selectedOptions[0]?.disabled)select.value=Object.keys(tracks||{})[0]||''
 select.onchange()
 async function request(path,body){
  const response=await labRequest('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  if(!response.ok)throw Error(String(response.status))
  return response.json()
 }
 async function read(speak){
  const target=select.value
  if(audio&&!speak){output.scrollIntoView({block:'nearest'});return}
  if(audio){
   const clip=audio
   if(clip.paused){
    try{await clip.play()}catch{if(audio===clip)reset();return}
   }else clip.pause()
   if(audio===clip)paint()
   return
  }
  if(submit.disabled){reset();return}
  const pending=++version
  submit.disabled=true
  preparing=true;paint()
  try{
   let data=cache.get(target)
   if(!data){
    if(tracks?.[target]){
     status.textContent='Loading tutorial…'
     const prefix='/tutorials/'+source.lesson.index+'/'+tracks[target]+'/'+target
     const response=await fetch(prefix+'.json')
     if(!response.ok)throw Error('tutorial')
     data=await response.json()
     data.url=prefix+'.wav'
    }else{
     status.textContent='Translating…'
     data=await request('translate',{...source,target})
    }
    if(version!==pending)return
    cache.set(target,data)
   }
   transcript(data)
   if(data.original)$('translationOriginal').textContent=data.original
   if(!speak){reset();return}
   status.textContent='Preparing audio…'
   if(!data.url&&!data.audio){
    const result=await request('narrate',{ticket:data.ticket})
    if(version!==pending)return
    data.audio=result.audio
   }
   audio=new Audio(data.url||'data:audio/wav;base64,'+data.audio)
   if(data.url){
    const clip=audio
    clip.onerror=()=>{
     if(audio!==clip)return
     reset()
     status.textContent='Audio unavailable. You can still read the transcript.'
    }
    scrub.hidden=false
    slider.max=data.seconds
    clip.ontimeupdate=()=>trackTime(clip,data)
    // Native timeupdate can arrive a quarter second after a cue boundary.
    const sync=()=>{
     if(audio!==clip||clip.paused||clip.ended)return
     trackTime(clip,data)
     captionFrame=requestAnimationFrame(sync)
    }
    clip.onplaying=()=>{cancelAnimationFrame(captionFrame);sync()}
    clip.onpause=()=>cancelAnimationFrame(captionFrame)
    slider.oninput=()=>{clip.currentTime=Number(slider.value);trackTime(clip,data)}
    trackTime(clip,data)
   }
   audio.onended=reset
   await audio.play()
   if(version===pending){preparing=false;paint();status.textContent='';submit.disabled=false}
  }catch(error){
   if(pending!==version)return
   reset()
   if(error.message==='422')cache.delete(target)
   if(!dialog.open&&anchor.isConnected)dialog.showModal()
   status.textContent=error.message==='429'?'Usage limit reached. Try again later.':error.message==='422'?'Session expired. Reopen the lesson or run your test again.':'Unavailable right now. The original text is still here.'
  }
 }
 submit.onclick=()=>read(false)
 listen.onclick=()=>read(true)
 end.innerHTML=stopIcon+'Stop'
 end.onclick=()=>{reset();listen.focus({preventScroll:true})}
 const click=anchor.onclick
 if(isReply)anchor.onclick=()=>audio||preparing?read(true):click()
 reading={identity,anchor,active:()=>!!audio||preparing,toggle:()=>read(true),stop:reset,
  show:()=>{
   $('translationHeading').textContent=(isReply?'Translate ':'Listen to ')+section
   if(!dialog.open)dialog.showModal()
  },
  dispose:()=>{reset();if(isReply){outsideStop.remove();anchor.onclick=click}}
 }
 dialog.onclose=()=>{
  if(isReply&&!$('desk').hidden&&!$('gargiPanel').matches(':popover-open'))$('gargiPanel').showPopover()
 }
 dialog.showModal()
}

function boot(){
 for(const [code,name] of Object.entries(translationLanguages))$('translationLanguage').add(new Option(name,code))
 for(const id of ['translateBrief','translateReport','translateGuide'])$(id).insertAdjacentHTML('afterbegin',speakerIcon)
 $('translateGuide').onclick=()=>openLesson('guide',gi,1)
 $('translateReport').onclick=()=>{
  const r=showing
  if(!r.receipt){show('Report playback','<p>Run the test in the connected Lab to save the report first.</p>');return}
  openTranslation({report:r.receipt},readReport(r.id,r.round?2:1,r.want,r.got,r.fail||openDiff))
 }
 $('translateBrief').onclick=()=>{
  stop()
  if(latest?.receipt&&!$('report').hidden&&latest.id===task&&latest.bug.frames[pos]){
   openTranslation({trace:{id:latest.receipt,step:pos+1}},readChallenge(task,pos+1,latest.bug.frames[pos].msg))
  }else openTranslation({task},readChallenge(task))
 }
 for(const id of ['translateBrief','translateReport','translateGuide'])attachReader($(id))
 $('closeTranslation').onclick=()=>$('translation').close()
 setupGargi()
 setupViva()
 setupWorksheet()
 ready=true
 const initialized=accountLoading?labRequest('/api/health').then(r=>r.json()).then(r=>{
  accountLoading=false
  if(r.accountUnavailable){
   accountUnavailable=true
   googleEnabled=true
   $('landingAccount').hidden=false
   $('landingAccount').textContent='Reconnect'
   return
  }
  googleEnabled=!!r.google
  if(r.student){
   loadStudent(r.student)
   if(unsentRuns().length)$('avatar').title='Open Profile to retry unsaved tests'
  }
  $('landingAccount').hidden=!googleEnabled
  $('landingAccount').textContent=student?'Profile':'Sign in'
  connected=r.version===2;$('openCpp').hidden=!connected;provider=connected&&!!r.voice
  guideTracks=r.guideTracks||{}
  liveVoiceEnabled=provider&&r.liveViva===true
  $('photoInput').hidden=!provider
  for(const id of ['translateBrief','translateReport','translateGuide'])$(id).hidden=!provider
  refreshGuideAudio()
  refreshTutor()
 }).catch(()=>{accountLoading=false}):Promise.resolve()
 const needsChoice=()=>googleEnabled&&!guestChosen&&!student
 $('watchDemo').addEventListener('practice',async()=>{
  await initialized
  const practice=()=>lab(1)
  if(!needsChoice()){practice();return}
  resumeFeature=practice
  resumeFeature.destination='/lab?practice=maximum'
  profile(true)
 })
 $('landing').addEventListener('click',async event=>{
  const button=event.target.closest('button')
  if(!button||! /^(lab|library|guide)\(/.test(button.getAttribute('onclick')||''))return
  if(!accountLoading&&!needsChoice())return
  event.preventDefault();event.stopImmediatePropagation()
  await initialized
  if(!needsChoice()){button.click();return}
  resumeFeature=()=>button.click()
  resumeFeature.destination=button.getAttribute('onclick').startsWith('guide')?'/guides':button.getAttribute('onclick').startsWith('library')?'/challenges':'/lab'
  profile(true)
 },true)
 modal.addEventListener('close',()=>{
  if(resumeFeature&&!guestChosen){resumeFeature=null;openExtra('landing')}
 })
 let pages={playground:()=>location.replace('/playground/'),landing:()=>openExtra('landing'),dashboard:home,lab:()=>{
  const practice=new URLSearchParams(location.search).get('practice')==='maximum'
  if(practice)history.replaceState(null,'',location.pathname+location.hash)
  lab(practice?1:0)
 },challenges:library,generate:generator,guides:guide,results:()=>latest?results():lab()}
 let restoring=false
 async function route(){let path=location.hash.slice(2)||location.pathname.slice(1)
 if(path==='playground'&&!accountLoading&&!needsChoice()){pages.playground();return}
 if(path&&path!=='landing'&&accountLoading){
  restoring=true
  openExtra('landing')
  await initialized
  restoring=false
  if((location.hash.slice(2)||location.pathname.slice(1))!==path)return
 }
 if(path&&path!=='landing'&&needsChoice()){
  resumeFeature=route
  profile(true)
  return
 }
 if(/^results\/[a-f0-9-]{36}$/.test(path)){
  restoring=true
  const hash=location.hash,id=path.slice(8)
  try{
   const res=await labRequest('/api/history/'+id)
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
 if(previousScreen!==m)cancelMedia()
 previousScreen=m
 if(restoring||resumeFeature)return
 let url='#/'+name+(name==='results'&&showing?.receipt?'/'+showing.receipt:'')
 if(location.hash!==url){try{history.pushState(null,'',url)}catch{location.hash=url}}
 }
 route();update()
 document.querySelector('body>header').hidden=false
 let observer=new MutationObserver(update)
 document.querySelectorAll('main').forEach(m=>observer.observe(m,{attributes:true,attributeFilter:['hidden']}))
 window.onpopstate=route
}

function setupWorksheet(){
 const dialog=$('worksheet'),file=$('scanFile'),canvas=$('scanPreview'),read=$('scanRead')
 const review=$('scanReview'),msg=$('scanStatus'),form=$('scanForm')
 let current=0,request,selected
 function clear(){
  current++
  request?.abort()
  canvas.width=canvas.height=1
  canvas.hidden=review.hidden=read.disabled=true
  $('scanConsent').hidden=false
  read.hidden=false
  msg.textContent=''
  $('scanValues').value=$('scanGoal').value=''
 }
 $('photoInput').onclick=()=>{
  stop();cancelMedia();clear();form.reset()
  selected=task
  $('scanGoalLabel').hidden=$('goal').disabled
  dialog.showModal()
 }
 $('scanClose').onclick=()=>dialog.close()
 dialog.onclose=()=>{clear();form.reset()}
 file.onchange=async()=>{
  clear()
  const image=file.files[0],id=current
  if(!image)return
  if(!['image/jpeg','image/png','image/webp'].includes(image.type)||image.size>8*1024*1024){
   msg.textContent='Choose a JPEG, PNG or WebP image up to 8 MB.'
   return
  }
  let bitmap
  try{
   bitmap=await createImageBitmap(image)
   if(current!==id||!dialog.open)return
   const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height))
   canvas.width=Math.max(1,Math.round(bitmap.width*scale))
   canvas.height=Math.max(1,Math.round(bitmap.height*scale))
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
   canvas.hidden=read.disabled=false
  }catch{if(id===current)msg.textContent='Could not open this image. Try a screenshot.'}
  finally{bitmap?.close()}
 }
 read.onclick=async()=>{
  const id=current
  read.disabled=true
  msg.textContent='Reading your test case…'
  try{
   const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',0.87))
   if(id!==current||!dialog.open)return
   if(!blob||blob.size>1200000){msg.textContent='Crop the image to just the input and try again.';return}
   request=new AbortController()
   const response=await labRequest('/api/worksheet',{method:'POST',body:blob,signal:request.signal})
   if(!response.ok)throw Error(String(response.status))
   const data=await response.json()
   if(id!==current||!dialog.open)return
   $('scanValues').value=data.array.join(', ')
   $('scanGoal').value=data.target??''
   review.hidden=false
   $('scanConsent').hidden=read.hidden=true
   msg.textContent=!$('goal').disabled&&data.target===null?'Enter the missing target and check the array.':'Check the order, minus signs and repeated values.'
   $('scanValues').focus()
  }catch(e){
   if(id===current)msg.textContent=e.message==='429'?'Scan limit reached. Try later or type the numbers.':e.message==='422'?'No clear array found. Crop to one test case or type the numbers.':'Scan unavailable. Try again or enter the numbers manually.'
  }finally{if(id===current)read.disabled=false}
 }
 form.onsubmit=e=>{
  e.preventDefault()
  if(review.hidden||task!==selected||$('desk').hidden)return
  const parts=integerParts($('scanValues').value)
  const values=parts.map(Number),goal=normalizeDigits($('scanGoal').value).trim()
  const error=labInputError(parts,values,goal)
  if(error){msg.textContent=error;return}
  $('values').value=values.join(', ')
  if(!$('goal').disabled)$('goal').value=goal
  dirty();dialog.close();$('values').focus()
 }
}

let liveVoiceEnabled=false
function setupViva(){
 const dialog=$('viva'),status=$('vivaStatus'),send=$('vivaSend'),answer=$('vivaAnswer')
 const history=$('vivaHistory'),entry=$('vivaEntry'),lang=$('vivaLang'),mic=$('vivaMic')
 let session
 mic.innerHTML=$('questionMic').innerHTML
 mic.onclick=()=>voice('vivaAnswer')
 $('exitViva').onclick=()=>dialog.close()
 const call=setupVoicePractice(()=>session)
 dialog.onclose=()=>{call.stop();session=null;cancelMedia();history.replaceChildren();answer.value=''}
 function line(tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  history.append(el)
 }
 $('openViva').onclick=()=>{
  if(!latest?.receipt||!latest.fail||$('report').hidden)return
  stop();closeVoice()
  session={id:latest.receipt}
  call.reset()
  $('vivaTitle').textContent=tasks[task]
  $('vivaRun').textContent='Expected '+latest.want+'   /   Returned '+latest.got
  $('vivaEvidence').open=false
  const goal=usesTarget.includes(task)?' · Target '+latest.t:''
  $('vivaTrace').textContent='['+latest.a.join(', ')+']'+goal+'\n\n'+latest.bug.frames.map((f,i)=>
   (i+1)+'. '+f.msg+'\n'+JSON.stringify(f.v)).join('\n')
  $('vivaIntro').hidden=false
  lang.value=$('answerLanguage').value
  entry.hidden=true
  history.replaceChildren()
  send.textContent='Start viva ↗'
  send.disabled=lang.disabled=false
  status.textContent=''
  dialog.showModal()
 }
 $('vivaForm').onsubmit=async e=>{
  e.preventDefault()
  const s=session
  if(!s||send.disabled)return
  if(s.done){dialog.close();return}
  if(busyMic){status.textContent='Finish recording and check your answer first.';return}
  const text=answer.value.trim()
  if(s.ticket&&!text){answer.focus();return}
  send.disabled=lang.disabled=mic.disabled=answer.disabled=true
  status.textContent=s.ticket?'Checking your answer against this run…':'Reading the trace…'
  try{
   const response=await labRequest('/api/viva',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:s.id,language:lang.value,...(s.ticket?{ticket:s.ticket,answer:text}:{})})})
   const result=await response.json()
   if(s!==session||!dialog.open)return
   if(!response.ok){
    if(response.status===410){s.done=true;send.textContent='Return to Lab';status.textContent='This viva expired. Reopen it to start again.'}
    else status.textContent=hasRetryAdvice(response)?limitMessage(response,result):'Gargi could not check this turn. Try again.'
    return
   }
   status.textContent=''
   if(result.assessment){
    const a=result.assessment
    if(!result.unsaved)ratings.unshift({task,step:a.step,level:a.level,runId:s.id})
    ratings.length=Math.min(10,ratings.length)
    storeGuest()
    const details=document.createElement('details'),summary=document.createElement('summary'),reply=document.createElement('p')
    summary.textContent=$('vivaPrompt').textContent
    reply.textContent=text
    details.append(summary,reply)
    history.append(details)
    line('b',({supported:'Well explained',partial:'Partly explained',retry:'Revisit the trace',unconfirmed:'Could not verify · Compare your answer with this step'})[a.level])
    if(a.feedback)line('p',a.feedback)
    const values=Object.entries(a.state).map(([name,value])=>name+' = '+JSON.stringify(value)).join('   ')
    line('small','Step '+a.step+' · '+a.note+(values?'\n'+values:''))
   }
   $('vivaEvidence').open=false
   $('voicePractice').hidden=true
   $('vivaIntro').hidden=true
   s.ticket=result.ticket
   s.done=!!result.done
   answer.value=''
   entry.hidden=s.done
   if(result.unsaved)status.textContent='Feedback is visible but could not be saved.'
   if(s.done){
    $('vivaTitle').textContent='Viva complete'
    send.textContent='Return to Lab'
   }else{
    $('vivaPrompt').textContent=(result.assessment?'2 / 2 · ':'1 / 2 · ')+result.question
    send.textContent=result.assessment?'Finish viva ↗':'Send answer ↗'
   }
   requestAnimationFrame(()=>{
    if(s!==session)return
    ;(s.done?send:answer).focus({preventScroll:true})
    if(s.done)dialog.scrollTop=0
    else dialog.scrollTop=dialog.scrollHeight
   })
  }catch{if(s===session)status.textContent='Connection interrupted. Try again.'}
  finally{if(s===session)send.disabled=lang.disabled=mic.disabled=answer.disabled=false}
 }
}

function setupVoicePractice(current){
 const panel=$('voicePractice'),start=$('startCall'),end=$('endCall'),mute=$('muteCall')
 const log=$('liveCaptions'),status=$('vivaStatus'),send=$('vivaSend'),lang=$('vivaLang')
 let live
 start.insertAdjacentHTML('afterbegin',$('questionMic').innerHTML)
 function clearAudio(s){
  for(const node of s.sources)node.stop()
  s.sources.clear()
  s.next=0
 }
 function stop(message=''){
  const s=live
  if(!s)return
  live=null
  clearTimeout(s.timeout)
  s.abort.abort()
  s.stream?.getTracks().forEach(t=>t.stop())
  s.node?.disconnect()
  s.input?.disconnect()
  clearAudio(s)
  s.ctx?.close().catch(()=>{})
  s.ws?.close()
  start.hidden=send.disabled=lang.disabled=false
  end.hidden=mute.hidden=true
  mute.textContent='Mute mic'
  mute.setAttribute('aria-pressed','false')
  status.textContent=message
  if($('viva').open)start.focus({preventScroll:true})
 }
 function reset(){
  stop()
  panel.hidden=!liveVoiceEnabled
  log.hidden=true
  log.replaceChildren()
 }
 end.onclick=()=>stop('Call ended. You can start a graded viva now.')
 mute.onclick=()=>{
  if(!live?.stream)return
  const muted=mute.getAttribute('aria-pressed')!=='true'
  live.stream.getAudioTracks().forEach(t=>t.enabled=!muted)
  mute.textContent=muted?'Unmute mic':'Mute mic'
  mute.setAttribute('aria-pressed',String(muted))
  status.textContent=muted?'Microphone muted.':'Microphone on. Speak when ready.'
 }
 window.addEventListener('pagehide',()=>stop())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop('Call ended when you left the tab.')})
 start.onclick=async()=>{
  const run=current()
  if(!run||run.ticket||live||send.disabled||!liveVoiceEnabled)return
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode){
   status.textContent='Live audio requires a supported browser on HTTPS or localhost. Use Start viva instead.'
   return
  }
  cancelMedia()
  const s=live={sources:new Set(),next:0,abort:new AbortController()}
  const fail=msg=>{if(live===s)stop(msg)}
  const fallback='Call unavailable. Use Start viva to type or dictate an answer.'
  start.hidden=send.disabled=lang.disabled=true
  end.hidden=false
  end.focus()
  log.replaceChildren()
  log.hidden=true
  status.textContent='Allow microphone access to start the conversation.'
  s.timeout=setTimeout(()=>fail('Connection timed out. Try again or use Start viva.'),45000)
  try{
   const ctx=s.ctx=new AudioContext({sampleRate:16000})
   await ctx.resume()
   if(live!==s)return
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}})
   if(live!==s){stream.getTracks().forEach(t=>t.stop());return}
   s.stream=stream
   stream.getAudioTracks()[0].onended=()=>fail('Microphone disconnected.')
   status.textContent='Connecting to Gargi…'
   await ctx.audioWorklet.addModule('/capture.js')
   if(live!==s)return
   const response=await labRequest('/api/viva/live',{method:'POST',signal:s.abort.signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:run.id,language:lang.value})})
   if(!response.ok)return fail(hasRetryAdvice(response)?limitMessage(response,await response.json()):fallback)
   const {ticket}=await response.json()
   if(live!==s)return
   const ws=s.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/viva/stream')
   ws.binaryType='arraybuffer'
   ws.onopen=()=>{if(live===s)ws.send(ticket)}
   ws.onerror=()=>fail(fallback)
   ws.onclose=e=>fail(({end:'Gargi ended the call.',limit:'Two minutes complete. Review your trace or start a graded viva.',
    busy:'Another call is in progress. Try later.',quota:'Voice quota reached. Review your trace or try later.'})[e.reason]||fallback)
   ws.onmessage=e=>{
    if(live!==s)return
    try{
     if(typeof e.data==='string'){
      const msg=JSON.parse(e.data)
      if(msg.event==='ready'){
       clearTimeout(s.timeout)
       s.timeout=setTimeout(()=>fail('Practice time finished.'),122000)
       s.input=ctx.createMediaStreamSource(stream)
       s.node=new AudioWorkletNode(ctx,'capture')
       s.node.port.onmessage=frame=>{if(live===s&&ws.readyState===1&&ws.bufferedAmount<32000)ws.send(frame.data)}
       s.input.connect(s.node).connect(ctx.destination)
       mute.hidden=false
       status.textContent='Microphone on. Speak naturally or interrupt Gargi to ask a question.'
      }else if(msg.event==='interrupt')clearAudio(s)
      else if(msg.event==='caption'){
       const p=document.createElement('p')
       p.textContent=msg.who+' — '+msg.text
       log.hidden=false
       log.append(p)
       if(log.childElementCount>24)log.firstChild.remove()
       log.scrollTop=log.scrollHeight
      }
      return
     }
     const samples=new Int16Array(e.data)
     if(!samples.length)return
     const buffer=ctx.createBuffer(1,samples.length,16000)
     buffer.copyToChannel(Float32Array.from(samples,x=>x/32768),0)
     const source=ctx.createBufferSource()
     source.buffer=buffer
     source.connect(ctx.destination)
     s.sources.add(source)
     source.onended=()=>s.sources.delete(source)
     s.next=Math.max(ctx.currentTime,s.next)
     source.start(s.next)
     s.next+=buffer.duration
    }catch{fail(fallback)}
   }
  }catch(e){fail(e.name==='NotAllowedError'?'Microphone access blocked. You can type your answer using Start viva.':fallback)}
 }
 return {stop,reset}
}
