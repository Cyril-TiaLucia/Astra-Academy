// Offline visual contracts. Run after build.py. Use an isolated browser profile.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), {pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../dist/Astra-Academy.html');
const html=fs.readFileSync(file,'utf8');
const here=pathToFileURL(file).href;
// A previous standalone release may live outside Git. Compare only public
// course data, routes, event registrations and storage identifiers.
if(process.env.ASTRA_BASELINE){
 const before=fs.readFileSync(process.env.ASTRA_BASELINE,'utf8');
 const payload=source=>source.match(/<script id="wjt-data"[^>]*>([\s\S]*?)<\/script>/)[1];
 assert(payload(before).replaceAll('\u4e07\u5377\u5ead','群星学院')===payload(html),'Unexpected change to course data');
 for(const pattern of [/wanjuanting(?:\.|-)v\w+/g,/\bon\(['"][-\w]+['"]/g,/\bpath === ['"][^'"]+['"]/g,/href=["']#[^'"]*/g]){
  const expected=before.match(pattern),actual=html.match(pattern);
  if(pattern.source.startsWith('href')&&actual.length===expected.length+3){
   // Sidebar now locates its music anchor. The other two links are the
   // new routing helper and the inline dictionary search results.
   const at=expected.findIndex((x,i)=>x!==actual[i]);
   assert.equal(expected[at-1],'href="#/jp');assert.equal(expected[at],'href="#/settings');
   expected.splice(at,0,'href="#/music');
   expected.push('href="#/${path}','href="#/jp/dict/${x.id}');
  }
  if(pattern.source.startsWith('href')&&actual.length===expected.length+5){
   let cursor=0;
   const added=actual.filter(x=>{if(x===expected[cursor]){cursor++;return false}return true});
   assert.equal(cursor,expected.length);
   assert.deepEqual(added,['lounge','jp/quest','repair','repair/system/safe','repair/quiz'].map(path=>'href="#/'+path));
  }else assert.deepEqual(actual,expected,pattern.source);
 }
 console.log('PASS baseline data, internal links, routes, events and storage names');
}
const views=['','repair','repair/training','jp/quest','lounge','gallery','repair/ch','repair/ch/1','repair/quiz','repair/labs','repair/workorders','repair/workorders/C11','repair/devices','repair/devices/D01','repair/system','jp','jp/study','jp/dict','jp/dict/J1542720','jp/haiku','jp/placement','jp/grammar','jp/course','jp/review','jp/kotoba','music','music/ch/1','music/fretboard',...['chords','studio','metro','ear','capo'].map(t=>'music/fretboard?tool='+t),'embedded','stats','bookmarks','fav','wrong','history','settings','search'];
assert.doesNotMatch(html,/\u4e07\u5377[\u5ead\u4ead]|\u677e\u6708|\u4e07\s*\u5dfb\s*\u306e\s*\u5ead|garden-v1|--mountain|--land\b|@import|@@[A-Z-]+@@/);
const expectedArt=fs.readdirSync(path.resolve(__dirname,'../theme')).filter(f=>f.endsWith('.webp')).map(f=>f.slice(0,-5)).concat('tia').sort();
assert.deepEqual([...html.matchAll(/id="art-([a-z-]+)">UklGR/g)].map(m=>m[1]).sort(),expectedArt);
assert(expectedArt.length>=44);
assert(!html.includes('base64,@@'));
assert.equal((html.match(/id="academia-astrorum"/g)||[]).length,1);
assert.doesNotMatch(html,/<script[^>]+src=|(?:href|src)=[\\"']+https?:|url\(["']?https?:|target=[\\"']+_blank/i);
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),args:['--mute-audio','--disable-gpu']});
 const errors=[];
 try{
  const p=await browser.newPage({offline:true});
  p.on('request',r=>{if(/^https?:/.test(r.url())) errors.push(r.url().slice(0,100))});
  p.on('pageerror',e=>errors.push(String(e)));
  p.setDefaultTimeout(5000);
  await p.goto(here+'#/');
  await p.waitForSelector('.g-land');
  assert.equal(await p.locator('.brand svg.mark').count(),1);
  assert.equal(await p.locator('.brand b').textContent(),'Academia Astrorum');
  assert.equal(await p.locator('.brand small').textContent(),'群星学院');
  assert.equal(await p.locator('.g-tile .aa-emblem svg').count(),4);
  assert.match(await p.locator('.aa-motto').innerText(),/Per aspera ad astra\./);
  assert.match(await p.locator('#footer').innerText(),/群星学院/);
  assert.equal(await p.evaluate(()=>D.dictionary.items.length),15000);
  const sizes=await p.evaluate(async()=>{
   if(['--dome','--study-window','--loggia','--assistant'].some(name=>getComputedStyle(document.documentElement).getPropertyValue(name)))throw Error('Inline art must be scoped');
   if(!document.querySelector('.g-land').style.getPropertyValue('--loggia')||!getComputedStyle(document.querySelector('.g-land')).backgroundImage.includes('url('))throw Error('Home art not mounted');
   return Promise.all([...document.querySelectorAll('script[id^="art-"]')].map(async node=>{
    const img=new Image();img.src=astraArt(node.id.slice(4));await img.decode();return img.naturalWidth;
   }));
  });
  assert(sizes.every(n=>n>=200));
  const themes=await p.evaluate(()=>[document.documentElement.dataset.theme,getComputedStyle(document.body).color]);
  await p.click('[data-act="toggle-theme"]');
  await p.reload();
  await p.waitForSelector('.g-land');
  assert.notEqual(await p.evaluate(()=>document.documentElement.dataset.theme),themes[0]);
  assert.notEqual(await p.evaluate(()=>getComputedStyle(document.body).color),themes[1]);
  assert(await p.evaluate(()=>!!localStorage.getItem('wanjuanting.v3k')));
  for(const [width,theme] of [[360,'light'],[390,'dark'],[1360,'light'],[1280,'dark']]){
   await p.setViewportSize({width,height:850});
   for(const route of views){
    await p.goto(here+'#/'+route);
    await p.waitForFunction(s=>document.getElementById('main').dataset.path===s, '/'+route.split('?')[0]);
    const page=await p.evaluate(async theme=>{
     document.documentElement.dataset.theme=theme;
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     const main=document.querySelector('main');
     const blocked=[...main.querySelectorAll('.ac-sky,.ac-tutor,.aa-emblem,.mu-art,.aa-assistant')].filter(x=>getComputedStyle(x).pointerEvents!=='none');
     return {width:document.documentElement.scrollWidth,title:document.title,
       external:document.querySelectorAll('a[href^="http"],img[src^="http"],link[href^="http"]').length,
       blocked:blocked.length,content:main.textContent.trim().slice(0,55)};
    },theme);
    const msg=JSON.stringify({width,theme,route,page});
    if(page.width>width+1||page.external||page.blocked||!page.content||!/Academia Astrorum · 群星学院/.test(page.title)||/页面不存在|页面未找到|没有找到页面/.test(page.content))errors.push(msg);
   }
   console.log('Checked',views.length,'views',width,theme);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',views.length*4,'layout checks, embedded art, storage, navigation and offline use');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
