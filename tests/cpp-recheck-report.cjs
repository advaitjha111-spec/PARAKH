// Offline scoring only. No model calls or imports into the app.
const fs=require('node:fs'),assert=require('node:assert/strict')
const dir='evidence/cpp-36/',baseline='evidence/cpp-gargi-100/'
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const plan=read(baseline+'plan.json')
const answers=fs.readFileSync(dir+'answers.jsonl','utf8').trim().split('\n').map(JSON.parse)
const {misses}=read(dir+'review.json'),old=read(baseline+'review.json').misses
const {tasks}=require('../web/engine')
assert.equal(answers.length,100)
const rows=plan.flatMap((p,index)=>p.questions.map((q,i)=>{
 const r=answers[q.id-1]
 assert(r.id===q.id&&r.index===index)
 assert(misses[q.id]||(r.status===200&&r.answer))
 return {id:q.id,algorithm:tasks[p.task],kind:p.out==='timeout'?'timeout':p.kind,turn:i?'Follow-up':'Opening',status:r.status}
}))
assert.equal(new Set(rows.map(r=>r.id)).size,100)
const score=(rs,m)=>rs.filter(r=>!m[r.id]).length+'/'+rs.length
const table=k=>Object.entries(Object.groupBy(rows,r=>r[k])).map(([name,rs])=>'| '+name+' | '+score(rs,old)+' | '+score(rs,misses)+' |').join('\n')
fs.writeFileSync(dir+'report.md',[
 '# C++ Gargi · Phase 36 retest',
 '', '**'+score(rows,misses)+' first replies passed manual review** on the same 100 questions as the [baseline](../cpp-gargi-100/report.md). '+rows.filter(r=>r.status!==200).length+' failed requests counted as misses.',
 '', 'The local TypeScript endpoint called live Sarvam using the saved Clang WebAssembly reports for 52 programs. Each follow-up used the preceding exchange from this run. The new tutor uses low reasoning effort with Sarvam 105B and a shorter fallback for truncated replies. The endpoint receives no grading criteria or reference replies.',
 '', 'This is a regression test on familiar cases. It does not measure accuracy on unseen code. The guided Lab used a different question set. An earlier short pilot used a lower token limit and is excluded. No scored reply was replaced.',
 '', '[Cases](../cpp-gargi-100/plan.json) · [Replies](answers.jsonl) · [Review](review.json) · [Pilot](pilot.jsonl)',
 '', '| Group | Baseline | Retest |','|---|---:|---:|',table('algorithm'),table('kind'),table('turn'),
 '', '## Misses','', ...Object.entries(misses).map(([n,s])=>'- **'+n+'** '+s),
 '', '## Browser trace','', 'Run npm run test:sandbox to check the browser compiler. Trace instruments a temporary copy. Use braced loops in main for automatic snapshots or put a // watch: x, best comment after a completed statement with initialized values. Watch comments replace automatic selection. The timeline shows up to 100 snapshots, 10 variables per snapshot and 16 elements per array. Complex C++ syntax may need manual watches. Always use Run test for the original program.',''
].join('\n'))
