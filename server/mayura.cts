import type { ProviderReply, Input } from './contracts.cjs'
type Send = (endpoint: string, body: Input) => Promise<ProviderReply>
const scripts: Record<string, RegExp> = {
  hi: /\p{Script=Devanagari}/u, mr: /\p{Script=Devanagari}/u,
  ta: /\p{Script=Tamil}/u, te: /\p{Script=Telugu}/u, ml: /\p{Script=Malayalam}/u,
  kn: /\p{Script=Kannada}/u, pa: /\p{Script=Gurmukhi}/u, od: /\p{Script=Oriya}/u,
  bn: /\p{Script=Bengali}/u, gu: /\p{Script=Gujarati}/u,
}
function numbers(s: string) {
  return (s.replaceAll('−', '-').match(/-?\d+(?:\.\d+)?/g) || []).sort().join('|')
}
async function translate(source: string, target: string, send: Send, brief: boolean) {
  if (source.length > 1000) throw Error('source')
  const protectedText: string[] = []
  const input = source.replace(/\x60[^\x60]*\x60|\[[\d\s,−+.-]+\]|\b[a-zA-Z_]\w*\[[\w +*-]+\]/g, part =>
    'ZXQ' + protectedText.push(part) + 'QXZ')
  const result = await send('translate', {
    input: input.replaceAll('−', '-').replace(/-?\d+(?:\.\d+)?/g, (value,offset) =>
      /ZXQ$/.test(input.slice(0,offset)) ? value : '«'+value+'»'), model: 'mayura:v1',
    source_language_code: brief ? 'en-IN' : 'auto', target_language_code: target,
    numerals_format: 'international', mode: 'formal',
  })
  let text = result.translated_text?.trim()
  if (!text || !scripts[target.slice(0,2)]?.test(text)) throw Error('translation')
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
