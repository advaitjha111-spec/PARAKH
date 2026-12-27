const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const clang='../node_modules/@live-codes/clang-wasm/'
const files=new Map([['/decision.css','../web/decision.css'],['/decision.js','../web/decision.js'],['/','index.html'],['/cases.js','cases.js'],['/trace.js','trace.js'],['/app.js','app.js'],['/assistant.js','assistant.js'],['/worker.js','worker.js'],
 ['/style.css','style.css'],['/clang.js',clang+'dist/clang-wasm.global.js'],
 ['/license.txt',clang+'LICENSE'],['/notices.txt',clang+'THIRD-PARTY-NOTICES.md']])
for(const name of ['runtime-manifest.v1.json','bin/clang.wasm.gz','bin/lld.wasm.gz','bin/memfs.wasm.gz','bin/sysroot.tar.gz']) files.set('/clang/'+name,clang+'assets/'+name)
function serve(route,res){
 const file=files.get(route)
 if(!file){res.writeHead(404);res.end();return}
 const mime={'.js':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.txt':'text/plain'}
 const name=path.join(__dirname,file)
 fs.stat(name,(err,stat)=>{
  if(err){res.writeHead(503);res.end();return}
  res.writeHead(200,{
   'Content-Security-Policy':"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; media-src blob:; style-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
   'Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff',
   'Content-Type':mime[path.extname(route)]|| (route==='/'?'text/html; charset=utf-8':'application/octet-stream'),
   'Content-Length':stat.size,'Cache-Control':file.startsWith(clang)?'public, max-age=86400, no-transform':'no-store'
  })
  const stream=fs.createReadStream(name)
  res.on('close',()=>stream.destroy())
  stream.on('error',()=>res.destroy()).pipe(res)
 })
}
const server=http.createServer((req,res)=>{
 if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+server.address().port){res.writeHead(404);res.end();return}
 serve(req.url.split('?')[0],res)
})
if(require.main===module)server.listen(4174,'127.0.0.1',()=>console.log('Open http://127.0.0.1:4174/'))
module.exports=server
module.exports.serve=serve
