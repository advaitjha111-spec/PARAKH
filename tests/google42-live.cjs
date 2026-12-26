// Loads the official Google button in a clean browser. No Google account is selected.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
assert(process.argv.includes('--live')&&process.env.GOOGLE_CLIENT_ID&&process.env.DATABASE_URL)
const app=require('../server/main.cts').create({dbFile:':memory:',key:'',accounts:{
 clientId:process.env.GOOGLE_CLIENT_ID,url:process.env.DATABASE_URL
}})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  await new Promise((ok,fail)=>app.once('error',fail).listen(4173,'::1',ok))
  const p=await browser.newPage()
  const google=[]
  p.on('request',r=>{if(r.url().startsWith('https://accounts.google.com/'))google.push(r)})
  p.setDefaultTimeout(15000)
  await p.goto('http://localhost:4173/lab')
  await p.waitForSelector('#continueGuest')
  await p.waitForTimeout(600)
  assert.equal(google.length,0)
  const client=p.waitForResponse(r=>r.url()==='https://accounts.google.com/gsi/client')
  await p.getByRole('button',{name:'Sign in with Google',exact:true}).click()
  assert.equal((await client).status(),200)
  await p.waitForSelector('.googleSlot iframe')
  console.log('Google SDK loaded only after click. Official button iframe visible.')
  await p.click('#continueGuest')
  await p.waitForSelector('#desk')
  console.log('Guest access still available')
 }finally{await browser.close();app.close()}
})().catch(e=>{console.error(e.name,e.code||'',e.stack.split('\n').filter(l=>l.includes('google42-live')).slice(0,3));process.exitCode=1})
