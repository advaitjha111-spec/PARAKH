// The narration describes the actions. Inputs, code, comparisons and outputs come from the Lab.
const walkScript = {
 en: [
  ['Find the largest number', 'Your job is to break the code. Start with three positive numbers. Which one should the program return?'],
  ['Run the first test', 'Compare Expected with Returned. They match this time. Could the same code fail on a different input?'],
  ['Change the input', 'Try making every number negative. Choose the number closest to zero, then watch what happens when we run the test again.'],
  ['Compare the results', 'The program returned a number outside the array. You found a counterexample. Follow the orange key to see what went wrong.'],
  ['Follow the trace', 'Watch best as the loop moves. It starts above every number in the array, so it never changes.'],
  ['Try it yourself', 'In the Lab, change the input and press Run test. If you get stuck, select a step and ask Gargi about it.']
 ],
 hi: [
  ['सबसे बड़ी संख्या ढूँढें', 'आपको ऐसा इनपुट ढूँढना है जिससे कोड गलत जवाब दे। पहले इन तीन धनात्मक संख्याओं को देखिए। इनमें सबसे बड़ी कौन सी है?'],
  ['पहला टेस्ट चलाएँ', 'सही जवाब और कोड का जवाब मिलाकर देखिए। इस बार दोनों एक हैं। क्या दूसरे इनपुट पर भी ऐसा होगा?'],
  ['इनपुट बदलें', 'अब सारी संख्याएँ ऋणात्मक हैं। इनमें से शून्य के सबसे करीब कौन सी है? चलिए फिर से टेस्ट चलाते हैं।'],
  ['जवाब मिलाएँ', 'कोड ने ऐसी संख्या लौटाई जो इनपुट में थी ही नहीं। आपने गड़बड़ी पकड़ ली। अब नारंगी बटन पर ध्यान दीजिए।'],
  ['हर कदम देखें', 'बेस्ट की शुरुआती वैल्यू हर संख्या से बड़ी है। इसलिए लूप आगे बढ़ता है, लेकिन बेस्ट की वैल्यू नहीं बदलती।'],
  ['अब आपकी बारी', 'लैब में इनपुट बदलिए और रन टेस्ट दबाइए। अगर कहीं अटकें तो उस स्टेप को चुनकर गार्गी से पूछिए।']
 ]
}
if(typeof module!=='undefined')module.exports=walkScript
if(typeof document!=='undefined'){
 const launch=document.getElementById('watchDemo')
 const dialog=document.createElement('dialog')
 dialog.id='walk'
 dialog.setAttribute('aria-labelledby','walkTitle')
 dialog.innerHTML=`
  <div class="walkBar">
   <strong id="walkCount"></strong>
   <button data-action="language" lang="hi">हिन्दी</button>
   <button data-action="mute"></button>
   <button data-action="skip"></button>
  </div>
  <div id="walkMeter"></div>
  <div id="walkStage">
   <div id="walkTopic"></div>
   <div id="walkKeys"></div>
   <div id="walkDetail"></div>
  </div>
  <div id="walkCopy" aria-live="polite"><h2 id="walkTitle"></h2><p id="walkText"></p></div>
  <div class="walkBar">
   <button data-action="back"></button>
   <button data-action="play"></button>
   <button data-action="next"></button>
  </div>`
 document.body.append(dialog)
 const el=id=>dialog.querySelector('#walk'+id)
 const control=name=>dialog.querySelector('[data-action="'+name+'"]')
 const player=new Audio()
 let lang='en',index=0,playing=false,muted=false,frames=[],position=0,clock,started,elapsed=0
 let inputs,runs,finished=false
 const say=(en,hi)=>lang==='hi'?hi:en
 const last=()=>index===walkScript[lang].length-1
 function prepare(){
  const pool=Array.from({length:9},(_,i)=>i+1)
  const values=Array.from({length:3},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0])
  inputs=[[...values],[...values].map(n=>-n)]
  runs=inputs.map(a=>judge(1,a,null,1))
 }
 function paint(){
  const run=runs[Number(index>=2)]
  const frame=frames[position]
  const array=frame?.a||inputs[Number(index>=2)]
  el('Keys').innerHTML=array.map((value,i)=>'<span'+(frame?.v.i===i?' class="current"':'')+'>'+value+'</span>').join('')
  const detail=el('Detail')
  if(frame){
   const line=document.createElement('code')
   line.textContent=run.bug.lines[frame.line].trim()
   const variable=document.createElement('b')
   variable.textContent='best = '+frame.v.best
   detail.replaceChildren(line,variable)
  }else if(index===1||index===3){
   detail.innerHTML='<span>'+say('Expected','सही जवाब')+' <b>'+run.expected+'</b></span><span>'+say('Returned','कोड का जवाब')+' <b>'+run.returned+'</b></span>'
   detail.dataset.outcome=run.fail?'fail':'pass'
  }else{
   detail.textContent=last()?say('Ask Gargi about this step','इस स्टेप के बारे में गार्गी से पूछें'):say('Input array','इनपुट ऐरे')
  }
 }
 function buttons(){
  control('play').textContent=finished?say('↻ Replay','↻ फिर देखें'):playing?say('Ⅱ Pause','Ⅱ रोकें'):say('▶ Play','▶ चलाएँ')
  control('mute').textContent=muted?say('Unmute','आवाज़ चालू'):say('Mute','आवाज़ बंद')
  control('mute').disabled=!!player.error
 }
 function stopClock(){
  if(playing)elapsed=muted?elapsed+performance.now()-started:player.currentTime*1000
  playing=false
  clearInterval(clock)
  player.pause()
  buttons()
 }
 function tick(){
  if(!playing)return
  const ms=elapsed+performance.now()-started
  if(player.error&&!muted)mute(true)
  const timed=muted
  const duration=Number.isFinite(player.duration)?player.duration:8
  const time=timed?ms/1000:player.currentTime
  if(!timed&&ms/1000-time>5){mute(true);return}
  const next=Math.min(frames.length-1,Math.floor(time/duration*frames.length))
  if(frames.length&&next!==position){position=next;paint()}
  if((timed&&time>=duration)||player.ended){
   if(last()){
    stopClock()
    finished=true
    buttons()
    try{localStorage.setItem('parakh.demo.seen','1')}catch{}
    launch.title='Replay guided demo'
   }else showStep(index+1,true)
  }
 }
 function mute(value){
  muted=value
  if(muted)player.pause()
  else if(playing)playAudio()
  buttons()
 }
 function playAudio(){
  const source=player.src
  if(elapsed)player.currentTime=elapsed/1000
  player.play().catch(error=>{
   if(error.name!=='AbortError'&&playing&&player.src===source)mute(true)
  })
 }
 function play(){
  playing=true
  started=performance.now()
  buttons()
  if(!muted)playAudio()
  clock=setInterval(tick,80)
 }
 function showStep(i,auto){
  stopClock()
  index=i
  elapsed=position=0
  finished=false
  frames=i===4?runs[1].bug.frames:[]
  player.src=demoClips[lang][i]
  dialog.lang=lang
  const [title,text]=walkScript[lang][index]
  el('Title').textContent=title
  el('Text').textContent=text
  el('Count').textContent=say('Demo','डेमो')+' · '+(index+1)+' / '+walkScript[lang].length
  el('Meter').style.width=(100*(index+1)/walkScript[lang].length)+'%'
  el('Topic').textContent=say(tasks[1],'सबसे बड़ी संख्या')+' / '+say('Round 01','राउंड 01')
  delete el('Detail').dataset.outcome
  control('language').textContent=say('हिन्दी','English')
  control('language').lang=say('hi','en')
  control('skip').textContent=say('Skip','छोड़ें')
  control('back').disabled=!index
  control('back').textContent=say('Back','पीछे')
  control('next').textContent=last()?say('Try it yourself','खुद करें'):say('Next','आगे')
  paint()
  buttons()
  if(auto)play()
 }
 try{
  if(localStorage.getItem('parakh.demo.seen'))launch.title='Replay guided demo'
  if(localStorage.getItem('parakh.demo.lang')==='hi')lang='hi'
 }catch{}
 launch.onclick=()=>{
  prepare()
  muted=false
  dialog.showModal()
  showStep(0,true)
 }
 dialog.onclick=event=>{
  switch(event.target.dataset.action){
   case 'language':
    lang=say('hi','en')
    try{localStorage.setItem('parakh.demo.lang',lang)}catch{}
    showStep(finished?0:index,playing)
    break
   case 'mute':mute(!muted);break
   case 'skip':dialog.close();break
   case 'back':showStep(index-1,playing);break
   case 'play':
    if(finished){prepare();showStep(0,true)}
    else if(playing)stopClock()
    else play()
    break
   case 'next':
    if(!last()){showStep(index+1,playing);break}
    stopClock()
    dialog.close()
    // Route through the same entry gate as the landing page.
    launch.dispatchEvent(new Event('practice'))
    break
  }
 }
 dialog.onclose=()=>{stopClock();player.removeAttribute('src');player.load()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stopClock()})
 window.addEventListener('pagehide',()=>dialog.close())
 window.addEventListener('hashchange',()=>dialog.close())
}
