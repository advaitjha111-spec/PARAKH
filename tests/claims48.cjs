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
  for(const [idx,f] of frames.entries()){
   const entry=Object.entries(f.v).find(([,x])=>Number.isFinite(x))
   if(!entry)continue
   const [key,value]=entry
   const claim='Step '+(idx+1)+': '+key+' = '
   check(claim+value,claim+(value+1))
  }
 }
}
assert(!contradiction('If the program returned 3, the result would change.',[1],[],{returned:1}))
console.log(runs,'generated runs and',pairs,'paired correct/incorrect statements checked')
