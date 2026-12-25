importScripts('/clang.js')
onmessage=async ({data:{source,stdin}})=>{
 try{
  const compiler=await clangWasm.createCompiler('cpp',{baseUrl:new URL('/clang/',location.href).href,std:'gnu++17'})
  postMessage({ready:true})
  const r=await compiler.run(source,stdin)
  const text=r.errors.length?r.errors.join('\n'):r.stdout
  const status=r.errors.length?'Compilation error':r.exitCode!==0?'Runtime error':text.length>4096?'Output too long':'Done'
  postMessage({status,text:(status==='Runtime error'?r.stderr||'Program exited unsuccessfully':text).slice(0,4096)})
 }catch(e){postMessage({status:'Runner unavailable',text:String(e).slice(0,300)})}
}