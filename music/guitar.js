/* Sounding pitch classes. Grips are written from string six to one.
 * 0 in a movable shape becomes a first-finger stop when raised. */
const PracticeKit=(()=>{
 'use strict';
 const M=typeof MusicCore==='undefined'?require('./core'):MusicCore;
 const mod=n=>((n%12)+12)%12;
 const names='C Db D Eb E F F# G Ab A Bb B'.split(' ');
 const kinds={
   '':['大三',[0,4,7]], m:['小三',[0,3,7]], '7':['属七',[0,4,7,10]],
   maj7:['大七',[0,4,7,11]],m7:['小七',[0,3,7,10]],
   sus4:['挂四',[0,5,7]],add9:['加九',[0,4,7,14]],dim:['减三',[0,3,6]]
 };
 const qualities=['','m','7','maj7','m7','sus4','add9','dim'];
 const shapes={
   '':['022100:134211','x02220:x12341','xx0232:xx1243'],
   m:['022000:134111','x02210:x13421','xx0231:xx1342'],
   '7':['020100:131211','x02020:x13141','xx0212:xx1324'],
   maj7:['0x110x:1x231x','x02120:x13241','xx0222:xx1333'],
   m7:['020000:131111','x02010:x13121','xx0211:xx1322'],
   sus4:['022200:133311','x02230:x12341','xx0233:xx1234'],
   add9:['024100:134211','x02420:x12431','x5425x:x3214x'],
   dim:['0120xx:1231xx','x0121x:x1243x','xx0131:xx1243']
 };
 // Common open forms use the customary finger numbers rather than a virtual barre.
 const open={
  C:'x32010:x32010',G:'320003:320004',D:'xx0232:xx0132',E:'022100:023100',A:'x02220:x01230',
  Am:'x02210:x02310',Em:'022000:023000',Dm:'xx0231:xx0231',
  C7:'x32310:x32410',G7:'320001:320001',D7:'xx0212:xx0213',E7:'020100:020100',A7:'x02020:x02030',B7:'x21202:x21304',
  Fmaj7:'xx3210:xx3210',Bm7:'x20202:x10203',Cmaj7:'x32000:x32000',Gmaj7:'320002:320001',Dmaj7:'xx0222:xx0111',Amaj7:'x02120:x02130',
  Am7:'x02010:x02010',Em7:'020000:020000',Dm7:'xx0211:xx0211',
  Asus4:'x02230:x01230',Dsus4:'xx0233:xx0123',Esus4:'022200:012300',
  Cadd9:'x32030:x32040',Gadd9:'320203:320104',Dadd9:'xx0252:xx0142'
 };
 function grip(code,delta){
   const [a,b]=code.split(':'),frets=[...a].map(x=>x==='x'?-1:Number(x)+delta);
   const fingers=[...b].map((x,i)=>frets[i]>0?Number(x):0);
   const notes=frets.flatMap((f,i)=>f<0?[]:[M.strings[5-i]+f]);
   const pressed=frets.filter(f=>f>0), low=Math.min(...pressed),high=Math.max(...pressed);
   const bars=[];
   for(let j=1;j<=4;j++){
     const from=fingers.indexOf(j),to=fingers.lastIndexOf(j);
     if(from>=0&&to>from)bars.push({from,to,fret:frets[from],finger:j});
   }
   return {frets,fingers,notes,bars,low,high,base:high<=5?1:low};
 }
 function grips(root,type){
   const key=names[root]+type, result=new Map();
   function add(g){const id=g.frets.join();if(!result.has(id))result.set(id,g)}
   if(open[key])add(grip(open[key],0));
   shapes[type].forEach((code,i)=>{
     const shift=mod(root-[4,9,2][i]);
     add(grip(code,shift));
     if(shift===0&&grip(code,12).high<=16)add(grip(code,12));
   });
   return [...result.values()].sort((a,b)=>a.low-b.low);
 }
 function pitch(str){return mod(({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[str[0]]+(str[1]==='#'?1:str[1]==='b'?-1:0))}
 function parse(symbol){
   const m=/^([A-G][#b]?)(maj7|m7|m|7|sus4|add9|dim)?(?:\/([A-G][#b]?))?$/.exec(symbol.replaceAll('♯','#').replaceAll('♭','b'));
   if(!m)throw Error('无法识别和弦 '+symbol+'。可用 C、Dm、G7、Fmaj7、Am7、Gsus4、Cadd9、Bdim 或 G/B。');
   return {root:pitch(m[1]),type:m[2]||'',bass:m[3]?pitch(m[3]):null};
 }
 const move=(c,n)=>({...c,root:mod(c.root+n),bass:c.bass===null?null:mod(c.bass+n)});
 // Use scale degree letters for display. Keep storage enharmonic and transposable.
 function spelled(root,notes,steps=notes.map((_,i)=>i)){
   const letters='CDEFGAB';
   return notes.map((pc,i)=>{
     const letter=letters[(letters.indexOf(root[0])+steps[i])%7], delta=mod(pc-pitch(letter));
     return delta===0?letter:delta===1?letter+'#':delta===11?letter+'b':names[pc];
   });
 }
 function inKey(key){
   const label=names.slice(),pcs=M.patterns.major[1].map(n=>mod(key+n));
   spelled(names[key],pcs).forEach((str,i)=>label[pcs[i]]=str);
   return label;
 }
 function chordLabels(c,label=names){
   const steps=c.type==='sus4'?[0,3,4]:c.type==='add9'?[0,2,4,8]:[0,2,4,6];
   return spelled(label[c.root],tones(c),steps);
 }
 function format(c,label){
   const idx=tones(c).indexOf(c.bass);
   const low=idx<0?label[c.bass]:chordLabels(c,label)[idx];
   return label[c.root]+c.type+(c.bass===null?'':'/'+low);
 }
 const symbol=c=>names[c.root]+c.type+(c.bass===null?'':'/'+names[c.bass]);
 const tones=c=>kinds[c.type][1].map(n=>mod(c.root+n));
 // Custom lines have one chord per measure. Store in C so that changing key is reversible.
 function line(str){
   if(typeof str!=='string'||str.length>150)throw Error('输入过长');
   const tokens=str.trim().split(/[\s|,，]+/).filter(Boolean);
   if(tokens.length<4||tokens.length>8)throw Error('请写 4 至 8 小节，每小节一个和弦，以空格分隔。');
   return tokens.map(parse);
 }
 const templates=[
   ['王道进行 · IV V iii vi','F G Em Am'],
   ['丸之内型 · 简化练习','Fmaj7 E7 Am7 C7'],
   ['卡农 · 八小节','C G Am Em F C F G'],
   ['小室进行 · vi IV V I','Am F G C'],
   ['借用小调 · iv','C F Fm C'],
   ['低音下行 · Slash Bass','C G/B Am C/G F C/E Dm G'],
   ['顺阶四和弦','C G Am F'],
   ['大调终止 · ii V I','Dm7 G7 Cmaj7 Cmaj7'],
   ['六级起步','Am Dm G C'],
   ['换位回环','C Em/B Am G'],
   ['副属到二级','C A7 Dm7 G7'],
   ['蓝调属七练习','C7 F7 C7 G7'],
   ['三度连接','C Em F G'],
   ['挂留与解决','C F Gsus4 G'],
   ['开放九音','Cadd9 G Am7 Fmaj7'],
   ['小调终止','Am Dm E7 Am']
 ];
 function voicing(c){
   // Keep the written bass beneath the chord even on slash chords.
   const low=40+mod((c.bass??c.root)-4), base=low+1+mod(c.root-low-1);
   return [low,...kinds[c.type][1].map(x=>base+x)];
 }
 function scale(c,key){
   const matches=(root,shape)=>M.patterns[shape][1].map(n=>mod(root+n));
   let root=key,shape='major';
   if(!tones(c).every(n=>matches(root,shape).includes(n))){
     root=c.root;
     shape=({'7':'mix',m:'natural',m7:'dorian',dim:'locrian'})[c.type]||'major';
   }
   return shape==='locrian'?{title:names[root]+' 洛克里亚',notes:[0,1,3,5,6,8,10].map(n=>mod(root+n))}:
      {title:names[root]+' '+M.patterns[shape][0],notes:matches(root,shape)};
 }
 // Score common full accompaniment shapes, not shell voicings that omit the bass.
 function capoRows(sequence,key,high,limit){
   const delta=limit-high;
   const rows=Array.from({length:8},(_,capo)=>{
     const shift=key+delta-capo, chords=sequence.map(c=>move(c,shift));
     const bars=chords.filter(c=>!open[names[c.root]+c.type]).length;
     return {capo,key:names[mod(shift)],chords:chords.map(c=>format(c,inKey(mod(shift)))),bars};
   });
   const best=rows.reduce((a,b)=>a.bars<=b.bars?a:b);
   return {delta,target:names[mod(key+delta)],rows,best};
 }
 const modes={
  interval:{title:'音程',options:[3,4,5,7,12],labels:['小三度','大三度','纯四度','纯五度','八度']},
  color:{title:'和弦色彩',options:qualities.slice(0,7),labels:qualities.slice(0,7).map(k=>kinds[k][0])},
  degree:{title:'调内级数',options:[0,2,4,5,7,9,11],labels:['I','ii','iii','IV','V','vi','vii°']}
 };
 const idOf=q=>q.mode+'-'+q.key+'-'+q.index;
 function question(mode,key,index){
   const {options,labels}=modes[mode];
   const val=options[index],base=48+key;
   let groups;
   if(mode==='interval')groups=[[base],[base+val]];
   else if(mode==='color')groups=[kinds[val][1].map(n=>base+n)];
   else groups=[0,3,4,0,index].map(i=>kinds[['','m','m','','','m','dim'][i]][1].map(n=>base+options[i]+n));
   return {mode,key,index,groups,label:labels[index]};
 }
 function record(ear,q,choice){
   const right=q.index===choice;
   ear.total++;if(right)ear.correct++;
   ear.wrong=ear.wrong.filter(x=>idOf(x)!==idOf(q));
   if(!right)ear.wrong.push({mode:q.mode,key:q.key,index:q.index});
   return right;
 }
 const meters={
   '4/4':[['基础八分','↓↑↓↑↓↑↓↑'],['流行切分','↓·↓↑·↑↓↑'],['反拍闷音','↓↑×↑↓↑×↑']],
   '3/4':[['圆舞曲','↓·↓↑↓↑'],['轻重交替','↓↑×↑↓↑']],
   '6/8':[['复二拍','↓↑↓↓↑↓'],['留白','↓·↑↓·↑'],['闷音','↓×↑↓×↑']]
 };
 function pulse(m,i){
   const count=m.meter==='4/4'?8:6,slot=i%count,bar=Math.floor(i/count);
   const bpm=m.ramp?Math.min(Math.max(m.bpm,m.ceiling),m.bpm+Math.floor(bar/m.every)*m.step):m.bpm;
   const compound=m.meter==='6/8';
   return {slot,bar,bpm,seconds:60/bpm/(compound?3:2),accent:slot===0?2:compound?(slot===3?1:0):slot%2===0?1:-1};
 }
 function restore(raw){
   const v=raw||{},s=v.studio||{},t=v.metro||{},e=v.ear||{},r=v.range||{};
   const int=(a,min,max,f)=>Number.isInteger(a)&&a>=min&&a<=max?a:f;
   const meter=typeof t.meter==='string'&&Object.hasOwn(meters,t.meter)?t.meter:'4/4';
   let custom='C Am F G';
   try{custom=line(s.custom).map(symbol).join(' ')}catch{}
   const wrong=new Map();
   if(Array.isArray(e.wrong))for(const q of e.wrong.slice(-252)){
     if(q&&typeof q.mode==='string'&&Object.hasOwn(modes,q.mode)&&int(q.key,0,11,-1)>=0&&
        int(q.index,0,modes[q.mode].options.length-1,-1)>=0)wrong.set(idOf(q),{mode:q.mode,key:q.key,index:q.index});
   }
   const total=int(e.total,0,1e9,0);
   return {
     tone:v.tone==='piano'?'piano':'guitar',
     studio:{key:int(s.key,0,11,0),template:int(s.template,-1,templates.length-1,0),bpm:int(s.bpm,40,220,90),loop:s.loop!==false,custom},
     metro:{meter,pattern:int(t.pattern,0,meters[meter].length-1,0),bpm:int(t.bpm,30,240,80),ramp:t.ramp===true,
            every:int(t.every,1,16,4),step:int(t.step,1,20,4),ceiling:int(t.ceiling,30,240,120)},
     ear:{total,correct:int(e.correct,0,total,0),wrong:[...wrong.values()]},
     range:{key:int(r.key,0,11,0),high:int(r.high,36,96,76),limit:int(r.limit,36,96,72)}
   };
 }
 const sequence=s=>line(s.template===-1?s.custom:templates[s.template][1]);
 return {spelled,inKey,format,chordLabels,names,mod,kinds,qualities,grips,parse,move,symbol,tones,line,templates,voicing,scale,capoRows,
         modes,question,record,meters,pulse,restore,sequence};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=PracticeKit;
