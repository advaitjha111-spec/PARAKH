class Capture extends AudioWorkletProcessor {
    constructor(){super();this.pcm=new Int16Array(640);this.i=0}
    process(inputs){
     const samples=inputs[0]?.[0]
     if(samples)for(const sample of samples){
      this.pcm[this.i++]=Math.round(Math.max(-1,Math.min(1,sample))*32767)
      if(this.i===this.pcm.length){this.port.postMessage(this.pcm.buffer);this.i=0}
     }
     return true
    }
   }
   registerProcessor('capture',Capture)
