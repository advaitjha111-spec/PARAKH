// This file runs inside a per-call worker. Only PCM and caption events leave it.
const {parentPort:port,workerData}=require('node:worker_threads')
const {ConversationAgent,InteractionType}=require('@sarvam/voice-agents-sdk/browser')
const send=message=>port.postMessage(message)
let ending=false
const agent=new ConversationAgent({
 apiKey:workerData.key,
 config:{...workerData.config,interaction_type:InteractionType.CALL,input_sample_rate:16000,output_sample_rate:16000},
 audioInterface:{
  async start(){},
  async stop(){},
  async output(bytes){send(new Uint8Array(bytes))},
  interrupt(){send({event:'interrupt'})}
 },
 async transcriptCallback({role,content}){
  if(typeof content==='string'&&content.trim())send({event:'caption',who:role==='user'?'You':'Gargi',text:content.slice(0,900)})
 },
 telemetryCallback({name}){if(name==='ws_disconnected')fail()},
 async endCallback(){send({event:'end'})}
})
function fail(){if(!ending)send({event:'error'})}
port.on('message',async frame=>{
 if(ending)return
 if(frame==='end'){
  ending=true
  try{await agent.stop()}finally{port.close()}
 }else try{await agent.sendAudio(frame)}catch{fail()}
})
;(async()=>{
 await agent.start()
 if(await agent.waitForConnect(12))send({event:'ready'})
 else fail()
})().catch(fail)
