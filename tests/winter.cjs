// Offline interaction tests with an isolated browser profile.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),url=require('node:url');
const Q=require('../quest/core.js');
const source=url.pathToFileURL(path.resolve(__dirname,'../dist/Astra-Academy.html')).href;
const legacy={queue:['a','b'],step:1,mode:'mix',failed:{},cleared:0,combo:0,cut:0,mistakes:0};
assert.equal(Q.kind(legacy,'a'),'gap');
legacy.q={id:'a',kind:'gap'};
assert(Q.submit(legacy,'pass').complete);
const seed=Q.start(['a','b','c','d'],'mix','test');
for(let i=0;i<4;i++){
 seed.q={id:seed.queue[0]};assert(!Q.submit(seed,'pass').complete);
}
seed.q={id:'a',kind:'gap'};Q.submit(seed,'miss');
assert.equal(Q.kind(seed,'a'),'gap');
assert.equal(seed.stages.a,1);
assert.equal(seed.queue.indexOf('a'),3);
console.log('PASS old mix and stage-specific retry');
(async()=>{
 const b=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--mute-audio','--disable-gpu']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1360,height:900},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',x=>{console.error(x.message);errors.push(String(x))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,100))});
  p.setDefaultTimeout(8700);p.setDefaultNavigationTimeout(30000);
  const go=async k=>{await p.goto(source+'#/'+k);await p.waitForFunction(k=>document.querySelector('main')?.dataset.path==='/'+k,k)};
  const sel=k=>'[data-q="'+k+'"]',act=k=>p.click(sel(k)),pet=p.locator(sel('pet'));
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('wanjuanting.v3k')));
  const snap=async name=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'winter-'+name+'.png'),animations:'disabled'})};
  await go('');
  await pet.click({button:'right'});
  for(const [name,total] of [['bubble',60],['scale',150]]){
   await p.locator('[data-scale='+name+']').press(total===60?'Home':'End');
   assert.equal((await saved()).astra.pet[name],total);
  }
  for(const name of ['locked','muted','still']){
   await p.click('[data-p='+name+']');assert.equal((await saved()).astra.pet[name],true);
   await p.click('[data-p='+name+']');assert.equal((await saved()).astra.pet[name],false);
  }
  await p.click('[data-p=cookie]');assert.equal(await pet.locator('img').getAttribute('data-pose'),'cookie');
  await pet.dblclick();await p.click('[data-p=candy]');assert.equal(await pet.locator('img').getAttribute('data-pose'),'candy');
  const bounds=await pet.boundingBox();
  await p.mouse.move(bounds.x+bounds.width*.52,bounds.y+bounds.height*.36);await p.mouse.down();
  const poses=[];
  for(const x of [810,1080,810,1080,810]){
   await p.mouse.move(x,480);
   poses.push(await pet.locator('img').getAttribute('data-pose'));
  }
  await p.mouse.up();
  assert.deepEqual(poses.slice(1),['dizzy','pout','steam','sulk']);
  await p.waitForTimeout(180);assert.equal((await saved()).astra.pet.temper,4);
  for(let j=3;j>=0;j--){
    await pet.click({position:{x:56,y:55}});assert.equal((await saved()).astra.pet.temper,j);
  }
  const loc=await pet.boundingBox();
  await p.mouse.move(loc.x+60,loc.y+40);await p.mouse.down();await p.mouse.move(50,405);await p.mouse.up();
  assert.equal((await saved()).astra.pet.edge,true);
  await p.mouse.move(400,90);await p.waitForTimeout(170);await pet.click();
  assert.equal((await saved()).astra.pet.edge,false);
  await p.click('.pet-more');await p.click('[data-p=home]');
  await p.reload();assert.equal((await saved()).astra.pet.scale,150);
  console.log('PASS pet scale, menu, lock, sleep preference, mute, snacks, drag, four moods, recovery, edge and reload');
  await go('jp/quest');
  assert.equal(await p.inputValue('[data-qpref=mode]'),'picta');
  await p.selectOption('[data-qpref=mode]','mix');
  assert.equal(await p.inputValue('[data-qpref=mode]'),'mix');
  await p.uncheck('[data-qswitch=advance]');await p.uncheck('[data-qswitch=voice]');await act('start');
  const first=(await saved()).astra.round.q;
  await p.keyboard.press(String(1+first.ids.indexOf(first.id)));
  await p.waitForSelector('.q-review.right');
  assert.equal((await saved()).astra.round.feedback,first.id);
  assert.equal((await saved()).jp.box[first.id].reps,0);
  await p.reload();await act('resume');
  assert.equal((await saved()).astra.round.feedback,first.id);
  await p.check('[data-qswitch=advance]');await act('next');
  const second=(await saved()).astra.round.q;
  await act('miss');await p.waitForSelector('.q-review.wrong mark');await snap('miss');await act('next');
  assert.equal((await saved()).astra.round.queue.indexOf(second.id),2);
  const kinds=new Set();
  for(let i=0;i<31;i++){
    const r=(await saved()).astra.round;if(!r)break;
    const q=r.q;kinds.add(q.kind);
    if(i===11){await p.reload();await act('resume');assert.deepEqual((await saved()).astra.round.q,q)}
    if(q.ids)await p.keyboard.press(String(1+q.ids.indexOf(q.id)));
    else{
      const kana=await p.evaluate(()=>dictById(S.astra.round.q.id).kana);
      await p.fill('#q-input',kana);await p.press('#q-input','Enter');
    }
  }
  const a=await saved();
  assert.equal(kinds.size,5);assert(!a.astra.round);
  assert.equal(a.astra.result.answers,31);assert.equal(a.astra.dust,10);assert.equal(a.jp.garden.n,10);
  assert.equal(a.jp.box[second.id].reps,0);assert.equal(a.jp.box[first.id].reps,1);
  assert.equal(Object.values(a.jp.box).filter(x=>x.reps===1).length,9);
  await act('desk');assert.match(await p.innerText('.q-calendar'),/连续 1 天/);
  console.log('PASS 10 words through 3 stages, 5 question kinds, 1 miss, manual and automatic advance, two resumes, single award and review');
  await go('repair/training');await p.waitForSelector('.bench-map');
  const bench=(op,n=0)=>p.locator('[data-bench="'+op+'"][data-n="'+n+'"]').first().click();
  await bench('zoom');assert(await p.locator('.drawing').evaluate(t=>t.scrollWidth>t.clientWidth));await bench('zoom');
  await bench('test');await p.locator('.region[data-area="1"] .hit').first().click();
  await p.waitForSelector('.bench-response.wrong');
  await p.locator('.region[data-area="0"] .hit').first().click();
  await p.waitForSelector('.bench-response.right');await bench('skip');
  const boardCount=await p.evaluate(()=>WorkshopPlates.boards.reduce((s,b)=>s+b[2].length,0));assert.equal(boardCount,25);
  await p.evaluate(()=>{
   const click=(op,i=0)=>document.querySelector('[data-bench="'+op+'"][data-n="'+i+'"]').click();
   for(let j=1;j<25;j++){
    const s=S.astra.bench;
    const area=document.querySelector('[data-area="'+s.task+'"]');
    if(!area)throw Error('map '+j);
    area.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    if(!document.querySelector('.bench-response.right'))throw Error('area '+j);
    click('skip');
   }
   for(const [tab,n] of [[1,15],[2,6]]){
     click('tab',tab);
     for(let j=0;j<n;j++){
       const part=S.astra.bench.part;
       const name=WorkshopPlates.parts[part][0];
       const btn=[...document.querySelectorAll('[data-bench=part]')].find(x=>x.textContent===name);
       if(!btn||!document.querySelector('.part-art'))throw Error(name);
       btn.click();if(!document.querySelector('.bench-response.right'))throw Error(name+' failed');
       click('skip');
     }
   }
  });
  assert.equal((await saved()).astra.bench.passed.length,46);
  await bench('tab',3);
  await bench('decide',1);assert.equal((await saved()).astra.bench.step,0);
  for(let i=0;i<3;i++){
    if(i)await bench('skip');
    for(let j=0;j<4;j++){
      await bench('decide',j);
      if(i===1&&j===1){await p.reload();await p.waitForSelector('.bench-map');assert.equal((await saved()).astra.bench.step,2)}
    }
    await p.waitForSelector('.drawing circle[fill="url(#hotspot)"]');
  }
  await snap('case');
  await p.reload();await p.waitForSelector('#training');assert.equal((await saved()).astra.bench.passed.length,49);
  await bench('tab',0);await bench('board',2);await snap('board');
  console.log('PASS 5 diagrams, all 25 hit regions, 21 visual cards, 3 evidence exercises, wrong step, hot spot and reload');
  await go('lounge');
  const f=p.frameLocator('#q-game');
  await f.locator('.cell').first().waitFor();
  await f.locator('.cell').first().click({button:'right'});
  await p.waitForSelector('#q-host[data-pose=flag] .duet img');
  await p.waitForTimeout(350);
  const fit=await p.locator('#q-game').evaluate(x=>x.clientHeight);
  const size=await f.locator('.shell').evaluate(x=>x.getBoundingClientRect().height);
  assert(Math.abs(fit-size)<12,[fit,size].join('/'));
  assert.equal(await p.locator('.duet img').count(),2);
  await snap('flag');await p.setViewportSize({width:390,height:844});await go('jp/quest');await act('start');
  await p.waitForTimeout(500);
  assert(await p.evaluate(()=>[...document.querySelectorAll('main .q-options button')].every(el=>{
    const r=el.getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button')===el;
  })));
  assert(await p.evaluate(()=>{
   const body=document.querySelector('#q-pet').getBoundingClientRect(),stats=document.querySelector('.q-stats').getBoundingClientRect();
   return body.top>=stats.bottom||body.bottom<=stats.top||body.left>=stats.right||body.right<=stats.left;
  }));
  await snap('mobile');
  assert.deepEqual(errors,[]);
  console.log('PASS flag response, frame fit, mobile controls, no script errors or network');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
