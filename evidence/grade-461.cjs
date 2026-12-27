const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const digest=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const root=__dirname
function grade(dir){
 const file=name=>path.join(root,dir,name)
 const plan=JSON.parse(fs.readFileSync(file('plan.json')))
 const hash=digest(file('plan.json'))
 const replies=fs.readFileSync(file('local.jsonl'),'utf8').trim().split('\n').map(JSON.parse)
 const issues=JSON.parse(fs.readFileSync(file('issues.json')))
 assert.equal(plan.length,100)
 assert.equal(replies.length,100)
 assert.equal(new Set(replies.map(a=>a.id)).size,100)
 assert.equal(new Set(plan.map(a=>a.task)).size,13)
 const rows=plan.map(q=>{
  const r=replies.find(x=>x.id===q.id)
  assert.equal(r.hash,hash)
  const grade=r.status!==200?'error':r.guarded?r.review||'guarded':issues[q.id]?'incorrect':'correct'
  assert(!issues[q.id]||grade==='incorrect')
  return {...q,...r,grade,comment:issues[q.id]||''}
 })
 fs.writeFileSync(file('graded.json'),JSON.stringify(rows,null,2)+'\n')
 const counts=group=>{
  const good=group.filter(r=>r.grade==='correct').length
  const bad=group.filter(r=>r.grade==='incorrect').length
  return [group.length,good,bad,group.length-good-bad]
 }
 console.log(dir,counts(rows))
 const by=k=>[...new Set(rows.map(r=>r[k]))].map(name=>[name,...counts(rows.filter(x=>x[k]===name))].join(' | ')).join('\n')
 const table=k=>'Group | Total | Correct | Incorrect | No answer\n---|---:|---:|---:|---:\n'+by(k)
 return {rows,table,counts,hash}
}
const a=grade('cpp461'),b=grade('cpp462')
assert.equal(new Set([...a.rows,...b.rows].map(r=>r.question)).size,200)
const render=(run,name,folder)=>{
 const [total,good,bad,missing]=run.counts(run.rows)
 return '## '+name+'\n\n**'+good+'/'+total+' correct**. '+bad+' incorrect explanations reached the student and '+missing+' questions had no usable answer. Accuracy among delivered explanations was '+(100*good/(good+bad)).toFixed(1)+'%.\n\n'+run.table('kind')+'\n\n'+run.table('task')+'\n\n'+run.table('review')+'\n\n[Questions, outputs, replies and grading notes]('+folder+'/graded.json)\n\nPlan SHA-256: `'+run.hash+'`'
}
const report=[
 '# Phase 46.1 · Live C++ evaluation',
 'Each run used a local PARAKH server, Chrome, Clang WASM and real Sarvam API calls. Render smoke tests are separate and do not contribute to these scores. All programs and questions were synthetic. There were 200 distinct English question strings. Each set reused short programs for related questions and follow-ups. Some prompts share a format. The answer keys were kept out of model requests.',
 'Each question counted once. A correct answer had to address the question without material factual errors in its explanation or suggested edits. A correct number with faulty reasoning failed. Withheld replies, unavailable reviews and errors counted as misses. The grading reflects a manual assessment by the coding assistant, without independent human adjudication. The script aggregates those decisions. The two sets have different questions, so the gap does not isolate the effect of changing models.',
 'Each set contains 65 reasoning questions, nine output mismatches, 13 compiler errors and 13 intentional nonzero exits. This tests early returns, not every type of runtime failure. The results do not measure arbitrary C++ correctness or spoken and translated answers.',
 render(a,'First run · 105B draft, DeepSeek review and Gemma correction check','cpp461'),
 render(b,'Second run · GLM Flash draft, DeepSeek review and Gemma correction check','cpp462'),
 'Run `node evidence/grade-461.cjs` to reproduce the tables from the saved replies and review decisions. The scripts with `--live` call paid services. A saved run skips completed IDs. The original release of the first run was 0b2c3e8.'
].join('\n\n')
fs.writeFileSync(path.join(root,'phase-46-1.md'),report+'\n')
