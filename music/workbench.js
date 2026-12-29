/* Practice workspace. Only the active instrument mounts its controls. */
const MusicBench=(()=>{
 'use strict';
 const K=PracticeKit,A=PracticeSound,M=MusicCore;
 const tabs={neck:'交互指板',studio:'和弦进行',chords:'指法字典',capo:'移调夹位',ear:'练耳',metro:'节拍器'};
 const url=tool=>'#/music/fretboard'+(tool==='neck'?'':'?tool='+tool);
 const links=active=>`<nav class="mw-tabs" aria-label="练习工具">${Object.entries(tabs).map(([k,t])=>`<a href="${url(k)}" ${active===k?'aria-current="page"':''}>${t}</a>`).join('')}</nav>`;
 const range=(n,k=0)=>Array.from({length:n},(_,i)=>i+k);
 const opts=(values,v)=>values.map(([a,b])=>`<option value="${esc(a)}" ${a===v?'selected':''}>${esc(b)}</option>`).join('');
 const roots=K.names.map((n,i)=>[i,n]);
 const field=(k,label,list,v)=>`<label>${label}<select data-k="${k}">${opts(list,v)}</select></label>`;
 const num=(k,label,v,min,max)=>`<label>${label}<input type="number" data-k="${k}" min="${min}" max="${max}" step="1" value="${v}"></label>`;
 const check=(k,label,on)=>`<label class="mw-check"><input type="checkbox" data-k="${k}" ${on?'checked':''}>${label}</label>`;
 const btn=(key,label,primary=false)=>`<button type="button" data-do="${key}" class="btn ${primary?'pri':''}">${label}</button>`;
 const status='<div class="mw-status" role="status"></div>';
 const row=str=>`<div class="mu-row mw-row">${str}</div>`;
 const labelOf=q=>K.names[q.key]+(q.mode==='degree'?' 大调':'')+' · '+q.label;
 function drawGrip(g,title){
   const x=i=>32+23*i,y=f=>41+(f-g.base)*24;
   const mark=(cx,cy,str,cls='')=>`<text class="${cls}" x="${cx}" y="${cy}" dy=".35em" text-anchor="middle">${str}</text>`;
   const line=(a,b,c,d,w=1)=>`<path d="M${a} ${b} L${c} ${d}" fill="none" stroke="currentColor" stroke-width="${w}"/>`;
   const code=g.frets.map(f=>f<0?'X':f).join(' ');
   const lines=range(6).map(i=>line(x(i),29,x(i),149)+line(32,29+i*24,147,29+i*24,i===0&&g.base===1?3:1)).join('');
   const bars=g.bars.map(b=>`<path d="M${x(b.from)} ${y(b.fret)} Q${(x(b.from)+x(b.to))/2} ${y(b.fret)-10} ${x(b.to)} ${y(b.fret)}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>`).join('');
   const dots=g.frets.map((f,i)=>f<1?mark(x(i),14,f===0?'○':'X'):
     `<circle cx="${x(i)}" cy="${y(f)}" r="9"/>`+mark(x(i),y(f),g.fingers[i],'mw-finger')).join('');
   return `<svg viewBox="0 0 175 162" role="img" aria-label="${title} 六弦至一弦 ${code}">${lines}${mark(13,41,g.base)}${bars}${dots}</svg>`;
 }
 function mount(host,s,save,neck,lesson){
   const p=s.practice, requested=parseHash().query.tool;
   const tool=Object.hasOwn(tabs,requested)?requested:'neck';
   host.innerHTML=links(tool)+`<div class="mw-head"><h1><span class="aa-guitar" aria-hidden="true">${academyGuitarArt()}</span>${tabs[tool]}</h1>${field('tone','试听音色',[['guitar','清音电吉他'],['piano','柔和电钢']],p.tone)}</div><div class="mw-body"></div>`;
   const box=host.querySelector('.mw-body'), get=q=>box.querySelector(q);
   const change=(k,fn)=>get('[data-k="'+k+'"]').onchange=ev=>fn(ev.target.value,ev.target);
   const action=(k,fn)=>get('[data-do="'+k+'"]').onclick=fn;
   const sound=(run,end)=>A.start(host,get('.mw-status')||get('.mu-note'),p.tone,run,end);
   const preview=(notes,spread=.105)=>sound(api=>api.chord(notes,api.now,1.8,spread));
   host.querySelector('[data-k=tone]').onchange=ev=>{
     A.stop();p.tone=ev.target.value;save();
     if(tool!=='ear')preview([52,59,64],.09);
   };
   function bind(model,rerender){
     for(const input of box.querySelectorAll('[data-k]')){
       const key=input.dataset.k;
       if(!Object.hasOwn(model,key))continue;
       input.onchange=()=>{
         let val=input.type==='checkbox'?input.checked:input.value;
         if(typeof model[key]==='number'){
           if(input.type==='number'&&!input.checkValidity()||val===''){input.value=model[key];return}
           val=+val;
         }
         model[key]=val;rerender(key);save();
       };
     }
   }
   function transport(label,run,after=()=>{}){
     const control=get('[data-do=play]');
     let playing=false;
     const finish=()=>{playing=false;control.textContent=label;control.setAttribute('aria-pressed','false');after()};
     control.onclick=()=>{
       if(playing){A.stop();return}
       playing=true;control.textContent='停止';control.setAttribute('aria-pressed','true');
       sound(run,finish);
     };
   }
   function studio(){
     const d=p.studio;
     box.innerHTML=`<section class="mu-box">
       ${row(field('template','进行模板',[...K.templates.map(([t],i)=>[i,pad(i+1)+' · '+t]),[-1,'我的进行']],d.template)
         +field('key','大调主音',roots,d.key)+num('bpm','BPM',d.bpm,40,220)+check('loop','循环',d.loop)+btn('play','开始伴奏',true))}
       <div class="mw-bars"></div><div class="mw-pulse" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
       <details class="mw-editor"><summary>编辑 4–8 小节进行</summary>
        <p>每小节一个和弦，按当前调输入，用空格分隔。支持斜线低音，如 C G/B Am F。</p>
        ${row('<input aria-label="自定义和弦进行" data-line maxlength="150" spellcheck="false">'+btn('store','保存并选用',true)+btn('mine','载入已存进行'))}
        <small>支持大三、m、7、maj7、m7、sus4、add9、dim。保存将更新「我的进行」。</small>
        <div role="alert" class="mw-alert"></div>
       </details>${status}</section>
       <section class="mu-box mw-follow"><div class="mw-now"></div>
        <div class="mu-scroll" tabindex="0" aria-label="伴奏指板"><table class="mu-neck"><thead><tr><th>弦</th>${range(13).map(f=>`<th>${f||'空弦'}</th>`).join('')}</tr></thead>
        <tbody>${M.strings.map((m,i)=>`<tr><th>${i+1} · ${K.names[m%12]}</th>${range(13).map(f=>`<td><button data-midi="${m+f}" aria-label="${i+1} 弦 ${f} 品">${K.names[(m+f)%12]}</button></td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <small>深色为根音，绿色为其余和弦音，浅色为推荐音阶。每小节四拍。点小节预听，伴奏中可点指板跟弹。</small>
       </section>`;
     const bars=get('.mw-bars'),input=get('[data-line]'),dots=Array.from(box.querySelectorAll('.mw-pulse i'));
     let label;
     const cells=Array.from(box.querySelectorAll('[data-midi]'));
     let list,selected=-1;
     function mark(i){
       if(i===selected)return;
       selected=i;
       const c=list[i],scale=K.scale(c,d.key),tones=K.tones(c);
       Array.from(bars.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
       const spell=K.spelled(scale.title.split(' ')[0],scale.notes);
       const chord=K.chordLabels(c,label);
       const display=label.slice();
       scale.notes.forEach((pc,i)=>display[pc]=spell[i]);
       tones.forEach((pc,i)=>display[pc]=chord[i]);
       get('.mw-now').innerHTML=`<strong>${K.format(c,label)}</strong><span>和弦音　${chord.join(' · ')}${c.bass===null?'':'　低音 '+display[c.bass]}</span><span>${scale.title}　${spell.join(' ')}</span>`;
       for(const key of cells){
         const n=+key.dataset.midi%12;
         if(key.textContent!==display[n])key.textContent=display[n];
         key.className=n===c.root?'is-root':tones.includes(n)?'mw-tone':scale.notes.includes(n)?'is-in':'';
       }
     }
     function refresh(){
       A.stop();selected=-1;label=K.inKey(d.key);list=K.sequence(d).map(c=>K.move(c,d.key));
       bars.innerHTML=list.map((c,i)=>`<button class="btn"><small>${pad(i+1)}</small>${K.format(c,label)}</button>`).join('');
       input.value=list.map(c=>K.format(c,label)).join(' ');
       get('.mw-alert').textContent='';get('.mw-status').textContent='';
       mark(0);
     }
     bind(d,k=>{if(k==='template'||k==='key')refresh()});
     bars.onclick=ev=>{
       const b=ev.target.closest('button');if(!b)return;
       const i=Array.from(bars.children).indexOf(b);
       A.stop();mark(i);preview(K.voicing(list[i]),.085);
     };
     get('.mu-neck').onclick=ev=>{const midi=Number(ev.target.dataset.midi);if(midi&&!A.audition(p.tone,midi))preview([midi])};
     action('store',()=>{
       try{
         d.custom=K.line(input.value).map(c=>K.symbol(K.move(c,-d.key))).join(' ');
         d.template=-1;get('[data-k=template]').value='-1';refresh();save();
         get('.mw-status').textContent=MEM_ONLY?'本次仅在内存保存，请导出备份。':'已保存到「我的进行」，可在设置中导出备份。';
       }catch(e){get('.mw-alert').textContent=e.message}
     });
     action('mine',()=>{d.template=-1;get('[data-k=template]').value='-1';refresh();save()});
     transport('开始伴奏',api=>{
       get('.mw-status').textContent='';
       api.schedule((step,at)=>{
         const beat=step%4,i=Math.floor(step/4)%list.length;
         if(step&&i===0&&!beat&&!d.loop)return null;
         const sec=60/d.bpm;
         api.tick(at,beat?0:2);
         if(beat===0||beat===2)api.chord(K.voicing(list[i]),at,Math.min(1.95,sec*1.82),.012);
         api.ui(at,()=>{mark(i);dots.forEach((dot,n)=>dot.classList.toggle('now',n===beat))});
         return sec;
       });
     },()=>dots.forEach(dot=>dot.classList.remove('now')));
     refresh();
   }
   function chords(){
     box.innerHTML=`<section class="mu-box">
       ${row(field('root','根音',roots,0)+field('quality','和弦性质',K.qualities.map(t=>[t,K.kinds[t][0]+'　'+(t||'maj')]),''))}
       <p class="mw-caption"></p><div class="mw-grips"></div>
       <small>从左至右为六弦到一弦。左侧数字标起始品，圆点数字是手指，1 为食指，4 为小指。X 不弹，○ 为空弦，弧线为横按。</small>${status}</section>`;
     function show(){
       A.stop();
       const root=+get('[data-k=root]').value,type=get('[data-k=quality]').value;
       const name=K.names[root]+type, tones=K.tones({root,type}), grips=K.grips(root,type);
       get('.mw-caption').textContent=name+'　·　'+K.chordLabels({root,type}).join('  ')+'　／　'+grips.length+' 个把位';
       get('.mw-grips').innerHTML=grips.map((g,i)=>{
         const missing=tones.filter(x=>!g.notes.some(n=>n%12===x));
         return `<section><h2>${name} <small>${g.frets.includes(0)?'开放':g.low+' 品起'}</small></h2>
           ${drawGrip(g,name)}<small>${g.frets.map(n=>n<0?'X':n).join(' ')}${missing.length?' · 省略 '+missing.map(v=>K.names[v]).join(' '):''}</small>
           ${btn('arp'+i,'琶音试听')}</section>`;
       }).join('');
       grips.forEach((g,i)=>action('arp'+i,()=>preview(g.notes,.155)));
     }
     change('root',show);change('quality',show);show();
   }
   function capo(){
     const r=p.range,d=p.studio;
     const pitches=range(61,36).map(n=>[n,M.name(n,s.prefs)]);
     box.innerHTML=`<section class="mu-box">
       ${row(field('key','原调（大调）',roots,r.key)+field('high','原曲最高音',pitches,r.high)+field('limit','舒适最高音',pitches,r.limit))}
       <div class="mw-advice"></div>
       <p class="mw-caption"></p>
       <div class="mu-scroll"><table class="mw-table"><thead><tr><th>夹位</th><th>指型调</th><th>按弦顺序</th><th>预计大横按</th></tr></thead><tbody></tbody></table></div>
       <p><small>按当前进行逐小节估计。优先采用常用开放指型，其余用 E 或 A 型横按。斜线低音随调移动，额外低音难度未计入。并列时推荐夹位更低的方案。</small></p>
       <small>默认让移调后最高音对齐舒适上限。若舒适音更高会升调，仍需核对最低音是否适合。</small>
       ${row(btn('follow','用目标调打开伴奏',true))}</section>`;
     function show(){
       const seq=K.sequence(d), data=K.capoRows(seq,r.key,r.high,r.limit);
       get('.mw-advice').innerHTML=`<strong>${K.names[r.key]} → ${data.target}</strong>　${data.delta===0?'无需移调':(data.delta>0?'升':'降')+Math.abs(data.delta)+' 个半音'}<br>推荐${data.best.capo?'夹 '+data.best.capo+' 品':'不夹'}，用 ${data.best.key} 调指型 · ${data.best.bars} 次大横按`;
       get('.mw-caption').textContent='依据「'+(d.template===-1?'我的进行':K.templates[d.template][0])+'」　'+seq.map(c=>K.format(K.move(c,r.key),K.inKey(r.key))).join('  ');
       get('tbody').innerHTML=data.rows.map(z=>`<tr class="${z===data.best?'mw-best':''}"><th>${z.capo} 品${z===data.best?' ★':''}</th><td>${z.key}</td><td>${z.chords.join('　')}</td><td>${z.bars} / ${seq.length}</td></tr>`).join('');
     }
     bind(r,show);show();
     action('follow',()=>{d.key=K.mod(r.key+r.limit-r.high);save();location.hash=url('studio')});
   }
   function ear(){
     const e=p.ear;
     box.innerHTML=`<section class="mu-box">
       ${row(field('mode','训练类型',Object.entries(K.modes).map(([k,v])=>[k,v.title]),'interval')+
       btn('ask','出题试听',true)+btn('repeat','再听一次')+btn('retry','重练错题'))}
       <p class="mw-caption"></p><div class="mw-stats"></div>
       <div class="mw-listen">${range(26).map(i=>`<i style="height:${12+Math.round(29*Math.abs(Math.sin(i*.82)*Math.sin(i*.123)))}px"></i>`).join('')}</div>
       <div class="mu-row mu-choices"></div><div class="mu-feedback" role="status"></div>${status}
       <small>每道题只统计首次选择。错题按调与题型保存，答对后移出待练队列。支持在全站设置中随学习记录一起备份。</small></section>`;
     const mode=get('[data-k=mode]'), reply=get('.mu-feedback'),repeat=get('[data-do=repeat]'),retry=get('[data-do=retry]');
     get('[data-do=ask]').setAttribute('data-ear','');
     repeat.setAttribute('data-repeat','');
     let q,graded;
     function summary(){
       const count=e.wrong.filter(x=>x.mode===mode.value).length;
       get('.mw-stats').textContent='累计答对 '+e.correct+' / '+e.total+'　·　累计答错 '+(e.total-e.correct)+'　·　待重练 '+e.wrong.length+' 题';
       retry.disabled=count===0;retry.textContent='重练本类错题（'+count+'）';
     }
     function reset(){
       A.stop();q=null;graded=false;repeat.disabled=true;reply.textContent='';
       get('.mw-status').textContent='';get('.mu-choices').innerHTML='';
       get('.mw-caption').textContent=({interval:'听两个上行音，判断音程距离。',color:'听一个根位和弦，辨认三音、七音与延伸音。',degree:'先听 I – IV – V – I 确认大调中心，短暂停顿后辨认第五个和弦的级数。'})[mode.value];
       summary();
     }
     function play(){
       if(!q)return;
       sound(api=>{
         q.groups.forEach((group,i)=>api.chord(group,api.now+i*.69+(i===4 ? .35 : 0),i===q.groups.length-1?1.4:.63,0));
       });
     }
     function ask(item){
       reset();
       const m=K.modes[mode.value];
       q=K.question(mode.value,item?.key??Math.floor(Math.random()*12),item?.index??Math.floor(Math.random()*m.options.length));
       repeat.disabled=false;
       get('.mu-choices').innerHTML=m.labels.map((label,i)=>`<button class="btn" data-choice="${i}" ${mode.value==='interval'?'data-distance="'+m.options[i]+'"':''}>${label}</button>`).join('');
       play();
     }
     change('mode',reset);action('ask',()=>ask());action('repeat',play);
     action('retry',()=>ask(e.wrong.find(x=>x.mode===mode.value)));
     get('.mu-choices').onclick=ev=>{
       if(!q||graded||ev.target.dataset.choice===undefined)return;
       graded=true;
       const right=K.record(e,q,+ev.target.dataset.choice);
       reply.textContent=(right?'答对了。':'答案是 ')+labelOf(q)+'　'+q.groups.slice(q.mode==='interval'?0:-1).flat().map(n=>M.name(n,s.prefs)).join(' · ');
       for(const b of box.querySelectorAll('[data-choice]')){
         b.setAttribute('aria-pressed',String(+b.dataset.choice===q.index));
         if(b===ev.target&&!right)b.classList.add('mw-incorrect');
       }
       summary();save();
     };
     reset();
   }
   function metro(){
     const m=p.metro;
     box.innerHTML=`<section class="mu-box">
      ${row(field('meter','拍号',Object.keys(K.meters).map(k=>[k,k]),m.meter)+num('bpm','起始 BPM',m.bpm,30,240)+field('pattern','扫弦节奏',[],0)+btn('play','启动节拍',true))}
      <div class="mw-tempo"><strong></strong><span></span></div>
      <div class="mw-strum"></div>
      <p><small>↓ 下扫　↑ 上扫　× 闷音　· 留空。每格一个八分音符，节拍声提示拍点，扫弦图随时间移动。</small></p>
      ${row(check('ramp','渐加速',m.ramp)+num('every','每几小节',m.every,1,16)+num('step','增加 BPM',m.step,1,20)+num('ceiling','上限 BPM',m.ceiling,30,240))}
      <small class="mw-hint"></small>${status}</section>`;
     const value=get('.mw-tempo strong'),info=get('.mw-tempo span');
     let slots=[];
     function show(){
       const compound=m.meter==='6/8';
       get('[data-k=pattern]').innerHTML=opts(K.meters[m.meter].map(([t],i)=>[i,t]),m.pattern);
       const steps=K.meters[m.meter][m.pattern][1];
       get('.mw-strum').innerHTML=[...steps].map((v,i)=>`<span><small>${compound?i+1:i%2?'&':1+i/2}</small>${v}</span>`).join('');
       slots=Array.from(box.querySelectorAll('.mw-strum span'));
       value.textContent=m.bpm;info.textContent=compound?'BPM · 附点四分音符为一拍':'BPM · 四分音符为一拍';
       for(const k of ['every','step','ceiling'])get('[data-k="'+k+'"]').disabled=!m.ramp;
       get('.mw-hint').textContent=m.ramp&&m.ceiling<=m.bpm?'上限未超过起始值，将保持起始速度。':'调整参数后从第一小节重新启动。';
     }
     bind(m,k=>{A.stop();if(k==='meter')m.pattern=0;show()});
     transport('启动节拍',api=>api.schedule((i,at)=>{
       const beat=K.pulse(m,i);
       if(beat.accent>=0)api.tick(at,beat.accent);
       api.ui(at,()=>{
         if(beat.slot===0){value.textContent=beat.bpm;info.textContent='BPM · 第 '+(beat.bar+1)+' 小节'}
         slots.forEach((s,n)=>s.classList.toggle('now',beat.slot===n));
       });
       return beat.seconds;
     }),show);
     show();
   }
   const tools={neck:()=>neck(box,lesson,s,preview),studio,chords,capo,ear,metro};
   tools[tool]();
 }
 return {mount,links,tabs,url};
})();
