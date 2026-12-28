const fs=require('node:fs')
process.chdir(__dirname)
let s=fs.readFileSync('web/index.html','utf8').replace('<link rel="stylesheet" href="polish.css">',()=>'<style>'+fs.readFileSync('web/polish.css','utf8')+'</style>')
s=s.replace('<link rel="stylesheet" href="decision.css">',()=>'<style>'+fs.readFileSync('web/decision.css','utf8')+'</style>')
for(let f of ['decision.js','engine.js','ux.js','demo-clips.js','walkthrough.js'])s=s.replace('<script src="'+f+'"></script>',()=>'<script>'+fs.readFileSync('web/'+f,'utf8')+'</script>')
s=s.replace(/demo\/(?:en|hi)-[a-f0-9]{12}\.mp3/g,file=>'data:audio/mpeg;base64,'+fs.readFileSync('web/'+file).toString('base64'))
// Inline each Blender keycap once so both scenes work from a single file.
s=s.replace(/assets\/renders\/(?:w2|w5|w8|r5)\.png/g,file=>'data:image/png;base64,'+fs.readFileSync(file).toString('base64'))
fs.writeFileSync('Open-Parakh.html',s)
