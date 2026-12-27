'use strict'
function decide(title,message,action){
 if(document.querySelector('#decision'))return Promise.resolve(false)
 const dialog=document.createElement('dialog')
 dialog.id='decision'
 dialog.setAttribute('aria-labelledby','decisionTitle')
 dialog.setAttribute('aria-describedby','decisionText')
 dialog.innerHTML='<h2 id="decisionTitle"></h2><p id="decisionText"></p><div><button type="button" autofocus>Cancel</button><button id="continueDecision" type="button"></button></div>'
 dialog.querySelector('h2').textContent=title
 dialog.querySelector('p').textContent=message
 const [cancel,approve]=dialog.querySelectorAll('button')
 approve.textContent=action
 const host=document.querySelector(':popover-open')||document.body
 host.append(dialog)
 return new Promise(resolve=>{
  function finish(ok){
   dialog.onclose=null
   dialog.close()
   dialog.remove()
   resolve(ok)
  }
  cancel.onclick=()=>finish(false)
  approve.onclick=()=>finish(true)
  dialog.onclose=()=>finish(false)
  dialog.showModal()
 })
}
