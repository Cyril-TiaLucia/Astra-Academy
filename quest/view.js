/* Academia Astrorum • the lounge, study desk and art collection share the host save. */
(()=>{
 'use strict';
 const Q=AstraQuest,W=AstraWords,e=esc,main=document.getElementById('main');
 const one=(sel,root=document)=>root.querySelector(sel),items=D.dictionary.items;
 const art=window.astraArt=name=>'data:image/webp;base64,'+document.getElementById('art-'+name).textContent;
 const picture=(id,alt='',cls='')=>`<img class="${cls}" src="${art(id)}" alt="${e(alt)}" decoding="async">`;
 const action=(cmd,label,cls='',attrs='')=>`<button type="button" class="btn ${cls}" data-q="${cmd}" ${attrs}>${label}</button>`;
 const link=(path,text,cls='')=>`<a class="btn ${cls}" href="#/${path}">${text}</a>`;
 const group=(...buttons)=>'<div class="q-row">'+buttons.join('')+'</div>';
 const obj=a=>a&&typeof a==='object'&&!Array.isArray(a)?a:{};
 const graded=k=>/^N[1-5]$/.test(k);
 const known=id=>typeof id==='string'&&/^J\d+$/.test(id)&&dictById(id)?.zh?.length;
 const modes={mix:'三轮闯关 · 推荐',read:'日语选中文',hear:'听音选中文',gap:'例句挖空',type:'中文拼假名',dictate:'听音拼假名'};
 const labels={N5:'JLPT N5',N4:'JLPT N4',N3:'JLPT N3',N2:'JLPT N2',N1:'JLPT N1',verb:'高频动词',pop:'J-Pop 歌词高频词',all:'全部词典'};
 const routes={'/repair/training':'板级实战认图','/jp/quest':'背词闯关','/lounge':'星盘扫雷','/gallery':'星尘图鉴'};
 const oldTitle=window.titleOfPath;
 window.titleOfPath=p=>routes['/'+pathOf(p)]||oldTitle(p);
 const normal=(n,def=0)=>Number.isSafeInteger(n)&&n>=0?n:def;
 function data(){
   const d=S.astra=obj(S.astra);
   for(const key of ['mistakes','stars','unlocked','cuts','mines'])d[key]=obj(d[key]);
   d.dust=normal(d.dust);d.size=[10,15,20].includes(d.size)?d.size:10;
   if(!Object.hasOwn(modes,d.mode))d.mode='mix';
   const j=S.jp.garden=obj(S.jp.garden);j.books=obj(j.books);

   if(j.day!==todayStr()){j.day=todayStr();j.n=0;delete j.round;delete j.undo}
   j.n=normal(j.n);j.limit=normal(j.limit,20)||20;
   S.jp.reviewLog=obj(S.jp.reviewLog);
   if(d.book!=='b0'&&!Object.hasOwn(labels,d.book)&&!(/^b\d+$/.test(d.book)&&Array.isArray(j.books[d.book]?.ids)))d.book='N5';
   const r=d.round;
   // A Winter group stored a label only. Keep earned progress and the original
   // review records, but do not present off-level items under the JLPT label.
   if(r&&Array.isArray(r.queue)&&r.queue.length<=20&&r.book===undefined){
     r.book=/^JLPT N[1-5]$/.test(r.label)?r.label.slice(-2):'legacy';
     if(graded(r.book)){
       const inside=id=>known(id)&&dictById(id).level===r.book;
       const dropped=r.queue.filter(id=>!inside(id));
       r.queue=r.queue.filter(inside);
       for(const id of dropped)for(const map of ['stages','seen','aided','failed'])if(r[map]&&typeof r[map]==='object')delete r[map][id];
       for(const k of ['detail','feedback'])if(r[k]&&!inside(r[k]))delete r[k];
       if(r.q&&(!inside(r.q.id)||(Array.isArray(r.q.ids)&&!r.q.ids.every(inside))))delete r.q;
       r.total=normal(r.cleared)+r.queue.length;
       if(dropped.length)d.adjusted=dropped.length;
     }
   }
   if(r&&(!Array.isArray(r.queue)||!r.queue.length||r.queue.length>20||!r.queue.every(known)||r.detail&&!known(r.detail)||!Object.hasOwn(modes,r.mode)))delete d.round;
   else if(r){
     r.failed=obj(r.failed);
     if(r.feedback&&(!known(r.feedback)||r.q||r.detail))delete r.feedback;
     if(r.stages){
       r.stages=obj(r.stages);r.seen=obj(r.seen);r.aided=obj(r.aided);
       for(const id of r.queue)if(![0,1,2].includes(r.stages[id]))r.stages[id]=0;
     }
     for(const k of ['step','combo','total','cut','mistakes','cleared'])r[k]=normal(r[k]);
     if(typeof r.label!=='string')r.label='背词闯关';
     const q=r.q;
     if(q){
       const spelling=q.kind==='type'||q.kind==='dictate';
       const valid=(!r.stages||Q.kind(r,q.id)===q.kind)&&q.id===r.queue[0]&&Object.hasOwn(modes,q.kind)&&q.kind!=='mix'&&[0,1,2].includes(q.hints);
       if(!valid||r.detail||(graded(r.book)&&Array.isArray(q.ids)&&q.ids.some(k=>!known(k)||dictById(k).level!==r.book))||(spelling
         ? q.ids||!Array.isArray(q.tiles)||q.tiles.length>100||q.tiles.some(t=>typeof t!=='string'||[...t].length!==1)||q.tiles.slice().sort().join('')!==[...Q.kana(dictById(q.id).kana)].sort().join('')
         : q.tiles||!Array.isArray(q.ids)||new Set(q.ids).size!==4||q.ids.length!==4||!q.ids.includes(q.id)||!q.ids.every(known)))delete r.q;
       else if(q.exclude&&(!q.ids?.includes(q.exclude)||q.exclude===q.id))delete q.exclude;
     }
   }
   return d;
 }
 function books(){
   return {...labels,b0:'随手生词本',...Object.fromEntries(Object.entries(S.jp.garden.books).filter(([k,b])=>/^b\d+$/.test(k)&&Array.isArray(b?.ids)).map(([k,b])=>[k,b.name]))};
 }
 const custom=k=>/^b\d+$/.test(k);
 function select(key,title,values,value){
   return `<label>${title}<select data-qpref="${key}">${Object.entries(values).map(([v,name])=>`<option value="${e(v)}" ${v===String(value)?'selected':''}>${e(name)}</option>`).join('')}</select></label>`;
 }
 let cache=new Map();
 function pool(k){
   if(custom(k))return [...new Set(S.jp.garden.books[k]?.ids||[])].filter(known).map(dictById);
   if(!cache.has(k)){
     const seen=new Set();
     const list=items.filter(x=>{
       if(k==='all')return true;
       if(k==='verb')return x.primaryPosGroup==='动词'&&/高频/.test(x.freqLabel);
       if(k==='pop'){
         if(!W.pop.has(x.word)||seen.has(x.word))return false;
         seen.add(x.word);return true;
       }
       return x.level===k;
     });
     cache.set(k,list.sort((a,b)=>W.rank(a)-W.rank(b)));
   }
   return cache.get(k);
 }
 const due=book=>Object.keys(S.jp.box).filter(id=>known(id)&&(!graded(book)||dictById(id).level===book)&&!S.astra?.round?.seen?.[id]&&S.jp.box[id]?.due<=todayStr()).sort((a,b)=>String(S.jp.box[a].due).localeCompare(String(S.jp.box[b].due)));
 const errors=()=>{const d=data();return Object.keys(d.mistakes).filter(id=>known(id)&&!d.cuts[id]&&(!graded(d.book)||dictById(id).level===d.book))};
 const fresh=k=>pool(k).filter(x=>!S.jp.box[x.id]&&!S.jp.mastered[x.id]).map(x=>x.id);
 function nextIds(d){
   const j=S.jp.garden,review=due(d.book),allow=Math.max(0,Math.min(d.size-review.length,j.limit-j.n));
   return review.slice(0,d.size).concat(allow?fresh(d.book).slice(0,allow):[]);
 }
 let screen='desk',draft='',indices=[],studyClock=0,listen=null,pairs=null,reading=false;
 let pitch;
 const local=lang=>window.speechSynthesis?.getVoices().find(v=>v.localService&&new RegExp('^'+lang+'([-_]|$)','i').test(v.lang));
 let spoken=0;
 function silence(){one('.ac-wave')?.classList.remove('speaking');spoken++;window.speechSynthesis?.cancel()}
 function speak(text,rate=1,lang='ja',done=null){
   silence();const token=spoken,v=local(lang);
   if(!v||!window.SpeechSynthesisUtterance)return false;
   try{
     const u=new SpeechSynthesisUtterance(text);
     u.voice=v;u.lang=lang==='ja'?'ja-JP':'zh-CN';u.rate=rate;
     const wave=one('.ac-wave');
     u.onstart=()=>{if(token===spoken)wave?.classList.add('speaking')};
     u.onend=u.onerror=event=>{if(token===spoken){wave?.classList.remove('speaking');done?.(event.type==='error')}};
     speechSynthesis.speak(u);return true;
   }catch{return false}
 }
 function pause(){clearTimeout(studyClock);silence();listen=null;pairs=null}
 function playback(d){
   return `<div class="q-switches">${[['voice','自动朗读'],['advance','自动下一题']].map(([k,label])=>`<label><input type="checkbox" data-qswitch="${k}" ${d[k]!==false?'checked':''}>${label}</label>`).join('')}</div>`;
 }
 function head(d,r){
   const j=S.jp.garden;
   return `<div class="q-stats">${[['今日新学',j.n+' / '+j.limit],[graded(r?.book??d.book)?'本级待复习':'待复习',due(r?.book??d.book).length],['本轮剩余',r?r.queue.length:'—']].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
   <progress class="q-progress" max="${r?normal(r.total,10)*(r.stages?3:1):j.limit}" value="${r?.stages?r.cleared*3+r.queue.reduce((n,id)=>n+r.stages[id],0):r?r.cleared:j.n}"></progress>`;
 }
 let readings;
 const searchBox=()=>`<section class="q-find"><div class="q-row"><input type="search" aria-label="随手查词" placeholder="随手查词　日语、假名、罗马音或中文" maxlength="60" id="q-search" autocomplete="off">${CUR==='/jp/quest'?link('jp/dict','完整词典'):link('jp/quest','背词闯关　›')}</div><div id="q-results"></div></section>`;
 function lookupWords(value){
   const root=one('#q-results'),q=value.trim(),k=Q.kana(q);
   if(!q){root.replaceChildren();return}
   readings??=new Map(items.map(x=>[x.id,Q.kana(x.kana)]));
   const found=[],exact=[];
   for(const x of items){
     if(x.word===q||x.kana===q||readings.get(x.id)===k||W.meaning(x)===q)exact.push(x);
     else if(found.length<6&&(x.word.includes(q)||readings.get(x.id).includes(k)||x.zh.some(v=>v.includes(q))))found.push(x);
   }
   root.innerHTML=exact.concat(found).slice(0,6).map(x=>`<div class="q-hit"><a href="#/jp/dict/${x.id}"><b>${e(x.word)}</b>　${e(x.kana)}　${e(W.meaning(x))}</a>${action('add','＋ 生词','sm','data-id="'+x.id+'"')}</div>`).join('')||'<p>没有找到这个词，试试词典形。</p>';
 }
 function addWord(id){
   const d=data(),key=custom(d.book)?d.book:'b0',b=S.jp.garden.books[key]??={name:'随手生词本',ids:[]};
   if(!known(id))return;
   if(!Array.isArray(b.ids))b.ids=[];
   if(!b.ids.includes(id))b.ids.push(id);
   save();
   if(CUR==='/jp/quest'&&screen==='desk'&&key===d.book){
     const term=one('#q-search').value;
     desk();const box=one('#q-search');box.value=term;lookupWords(term);box.focus({preventScroll:true});
   }
   toast('已收录至「'+b.name+'」');
 }
 function desk(){
   pause();screen='desk';const d=data(),r=d.round,j=S.jp.garden,n=pool(d.book).length;
   const count=nextIds(d).length,other=due().length-due(d.book).length;
   const moved=d.adjusted;delete d.adjusted;
   if(moved)save();
   main.innerHTML=`<div class="quest"><section class="q-intro"><div><small lang="la">SCHOLA LINGUARUM</small><h1>背词闯关</h1><p>${r?'上次停在「'+e(r.label)+'」，本轮已保存。':'先复习到期的词，再学习新词。'}</p></div>${picture('book','缇娅在读书','ac-small-bust')}</section>
    ${head(d,r)}
    ${moved?'<p class="ac-moved">上次这组有 '+normal(moved)+' 个其他等级的词，已从本组移出。原复习记录已保留。</p>':''}
    <section class="q-paper"><div class="q-top"><h2>今日词书</h2>${link('gallery','✦ '+d.dust+' 星尘','sm')}</div>
    <div class="q-pref">${select('book','选词书',books(),d.book)}${select('mode','题型',modes,d.mode)}${select('size','每组词数',{10:'10 词',15:'15 词',20:'20 词'},d.size)}${select('limit','每日新词',{5:5,10:10,15:15,20:20,30:30,50:50,100:100},j.limit)}</div>
    ${playback(d)}
    ${d.mode==='mix'?'<div class="steps"><b>01　辨义</b><i></i><b>02　例句</b><i></i><b>03　拼读</b></div>':''}
    <p class="q-note">${e(books()[d.book])} · ${n} 词　${d.book==='pop'?'按歌词常见意象选编，非频次排行。':''}${r?'设置将从下一组生效。':count?'下一组 '+count+' 词。':n?'今天没有待学任务，可以换本或做专项练习。':'先在下方查词加入这本词书。'}</p>
    ${group(r?action('resume','继续闯关　›','pri'):action('start','开始闯关　›','pri',count?'':'disabled'),r?action('abandon','结束本组'):action('newbook','＋ 新建词书'),link('jp/study','经典翻卡'),other&&!r?action('allDue','跨级复习 · '+due().length+' 词','sm ab-due'):'' )}
    </section><div class="q-special">${[['errors','错词突击',errors().length+' 词待巩固'],['match','限时连连看','60 秒 · 词义配对'],['listen','随身听','日语 → 停顿 → 中文']].map(([k,t,h])=>action(k,'<b>'+t+'</b><small>'+h+'</small>')).join('')}</div>
    ${searchBox()}${calendar(d)}<p class="q-note">${local('ja')?'本机日语语音已就绪。':'未检测到本机日语语音，听音题自动改用文字。'}</p>
    ${custom(d.book)?'<details><summary>管理当前词书</summary>'+pool(d.book).map(x=>group(e(x.word)+'　'+e(W.meaning(x)),action('remove','移除','sm','data-id="'+x.id+'"'))).join('')+'</details>':''}
    <details><summary>已斩词汇 · 可重新加入复习</summary>${Object.keys(d.cuts).filter(known).map(id=>action('restore',e(dictById(id).word)+' ↺','sm','data-id="'+id+'"')).join('')||'暂无已斩词汇'}</details></div>`;
   Firmament.desk(one('.quest',main));
 }
 function begin(isWrong=false,allDue=false){
   const d=data(),ids=allDue?due().slice(0,d.size):isWrong?errors().slice(0,d.size):nextIds(d);
   if(!ids.length)return toast(isWrong?'暂时没有待巩固的词。':'今天的任务已完成');
   if(d.round&&(!isWrong||!confirm('换成错词突击？已答记录保留，原组停止。')))return;
   d.round=Q.start(ids,d.mode,allDue?'跨级复习':isWrong?'错词突击':books()[d.book]);
   d.round.book=allDue?'due':d.book;delete d.result;
   run();
 }
 function makeQuestion(r,x){
   const kind=Q.kind(r,x.id);
   const q={id:x.id,kind,hints:0};
   if(['type','dictate'].includes(kind)){
     const expected=Q.kana(x.kana);q.tiles=Q.shuffle([...expected]);
     if(q.tiles.join('')===expected)q.tiles.push(q.tiles.shift());
   }else{
     // Use comparable alternatives for the opening lessons rather than elementary distractors.
     const choices=graded(r.book)?pool(r.book):items;
     const section=r.book==='N2'&&W.rank(x)<100?choices.filter(w=>W.rank(w)<100):choices;
     q.ids=Q.options(x,section,kind==='gap',Math.random,W.meaning);
   }
   return q;
 }
 function run(after=null){
   screen='run';draft='';indices=[];const d=data(),r=d.round;
   if(!r)return desk();
   if(!r.detail&&!r.feedback)r.q??=makeQuestion(r,dictById(r.queue[0]));
   save();paint(!after);companion.fit();
   if(d.voice!==false&&after){
     const q=r.q;
     const next=()=>{
       if(screen==='run'&&data().round?.q===q&&q&&d.voice!==false){
         if(q.kind==='read')speak(dictById(q.id).kana);
         else if(['hear','dictate'].includes(q.kind))playWord(dictById(q.id),1);
       }
     };
     if(!speak(after.kana,1,'ja',next))next();
   }
 }
 function spelling(q){
   if(data().tiles??matchMedia('(pointer:coarse)').matches){
     return `<div class="q-spelling" lang="ja">${e(indices.map(i=>q.tiles[i]).join(''))||'· · ·'}</div>
      <div class="q-tiles">${q.tiles.map((t,i)=>action('tile',e(t),'','data-index="'+i+'" '+(indices.includes(i)?'disabled':''))).join('')}</div>
      ${group(action('back','退格'),action('input','切换键盘'),action('check','确认','pri'))}`;
   }
   return `<input id="q-input" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="假名或罗马音" placeholder="输入假名或罗马音" maxlength="100" value="${e(draft)}"><div class="q-spelling" lang="ja">${e(Q.kana(draft,false))||'· · ·'}</div>${group(action('input','切换假名块'),action('check','确认 ↵','pri'))}`;
 }
 function paint(play=false){
   const d=data(),r=d.round,q=r.q,x=dictById(r.detail||r.feedback||q.id);
   const top=`${action('desk','‹ 词书','sm')}<b><i lang="la">Lexicon</i>${e(r.label)}</b><span>${Firmament.lone} ${normal(r.combo)} 连击</span>`;
   const show=body=>{main.innerHTML=Firmament.lesson(r,top,head(d,r),playback(d),body);companion.fit()};
   if(r.detail||r.feedback){
     const correct=!!r.feedback;
     show(`${detail(x,correct)}${group(action('next','记住了，继续　›','pri'),action('add','＋ 生词','','data-id="'+x.id+'"'))}`);return;
   }
   const audio=['hear','dictate'].includes(q.kind),gap=q.kind==='gap',ex=W.example(x);
   const fallback=q.kind==='hear'?x.word:W.meaning(x);
   const clue=gap?ex.ja.replace(x.word,' ＿＿ '):q.kind==='type'?W.meaning(x):audio?local('ja')?'♪':fallback:x.word;
   const hint=q.hints?e(x.pos.join(' · '))+(q.hints>1?(q.ids?'　已排除一项':'　首假名「'+e(Q.kana(x.kana)[0])+'」'):''):'';
   show(`
    ${r.stages?'<div class="steps">'+['辨义','例句','拼读'].map((name,i)=>'<b class="'+(i===r.stages[x.id]?'active':i<r.stages[x.id]?'past':'')+'">'+(i<r.stages[x.id]?'✓':i+1)+'　'+name+'</b>').join('<i></i>')+'</div>':''}
    <small>${e(modes[q.kind])}${audio&&!local('ja')?' · 本机无日语语音，已改用文字':''} ${r.failed[x.id]?' · 回炉':''}</small>
    ${audio&&clue==='♪'?action('sound',Array.from({length:31},(_,i)=>'<i style="--i:'+i+';--h:'+Math.round(8+Math.abs(Math.sin(i*.52)*42*Math.sin(i*.103))+Math.abs(Math.sin(i*1.674)*21))+'px"></i>').join(''),'ac-wave','aria-label="重新播放本题"'):''}
    <h1 id="q-clue" class="${gap||clue.length>6?'long':''} ${audio&&clue==='♪'?'sound-only':''}">${e(clue)}</h1>
    ${gap?'<p>'+e(ex.generic?'释义线索　'+W.meaning(x):ex.zh)+'</p>':''}
    ${audio||q.kind==='read'?group(action('sound','▶ 朗读','sm'),action('slow','0.75×','sm')):''}
    <div id="q-hint" aria-live="polite">${hint}</div>
    ${q.ids?`<div class="q-options">${q.ids.map((id,i)=>action('choose','<b>'+(i+1)+'</b><span>'+e(gap?dictById(id).word:W.meaning(dictById(id)))+'</span>','','data-i="'+i+'" '+(q.exclude===id?'disabled':''))).join('')}</div>`:spelling(q)}
    ${group(action('miss','不会'),action('hint','✧ 提示 '+q.hints+'/2','',q.hints===2?'disabled':''),action('cut','斩 · 已掌握','q-cut'))}
   `);
   if(play&&d.voice!==false){if(audio)playWord(x,1);else if(q.kind==='read')speak(x.kana)}
   if(play&&one('#q-input'))one('#q-input').focus({preventScroll:true});
 }
 function playWord(x,rate){
   const fallback=()=>{
     const clue=one('#q-clue');if(clue&&clue.textContent==='♪'){clue.classList.remove('sound-only');one('.ac-wave')?.remove();clue.textContent=data().round?.q?.kind==='hear'?x.word:W.meaning(x)}
     else if(one('#q-voice'))one('#q-voice').textContent='本机暂无日语语音 · '+x.kana;
     else if(clue)clue.textContent=x.word+'　'+x.kana;
   };
   if(!speak(x.kana,rate,'ja',bad=>{if(bad)fallback()}))fallback();
 }
 function pitchSteps(kana,accent){
   if(!accent)return '';
   const beats=[];
   for(const c of Q.kana(kana)){
     if(beats.length&&'ゃゅょぃぇぁぉぅゎ'.includes(c))beats[beats.length-1]+=c;
     else beats.push(c);
   }
   const drop=Number(accent.split(',')[0]);
   if(!Number.isInteger(drop)||drop<0||drop>beats.length)return '';
   return `<div class="q-pitch" lang="ja" title="第一种标注的高低示意 · 竖线为下降位置">${beats.map((t,i)=>{
     const high=drop===1?i===0:i>0&&(!drop||i<drop);
     return `<span class="${high?'high':''} ${drop===i+1?'fall':''}">${e(t)}</span>`;
   }).join('')}</div>`;
 }
 function relatives(x){
   const kanji=x.word.match(/[\u3400-\u9fff]/)?.[0];
   if(!kanji)return '';
   const related=[];
   for(const w of items){
     if(w.word!==x.word&&w.word.startsWith(kanji)&&!related.some(a=>a.word===w.word))related.push(w);
     if(related.length===3)break;
   }
   return related.length?`<div class="q-family"><small>用「${e(kanji)}」联想</small>${related.map(w=>`<span>${e(w.word)} <small>${e(w.kana)}</small></span>`).join('')}</div>`:'';
 }
 function detail(x,correct){
   pitch??=JSON.parse(one('#accent-source').textContent).split('|');
   const accent=pitch[x.seq-1],ex=W.example(x),parts=ex.ja.split(x.word),forms=W.forms(x);
   const line=parts.map(e).join('<mark>'+(reading?`<ruby>${e(x.word)}<rt>${e(x.kana)}</rt></ruby>`:e(x.word))+'</mark>');
   return `<small>${correct?'✦　答对了 · 看完再继续':'再看一遍 · 本关稍后重试'}</small><h1 lang="ja">${e(x.word)}</h1>
   <div>${e(x.kana)}　<span title="0 为平板，数字为下降前的拍数">${accent?'声调核 '+accent.replaceAll(',',' / '):'声调待核'}</span></div>${pitchSteps(x.kana,accent)}
   ${group(action('sound','▶ 朗读','sm'),action('slow','0.75×','sm'),'<small id="q-voice"></small>')}
   <p>${e(x.pos.join(' · '))}</p><strong>${e([...new Set([W.meaning(x),...x.zh])].slice(0,3).join('　/　'))}</strong>
   ${forms?'<div class="q-forms">'+forms.map((f,i)=>'<div><small>'+['礼貌','否定','て形','过去'][i]+'</small>'+e(f)+'</div>').join('')+'</div>':''}
   ${relatives(x)}
   <blockquote lang="ja">${line} ${action('ruby',reading?'隐藏注音':'词头注音','sm')}<br><span>${e(ex.zh)}</span></blockquote>
   <p class="q-note">${action('example','▶ 例句','sm')}　声调资料 · Uros O. / Kanjium · CC BY-SA 4.0</p>`;
 }
 function verdict(x){
   one('.q-verdict')?.remove();
   const banner=document.createElement('div');banner.className='q-verdict';
   banner.setAttribute('role','status');
   banner.textContent='✦　'+x.word+'　'+x.kana+'　·　'+W.meaning(x);
   document.body.append(banner);setTimeout(()=>banner.remove(),1150);
 }
 function submit(answer){
   const d=data(),r=d.round;if(!r?.q||screen!=='run')return;
   const current=r.q,x=dictById(current.id);
   const result=Q.submit(r,answer);if(!result)return;
   silence();
   const {id,retry,first,complete,grade,done}=result,j=S.jp.garden,old=S.jp.box[id];
   delete j.undo;
   if(j.round?.q?.some(t=>t.id===id&&t.g===-1))delete j.round;
   if(!old&&first)j.n++;
   if(old&&first)S.jp.reviewLog[j.day]=normal(S.jp.reviewLog[j.day])+1;
   bumpActivity(1);
   if(answer==='cut'){
     d.cuts[id]=S.jp.mastered[id]=Date.now();delete S.jp.box[id];delete d.mistakes[id];
     sparkle(true);say('magic','斩！「'+x.word+'」已掌握。');
   }else{
     // A pending word remains due until it clears all stages. One final SM-2 decision.
     if(complete||(!r.stages&&!retry))S.jp.box[id]=Q.sm2(old,grade,addDays);
     else if(!old)S.jp.box[id]={b:0,reps:0,days:0,due:todayStr(),ef:2.5};
     delete S.jp.mastered[id];
     if(answer==='miss'){
       d.mistakes[id]=normal(d.mistakes[id])+1;
       say('hmm','先读一遍，等会儿再来。');
     }else{
       if(complete&&!retry)delete d.mistakes[id];
       d.bestCombo=Math.max(normal(d.bestCombo),r.combo);
       if(d.advance===false&&!done)r.feedback=id;
       else verdict(x);
       if(r.combo%3===0){sparkle();say('joy',innerWidth<600?'':r.combo+' 连击，节奏很好！')}
     }
   }
   if(done){
     d.stars[j.day]=normal(d.stars[j.day])+1;d.dust+=10;
     d.result={words:r.total,cut:r.cut,miss:r.mistakes,answers:r.step,staged:!!r.stages};delete d.round;save();summary();
     if(answer==='pass'&&d.voice!==false)speak(x.kana);
   }else run(answer==='cut'?null:x);
   if(one('#main').getBoundingClientRect().top<-80)window.scrollTo(0,0);
 }
 function summary(){
   screen='result';const d=data(),r=d.result;
   main.innerHTML=`<div class="quest q-end q-paper">${picture('stella','缇娅给你星徽','ac-reward')}<small>✦　今日第 ${d.stars[todayStr()]} 枚星印</small><h1>${r.staged?'三轮通关':'本组通关'}</h1><p>答题 ${normal(r.answers)} 次　·　今日星印已点亮</p><p>通过 ${r.words} 词　·　回炉 ${r.miss} 次　·　斩词 ${r.cut} 个</p><p>星尘 +10　现有 ${d.dust}</p>${group(action('desk','返回词书','pri'),link('gallery','解锁插画'),link('lounge','休息一局'))}</div>`;
   sparkle();say('joy','星印盖好啦，去休息室放松一下吧。');
 }
 function check(){
   const q=data().round?.q;if(!q?.tiles)return;
   const answer=one('#q-input')?Q.kana(draft):indices.map(i=>q.tiles[i]).join('');
   if(!answer)return toast('先拼一个词吧');
   submit(answer===Q.kana(dictById(q.id).kana)?'pass':'miss');
 }
 function choose(i){
   const q=data().round?.q,id=q?.ids?.[i];
   if(id&&id!==q.exclude)submit(id===q.id?'pass':'miss');
 }
 function help(){
   const q=data().round?.q;
   if(!q||!Q.hint(q))return say('hmm','先按自己的想法试一次吧。');
   const x=dictById(q.id);save();paint();
   if(q.hints===1){speak(W.example(x).ja);say('book','看看词性，再试一次。')}
   else say('magic',q.ids?'去掉了一个干扰项。':'第一个假名已经亮出来了。');
 }
 function practiceList(){
   const d=data(),list=pool(d.book);
   return Q.shuffle(list).slice(0,d.size);
 }
 function match(){
   pause();const words=[],meanings=new Set();
   for(const x of practiceList())if(!meanings.has(W.meaning(x))&&!words.some(w=>w.word===x.word)){
     words.push(x);meanings.add(W.meaning(x));if(words.length===6)break;
   }
   if(words.length<2)return toast('连连看至少需要两个不同的词。');
   screen='match';pairs={until:Date.now()+60000,active:null,n:words.length,correct:0,miss:0};
   const column=(list,side)=>'<div>'+list.map(x=>action('pair',e(side?W.meaning(x):x.word),'',`data-id="${x.id}" data-col="${side}"`)).join('')+'</div>';
   main.innerHTML=`<div class="quest q-paper"><div class="q-top">${action('desk','‹ 返回')}<h2>词义连连看</h2><b id="q-time">60 s</b></div><p id="q-match" aria-live="polite">点选左、右各一项，配对后消除。</p><div class="q-match">${column(words,0)+column(Q.shuffle(words),1)}</div></div>`;
   function tick(){
     if(!pairs)return;
     const left=Math.ceil((pairs.until-Date.now())/1000);
     if(left<=0)return matched();
     one('#q-time').textContent=left+' s';studyClock=setTimeout(tick,250);
   }
   tick();
 }
 function matched(){
   const {n,correct,miss}=pairs;pause();screen='result';
   main.innerHTML=`<div class="quest q-paper q-end">${picture(correct===n?'stella':'poculum','','ac-reward')}<h2>${correct===n?'全部配对':'时间到'}</h2><p>配对 ${correct} / ${n}　·　失误 ${miss} 次</p>${group(action('match','再来一次','pri'),action('desk','返回'))}</div>`;
 }
 function pair(b){
   if(!pairs||b.disabled)return;
   if(Date.now()>=pairs.until)return matched();
   const a=pairs.active;a?.classList.remove('chosen');
   if(!a||a.dataset.col===b.dataset.col){pairs.active=b;b.classList.add('chosen');return}
   pairs.active=null;
   if(a.dataset.id===b.dataset.id){
     a.disabled=b.disabled=true;pairs.correct++;
     one('#q-match').textContent='已配对 '+pairs.correct+' / '+pairs.n;
     if(pairs.correct===pairs.n)matched();
   }else{
     pairs.miss++;one('#q-match').textContent='这两个词不对应，再试一次。';
     say('hmm','试试从词性入手。');
   }
 }
 function listenStart(){
   pause();const list=practiceList();if(!list.length)return toast('请选择非空词书。');
   screen='listen';listen={list,i:0,paused:false};listenNext();
 }
 function listenNext(){
   clearTimeout(studyClock);silence();
   const session=listen;if(!session)return;
   const {list,i,paused}=session,x=list[i];
   main.innerHTML=`<div class="quest q-paper q-end">${picture('cantus','缇娅在听八音盒','ac-reward')}<small>随身听　${i+1} / ${list.length}</small><h1 lang="ja">${e(x.word)}</h1><p>${e(x.kana)}</p><h2 id="q-zh">…</h2>${group(action('desk','‹ 结束'),action('hold',paused?'继续':'暂停','pri'),action('skip','下一个'))}<p class="q-note">${local('ja')?'日语朗读':'日语文字轮播'}　·　${local('zh')?'中文朗读':'中文文字轮播'}</p></div>`;
   if(paused)return;
   function phase(str,lang,delay,next){
     const step=()=>{if(listen!==session||session.paused)return;clearTimeout(studyClock);studyClock=setTimeout(next,delay)};
     studyClock=setTimeout(step,9000);
     if(!speak(str,1,lang,step))step();
   }
   phase(x.kana,'ja',1700,()=>{one('#q-zh').textContent=W.meaning(x);phase(W.meaning(x),'zh',1850,skip)});
 }
 function skip(){if(listen){listen.i=(listen.i+1)%listen.list.length;listenNext()}}
 const cards=[
   ['dean','缇娅 · 开卷',0],['flag','Lucia · 星盘向导',0],['tia','缇娅 · 放学后的电吉他',0],
   ['tea','Lucia · 午后茶约',10],['balcony','缇娅 · 观星回廊',10],['lucia','Lucia · 藏书室的谜题',10],
   ['lab','缇娅 · 实验笔记',10],['magic','小缇娅 · 星杖',10],['trophy','Lucia · 冠军',10],
   ['joy','小缇娅 · 满分',10],['hmm','小缇娅 · 再想想',10],['book','缇娅 · 午读',10],
   ['pudding','小缇娅 · 布丁时间',0],['cat-wave','Lucia · 初见',0],['banner','小缇娅 · 旗开得胜',0],
   ['reading','小缇娅 · 自习',0],['stretch','小缇娅 · 伸个懒腰',0],['candy','小缇娅 · 星糖',0],...Firmament.collection
 ];
 function calendar(d){
   const date=new Date(),first=new Date(date.getFullYear(),date.getMonth(),1),last=new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
   let offset=d.stars[todayStr()]?0:1,streak=0;
   while(d.stars[addDays(-offset)]>0){streak++;offset++}
   const cells=Array.from({length:last},(_,i)=>{
     const key=todayStr(new Date(date.getFullYear(),date.getMonth(),i+1)),n=normal(d.stars[key]);
     return `<span style="${i===0?'grid-column:'+(1+(first.getDay()+6)%7):''}" title="${key} · ${n} 组" data-count="${Math.min(n,3)}" class="${n?'stamped':''} ${key===todayStr()?'today':''}">${i+1}${n?' ✦':''}</span>`;
   });
   return `<details class="q-calendar" open><summary>${todayStr().slice(0,7)}　学习星印　·　连续 ${streak} 天　·　累计 ${Object.keys(d.stars).length} 天　·　最高 ${normal(d.bestCombo)} 连击</summary><div>${[...'一二三四五六日'].map(a=>'<b>'+a+'</b>').join('')+cells.join('')}</div></details>`;
 }
 function gallery(){
   const d=data();
   main.innerHTML=`<div class="quest"><div class="q-top"><h1>星尘图鉴</h1>${link('jp/quest','去闯关　›')}</div>
   <section class="q-intro ac-collection"><div><small>COLLECTIO　 /　馆藏</small><h2>✦　${d.dust} 星尘</h2><p>每完成一组背词获得 10 星尘和一枚星印。</p></div>${picture('orbis')}</section>
   ${calendar(d)}<div class="q-gallery">${cards.map(([id,name,cost],i)=>{
     const open=!cost||d.unlocked[id];
     return `<article>${open?picture(id,name):'<div class="q-lock">✧</div>'}<b>${name}</b>${action(open?'show':'unlock',open?'欣赏原画':'解锁 · '+cost+' 星尘','sm',`data-i="${i}" ${!open&&d.dust<cost?'disabled':''}`)}</article>`;
   }).join('')}</div></div>`;
 }
 function reveal(i){
   const d=data(),[id,name,cost]=cards[i];
   if(cost&&!d.unlocked[id]){
     if(d.dust<cost)return;
     d.dust-=cost;d.unlocked[id]=true;save();gallery();sparkle();say('joy','新插画入藏！');
   }
   const pop=document.createElement('dialog');pop.id='q-lightbox';
   pop.innerHTML=picture(id,name)+group(name,action('close','关闭'));
   pop.onclose=()=>pop.remove();document.body.append(pop);pop.showModal();
 }
 function loungeTheme(){
   one('#q-game')?.contentWindow?.postMessage({loungeTheme:document.documentElement.dataset.theme||'light'},'*');
 }
 function best(){
   const b=obj(data().mines.best),names={beginner:'初级',intermediate:'中级',expert:'高级'};
   const root=one('#q-best');
   if(root)root.innerHTML=Object.keys(b).filter(k=>Object.hasOwn(names,k)||/^custom-\d+-\d+-\d+$/.test(k)).map(k=>`<span>${names[k]||'自定义 '+e(k.slice(7).replaceAll('-',' · '))}　${normal(b[k]?.score)} 分</span>`).join('')||'通关后这里会记录各难度最高分。';
 }
 const team={
   ready:['pupil','cat-ready','一起开一局','先选一个落点。'],
   think:['hmm','cat-think','看好周围的数字','旗数和数字一致时，点数字可以展开邻格。'],
   flag:['banner','cat-flag','这格先标上','右键或长按再次标记可切换问号。'],
   boom:['startle','cat-boom','炸、炸毛了！','去战绩里逐步复盘，看看是哪一格。'],
   won:['joy','cat-win','星盘已解开！',''],
   record:['magic','cat-win','刷新纪录！','']
 };
 function reaction(key,score){
   const box=one('#q-host');
   if(!box||!Object.hasOwn(team,key)||box.dataset.pose===key)return;
   const [a,b,title,desc]=team[key],win=['won','record'].includes(key);
   box.dataset.pose=key;box.className=win?'won':'';
   box.innerHTML=`<div class="duet">${picture(a,'小缇娅')}${picture(b,'Lucia')}</div><div><small>学院休息室　 /　星盘扫雷</small><h2>${title}</h2>${win?'<b>'+normal(score)+' 分</b>':'<p>'+desc+'</p>'}</div>`;
 }
 function lounge(){
   const d=data();
   main.innerHTML=`<div class="q-lounge"><aside><div id="q-host" aria-live="polite"></div>
     <details open><summary>最佳成绩</summary><div id="q-best"></div></details>
     <details><summary>玩法与快捷键</summary><p>点按翻开，右键或长按标旗。窄屏大棋盘可以左右滑动。</p><p>N 新局　P 暂停　M 标记<br>J 逻辑提示　H 雷达<br>复盘时空格播放，方向键逐步回看。</p></details></aside>
     <iframe id="q-game" title="星盘扫雷" sandbox="allow-scripts"></iframe></div>`;
   reaction('ready');best();
   const f=one('#q-game');f.onload=loungeTheme;
   const source=JSON.parse(one('#lounge-source').textContent);
   f.srcdoc=source.replace(/__(dome|tea|cat-ready)__/g,(_,key)=>art(key==='dome'?'balcony':key))
     .replace('__STORE__',()=>JSON.stringify(d.mines).replaceAll('<','\\u003c').replaceAll('>','\\u003e'));
 }
 document.addEventListener('keydown',ev=>{
   if(CUR!=='/lounge'||ev.ctrlKey||ev.altKey||ev.metaKey||ev.repeat||ev.isComposing||ev.target.closest('input,textarea,button,select,a,summary,dialog')||document.querySelector('.modal-open,.game-modal,#pet-menu'))return;
   if(/^(n|p|h|j|m| |ArrowRight|ArrowLeft)$/i.test(ev.key)){
     ev.preventDefault();ev.stopImmediatePropagation();
     one('#q-game')?.contentWindow?.postMessage({academyKey:ev.key},'*');
   }
 },true);
 window.addEventListener('message',ev=>{
   const f=one('#q-game');
   if(!ev.source||ev.source!==f?.contentWindow||!ev.data?.lounge)return;
   const msg=ev.data;
   if(Number.isFinite(msg.height)){
     f.style.height=Math.max(200,Math.min(2400,msg.height))+'px';companion.fit();
   }
   if(typeof msg.modal==='boolean')document.body.classList.toggle('game-modal',msg.modal);
   if(msg.store){data().mines=obj(msg.store);if(!save())toast('存储空间不足，请导出备份。');best()}
   if(msg.reset){reaction('ready');f.parentElement.classList.toggle('wide-grid',['expert','custom'].includes(msg.difficulty))}
   if(msg.reaction)reaction(msg.reaction);
   if(msg.won){
     reaction(msg.record?'record':'won',msg.score);
     sparkle();say('joy','Lucia 和我都看见啦！');
   }
 });
 new MutationObserver(loungeTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 const companion=makeCompanion({data,art,action,help,inRound:()=>CUR==='/jp/quest'&&screen==='run'&&data().round?.q?.hints<2});
 const say=companion.say,mascot=companion.mount;
 function sparkle(cut=false){
   const fx=document.createElement('div');fx.className='q-spark'+(cut?' slash':'');fx.setAttribute('aria-hidden','true');
   for(let i=0;i<12;i++)fx.insertAdjacentHTML('beforeend','<i style="--a:'+i*30+'deg">✦</i>');
   document.body.append(fx);setTimeout(()=>fx.remove(),750);
 }
 function event(b){
   const d=data(),r=d.round,q=r?.q,id=b.dataset.id,i=Number(b.dataset.i),x=r&&dictById(r.detail||r.feedback||q?.id);
   switch(b.dataset.q){
     case 'fold':case 'unfold':d.folded=b.dataset.q==='fold';save();return mascot();
     case 'start':return begin();
     case 'allDue':return begin(false,true);
     case 'resume':return run();
     case 'abandon':if(confirm('结束本组？保留已答记录，不发放星尘。')){delete d.round;save();desk()}return;
     case 'desk':return desk();
     case 'newbook':{
       const name=prompt('新词书名称')?.trim().slice(0,20);
       if(name){d.book='b'+Date.now();S.jp.garden.books[d.book]={name,ids:[]};save();desk()}return;
     }
     case 'add':return addWord(id);
     case 'remove':{const book=S.jp.garden.books[d.book];book.ids=book.ids.filter(x=>x!==id);save();return desk()}
     case 'restore':delete d.cuts[id];delete S.jp.mastered[id];S.jp.box[id]={b:0,due:todayStr()};save();return desk();
     case 'choose':return choose(i);
     case 'sound':case 'slow':return playWord(x,b.dataset.q==='slow'?.75:1);
     case 'example':if(!speak(W.example(x).ja))one('#q-voice').textContent='暂无日语语音';return;
     case 'ruby':reading=!reading;return paint();
     case 'next':silence();delete r.detail;delete r.feedback;return run();
     case 'input':d.tiles=!!one('#q-input');draft='';indices=[];save();return paint();
     case 'tile':indices.push(+b.dataset.index);return paint();
     case 'back':indices.pop();return paint();
     case 'check':return check();
     case 'hint':return help();
     case 'miss':case 'cut':return submit(b.dataset.q);
     case 'errors':return begin(true);
     case 'match':return match();
     case 'pair':return pair(b);
     case 'listen':return listenStart();
     case 'hold':listen.paused=!listen.paused;return listenNext();
     case 'skip':return skip();
     case 'show':case 'unlock':return reveal(i);
     case 'close':return b.closest('dialog').close();
   }
 }
 document.addEventListener('click',ev=>{
   const b=ev.target.closest('[data-q]');if(!b||b.disabled||!b.isConnected)return;
   ev.preventDefault();event(b);
 });
 document.addEventListener('change',ev=>{
   const pref=ev.target.dataset.qswitch;
   if(['advance','voice'].includes(pref)){
     const d=data();d[pref]=ev.target.checked;save();
     if(pref==='voice'){
       silence();
       const r=d.round,q=r?.q;
       if(d.voice&&screen==='run'&&(r?.detail||r?.feedback||['read','hear','dictate'].includes(q?.kind)))speak(dictById(r.detail||r.feedback||q.id).kana);
     }
     return;
   }
   const k=ev.target.dataset.qpref;if(!k)return;
   const d=data(),v=ev.target.value;
   if(k==='limit')S.jp.garden.limit=+v;else if(['size','book','mode'].includes(k))d[k]=k==='size'?+v:v;
   save();desk();
 });
 document.addEventListener('input',ev=>{
   if(ev.target.id==='q-input'){draft=ev.target.value;one('.q-spelling').textContent=Q.kana(draft,false)}
   if(ev.target.id==='q-search')lookupWords(ev.target.value);
 });
 document.addEventListener('keydown',ev=>{
   if(CUR!=='/jp/quest'||screen!=='run'||ev.ctrlKey||ev.metaKey||ev.altKey||ev.isComposing||ev.repeat||document.body.classList.contains('modal-open'))return;
   const key=ev.key;
   if(ev.target.closest('input,textarea,select')&&ev.target.id!=='q-input')return;
   if(/^[1-4]$/.test(key)&&one('.q-options')){ev.preventDefault();ev.stopImmediatePropagation();choose(+key-1)}
   if(key==='Enter'&&(ev.target.id==='q-input'||one('[data-q=next]')&&!ev.target.closest('button'))){
     ev.preventDefault();ev.stopImmediatePropagation();
     if(ev.target.id==='q-input')check();else one('[data-q=next]').click();
   }
 },true);
 window.astraPage=path=>{
   if(!Object.hasOwn(routes,path))return false;
   setCrumbs([{h:'#/',t:'群星学院'},{t:routes[path]}],routes[path]);renderTopbar();
   if(path==='/repair/training'){data();Workshop.start(main);return true}
   if(path==='/jp/quest')desk();else if(path==='/lounge')lounge();else gallery();
   return true;
 };
 function slot(el,key,id){
   if(el&&!el.style.getPropertyValue(key))el.style.setProperty(key,'url("'+art(id)+'")');
 }
 function decorate(){
   for(const el of main.querySelectorAll('.aa-archive,.g-tech,.aa-studio,.main[data-path="/embedded"]>.pagehead'))slot(el,'--dome','dome');
   for(const el of main.querySelectorAll('.g-jp,.g-poem,.mu-hero'))slot(el,'--study-window','study-window');
   slot(one('.side-note'),'--assistant','poculum');
   for(const el of document.querySelectorAll('.empty,.aa-assistant,.main[data-path="/stats"]>.pagehead'))slot(el,'--assistant','pupil');
   for(const [sel,id] of [['.g-jp','lumen'],['[data-path="/embedded"]>.pagehead','vitrum']]){
     const el=one(sel);
     if(el&&!one('.faculty-art',el))el.insertAdjacentHTML('beforeend',picture(id,id==='lumen'?'缇娅在讲解':'戴眼镜的缇娅','faculty-art'));
   }
   slot(one('[data-path="/stats"]>.pagehead'),'--visitor','cat-wave');
   for(const el of main.querySelectorAll('.empty'))slot(el,'--visitor','hmm');
   Firmament.install();
   const h=one('.aa-studio,.g-tech');if(h&&!one('.q-lab',h))h.insertAdjacentHTML('beforeend',picture('lab','缇娅检查电路板','q-lab'));
   const banner=one('.g-land,.g-jp');
   if(banner&&!one('#q-search'))banner.insertAdjacentHTML('afterend',searchBox());
   if(banner?.classList.contains('g-jp')){
     const row=one('.btnrow',banner);
     row?.insertAdjacentHTML('afterbegin',link('jp/quest','背词闯关　›','q-primary'));
   }
 }
 const dispatchPage=window.dispatch;
 window.dispatch=function(path,...args){
   if(main.dataset.path==='/jp/quest')pause();
   document.body.classList.remove('game-modal');screen='other';one('#q-lightbox')?.remove();
   const result=dispatchPage.call(this,path,...args);
   decorate();mascot();return result;
 };
 new MutationObserver(()=>slot(one('.side-note'),'--assistant','poculum')).observe(one('#sidebar'),{childList:true});
 window.addEventListener('pagehide',()=>{if(CUR==='/jp/quest')pause()});
})();
