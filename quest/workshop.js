/* Evidence-based repair practice. The old question bank keeps its original routes. */
const Workshop=(()=>{
 const {boards,parts,draw,sample}=WorkshopPlates;
 const choices=[
   ['保存故障灯与 BMC 事件记录','按机型、时间和槽号核对事件，确认告警先后。'],
   ['确认断电、放电与验电完成后比较对地阻值','同一仪表、极性、稳定时间和板卡状态下，与同型号良品对比。'],
   ['查图纸，比较分支边界两侧的隔离记录','磁珠或电感可作分支边界，先由授权人员确认网络及隔离条件。'],
   ['检查已有的受控热成像记录','将热点与已隔离的异常支路交叉验证，确认是否需要进一步复测。']
 ];
 const cases=[
   ['机头待机异常','待机指示灯异常，机器无响应。','事件日志有辅助电源欠压记录，管理控制器随后离线。','同型号良板与故障板的辅助支路读数差异明显，其他分支接近。','按图纸复核磁珠 FB07 的隔离记录，异常留在下游，输入侧恢复正常。','下游 MLCC 附近局部升温。标记该区域，经复测再判定器件。',1,4],
   ['八卡只见七卡','系统清单缺一张卡，换卡后缺失仍在同一位置。','日志将异常指向同一槽位的供电使能阶段，需先确认上游。','同工况下该位置的辅助输入与其余七路不同，核心轨低阻本身不能定性。','分段记录显示异常留在基板连接器一侧，换下的子卡读数正常。','对应电源入口出现局部热点。优先检查端子接触与支路损伤，保留复测记录。',2,2],
   ['整组盘掉线','多个相邻盘位一起离线。','背板供电告警先于盘位丢失，先核实共享路径。','故障组输入侧读数稳定后仍明显低于同型正常组。','分段记录显示上游正常，异常保留在背板输入滤波分支。','输入插座周边温升异常。核对插头及滤波元件，不能直接定为硬盘故障。',4,1]
 ];
 const btn=(op,label,n=0,on=false)=>`<button type="button" class="btn sm ${on?'pri':''}" data-bench="${op}" data-n="${n}">${label}</button>`;
 const wrap=()=>document.querySelector('#training');
 const idx=(v,n)=>Number.isInteger(v)&&v>=0&&v<n?v:0;
 const names=['分区认图','看图认件','外观判读','排障决策'];
 function state(){
   const d=S.astra??={};
   if(!d.bench||typeof d.bench!=='object'||Array.isArray(d.bench))d.bench={};
   const b=d.bench;
   b.tab=idx(b.tab,4);b.board=idx(b.board,boards.length);b.step=idx(b.step,5);b.scene=idx(b.scene,cases.length);
   b.part=idx(b.part,parts.length);b.focus=idx(b.focus,boards[b.board][2].length);
   if(!Array.isArray(b.passed))b.passed=[];
   b.passed=[...new Set(b.passed.filter(k=>typeof k==='string'&&/^(map[0-4]-[0-6]|part(1?\d|20)|scene[012])$/.test(k)))];
   b.task=idx(b.task,boards[b.board][2].length);b.zoom=!!b.zoom;
   return b;
 }
 const key=(b)=>b.tab===0?'map'+b.board+'-'+b.task:b.tab===3?'scene'+b.scene:'part'+b.part;
 let note='',status='',answer=-1,order=[],last='',mounted=null;
 function clear(){note=status=last='';order=[];answer=-1}
 function pass(b){
   const k=key(b);if(!b.passed.includes(k))b.passed.push(k);
   bumpActivity(1);status='right';
 }
 const tabs=(items,op,current)=>`<div class="bench-tabs">${items.map((name,i)=>btn(op,name,i,current===i)).join('')}</div>`;
 function map(b){
   const [name,,regions]=boards[b.board],q=b.testing;
   const [title,,,,,intro,fault]=regions[b.focus],show=!q||status==='right';
   return tabs(boards.map(x=>x[0]),'board',b.board)+`<div class="bench-layout"><div>
   <div class="drawing ${b.zoom?'enlarged':''}">${draw(b.board,q&&answer<0?-1:b.focus,q)}</div>
   <div class="bench-tabs">${btn('zoom',b.zoom?'还原':'放大看细节')}${btn('test',q?'返回导览':'开始指认',0,q)}<small>${name} · 教学示意，位置以实机手册为准</small></div></div>
   <div class="bench-caption"><small>${q?'指认挑战　'+(b.task+1)+' / '+regions.length:'点击上图编号查看特征'}</small>
    <h2>${q?'请找出'+regions[b.task][0]:title}</h2>
    <div class="bench-tabs">${regions.map((r,i)=>btn('area',q?i+1:r[0],i,show?b.focus===i:answer===i)).join('')}</div>
    ${show?`<p>${intro}</p><div class="bench-fault"><b>工位观察</b><br>${fault}</div>`:'<p>可直接点部件，或选对应编号。</p>'}
   </div></div>`;
 }
 function options(k,all,target){
   if(last!==k){
     last=k;
     const rest=AstraQuest.shuffle(all.filter(i=>i!==target));
     order=AstraQuest.shuffle([target,...rest.slice(0,3)]);
   }
   return order;
 }
 function cards(b){
   const fault=b.tab===2;
   if(fault&&b.part<15)b.part=15;
   if(!fault&&b.part>=15)b.part=0;
   const [title,id,what,check]=parts[b.part];
   const indices=parts.map((_,i)=>i).filter(i=>fault?i>=15:i<15);
   const answers=options(key(b),indices,b.part);
   const done=status==='right';
   return `<div class="bench-layout"><div>${sample(b.part)}<div class="bench-tabs">${btn('prev','‹ 上一张')}<small>${indices.indexOf(b.part)+1} / ${indices.length}　放大示意</small>${btn('skip','换一张 ›')}</div></div>
    <div class="bench-caption"><small>${fault?'外观初筛':'元件与封装'}</small><h2>${done?title:fault?'图中有哪些可疑迹象？':'这张图对应哪一项？'}</h2>
    ${done?`<p>${what}</p><div class="bench-fault">${check}</div>`:
      `<div class="bench-options">${answers.map(i=>btn('part',parts[i][0],i)).join('')}</div>${btn('clue','看一条线索')}`}</div></div>
    <details><summary>本组图卡索引</summary><div class="bench-tabs">${indices.map(i=>btn('pick',(b.passed.includes('part'+i)?'✓ ':'')+parts[i][0],i,b.part===i)).join('')}</div></details>`;
 }
 function decision(b){
   const c=cases[b.scene],i=b.step,done=i===4;
   const sequence=[2,0,3,1].filter(v=>v>=i);
   return tabs(cases.map(x=>x[0]),'scene',b.scene)+`<div class="bench-layout"><div><div class="drawing readonly">${draw(c[6],i>=3?c[7]:-1,false,done?c[7]+1:false)}</div>
    <p class="q-note">${done?'模拟热分布 · 亮区代表相对温升':'教学工单 · '+c[1]}</p>
    <small>仅分析给定记录。实机须由授权人员按机型规程操作。禁止带电测阻或对疑似短路的板卡直接上电。</small></div>
    <div class="bench-caption"><small>取证进度　${i} / 4</small><h2>${done?'证据链已齐':'下一步先核对什么？'}</h2>
    ${i?`<p class="bench-fault">${c[i+1]}</p>`:'<p>'+c[1]+'</p>'}
    ${done?btn('restart','再做一次')+btn('skip','下一工单 ›'):`<div class="bench-options">${sequence.map(j=>btn('decide',choices[j][0],j)).join('')}</div>`}
    </div></div><div class="bench-log">${choices.slice(0,i).map(([name,text],j)=>`<details><summary>✓　${name}</summary><p>${text}</p><p>${c[j+2]}</p></details>`).join('')}</div>`;
 }
 function paint(){
   const b=state(),root=wrap();
   if(!root)return;
   const count=boards.reduce((s,v)=>s+v[2].length,0)+parts.length+cases.length;
   const content=b.tab===0?map(b):b.tab===3?decision(b):cards(b);
   root.innerHTML=`<div class="q-top"><div><small>维修工位　 /　图像训练</small><h1>板级实战认图</h1></div><b>已过 ${b.passed.length} / ${count}</b></div>
    ${tabs(names,'tab',b.tab)}<article class="q-paper">${content}
    <div class="bench-response ${status}" role="status">${note}${status==='right'&&b.tab!==3?btn('skip','下一题　›',0,true):''}</div></article>
    <p class="q-note"><a href="#/repair">‹ 维修工位</a>　·　<a href="#/repair/system/safe">开盖前检查</a>　·　<a href="#/repair/quiz">旧版理论题归档</a></p>`;
   root.querySelectorAll('.readonly .region').forEach(g=>{g.removeAttribute('data-area');g.removeAttribute('tabindex');g.removeAttribute('role')});
   save();
 }
 function choose(op,value){
   const b=state(),previous=b.step;
   const reset=()=>{clear();b.focus=0;b.task=0};
   if(op==='tab'){reset();b.tab=value}
   if(op==='board'){reset();b.board=value}
   if(op==='scene'){clear();if(b.scene!==value)b.step=0;b.scene=value}
   if(op==='restart'){clear();b.step=0}
   if(op==='test'){clear();b.testing=!b.testing}
   if(op==='zoom')b.zoom=!b.zoom;
   if(op==='pick'){clear();b.part=value}
   if(op==='area'||op==='part'){
     if(status==='right')return;
     answer=value;
     if(!b.tab)b.focus=value;
     if(!b.tab&&!b.testing){clear()}
     else if(value===(b.tab?b.part:b.task)){
       pass(b);note='✓　认对了。';
     }else{
       status='wrong';note=b.tab?'再看封装、端头和表面特征。':'这里是'+boards[b.board][2][value][0]+'，再找找。';
     }
   }
   if(op==='clue'){status='';note=parts[b.part][2]}
   if(op==='decide'&&b.step<4){
     if(value===previous){
       b.step++;status='';note=choices[previous][1];
       if(b.step===4)pass(b);
     }else{status='wrong';note='这一步还缺少前面的证据。先确认'+['告警来源','断电后的对比记录','异常在哪个分支'][previous]+'。'}
   }
   if(op==='prev'||op==='skip'){
     clear();
     if(b.tab===0){
       b.task++;if(b.task>=boards[b.board][2].length){b.board=(b.board+1)%boards.length;b.task=0}
     }else if(b.tab===3){b.scene=(b.scene+1)%cases.length;b.step=0}
     else{
       const base=b.tab===2?15:0,size=b.tab===2?6:15;
       b.part=base+(b.part-base+(op==='prev'?-1:1)+size)%size;
     }
   }
   paint();
 }
 function start(main){
   clear();
   main.innerHTML=repairTabs('training')+'<section class="quest" id="training"></section>';
   mounted=wrap();
   mounted.onclick=ev=>{
     const b=ev.target.closest('[data-bench],[data-area]');if(!b)return;
     if(b.hasAttribute('data-area'))choose('area',+b.dataset.area);else choose(b.dataset.bench,+b.dataset.n);
   };
   mounted.onkeydown=ev=>{
     if((ev.key==='Enter'||ev.key===' ')&&ev.target.matches('[data-area]')){ev.preventDefault();choose('area',+ev.target.dataset.area)}
   };
   paint();
 }
 return {start};
})();
