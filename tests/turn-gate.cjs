const assert=require('node:assert/strict')
const {turnGate}=require('../server/turn-gate.cts')
let time=0
const delivered=[]
const gate=turnGate(p=>delivered.push(p),()=>time)
const voice=Buffer.alloc(1280,12),quiet=Buffer.alloc(1280)
const user={event:'caption',who:'You',text:'I noticed'}
const answer={event:'caption',who:'Gargi',text:'A mismatch?'}
const interrupted={event:'interrupt'}
gate.receive({event:'ready'})
gate.receive(voice)
assert.equal(delivered.length,2)
delivered.length=0
function speak(){
 gate.microphone(voice)
 time+=40
 gate.microphone(voice)
}
speak()
time+=780
gate.receive(user)
gate.receive(answer)
gate.receive(voice)
assert.equal(delivered.length,0)
speak()
gate.receive(interrupted)
assert.deepEqual(delivered,[interrupted])
time+=400
gate.receive(user)
const full={...user,text:'I noticed a mismatch.'}
gate.receive(full)
gate.receive(answer)
gate.receive(voice)
time+=700
gate.microphone(quiet)
assert.equal(delivered.length,1)
time+=100
gate.microphone(quiet)
assert.deepEqual(delivered,[interrupted,full,answer,voice])
speak()
gate.receive(user)
gate.clear()
time+=2000
gate.microphone(quiet)
assert.equal(delivered.length,4)
console.log('Thinking pauses, interruptions, replacement captions and cleanup passed')
