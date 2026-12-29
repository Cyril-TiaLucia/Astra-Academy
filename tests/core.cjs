const assert=require('node:assert/strict'), M=require('../music/core');
const p=M.settings();
assert.equal(M.frequency(69),440);
assert.deepEqual([1,2,3,4,5,6].map(i=>M.name(M.position(p,i,0).midi,p)),['E4','B3','G3','D3','A2','E2']);
let n=0;
for(let capo=0;capo<=12;capo++)for(let i=1;i<=6;i++)for(let f=0;f<=24;f++){
 const v=M.position({...p,capo},i,f);
 if(f<capo){assert.equal(v,null);continue}
 assert.equal(v.relative,f-capo);
 assert.equal(v.midi,[64,59,55,50,45,40][i-1]+f);
 assert(Math.abs(v.hz-[329.62756,246.94165,195.99772,146.83238,110,82.40689][i-1]*2**(f/12))<.001);
 n++;
}
for(let root=0;root<12;root++)for(const [shape,[title,tones]] of Object.entries(M.patterns)){
 const keys=Array.from({length:12},(_,i)=>M.position({...p,root,shape},1,i));
 assert.equal(keys.filter(k=>k.member).length,tones.length,title);
 assert(keys.find(k=>k.offset===0).member);
}
assert.deepEqual(M.transpose(p),[53,72]);
assert.equal(M.transpose({...p,low:89}),null);
assert.deepEqual(M.restore({prefs:{shape:'constructor',capo:-1},answers:{1:'<svg>'}},[{id:1}]),{version:1,last:0,prefs:p,answers:{}});
console.log('PASS',n,'positions,',12*Object.keys(M.patterns).length,'presets, transpose, invalid inputs');
