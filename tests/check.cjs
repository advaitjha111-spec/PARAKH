const {judge,tasks,generateSet,evaluateGen,parseUtterance}=require('../web/engine')
const assert=require('node:assert/strict')
const offset=Number(process.env.CASE_SEED||0)>>>0
let random=offset
function sample(){random=(1664525*random+1013904223)>>>0;return random/4294967296}
console.log('Seed offset',offset)
let checked=0,failures=0
for(let i=0;i<tasks.length;i++)for(let d=0;d<3;d++)for(let seed=0;seed<12;seed++){
 const set=generateSet(i,d,(seed+offset)>>>0)
 let result
 try{result=evaluateGen(set)}catch(e){console.log(i,d,seed,e.message);failures++;continue}
 checked+=result.checked
 assert.equal(result.samples.length,3)
 assert.equal(result.checked,[64,128,256][d])
 let r=judge(i,result.witness.array,set.t)
 assert(r.fail&&r.divergence>=0)
 for(let tr of [r.bug,r.ref])for(let f of tr.frames)assert(tr.lines[f.line]?.trim(),tasks[i])
 for(let s of result.samples)assert(!judge(i,s.array,set.t).fail)
}
console.log({checked,failures});assert.equal(failures,0)
assert.equal(judge(1,[-4,-2]).divergence,0)
assert.equal(judge(0,[2,5,5,5,8],5).returned,2)
assert(!judge(0,[2,5,5,5,8],5,2).fail)
assert(judge(0,[5,5,8],5,2).fail)
for(let args of [[0,[2,1],5],[1,[]],[1,[true]],[1,[10001]],[1,Array(21).fill(2)],[2,[2,2]],[10,[3]],[5,[1],0,2],[3,[1]]])assert.throws(()=>judge(...args))
assert.deepEqual(parseUtterance('Teen 5 dalo, target 5'),{array:[5,5,5],target:5})
assert.throws(()=>parseUtterance('999999 5 dalo'))
console.log('Round transitions, invalid inputs and speech parser passed')
const {validGen,usesTarget}=require('../web/engine')
let enumerated=0
function walk(a){
 if(a.length){
 for(let i=0;i<tasks.length;i++)for(let t of usesTarget.includes(i)?[-1,0,1,2]:[0]){
 if(!validGen(i,a,t))continue
 for(let round of require('../web/engine').hasRepair(i)?[1,2]:[1]){
 let before=a.slice(),r=judge(i,a,t,round)
 assert.equal(r.expected,r.ref.value)
 if(i===12&&round===1&&r.fail)assert(!judge(i,a,t,2).fail)
 if(r.fail)assert(r.divergence>=0)
 assert.deepEqual(a,before)
 enumerated++
 }
 }
 }
 if(a.length<5)for(let n of [-1,0,1])walk([...a,n])
}
walk([])
console.log(enumerated+' exhaustive small-domain runs')
for(let [i,t,a] of [[0,5,[2,5,5,5,8]],[1,0,[-4,-2]],[2,0,[1,2,2]],[3,10,[5]],[4,5,[5]],[5,5,[5]],[6,0,[1,2]],[7,0,[-1]],[8,0,[1,2,2,1]],[9,0,[0,0]],[10,0,[1,8,9]],[11,0,[1,1]]]){
 assert(judge(i,a,t).fail,tasks[i])
}
console.log('12 targeted regressions passed')
assert.equal(judge(0,[2,5,5,5,8],5).divergence,3)
assert.equal(judge(1,[1,3,6,2]).fail,false)
for(let i=0;i<tasks.length;i++){
 let set=generateSet(i,1,72)
 assert.throws(()=>evaluateGen(set,undefined,()=>null))
}
console.log('Shared first-match prefix and bad-reference rejection passed')

const isolated=Array.from({length:32},(_,i)=>Promise.resolve().then(()=>judge(1,[-i,-10000])))
Promise.all(isolated).then(rs=>rs.forEach((r,i)=>assert.equal(r.bug.frames[0].a[0],-i)))
assert.throws(()=>evaluateGen(generateSet(0,1,7),undefined,a=>a.indexOf(0)))
for(let i=0;i<tasks.length;i++){
 let r=judge(i,generateSet(i,1,72).pool[0],0)
 for(let tr of [r.ref,r.bug])for(let f of tr.frames)assert(f.key&&tr.lines[f.line].trim()!=='}',tasks[i])
}

assert(judge(12,[0,-1]).fail)
assert(judge(12,[-1,0],0,2).fail)
for(let k=0;k<500;k++)for(let round of [1,2])judge(12,Array.from({length:1+k%20},()=>Math.floor(20001*sample())-10000),0,round)

const pool=generateSet(1,0,1)
assert.throws(()=>evaluateGen(pool,a=>Math.max(...a)))
pool.pool[1]=pool.pool[0];assert.throws(()=>evaluateGen(pool))
const replay=require('node:child_process').execFileSync(process.execPath,['-e',"const e=require('./web/engine');console.log(JSON.stringify(e.verify(3,1,72)))"])
assert.deepEqual(JSON.parse(replay),require('../web/engine').verify(3,1,72))

assert.deepEqual(parseUtterance('माइनस दो, तीन लक्ष्य पाँच'),{array:[-2,3],target:5})
assert.throws(()=>parseUtterance('two target five target six'))
assert.throws(()=>parseUtterance('2.5 target 5'))

for(let id=0;id<tasks.length;id++){
 const g=generateSet(id,1,31),{witness}=evaluateGen(g)
 const minimal=require('../web/engine').reduceCase(id,witness.array,g.t)
 assert(judge(id,minimal,g.t).fail)
}
assert.equal(judge(1,[1,3,6,2]).fail,false)

for(const phrase of ['2,5,8, TARGET5','2,5,8. Target 5.'])assert.deepEqual(parseUtterance(phrase),{array:[2,5,8],target:5})
assert.deepEqual(parseUtterance('3 5 डालो। target 5।'),{array:[5,5,5],target:5})
