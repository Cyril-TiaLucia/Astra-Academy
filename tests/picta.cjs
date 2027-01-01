const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const Q=require('../quest/core.js'),P=require('../quest/picta.js');
const items=[1,2,3].flatMap(n=>require('../host/dictionary-'+n+'.json')),idx=new Map(items.map(w=>[w.id,w]));
const deps={Picta:P,AstraQuest:Q};
const W=vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../quest/words.js'),'utf8')+'\nAstraWords',deps);
const PI=vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../quest/picta-lesson.js'),'utf8')+'\nmakePicta',deps)({items,Q,W,word:id=>idx.get(id)});
const counts={};
assert.equal(P.entries.length,92);assert.equal(PI.images.length,92);
for(const x of PI.images){
 const row=P.get(x);counts[x.level]=(counts[x.level]||0)+1;
 assert.ok(fs.existsSync(path.resolve(__dirname,'../theme/'+P.key(row.index)+'.webp')));
 assert.ok(W.example(x).ja.includes(x.word)&&W.example(x).zh&&!W.example(x).generic);
 const round={};let last=-1;
 for(let j=0;j<20;j++){
   const ids=PI.options(x,round);
   assert.equal(new Set(ids.map(id=>P.get(idx.get(id)).index)).size,4);
   assert(ids.every(id=>idx.get(id).level===x.level));assert(ids.includes(x.id));
   assert.notEqual(ids.indexOf(x.id),last);last=ids.indexOf(x.id);
 }
}
assert.deepEqual(counts,{N1:8,N2:48,N3:12,N4:12,N5:12});
console.log('PASS 92 pictured entries, 48 N2 scenes, 1,840 same-level option sets and reshuffling');
for(const aided of [true,false]){
 const r=Q.start(['a'],'picta','review');
 PI.setup(r,{a:{reps:2}});
 const answer=(hints,missed)=>{r.q={id:'a',hints,missed};if(missed)r.failed.a=true;return Q.submit(r,'pass')};
 assert.equal(r.stages.a,2);assert(!answer(aided?1:0,!aided).complete);
 assert.equal(r.stages.a,1);assert(!answer(0,false).complete);
 assert.equal(r.stages.a,2);assert(!answer(0,true).complete);
 assert.equal(r.stages.a,1);assert(!answer(0,false).complete);assert(answer(0,false).done);
}
console.log('PASS two unaided answers required after help or mistakes, including relapse');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--mute-audio','--disable-gpu']});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:900},reducedMotion:'reduce'}),errors=[];
  page.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(18000);page.setDefaultNavigationTimeout(65000);
  const click=async k=>page.locator('[data-q="'+k+'"]').first().click();
  const round=()=>page.evaluate(()=>S.astra.round);
  const answer=async correct=>{
    const {q}=await round();const n=q.ids.findIndex(id=>!q.out.includes(id)&&(q.id===id)===correct);
    assert(n>=0);await page.keyboard.press(String(n+1));
  }
  const photo=async name=>{
    await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('main img')].map(i=>i.decode()))});
    if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'px-'+name+'.png'),animations:'disabled'})};
  await page.goto(pathToFileURL(path.resolve(__dirname,'../dist/Astra-Academy.html')).href+'#/jp/quest');
  await page.waitForSelector('.pi-shelf');assert.equal(await page.inputValue('[data-qpref=book]'),'N2');
  await click('album');assert.equal(await page.locator('.pi-strip.full button').count(),48);
  await page.locator('.pi-strip.full button').first().click();
  assert.match(await page.innerText('.pi-view'),/溢れる/);await page.click('.pi-view [data-q=close]');await page.click('.pi-album [data-q=close]');
  await page.uncheck('[data-qswitch=voice]');await page.selectOption('[data-qpref=limit]','5');
  await click('start');await photo('first');const begin=await round();assert.equal(begin.total,5);assert.equal(begin.q.face,'scene');
  assert.match(await page.innerText('.pi-sentence'),/溢れる/);
  for(const width of [1440,360,390,768,1280,1920]){
    await page.setViewportSize({width,height:width>800?900:800});
    await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('.pi-grid img')].map(i=>i.decode()))});
    const layout=await page.evaluate(()=>{
      const rects=[...document.querySelectorAll('.pi-grid button')].map(b=>b.getBoundingClientRect());
      return [document.body.scrollWidth<=innerWidth+1,rects.length,Math.abs(rects[0].top-rects[1].top)<1.5&&rects[0].right<rects[1].left,rects[0].bottom<rects[2].top,Math.round(rects[0].width)];
    });assert.deepEqual(layout.slice(0,4),[true,4,true,true],width+': '+JSON.stringify(layout));assert(layout[4]>=125);
  }
  await page.setViewportSize({width:1366,height:800});await answer(false);
  const missed=await round();assert.equal(missed.q.id,begin.q.id);assert.equal(missed.mistakes,1);
  assert.equal(await page.locator('.pi-blocked:disabled').count(),1);await photo('wrong');
  await page.reload();await click('resume');assert.deepEqual((await round()).q,missed.q);
  await click('miss');assert.match(await page.innerText('.pi-help'),/常用搭配/);await page.click('.pi-help [data-q=close]');
  await answer(true);assert.equal((await round()).feedback,begin.q.id);await photo('detail');await click('next');
  assert.equal((await round()).q.face,'plain');assert.match(await page.innerText('.pi-sentence'),/曖昧/);
  const forms=new Set();let n=0;
  while(await round()){
    assert(++n<32);
    const r=await round();if(r.feedback){await click('next');continue}
    if(r.q.id===begin.q.id&&r.stages[r.q.id]===1){
      assert.notEqual(r.q.ids.indexOf(r.q.id),begin.q.ids.indexOf(r.q.id));assert.equal(await page.locator('.pi-sentence').count(),0);
    }
    if(r.stages[r.q.id]===2)assert.equal(await page.locator('.pi-grid,.pi-sentence').count(),0);
    forms.add(r.q.face);await answer(true);
  }
  assert.deepEqual([...forms].sort(),['plain','reverse','scene']);
  assert.equal(await page.locator('.pi-report>div').count(),5);
  assert.deepEqual(await page.evaluate(()=>[S.jp.garden.n,S.astra.dust,S.astra.result.miss,S.astra.result.answers]),[5,10,1,15]);
  await click('self');await page.click('[data-v=flip]');await page.click('[data-v=no]');
  for(let i=0;i<5;i++){await page.click('[data-v=flip]');await page.click('[data-v=yes]')}
  assert.match(await page.innerText('.q-end'),/自检完成/);await click('desk');
  await page.evaluate(id=>{S.jp.box[id].due=todayStr();S.jp.box[id].reps=2;save()},begin.q.id);await page.reload();await click('start');
  const rev=await round();assert.equal(rev.q.face,'plain');assert.equal(rev.queue.length,1);await answer(true);
  assert.equal(await round(),undefined);assert.equal(await page.evaluate(()=>S.astra.result.answers),1);
  assert.deepEqual(errors,[]);console.log('PASS shelf, 6 viewport widths, wrong option lock, reload, hints, mixed session, reading, unaided final, self-test, due review and awards');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
