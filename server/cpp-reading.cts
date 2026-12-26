// Browser reports are untrusted. Only narrate bounded numeric facts and known statuses.
const numberPattern=String.raw`-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?`
const variable='\\x60[A-Za-z_]\\w{0,63}\\x60'
const fact=new RegExp('^(?:'+[
  'The midpoint of indices N and N is N','At index N, the value is N',
  'At index N, V now holds N','V shows N values','V changed from N to N','V is N',
  'The displayed values stayed the same','No numeric values were recorded here',
  'Inspect the recorded values for this step'
].join('|').replace(/\bN\b/g,()=>numberPattern).replace(/\bV\b/g,()=>variable)+')\\.$')
function validStep(s:unknown){
  if(typeof s!=='string'||!s||s.length>400)return false
  const facts=s.split(/(?<=\.) /)
  return facts.length<=4&&facts.every(part=>fact.test(part))
}
const labels:Record<string,string>={
  'Program finished':'प्रोग्राम पूरा हुआ','Output differs':'आउटपुट अलग है',
  'Matches your expectation':'आउटपुट अपेक्षा से मेल खाता है','Trace complete':'ट्रेस पूरा हुआ',
  'Runtime error':'प्रोग्राम चलने में त्रुटि','Compilation error':'संकलन में त्रुटि',
  'Time limit exceeded':'समय सीमा पार हुई','Output too long':'आउटपुट बहुत लंबा है',
  'Runner unavailable':'रनर उपलब्ध नहीं है','Compiler startup timed out':'कंपाइलर का समय समाप्त हुआ',
  'Stopped':'रोक दिया गया','No snapshots':'कोई स्नैपशॉट नहीं','Check trace settings':'ट्रेस सेटिंग जाँचें',
  'Source required':'कोड लिखें'
}
const numeric=new RegExp('^'+numberPattern+'$')
function resultSpeech(b:Record<string,unknown>){
  if(b.kind!=='result'||typeof b.status!=='string'||typeof b.output!=='string'||b.output.length>400)return null
  const status=b.status.replace(/^Trace · /,'')
  if(!Object.hasOwn(labels,status))return null
  const hi=b.language==='Hindi'
  const values=(s:string)=>s.trim().split(/[\s,]+/).every(x=>numeric.test(x))?s.trim():(hi?'परिणाम देखें':'See the result panel')
  let text=(hi?labels[status]:status)+'. '
  const diff=/^Expected\n(.+?)\n\nOutput\n(.+)$/s.exec(b.output)
  if(diff&&status==='Output differs')text+=(hi?'अपेक्षित ':'Expected ')+values(diff[1])+(hi?'. आउटपुट ':'. Output ')+values(diff[2])
  else if(['Program finished','Trace complete','Matches your expectation'].includes(status))text+=values(b.output)
  else if(status==='Compilation error'){
    const line=/:(\d+):(\d+):/.exec(b.output)
    if(line)text+=(hi?'पंक्ति ':'Line ')+line[1]+(hi?', स्तंभ ':', column ')+line[2]
  }
  return text.length<=400?text:(hi?'लंबा आउटपुट परिणाम में देखें':'See the result panel for the full output.')
}
module.exports={validStep,resultSpeech}
