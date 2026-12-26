const fs = require('node:fs')
fs.mkdirSync('dist', {recursive:true})
fs.cpSync('web','dist',{recursive:true})
fs.cpSync('assets','dist/assets',{recursive:true})
fs.writeFileSync('dist/.nojekyll','')
for(const lang of ['en','hi'])for(const ext of ['mp4','vtt']){
 const file='parakh-'+lang+'.'+ext
 fs.copyFileSync('docs/'+file,'dist/'+file)
}
fs.copyFileSync('docs/demo.html', 'dist/demo.html')
fs.copyFileSync('docs/parakh-demo.mp4', 'dist/parakh-demo.mp4')
fs.copyFileSync('evidence/gargi-18/report.html', 'dist/gargi.html')
