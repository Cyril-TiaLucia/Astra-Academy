/* The illustration phase always ends in an unaided text choice. */
function makePicta({Q,W,items,word,esc,action,group,art,speak,assist}){
 const P=Picta, scene=x=>P.get(x)?.index;
 const byGrade=new Map();
 const images=items.filter(P.get).sort((a,b)=>P.get(a).order-P.get(b).order);
 for(const x of images){
   if(!byGrade.has(x.level))byGrade.set(x.level,[]);
   byGrade.get(x.level).push(x);
 }
 const grade=x=>byGrade.get(x.level)||[];
 const photo=(x,alt='')=>`<img src="${art(P.key(scene(x)))}" alt="${esc(alt)}" draggable="false" decoding="async">`;
 function blend(ids){
   const ready=[],plain=[];
   for(const id of ids)(scene(word(id))?ready:plain).push(id);
   ready.sort((a,b)=>P.get(word(a)).order-P.get(word(b)).order);
   const order=[];
   for(let i=0;i<Math.max(ready.length,plain.length);i++){
     if(ready[i])order.push(ready[i]);
     if(plain[i])order.push(plain[i]);
   }
   return order;
 }
 function setup(r,box){
   r.stages={};r.seen={};r.aided={};r.review={};r.previous={};
   for(const id of r.queue){
     if(box[id]&&(box[id].reps>0||box[id].days>0||box[id].b>0))r.review[id]=true;
     r.stages[id]=r.review[id]?2:0;
   }
 }
 const hasImage=(x,s)=>s<2&&scene(x)&&grade(x).length>=4;
 const face=(x,s)=>hasImage(x,s)?'scene':s===1?'reverse':'plain';
 // Only keep same-grade artwork. E.g. don't use a second winter shot as
 // an alternative to "寒い", or the shoji drawing for "油絵".
 const conflicts=[[1,2],[4,19],[5,46],[7,8],[14,25],[18,30],[26,33],[27,28],[31,32],[39,47],[21,38],[20,45],[22,24],[24,29],[34,29],[1,34],[11,12],[2,3],[15,16],[13,43],[16,43],[23,17]];
 const overlaps=(a,b)=>a===b||conflicts.some(pair=>pair.includes(a)&&pair.includes(b));
 function options(x,r){
   const prev=Array.isArray(r.previous?.[x.id])?r.previous[x.id]:[];
   const choices=Q.shuffle(grade(x)).sort((a,b)=>Number(prev.includes(a.id))-Number(prev.includes(b.id)));
   const picks=[x];
   for(const alt of choices){
     if(!picks.some(y=>overlaps(scene(y),scene(alt))))picks.push(alt);
     if(picks.length===4)break;
   }
   if(picks.length!==4)throw Error('同级图片不足');
   const result=Q.shuffle(picks.map(y=>y.id));
   if(prev.includes(x.id)&&prev.indexOf(x.id)===result.indexOf(x.id))result.push(result.shift());
   (r.previous??={})[x.id]=result;
   return result;
 }
 function valid(q,x,s){
   return q.kind==='picta'&&q.face===face(x,s)&&
    (q.face!=='scene'||q.ids.every(id=>scene(word(id))&&word(id).level===x.level)&&new Set(q.ids.map(id=>scene(word(id)))).size===4)&&
    Array.isArray(q.out)&&q.out.length<=3&&q.out.every(id=>q.ids.includes(id)&&q.id!==id)&&
    (!q.wrong||q.out.includes(q.wrong));
 }
 function question(r,q,x){
   const s=r.stages[q.id],pic=q.face==='scene',rev=q.face==='reverse',ex=W.example(x);
   const label=pic?(s===0?'读例句选图':'看日语选图'):rev?'看中文选日语':'看日语选中文';
   const phase=q.missed?'先订正本题':r.review?.[x.id]&&!r.failed[x.id]&&!r.aided[x.id]?'到期复习':(r.failed[x.id]||r.aided[x.id])?'巩固 · 还需 '+(3-s)+' 次独立答对':['初见','再认',scene(x)?'脱图辨义':'独立辨义'][s];
   const title=rev?W.meaning(x):x.word;
   const useSentence=!ex.generic&&(s===0||q.hints>0);
   const phrase=useSentence?ex.ja.split(x.word).map(esc).join(rev?' ＿＿ ':'<mark>'+esc(x.word)+'</mark>'):'';
   const help=q.peek?'<b>'+esc(x.word)+'　'+esc(x.kana)+'　·　'+esc(W.meaning(x))+'</b>':
     q.hints===2?esc(!ex.generic?ex.zh:'释义　'+W.meaning(x)):
     q.hints===1?esc((rev?'开头是「'+Q.kana(x.kana)[0]+'」':x.kana)+'　·　'+x.primaryPosGroup):'';
   const error=q.wrong?'<span>刚才选的是「'+esc(word(q.wrong).word+' · '+W.meaning(word(q.wrong)))+'」，再试一次。</span>':'';
   const labelAlt=(a,i)=>'选项 '+(i+1)+(pic?'，'+P.get(a).meaning:'');
   const targets=q.ids.map((id,i)=>{
     const a=word(id),off=q.out.includes(id),meaning=rev?a.word:W.meaning(a);
     const content=pic?photo(a,labelAlt(a,i)):'<span>'+esc(meaning)+'</span>';
     return action('choose','<b>'+(off?'×':i+1)+'</b>'+content+(off&&pic?'<em>'+esc(W.meaning(a))+'</em>':''),off?'pi-blocked':'','data-i="'+i+'" '+(off?'disabled':''));
   }).join('');
   return `<div class="pi-question">
    <small class="pi-phase">${phase}　·　${label}</small>
    <div class="pi-term"><h1 lang="${rev?'zh':'ja'}" id="q-clue" class="${title.length>7?'long':''}">${esc(title)}</h1>
    ${!rev?action('sound','▷','sm','aria-label="朗读单词" title="朗读单词"')+action('slow','0.75×','sm'):''}</div>
    ${phrase?'<div class="pi-sentence" lang="ja">'+phrase+' '+action('example','▷','sm','aria-label="朗读例句"')+'</div>':''}
    ${help||error?'<div id="q-hint" role="status">'+error+help+'</div>':''}
    <div class="q-options ${pic?'pi-grid':'pi-text'}">${targets}</div>
    ${group(action('miss',q.peek?'查看详解':'不会'),action('hint',q.hints===2?'✧ 看详解':'✧ 提示 '+q.hints+'/2'),action('cut','斩 · 已掌握','q-cut'))}
   </div>`;
 }
 function thumbnail(x){
   const row=P.get(x);
   return row?`<button type="button" data-q="scene" data-id="${x.id}" class="pi-thumb" aria-label="查看情景图">${photo(x,row.meaning)}</button>`:'';
 }
 function album(list,mode='desk'){
   if(!list.length)return '';
   const shown=mode==='desk'?list.slice(0,5):list;
   return '<div class="pi-strip '+mode+'">'+shown.map(x=>`<button type="button" title="${esc(x.word)}" data-q="scene" data-id="${x.id}">${photo(x,x.word)}<span lang="ja">${esc(x.word)}</span></button>`).join('')+'</div>';
 }
 function openPhoto(x){
   if(!scene(x))return;
   const pop=document.createElement('dialog');pop.id='q-lightbox';pop.className='pi-view';
   const ex=W.example(x);
   pop.innerHTML=photo(x,W.meaning(x))+`<div><b lang="ja">${esc(x.word)}</b>　${esc(x.kana)}　·　${esc(W.meaning(x))}<p lang="ja">${esc(ex.ja)}</p>${esc(ex.zh)}
    ${group(action('pi-audio','▷ 读音','sm'),action('pi-sentence','▷ 例句','sm'),action('add','＋ 生词','sm','data-id="'+x.id+'"'),action('close','关闭','sm'))}</div>`;
   pop.onclick=ev=>{
     const a=ev.target.closest('[data-q]')?.dataset.q;
     if(a==='pi-audio'||a==='pi-sentence')if(!speak(a==='pi-audio'?x.kana:ex.ja))assist('请先在星奈调音选择日语音色。');
   };
   pop.onclose=()=>{Xingnai.stop();pop.remove()};document.body.append(pop);pop.showModal();
 }
 return {blend,images,setup,face,options,valid,question,thumbnail,album,openPhoto};
}
