/* Samples are synthesized locally on first use. No audio files or worker URLs. */
const PracticeSound=(()=>{
 'use strict';
 let ctx=null,bus=null,serial=0,clock=null,onStop=null;
 const buffers=new Map(), active=new Set(), callbacks=new Set();
 const TAU=2*Math.PI;
 function synth(kind,hz,rate){
   const click=kind==='tick', n=Math.floor(rate*(click ? .064 : 2.4)), out=new Float32Array(n);
   const phase=TAU*hz/rate;
   if(kind==='guitar'){
     // Fractional delay line. A small moving average damps upper partials each trip.
     const period=rate/hz, delay=Math.floor(period), frac=period-delay;
     const ring=new Float32Array(delay+2);
     let seed=314159,mean=0;
     for(let i=0;i<ring.length;i++){
       seed=(Math.imul(seed,1664525)+1013904223)>>>0;
       ring[i]=(seed/4294967296-.5)*.8+.53*Math.sin(phase*i)+.17*Math.sin(phase*2*i);
       mean+=ring[i]/ring.length;
     }
     for(let i=0;i<ring.length;i++)ring[i]-=mean;
     const loss=Math.exp(-2.05/hz);
     let j=0;
     for(let i=0;i<n;i++){
       const a=(j+2)%ring.length,b=(j+1)%ring.length;
       const center=ring[a]*(1-frac)+ring[b]*frac;
       const smoother=(ring[(a+1)%ring.length]*(1-frac)+ring[a]*frac+ring[b]*(1-frac)+ring[j]*frac)*.5;
       out[i]=ring[j]=loss*(.74*center+.26*smoother);
       j=(j+1)%ring.length;
     }
     // Approximate pickup position by subtracting a delayed string trace,
     // then roll off the brightest harmonics as in a clean combo amplifier.
     const tap=Math.max(1,Math.round(period*.19));
     for(let i=n-1;i>=tap;i--)out[i]-=.72*out[i-tap];
     const pole=1-Math.exp(-TAU*4400/rate);
     let cone=0;
     for(let i=0;i<n;i++){cone+=pole*(out[i]-cone);out[i]=cone}
   }else{
     for(let i=0;i<n;i++){
       const t=i/rate,x=i*phase;
       out[i]=click?Math.sin(x)*Math.exp(-95*t):
         (.83*Math.sin(x+.38*Math.exp(-9*t)*Math.sin(2*x))+.12*Math.sin(2.002*x))*Math.exp(-2.9*t);
     }
   }
   let peak=.01;
   for(let i=0;i<n;i++){
     out[i]*=Math.min(1,i/(rate*(click ? .001 : kind==='guitar' ? .003 : .012)),(n-i-1)/(.024*rate));
     peak=Math.max(peak,Math.abs(out[i]));
   }
   for(let i=0;i<n;i++)out[i]/=peak;
   return out;
 }
 function sample(kind,hz){
   const key=kind+':'+hz;
   if(buffers.has(key))return buffers.get(key);
   // Keep cache bounded on high sample-rate audio devices as well.
   const rate=Math.min(44100,ctx.sampleRate), data=synth(kind,hz,rate);
   const buf=ctx.createBuffer(1,data.length,rate);
   buf.copyToChannel(data,0);
   if(buffers.size>=32)buffers.delete(buffers.keys().next().value);
   buffers.set(key,buf);return buf;
 }
 function stop(){
   serial++;
   clearInterval(clock);clock=null;
   for(const id of callbacks)clearTimeout(id);
   callbacks.clear();
   for(const source of active){try{source.stop()}catch{}}
   active.clear();monitor=null;
   const done=onStop;onStop=null;if(done)done();
 }
 function voice(kind,hz,at,length,level){
   const source=ctx.createBufferSource(), g=ctx.createGain();
   source.buffer=sample(kind,hz);
   const end=at+Math.min(source.buffer.duration,length);
   g.gain.setValueAtTime(level,at);
   g.gain.setValueAtTime(level,Math.max(at,end-.04));
   g.gain.linearRampToValueAtTime(0,end);
   source.connect(g).connect(bus);
   source.onended=()=>{source.disconnect();g.disconnect();active.delete(source)};
   active.add(source);source.start(at);source.stop(end);
   return source;
 }
 // Fingerboard monitor is monophonic and leaves the accompaniment clock alone.
 let monitor=null;
 function audition(tone,midi){
   if(!clock||!ctx||ctx.state!=='running')return false;
   if(monitor&&active.has(monitor))monitor.stop();
   monitor=voice(tone,MusicCore.frequency(midi),ctx.currentTime+.008,1.4,.31);
   return true;
 }
 async function start(root,report,tone,run,finished){
   stop();const ticket=serial;
   onStop=finished;
   const fail=()=>{
     if(ticket!==serial)return;
     stop();report.textContent='试听不可用，请检查浏览器音频权限。仍可查看音名和指法。';
   };
   try{
     if(!ctx||ctx.state==='closed'){
       const Audio=window.AudioContext||window.webkitAudioContext;
       ctx=new Audio();bus=ctx.createGain();bus.gain.value=.8;bus.connect(ctx.destination);
     }
     if(ctx.state!=='running')await ctx.resume();
     if(ticket!==serial)return;
     if(!root.isConnected||document.hidden){stop();return}
     function ui(at,fn){
       const id=setTimeout(()=>{
         callbacks.delete(id);
         if(ticket===serial){if(root.isConnected)fn();else stop()}
       },Math.max(0,(at-ctx.currentTime)*1000));
       callbacks.add(id);
     }
     const api={
       now:ctx.currentTime+.055,ui,
       chord(notes,at,length=1.75,spread=.014){
         const level=.35/Math.sqrt(notes.length);
         notes.forEach((n,i)=>voice(tone,MusicCore.frequency(n),at+spread*i,length,level));
       },
       tick(at,accent){voice('tick',[820,1240,1690][accent],at,.06,[.135,.17,.225][accent])},
       // The audio clock, not animation frames, determines beat positions.
       schedule(step){
         let index=0,next=ctx.currentTime+.06;
         function fill(){
           if(ticket!==serial)return;
           if(!root.isConnected||document.hidden){stop();return}
           try{
             if(next<ctx.currentTime-.03)next=ctx.currentTime+.02;
             while(next<ctx.currentTime+.125){
               const delta=step(index++,next);
               if(delta===null){clearInterval(clock);clock=null;ui(next,stop);return}
               if(!(delta>.035))throw Error('Invalid tempo');
               next+=delta;
             }
           }catch{fail()}
         }
         clock=setInterval(fill,25);fill();
       }
     };
     run(api);
   }catch{fail()}
 }
 if(typeof window!=='undefined'){
   window.addEventListener('hashchange',stop);
   window.addEventListener('pagehide',stop);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 }
 return {start,stop,synth,audition};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PracticeSound;
