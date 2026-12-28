// In-process admission. The database still reserves every billable call.
function createLimits(now:()=>number=Date.now) {
  const minute=60_000
  type Event={owner:string; time:number}
  const actions:Event[]=[], calls:Event[]=[]
  const burst=16, interval=minute/10
  const buckets=new Map<string,{remaining:number;time:number}>()
  function delay(events:Event[],owner:string,personal:number) {
    const time=now()
    while(events.length && events[0].time<=time-minute)events.shift()
    const own=events.filter(event=>event.owner===owner)
    const retry=Math.max(events.length>=30?events[0].time+minute-time:0,
      own.length>=personal?own[0].time+minute-time:0)
    if(!retry)events.push({owner,time})
    return retry
  }
  return {
    action:(owner:string)=>delay(actions,owner,10),
    provider(owner:string) {
      const time=now()
      for(const [id,b] of buckets)if(time-b.time>=burst*interval)buckets.delete(id)
      const b=buckets.get(owner)
      const remaining=b?Math.min(burst,b.remaining+Math.max(0,time-b.time)/interval):burst
      if(remaining<1)return Math.ceil((1-remaining)*interval)
      const retry=delay(calls,owner,burst)
      if(!retry)buckets.set(owner,{remaining:remaining-1,time})
      return retry
    }
  }
}
export type CreateLimits=typeof createLimits
module.exports={createLimits}
