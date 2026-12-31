const {chromium}=require('playwright'), assert=require('node:assert/strict');
const path=require('node:path'),url=require('node:url'),fs=require('node:fs');
const instrument=async page=>{
 await page.addInitScript(()=>{
  window.voices=[];window.contextCount=0;
  const Audio=window.AudioContext;
  if(!Audio)return;
  window.AudioContext=class extends Audio{
    constructor(...a){super(...a);contextCount++}
    createBufferSource(){
      const s=super.createBufferSource(),start=s.start;
      s.start=function(time){
        const b=s.buffer, samples=b.getChannelData(0);
        // Estimate the fundamental from the rendered sample, independent of the instrument code.
        let crossings=0;
        for(let j=4000;j<17500&&j<samples.length;j++)if(samples[j-1]<0&&samples[j]>=0)crossings++;
        voices.push({time,hz:crossings*b.sampleRate/13500,click:b.duration<.1,peak:samples[250]});
        return start.call(s,time);
      };
      return s;
    }
  };
 });
};
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--mute-audio','--disable-gpu']});
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1280,height:870}});
 await instrument(p);
 p.setDefaultTimeout(9000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 const select=(k,v)=>p.selectOption('[data-k="'+k+'"]',String(v));
 const click=k=>p.click('[data-do="'+k+'"]');
 const number=async(k,v)=>{const n=p.locator('[data-k="'+k+'"]');await n.fill(String(v));await n.blur()};
 const go=async key=>{
   const a=p.locator('.mw-tabs a[href$="'+(key==='neck'?'fretboard':key)+'"]');
   await a.click();await p.waitForSelector('.mw-tabs a[aria-current][href$="'+(key==='neck'?'fretboard':key)+'"]');
 };
 const voices=()=>p.evaluate(()=>window.voices);
 const clear=()=>p.evaluate(()=>window.voices=[]);
 await p.goto(url.pathToFileURL(path.resolve(__dirname,'../dist/Astra-Academy.html')).href+'#/music');
 await p.waitForSelector('.mw-tabs');
 await p.waitForFunction(()=>document.querySelector('img.mu-art')?.naturalWidth===627&&document.querySelector('img.mu-art').naturalHeight===627);
 assert.equal(await p.locator('img[src^="http"], script[src], link[href^="http"]').count(),0);
 await p.evaluate(()=>{const old=JSON.parse(JSON.stringify(S));delete old.music.practice;old.music.version=1;
   old.music.answers[1]=0;old.progress['gch:1']=42;applyBackup(old)});
 assert.equal(await p.evaluate(()=>S.music.answers[1]),0);
 await go('neck');await p.click('[data-string="5"][data-fret="0"]');
 await p.waitForFunction(()=>voices.length===1);
 const g=(await voices())[0];
 await select('tone','piano');await clear();await p.click('[data-string="5"][data-fret="0"]');
 await p.waitForFunction(()=>voices.length===1);
 assert.notEqual(g.peak,(await voices())[0].peak);
 await go('studio');assert.equal(await p.locator('[data-k=template] option').count(),17);
 await select('tone','guitar');await select('template',5);await select('key',2);
 assert.match(await p.textContent('.mw-bars'),/A\/C#/);
 await p.click('.mw-editor summary');
 await p.fill('[data-line]','D G');await click('store');assert.match(await p.textContent('.mw-alert'),/4/);
 await p.fill('[data-line]','D A/C# Bm G');await click('store');
 assert.equal(await p.evaluate(()=>S.music.practice.studio.custom),'C G/B Am F');
 await select('key',0);
 assert.equal(await p.inputValue('[data-line]'),'C G/B Am F');
 await p.reload();assert.equal(await p.inputValue('[data-line]'),'C G/B Am F');
 await number('bpm',220);await clear();await click('play');
 await p.waitForSelector('.mw-bars button:nth-child(2)[aria-pressed=true]');
 assert.match(await p.textContent('.mw-now'),/G\/B/);
 assert.equal(await p.locator('.mw-follow .is-root').count(),7);
 assert(await p.locator('.mw-follow .mw-tone').count()>0);
 assert(await p.locator('.mw-follow .is-in').count()>0);
 await p.locator('[data-midi="64"]').first().click();
 assert.equal(await p.getAttribute('[data-do=play]','aria-pressed'),'true');
 await p.waitForFunction(()=>voices.filter(v=>v.click).length>=17);
 const beatTimes=(await voices()).filter(v=>v.click);
 assert(Math.abs(beatTimes[1].time-beatTimes[0].time-60/220)<.01);
 await p.uncheck('[data-k=loop]');await p.waitForSelector('[data-do=play][aria-pressed=false]');
 console.log('PASS timbre, custom chords and slash bass, transpose, live loop, scheduled beat, auto-stop');
 await go('chords');
 await select('root',5);await select('quality','m7');
 const grips=await p.locator('.mw-grips svg').count();
 assert(grips>=3&&grips<=5);
 await clear();await click('arp0');
 await p.waitForFunction(()=>voices.length>=4);
 const arp=await voices();assert(Math.abs(arp[1].time-arp[0].time-.155)<.001);
 await go('capo');await select('key',2);await select('high',77);await select('limit',74);
 assert.equal(await p.locator('.mw-table tbody tr').count(),8);assert.equal(await p.locator('.mw-best').count(),1);
 await click('follow');await p.waitForSelector('.mw-bars');assert.equal(await p.inputValue('[data-k=key]'),'11');
 await go('ear');
 for(const mode of ['color','degree','interval']){
   await select('mode',mode);await clear();await click('ask');
   const expected=mode==='degree'?15:mode==='interval'?2:3;
   await p.waitForFunction(n=>voices.length>=n,expected);
   const n=(await voices()).length;
   await click('repeat');await p.waitForFunction(n=>voices.length===n*2,n);
   const right=await p.evaluate(()=>+document.querySelector('[data-choice]').dataset.choice);
   await p.click('[data-choice="'+right+'"]');
   if((await p.textContent('.mu-feedback')).startsWith('答对')){
     await click('ask');
     // A deterministic answer for an intentional miss.
     await p.evaluate(()=>{const prev=Math.random;Math.random=()=>.99;document.querySelector('[data-do=ask]').click();Math.random=prev});
     await p.click('[data-choice="0"]');
   }
   assert(await p.isEnabled('[data-do=retry]'));
   const answer=await p.evaluate(()=>S.music.practice.ear.wrong.at(-1).index);
   await click('retry');await p.click('[data-choice="'+answer+'"]');
   assert.match(await p.textContent('.mu-feedback'),/答对/);
   assert(await p.isDisabled('[data-do=retry]'));
 }
 console.log('PASS arpeggio, capo, ear modes, wrong answer dedup and retry');
 await go('metro');await select('meter','6/8');await number('bpm',180);
 await p.check('[data-k=ramp]');await number('every',1);await number('step',5);await number('ceiling',190);
 await clear();await click('play');await p.waitForFunction(()=>document.querySelector('.mw-tempo strong').textContent==='190');
 const beats=await voices();assert(beats.length>=12&&beats.every(b=>b.click));
 await go('studio');const size=(await voices()).length;await p.waitForTimeout(500);assert.equal((await voices()).length,size);
 for(let i=0;i<3;i++){await click('play');await click('play')}
 assert.equal(await p.evaluate(()=>contextCount),1);
 const [file]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>exportBackup())]);
 const backup=JSON.parse(fs.readFileSync(await file.path(),'utf8'));
 assert.equal(backup.music.practice.studio.custom,'C G/B Am F');assert(backup.music.practice.ear.total>=6);
 await p.evaluate(b=>{S=freshState();applyBackup(b)},backup);
 assert.deepEqual(await p.evaluate(()=>S.music.practice),backup.music.practice);
 assert.equal(await p.evaluate(()=>S.progress['gch:1']),42);
 console.log('PASS accelerated metronome, stop on navigation, shared context, export/import and v1');
 await p.evaluate(()=>{S.settings.theme='dark';applyPrefs()});
 for(const width of [375,1280]){
  await p.setViewportSize({width,height:850});
  for(const t of ['metro','ear','chords','capo','neck','studio']){
   await go(t);await p.waitForTimeout(260);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
   if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'dark'+t+width+'.png')});
  }
 }
 assert.deepEqual(errors,[]);console.log('PASS 12 dark layouts, no network requests or runtime errors');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
