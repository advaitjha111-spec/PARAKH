// Offline report. Manual review is a separate input, never read by the app or benchmark.
const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const dir='evidence/cpp-gargi-100/'
const read=f=>fs.readFileSync(dir+f,'utf8')
const plan=JSON.parse(read('plan.json')),hash=crypto.createHash('sha256').update(read('plan.json')).digest('hex')
const raw=read('answers.jsonl').trim().split('\n').map(JSON.parse)
const {tasks}=require('../web/engine')
const {misses,notes}=JSON.parse(read('review.json'))
const rows=plan.flatMap((r,index)=>r.questions.map((q,i)=>{
 const entry=raw.find(x=>x.id===q.id)
 assert(entry&&entry.hash===hash&&entry.index===index)
 const reason=misses[q.id]||''
 assert(reason||entry.status===200&&entry.answer)
 return {...q,...entry,reason,task:tasks[r.task],category:r.out==='timeout'?'timeout':r.kind,followup:i>0,comment:notes[q.id]||''}
}))
assert.equal(raw.length,100)
assert.equal(rows.length,100)
assert.equal(Object.keys(misses).length,rows.filter(x=>x.reason).length)
const tally=rs=>rs.filter(x=>!x.reason).length+'/'+rs.length
const summary=key=>Object.entries(Object.groupBy(rows,r=>r[key])).map(([k,v])=>'| '+k+' | '+tally(v)+' |').join('\n')
const score=tally(rows)
const md=`# C++ playground · Gargi live evaluation

**${score} first answers passed manual review.** The target was strictly above 90. No answer was regenerated for scoring. HTTP 200 means an answer arrived, not that its explanation was correct.

[Questions, source and criteria](plan.json) · [First answers and browser output](answers.jsonl) · [Grading notes](review.json) · [Offline review viewer](review.html)

All 52 C++17 programs were run in Chrome with Clang WebAssembly. For each algorithm the set includes a mismatch, a passing edge case, a compilation failure and a runtime error or timeout. The test asked questions through the playground's Ask Gargi dialog. Only the student-facing fields went to the tutor. The expected grading criteria stayed in the test harness. Each program starts a fresh conversation. Follow-ups share the previous exchange and are correlated.

The first eight questions ran on Render. The rest ran through a local copy of the same release with live Sarvam credentials to preserve the public demo's daily provider allocation. The split is by algorithm, so the two environments cannot be compared for accuracy. This is a text test, independent of voice recognition and program output accuracy. The implementer graded this purpose-built sample. It is not an independent estimate of general accuracy.

- Release: e9c2dea. Plan and rubric frozen in b4b9504.
- Unique questions after case, space and punctuation normalization: 100. No exact matches against 700 distinct earlier prompts. Concepts may recur.
- Service responses: ${raw.filter(x=>x.status===200).length}/100 HTTP 200. Accuracy among those responses: ${tally(rows.filter(x=>x.status===200))}.
- Median response time: ${(raw.map(r=>r.ms).sort((a,b)=>a-b)[49]/1000).toFixed(2)} s, excluding compilation and rate pacing.

| Group | Passed |
|---|---:|
${summary('category')}
${summary('language')}
${summary('site')}
| First question | ${tally(rows.filter(x=>!x.followup))} |
| Follow-up | ${tally(rows.filter(x=>x.followup))} |

| Algorithm | Passed |
|---|---:|
${summary('task')}

## Every miss

${rows.filter(x=>x.reason).map(x=>'- **'+x.id+'** '+x.reason).join('\n')}

## Method

${read('rubric.md')}
`
fs.writeFileSync(dir+'report.md',md)
console.log(md.split('## Every miss')[0].slice(-720))

const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const card=r=>`<details data-grade="${r.reason?'miss':'pass'}"><summary><b>${r.reason?'Miss':'Pass'}</b> #${r.id} · ${esc(r.task)} · ${r.category}<p>${esc(r.question)}</p></summary>
<div><h3>First reply</h3><p>${esc(r.answer||r.error)}</p><h3>Criterion</h3><p>${esc(r.criterion)}</p><strong>${esc(r.reason||r.comment)}</strong>
<pre>${esc(plan[r.index].source)}</pre><p>Input · ${esc(plan[r.index].input||'empty')} · Prediction · ${esc(plan[r.index].goal||'none')}</p><pre>${esc(r.state+'\n'+r.result)}</pre><small>${r.site} · ${r.language} · HTTP ${r.status} · ${r.ms} ms</small></div></details>`
fs.writeFileSync(dir+'review.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PARAKH · C++ review</title>
<style>body{max-width:840px;margin:5vh auto;padding:0 5%;background:#181818;color:#f5f1e8;font:17px/1.5 system-ui}h1{font-size:clamp(28px,5vw,50px);letter-spacing:-.05em}small,summary{color:#ccc}summary{cursor:pointer;padding:15px 0}summary p{color:white;margin:8px 0}details{border-top:1px solid #555}b{color:#83dca9;margin-right:1em}strong,h3,[data-grade=miss] b{color:#ff895b}div,pre{padding:15px;background:#242424;overflow-wrap:anywhere}pre{background:#111;white-space:pre-wrap}input,select{font:inherit;padding:10px;margin:0 6px 20px 0;max-width:100%;box-sizing:border-box;border-radius:8px}</style>
<small>PARAKH / C++ PLAYGROUND</small><h1>${score} answers passed</h1><p>13 algorithms · 52 programs · First replies only. Open any question to compare the answer with the code and the actual browser result.</p>
<input aria-label="Search" placeholder="Search questions and code"><select aria-label="Grade"><option value="">All answers</option><option value="miss">Misses</option><option value="pass">Passes</option></select>
${rows.map(card).join('')}
<script>const search=document.querySelector('input'),grade=document.querySelector('select');search.oninput=grade.onchange=()=>{for(const d of document.querySelectorAll('details'))d.hidden=Boolean(grade.value&&d.dataset.grade!==grade.value)||!d.textContent.toLowerCase().includes(search.value.toLowerCase())}</script></html>`)
