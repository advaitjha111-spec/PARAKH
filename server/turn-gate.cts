// Some providers start a reply during a thinking pause. Stage that turn until
// the microphone has been quiet, and discard superseded captions and speech.
type Packet=Uint8Array|{event:string;who?:string;text?:string}
function turnGate(send:(packet:Packet)=>void,clock=Date.now){
 let pending:Packet[]=[],size=0,until=0,loud=0
 let alarm:ReturnType<typeof setTimeout>|undefined
 function clear(){
  clearTimeout(alarm)
  alarm=undefined
  pending=[];size=0
 }
 function flush(){
  alarm=undefined
  if(clock()<until){alarm=setTimeout(flush,until-clock());return}
  const packets=pending
  clear()
  for(const packet of packets)send(packet)
 }
 function microphone(data:Buffer){
  let energy=0
  for(let i=0;i+1<data.length;i+=2)energy+=data.readInt16LE(i)**2
  // Require a short stretch of voiced input rather than a single click.
  loud=2*energy>data.length*350**2?loud+data.length:0
  if(loud>=1920)until=clock()+1150
  if(pending.length&&clock()>=until)flush()
 }
 function receive(msg:Packet){
  const audio=msg instanceof Uint8Array
  if(!audio&&msg.event==='interrupt'){clear();send(msg);return}
  if(!audio&&msg.event!=='caption'){send(msg);return}
  if(clock()>=until){if(pending.length)flush();send(msg);return}
  if(!audio&&msg.who==='You')clear()
  // While listening, the continuous background stream can be ignored.
  if(audio&&!pending.length)return
  if(pending.length>=128||size>=96000){clear();return}
  pending.push(msg)
  if(audio)size+=msg.byteLength
  if(!alarm)alarm=setTimeout(flush,Math.max(1,until-clock()))
 }
 return {microphone,receive,clear}
}
module.exports={turnGate}
export type TurnGate=typeof turnGate
