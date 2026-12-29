const assert=require('node:assert/strict'), K=require('../music/guitar'), M=require('../music/core'), A=require('../music/sound');
let count=0, presets=0;
for(let key=0;key<12;key++){
 for(const type of K.qualities){
  const rows=K.grips(key,type);
  assert(rows.length>=3&&rows.length<=5);
  assert.equal(new Set(rows.map(r=>r.frets.join(','))).size,rows.length);
  for(const g of rows){
   const need=new Set(K.tones({root:key,type})), actual=new Set(g.notes.map(n=>n%12));
   if(key===0&&type==='7'&&g.frets.join()==='-1,3,2,3,1,0')need.delete(7);
   assert.deepEqual(actual,need);
   assert.equal(g.notes[0]%12,key);
   assert(g.high-g.low<=4&&g.high<=16);
   g.frets.forEach((f,i)=>assert(f<=0?g.fingers[i]===0:g.fingers[i]>=1&&g.fingers[i]<=4));
   for(const bar of g.bars){
    for(let i=bar.from;i<=bar.to;i++){
     const fret=g.frets[i];
     assert(fret<0||fret>=bar.fret);
     if(g.fingers[i]===bar.finger)assert.equal(fret,bar.fret);
    }
   }
   count++;
  }
 }
 for(const [,src] of K.templates){
   const seq=K.line(src);
   for(const c of seq){
     const shifted=K.move(c,key), sounding=K.voicing(shifted);
     assert.equal(sounding[0]%12,shifted.bass??shifted.root);
     assert.deepEqual(K.parse(K.symbol(shifted)),shifted);
     assert(K.tones(shifted).every(x=>K.scale(shifted,key).notes.includes(x)));
   }
   const a=K.capoRows(seq,key,76,72);
   assert.equal(a.rows.length,8);
   assert.equal(a.best.bars,Math.min(...a.rows.map(x=>x.bars)));
   for(const row of a.rows)row.chords.forEach((name,i)=>{
     const c=K.move(K.parse(name),row.capo);
     assert.deepEqual(c,K.move(seq[i],key-4));
   });
   presets++;
 }
}
assert.equal(K.templates.length,16);
assert.equal(K.format(K.parse('A/Db'),K.inKey(2)),'A/C#');
assert.deepEqual(K.chordLabels(K.parse('E7')),['E','G#','B','D']);
assert.deepEqual(K.chordLabels(K.parse('F#maj7')),['F#','A#','C#','E#']);
for(const bad of ['C D G','C Dm Am F C G D E F','C Cm O G','C C C <svg>'])assert.throws(()=>K.line(bad));
assert.equal(K.capoRows(K.line('C G Am Em'),0,76,76).best.capo,0);
assert.deepEqual(K.restore({studio:{template:-5,custom:'C nope'},ear:{wrong:[null,{mode:'__proto__'}]}}),K.restore());
let questions=0;
for(const [mode,values] of Object.entries(K.modes))for(let j=0;j<values.options.length;j++){
 const e=K.restore().ear,q=K.question(mode,0,j);
 if(mode==='degree')assert.deepEqual(q.groups.slice(0,4).map(x=>x[0]%12),[0,5,7,0]);
 assert.equal(K.record(e,q,(j+1)%values.options.length),false);
 assert.equal(K.restore({ear:e}).ear.wrong.length,1);
 assert(K.record(e,q,j));assert.equal(e.wrong.length,0);
 assert.equal(e.correct,1);assert.equal(e.total,2);questions++;
}
for(const meter of Object.keys(K.meters)){
 const t={...K.restore().metro,meter,ramp:true,every:2,bpm:80,step:5,ceiling:88};
 const n=meter==='4/4'?8:6;
 assert.equal(K.pulse(t,0).accent,2);assert.equal(K.pulse(t,n*2-1).bpm,80);
 assert.equal(K.pulse(t,n*2).bpm,85);assert.equal(K.pulse(t,n*4).bpm,88);
 assert.equal(K.pulse(t,0).seconds*n,60/80*({'4/4':4,'3/4':3,'6/8':2})[meter]);
 assert(K.meters[meter].every(entry=>entry[1].length===n));
}
for(const kind of ['guitar','piano'])for(const midi of [40,45,50,55,59,64,69,76,88]){
 const rate=44100,hz=M.frequency(midi),pcm=A.synth(kind,hz,rate);
 const energy=(i)=>pcm.slice(i,i+4000).reduce((s,x)=>s+x*x,0);
 assert(energy(1000)>energy(60000)*15);
 assert(pcm.every(x=>Number.isFinite(x)&&Math.abs(x)<1.0001));
 const period=rate/hz;let loss=Infinity,best;
 for(let lag=Math.floor(period*.9);lag<=Math.ceil(period*1.1);lag++){
   let err=0;for(let i=1200;i<10000;i++)err+=(pcm[i]-pcm[i+lag])**2;
   if(err<loss){loss=err;best=lag}
 }
 assert(Math.abs(best-period)<.65);
}
assert.notDeepEqual(A.synth('piano',440,44100),A.synth('guitar',440,44100));
console.log('PASS',count,'grips',presets,'key/templates',questions,'ear items, 18 timbre/pitch checks, meters and validation');
