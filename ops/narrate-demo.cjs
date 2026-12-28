// Run manually with SARVAM_API_KEY and ffmpeg. Only changed captions need new clips.
const fs=require('node:fs'), {execFileSync}=require('node:child_process')
const script=require('../web/walkthrough.js')
const {createHash}=require('node:crypto')
async function render(){
 const dir='web/demo',clips={}
 fs.mkdirSync(dir,{recursive:true})
 for(const [lang,steps] of Object.entries(script))for(const [,text] of steps){
  const file=dir+'/'+lang+'-'+createHash('sha256').update(text).digest('hex').slice(0,12)+'.mp3'
  ;(clips[lang]??=[]).push(file.slice(4))
  if(fs.existsSync(file))continue
  const response=await fetch('https://api.sarvam.ai/text-to-speech',{
   headers:{'api-subscription-key':process.env.SARVAM_API_KEY,'Content-Type':'application/json'},
   method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),
   body:JSON.stringify({model:'bulbul:v4-flash',speaker:'shubh_enhi_ads',language_code:lang+'-IN',text})
  })
  if(!response.ok)throw Error('Speech HTTP '+response.status)
  const wav=Buffer.from((await response.json()).audios[0],'base64')
  const mp3=execFileSync(process.env.FFMPEG||'ffmpeg',['-v','error','-i','pipe:0','-b:a','80k','-f','mp3','pipe:1'],{input:wav})
  fs.writeFileSync(file,mp3)
  console.log(file,mp3.length)
 }
 fs.writeFileSync('web/demo-clips.js','const demoClips = '+JSON.stringify(clips,null,2)+'\n')
}
render().catch(e=>{console.error(e.message);process.exitCode=1})
