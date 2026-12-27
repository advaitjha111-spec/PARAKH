'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {tasks,translationLanguages,tutorialScript}=require('../web/engine')
const languages=Object.keys(translationLanguages)
const studioCode=language=>language==='od-IN'?'or-IN':language
const digest=data=>crypto.createHash('sha256').update(data).digest('hex')
const catalog=tasks.map((name,index)=>{
 const text=tutorialScript(index)
 return {index,name,text,id:digest(name+'\n'+text).slice(0,20)}
})
const published=path.join(__dirname,'../tutorials')
function inventory(root=published){
 const tracks={}
 for(const {index,id} of catalog){
  for(const lang of languages){
   const prefix=path.join(root,id,lang)
   if(fs.existsSync(prefix+'.json')&&fs.existsSync(prefix+'.wav')){
    tracks[index]??={}
    tracks[index][lang]=id
   }
  }
 }
 return tracks
}
function serve(route,res,root=published,range){
 const match=/^\/tutorials\/(\d{1,3})\/([a-f0-9]{20})\/([a-z]{2}-IN)\.(json|wav)$/.exec(route)
 if(!match||catalog[Number(match[1])]?.id!==match[2]||!languages.includes(match[3]))return false
 const file=path.join(root,match[2],match[3]+'.'+match[4])
 if(!fs.existsSync(file))return false
 const size=fs.statSync(file).size
 let start=0,end=size-1
 const headers={'Content-Type':match[4]==='wav'?'audio/wav':'application/json; charset=utf-8','Cache-Control':'no-cache','Accept-Ranges':'bytes'}
 if(range){
  const bytes=/^bytes=(\d*)-(\d*)$/.exec(range)
  if(bytes){
   start=bytes[1]?Number(bytes[1]):Math.max(0,size-Number(bytes[2]))
   if(bytes[1]&&bytes[2])end=Math.min(end,Number(bytes[2]))
  }
  if(!bytes||start>end){
   res.writeHead(416,{'Content-Range':'bytes */'+size})
   res.end()
   return true
  }
  headers['Content-Range']='bytes '+start+'-'+end+'/'+size
 }
 res.writeHead(range?206:200,{...headers,'Content-Length':end-start+1})
 fs.createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
 return true
}
module.exports={catalog,languages,studioCode,digest,published,inventory,serve}
