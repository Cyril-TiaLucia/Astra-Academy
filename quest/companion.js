/* One persistent mount. All gestures are local to the white dragon. */
function makeCompanion({data,art,action,help,inRound}){
 const el=document.createElement('div');
 el.id='q-pet';document.body.append(el);
 const clamp=(x,a,b)=>Math.min(Math.max(a,x),Math.max(a,b));
 // CrossPet / gpt-astra, CC BY-NC-SA 4.0. See ART-CREDITS.md.
 const frames='annoyed asking busy_left busy_right coaxed dizzy drawing drink edge_left edge_left_peek edge_right edge_right_peek forgiven greet_afternoon greet_dawn greet_evening greet_morning greet_night greet_noon hum idle-2 idle-3 idle-blink idle listening pat proud puffed reading redhot running searching sleeping stretch sulk surprised thinking writing yawn'.split(' ');
 const aliases={pupil:'idle',steam:'redhot',pout:'puffed',startle:'surprised',banner:'proud',
   joy:'forgiven',nap:'sleeping',hmm:'thinking',cookie:'drink',candy:'coaxed',pudding:'greet_noon',
   magic:'drawing',book:'reading'};
 const greeting=()=>{const h=new Date().getHours();return 'greet_'+(h<5?'night':h<8?'dawn':h<11?'morning':h<14?'noon':h<18?'afternoon':h<22?'evening':'night')};
 let first=true,lastAction=Date.now(),blinkTask=0;
 const moods=['pupil','dizzy','pout','steam','sulk'];
 const comments=['','慢一点，书上的字在转……','再晃就不理你了。','角都要冒烟了！','……本龙要面壁。'];
 let message=0,hover=0,idle=0,lastMove=0,frame=0,drag=null,ignore=false,gesture=0;
 let ctx=null,menu=null,walk=0,pressCount=0;
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('reduce-motion');
 const hidden=()=>document.hidden||document.fullscreenElement||document.querySelector('dialog[open],.modal-open,.nav-open,.game-modal');
 function state(){
   const d=data();
   if(!d.pet||typeof d.pet!=='object'||Array.isArray(d.pet))d.pet={};
   const v=d.pet;
   v.bubble=clamp(Number(v.bubble)||100,60,150);
   v.scale=clamp(Number(v.scale)||100,60,150);
   v.x=clamp(Number.isFinite(v.x)?v.x:1,0,1);
   v.y=clamp(Number.isFinite(v.y)?v.y:.88,0,1);
   v.temper=clamp(Number.isInteger(v.temper)?v.temper:0,0,4);
   return v;
 }
 function chirp(){
   if(state().muted||!window.AudioContext)return;
   try{
     ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume().catch(()=>{});
     const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();
     o.frequency.setValueAtTime(940,t);o.frequency.exponentialRampToValueAtTime(480,t+.085);
     g.gain.setValueAtTime(.02,t);g.gain.exponentialRampToValueAtTime(.0001,t+.09);
     o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.1);
   }catch{}
 }
 function bounds(){
   const w=el.offsetWidth;
   return {w,x:Math.max(0,innerWidth-w-10),y:Math.max(0,innerHeight-w-14)};
 }
 function place(x,y){
   const {w}=bounds();
   el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';
   el.classList.toggle('flipped',x+w/2<innerWidth/2);
   el.classList.toggle('below',y<120);
   if(menu)positionMenu();
 }
 function layout(){
   const v=state(),fold=data().folded;
   el.style.setProperty('--pet-type',v.bubble/100);
   el.style.width=(fold?36:Math.round((innerWidth<620?73:105)*v.scale/100))+'px';
   const {w,x,y}=bounds();let left=5+x*v.x,top=5+clamp(y*v.y+walk,0,y);
   const peek=v.edge&&!fold&&!el.matches(':hover,:focus-within')&&!menu&&!v.locked;
   if(peek)left+=v.x===0?-w*.32:w*.32;
   // Keep answer controls, cards and the game playable even after zoom or a scroll.
   const protectedUI=innerWidth<860||!!document.querySelector('.pi-shelf,.pi-flip,.q-card,.q-match,#q-game,.bench-map,.s-paper,.mu-neck,.q-review,.aa-studio,.g-land,.g-jp,.mu-hero');
   if(protectedUI&&!drag&&!menu&&!v.locked){
     const candidates=[...document.querySelectorAll('main input,main select,main iframe,main [role=button],main a,main button,main summary,.topbar,main .q-top,.q-switches,.q-stats,.ac-gems,.ac-caption,.ac-clock,.ac-keys,.ac-mobile,.q-card .steps,main .q-spelling,.q-card p,.pi-sentence,#q-hint:not(:empty),main .q-pitch,main .bench-response:not(:empty)')].map(b=>b.getBoundingClientRect()).filter(r=>r.bottom>0&&r.top<innerHeight);
     const banner=document.querySelector('.g-land')?.getBoundingClientRect();
     if(banner){
       const edge=banner.left+banner.width*.87;
       candidates.push(innerWidth<860?banner:{left:banner.left,right:edge,width:edge-banner.left,top:banner.top,bottom:banner.bottom});
     }
     const clue=document.getElementById('q-clue');
     if(clue){
       const text=document.createRange();text.selectNodeContents(clue);
       candidates.push(...text.getClientRects());
     }
     const overlap=(l,t)=>candidates.some(r=>{
       return r.width&&r.right>l&&r.left<l+w&&r.bottom>t&&r.top<t+w;
     });
     if(overlap(left,top)){
       const stops=[y,5,y*.12,y*.3,y*.6,y*.44,y*.76];
       if(clue)stops.unshift(clue.getBoundingClientRect().top-3);
       const safe=stops.find(t=>t>=5&&t<=y&&!overlap(left,t));
       if(safe!==undefined)top=safe;
       else if(banner&&innerWidth>=860&&v.x>.85&&banner.bottom>180&&banner.top<innerHeight-w){
         // Park against the outside of the arch, beyond the portrait and call to action.
         top=clamp(banner.top+12,65,Math.min(y,banner.bottom-w));
       }else if(!el.matches(':hover,:focus-within')&&!fold){
         const lip=Math.min(34,w*.42);
         left=v.x<.5?lip-w:innerWidth-lip;
         top=stops.find(t=>t>=5&&t<=y&&!overlap(left,t))??top;
       }
     }
   }
   place(left,top);
 }
 function close(){
   clearTimeout(hover);
   if(!menu)return;
   menu.remove();menu=null;el.querySelector('[data-q=pet]')?.setAttribute('aria-expanded','false');layout();
 }
 function face(name,line=''){
   const img=el.querySelector('img');if(!img)return;
   let pose=aliases[name]||name;
   if(name==='pupil'&&state().edge)pose='edge_'+(state().x===0?'left':'right')+(el.matches(':hover')?'_peek':'');
   showFrame(img,pose);img.dataset.pose=name;

   const note=el.querySelector('[role=status]');note.textContent=line;
   el.dataset.mood=state().temper;
 }
 function showFrame(img,pose){
   const n=Math.max(0,frames.indexOf(pose));
   img.style.left=-(n%7)*100+'%';img.style.top=-Math.floor(n/7)*100+'%';img.dataset.action=frames[n];
 }
 function blink(){
   clearTimeout(blinkTask);
   blinkTask=setTimeout(()=>{
     const img=el.querySelector('img');
     if(!hidden()&&!drag&&!reduced()&&!menu&&img?.dataset.action==='idle'){
       showFrame(img,'idle-blink');
       setTimeout(()=>{if(img.dataset.action==='idle-blink')showFrame(img,'idle')},165);
     }
     blink();
   },3150+Math.random()*3050);
 }
 function rest(){
   clearTimeout(message);message=0;
   face(moods[state().temper]);
 }
 function say(name,line,ms=3300,force=false){
   if(data().folded)return;
   clearTimeout(message);
   const v=state();
   if(v.temper&&!force)name=moods[v.temper];
   face(name,line);
   message=setTimeout(rest,ms);
 }
 function pet(){
   const v=state();
   if(v.temper){
     v.temper--;save();chirp();
     return say(v.temper?moods[v.temper]:'joy',v.temper?'再摸摸……':'好吧，原谅你了。',2400,true);
   }
   if(inRound())return help();
   chirp();pressCount++;
   say('pat',['这页读完就休息一会儿。','摸头可以，角要轻一点。','我的呆毛都让你揉弯了。'][pressCount%3]);
 }
 function extra(op){
   const v=state();
   if(op==='rub')return pet();
   const acts={read:['reading','这一页我陪你读。'],hum:['hum','♪ ……'],tea:['drink','小心，刚泡的。'],draw:['drawing','别动，快画好了。'],look:['searching','藏在哪里了……'],think:['thinking','让我想一下。'],listen:['listening','我在听。'],write:['writing','这句值得记下来。']};
   if(acts[op])return say(...acts[op],4200);
   if(op==='poke'){chirp();return say('startle','欸？你戳到本龙了。')}
   if(op==='cookie'||op==='candy'){chirp();return say(op,op==='cookie'?'咔嚓。酥得掉了一书页的渣……':'星糖还是紫色的最好吃。',3200,true)}
   if(op==='feed'){chirp();return say('pudding',v.temper?'布丁收下了，还得摸摸头。':'焦糖脆壳，给你留一口。',3200,true)}
   if(op==='nap')return say('nap','让我眯一会儿……',9000);
   if(op==='wave')return say('banner','出发吧，Master。');
   if(op==='home'){Object.assign(v,{x:1,y:.88,edge:false});walk=0}
   if(['locked','muted','still'].includes(op))v[op]=!v[op];
   save();layout();syncMenu();
 }
 function positionMenu(){
   const r=el.getBoundingClientRect(),size=menu.offsetWidth;
   const l=r.left+r.width/2<innerWidth/2?r.right+5:r.left-size-5;
   menu.style.left=clamp(l,5,innerWidth-size-5)+'px';
   menu.style.top=clamp(r.top+r.height/2-menu.offsetHeight/2,5,innerHeight-menu.offsetHeight-5)+'px';
 }
 function syncMenu(){
   if(!menu)return;
   const v=state();
   for(const [key,texts] of Object.entries({locked:['待在原地','解除锁定'],muted:['静音','开启音效'],still:['关闭漫步','开启漫步']})){
     const b=menu.querySelector('[data-p="'+key+'"]');b.textContent=texts[+!!v[key]];b.setAttribute('aria-pressed',!!v[key]);
   }
   for(const input of menu.querySelectorAll('[data-scale]'))input.nextElementSibling.textContent=v[input.dataset.scale]+'%';
 }
 function open(){
   clearTimeout(hover);if(menu||drag||hidden()||data().folded)return;
   menu=document.createElement('section');menu.id='pet-menu';menu.setAttribute('aria-label','小缇娅的动作与偏好');
   menu.innerHTML=`<div class="pet-orbit">${[['rub','摸头'],['feed','布丁'],['wave','得意'],['nap','打盹'],['poke','戳戳']].map(([k,s],i)=>`<button data-p="${k}" style="--angle:${72*i-90}deg">${s}</button>`).join('')}<button class="pet-close" data-p="close" aria-label="关闭圆盘">×</button></div>
     ${[['scale','大小'],['bubble','气泡']].map(([k,t])=>`<label>${t} <input data-scale="${k}" type="range" min="60" max="150" step="5" value="${state()[k]}"><output></output></label>`).join('')}
     <details class="pet-actions"><summary>陪伴动作 · 群星</summary><div class="pet-tools">${[['read','看书'],['write','做笔记'],['think','思考'],['listen','倾听'],['draw','画画'],['look','找东西'],['tea','喝茶'],['hum','哼歌']].map(([id,title])=>`<button data-p="${id}">${title}</button>`).join('')}</div></details>
     <div class="pet-tools"><button data-p="cookie">喂饼干</button><button data-p="candy">喂星糖</button><button data-p="locked"></button><button data-p="still"></button><button data-p="muted"></button><button data-p="home">回到原位</button><a href="#/lounge">休息室</a><a href="#/jp/quest">背词闯关</a></div>
     <small class="pet-credit" title="https://github.com/lokicorvus/crosspet/tree/397864f8b1d9b20f15181ad26bc5e738cddf3fe6/characters/gpt-astra · https://creativecommons.org/licenses/by-nc-sa/4.0/">CrossPet · 群星　/　ZipZipPipe 原设<br>CC BY-NC-SA 4.0 · 缩放拼图</small>`;
   document.body.append(menu);menu.querySelector('details').ontoggle=()=>{if(menu)positionMenu()};
   menu.addEventListener('input',ev=>{state()[ev.target.dataset.scale]=+ev.target.value;save();layout();syncMenu()});
   menu.addEventListener('click',ev=>{
     const k=ev.target.dataset.p;
     if(!k){if(ev.target.closest('a'))close();return}
     if(['locked','muted','still'].includes(k))return extra(k);
     close();if(k!=='close')extra(k);
   });
   el.querySelector('[data-q=pet]').setAttribute('aria-expanded','true');syncMenu();layout();
 }
 function wake(){
   clearTimeout(idle);idle=setTimeout(think,15000);
 }
 function think(){
   wake();const v=state();
   if(hidden()||drag||menu||message||v.temper||data().folded||el.matches(':hover'))return;
   if(!v.still&&!v.locked&&!reduced()&&(v.x===0||v.x===1)){
     walk=clamp(walk+(Math.random()>.5?1:-1)*44,-135,85);
     if(v.y*bounds().y+walk>bounds().y||v.y*bounds().y+walk<0)walk=0;
     layout();
   }
   const idleTime=Date.now()-lastAction;
   if(idleTime>180000)return say('sleeping','',15500);
   if(idleTime>90000)return say('yawn','',5000);
   const acts=CUR.startsWith('/jp')?['writing','reading','listening','thinking','stretch']:CUR.startsWith('/music')?['hum','listening','stretch']:['idle-2','idle-3','drink','reading','drawing','stretch','asking','searching'];
   say(acts[Math.floor(Math.random()*acts.length)],'',5100);
 }
 function mount(){
   close();clearTimeout(message);message=0;walk=0;drag=null;ignore=false;
   const folded=data().folded;
   el.classList.toggle('fold',!!folded);
   el.innerHTML=folded?action('unfold','✦','','aria-label="展开小龙娘"'):
    `<span role="status"></span>${action('pet','<i class="pet-stage"><img src="'+Firmament.asset('astra-pet')+'" alt="小缇娅" draggable="false"></i>','','title="摸头、拖动，双击或右键打开圆盘" aria-haspopup="true" aria-expanded="false"')}${action('fold','−','','aria-label="收起小龙娘"')}<button type="button" class="pet-more" aria-label="小缇娅的动作与偏好">⋯</button>`;
   rest();layout();wake();blink();
   if(first&&!folded&&!state().temper&&!state().edge){first=false;say(greeting(),'',3600)}
 }
 el.addEventListener('pointerdown',ev=>{
   if(ev.button!==0||!ev.isPrimary||!ev.target.closest('[data-q=pet]'))return;
   clearTimeout(hover);close();ignore=false;
   const b=el.getBoundingClientRect();
   drag={x:ev.clientX,y:ev.clientY,dx:ev.clientX-b.left,dy:ev.clientY-b.top,id:ev.pointerId,
     track:ev.clientX,dir:0,t:performance.now(),v:state()};
   ev.target.closest('button').setPointerCapture(ev.pointerId);
 });
 el.addEventListener('pointermove',ev=>{
   const r=drag;if(!r||r.id!==ev.pointerId||r.v.locked)return;
   if(!r.moved&&Math.hypot(ev.clientX-r.x,ev.clientY-r.y)<6)return;
   if(!r.moved&&!r.v.temper){clearTimeout(message);message=0;face('surprised')}
   r.moved=true;ignore=true;el.classList.add('dragging');walk=0;
   const {x,y}=bounds();r.v.x=clamp((ev.clientX-r.dx-5)/Math.max(1,x),0,1);
   r.v.y=clamp((ev.clientY-r.dy-5)/Math.max(1,y),0,1);
   r.v.edge=false;place(5+x*r.v.x,5+y*r.v.y);
   const delta=ev.clientX-r.track,t=performance.now();
   if(Math.abs(delta)>=32){
     const dir=Math.sign(delta);if(!r.v.temper&&r.dir===dir)face(dir<0?'busy_left':'busy_right');
     if(r.dir&&dir!==r.dir&&t-r.t<430&&r.v.temper<4){
       const stage=++r.v.temper;say(moods[stage],comments[stage],2400,true);
     }
     r.dir=dir;r.track=ev.clientX;r.t=t;
   }
 });
 function release(ev){
   if(drag?.id!==ev.pointerId)return;
   const {v,moved}=drag;drag=null;el.classList.remove('dragging');
   if(!moved)return;
   const {x}=bounds();
   if(Math.min(v.x,1-v.x)*x<32){v.x=Math.round(v.x);v.edge=true}
   if(!v.temper)rest();save();layout();setTimeout(()=>{ignore=false},120);
 }
 for(const k of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(k,release);
 el.addEventListener('click',ev=>{
   if(ev.target.closest('.pet-more'))return menu?close():open();
   if(!ev.target.closest('[data-q=pet]'))return;
   ev.stopPropagation();
   if(ignore)return;
   if(state().edge){state().edge=false;save();layout()}
   if(ev.detail>1&&gesture+430>Date.now()&&state().temper===0){gesture=0;return open()}
   gesture=Date.now();
   const r=el.getBoundingClientRect();
   if(ev.detail&&ev.clientY>r.top+.68*r.height&&!state().temper&&!inRound())extra('poke');else pet();
 });
 el.addEventListener('contextmenu',ev=>{ev.preventDefault();drag=null;el.classList.remove('dragging');open()});
 el.addEventListener('pointerenter',ev=>{
   if(ev.pointerType!=='mouse'||drag)return;
   layout();if(state().edge&&!message)rest();clearTimeout(hover);hover=setTimeout(open,1350);
 });
 el.addEventListener('pointerleave',()=>{clearTimeout(hover);if(!drag&&!menu){layout();if(state().edge&&!message)rest()}});
 function interaction(){
   lastAction=Date.now();
   if(el.querySelector('img')?.dataset.action==='sleeping'&&!menu)rest();
 }
 document.addEventListener('pointerdown',interaction,true);
 document.addEventListener('keydown',interaction,true);
 document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&!el.contains(e.target))close();wake()},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close();wake()},true);
 document.addEventListener('pointermove',()=>{if(Date.now()-lastMove>800){wake();lastMove=Date.now()}},{passive:true});
 function fit(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(!drag)layout()})}
 addEventListener('resize',fit);addEventListener('scroll',fit,{passive:true});
 document.addEventListener('fullscreenchange',()=>{el.hidden=!!document.fullscreenElement;close()});
 document.addEventListener('visibilitychange',wake);
 return {mount,say,fit,close};
}
