/* Music presentation. The V4 router calls these three functions. */
function pageMusic(){ AstraMusic.home(); }
function pageMusicChapter(id){ AstraMusic.chapter(id); }
function pageFretboard(){ AstraMusic.fretboard(); }
const AstraMusic = (() => {
 'use strict';
 const M=MusicCore, chapters=D.guitar?.chapters || [];
 const link='#/music', ch=id=>link+'/ch/'+id;
 const chapterById=id=>chapters.find(c=>c.id===id);
 const done=c=>!!S.progress['gch:'+c.id];
 const state=()=>S.music=M.restore(S.music,chapters);
 const saveMusic=()=>{ if(!save())toast('本次仅存于内存，请导出学习记录'); };
 const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>i+a);
 const option=(v,t,current)=>`<option value="${esc(v)}" ${v===current?'selected':''}>${esc(t)}</option>`;
 const select=(k,t,entries,p)=>`<label>${t}<select data-pref="${k}">${entries.map(([v,n])=>option(v,n,p[k])).join('')}</select></label>`;
 const direct=a=>a.map(v=>[v,v]);
 const checked=(c,s)=>s.answers[c.id]===c.quiz.answer;
 const art=`<svg class="mu-art" viewBox="0 0 300 190" aria-hidden="true" fill="none" stroke="currentColor">
 <circle cx="158" cy="96" r="78" stroke-opacity=".28"/><circle cx="158" cy="96" r="64" stroke-opacity=".2"/>
 <ellipse cx="158" cy="96" rx="144" ry="43" transform="rotate(-20 158 96)" stroke-opacity=".45"/>
 <path d="M24 52l46-22 36 27 57-33m47 129 42-40 28 29" stroke-opacity=".5" stroke-dasharray="3 4"/>
 <path d="M70 21l2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM250 102l2 9 9 2-9 2-2 9-2-9-9-2 9-2Z" fill="#f3cf93"/>
 <g transform="rotate(37 158 94)" stroke-width="1.6"><path d="M149 69C125 54 114 79 124 94C136 114 103 112 110 144C118 182 198 182 205 144C212 112 179 114 191 94C201 79 190 54 166 69" fill="#394571"/>
 <circle cx="158" cy="107" r="16"/><circle cx="158" cy="107" r="12" fill="#192542"/>
 <path d="M150 92V19l-3-9h22l-3 9v73Z" fill="#25355a"/>
 <path d="M150 30h16m-16 10h16m-16 10h16m-16 10h16m-16 10h16m-16 10h16M144 142h28"/>
 <path d="M155 16v126m6-126v126" stroke="#f1cf96" stroke-width=".9"/></g>
 </svg>`;
 function screen(body,title,sub){
   const main=$('#main');
   main.innerHTML=storageBanner()+'<div class="mu">'+body+'</div>';
   const list=[{t:'首页',h:'#/'},{t:'音乐学院',h:link}];
   if(sub)list.push({t:title});
   setCrumbs(list,title);
   return main.querySelector('.mu');
 }
 function home(){
   const s=state(), read=chapters.filter(done).length;
   const wrong=c=>s.answers[c.id]!==undefined&&!checked(c,s);
   const next=chapters.find(c=>c.id===s.last&&!done(c))||chapters.find(c=>!done(c))||chapters[0];
   const parts=[...new Set(chapters.map(c=>c.part))];
   const root=screen(`<section class="mu-hero">${art}<small>ASTRA ACADEMY　 /　 MUSIC</small>
    <h1>音乐学院</h1><p>吉他与乐理　·　${parts.length} 个单元，${chapters.length} 章</p>
    <div class="mu-row"><a class="btn" href="${ch(next.id)}">${read===chapters.length?'重新阅读':s.last?'继续学习':'开始学习'} · ${pad(next.id)} →</a>
    <a class="btn" href="${link}/fretboard">交互指板与听辨</a></div></section>
    <div class="mu-meter"><div><b>已读 ${read} / ${chapters.length}</b>　自测答对 ${chapters.filter(c=>checked(c,s)).length} 题</div>
    <progress aria-label="阅读进度" value="${read}" max="${chapters.length}"></progress></div>
    <div class="mu-row mu-filter"><input type="search" aria-label="搜索课程" placeholder="搜索乐理、技巧或练习…">
    <select aria-label="筛选学习状态"><option value="all">全部章节</option><option value="pending">尚未读完</option><option value="wrong">错题重练（${chapters.filter(wrong).length}）</option><option value="star">我的书签</option></select></div>
    <div class="mu-index"></div>`,'音乐学院');
   function list(){
     const q=root.querySelector('input').value.trim().toLowerCase(), filter=root.querySelector('select').value;
     const accept={all:()=>true,pending:c=>!done(c),wrong,star:c=>isBookmarked('music/ch/'+c.id)}[filter];
     const rows=parts.map((part,i)=>{
       const group=chapters.filter(c=>c.part===part);
       const visible=group.filter(c=>accept(c)&&[part,c.title,c.summary,c.detail,c.practice,c.quiz.q].join(' ').toLowerCase().includes(q));
       if(!visible.length)return '';
       return `<section><h2><small>${pad(i+1)}</small>${esc(part)}<span>${group.filter(done).length} / ${group.length}</span></h2>
        ${visible.map(c=>`<a class="mu-entry" href="${ch(c.id)}"><small>${pad(c.id)}</small><strong>${esc(c.title)}</strong>
        <span>${wrong(c)?'待订正':checked(c,s)?'答对':isBookmarked('music/ch/'+c.id)?'★':''} ${done(c)?'已读':'›'}</span></a>`).join('')}</section>`;
     }).join('');
     root.querySelector('.mu-index').innerHTML=rows||'<p role="status">当前条件下没有课程，试试清空关键词或切换筛选。</p>';
   }
   root.querySelector('input').oninput=list;
   root.querySelector('select').onchange=list;
   list();
 }
 function chapter(id){
   const c=chapterById(id);
   if(!c){screen('<p>没有这个章节。<a href="#/music">返回目录</a></p>','未找到章节',true);return;}
   const s=state(), path='music/ch/'+id;
   s.last=id; saveSoon();
   const node=screen(`<article class="mu-lesson">
     <div class="mu-row"><a class="btn sm" href="${link}">← 目录</a>
      <button type="button" class="btn sm" data-act="toggle-bm" data-p="${path}" data-t="${esc(c.title)}">${isBookmarked(path)?'★ 已加书签':'☆ 加入书签'}</button>
      <button class="btn sm" data-read></button></div>
     <p class="mu-eyebrow">${esc(c.part)}　/　第 ${pad(id)} 章</p>
     <h1>${esc(c.title)}</h1><p class="mu-intro">${esc(c.summary)}</p><p>${esc(c.detail)}</p>
     <section class="mu-box mu-practice"><h2>上手练习</h2><p>${esc(c.practice)}</p>
      <a href="${link}/fretboard?lesson=${id}" class="btn sm">打开指板 · ${M.names(s.prefs)[c.root]} ${M.patterns[c.shape][0]} ↗</a></section>
     <section class="mu-box"><h2>自测</h2><p>${esc(c.quiz.q)}</p>
     <div class="mu-row">${c.quiz.choices.map((a,i)=>`<button class="btn" data-answer="${i}">${'ABC'[i]}　${esc(a)}</button>`).join('')}</div>
     <div class="mu-feedback" role="status"></div></section>
     <nav class="mu-row">${id>1?`<a href="${ch(id-1)}">← 上一章</a>`:''}
     <a href="${link}">学院目录</a>${id<chapters.length?`<a href="${ch(id+1)}">下一章 →</a>`:''}</nav></article>`,c.title,true);
   const read=node.querySelector('[data-read]');
   function show(){
     read.setAttribute('aria-pressed',String(done(c)));read.textContent=done(c)?'✓ 已读 · 撤销':'标记已读';
     const v=s.answers[id];
     node.querySelectorAll('[data-answer]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.answer===v)));
     node.querySelector('.mu-feedback').textContent=v===undefined?'':(checked(c,s)?'答对了。':'再想想。')+c.quiz.why;
   }
   read.onclick=()=>{
     const key='gch:'+id;
     if(done(c))delete S.progress[key];else {S.progress[key]=Date.now();bumpActivity(1);}
     saveMusic(); show();
   };
   node.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{
     s.answers[id]=+b.dataset.answer;saveMusic();show();
   });
   show();
 }
 let context, voices=[], generation=0;
 function hush(){
   generation++;
   voices.forEach(v=>{try{v.stop()}catch{}}); voices=[];
 }
 window.addEventListener('hashchange',hush);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});
 async function hear(notes,target){
   hush();
   const ticket=generation;
   try {
     const Audio=window.AudioContext||window.webkitAudioContext;
     if(!Audio)throw Error();
     if(!context||context.state==='closed')context=new Audio();
     if(context.state!=='running')await context.resume();
     if(ticket!==generation||!target.isConnected)return;
     const t=context.currentTime+.015;
     notes.forEach((n,i)=>{
       const osc=context.createOscillator(), gain=context.createGain(), start=t+i*.65;
       osc.type='triangle';osc.frequency.value=M.frequency(n);
       gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.13,start+.012);
       gain.gain.exponentialRampToValueAtTime(.0001,start+.62);
       osc.connect(gain).connect(context.destination);
       osc.start(start);osc.stop(start+.65);voices.push(osc);
       osc.onended=()=>{osc.disconnect();gain.disconnect();};
     });
   }catch{target.textContent='试听不可用，请检查浏览器音频权限。指板仍可查看音名和频率。';}
 }
 function fretboard(){
   const lesson=chapterById(+parseHash().query.lesson);
   const node=screen(`<div class="mu-row"><a href="${link}">← 学院目录</a>
    ${lesson?`<a href="${ch(lesson.id)}">返回第 ${lesson.id} 章 · ${esc(lesson.title)}</a>`:''}</div>
    <p class="mu-eyebrow">GUITAR　 /　 标准调弦</p><h1>交互指板</h1><div id="fretboard-app"></div>`,'交互指板',true);
   mount(node.querySelector('#fretboard-app'),lesson);
 }
 function mount(root,lesson){
   const s=state(),p=lesson?{...s.prefs}:s.prefs;
   if(lesson)Object.assign(p,{root:lesson.root,shape:lesson.shape,capo:0,label:'音名'});
   root.innerHTML=`<section class="mu-box"><div class="mu-row mu-options"></div>
    <p class="mu-scale"></p>
    <div class="mu-scroll" tabindex="0" aria-label="可横向滚动的吉他指板"></div>
    <p class="mu-note" role="status">点品位试听。上方为一弦，数字为绝对品号，横向滚动可看高把位。</p>
    <small>实心圆为根音，浅色圆为所选音集，其余为音集外音。唱名按根音为 Do，音级按半音距离显示，等音可切换升降号。</small></section>
    <div class="mu-tools"><section class="mu-box"><h2>听辨音程</h2><p>先听两个音，判断上行的距离。</p>
    <div class="mu-row"><button class="btn pri" data-ear>出题试听</button><button class="btn" data-repeat disabled>再听一次</button></div>
    <div class="mu-row mu-choices"></div><div class="mu-feedback" role="status"></div></section>
    <section class="mu-box"><h2>音域移调</h2><p>输入原曲的最低音与最高音。</p>
    <div class="mu-row mu-range"></div><p class="mu-result" role="status"></p></section></div>`;
   const get=q=>root.querySelector(q);
   function options(){
     get('.mu-options').innerHTML=[
       select('root','实际根音',M.names(p).map((x,i)=>[i,x]),p),
       select('shape','音阶或和弦',Object.entries(M.patterns).map(([k,v])=>[k,v[0]]),p),
       select('capo','变调夹',range(0,12).map(i=>[i,i?i+' 品':'无']),p),
       select('label','显示',direct(['音名','唱名','音级']),p),
       select('spell','等音',direct(['升号','降号']),p)
     ].join('');
     const oct=range(36,96).map(i=>[i,M.name(i,p)]);
     get('.mu-range').innerHTML=select('low','最低音',oct,p)+select('high','最高音',oct,p)+
       select('shift','移动半音',range(-12,12).map(i=>[i,i>0?'+'+i:String(i)]),p);
   }
   function trans(){
     const r=M.transpose(p);
     get('.mu-result').textContent=r?'移调后　'+r.map(n=>M.name(n,p)).join(' — ')+'　·　跨度 '+(p.high-p.low)+' 半音':'最低音不能高于最高音。';
   }
   function draw(){
     const frets=range(p.capo,24), names=M.names(p);
     get('.mu-scale').textContent=names[p.root]+' '+M.patterns[p.shape][0]+'　·　'+M.patterns[p.shape][1].map(i=>names[(p.root+i)%12]).join('  ')+
       (p.capo?'　／　指型根音 '+names[(12+p.root-p.capo)%12]:'');
     const neck=get('.mu-scroll');
     neck.innerHTML=`<table class="mu-neck"><thead><tr><th>弦</th>${frets.map(f=>`<th scope="col">${f===p.capo?(f?'夹 '+f:'空弦'):f}</th>`).join('')}</tr></thead>
       <tbody>${range(1,6).map(i=>`<tr><th scope="row">${i} · ${M.name(M.strings[i-1],p)}</th>${frets.map(f=>{
         const pos=M.position(p,i,f);
         return `<td><button data-string="${i}" data-fret="${f}" aria-label="${i}弦 ${f}品 ${M.name(pos.midi,p)}" class="${pos.offset===0?'is-root':pos.member?'is-in':''}">${pos.label}</button></td>`;
       }).join('')}</tr>`).join('')}</tbody></table>`;
     get('.mu-note').textContent='点品位试听。上方为一弦，数字为绝对品号，横向滚动可看高把位。';
   }
   root.onchange=ev=>{
     const k=ev.target.dataset.pref;
     if(!k||!Object.hasOwn(p,k))return;
     p[k]=typeof p[k]==='number'?Number(ev.target.value):ev.target.value;
     if(k==='spell'){options();get('[data-pref="spell"]').focus();}
     if(!['low','high','shift'].includes(k))draw();
     if(k==='capo')get('.mu-scroll').scrollLeft=0;
     if(lesson)Object.assign(s.prefs,{low:p.low,high:p.high,shift:p.shift,spell:p.spell});
     trans();saveMusic();
   };
   get('.mu-scroll').onclick=ev=>{
     const key=ev.target.closest('button[data-fret]');if(!key)return;
     get('.mu-neck .is-chosen')?.classList.remove('is-chosen');key.classList.add('is-chosen');
     const {string,fret}=key.dataset, pos=M.position(p,+string,+fret), out=get('.mu-note');
     out.textContent=string+' 弦 '+fret+' 品'+(p.capo?'（相对 '+pos.relative+' 品）':'')+'　'+M.name(pos.midi,p)+' · '+pos.hz.toFixed(2)+' Hz　'+
       (pos.offset?M.intervals[pos.offset]+'（根音上方，折合八度内）':'根音');
     hear([pos.midi],out);
   };
   let pair;
   const report=get('.mu-feedback'), repeat=get('[data-repeat]'), choices=get('.mu-choices');
   get('[data-ear]').onclick=ev=>{
     const intervals=[3,4,5,7,12], base=48+Math.floor(Math.random()*12);
     pair=[base,base+intervals[Math.floor(Math.random()*intervals.length)]];
     report.textContent='';ev.target.textContent='换一题';repeat.disabled=false;
     choices.innerHTML=intervals.map(d=>`<button class="btn sm" data-distance="${d}">${M.intervals[d]}</button>`).join('');
     hear(pair,report);
   };
   repeat.onclick=()=>hear(pair,report);
   choices.onclick=ev=>{
     if(!ev.target.hasAttribute('data-distance'))return;
     const d=pair[1]-pair[0];
     report.textContent=+ev.target.dataset.distance===d?'答对了。'+pair.map(n=>M.name(n,p)).join(' → ')+'，相距 '+d+' 个半音。':'再听一次，试着在一根弦上数半音。';
   };
   options(); draw(); trans();
 }
 return {home,chapter,fretboard,mount};
})();
window.WJT_FRETBOARD={mount:AstraMusic.mount};

