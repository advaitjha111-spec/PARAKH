importScripts('clang.js')
onmessage=async ({data:{source,stdin}})=>{
 let ready=false
 try{
  const compiler=await clangWasm.createCompiler('cpp',{baseUrl:new URL('clang/',location.href).href,std:'gnu++17'})
  ready=true
  postMessage({ready:true})
  const r=await compiler.run(source,stdin)
  const text=r.errors.length?r.errors.join('\n'):r.stdout
  const status=r.errors.length?'Compilation error':r.exitCode!==0?'Runtime error':text.length+r.stderr.length>4096?'Output too long':'Done'
  const result=status==='Runtime error'?(r.stderr||'Program exited with code '+r.exitCode):text
  postMessage({status,text:result.slice(0,4096),stderr:r.stderr.slice(0,4096)})
 }catch(e){
  postMessage({status:ready?'Runtime error':'Runner unavailable',text:ready?String(e).slice(0,300):'Compiler download failed. Check your connection and try again.'})
 }
}
