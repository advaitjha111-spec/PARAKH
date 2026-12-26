const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 const errors=[]
 try{
 for(const [width,height] of [[320,568],[360,640],[375,780],[390,844],[430,932],[1366,768]]){
  const phone=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone,reducedMotion:'no-preference'})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(4500)
  const click=sel=>phone?p.tap(sel):p.click(sel)
  await p.goto(pathToFileURL(resolve('Open-Parakh.html')).href)
  await p.evaluate(()=>document.fonts.ready)
  const pose=()=>p.evaluate(()=>[$('floatRig').getAttribute('transform'),$('labels').style.opacity,...pieces.map(el=>el.getAttribute('y'))])
  const scroll=async proportion=>{
   await p.evaluate(y=>scrollTo({top:Math.round(y*$('example').offsetHeight),behavior:'instant'}),proportion)
   await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
   return pose()
  }
  const start=await scroll(0)
  if(width===375||!phone){
   await p.waitForTimeout(1600)
   assert.deepEqual(await pose(),start)
   assert.equal(start[1],'0')
   const openingTop=()=>p.evaluate(()=>document.querySelector('.opening').getBoundingClientRect().top)
   const partial=await scroll(.18)
   assert.equal(await openingTop(),0)
   assert.notDeepEqual(partial,start)
   await p.waitForTimeout(350)
   assert.deepEqual(await pose(),partial)
   assert.notDeepEqual(await scroll(.4),partial)
   assert.equal((await scroll(.56))[1],'1')
   assert.equal(await openingTop(),0)
   await scroll(.9)
   assert(await openingTop()<0)
   assert.deepEqual(await scroll(.18),partial)
   assert.deepEqual(await scroll(0),start)
   await click('#heroSwitch')
   await p.waitForFunction(()=>scrollY>innerHeight*.75)
   await p.keyboard.press('Escape')
   await scroll(0)
  }
  await p.evaluate(()=>library())
  await p.fill('#query','zzzzzz')
  assert(await p.isDisabled('#randomBtn'))
  await p.fill('#query','maximum element')
  assert.equal(await p.evaluate(()=>matches.length),1)
  await click('#randomBtn')
  await p.waitForSelector('#desk')
  assert.equal(await p.evaluate(()=>task),1)
  await p.evaluate(()=>library())
  await p.fill('#query','binary search')
  const ids=await p.evaluate(()=>matches.slice())
  assert(ids.length>1)
  await click('#randomBtn')
  const first=await p.evaluate(()=>task)
  assert(ids.includes(first))
  await p.evaluate(()=>library())
  await click('#randomBtn')
  const second=await p.evaluate(()=>task)
  assert(second!==first&&ids.includes(second))
  if(phone){
   await p.evaluate(()=>lab(0))
   await click('#codeToggle')
   assert(await p.evaluate(()=>$('src').clientHeight>100))
   await click('#codeToggle')
   await p.fill('#values','1, invalid')
   await click('.controls button[type=submit]')
   assert((await p.textContent('#inputError')).length>0)
   await p.fill('#values','2,5,5,5,8')
   await click('.controls button[type=submit]')
   await p.waitForFunction(()=>$('report').classList.contains('fail'))
   await click('#viewRun')
   await p.waitForSelector('#analysis')
   await click('.sync button[aria-label="Previous event"]')
   await p.evaluate(()=>guide())
   await click('#guideToggle')
   await click('#gitems button:nth-child(2)')
   assert.equal(await p.getAttribute('#guideToggle','aria-expanded'),'false')
   const issues=await p.evaluate(()=>{
    const bad=[]
    function verify(page){
     if(document.documentElement.scrollWidth>innerWidth+1)bad.push([page,'page width'])
    }
    for(let i=0;i<tasks.length;i++){
     const set=generateSet(i,1,72)
     lab(i,false,evaluateGen(set).witness.array,set.t)
     for(const sel of ['#values','#goal','#viewRun','#nextAction','#forward','#gargiToggle']){
      const el=document.querySelector(sel)
      if(!el.offsetWidth)continue
      const r=el.getBoundingClientRect(),wrap=el.closest('.controls,.report,.transport,.head').getBoundingClientRect()
      if(r.right>wrap.right+1||r.left<wrap.left-1)bad.push([i,sel])
     }
     seek(frames.length-1)
     const line=$('src').querySelector('.now').getBoundingClientRect(),box=$('src').getBoundingClientRect()
     if(line.top<box.top-1||line.bottom>box.bottom+1)bad.push([i,'line'])
     verify('lab')
     results()
     verify('results')
    }
    for(const fn of [home,library,generator,guide]){fn();verify(fn.name)}
    return bad
   })
   assert.deepEqual(issues,[])
  }
  await p.close()
  console.log(width,height,'passed')
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
