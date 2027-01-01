// Run after build.py. All browser state belongs to a temporary offline profile.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),url=require('node:url'),fs=require('node:fs');
const Q=require('../quest/core.js');
const pageURL=url.pathToFileURL(path.resolve(__dirname,'../dist/Astra-Academy.html')).href;
const keys={gakkou:'がっこう',ryokou:'りょこう',konnichiha:'こんにちは',kitte:'きって',kanpai:'かんぱい',
 'shin\'you':'しんよう',shashin:'しゃしん',matcha:'まっちゃ',chotto:'ちょっと',denwa:'でんわ','コーヒー':'こーひー',kyou:'きょう','ｶﾞｯｺｳ':'がっこう'};
for(const [k,v] of Object.entries(keys))assert.equal(Q.kana(k),v,k);
assert.equal(Q.kana('kan',false),'かn');
const due=n=>n;
let card=Q.sm2(null,4,due);
assert.equal(card.due,1);
card=Q.sm2(card,4,due);assert.equal(card.due,6);
card=Q.sm2(card,5,due);assert.equal(card.due,15);assert.equal(card.ef,2.6);
card=Q.sm2(card,1,due);assert.equal(card.reps,0);assert.equal(card.days,1);
for(let i=0;i<10;i++)card=Q.sm2(card,0,due);
assert.equal(card.ef,1.3);
const sim=Q.start(['a','b','c','d','e'],'read','N5');
sim.q={id:'a',hints:0};Q.submit(sim,'miss');
assert.equal(sim.detail,'a');assert.equal(sim.queue[3],'a');assert.equal(Q.submit(sim,'pass'),undefined);
delete sim.detail;sim.q={id:'b'};Q.submit(sim,'miss');assert.equal(sim.queue[2],'b');
console.log('PASS kana, SM-2, repeat insertion, detail guard');
(async()=>{
 const b=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--disable-gpu','--mute-audio']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:920}});
  const errors=[];p.on('pageerror',err=>errors.push(String(err)));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,80))});
  p.setDefaultTimeout(4500);p.setDefaultNavigationTimeout(45000);
  const get=key=>p.locator('[data-q="'+key+'"]'),act=key=>get(key).first().click(),
   pref=(key,v)=>p.selectOption('[data-qpref="'+key+'"]',v),
   go=async route=>{await p.goto(pageURL+'#/'+route);await p.waitForFunction(path=>document.querySelector('main').dataset.path==='/'+path,route)};
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('wanjuanting.v3k')));
  const shot=async key=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'quest-'+key+'.png'),animations:'disabled'})};
  await go('');
  await p.fill('#q-search','hoshi');await act('add');
  assert((await state()).jp.garden.books.b0.ids.length===1);
  await go('jp/quest');await act('pet');assert((await p.innerText('#q-pet span')).length>0);
  await act('fold');await p.reload();await act('unfold');
  p.once('dialog',dlg=>dlg.accept('晚课生词'));
  await act('newbook');assert(await get('start').isDisabled());
  await p.fill('#q-search','sora');await act('add');
  assert.equal(await p.inputValue('#q-search'),'sora');
  assert(await get('start').isEnabled());assert.match(await p.innerText('.q-note'),/晚课生词 · 1 词/);
  await pref('book','verb');assert.match(await p.innerText('.q-note'),/高频动词 · [1-9]/);
  await pref('book','pop');assert.match(await p.innerText('.q-note'),/J-Pop.*[1-9]/);
  await pref('book','N5');await pref('mode','read');await act('start');
  const id=(await state()).astra.round.queue[0];
  assert.equal(await get('choose').count(),4);
  assert.equal(new Set(await get('choose').locator('span').allTextContents()).size,4);
  await act('pet');await act('hint');
  assert.equal(await p.locator('.q-options button:disabled').count(),1);
  await shot('options');
  const {ids,exclude}=(await state()).astra.round.q;
  await p.keyboard.press(String(1+ids.findIndex(k=>k!==id&&k!==exclude)));
  await get('next').waitFor();
  assert.match(await p.innerText('main'),/声调核|声调待核/);await act('ruby');
  assert(await p.locator('blockquote ruby').count()>0);
  const wrong=await state();assert.equal(wrong.astra.round.queue.indexOf(id),3);assert.equal(wrong.jp.garden.n,1);
  await p.reload();await act('resume');await act('next');
  const round=async()=>{
   for(let n=0;n<25;n++){
    const r=(await state()).astra.round;if(!r)return;
    const q=r.q;
    await p.keyboard.press(String(q.ids.indexOf(q.id)+1));
   }
   assert.fail('round stalled');
  };
  await act('cut');await round();
  const cleared=await state();
  assert.equal(cleared.jp.garden.n,10);assert.equal(cleared.astra.dust,10);
  assert.equal(Object.keys(cleared.astra.cuts).length,1);
  assert(!cleared.jp.box[Object.keys(cleared.astra.cuts)[0]]);
  assert.equal(cleared.astra.mistakes[id],1);
  assert.equal(cleared.jp.box[id].days,1);
  await p.reload();assert.equal((await state()).astra.dust,10);
  await act('errors');await round();assert.equal((await state()).astra.mistakes[id],undefined);
  await go('gallery');assert(await p.locator('.stamped').count()>0);await act('unlock');await act('close');
  assert.equal((await state()).astra.dust,10);assert((await state()).astra.unlocked.tea);
  console.log('PASS 4 choices, hints, keyboard, wrong retry, cut, one-time rewards, error drill, pet, gallery');
  await go('jp/quest');await pref('book','b0');await pref('mode','type');await act('start');
  const selected=await p.evaluate(()=>dictById(S.astra.round.q.id).kana);assert.equal(selected,'ほし');
  await p.fill('#q-input','inu');await p.keyboard.press('Enter');await get('next').waitFor();
  assert.equal((await state()).astra.round.queue.length,1);
  await act('next');
  await p.fill('#q-input','hoshi');assert.equal(await p.innerText('.q-spelling'),'ほし');
  await p.keyboard.press('Enter');await get('desk').waitFor();
  await act('desk');await pref('book','N4');await pref('mode','dictate');
  await p.evaluate(()=>{Object.defineProperty(window.speechSynthesis,'getVoices',{configurable:true,value:()=>[]})});
  await act('start');assert.notEqual(await p.innerText('#q-clue'),'♪');
  await act('input');await act('hint');await act('hint');assert.match(await p.innerText('#q-hint'),/首假名/);
  const first=(await state()).astra.round.q.id;
  const answer=await p.evaluate(()=>AstraQuest.kana(dictById(S.astra.round.q.id).kana));
  for(const c of answer)await p.locator('.q-tiles button:enabled').getByText(c,{exact:true}).first().click();
  await act('check');assert.notEqual((await state()).astra.round.queue[0],first);
  await act('miss');await act('next');await act('desk');
  await act('match');const target=await get('pair').first().getAttribute('data-id');
  await p.locator('[data-col="0"][data-id="'+target+'"]').click();
  await p.locator('[data-col="1"][data-id="'+target+'"]').click();
  assert.equal(await p.locator('.q-match button:disabled').count(),2);await act('desk');
  await act('listen');await p.waitForFunction(()=>document.querySelector('#q-zh').textContent!=='…');
  await act('hold');await act('skip');await act('desk');
  await p.evaluate(()=>{delete S.astra.round;S.jp.box['J1000580']={b:2,due:todayStr()};save()});
  await pref('book','N5');await pref('mode','gap');await act('start');assert.equal((await state()).astra.round.q.id,'J1000580');
  assert.match(await p.innerText('#q-clue'),/＿＿/);await act('cut');
  await act('desk');await p.evaluate(()=>{delete S.astra.round;save()});
  await pref('mode','hear');await act('start');assert.notEqual(await p.innerText('#q-clue'),'♪');
  console.log('PASS custom book, spelling, blocks, timer, listening, voice fallback, due priority, cloze');
  await go('');
  // Expose the generated board only inside this isolated test frame to play a full win.
  await p.evaluate(()=>{
    const node=document.getElementById('lounge-source');
    node.textContent=JSON.stringify(JSON.parse(node.textContent).replace('let G = null','window.getTestBoard=()=>G;let G = null'));
  });
  await go('lounge');
  const iframe=p.frameLocator('#q-game');
  await iframe.locator('#board .cell').first().waitFor();
  for(const [key,n] of [['intermediate',256],['expert',480],['custom',144],['beginner',81]]){
    await iframe.locator('[data-diff="'+key+'"]').click();
    assert.equal(await iframe.locator('.cell').count(),n);
  }
  await iframe.locator('[data-diff="custom"]').click();
  for(const [key,v] of [['Cols','5'],['Rows','5'],['Mines','1']]){
   const el=iframe.locator('#in'+key);await el.fill(v);await el.blur();
  }
  await iframe.locator('.cell').first().click();
  const f=await (await p.locator('#q-game').elementHandle()).contentFrame();
  await f.waitForFunction(()=>['playing','won'].includes(getTestBoard().status));
  await f.evaluate(()=>{
   const g=getTestBoard();
   for(const tile of document.querySelectorAll('.cell'))if(g.status==='playing'&&!g.mines.has(+tile.dataset.i)&&!g.cells[+tile.dataset.i])tile.click();
  });
  await p.waitForFunction(()=>S.astra.mines.games?.[0]?.result==='win');
  await shot('win');const game=await state();assert(game.astra.mines.best['custom-5-5-1']);assert.equal(await p.locator('.won img').count(),2);
  await go('settings');
  const wait=p.waitForEvent('download');await p.evaluate(()=>exportBackup());
  const backup=JSON.parse(fs.readFileSync(await (await wait).path(),'utf8'));
  await p.evaluate(d=>{const old=structuredClone(d);delete old.astra;applyBackup(old);},backup);
  assert.equal(await p.evaluate(()=>!!S.astra?.mines?.games),false);
  await p.evaluate(d=>applyBackup(d),backup);
  await go('lounge');assert.equal(await iframe.locator('.cell').count(),81);
  assert.deepEqual((await state()).astra.mines.best,game.astra.mines.best);
  assert.equal((await state()).astra.dust,game.astra.dust);
  await iframe.locator('button[aria-label="战绩与复盘"]').click();
  assert(await iframe.locator('[data-replay]').count()>0);
  console.log('PASS embedded win, best, celebration, replay, actual JSON export/import and legacy backup');
  for(const [width,theme] of [[360,'dark'],[390,'light'],[1360,'dark'],[1280,'light']]){
   await p.setViewportSize({width,height:880});await p.evaluate(t=>document.documentElement.dataset.theme=t,theme);
   for(const route of ['','jp/quest','gallery','lounge','repair','music/fretboard']){
    await go(route);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' overflow at '+width);
    if(route==='lounge')await iframe.locator('.cell').first().waitFor();
    if(route==='jp/quest'){await act('resume');await shot('cards-'+width);await act('desk')}
    if(route==='repair'&&width===1280){await p.waitForSelector('.q-lab',{state:'visible'});await shot('lab')}
    if(route==='lounge'&&width===390)await shot('mobile');
   }
  }
  assert.deepEqual(errors,[]);console.log('PASS 24 offline route, width and theme combinations, no errors or external requests');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
