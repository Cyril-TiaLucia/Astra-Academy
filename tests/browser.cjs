const {chromium}=require('playwright'), assert=require('node:assert/strict');
const path=require('node:path'), url=require('node:url');
(async()=>{
 const b=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--disable-gpu','--mute-audio']});
 try {
 const p=await b.newPage({offline:true,viewport:{width:1340,height:850}});
 p.setDefaultTimeout(6000);
 const errors=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 await p.addInitScript(()=>{
   window.heard=[];
   document.addEventListener('DOMContentLoaded',()=>{
     const start=PracticeSound.start;
     PracticeSound.start=(root,report,tone,run,end)=>start(root,report,tone,api=>run({...api,
       chord(notes,...rest){window.heard.push(...notes.map(MusicCore.frequency));api.chord(notes,...rest)}
     }),end);
   });
 });
 const go=async h=>{await p.evaluate(h=>location.hash=h,h);await p.waitForFunction(h=>window.CUR===h.slice(1).split('?')[0],h)};
 const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')})};
 await p.goto(url.pathToFileURL(path.resolve(__dirname,'../dist/Astra-Academy.html')).href+'#/music');
 await p.waitForSelector('.mu-entry');
 assert.equal(await p.locator('.mu-entry').count(),50);
 await shot('home');
 await p.fill('.mu-filter input','变调夹');assert(await p.locator('.mu-entry').count()<50);
 await p.fill('.mu-filter input','');
 await p.locator('.mu-entry').first().click();
 await p.waitForSelector('[data-read]');
 assert.equal(await p.getAttribute('[data-read]','aria-pressed'),'false');
 await p.click('[data-read]'); await p.click('[data-read]'); await p.reload();
 assert.equal(await p.getAttribute('[data-read]','aria-pressed'),'false');
 await p.click('[data-read]');await p.click('[data-answer="1"]');
 await p.click('[data-act="toggle-bm"][data-p="music/ch/1"]');
 await p.reload();assert.equal(await p.getAttribute('[data-read]','aria-pressed'),'true');
 assert.equal(await p.evaluate(()=>S.history.filter(x=>x.h==='#/music/ch/1').length),1);
 await go('#/music');await p.selectOption('.mu-filter select','wrong');
 assert.equal(await p.locator('.mu-entry').count(),1);await p.selectOption('.mu-filter select','star');
 assert.equal(await p.locator('.mu-entry').count(),1);await p.click('.mu-entry');await p.click('[data-answer="0"]');
 await p.click('.mu-practice a');await p.waitForSelector('.mu-neck');await shot('neck');
 const set=(k,v)=>p.selectOption('[data-pref="'+k+'"]',String(v));
 await set('capo',2); assert.equal(await p.locator('[data-fret]').count(),138);
 await p.click('[data-string="5"][data-fret="5"]');
 assert.match(await p.textContent('.mu-note'),/D3.*146\.83/);
 await p.waitForFunction(()=>heard.length>0);assert(Math.abs(await p.evaluate(()=>heard[0])-146.83)<.01);
 await set('spell','降号');await set('label','唱名');await set('root',2);
 assert.equal(await p.textContent('[data-string="5"][data-fret="5"]'),'Do');
 await set('low',80);assert.match(await p.textContent('.mu-result'),/不能/);
 await set('low',57);await set('shift',-4);assert.match(await p.textContent('.mu-result'),/F3.*C5/);
 await p.click('.mw-tabs a[href$=ear]'); await p.click('[data-ear]');await p.waitForFunction(()=>heard.length>=3);
 const dist=await p.evaluate(()=>Math.round(12*Math.log2(heard.at(-1)/heard.at(-2))));
 await p.click('[data-distance="'+dist+'"]');assert.match(await p.textContent('.mu-feedback'),/答对/);
 await p.click('[data-repeat]');await p.waitForFunction(()=>heard.length>=5);
 assert(await p.evaluate(()=>heard.at(-1)===heard.at(-3)));
 await p.evaluate(()=>{const out=JSON.parse(JSON.stringify(S));S=freshState();applyBackup(out)});
 assert(await p.evaluate(()=>S.progress['gch:1']&&S.music.answers[1]===0));
 await p.setViewportSize({width:375,height:812});
 for(const h of ['#/music','#/music/ch/1','#/music/fretboard']){
   await go(h);await p.waitForTimeout(130);await shot('mobile'+h.length);
   const w=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
   console.log(h,w);assert(w[0]<=w[1]+1);
 }
 const tested=await p.evaluate(()=>{
   const current=JSON.stringify(S.jp);
   for(const c of D.guitar.chapters){
     pageMusicChapter(c.id);
     if(!document.querySelector('.mu h1')?.textContent.includes(c.title)||!MusicCore.patterns[c.shape])throw Error('bad chapter '+c.id);
     document.querySelector('[data-answer="'+c.quiz.answer+'"]').click();
     if(!document.querySelector('.mu-feedback').textContent.includes('答对'))throw Error(c.id);
   }
   return current===JSON.stringify(S.jp)&&Object.keys(S.music.answers).length===50;
 });
 assert(tested);
 await go('#/music/ch/500');assert.match(await p.textContent('.mu'),/没有这个章节/);
 await go('#/music/fretboard');await p.reload();
 await p.evaluate(()=>{window.AudioContext=undefined;window.webkitAudioContext=undefined;});
 await p.click('[data-string="1"][data-fret="3"]');assert.match(await p.textContent('.mu-note'),/试听不可用/);
 await go('#/repair');assert.equal(await p.locator('.mu').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS offline, 50 lessons, quiz, read/undo, bookmarks, filters, history, backup, audio, fretboard, transpose, mobile, exit');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
