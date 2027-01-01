/* Decorative artwork is scoped to the page. The dials read the same round as the lesson. */
const Firmament=(()=>{
 const root=document.getElementById('main');
 const stars='M0 -12 Q1 -1 8 0 Q1 1 0 12 Q-1 1 -8 0 Q-1 -1 0 -12Z';
 const star=(x,y,s=1,fill='currentColor')=>`<path transform="translate(${x} ${y}) scale(${s})" fill="${fill}" stroke="none" d="${stars}"/>`;
 const lone=`<svg aria-hidden="true" viewBox="-10 -13 20 26">${star(0,0)}</svg>`;
 const ornament=`<svg class="ac-ornament" viewBox="0 0 240 26" aria-hidden="true" fill="none"><path stroke="currentColor" d="M1 13H87L96 9L105 13L96 17L87 13H106M134 13H153L144 9L135 13L144 17L153 13H239"/><path d="M109 13l11-11 11 11-11 11z" stroke="currentColor" stroke-width=".65"/>${star(120,13,.75)}${star(12,13,.34)}${star(228,13,.34)}</svg>`;
 const eight=`<svg aria-hidden="true" viewBox="-20 -20 40 40" fill="none"><path d="M-12 -12L12 12M-12 12L12 -12M0 -19V19M-19 0H19" stroke="currentColor" stroke-width=".8"/><circle r="12" stroke="currentColor" stroke-width=".7"/>${star(0,0,1.4)}</svg>`;
 const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const scene=`<svg class="ac-sky" viewBox="0 0 1600 950" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
  <g stroke="currentColor" stroke-width=".85" opacity=".62">
   <path d="M-44 619Q789 -153 1600 175T2160 643M-44 627Q789 -145 1600 183T2160 651M26 1005Q454 489 1441 898M671 -128Q1221 584 1778 463M-40 44L118 169 199 149 268 257 374 147 534 181 617 120 727 171M1603 150L1454 205 1478 259 1390 340 1274 286 1303 211 1454 205 1517 78 1573 99M1481 785L1542 674 1414 648 1347 696 1300 645 1205 737 1110 696M-30 902L88 736 130 776 241 701 335 803 420 770 587 897"/>
   <g transform="translate(1464 811) rotate(-28)"><ellipse rx="490" ry="194"/><ellipse rx="500" ry="199"/><ellipse rx="370" ry="370"/><path d="M-370 0L0 -370 370 0 0 370Z"/><path d="M0 -505V510M-520 0H518" stroke-dasharray="9 7"/></g>
   <g transform="translate(171 177)"><circle r="260"/><circle r="270" stroke-dasharray="1 6"/><path d="M-260 0L0 -260 260 0 0 260Z"/></g>
  </g>
  ${[[118,169],[199,149],[268,257],[374,147],[534,181],[617,120],[727,171],[1454,205],[1478,259],[1390,340],[1274,286],[1303,211],[1517,78],[1573,99],[1481,785],[1542,674],[1414,648],[1347,696],[1300,645],[1205,737],[1110,696],[88,736],[130,776],[241,701],[335,803],[420,770],[587,897]].map(([x,y],i)=>i%3?`<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>`:star(x,y,1.2,'var(--ac-brass)')).join('')}
  ${times(156,i=>star((i*593+107)%1597,(i*i*173+61)%949,[.13,.23,.42,.15,.3,.56][i%6],i%4?'currentColor':'var(--ac-brass)'))}
 </svg>`;
 const dial=(n,count)=>{
   const ratio=Math.max(0,Math.min(1,n/Math.max(1,count)));
   return `<svg class="ac-dial" viewBox="-136 -135 272 270" aria-hidden="true" fill="none" stroke="currentColor">
    <g stroke-width=".85">
    <circle r="112" opacity=".65"/><circle r="104" stroke-dasharray="1 5.535"/><circle r="91" stroke="var(--ac-brass)"/>
    <path opacity=".6" d="M0 -112L97 56H-97ZM0 112L-97 -56H97Z"/><path d="M0 -129L129 0 0 129 -129 0Z" opacity=".55"/>
    <ellipse rx="134" ry="29" transform="rotate(-32)" stroke="var(--ac-brass)"/>
    <circle r="68" fill="var(--panel)" stroke="var(--line)"/>
    ${times(60,i=>`<path transform="rotate(${i*6})" d="M0 -112v${i%5?3:8}"/>`)}
    ${times(4,i=>`<g transform="rotate(${i*90})">${star(0,-121,1.04,'var(--ac-brass)')}</g>`)}
    </g><circle r="78" stroke="var(--line)" stroke-width="4"/>
    <circle r="78" stroke="var(--accent2)" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="${ratio*100} 100" transform="rotate(-90)"/>
    ${times(Math.min(60,count),i=>`<circle transform="rotate(${360*i/count})" cy="-91" r="${i<n?4:2.5}" fill="${i<n?'var(--gold2)':'var(--panel)'}" stroke="var(--ac-brass)"/>`)}
    ${star(0,-43,.87,'var(--ac-brass)')}</svg>`;
 };
 const arch=`<svg class="ac-arch" viewBox="0 0 420 524" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M30 500V209A180 180 0 0 1 390 209V500M23 500V209A187 187 0 0 1 397 209V500"/>
    <path d="M13 499V207Q13 87 111 33M407 499V207Q407 87 309 33" opacity=".9"/>
    <path d="M18 291L18 157 111 49 209 12 309 49 402 157 402 291" opacity=".72"/>
    <path d="M6 208L26 184 46 208 26 232ZM374 208L394 184 414 208 394 232ZM172 24L210 4 248 24 210 45Z"/>
    ${star(26,208,1.3)}${star(394,208,1.3)}${star(210,23,1.75)}
    ${times(17,i=>`<circle transform="rotate(${(i-8)*10} 210 209)" cx="210" cy="22" r="${i%4?1.7:3.4}" fill="var(--panel)"/>`)}
    <path d="M1 416v40M419 416v40M35 479H385" stroke-dasharray="2 4"/>
 </svg>`;
 const portraits=[
  ['auris','侧耳倾听'],['lumen','星光讲义'],['penna','羽笔与墨水'],['orbis','掌中星辰'],
  ['vitrum','镜片之后'],['poculum','茶歇'],['stella','授星礼'],['cantus','八音盒'],
  ['bravo','默许'],['curiosa','再思量'],['gaudia','一颗星'],['iterum','托腮']
 ];
 const scenes=[['aurora','晨光书库'],['nix','雪桥极光'],['flos','紫藤初绽'],['noctis','夜曲'],['loggia','月下回廊']];
 let landscape=-1;
 function panorama(home){
   if(landscape<0){
     let last=-1;
     try{last=scenes.findIndex(a=>a[0]===localStorage.getItem('astrorum.panorama'))}catch{}
     landscape=(last+1)%scenes.length;
   }
   const nav=document.createElement('nav');
   nav.className='nova-slides';nav.setAttribute('aria-label','书房画卷');
   nav.innerHTML='<button data-move="-1" aria-label="上一幅画卷">‹</button><span aria-live="polite"></span>'+
    scenes.map(([id,name],i)=>`<button class="pip" data-at="${i}" title="${name}" aria-label="${name}"></button>`).join('')+
    '<button data-move="1" aria-label="下一幅画卷">›</button>';
   home.append(nav);
   function show(n){
     landscape=(n+scenes.length)%scenes.length;
     const [id,name]=scenes[landscape];
     try{localStorage.setItem('astrorum.panorama',id)}catch{}
     home.dataset.scene=id;
     home.style.setProperty('--loggia','url("'+asset(id)+'")');
     nav.querySelector('span').textContent=name;
     nav.querySelectorAll('.pip').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===landscape)));
   }
   nav.onclick=ev=>{
     const b=ev.target.closest('button');if(!b)return;
     show(b.dataset.move?landscape+Number(b.dataset.move):Number(b.dataset.at));
   };
   show(landscape);
 }
 const collection=[...scenes.map(([id,t])=>[id,'缇娅 · '+t,0]),...portraits.map(([id,t])=>[id,'缇娅 · '+t,0])];
 // Keep the large transparent paintings out of the repeatedly parsed card markup.
 const sources=new Map();
 function asset(key){
   if(sources.has(key))return sources.get(key);
   const raw=astraArt(key);
   try{
     const bytes=atob(raw.slice(raw.indexOf(',')+1)),view=new Uint8Array(bytes.length);
     for(let i=0;i<bytes.length;i++)view[i]=bytes.charCodeAt(i);
     sources.set(key,URL.createObjectURL(new Blob([view],{type:'image/webp'})));
   }catch{sources.set(key,raw)}
   return sources.get(key);
 }
 const picture=(key,alt='',className='')=>`<img class="${className}" alt="${alt}" src="${asset(key)}" decoding="async" draggable="false">`;
 function pose(q,r){
   if(r.detail)return r.repeatMiss?'iterum':'curiosa';
   if(r.feedback)return r.correction?'lumen':r.combo%3?'bravo':'gaudia';
   if(q.missed)return q.out.length>1?'iterum':'curiosa';
   if(q.hints)return 'lumen';
   if(q.kind==='picta')return ['vitrum','lumen','penna','poculum','cantus','auris'][r.step%6];
   return ({read:'lumen',hear:'auris',type:'penna',dictate:'auris',gap:'vitrum'})[q.kind]||'orbis';
 }
 const script=[
   '先听完这一遍，再选也来得及。','读懂词义，再看选项。','动笔吧，我在看。','今天从哪一页开始？',
   '看前后文，留意搭配。','喝口茶，稍微歇一下。','这一颗星，归你了。','跟着声音，把读音记下来。',
   '嗯，答对了。','看看前后的词，想想它的用法。','这一颗星，替你收着。','又是这个词。慢一点，我等你。'
 ];
 function quote(i){
   return `<span>${script[i]}</span>`;
 }
 function portrait(key){
   const idx=portraits.findIndex(x=>x[0]===key);
   return `<aside class="ac-portrait" aria-label="缇娅立绘" data-index="${idx}" data-origin="${idx}">
    <div class="ac-window">
      <div class="ac-night" style="--night:url('${asset('sky')}')"></div>${arch}
      <button class="ac-open" type="button" data-paint="view" aria-label="放大欣赏缇娅立绘">${picture(key,'缇娅 · '+portraits[idx][1],'ac-figure')}</button>
      <div class="ac-sign"><i lang="la">Tia</i><span lang="la">CUSTOS BIBLIOTHECAE</span></div>
    </div>
    <div class="ac-caption">
      <button type="button" aria-label="上一幅立绘" data-paint="prev">‹</button>
      <div>${quote(idx)}</div>
      <button type="button" aria-label="下一幅立绘" data-paint="next">›</button>
    </div>
    <div class="ac-gems">${portraits.map(([k,t],i)=>`<button aria-label="${t}" type="button" data-paint="${i}" aria-pressed="${i===idx}"></button>`).join('')}</div>
   </aside>`;
 }
 document.addEventListener('click',ev=>{
   const btn=ev.target.closest('button[data-paint]');
   if(!btn)return;
   const el=btn.closest('.ac-portrait'),op=btn.dataset.paint;
   let i=Number(el.dataset.index);
   if(op==='view'){
     const dialog=document.createElement('dialog');dialog.id='q-lightbox';
     dialog.innerHTML=picture(portraits[i][0],portraits[i][1])+
       `<div class="q-row">缇娅 · ${portraits[i][1]}<button class="btn sm" type="button" data-q="close">关闭</button></div>`;
     dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();return;
   }
   i=(op==='prev'?i+portraits.length-1:op==='next'?i+1:Number(op))%portraits.length;
   el.dataset.index=i;el.querySelector('.ac-caption div').innerHTML=quote(i);
   el.querySelector('.ac-open').innerHTML=picture(portraits[i][0],'缇娅 · '+portraits[i][1],'ac-figure');
   el.querySelectorAll('.ac-gems button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 });
 function react(key){
   const el=root.querySelector('.ac-portrait'),mobile=root.querySelector('.ac-mobile');
   if(!el)return;
   const index=portraits.findIndex(a=>a[0]===key),origin=Number(el.dataset.origin);
   const set=i=>{
     const [id,name]=portraits[i];el.dataset.index=i;
     el.querySelector('.ac-caption div').innerHTML=quote(i);
     el.querySelector('.ac-open').innerHTML=picture(id,'缇娅 · '+name,'ac-figure');
     el.querySelectorAll('.ac-gems button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
     if(mobile)mobile.src=asset(id);
   };
   set(index);
   setTimeout(()=>{if(el.isConnected&&Number(el.dataset.index)===index)set(origin)},1700);
 }
 function lesson(r,top,stats,controls,content){
   const q=r.q,kind=q?.kind||'',count=r.total;
   const progress=r.mode==='picta'?r.cleared:r.stages?r.cleared*3+r.queue.reduce((sum,id)=>sum+r.stages[id],0):r.cleared;
   const total=count*(r.stages&&r.mode!=='picta'?3:1);
   const title=r.detail?'Repetitio':r.feedback?'Optime':({picta:'Memoria',hear:'Ausculta',dictate:'Ausculta et scribe',read:'Lege',type:'Scribe',gap:'Comple sententiam'})[kind];
   const sidebar=`<aside class="ac-progress" aria-label="闯关进度">
      <div class="ac-smalltitle" lang="la">${lone} PROGRESSUS ${lone}</div>
      <div class="ac-clock">${dial(progress,total)}<div><b>${Math.floor(progress*100/total)}<i>%</i></b><small>本组进度</small></div></div>
      ${stats}${ornament}
      ${picture(pose(q,r),'缇娅','ac-mobile')}
      <div class="ac-keys"><div><kbd>1</kbd>–<kbd>4</kbd> 选择答案</div><div><kbd>↵</kbd> 拼读确认 / 继续</div></div>
   </aside>`;
   return `<div class="ac-lesson quest ${r.mode==='picta'?'pi-lesson':''}">${portrait(pose(q,r))}
    <div class="ac-center"><div class="q-top">${top}</div>${controls}
    <section class="q-paper ${r.detail||r.feedback?'q-review '+(r.detail?'wrong':'right'):'q-card'}">
     <div class="ac-rubric"><span></span>${lone}<i lang="la">${title}</i>${lone}<span></span></div>${content}
    </section>
    <div class="ac-epigraph" lang="la">${lone} Per aspera ad astra ${lone}</div></div>${sidebar}</div>`;
 }
 function desk(node){
   const roll=document.createElement('div');node.querySelector('.q-intro').style.setProperty('--study-window','url('+asset('study-window')+')');roll.className='ac-desk';
   node.before(roll);roll.innerHTML=portrait('vitrum');roll.append(node);
 }
 function install(){
   if(!document.querySelector('.ac-sky'))document.body.insertAdjacentHTML('afterbegin',scene);
   const gallery=root.querySelector('.ac-collection');
   if(gallery)gallery.style.setProperty('--vault','url("'+asset('sky')+'")');
   const home=root.querySelector('.g-land');
   if(home){
     home.querySelector('.aa-dean')?.remove();
     panorama(home);
     home.insertAdjacentHTML('afterbegin','<span class="ac-filigree">'+ornament+'</span>');
   }
   for(const [key,pic,latin] of [['repair','lab','Officina'],['jp','lumen','Lingua Iaponica'],['music','tia','Musica'],['embedded','vitrum','Technica']]){
     const tile=root.querySelector('.g-tile.'+key);
     if(tile)tile.insertAdjacentHTML('afterbegin',picture(pic,'','ac-tutor')+`<i lang="la">${latin}</i>`);
   }
   const headings={
     '/stats':['gaudia','Studia'], '/history':['penna','Memoria'], '/fav':['bravo','Thesaurus'], '/bookmarks':['penna','Signa'],
     '/wrong':['curiosa','Repetitio'], '/settings':['orbis','Ordo'], '/search':['lumen','Quaere'], '/jp/dict':['vitrum','Lexicon'],
     '/jp/haiku':['poculum','Poesis'], '/jp/course':['penna','Lectiones'], '/jp/grammar':['iterum','Grammatica'], '/jp/placement':['vitrum','Examen'],
     '/jp/review':['auris','Repetitio'], '/repair/ch':['penna','Libri'], '/repair/labs':['vitrum','Experimenta'],
     '/repair/devices':['lab','Instrumenta'], '/repair/workorders':['penna','Opera'], '/repair/quiz':['vitrum','Examen']
   };
   const info=headings[root.dataset.path],title=root.querySelector('.pagehead');
   if(info&&title&&!title.classList.contains('ac-heading')){
     title.classList.add('ac-heading');
     title.insertAdjacentHTML('afterbegin',`<div class="ac-tag" lang="la">${lone} ${info[1]}</div>`);
     title.insertAdjacentHTML('beforeend',picture(info[0],'','ac-tutor'));
   }
   for(const h of root.querySelectorAll('.g-head'))h.insertAdjacentHTML('beforeend','<span class="ac-rule">'+eight+'</span>');
   for(const [sel,t] of [['.g-jp .kicker','Lingua Iaponica'],['.aa-studio small','Officina'],['.mu-hero small','Musica']]){
     const k=root.querySelector(sel);
     if(k&&!k.querySelector('*'))k.innerHTML=`<span class="ac-faculty" lang="la">${lone} ${t}</span>`;
   }
 }
 return {collection,lesson,desk,install,ornament,lone,react,asset};
})();
