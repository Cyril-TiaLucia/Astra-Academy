/* Stateless routines shared by the offline page and the test runner. */
const AstraQuest=(()=>{
 const syllables=Object.create(null),vowels='aiueo';
 for(const row of 'あいうえお kかきくけこ gがぎぐげご sさしすせそ zざじずぜぞ tたちつてと dだぢづでど nなにぬねの hはひふへほ bばびぶべぼ pぱぴぷぺぽ mまみむめも yやいゆえよ rらりるれろ wわゐうゑを xぁぃぅぇぉ lぁぃぅぇぉ'.split(' ')){
   const prefix=row.slice(0,-5);
   [...row.slice(-5)].forEach((c,i)=>syllables[prefix+vowels[i]]=c);
 }
 for(const [k,y] of Object.entries({ky:'き',gy:'ぎ',sy:'し',sh:'し',jy:'じ',zy:'じ',j:'じ',ty:'ち',cy:'ち',ch:'ち',dy:'ぢ',ny:'に',hy:'ひ',by:'び',py:'ぴ',my:'み',ry:'り',xy:'',ly:''})){
   [...'ゃぃゅぇょ'].forEach((c,i)=>syllables[k+vowels[i]]=y+c);
 }
 for(const [k,c] of Object.entries({f:'ふ',v:'ゔ',ts:'つ',th:'て',dh:'で',kw:'く',gw:'ぐ'}))
   [...'ぁぃぅぇぉ'].forEach((v,i)=>syllables[k+vowels[i]]=c+v);
 Object.assign(syllables,{shi:'し',ji:'じ',chi:'ち',tsu:'つ',fu:'ふ',xtu:'っ',ltu:'っ',xtsu:'っ',ltsu:'っ',vu:'ゔ',wi:'うぃ',we:'うぇ',ye:'いぇ',xwa:'ゎ','-':'ー'});
 function kana(value,final=true){
   let raw=value.normalize('NFKC').toLowerCase().trim().replace(/[ァ-ヶ]/g,x=>String.fromCharCode(x.charCodeAt(0)-96)),out='';
   while(raw){
     const [a,b,c]=raw;
     let size=1,result=a;
     if(a==='n'&&(b==="'"||b==='’'||b==='n'||(b&&!/[aiueoy]/.test(b))||(!b&&final))){
       result='ん';if(b==="'"||b==='’'||(b==='n'&&(!c||!/[aiueoy]/.test(c))))size=2;
     }else if((a===b&&/[bcdfghjkmprstvwxyz]/.test(a))||raw.startsWith('tch'))result='っ';
     else for(let i=Math.min(4,raw.length);i;i--){
       const hit=syllables[raw.slice(0,i)];
       if(hit){result=hit;size=i;break}
     }
     out+=result;raw=raw.slice(size);
   }
   return out;
 }
 function sm2(old,quality,after){
   const ef=Math.max(1.3,+old?.ef||2.5),n=Math.max(0,Number(old?.reps??old?.b)||0);
   const reps=quality<3?0:n+1,days=reps<2?1:reps===2?6:Math.round((+old?.days||6)*ef);
   const d=5-quality;
   return {b:Math.min(4,reps),reps,days:Math.min(36500,days),ef:Math.max(1.3,Math.round((ef+0.1-d*(0.08+d*0.02))*100)/100),due:after(Math.min(36500,days))};
 }
 function shuffle(arr,rng=Math.random){
   const list=arr.slice();
   for(let i=list.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
   return list;
 }
 function options(target,pool,cloze=false,rng=Math.random,meaning=t=>t.zh[0]){
   const buckets=[[],[],[],[]],picked=[target];
   for(const x of pool){
     if(x.id===target.id||x.word===target.word||x.kana===target.kana||!x.zh[0]||target.zh.includes(x.zh[0])||x.zh.includes(target.zh[0]))continue;
     buckets[(x.primaryPosGroup===target.primaryPosGroup?0:2)+(x.level===target.level?0:1)].push(x);
   }
   for(const group of buckets){
     for(const x of shuffle(group,rng)){
       if(picked.some(t=>t.word===x.word||(!cloze&&meaning(t)===meaning(x))||t.kana===x.kana))continue;
       picked.push(x);if(picked.length===4)return shuffle(picked,rng).map(t=>t.id);
     }
   }
   throw Error('词典无法提供足够的互异选项');
 }
 function start(ids,mode,label){
   const r={queue:ids.slice(),total:ids.length,label,mode,step:0,failed:{},cleared:0,combo:0,cut:0,mistakes:0};
   // Ongoing pre-winter rounds lack stages. Finish those with their original rules.
   if(mode==='mix'||mode==='picta'){
     r.stages=Object.fromEntries(ids.map(id=>[id,0]));
     r.seen={};r.aided={};
   }
   return r;
 }
 function kind(r,id){
   if(r.mode!=='mix')return r.mode;
   if(!r.stages)return ['read','gap','type','hear','dictate'][r.step%5];
   const stage=r.stages[id],odd=Object.keys(r.stages).indexOf(id)%2;
   return stage===1?'gap':stage===2?(odd?'dictate':'type'):(odd?'hear':'read');
 }
 // Keep one queue entry per word. A mistake repeats only its current stage.
 function submit(r,answer){
   if(!r.q||r.detail||r.q.id!==r.queue[0]||!['miss','pass','cut'].includes(answer))return;
   const id=r.queue.shift(),retry=!!r.failed[id],help=r.q.hints||0;
   const first=r.stages?!r.seen[id]:!retry;
   // A corrected or assisted answer keeps two independent checks pending.
   const relearn=r.mode==='picta'&&(r.q.missed||help>0);
   if(r.stages){r.seen[id]=true;if(help)r.aided[id]=true}
   delete r.q;r.step++;
   const complete=answer==='cut'||(answer==='pass'&&!relearn&&(!r.stages||r.stages[id]===2));
   if(answer==='miss'){
     r.detail=id;r.failed[id]=true;r.combo=0;r.mistakes++;
     r.queue.splice(Math.min(r.queue.length,2+r.step%2),0,id);
   }else{
     if(relearn)r.combo=0;else r.combo++;
     if(complete){
       r.cleared++;if(r.stages)r.stages[id]=3;
       if(answer==='cut')r.cut++;
     }else{
       r.stages[id]=relearn?1:r.stages[id]+1;
       if(r.mode==='picta')r.queue.splice(Math.min(r.queue.length,3+r.step%3),0,id);
       else r.queue.push(id);
     }
   }
   const grade=r.failed[id]?1:(help||r.aided?.[id]?3:5);
   return {id,retry,first,complete,grade,done:r.queue.length===0};
 }
 function hint(q){
   if(q.hints>=2)return false;
   if(++q.hints===2&&q.ids)q.exclude=q.ids.find(id=>id!==q.id);
   return true;
 }
 return {kana,sm2,shuffle,options,start,kind,submit,hint};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=AstraQuest;
