import type { Server } from 'node:http'
import type { DatabaseSync } from 'node:sqlite'
import type { Input,Json } from './contracts.cjs'
const {Worker}:typeof import('node:worker_threads')=require('node:worker_threads')
const {randomUUID}:typeof import('node:crypto')=require('node:crypto')
const {WebSocketServer}:typeof import('ws')=require('ws')
const {judge,REVISION,challengeBrief,tasks}=require('../web/engine')
const {join}=require('node:path')

// Bundle the SDK's extensionless imports for Node. Its debug logs include signed URLs.
function bundle(){
 return (require('esbuild-wasm') as typeof import('esbuild-wasm')).buildSync({
  entryPoints:[join(__dirname,'voice-worker.cjs')],platform:'node',bundle:true,format:'cjs',
  write:false,drop:['console'],external:['ws'],target:'node24'
 }).outputFiles[0].text
}
type Ticket={owner:string;cookie:string;until:number;config:Input}
export type Start=(key:string,config:Input)=>import('node:worker_threads').Worker
function install(server:Server,db:DatabaseSync,env:NodeJS.ProcessEnv,hosted:boolean,
 reserve?:()=>boolean|Promise<boolean>,start?:Start){
 const {SARVAM_VOICE_API_KEY:key,SARVAM_VOICE_ORG_ID:org_id,SARVAM_VOICE_WORKSPACE_ID:workspace_id,
  SARVAM_VOICE_APP_ID:app_id}=env
 if(!key?.trim()||![org_id,workspace_id,app_id].every(s=>s&&/^[\w-]{1,128}$/.test(s)))return null
 const saved=db.prepare('SELECT body,revision FROM attempt WHERE owner=? AND id=?')
 const tickets=new Map<string,Ticket>(),active=new Set<string>()
 const sockets=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false})
 // Render builds this once during installation. Never run the compiler on a cold start.
 let code=''
 if(!start){
  if(env.RENDER==='true'){
   try{
    code=require('node:fs').readFileSync(join(__dirname,'.generated','voice-worker.cjs'),'utf8')
    if(!code.trim())throw Error('Empty voice worker')
   }catch{
    console.error('Live Viva disabled: missing voice worker. Run npm run build:voice.')
    return null
   }
  }else code=bundle()
 }
 const launch=start||((key,config)=>new Worker(code,{eval:true,workerData:{key,config},env:{}}))
 server.on('upgrade',(req,socket,head)=>{
  const host=req.headers.host,addr=server.address()
  if(req.url!=='/api/viva/stream'||!host||!addr||typeof addr==='string'||
    req.headers.origin!==(hosted?'https://':'http://')+host||
    (hosted?req.headers.origin!==(env.PARAKH_ORIGIN||env.RENDER_EXTERNAL_URL):
     !['localhost:'+addr.port,'127.0.0.1:'+addr.port].includes(host))||sockets.clients.size>=12){
   socket.destroy();return
  }
  sockets.handleUpgrade(req,socket,head,ws=>{
   let worker:import('node:worker_threads').Worker|undefined,owner='',ready=false,closed=false
   let windowStart=Date.now(),bytes=0
   const {turnGate}=require('./turn-gate.cts') as {turnGate:import('./turn-gate.cts').TurnGate}
   const gate=turnGate(msg=>{
    if(closed)return
    if(ws.bufferedAmount>192000)return close('slow')
    ws.send(msg instanceof Uint8Array?msg:JSON.stringify(msg))
   })
   const close=(reason='end')=>{
    if(closed)return
    closed=true
    gate.clear()
    clearTimeout(timer)
    if(owner)active.delete(owner)
    if(worker){
     const w=worker
     w.postMessage('end')
     setTimeout(()=>void w.terminate(),500).unref()
    }
    if(ws.readyState===1)ws.close(1000,reason)
   }
   let timer=setTimeout(()=>close('timeout'),5000)
   ws.on('close',()=>close())
   ws.on('error',()=>close('error'))
   ws.on('message',async(data,binary)=>{
    if(closed)return
    if(!Buffer.isBuffer(data))return close('invalid')
    if(owner){
     if(Date.now()-windowStart>=1000){windowStart=Date.now();bytes=0}
     bytes+=data.byteLength
     if(!binary||!ready||!data.byteLength||data.byteLength%2||bytes>64000)return close('invalid')
     gate.microphone(data)
     worker?.postMessage(data)
     return
    }
    const token=data.toString()
    const t=tickets.get(token)
    if(binary||!t||t.until<=Date.now()||t.cookie!==req.headers.cookie)return close('invalid')
    tickets.delete(token)
    if(active.has(t.owner)||active.size>=3)return close('busy')
    owner=t.owner;active.add(owner)
    clearTimeout(timer)
    timer=setTimeout(()=>close('timeout'),20000)
    try{
     if(reserve&&!await reserve())return close('quota')
     if(closed)return
     worker=launch(key,t.config)
     worker.on('error',()=>close('error'))
     worker.on('exit',()=>close('end'))
     worker.on('message',msg=>{
      if(closed)return
      if(msg.event==='error'||msg.event==='end')return close(msg.event)
      if(msg.event==='ready'&&!ready){
       ready=true
       clearTimeout(timer)
       timer=setTimeout(()=>close('limit'),120000)
      }
      gate.receive(msg)
     })
    }catch{close('error')}
   })
  })
 })
 return function issue(owner:string,cookie:string|undefined,b:Input,json:Json){
  const {id,language}=b
  if(!cookie||typeof id!=='string'||typeof language!=='string'||!['English','Hindi','Hinglish'].includes(language))
   return json(400,{error:'Invalid call'})
  const row=saved.get(owner,id)
  if(!row||row.revision!==REVISION)return json(404,{error:'Run unavailable'})
  const {task,array,target,round}=JSON.parse(String(row.body))
  const {bug,expected,returned,fail,divergence}=judge(task,array,target,round)
  if(!fail)return json(409,{error:'Find a counterexample first'})
  for(const [token,t] of tickets)if(t.until<=Date.now()||t.owner===owner)tickets.delete(token)
  if(active.has(owner)||tickets.size>=48)return json(429,{error:'Busy'})
  const trace=bug.frames.map((f:{line:number;msg:string;v:Input},i:number)=>({step:i+1,line:f.line+1,note:f.msg,state:f.v}))
  const context={algorithm:tasks[task],goal:challengeBrief(task,round),array,target,expected,returned,
   code:bug.lines,steps:trace.length,trace:trace.filter((_:unknown,i:number)=>i<2||Math.abs(i-divergence)<=2||i>=trace.length-3)}
  const ticket=randomUUID()
  tickets.set(ticket,{owner,cookie,until:Date.now()+20000,config:{
   org_id,workspace_id,app_id,user_identifier_type:'custom',user_identifier:randomUUID(),
   initial_language_name:language==='Hinglish'?'Hindi':language,
   agent_variables:{run_context:JSON.stringify(context),reply_language:language}
  }})
  return json(200,{ticket})
 }
}
export type Install=typeof install
module.exports={install,bundle}
