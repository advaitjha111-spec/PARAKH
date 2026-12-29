'use strict'
const assert=require('node:assert/strict')
const {judge,generateSet,tasks,hasRepair,usesTarget}=require('../web/engine')
const {contradiction}=require('../server/tutor-evidence.cjs')
let pairs=0,runs=0
for(const [i] of tasks.entries())for(const round of hasRepair(i)?[1,2]:[1]){
 const {pool,t}=generateSet(i,0,1003+i)
 for(const a of pool){
  const result=judge(i,a,usesTarget.includes(i)?t:undefined,round)
  const frames=result.bug.frames
  const check=(truth,falsehood)=>{
   assert(!contradiction(truth,a,frames,result),truth)
   assert(contradiction(falsehood,a,frames,result),falsehood)
   pairs++
  }
  runs++
  for(const [key,label] of [['expected','expected output'],['returned','actual result'],['returned','वास्तविक मान']]){
   const value=result[key],other=typeof value==='boolean'?!value:value+1
   check(label+' = '+value+'.',label+' = '+other+'.')
  }
  check('Expected: '+result.expected+'.','Expected: '+(typeof result.expected==='boolean'?!result.expected:result.expected+1)+'.')
  check('Actual: '+result.returned+'.','Actual: '+(typeof result.returned==='boolean'?!result.returned:result.returned+1)+'.')
  check('The input array has '+a.length+' elements.','The input array has '+(a.length+1)+' elements.')
  const slot=runs%a.length
  check('Input['+slot+'] = '+a[slot]+'.','Input['+slot+'] = '+(a[slot]+1)+'.')
  for(const [idx,f] of frames.entries()){
   if(f.msg==='The middle value matches the target.'){
    const other=frames.findIndex(event=>event.msg!==f.msg)
    if(other>=0)check('It found a match at step '+(idx+1)+'.','It found a match at step '+(other+1)+'.')
   }
   const entry=Object.entries(f.v).find(([,x])=>Number.isFinite(x))
   if(!entry)continue
   const [key,value]=entry
   const claim='Step '+(idx+1)+': '+key+' = '
   check(claim+value,claim+(value+1))
  }
 }
}
assert(!contradiction('If the program returned 3, the result would change.',[1],[],{returned:1}))
const frames=[{op:'compare',v:{l:0,r:2}},{op:'return',v:{}}]
assert(contradiction('Step 1: right = 1.',[],frames))
assert(!contradiction('Step 1: left = 0.',[],frames))
assert(contradiction('The code returned index 1.',[],frames,{returned:2}))
assert(!contradiction('If the code returned at step 1, what would change?',[3],frames))
assert(!contradiction('Is input[0] = 1?',[3],frames))
assert(contradiction('If input[0] = 1, consider the next step. Actual: 9.',[3],frames,{returned:2}))
assert(!contradiction('Input[0] = 1 + 2.',[3],frames))
console.log(runs,'generated runs and',pairs,'paired correct/incorrect statements checked')
