// Running a program never invokes a provider. Each shared action is explicit.
function voiceAction(button,label){
 const paths={
  Listen:'M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6M19 5a10 10 0 0 1 0 14',
  Pause:'M8 5v14M16 5v14',
  Stop:'M6 6h12v12H6z',
  Play:'M6 4l13 8-13 8z',
  Loading:'M12 3a9 9 0 1 0 9 9'
 }
 const action=label.split(' ')[0].replace('…','')
 const icon=paths[action]||paths.Play
 const target=button.id.includes('Output')||button.id==='readResult'?'program result':
  button.id.startsWith('step')?'step narration':'Gargi reply'
 button.title=action+(action==='Listen'?' to ':' ')+target
 button.setAttribute('aria-label',button.title)
 button.classList.add('voiceAction')
 button.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="'+icon+'"/></svg>'
 button.append(label)
}
;(async()=>{
 if(location.pathname==='/')return
 const dialog=el('helper'),state=el('state'),result=el('result')
 let session
 try{
  const health=await (await fetch('/api/health?view=session')).json()
  if(!health.voice)return
  session=health.student?.session||'guest'
  if(health.traceLanguages)setupStepVoice(health.traceLanguages,api)
 }catch{return}
 let snapshot=null
 let history=[],epoch=0,cleanup=()=>{},replyTicket=null,accountChanged=false
 const note=text=>{el(dialog.open?'askStatus':'notice').textContent=text}
 const consent=el('voiceConsent')
 async function decide(title,prompt,action){
  if(consent.open||accountChanged)return false
  const id=epoch
  el('voiceTitle').textContent=title
  el('voicePrompt').textContent=prompt
  el('voiceAccept').textContent=action
  consent.returnValue='cancel'
  consent.showModal()
  await new Promise(resolve=>consent.addEventListener('close',resolve,{once:true}))
  return id===epoch&&!accountChanged&&consent.returnValue==='yes'
 }
 function stopAll(){
  if(consent.open)consent.close('cancel')
  epoch++
  cleanup()
  cleanup=()=>{}
  el('send').disabled=false
  note('')
 }
 function reset(){
  stopAll()
  snapshot=null
  replyTicket=null
  history=[]
  el('answer').textContent=''
  el('readAnswer').hidden=true
  el('readResult').disabled=true
 }
 window.addEventListener('cppchange',reset)
 window.addEventListener('storage',event=>{
  if(event.key!=='parakh.sessionChanged')return
  accountChanged=true
  reset()
  dialog.close()
  el('timeline').close()
  el('askCpp').disabled=el('askSnapshot').disabled=true
  note('Account changed. Save your program and reload before using voice or Gargi.')
 })
 window.addEventListener('pagehide',stopAll)
 const refresh=()=>{el('readResult').disabled=!!active||state.textContent==='Ready'||!result.textContent}
 new MutationObserver(refresh).observe(state,{childList:true})
 refresh()
 el('readResult').hidden=el('askCpp').hidden=false
 el('askSnapshot').hidden=false
 function openTutor(step){
  stopAll()
  if(snapshot?.selected.step!==step?.selected.step){
   history=[]
   el('answer').textContent=''
   el('readAnswer').hidden=true
  }
  snapshot=step
  const preview=el('stepContext')
  preview.hidden=!step
  preview.textContent=''
  if(step){
   const {selected,prior}=step
   const changes=Object.entries(selected.values).filter(([k,v])=>prior&&Object.hasOwn(prior.values,k)&&prior.values[k]!==v)
   const [name]=changes[0]||[]
   const label='Step '+selected.step+' · Line '+selected.line
   preview.textContent=label+' — Send also shares the values at this step'+(prior?' and the previous snapshot.':'.')
   const suggestion=document.createElement('button')
   suggestion.type='button'
   suggestion.textContent=name?'Why did '+name+' change at this step?':'What happened on line '+selected.line+' at this step?'
   suggestion.onclick=()=>{el('question').value=suggestion.textContent;el('question').focus()}
   preview.append(suggestion)
  }
  dialog.showModal()
  el('question').focus()
 }
 el('askCpp').onclick=()=>openTutor(null)
 window.addEventListener('cppsnapshot',e=>openTutor(e.detail))
 el('dismiss').onclick=()=>dialog.close()
 dialog.onclose=()=>{stopAll();el('askStatus').textContent=''}
 async function api(route,body,signal){
  if(accountChanged)throw Error('Account changed. Reload to continue.')
  const binary=body instanceof Blob
  const r=await fetch('/api/'+route,{signal,method:'POST',headers:{'X-Parakh-Session':session,'Content-Type':binary?body.type:'application/json'},body:binary?body:JSON.stringify(body)})
  if(r.status===429){
   const seconds=Number(r.headers.get('Retry-After'))
   if((await r.json()).scope==='daily')throw Error('Daily AI allowance used. It resets at 00:00 UTC. You can still run C++.')
   throw Error(seconds>0?'Try again in '+seconds+(seconds===1?' second.':' seconds.'):'Gargi is busy. Try again shortly.')
  }
  if(!r.ok)throw Error(r.status===409?'Account changed. Reload this page.':'Could not complete the request. Please try again.')
  return r.json()
 }
 el('send').onclick=async()=>{
  const question=el('question').value.trim(),language=el('lang').value
  if(!question||!code.value.trim())return note('Enter a program and a question.')
  if(active)return note('Wait for the run to finish or stop it first.')
  stopAll()
  const id=epoch
  el('send').disabled=true
  note('Reading your program…')
  try{
   const previous=history.length?JSON.stringify(history):''
   const {answer,guarded,ticket,originalLanguage,review}=await api('cpp/ask',{question,language,source:code.value,stdin:el('values').value,expected:el('goal').value,
    result:state.textContent==='Ready'?'No run yet':state.textContent+'\n'+result.textContent,snapshot,previous})
   if(id!==epoch)return
   if(!guarded){
    history.push({question,answer})
    while(history.length>3||JSON.stringify(history).length>2400)history.shift()
   }
   replyTicket=ticket
   el('answer').textContent=answer
   el('answer').scrollTop=0
   if(el('question').value.trim()===question)el('question').value=''
   el('readAnswer').hidden=false
   note([review==='corrected'?'Gargi revised the explanation and another model checked it.':review==='supported'?'A second model reviewed the English explanation.':'',
    originalLanguage&&language==='Hindi'?'Showing the English reply.':''].filter(Boolean).join(' '))
  }catch(e){if(id===epoch)note(e.message)}
  finally{if(id===epoch)el('send').disabled=false}
 }
 function reader(button,halt,getText){
  let audio
  voiceAction(button,'Listen')
  voiceAction(halt,'Stop')
  halt.onclick=()=>{stopAll();button.focus({preventScroll:true})}
  button.onclick=async()=>{
   if(audio&&!audio.paused){audio.pause();voiceAction(button,'Resume');return}
   if(audio){try{await audio.play();if(audio)voiceAction(button,'Pause')}catch{stopAll();note('Playback unavailable.')}return}
   const text=getText()
   if(!text||!await decide('Listen with Sarvam',button.id==='readAnswer'?'Play the first 400 characters of this reply?':'Share the run status and up to 400 characters of output with PARAKH? Sarvam reads the status and numeric results.','Listen'))return
   stopAll()
   const id=epoch
   const controller=new AbortController()
   button.disabled=true
   halt.hidden=false
   voiceAction(button,'Loading…')
   cleanup=()=>{
    controller.abort()
    if(audio){audio.onended=null;audio.onerror=null;audio.pause();URL.revokeObjectURL(audio.src);audio=null}
    halt.hidden=true
    button.disabled=false
    voiceAction(button,'Listen')
   }
   try{
    const data=await api('cpp/listen',button.id==='readAnswer'?{ticket:replyTicket}:{kind:'result',status:state.textContent,output:text.length>400?'':result.textContent,language:el('lang').value},controller.signal)
    if(id!==epoch)return
    const bytes=Uint8Array.from(atob(data.audio),c=>c.charCodeAt(0))
    audio=new Audio(URL.createObjectURL(new Blob([bytes],{type:'audio/wav'})))
    audio.onended=()=>{if(id===epoch)stopAll()}
    audio.onerror=()=>{if(id===epoch){stopAll();note('Playback unavailable. Try again.')}}
    button.disabled=false
    voiceAction(button,'Play')
    await audio.play()
    if(id===epoch)voiceAction(button,'Pause')
   }catch(e){if(id===epoch){if(e.name==='NotAllowedError')note('Press Play to listen.');else{stopAll();note(e.message)}}}
  }
 }
 reader(el('readResult'),el('haltOutput'),()=>state.textContent+'. '+result.textContent)
 reader(el('readAnswer'),el('haltAnswer'),()=>el('answer').textContent)
 for(const name of ['values','goal','question']){
  const field=el(name),wrap=document.createElement('div'),mic=document.createElement('button')
  wrap.className='dictate'
  field.before(wrap)
  wrap.append(field,mic)
  mic.id=name+'Mic'
  const label='Dictate '+field.labels[0].firstChild.textContent.trim()
  const paint=on=>{
   mic.setAttribute('aria-pressed',String(on))
   mic.setAttribute('aria-label',mic.title=on?'Stop recording':label)
   mic.innerHTML=on?'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><rect x="2" y="2" width="14" height="14" rx="2" fill="currentColor"/></svg>':'<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>'
  }
  paint(false)
  let recorder
  mic.onclick=async()=>{
   if(recorder?.state==='recording'){recorder.stop();return}
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return note('Microphone unavailable. Type your answer instead.')
   if(!await decide('Use microphone',name==='question'?'Send up to 10 seconds to Sarvam Dictate? Review your question before sending.':'Send up to 10 seconds of audio to Sarvam? Review the transcript before running or sending.','Record'))return
   stopAll()
   const id=epoch,draft=field.value
   const upload=new AbortController()
   let stream,timer
   const release=()=>{clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop())}
   cleanup=()=>{upload.abort();release();paint(false);recorder=null}
   try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true})
    if(id!==epoch)return release()
    const m=recorder=new MediaRecorder(stream),parts=[]
    m.ondataavailable=e=>parts.push(e.data)
    const done=new Promise((ok,bad)=>{m.onstop=ok;m.onerror=bad})
    m.start()
    paint(true)
    note('Listening…')
    timer=setTimeout(()=>{if(m.state==='recording')m.stop()},10000)
    await done
    release()
    if(id!==epoch)return
    paint(false)
    note('Transcribing…')
    const lang=dialog.open&&el('lang').value==='Hindi'?'hi-IN':'en-IN'
    const {transcript,raw,degraded}=await api('speech?lang='+lang+(name==='question'?'&purpose=question':''),new Blob(parts,{type:m.mimeType||parts[0]?.type||'audio/webm'}),upload.signal)
    if(id!==epoch)return
    if(draft!==field.value||!transcript.trim()||transcript.length>field.maxLength)return note('Text unchanged. Try again or type instead.')
    let value=transcript.trim()
    if(name!=='question'){
     const numeric=value.replace(/[−–]/g,'-').replace(/(?:\bminus\b|माइनस)\s*/gi,'-').replace(/\.$/,'').replace(/[,\s]+/g,' ').trim()
     if(numeric!==value&&/^-?\d+(?:\.\d+)?(?: -?\d+(?:\.\d+)?)*$/.test(numeric)&&await decide('Review input','Use space-separated numbers? '+numeric+'\nCancel keeps the original transcript.','Use numbers'))value=numeric
    }
    if(id!==epoch||draft!==field.value)return
    field.value=value
    field.dispatchEvent(new Event('input'))
    field.focus()
    note(degraded?'Raw transcript only. Check it before sending.':'Check the transcript and punctuation before continuing.')
    if(name==='question'&&raw&&raw!==value&&raw.length<=field.maxLength){
     const restore=document.createElement('button')
     restore.type='button'
     restore.textContent='Use original transcript'
     restore.onclick=()=>{
      if(field.value!==value)return note('Your edits were kept.')
      field.value=raw
      note('Original transcript restored. Review before sending.')
      field.focus()
     }
     el('askStatus').append(' ',restore)
    }
   }catch(e){if(id===epoch){stopAll();note(e.name==='Error'?e.message:'Microphone unavailable. You can still type.')}}
  }
 }
})()

function setupStepVoice(languages,api){
 const modal=el('timeline'),language=el('stepLanguage'),button=el('stepListen')
 const stop=el('stepStop'),caption=el('stepCaption'),cache=new Map()
 for(const [id,name] of Object.entries(languages))language.add(new Option(name,id))
 el('stepSpeech').hidden=false
 let player,request
 function cancel(){
  request?.abort()
  request=null
  if(player){player.onended=null;player.onerror=null;player.pause();URL.revokeObjectURL(player.src);player=null}
  caption.textContent=''
  button.disabled=false
  voiceAction(button,'Listen to step')
  stop.hidden=true
 }
 modal.addEventListener('stepchange',cancel)
 modal.addEventListener('close',cancel)
 window.addEventListener('cppchange',()=>{cancel();cache.clear()})
 window.addEventListener('pagehide',cancel)
 el('askSnapshot').addEventListener('click',cancel)
 language.onchange=cancel
 voiceAction(button,'Listen to step')
 voiceAction(stop,'Stop')
 stop.onclick=()=>{cancel();button.focus({preventScroll:true})}
 button.onclick=async()=>{
  modal.onpauseTrace()
  if(player&&!player.paused){
   player.pause()
   voiceAction(button,'Resume')
   return
  }
  const target=language.value,cppStep=modal.dataset.summary
  const key=JSON.stringify([target,cppStep])
  const controller=request=new AbortController()
  const {signal}=controller
  stop.hidden=false
  button.disabled=true
  voiceAction(button,'Loading…')
  try{
   if(!player){
    let item=cache.get(key)
    if(!item){
     caption.textContent='Preparing audio…'
     let text=cppStep.replaceAll('`',''),clip
     if(target==='en-IN')clip=await api('cpp/listen',{cppStep},signal)
     else{
      const result=await api('translate',{cppStep,target},signal)
      if(signal.aborted)return
      text=result.text
      caption.textContent=text
      clip=await api('narrate',{ticket:result.ticket},signal)
     }
     if(signal.aborted)return
     item={text,audio:clip.audio}
     if(cache.size>=8)cache.delete(cache.keys().next().value)
     cache.set(key,item)
    }
    caption.lang=target
    caption.textContent=item.text
    const bytes=Uint8Array.from(atob(item.audio),c=>c.charCodeAt(0))
    player=new Audio(URL.createObjectURL(new Blob([bytes],{type:'audio/wav'})))
    player.onended=()=>{URL.revokeObjectURL(player.src);player=null;voiceAction(button,'Replay voice');stop.hidden=true}
    player.onerror=()=>{cancel();caption.textContent='Audio unavailable. Try again.'}
   }
   await player.play()
   if(!signal.aborted){button.disabled=false;voiceAction(button,'Pause voice')}
  }catch(e){
   if(signal.aborted)return
   const ready=player
   if(!ready)cancel()
   button.disabled=false
   voiceAction(button,ready?'Play voice':'Listen to step')
   caption.textContent=ready?'Select Play voice to start audio.':e.message
  }
 }
}
