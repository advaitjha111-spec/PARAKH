const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const clang='../node_modules/@live-codes/clang-wasm/'
const files=new Map([['/','index.html'],['/app.js','app.js'],['/worker.js','worker.js'],['/clang.js',clang+'dist/clang-wasm.global.js']])
for(const name of ['runtime-manifest.v1.json','bin/clang.wasm.gz','bin/lld.wasm.gz','bin/memfs.wasm.gz','bin/sysroot.tar.gz']) files.set('/clang/'+name,clang+'assets/'+name)
const server=http.createServer((req,res)=>{
 const file=files.get(req.url)
 if(req.method!=='GET'||req.headers.host!=='127.0.0.1:'+server.address().port||!file){
  res.writeHead(404);return res.end()
 }
 const type=file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':file.endsWith('.json')?'application/json':'application/octet-stream'
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Type',type)
 res.setHeader('Cache-Control',file.startsWith(clang)?'private, max-age=3600':'no-store')
 fs.createReadStream(path.join(__dirname,file)).on('error',()=>{res.statusCode=503;res.end()}).pipe(res)
})
if(require.main===module)server.listen(4174,'127.0.0.1',()=>console.log('Open http://127.0.0.1:4174/'))
module.exports=server
