// Independent witnesses for the *current* input. The engine caps it at 20 entries.
// Never interpret the learner's text as an expression or run it as code.
const {tasks,normalizeDigits}=require('../web/engine')
function positions(a){
 const groups=new Map()
 a.forEach((v,i)=>{
  if(!groups.has(v))groups.set(v,[])
  groups.get(v).push(i)
 })
 return [...groups].map(([value,indices])=>({value,indices,count:indices.length}))
}
function intervals(a,task,target){
 const ranges=[]
 for(let start=0;start<a.length;start++){
  let sum=0
  const seen=new Set()
  for(let end=start;end<a.length;end++){
   sum+=a[end]
   seen.add(a[end])
   const length=end-start+1
   if(task==='Subarray sum count'&&sum!==target)continue
   if(task==='Longest distinct window'&&seen.size!==length)break
   ranges.push({start,end,sum,length})
  }
 }
 if(task==='Subarray sum count'){
  const endingCounts=a.map((_,i)=>ranges.filter(r=>r.end===i).length)
  const startingCounts=a.map((_,i)=>ranges.filter(r=>r.start===i).length)
  const prefix=[0]
  for(const x of a)prefix.push(prefix.at(-1)+x)
  return {count:ranges.length,startingCounts,endingCounts,prefixIncludingEmpty:prefix,qualifyingRanges:ranges.length<=20?ranges.map(r=>[r.start,r.end]):undefined}
 }
 const metric=task==='Maximum subarray'?'sum':'length'
 const best=Math.max(...ranges.map(r=>r[metric]))
 const winners=ranges.filter(r=>r[metric]===best)
 return {best,optimalCount:winners.length,optimalRanges:winners.slice(0,20)}
}
function evidence(task,array,target,events,expected,returned){
 const name=tasks[task],sorted=array.slice().sort((x,y)=>x-y)
 const groups=positions(array),lo=sorted[0],hi=sorted.at(-1)
 const data={byIndex:array.map((value,index)=>({index,value})),traceLength:events.length,returnedIsInput:array.includes(returned),returnedAtIndices:groups.find(g=>g.value===returned)?.indices||[],
  expectedAtIndices:groups.find(g=>g.value===expected)?.indices||[],length:array.length,lo,hi,spread:hi-lo,positions:groups,
  finalState:events.at(-1).state,distinctCount:groups.length,
  sum:array.reduce((x,y)=>x+y,0),strictlyDecreasing:array.every((x,i)=>!i||x<array[i-1])}
 if(typeof expected==='number'&&typeof returned==='number'){
  data.outputComparison={expected,returned,larger:expected===returned?'equal':expected>returned?'expected':'returned',difference:Math.abs(expected-returned)}
 }
 if(target!==undefined){
  const indices=groups.find(g=>g.value===target)?.indices||[]
  data.target={indices,count:indices.length,relativeToRange:target<lo?'below':target>hi?'above':'within'}
 }
 if(['First occurrence','Last occurrence'].includes(name)){
  data.probes=events.filter(e=>Number.isInteger(e.state.mid)&&/^(Inspect|Check index)/.test(e.note)).map(e=>({step:e.step,index:e.state.mid,value:array[e.state.mid]}))
 }
 if(data.probes){
  data.probes.forEach((p,i)=>{p.probeNumber=i+1})
  data.probeCount=data.probes.length
  data.target.greaterCount=array.filter(v=>v>target).length
  data.target.smallerCount=array.filter(v=>v<target).length
  data.target.insertionIndex=array.filter(x=>x<target).length
 }
 if(name==='Count matches'||name==='First negative'){
  data.visited=[...new Set(events.map(e=>e.state.i).filter(Number.isInteger))]
  data.unvisited=array.flatMap((_,i)=>data.visited.includes(i)?[]:[i])
  if(name==='Count matches')data.counted=data.visited.filter(i=>array[i]===target)
  else data.negatives=array.flatMap((v,i)=>v<0?[i]:[])
 }
 if(name==='Two sum'){
  const pairs=[]
  array.forEach((x,i)=>array.forEach((y,j)=>{if(i<j&&x+y===target)pairs.push([i,j])}))
  const unique=new Set(pairs.map(([i,j])=>JSON.stringify([array[i],array[j]].sort((a,b)=>a-b))))
  data.distinctValuePairs=[...unique].map(s=>JSON.parse(s))
  data.distinctValuePairCount=unique.size
  data.validPairCount=pairs.length
  data.exampleIndexPairs=pairs.slice(0,8)
  data.complements=array.map((value,i)=>({index:i,needed:target-value,partners:array.flatMap((y,j)=>j!==i&&y+value===target?[j]:[])}))
 }
 if(['Second largest','Median value','Closest pair'].includes(name)){
  data.sorted=sorted
  data.middleValues=sorted.slice(Math.floor((sorted.length-1)/2),Math.floor(sorted.length/2)+1)
  data.distinctDescending=[...new Set(sorted)].reverse()
  data.adjacentGaps=sorted.slice(1).map((v,i)=>v-sorted[i])
  data.sortedEntries=array.map((value,index)=>({value,index})).sort((a,b)=>a.value-b.value)
  if(name==='Closest pair'){
   data.gapPairs=data.adjacentGaps.map((gap,i)=>{
    const pair=data.sortedEntries.slice(i,i+2)
    return {gap,values:pair.map(e=>e.value),originalIndices:pair.map(e=>e.index).sort((x,y)=>x-y)}
   })
   data.minimumGapPairs=data.gapPairs.filter(pair=>pair.gap===expected)
  }
  data.middleIndices=[...new Set([Math.floor((sorted.length-1)/2),Math.floor(sorted.length/2)])]
 }
 if(['Maximum subarray','Subarray sum count','Longest distinct window'].includes(name)){
  data.intervals=intervals(array,name,target)
  for(const range of data.intervals.optimalRanges||[])range.values=array.slice(range.start,range.end+1)
  if(name==='Longest distinct window'){
   const {l,r}=events.at(-1).state
   data.finalWindow={l,r,values:array.slice(l,r+1),duplicates:positions(array.slice(l,r+1)).filter(g=>g.count>1).map(g=>g.value)}
  }
 }
 if(name==='Increasing subsequence'){
  // A tails snapshot is a search aid, not necessarily a subsequence.
  const tails=value=>!value||value==='∅'?[]:String(value).split(',').map(Number)
  data.tailWrites=events.flatMap((event,i)=>{
   if(!i||typeof event.state.tails!=='string'||event.state.m!==undefined||event.operation==='return')return []
   const before=tails(events[i-1].state.tails),after=tails(event.state.tails)
   const index=after.findIndex((x,j)=>x!==before[j])
   if(index<0)return []
   return [{step:event.step,index,value:after[index],operation:after.length>before.length?'append':'replace',before,after}]
  })
  const dp=array.map(()=>1)
  for(let j=0;j<array.length;j++)for(let i=0;i<j;i++)if(array[i]<array[j])dp[j]=Math.max(dp[j],dp[i]+1)
  data.increasingPairCount=array.reduce((n,v,i)=>n+array.slice(i+1).filter(w=>w>v).length,0)
  const indices=[]
  let remaining=Math.max(...dp)
  for(let i=array.length-1;i>=0;i--)if(dp[i]===remaining&&(!indices.length||array[i]<array[indices[0]])){indices.unshift(i);remaining--}
  data.exampleStrictSubsequence={indices,values:indices.map(i=>array[i])}
  data.strictLengthsEndingAtIndex=dp
  data.minimumDeletions=array.length-Math.max(...dp)
 }
 return data
}

// Reject arithmetic or index claims that contradict the input, regardless of the reviewer.
function contradiction(text,array,frames,outcome){
 // Compare direct claims to the run. Leave counterfactuals and quoted alternatives to semantic review.
 const normalized=normalizeDigits(text.replace(/\x60|\*\*/g,'')).replaceAll('−','-')
 // Keep questions and alternatives for semantic review. Narrow the scope so a
 // hypothetical in one sentence cannot suppress a separate factual check.
 const statements=normalized.split(/(?<=[.!?।;])\s+/u).filter(clause=>!(/\b(?:if|would|could|suppose|imagine|instead|unless|hypothetical|agar|should|might|not|never)\b|अगर|यदि|नहीं|[?？]$/iu.test(clause)))
 for(const clause of statements){
  if(outcome){
   if(typeof outcome.expected==='number'&&typeof outcome.returned==='number'){
    for(const [,direction,amount] of clause.matchAll(/\b(?:actual (?:result|output|value)|returned (?:result|output|value)|the output)\s+(?:is|was)\s+(smaller|lower|higher|larger|greater)\s+by\s+(\d+(?:\.\d+)?)(?![\w%]|\.\d|\s*(?:percent|than))/gi)){
     const sign=/smaller|lower/i.test(direction)?-1:1
     if(outcome.returned-outcome.expected!==sign*Number(amount))
      return 'Subtract the expected value from the returned value to verify the size and direction of the difference.'
    }
   }
   const claim=/(?:\b(expected|actual|returned)(?:\s+(?:output|answer|result|value|index)|(?=\s*[:=]))|\b(?:the\s+)?(?:program|code|algorithm|function)\s+return(?:s|ed)(?:\s+(?:index|value))?|(?:अपेक्षित|वास्तविक)\s+(?:परिणाम|मान))\s*(?:is|was|है|:|=)?\s*(true|false|-?\d+(?:\.\d+)?)(?![\w]|\.\d|\s*[+*/×-])/giu
   for(const [phrase,kind,value] of clause.matchAll(claim)){
    const expected=kind?.toLowerCase()==='expected'||phrase.startsWith('अपेक्षित')
    const parsed=/true|false/i.test(value)?value.toLowerCase()==='true':Number(value)
    if(parsed!==(expected?outcome.expected:outcome.returned))return 'Check the expected and actual outputs in this run.'
   }
  }
  // A value visible at a step may have changed earlier. Verify explicit movement claims.
  if(frames)for(const [,step,key,value] of clause.matchAll(/\bstep\s*#?(\d+)\s*[:,]?\s*(?:the\s+)?(?:(?:left|right)\s+(?:boundary|pointer)\s+)?([a-z_]\w*)\s+(?:(?:was|is)\s+)?(?:set|moved|changed|updated|advanced|increased|decreased)\s+to\s+(-?\d+(?:\.\d+)?)(?!\w|\.\d|\s*[+*/×-])/gi)){
   const state=frames[Number(step)-1]?.v
   const prior=frames[Number(step)-2]?.v
   if(!state)return 'The cited step is outside this trace.'
   if(!Object.hasOwn(state,key)||typeof state[key]!=='number')continue
   if(state[key]!==Number(value)||prior?.[key]===state[key])
    return 'Only describe a recorded change between consecutive states. If the value persisted, describe its value without claiming it moved at this step.'
  }
  if(frames)for(const [,step,name,value] of clause.matchAll(/(?:\bstep|चरण)\s*#?(\d+)\s*(?:[:,]|पर|pe|par)?\s*([a-z_]\w*)\s*(?:=|was|is|है)\s*(-?\d+(?:\.\d+)?)(?!\w|\.\d|\s*[+*/×-])/giu)){
   const frame=frames[Number(step)-1]
   const alias=({left:'l',right:'r',l:'left',r:'right'})[name]
   const state=frame?.v||{}
   const recorded=Object.hasOwn(state,name)?state[name]:alias&&Object.hasOwn(state,alias)?state[alias]:undefined
   if(!frame||typeof recorded==='number'&&recorded!==Number(value))
    return 'Check the named variable against the recorded step.'
  }
 }
 // Match a claimed return to the actual return event, not the comparison that triggered it.
 if(frames?.length){
  // Distinguish an explicit match event from inspecting a candidate or returning.
  // Only check traces that actually label a target match.
  const matches=new Set()
  frames.forEach((f,i)=>{
   if(/\bmatches the target\b/i.test(f.msg||''))matches.add(i+1)
  })
  if(matches.size)for(const clause of statements){
   for(const [,n] of clause.matchAll(/\b(?:finds?|found|finding|sees?|saw)\s+(?:a|the)\s+match\s+(?:at|on|in)\s+step\s*#?(\d+)\b/gi)){
    if(!matches.has(Number(n)))return 'The trace records the target match at a different step. Omit the step number and explain the comparison.'
   }
  }
  const claims=[
   /\breturn(?:ed|s|ing)?\b[^.!?;,\n]{0,42}?\b(?:at|on|in)\s+step\s*#?(\d+)\b/gi,
   /\bstep\s*#?(\d+)\s*[:,]?\s*(?:(?:the\s+)?(?:algorithm|code|program|function|search|it)\s+)?return(?:s|ed)?\b/gi
  ]
  for(const clause of statements)for(const pattern of claims)for(const [,n] of clause.matchAll(pattern)){
   if(frames[Number(n)-1]?.op!=='return')
    return 'The return is recorded at step '+frames.length+'. Distinguish it from earlier comparisons. Omit step numbers unless requested.'
  }
 }
 const clean=normalized
 // Validate explicit arithmetic identities without interpreting model text as code.
 for(const [,a,op,b,c] of clean.matchAll(/(?<![\d.])(?<![+*/()×\-\d]\s*)(-?\d+(?:\.\d+)?)\s*([+*×÷\/-])\s*(-?\d+(?:\.\d+)?)\s*=\s*(-?\d+(?:\.\d+)?)(?!\d|\.\d|[\s]*[+*/×-])/gu)){
  const result=op==='+'?Number(a)+Number(b):op==='-'?Number(a)-Number(b):
   op==='/'||op==='÷'?Number(a)/Number(b):Number(a)*Number(b)
  if(!Number.isFinite(result))return 'This operation has no finite result.'
  if(Math.abs(result-Number(c))>Number.EPSILON*Math.max(1,Math.abs(result),Math.abs(Number(c)))*4)return 'The numeric equation does not balance. Recompute it.'
 }
 for(const [,x,op,y] of clean.matchAll(/(-?\d+(?:\.\d+)?)\s*(?:is\s+)?(greater than|higher than|larger than|less than|smaller than|lower than|>|<)\s*(-?\d+(?:\.\d+)?)(?!\d|\.\d)/gi)){
  if(/^(greater|higher|larger|>)/i.test(op)?+x<=+y:+x>=+y)return 'The comparison has the wrong direction.'
 }
 for(const clause of statements){
  // Only check literal input positions. Do not confuse an edited working
  // array, a prefix table or another named array with the original input.
  for(const [,length] of clause.matchAll(/\b(?:input array|original array)\s+(?:has|contains)\s+(\d+)\s+(?:elements|values|numbers)\b/gi)){
   if(Number(length)!==array.length)return 'Check the length of the input array.'
  }
  const items=/\b(?:after sorting|sorted (?:array|order|list))\b|क्रमबद्ध/u.test(clause.toLowerCase())?
   [...array].sort((a,b)=>a-b):array
  for(const pattern of [
   /(?:array|element|value) at index (\d+) (?:is|was|holds|contains) (-?\d+(?:\.\d+)?)(?!\d|\.\d|\s*[+*/×-])/gi,
   /\b(?:input(?: array)?|original array)\s*\[(\d+)\]\s*(?:is|was|=(?!=))\s*(-?\d+(?:\.\d+)?)(?!\d|\.\d|\s*[+*/×-])/gi,
   /(?:इंडेक्स|सूचकांक|index)\s*(\d+)\s*(?:पर|pe|par)\s*(?:(?:मान|मूल्य|value)\s*)?(-?\d+(?:\.\d+)?)(?!\d|\.\d)/giu,
  ])for(const [,index,value] of clause.matchAll(pattern)){
   if(items[+index]!==+value)return 'Check the zero-based position, order and recorded value.'
  }
 }
}
// These summaries use only observed inputs, measured results and trace state.
function summary(data,events,question,language){
 if(!data)return
 const choose=(en,hi,mixed)=>({English:en,Hindi:hi,Hinglish:mixed})[language]
 const parts=[]
 const last=events.at(-1).state
 const asked=new Set(question.match(/[a-zA-Z_]+/g)||[])
 const relevant=Object.keys(last).filter(key=>asked.has(key))
 if(relevant.length)parts.push(choose('Final state ','अंतिम स्थिति ','Final state ')+relevant.map(k=>k+' = '+last[k]).join(', '))
 if(data.intervals?.endingCounts){
  const totals=data.intervals.endingCounts
  parts.push(choose('Valid intervals by ending index ','हर अंत इंडेक्स पर सही गिनती ','Har ending index par valid count ')+totals.map((n,i)=>i+' → '+n).join(', '))
  const updates=events.filter(e=>e.state.i!==undefined&&e.note.startsWith('Look for a prefix'))
  const i=updates.findIndex(e=>e.state.total!==totals.slice(0,e.state.i+1).reduce((x,y)=>x+y,0))
  if(i>=0&&data.outputComparison?.difference)parts.push(choose('First mismatch at index ','पहला अंतर इंडेक्स ','Pehla mismatch index ')+updates[i].state.i)
 }
 if(data.sorted&&!/middle|central|median|बीच/i.test(question)){
  parts.push(choose('Sorted values ','क्रम में मान ','Sorted values ')+data.sorted.join(', '))
  if(data.adjacentGaps.length)parts.push(choose('Adjacent gaps ','पास के मानों का अंतर ','Adjacent gaps ')+data.adjacentGaps.join(', '))
 }
 if('best' in last&&!data.intervals){
  const history=events.filter(e=>e.state.i!==undefined&&e.step!==events.length)
  if(history.length<=8)parts.push(choose('Input → best ','मान → best ','Input → best ')+history.map(e=>data.positions.find(g=>g.indices.includes(e.state.i))?.value+' → '+e.state.best).join(', '))
 }
 if('found' in last&&!relevant.includes('found'))parts.push('found = '+last.found)
 if(data.validPairCount!==undefined){
  parts.push(choose('Distinct index pairs ','अलग इंडेक्स वाले जोड़े ','Alag index pairs ')+data.validPairCount)
  if(data.exampleIndexPairs.length)parts.push(JSON.stringify(data.exampleIndexPairs))
 }
 if(data.counted){
  const n=data.target.count,c=data.counted.length
  parts.push(choose('Matches in input '+n+' of '+data.length+'. Counted '+c,
   'कुल मिलान '+n+'। गिने गए '+c,'Input mein '+n+' matches, count hua '+c))
  if(c)parts.push(choose('Counted indices ','गिने गए इंडेक्स ','Count hue indices ')+data.counted.join(', '))
 }
 if(data.intervals?.optimalRanges){
  const {best,optimalRanges,optimalCount}=data.intervals
  const ranges=optimalRanges.slice(0,4).map(r=>'['+r.start+', '+r.end+']').join(', ')
  parts.push(choose('Best result ','सर्वश्रेष्ठ परिणाम ','Best result ')+best+' · '+optimalCount+
   choose(' optimal ranges ',' सर्वोत्तम सीमाएँ ',' best ranges ')+ranges)
 }
 if(data.sorted&&data.middleIndices&&/middle|central|median|बीच/i.test(question)){
  parts.push(choose('Sorted middle positions ','क्रम में बीच के इंडेक्स ','Sorted middle indices ')+data.middleIndices.join(', ')+
    ' → '+data.middleIndices.map(i=>data.sorted[i]).join(', '))
 }
 if(data.probes){
  const trace=data.probes.map(x=>x.index).join(' → ')
  if(trace)parts.push(choose('Inspected indices ','जाँचे गए इंडेक्स ','Check hue indices ')+trace)
  parts.push(choose('Target matches ','लक्ष्य से मिलान ','Target matches ')+data.target.count)
 }
 if(!parts.length&&data.positions.length<=6){
  const counts=data.positions.map(g=>g.value+' × '+g.count).join(', ')
  parts.push(choose('Value × frequency','मान × गिनती','Value × count')+' — '+counts)
 }
 if(!parts.length||parts.join(' ').length>600)return
 return parts.join('. ')+'.'
}
module.exports={evidence,contradiction,summary}
