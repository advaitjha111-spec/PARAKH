const {setTimeout:delay}:typeof import('node:timers/promises')=require('node:timers/promises')
import type {Input} from './contracts.cjs'
const {integerParts,normalizeDigits}: {integerParts:(text:string)=>string[],normalizeDigits:(text:string)=>string}=require('../web/engine')
const schema = {
  type:'object',
  properties:{
    values:{type:'string',description:'Copy the first explicitly given input array as comma-separated integers. Keep the original order, negative signs and duplicates. Leave blank if absent.'},
    target:{type:'string',description:'Copy the integer labelled target for that array. Leave blank if absent.'},
  },
}
function integer(value:string){
  return /^[+-]?\d{1,5}$/.test(value)&&Math.abs(Number(value))<=10000
}
function parseFields(result: unknown){
  if(!result||typeof result!=='object')return null
  const {values,target}=result as Input
  if(typeof values!=='string'||values.length>200)return null
  const tokens=integerParts(values)
  if(tokens.length>20||!tokens.every(integer))return null
  const t=normalizeDigits(String(target??'')).trim().replace(/^([+-])\s+(?=\d)/,'$1')
  return {array:tokens.map(Number),target:integer(t)?Number(t):null}
}
async function extract(image:Buffer,key:string,request:typeof fetch,signal:AbortSignal,charge:(signal:AbortSignal)=>Promise<void>){
  const form=new FormData()
  form.append('file',new Blob([new Uint8Array(image)],{type:'image/jpeg'}),'input.jpg')
  form.append('schema',JSON.stringify(schema))
  form.append('language','en-IN')
  form.append('mode','basic')
  const call=async(path:string,body?:FormData):Promise<Input>=>{
    await charge(signal)
    const response=await request('https://api.sarvam.ai/doc-ai/v1/job/'+path,{
      method:body?'POST':'GET',body,redirect:'error',signal,headers:{'api-subscription-key':key},
    })
    if(!response.ok)throw Error(response.status===429?'quota':'provider')
    return await response.json() as Input
  }
  const {job_id:id}=await call('extract',form)
  if(typeof id!=='string'||!/^[\w-]{1,150}$/.test(id))throw Error('provider')
  for(let i=0;i<14;i++){
    await delay(i===0?600:1800,undefined,{signal})
    const {status}=await call(id+'/status')
    if(status==='completed')return parseFields((await call(id+'/results')).result)
    if(['failed','rejected','partially_completed','cancelled'].includes(String(status)))return null
  }
  throw Error('timeout')
}
module.exports={extract,parseFields}
export type Extract=typeof extract
