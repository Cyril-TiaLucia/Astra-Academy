// Verify coverage on the actual dictionary and exercise the public UI in an offline profile.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),url=require('node:url'),vm=require('node:vm');
const assert=require('node:assert/strict'),Q=require('../quest/core.js');
const root=path.resolve(__dirname,'..');
const src=file=>fs.readFileSync(path.join(root,file),'utf8');
const W=vm.runInNewContext(src('quest/words.js')+'\nAstraWords',{AstraQuest:Q});
const words=[1,2,3].flatMap(i=>JSON.parse(src('host/dictionary-'+i+'.json')));
const pool=words.filter(x=>x.level==='N2').sort((a,b)=>W.rank(a)-W.rank(b));
const starters=pool.filter(x=>W.rank(x)<100), byId=new Map(words.map(x=>[x.id,x]));
assert.equal(pool.length,1031);assert.equal(starters.length,40);
assert.equal(starters[0].word,'曖昧');
for(const x of starters){
 const example=W.example(x);
 assert(!example.generic&&example.zh&&example.ja.includes(x.word));
}
let seed=92803;
const rng=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296);
for(const x of pool)for(const blank of [false,true]){
 const ids=Q.options(x,W.rank(x)<100?starters:pool,blank,rng,W.meaning);
 assert.equal(new Set(ids).size,4);assert(ids.includes(x.id));assert(ids.every(id=>byId.get(id)?.level==='N2'));
}
console.log('PASS 1031 N2 words, 2062 same-level option sets, 40 original contexts');
const pageURL=url.pathToFileURL(path.join(root,'dist/Astra-Academy.html')).href;
(async()=>{
 const b=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--disable-gpu','--mute-audio']});
 try{
 const p=await b.newPage({offline:true,viewport:{width:2048,height:1024},reducedMotion:'reduce'});
 const errors=[];p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,80))});
 p.on('pageerror',e=>{console.error(e.message.slice(0,255));errors.push(String(e))});
 p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(35000);
 const go=async k=>{await p.goto(pageURL+'#/'+k);await p.waitForFunction(k=>document.querySelector('main')?.dataset.path==='/'+k,k)};
 const click=k=>p.click('[data-q="'+k+'"]');
 const snap=async k=>{
  if(!process.env.SHOTS)return;
  await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode().catch(()=>null))));
  await p.waitForTimeout(300);await p.mouse.move(2,2);
  await p.screenshot({path:path.join(process.env.SHOTS,'atlas-'+k+'.png'),animations:'disabled'});
 };
 const levelCheck=()=>p.evaluate(()=>S.astra.round.queue.concat(S.astra.round.q?.ids||[]).every(id=>dictById(id).level==='N2'));
 await go('jp/quest');await p.waitForSelector('[data-qpref=book]');
 await p.evaluate(ids=>{
    const early=['J1001820','J1002100'];
    const [a,b]=ids;
    S.jp.box={};
    for(const id of [...early,b])S.jp.box[id]={b:2,due:todayStr(),days:6,ef:2.35,reps:2};
    S.astra.book='N2'; S.astra.mode='mix';
    const r=S.astra.round=AstraQuest.start([...early,a,b],'mix','JLPT N2');
    delete r.book;
    r.q={id:early[0],ids:[early[1],a,b,early[0]],kind:'read',hints:0};
    S.astra.mistakes={[early[0]]:1};
    save();
 },starters.slice(0,2).map(x=>x.id));
 await p.reload();await p.waitForSelector('[data-q=resume]');
 assert.match(await p.innerText('.ac-moved'),/2 个其他等级/);
 assert(await levelCheck());
 await click('resume');assert(await levelCheck());
 assert.equal(await p.innerText('#q-clue'),'曖昧');
 for(const x of ['J1001820','J1002100']){
  assert.equal(await p.evaluate(x=>S.jp.box[x].ef,x),2.35);
 }
 await click('desk');p.once('dialog',d=>d.accept());await click('abandon');
 await click('start');assert(await levelCheck());
 assert.equal(await p.evaluate(()=>dictById(S.astra.round.q.id).word),'妥当');
 assert.equal(await p.locator('.ac-portrait .ac-figure').getAttribute('alt'),'缇娅 · 星光讲义');
 await p.click('[data-paint=prev]');await p.click('[data-paint=view]');
 await p.waitForSelector('#q-lightbox[open]');
 await click('close');await p.click('[data-paint=next]');
 await snap('read');
 await p.evaluate(()=>{
   // A local speech stub exercises the same layout used on a device with Japanese speech installed.
   Object.defineProperty(window.speechSynthesis,'getVoices',{configurable:true,value:()=>[{localService:true,lang:'ja-JP'}]});
   Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(t){this.text=t}}});
   Object.defineProperty(window.speechSynthesis,'speak',{configurable:true,value:u=>{window.testSpeech=u.text;u.onstart?.();setTimeout(()=>u.onend?.({type:'end'}),20)}});
   const q=S.astra.round.q;document.querySelector('[data-q=choose][data-i="'+q.ids.indexOf(q.id)+'"]').click();
 });
 await p.waitForSelector('.ac-wave');
 await p.click('.ac-wave');
 await p.waitForFunction(()=>window.testSpeech===dictById(S.astra.round.q.id).kana);
 assert.equal(await p.locator('.ac-wave i').count(),31);
 await p.waitForTimeout(1150);await snap('listen');
 await p.reload();await click('resume');assert(await levelCheck());
 assert.notEqual(await p.innerText('#q-clue'),'♪');
 await click('desk');p.once('dialog',d=>d.accept());await click('abandon');
 await click('allDue');
 assert(await p.evaluate(()=>['J1001820','J1002100'].every(x=>S.astra.round.queue.includes(x))));
 console.log('PASS Winter N2 migration, due priority, old review data, grade filter, explicit cross-level review, portrait switch, local speech stub and fallback');
 await click('desk');p.once('dialog',d=>d.accept());await click('abandon');
 await p.selectOption('[data-qpref=book]','N2');await click('start');
 for(const [w,h] of [[2048,1024],[1920,950],[1521,870],[1440,900],[1366,768],[1131,800],[1000,800],[768,900],[390,844],[360,760]]){
   await p.setViewportSize({width:w,height:h});
   await p.evaluate(w=>document.documentElement.dataset.theme=w%3?'light':'dark',w);
   await p.waitForTimeout(180);
   const check=await p.evaluate(()=>{
     const area=e=>document.querySelector(e).getBoundingClientRect();
     const card=area('.q-card'),art=area('.ac-portrait'),progress=area('.ac-progress'),mobile=area('.ac-mobile');
     const intersects=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1;
     return [document.documentElement.scrollWidth<=innerWidth+1,!intersects(card,art),!intersects(card,progress),innerWidth>1130?art.width>200:mobile.width>60,
       ![...document.querySelectorAll('.q-options button')].some(el=>intersects(area('#q-pet'),el.getBoundingClientRect()))];
   });
   assert(check.every(Boolean),w+' '+JSON.stringify(check));
   if([1366,390].includes(w))await snap('read-'+w);
 }
 await go('');await p.waitForSelector('.g-land');await snap('home-mobile');
 await p.setViewportSize({width:1600,height:960});await p.evaluate(()=>document.documentElement.dataset.theme='light');
 await snap('home');
 assert(await p.evaluate(async()=>{const h=document.querySelector('.g-land');const url=h.style.getPropertyValue('--loggia').slice(5,-2);const img=new Image();img.src=url;await img.decode();return img.naturalWidth>1500}));
 await go('gallery');await p.waitForSelector('.q-gallery article');assert.equal(await p.locator('.q-gallery article').count(),27);
 assert.deepEqual(errors,[]);
 console.log('PASS 10 viewports from 360 to 2048, artwork clearance and control access, panorama, 27 gallery entries, no network or script errors');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
