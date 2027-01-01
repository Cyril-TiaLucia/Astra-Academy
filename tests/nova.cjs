const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process'),{chromium}=require('playwright');
const url=pathToFileURL(path.resolve(__dirname,'../dist/Astra-Academy.html')).href;
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--disable-gpu','--mute-audio']});
 let fixture;
 try{
  const p=await browser.newPage({viewport:{width:1440,height:930},reducedMotion:'reduce',offline:true});
  const errors=[];
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  p.on('request',e=>{if(/^https?:/.test(e.url()))errors.push(e.url().slice(0,60))});
  p.setDefaultTimeout(15000);p.setDefaultNavigationTimeout(45000);
  const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'nova-'+name+'.png'),animations:'disabled'})};
  const click=k=>p.locator('[data-q="'+k+'"]').first().click();
  await p.goto(url+'#/');await p.waitForSelector('.nova-slides');
  const read=()=>p.getAttribute('.g-land','data-scene');
  const start=await read();assert.equal(start,'aurora');
  await p.reload();assert.equal(await read(),'nix');
  const all=new Set();
  for(let i=0;i<5;i++){
    await p.click('.nova-slides [data-at="'+i+'"]');
    await p.waitForTimeout(140);all.add(await read());
    if(i===2)await shot('spring');
  }
  assert.equal(all.size,5);
  await p.click('.pet-more');
  await p.click('.pet-actions summary');await p.click('[data-p=write]');
  assert.equal(await p.getAttribute('.pet-stage img','data-action'),'writing');
  await p.goto(url+'#/jp/quest');await p.waitForSelector('.ac-desk');
  await p.evaluate(()=>{
   window.samples=[];window.osc=[];
   Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(t){this.text=t}}});
   Object.defineProperty(speechSynthesis,'getVoices',{configurable:true,value:()=>[{lang:'ja-JP',name:'local A',localService:true},{lang:'ja-JP',name:'remote B',localService:false}]});
   Object.defineProperty(speechSynthesis,'speak',{configurable:true,value:u=>{window.samples.push([u.text,u.rate]);u.onstart?.();setTimeout(()=>u.onend?.(),15)}});
   const create=AudioContext.prototype.createOscillator;
   AudioContext.prototype.createOscillator=function(){
     const o=create.call(this),fn=o.start.bind(o);
     o.start=(t)=>{window.osc.push(t);fn(t)};return o;
   };
  });
  await p.locator('.xn-tune').first().click();
  assert.equal(await p.inputValue('#xn-dialog [data-val=rate]'),'0.78');
  assert.equal(await p.locator('#xn-voice option').count(),2);
  await p.click('[data-v=test]');await p.waitForTimeout(100);
  assert.equal(await p.evaluate(()=>window.samples[0][1]),.78);
  await p.locator('[data-val=rate]').press('ArrowLeft');await p.click('[data-v=test]');
  assert.equal(await p.evaluate(()=>window.samples[1][1]),.77);
  await shot('studio');await p.locator('[data-v=close]').first().click();
  await p.selectOption('[data-qpref=book]','N2');await p.selectOption('[data-qpref=mode]','read');
  await click('start');await p.evaluate(()=>{window.samples=[];window.osc=[]});
  async function answer(pass){
    const i=await p.evaluate(pass=>{const q=S.astra.round.q;return q.ids.findIndex(x=>(x===q.id)===pass)},pass);
    await p.click('[data-q=choose][data-i="'+i+'"]');
  }
  await answer(true);await p.waitForTimeout(900);
  assert.equal(await p.getAttribute('.ac-figure','alt'),'缇娅 · 默许');
  assert.equal(await p.evaluate(()=>new Set(window.osc).size),1);
  assert.deepEqual(await p.evaluate(()=>window.samples),[]);
  await p.evaluate(()=>window.osc=[]);await answer(false);await p.waitForTimeout(800);
  assert.equal(await p.getAttribute('.ac-figure','alt'),'缇娅 · 再思量');
  assert.equal(await p.evaluate(()=>new Set(window.osc).size),2);
  assert.deepEqual(await p.evaluate(()=>window.samples),[]);await shot('miss');
  await click('sound');assert.equal(await p.evaluate(()=>window.samples.length),1);
  await p.setViewportSize({width:360,height:760});await p.locator('.xn-tune').first().click();
  assert(await p.evaluate(()=>{let e=document.querySelector('#xn-dialog');return e.scrollWidth<=e.clientWidth+1}));await shot('mobile');
  await p.locator('[data-v=close]').first().click();await p.reload();
  assert.equal(await p.evaluate(()=>S.xingnai.rate),.77);
  assert.deepEqual(errors,[]);await p.close();
  console.log('PASS 5 panoramas, CrossPet, local preview, settings persistence, 1/2 pulses and no speech on correct or incorrect answer, manual replay');
  fixture=spawn(process.env.PYTHON||'python3',[path.join(__dirname,'voice_test.py'),'--fixture'],{stdio:['ignore','pipe','inherit']});
  await new Promise((resolve,reject)=>{fixture.once('error',reject);fixture.stdout.once('data',resolve);fixture.once('exit',()=>reject(Error('fixture not ready')))});
  const page=await browser.newPage({viewport:{width:1150,height:830}});
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:8797/'))errors.push(r.url())});
  await page.goto('http://127.0.0.1:8797/#/jp/quest');
  await page.locator('.xn-tune').first().click();await page.selectOption('#xn-voice','hm:sample');
  assert(await page.isDisabled('[data-val=pitch]'));
  const wav=page.waitForResponse(r=>r.url().endsWith('/xingnai/say'));
  await page.click('[data-v=test]');assert.equal((await wav).status(),200);
  await page.waitForFunction(()=>document.getElementById('xn-status').textContent.includes('试听结束'));
  assert.deepEqual(errors,[]);
  console.log('PASS browser → loopback → sample profile → WAV playback using a simulated backend');
 }finally{fixture?.kill();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
