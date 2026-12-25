const assert=require('node:assert/strict')
const {tasks,judge,generateSet,usesTarget}=require('../web/engine')
const {evidence,contradiction}=require('../server/tutor-evidence.cjs')
let checked=0
for(let task=0;task<tasks.length;task++)for(let level=0;level<=2;level++){
 const {pool,t}=generateSet(task,level,491+task)
 const target=usesTarget.includes(task)?t:undefined
 for(const a of pool){
  const {bug,expected,returned}=judge(task,a,target)
  const events=bug.frames.map((f,i)=>({step:i+1,state:f.v,note:f.msg}))
  const d=evidence(task,a,target,events,expected,returned)
  assert.equal(d.positions.reduce((sum,g)=>sum+g.count,0),a.length)
  for(const group of d.positions)for(const i of group.indices)assert.equal(a[i],group.value)
  if(task===0||task===4){
   assert.equal(d.target.indices.at(task===0?0:-1)??-1,expected)
   for(const {index,value} of d.probes)assert.equal(value,a[index])
  }
  if(task===1)assert.equal(d.hi,expected)
  if(task===2)assert.equal(d.distinctDescending[1],expected)
  if(task===3){
   assert.equal(d.validPairCount>0,expected)
   for(const [i,j] of d.exampleIndexPairs){assert(i<j);assert.equal(a[i]+a[j],target)}
  }
  if(task===5){assert.equal(d.counted.length,returned);assert.equal(d.target.count,expected)}
  if(task===6)assert.equal(d.middleIndices.reduce((s,i)=>s+d.sorted[i],0)/d.middleIndices.length,expected)
  if(task===7||task===8){
   assert.equal(d.intervals.best,expected)
   for(const r of d.intervals.optimalRanges){
    const section=a.slice(r.start,r.end+1)
    assert.equal(task===7?section.reduce((s,n)=>s+n,0):new Set(section).size,expected)
   }
  }
  if(task===9){
   assert.equal(d.intervals.count,expected)
   assert.equal(d.intervals.endingCounts.reduce((s,n)=>s+n,0),expected)
  }
  if(task===10)assert.equal(Math.min(...d.adjacentGaps),expected)
  if(task===11)assert.equal(a.length-d.minimumDeletions,expected)
  if(task===12)assert.equal(d.negatives[0]??-1,expected)
  checked++
 }
}
assert(contradiction('-9 is higher than -4.',[]))
assert(!contradiction('7 is higher than -4.',[]))
assert(contradiction('The element at index 2 is 6.',[6,2,1]))
assert(!contradiction('The value at index 0 is -3.',[-3]))
console.log('Verified tutor evidence on',checked,'generated runs')
