/* 星奈 · The default offline document never contacts a server. The optional
 * loopback launcher injects a per-launch capability into its own copy only. */
const Xingnai=(()=>{
 const Dflt={rate:.78,volume:.85,pitch:1,delay:650,bell:.55,repeat:false,read:false,voice:''};
 const tag=document.querySelector('meta[name="astrorum-voice"]');
 const linked=!!tag&&location.origin==='http://127.0.0.1:8797';
 const session=linked?tag.content:'';
 tag?.remove();
 const bound=(n,l,h,d)=>typeof n==='number'&&Number.isFinite(n)?Math.min(h,Math.max(l,n)):d;
 const sys=()=>window.speechSynthesis;
 const voices=lang=>(sys()?.getVoices()||[]).filter(v=>v.localService&&new RegExp('^'+lang+'([-_]|$)','i').test(v.lang));
 const key=v=>'sys:'+(v.voiceURI||v.name);
 // Keep device voice identifiers separate from exported learning records.
 let remote=[],voiceId='',epoch=0,playing=null,delayTask=0,controller=null,watchdog=0,ac=null;
 try{voiceId=localStorage.getItem('astrorum.voice')||''}catch{}
 let useRemote=false;
 const choose=k=>{voiceId=k;try{localStorage.setItem('astrorum.voice',k)}catch{}};
 function prefs(){
   const p=S.xingnai??{};
   return {rate:bound(p.rate,.5,1.3,Dflt.rate),volume:bound(p.volume,0,1,Dflt.volume),
    pitch:bound(p.pitch,.7,1.4,1),delay:bound(p.delay,350,2200,650),bell:bound(p.bell,0,1,Dflt.bell),
    read:p.read===true,repeat:p.repeat===true};
 }
 const native=lang=>{const a=voices(lang);return a.find(v=>key(v)===voiceId)||a[0]};
 const remoteVoice=()=>useRemote&&linked&&remote.find(v=>voiceId==='hm:'+v.id);
 const available=lang=>lang==='ja'&&remoteVoice()||native(lang);
 const info=line=>{const a=document.querySelector('#xn-status');if(a)a.textContent=line};
 const wave=on=>document.querySelector('.ac-wave')?.classList.toggle('speaking',on);
 function stop(){
   ++epoch;clearTimeout(delayTask);clearTimeout(watchdog);wave(false);
   controller?.abort();controller=null;
   if(playing){playing.onended=playing.onerror=null;playing.pause();playing=null}
   sys()?.cancel();
   document.querySelector('.xn-loading')?.remove();
 }
 function later(fn,ms=prefs().delay){clearTimeout(delayTask);delayTask=setTimeout(fn,ms)}
 function bell(ok,preview=false){
   const gain=prefs().bell;if(!gain||!window.AudioContext)return;
   try{
     ac??=new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{});
     const at=ac.currentTime+.008;
     // A single glass timbre with partials, or two short rounded low pulses.
     const tone=(from,to,when,time,loud,type)=>{
       const t=at+when,o=ac.createOscillator(),g=ac.createGain();
       o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+time);
       g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(gain*loud,t+.009);
       g.gain.exponentialRampToValueAtTime(.00001,t+time);
       o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+time+.008);
     };
     if(ok){tone(1240,1234,0,.41,.22,'sine');tone(2660,2640,0,.19,.055,'sine')}
     else for(const t of [0,.144]){tone(243,146,t,.132,.25,'triangle');tone(486,292,t,.115,.055,'sine')}
     if(preview)info(ok?'答对 · 叮':'答错 · bu-bu');
   }catch{if(preview)info('此浏览器暂时无法播放提示音')}
 }
 async function request(name,params,signal){
   if(!linked)throw Error('仅本机声音版支持');
   const res=await fetch('/xingnai/'+name,{method:'POST',headers:{'Content-Type':'application/json','X-Academia':session},
     body:JSON.stringify(params),mode:'same-origin',redirect:'error',credentials:'omit',cache:'no-store',signal});
   if(!res.ok){
     const msg=await res.json().catch(()=>({}));throw Error(msg.error||'本机声音服务暂不可用');
   }
   return res;
 }
 const cache=new Map();
 function speak(text,mul=1,lang='ja',done=null,preview=false){
   stop();
   const cur=epoch,p=prefs(),h=lang==='ja'&&remoteVoice(),v=native(lang);
   if(!h&&(!v||!window.SpeechSynthesisUtterance))return false;
   const rate=lang==='ja'?p.rate*mul:.9;
   let repeat=p.repeat&&lang==='ja',completed=false,usingNative=!h;
   function finish(failed=false){
     if(cur!==epoch||completed)return;
     clearTimeout(watchdog);wave(false);
     document.querySelector('.xn-loading')?.remove();
     if(!failed&&repeat){repeat=false;later(play,p.delay);return}
     completed=true;
     if(preview)info(failed?'试听失败，请检查本机音色或改用系统日语。':'试听结束 ✦');
     done?.(failed);
   }
   function fallback(){
     if(cur!==epoch||completed)return;
     document.querySelector('.xn-loading')?.remove();
     if(h&&!usingNative&&!preview&&v){usingNative=true;toast('星奈合成失败，本次改用本机日语。');play()}
     else finish(true);
   }
   async function play(){
     if(cur!==epoch||completed)return;
     clearTimeout(watchdog);
     if(usingNative){
       try{
         const u=new SpeechSynthesisUtterance(text);
         u.voice=v;u.lang=lang==='ja'?'ja-JP':'zh-CN';u.rate=rate;u.volume=p.volume;u.pitch=lang==='ja'?p.pitch:1;
         u.onstart=()=>{if(cur===epoch&&!completed)wave(true)};
         u.onend=()=>finish();u.onerror=()=>finish(true);
         watchdog=setTimeout(()=>finish(true),Math.max(16000,text.length*550));
         sys().speak(u);
       }catch{finish(true)}
       return;
     }
     const k=h.id+'\n'+text;
     try{
       if(!cache.has(k)){
         const msg=document.createElement('small');msg.className='xn-loading';msg.textContent='星奈正在合成日语…';
         if(!preview)document.querySelector('.ac-wave,.q-switches,.s-core')?.after(msg);
         else info('正在用 HachiMic 合成，首次加载模型需要一点时间…');
         controller=new AbortController();
         watchdog=setTimeout(()=>controller?.abort(),180000);
         const a=await request('say',{voice:h.id,text},controller.signal);
         if(a.headers.get('content-type')!=='audio/wav')throw Error('无效音频');
         const blob=await a.blob();
         if(cur!==epoch)return;
         if(cache.size>=24){const first=cache.keys().next().value;URL.revokeObjectURL(cache.get(first));cache.delete(first)}
         cache.set(k,URL.createObjectURL(blob));
       }
       if(cur!==epoch)return;
       clearTimeout(watchdog);document.querySelector('.xn-loading')?.remove();
       const audio=playing=new Audio(cache.get(k));
       audio.preservesPitch=true;audio.playbackRate=rate;audio.volume=p.volume;
       audio.onplay=()=>{if(cur===epoch)wave(true)};
       audio.onended=()=>finish();
       audio.onerror=()=>finish(true);
       await audio.play();
     }catch{fallback()}
   }
   play();return true;
 }
 const btn='<button type="button" class="xn-tune" data-xn="open" title="语速、音色、试听与答题提示音">✦ 星奈调音</button>';
 const settings=[
   ['rate','日语语速',.5,1.3,.01],['pitch','系统音高',.7,1.4,.05],['volume','语音音量',0,1,.05],
   ['delay','发音间隔',350,2200,50],['bell','答题提示音',0,1,.05]
 ];
 const format=(k,val)=>k==='delay'?(val/1000).toFixed(2)+' 秒':k==='volume'||k==='bell'?Math.round(val*100)+'%':val.toFixed(2)+'×';
 async function open(){
   if(document.getElementById('xn-dialog'))return;
   stop();
   const box=document.createElement('dialog');box.id='xn-dialog';box.setAttribute('aria-labelledby','xn-title');
   box.innerHTML=`<header><div><small lang="la">✧　VOX STELLARUM</small><h2 id="xn-title">星奈调音室</h2><p>日语朗读与答题提示音</p></div>
    <img alt="" src="${astraArt('cantus')}"><button type="button" aria-label="关闭" data-v="close">×</button></header>
    <section><label class="xn-label">日语音色<select id="xn-voice"></select></label>
    <div class="xn-help" id="xn-help"></div>
    ${settings.map(([k,t,min,max,step])=>`<label class="xn-range">${t}<input type="range" min="${min}" max="${max}" step="${step}" data-val="${k}"><output></output></label>`).join('')}
    <div class="xn-opt"><label><input type="checkbox" data-val="repeat"> 间隔再读一次</label><label><input type="checkbox" data-val="read"> 辨义题也自动读新词</label></div>
    <div class="xn-row"><button data-v="yes">✓ 叮</button><button data-v="no">× bu-bu</button><button data-v="reset">恢复默认</button></div>
    <label class="xn-label">试读日文<input id="xn-sample" lang="ja" maxlength="120" value="星空の下で、一緒に勉強しましょう。"></label>
    <div class="xn-row"><button data-v="test" class="pri">▶ 试听</button><button data-v="stop">停止</button><button data-v="close">完成</button></div>
    <small id="xn-status" role="status"></small></section>`;
   document.body.append(box);
   const find=x=>box.querySelector(x),sel=find('#xn-voice');
   function draw(){
     const options=voices('ja').map(v=>[key(v),v.name+' · 本机']);
     sel.replaceChildren(new Option(options.length?'系统默认 · 日语':'未安装本地日语语音',''));
     for(const [key,name] of options)sel.add(new Option(name,key));
     for(const {id,name} of remote)sel.add(new Option('HachiMic · '+name,'hm:'+id));
     sel.value=voiceId;if(sel.selectedIndex<0)sel.selectedIndex=0;
     find('[data-val=pitch]').disabled=!!remoteVoice();
     find('#xn-help').textContent=linked?'用 HachiMic 保存你有权使用的音色，重新打开这里后选择。语速会保留原音高。':'可直接调系统语音。使用 HachiMic 时，请从配套包的 Start-Voice.cmd 启动学院。';
   }
   function values(){
     const p=prefs();
     for(const el of box.querySelectorAll('[data-val]')){
       const k=el.dataset.val;
       if(el.type==='checkbox')el.checked=p[k];else{el.value=p[k];el.nextElementSibling.textContent=format(k,p[k])}
     }
   }
   box.addEventListener('input',ev=>{
     const el=ev.target,k=el.dataset.val;if(!k)return;
     S.xingnai={...prefs(),[k]:el.type==='checkbox'?el.checked:+el.value};save();values();
   });
   sel.onchange=()=>{stop();choose(sel.value);useRemote=sel.value.startsWith('hm:');draw();info('音色已切换')};
   box.addEventListener('click',ev=>{
     const op=ev.target.closest('button')?.dataset.v;if(!op)return;
     if(op==='close')return box.close();
     stop();
     if(op==='reset'){S.xingnai={};useRemote=false;choose('');save();draw();values();info('已恢复默认')}
     if(op==='yes'||op==='no')bell(op==='yes',true);
     if(op==='stop')info('已停止');
     if(op==='test'){
       const text=find('#xn-sample').value.trim();if(!text)return info('请先输入日语。');
       info('正在试听…');
       if(!speak(text,1,'ja',null,true))info('未找到可用音色。请安装日语语音包或选择本机 HachiMic 音色。');
     }
   });
   box.onclose=()=>{stop();sys()?.removeEventListener?.('voiceschanged',draw);box.remove()};
   draw();values();box.showModal();sys()?.addEventListener?.('voiceschanged',draw);
   info('调整会自动保存。答题只播放提示音。');
   if(linked){
     try{
       const data=await (await request('voices',{})).json();
       if(!box.isConnected)return;
       remote=data.voices;useRemote=remote.some(v=>voiceId==='hm:'+v.id);
       draw();info(remote.length?'本机已连接 · '+data.profile+' · '+remote.length+' 个可选音色':'请先在 HachiMic 保存音色。');
     }catch(err){info('连接失败。'+err.message)}
   }
 }
 document.addEventListener('click',ev=>{
   if(ev.target.closest('[data-xn=open]')){ev.preventDefault();open()}
 });
 if(linked&&voiceId.startsWith('hm:'))request('voices',{}).then(r=>r.json()).then(d=>{
   remote=d.voices;useRemote=remote.some(v=>voiceId==='hm:'+v.id);
 }).catch(()=>{});
 window.addEventListener('pagehide',stop);
 window.addEventListener('hashchange',()=>{document.querySelector('#xn-dialog')?.close();stop()});
 return {btn,open,stop,speak,available,prefs,later,bell};
})();
