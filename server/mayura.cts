import type { ProviderReply, Input } from './contracts.cjs'
type Send = (endpoint: string, body: Input) => Promise<ProviderReply>
const scripts: Record<string, RegExp> = {
  hi: /\p{Script=Devanagari}/u, mr: /\p{Script=Devanagari}/u,
  ta: /\p{Script=Tamil}/u, te: /\p{Script=Telugu}/u, ml: /\p{Script=Malayalam}/u,
  kn: /\p{Script=Kannada}/u, pa: /\p{Script=Gurmukhi}/u, od: /\p{Script=Oriya}/u,
  bn: /\p{Script=Bengali}/u, gu: /\p{Script=Gujarati}/u,
}
const { normalizeDigits }: { normalizeDigits:(s:string)=>string } = require('../web/engine')
function numbers(s: string) {
  return (normalizeDigits(s).match(/-?\d+(?:\.\d+)?/g) || []).join('|')
}
async function translate(source: string, target: string, send: Send, brief: boolean): Promise<string> {
  if (source.length > 3000 || /ZXQ\d+QXZ/.test(source)) throw Error('source')
  const protectedText: string[] = []
  const input = source.replace(/\x60[^\x60]*\x60|\[[\d\s,−+.-]+\]|\b[a-zA-Z_]\w*\[[\w +*-]+\]/g, part =>
    'ZXQ' + protectedText.push(part) + 'QXZ')
  const encoded = normalizeDigits(input).replace(/-?\d+(?:\.\d+)?/g, (value,offset) =>
    /ZXQ$/.test(input.slice(0,offset)) ? value : '«'+value+'»')
  if (encoded.length > 1000 || source.length > 1000) {
    // Split on whitespace outside code and arrays, reserving space for numeric markers.
    const chunks:string[]=[]
    let words:string[]=[],size=0
    for(const token of source.match(/(?:\x60[^\x60]*\x60|\[[^\]]*\]|[^\s\x60\[]+|[\x60\[])+/g)??[]){
      const cost=token.length+2*(token.match(/\d+/g)?.length??0)+
        (token.match(/\x60[^\x60]*\x60|\[[^\]]*\]/g)?.length??0)*9
      if(cost>1000)throw Error('source')
      if(size+cost>1000){
        chunks.push(words.join(' '))
        words=[]
        size=0
      }
      words.push(token)
      size+=cost+1
    }
    if(words.length)chunks.push(words.join(' '))
    if(chunks.length<2||chunks.length>4)throw Error('source')
    const parts:string[]=[]
    for(const part of chunks)parts.push(await translate(part,target,send,brief))
    const joined=parts.join(' ')
    if(numbers(source)!==numbers(joined))throw Error('translation')
    return joined
  }
  const result = await send('translate', {
    input: encoded, model: 'mayura:v1',
    source_language_code: brief ? 'en-IN' : 'auto', target_language_code: target,
    numerals_format: 'international', mode: 'formal',
  })
  let text = result.translated_text?.trim()
  const script=scripts[target.slice(0,2)]
  if (!text || !script || Array.from(text).filter(c=>script.test(c)&&/\p{L}/u.test(c)).length<2)
    throw Error('translation')
  text=normalizeDigits(text)
  if(numbers(input)!==numbers(text))throw Error('translation')
  text = text.replace(/«\s*(-?\d+(?:\.\d+)?)\s*»/g,'$1')
  for (const [i,part] of protectedText.entries()) {
    const token = 'ZXQ' + (i+1) + 'QXZ'
    if (text.split(token).length !== 2) throw Error('translation')
    text = text.replace(token, () => part)
  }
  if (numbers(source) !== numbers(text)) throw Error('translation')
  return text
}
module.exports = { translate }
export type Translate = typeof translate
