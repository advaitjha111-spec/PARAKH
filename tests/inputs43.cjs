const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {parseUtterance,integerParts,normalizeDigits}=require('../web/engine')
const {parseFields}=require('../server/worksheet.cts')
const {translate}=require('../server/mayura.cts')
const app=require('../server/main.cts').create({dbFile:':memory:',key:'fixture',request:async()=>{throw Error('No live provider expected')}})
;(async()=>{
 for(const [phrase,array,target=null] of [
  ['fourteen fifteen sixteen nineteen',[14,15,16,19]],
  ['minus twenty-one comma ninety nine target minus three',[-21,99],-3],
  ['minus fourteen, comma, zero, comma, twenty one, target, zero.',[-14,0,21],0],
  ['दो, कॉमा, तीन लक्ष्य, तीन',[2,3],3],
  ['5 do baar',[5,5]],['teen minus five dalo',[-5,-5,-5]],
  ['− ९ तीन बार लक्ष्य −९',[-9,-9,-9],-9],
  ['negative eleven two times',[-11,-11]],
  ['माइनस चार, ०, ५ टारगेट पाँच',[-4,0,5],5],
  ['8 8 −1 target: 8',[8,8,-1],8]
 ])assert.deepEqual(parseUtterance(phrase),{array,target},phrase)
 for(let n=1;n<=20;n++){
  const value=n*n-231
  for(const phrase of [value+' '+n+' times',n+' '+value+' dalo'])
   assert.deepEqual(parseUtterance(phrase).array,Array(n).fill(value))
 }
 for(const bad of ['','minor','teenager','1.5','1,,2','- -3','1 target','target 2','minus','2 21 baar','0 5 dalo','10001','2 target −10001','two target 3 target 4'])assert.throws(()=>parseUtterance(bad),bad)
 for(const start of [0x966,0x9e6,0xa66,0xae6,0xb66,0xbe6,0xc66,0xce6,0xd66]){
  const digits=Array.from({length:10},(_,i)=>String.fromCharCode(start+i)).join('')
  assert.equal(normalizeDigits(digits),'0123456789')
 }
 for(const values of ['[− १२  -3  -3\n5]','-12, -3 -3, 5','[ -12, -3, -3, 5 ]']){
  assert.deepEqual(parseFields({values,target:'−३'}),{array:[-12,-3,-3,5],target:-3})
  assert.deepEqual(integerParts(values).map(Number),[-12,-3,-3,5])
 }
 for(const values of ['3,,4','[1,]','3;1','1-2','1.0','2 + -9','99 10001'])assert.equal(parseFields({values}),null)
 for(const bad of ['मान 2 मिला -1','मान 1 मिला 2','मान -1 मिला 2 और 2','क -1 2'])
  await assert.rejects(translate('Expected -1 returned 2','hi-IN',async()=>({translated_text:bad}),true))
 const good=await translate('Expected -1 returned 2','hi-IN',async()=>({translated_text:'अपेक्षित −१ मिला २'}),true)
 assert.equal(good,'अपेक्षित -1 मिला 2')
 await assert.rejects(translate('Use [1,2] then [3,4]','hi-IN',async()=>({translated_text:'क्रम ZXQ2QXZ और ZXQ1QXZ'}),true))
 let chunks=0
 await translate('Read the value 15. '.repeat(74),'hi-IN',async(_,body)=>{
  chunks++
  assert(body.input.length<=1000)
  return {translated_text:'मान पढ़ें '+body.input}
 },true)
 assert.equal(chunks,2)
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  await new Promise(ok=>app.listen(0,'127.0.0.1',ok))
  const p=await browser.newPage()
  p.setDefaultTimeout(6000)
  await p.goto('http://127.0.0.1:'+app.address().port+'/lab')
  await p.waitForFunction(()=>connected)
  await p.fill('#values','[−१२ −२ −२ ८ १९]')
  await p.fill('#goal','−२')
  await p.click('.controls button[type=submit]')
  assert.equal(await p.innerText('#expected'),'1')
  assert.equal(await p.innerText('#actual'),'2')
  await p.evaluate(()=>{document.getElementById('said').value='fourteen unknown';parseDraft()})
  assert.equal(await p.inputValue('#values'),'[−१२ −२ −२ ८ १९]')
  console.log('Speech, repeat counts, scripts, signed inputs, worksheet, translation order and Lab recovery passed')
 }finally{await browser.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
