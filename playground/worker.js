// Share only immutable compiler files across runs. Never reuse program memory or the filesystem.
const baseUrl=new URL('clang/',location.href).href
const download=self.fetch.bind(self)
const files=new Map()
self.fetch=async(input,init)=>{
 const url=new URL(input.url||input,location.href).href
 if(!url.startsWith(baseUrl))return download(input,init)
 const cached=files.get(url)
 if(cached)return new Response(cached)
 const response=await download(input,init)
 if(!response.ok)return response
 const blob=await response.blob()
 files.set(url,blob)
 return new Response(blob)
}
importScripts('clang.js')
onmessage=async ({data:{source,stdin,assets,tag}})=>{
 let ready=false
 try{
  if(assets)for(const [url,file] of assets)files.set(url,file)
  const compiler=await clangWasm.createCompiler('cpp',{baseUrl,std:'gnu++17'})
  ready=true
  postMessage({ready:true,assets:assets?undefined:files})
  const r=await compiler.run(source,stdin)
  const frames=[]
  const stderr=tag?r.stderr.replace(new RegExp(tag+'(\\d+)([^\\n]*?)\\|end\\n?','g'),(_,line,record)=>{
   if(frames.length<100)frames.push({line:Number(line),values:record.split('|').slice(1,11).map(pair=>pair.slice(0,500).split('='))})
   return ''
  }):r.stderr
  const text=r.errors.length?r.errors.join('\n'):r.stdout
  const status=r.errors.length?'Compilation error':r.exitCode!==0?'Runtime error':text.length+stderr.length>4096?'Output too long':'Done'
  const result=status==='Runtime error'?(stderr||'Program exited with code '+r.exitCode):text
  postMessage({status,text:result.slice(0,4096),frames,stderr:stderr.slice(0,4096)})
 }catch(e){
  postMessage({status:ready?'Runtime error':'Runner unavailable',text:ready?String(e).slice(0,300):'Compiler download failed. Check your connection and try again.'})
 }
}
