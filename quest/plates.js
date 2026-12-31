/* Scaled training drawings. Coordinates belong to the drawing, never to live test points. */
const WorkshopPlates=(()=>{
 const n=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
 const R=(x,y,w,h,c,r=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
 const D=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 const P=(d,col,width=1)=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${width}" stroke-linecap="round"/>`;
 const G=(x,y,text)=>`<g transform="translate(${x} ${y})">${text}</g>`;
 const T=(x,y,str,size=10,color='#eee6ca')=>`<text x="${x}" y="${y}" font-family="monospace" fill="${color}" font-size="${size}" text-anchor="middle">${str}</text>`;
 const metal='url(#brushed)',dark='url(#package)',gold='#ebc16d';
 const defs=`<defs>
 <linearGradient id="brushed" x2=".92" y2=".25"><stop stop-color="#899a9e"/><stop offset=".2" stop-color="#e8e9de"/><stop offset=".4" stop-color="#b8c4bf"/><stop offset=".8" stop-color="#f5f2dc"/><stop offset="1" stop-color="#818e97"/></linearGradient>
 <linearGradient id="package" x2=".7" y2="1"><stop stop-color="#43505a"/><stop offset=".68" stop-color="#222931"/><stop offset="1" stop-color="#0b0e1b"/></linearGradient>
 <linearGradient id="pcb" x2=".35" y2=".9"><stop stop-color="#337366"/><stop offset=".6" stop-color="#20564e"/><stop offset="1" stop-color="#113936"/></linearGradient>
 <pattern id="fins" width="5" height="3" patternUnits="userSpaceOnUse">${R(0,0,5,3,'#859595',0)+R(0,0,2,3,'#ccd4cf',0)+R(3,0,2,3,'#465259',0)}</pattern>
 <radialGradient id="hotspot"><stop stop-color="#fffed2"/><stop offset=".17" stop-color="#feca44"/><stop offset=".45" stop-color="#fc7335"/><stop offset=".7" stop-color="#e13178" stop-opacity=".8"/><stop offset="1" stop-color="#7148da" stop-opacity="0"/></radialGradient>
 </defs>`;
 function pcb(w,h){
   return R(1,5,w-2,h-4,'#0b201e',9)+R(1,2,w-2,h-7,'#c3a56e',9)+R(0,0,w,h-7,'url(#pcb)',9)+
   n(32,i=>P(`M18 ${i*9+12}h${38+(i%6)*14}l38 34h${w*.45}l40 -40H${w-16}`,'#afdbc01e',1.4))+
   n(4,i=>G(i%2?w-12:12,i>=2?h-18:12,D(0,0,7,'#d3bf80')+D(0,0,4,'#112f31')))+
   n(27,i=>D(40+i*19,10,1.6,'#9dc0a5')+D(40+i*19,h-16,1.4,'#a8bca2'));
 }
 function cap(x,y,len=10,c='#c7a471'){
   return G(x,y,R(0,2,len,len*.54,'#112b29',.5)+R(0,0,len,len*.54,metal,.6)+R(len*.18,0,len*.64,len*.54,c,.4));
 }
 function ic(x,y,w,h,label=''){
   return G(x,y,R(0,4,w,h,'#071c20')+R(0,0,w,h,dark)+D(5,5,1.7,'#9cacb0')+T(w/2,h/2+3,label,Math.min(10,w/4.7),'#ced9c8'));
 }
 function pinbank(x,y,count,step=5){
   return G(x,y,n(count,i=>R(i*step,0,step*.59,9,gold,.6)));
 }
 function jack(x,y,w,h){
   return G(x,y,R(0,3,w,h,'#0b2426')+R(0,0,w,h,metal)+R(4,4,w-8,h-8,'#101d29')+pinbank(7,6,Math.floor((w-10)/4),4));
 }
 function fans(){
   return n(6,i=>G(63+94*i,172,R(-43,-43,86,86,dark,5)+D(0,0,39,'#0a131b')+n(8,k=>`<path transform="rotate(${45*k})" d="M0 0Q-20 -13 -16 -30Q-5 -38 8 -34Q-5 -23 8 0" fill="#495967"/>`)+D(0,0,14,'#162229')+D(0,0,10,'#939497')+D(0,0,6,'#525964')));
 }
 function slot(x,y,w,type){
   return G(x,y,R(0,0,w,12,'#101d25')+R(4,4,w-8,4,'#435964')+R(w*.26,2,4,8,type)+R(0,-1,6,14,type)+R(w-6,-1,6,14,type));
 }
 function vrm(x,y,count){
   return G(x,y,n(count,i=>ic(i*27,0,21,16)+R(i*27,22,22,24,'#101e28')+R(i*27,20,22,22,'#818989')+T(i*27+11,34,'R22',8)+cap(i*27,49,10)+cap(i*27+12,49,10)));
 }
 function gpu(x,y){
   return G(x,y,R(1,4,104,95,'#0e2c2c',5)+R(0,0,104,94,metal,5)+R(4,5,96,84,'#c0b98a')+R(10,9,84,76,'#184a40')+R(33,20,38,53,metal)+n(3,i=>ic(15,17+20*i,14,16)+ic(75,17+20*i,14,16))+n(4,i=>D(i%2?99:5,i<2?5:89,3,'#4c5554')));
 }
 function host(){
   return R(0,0,600,340,metal,8)+R(10,9,580,320,'#425362')+R(18,18,562,103,'url(#pcb)')+
     n(2,i=>G(45+i*183,26,R(0,3,149,85,'#202c31')+R(0,0,149,85,'url(#fins)')+R(59,0,23,84,metal)))+
     n(2,i=>G(417+80*i,22,R(0,0,76,92,metal)+R(4,9,68,71,'#353c45')+n(8,k=>R(8,14+8*k,58,3,'#101b26'))+D(63,86,3,'#a5e986')))+
     fans()+n(8,i=>G(23+64*i,230,R(0,3,60,87,'#182329')+R(4,3,52,76,'#6d7f86')+R(9,7,42,55,dark)+n(6,j=>R(15,12+8*j,30,3,'#75868d'))+R(8,67,35,7,'#9ea9a9')+D(49,70,3,'#6cdcbf')))+R(540,231,39,86,dark)+D(559,248,7,'#a8b7bd')+D(559,276,5,'#7eabff')+D(559,298,5,'#ffbf59');
 }
 function mainboard(){
   return pcb(600,340)+n(2,i=>G(20+i*290,23,n(5,j=>slot(0,j*17,154,j%2?'#8099c0':'#f3e6be'))+
     R(9,90,143,105,metal)+R(16,97,129,91,'#495258')+R(25,101,112,83,metal)+R(31,106,100,73,'#c5cecc')+
     n(3,j=>slot(0,206+j*17,154,'#dadac9'))+vrm(164,0,4)+n(6,j=>cap(169+j*16,66,13))))+
     ic(198,133,65,63,'BMC')+ic(193,238,31,25,'U5')+ic(239,238,31,25,'U6')+
     n(2,i=>pinbank(196+i*46,232,4,7)+pinbank(196+i*46,260,4,7))+
     jack(481,122,85,51)+slot(479,194,91,'#79b597')+
     jack(15,286,61,37)+jack(82,286,61,37)+jack(159,282,54,39)+jack(229,282,55,39)+slot(308,291,258,'#a4b7d1')+slot(308,310,258,'#a4b7d1');
 }
 function base(){
   return pcb(600,340)+n(4,i=>gpu(59+125*i,22)+gpu(59+125*i,213)+ic(79+125*i,139,62,54,'SW '+(i+1))+n(8,k=>cap(57+i*125+k*14,124)))+
     n(3,k=>jack(11,28+k*104,35,76)+jack(552,28+k*104,36,76))+
     n(4,i=>pinbank(65+i*125,315,17,5)+pinbank(65+i*125,200,17,5));
 }
 function riser(){
   return pcb(600,340)+slot(30,35,392,'#e3dbb0')+slot(30,78,392,'#e3dbb0')+
     G(12,102,n(11,i=>P('M'+(94+i*9)+' 0 v19 l66 45 v69','#76a18d',2)))+
     ic(211,126,117,105,'PCIe')+R(222,133,94,89,'url(#fins)')+vrm(367,140,5)+
     jack(477,26,96,56)+jack(516,135,59,102)+ic(53,149,65,69,'CLK')+
     n(20,i=>cap(29+i*26,249,14))+R(41,284,491,47,'#305242')+n(75,i=>i===14?'':R(48+i*6.3,284,4.8,44,gold,.4));
 }
 function backplane(){
   return pcb(600,340)+n(8,i=>G(22+i*70,30,R(0,0,63,138,dark,4)+R(7,7,48,118,'#0e101a')+n(20,k=>R(9,10+5.5*k,k===6?7:30,2,gold))+R(45,47,10,22,'#798791')+D(9,131,3,'#a2edc6')))+
     jack(24,216,112,86)+ic(167,211,82,77,'U12')+n(4,i=>jack(283+i*71,217,62,79))+n(18,i=>cap(18+i*32,186,17));
 }
 const boards=[
   ['整机机头',host,[
    ['风扇墙',14,124,572,96,'横跨机箱的同规格风扇，气流穿过散热器。','核对实装数、挡风件与 BMC 风扇编号。'],
    ['电源模块',410,15,172,103,'双模块并排，金属壳带散热开孔。','核对冗余状态、模块型号与输入告警。'],
    ['CPU 散热器',33,20,358,96,'银色平行鳍片与压条，位于风道上游或下游。','检查积尘、变形和风道阻塞。'],
    ['硬盘托架',16,225,517,98,'成排带锁扣和状态灯的盘位。','对照槽号、介质序列号与阵列状态。'],
    ['前面板',535,226,51,96,'开机、定位和故障指示灯集中在前缘。','先记录灯色和闪烁，参照具体机型手册判读。']]],
   ['双路主板',mainboard,[
    ['CPU 区',23,108,155,112,'带压框的矩形处理器区域，两侧排列内存槽。','对照两颗 CPU 对应的通道和插座区域。'],
    ['DIMM 槽',16,17,164,89,'长条插槽带防呆键和两端卡扣。','少内存时先核对插法、扣具和 BMC 清单。'],
    ['BMC',187,121,87,87,'这里是管理控制器，封装常靠近管理接口。','先确认待机供电与管理口连通性。'],
    ['BIOS 与 EEPROM',182,220,101,56,'示例为两颗小型存储芯片，先查位号。','仅凭八脚外形不能判断固件用途。'],
    ['VRM 与 DrMOS',466,15,119,86,'成排功率级、方形电感与滤波元件。','对比各相外观，留意局部碳化和缺件。'],
    ['管理接口',151,277,71,49,'本图左起第三个后窗接口用于带外管理。','实际设备要核对 MGMT 标识与链路灯。'],
    ['电源连接器',469,109,108,77,'带键位的多针供电插座。','观察端子是否后退、发黑或变形。']]],
   ['HGX 基板',base,[
    ['GPU 模组',52,17,116,104,'示意八张 SXM 模组分两排，中央大封装与显存相邻。','先对应物理槽号和系统设备清单。',[[177,17,116,104],[302,17,116,104],[427,17,116,104],...[52,177,302,427].map(x=>[x,210,116,101])]],
    ['NVSwitch',71,134,80,63,'示意四个 NVSwitch 连接八张 GPU 的高速互连。','单独核对交换芯片与链路状态，区分 PCIe 枚举和 NVLink。',[196,321,446].map(x=>[x,134,80,63])],
    ['基板供电区',545,18,51,307,'右侧是一组示意电源入口。','检查供电分区、连接器温变和同侧共性告警。'],
    ['外部互连',5,17,46,305,'左侧成组的高速线缆接口。','核对端口标签、卡扣以及线束去向。']]],
   ['子卡与转接卡',riser,[
    ['金手指',40,277,491,56,'边缘排列镀金触点，缺口用于方向定位。','留意磨损、氧化、缺口或插偏痕迹。'],
    ['PCIe Switch',202,116,135,126,'散热片下的交换芯片把上游连接分给多个端点。','多个端点同时消失可先查共享上行链路。'],
    ['扩展槽',22,24,406,75,'长槽有防呆缺口和两端定位结构。','检查槽内异物、接触和插接平整度。'],
    ['本地供电',357,129,148,80,'本卡供电转换区有一列电感及功率级。','结合位号核对输入与输出侧，不能只凭大小猜电压。'],
    ['辅助供电插座',467,16,116,79,'多针插座在右上角。','留意插头未到位及端子变色。']]],
   ['硬盘背板',backplane,[
    ['盘位连接器',18,19,563,157,'与托架一一对应的长排接口。','单盘掉线先比对盘、槽与触点状态。'],
    ['背板供电',14,203,130,111,'宽大的多针电源座给多个盘位分配电源。','整排异常时核对共同供电路径。'],
    ['背板管理区',156,200,104,100,'局部控制器负责状态监控等板级功能。','确认机型与芯片标识后再判断功能。'],
    ['上行数据口',271,205,298,105,'成组高速线缆座，连到主板或控制卡。','对照线序、端口号和故障分组。']]]
 ];
 function draw(index,selected,quiz,thermal=false){
   const [,body,parts]=boards[index];
   return `<svg class="bench-map" viewBox="-6 -6 612 353" role="group" aria-label="${boards[index][0]}分区图">${defs}${body()}${thermal?R(0,0,600,340,'#26146ca8')+D(parts[thermal-1][1]+parts[thermal-1][3]/2,parts[thermal-1][2]+parts[thermal-1][4]/2,86,'url(#hotspot)'):''}${parts.map(([name,x,y,w,h,what,check,also=[]],i)=>`<g class="region ${selected===i?'picked':''}" tabindex="0" role="button" aria-label="${quiz?'区域 '+(i+1):name}" data-area="${i}">${[[x,y,w,h],...also].map(([a,b,c,d])=>`<rect class="hit" x="${a}" y="${b}" width="${c}" height="${d}" rx="6"/>`).join('')}${D(x+12,y+12,11,selected===i?'#ffe0a2':'#f3f0ff')}${T(x+12,y+16,i+1,12,'#312862')}</g>`).join('')}</svg>`;
 }

 // Magnified component cards. All proportions except the size comparison are illustrative.
 const parts=[
 ['MLCC','mlcc','两端金属端帽，中间为浅褐色陶瓷体。','靠近板边与螺丝孔时留意斜向裂纹。'],
 ['钽电容','tan','模压外壳和极性条。','常见模压钽件条纹指示正极，必须核料号。'],
 ['固态电容','poly','矮罐与印色顶盖是本例的外观线索。','外壳相似并不能证明电解质类别，核对系列号。'],
 ['铝电解电容','alu','套管、极性带和带防爆槽的铝壳顶。','检查顶部变形、底封渗液与套管热缩。'],
 ['功率电感','coil','方形磁芯，顶面常能看到 R22 一类标记。','同相排列有助于识别多相供电区域。'],
 ['磁珠','bead','深灰色片体和金属端帽，示例位号 FB。','常见于分支滤波，不能凭颜色代替位号。'],
 ['排阻','array','同一封装两侧各有多个端电极。','先查电阻网络拓扑和公共端定义。'],
 ['保险丝','fuse','本例为白色贴片封装，位号 F。','核对额定值与断开原因，禁止短接代用。'],
 ['TVS','tvs','常在接口旁并接到保护网络，本例是双端器件。','外形与普通二极管接近，查丝印及网络确认。'],
 ['MOSFET','mos','本例为有引脚的功率封装，位号 Q。','栅极、漏极和源极位置以规格书为准。'],
 ['DrMOS','drmos','本例为贴近功率电感的扁平方形集成功率级。','与普通 QFN 外形可相同，结合走线和型号识别。'],
 ['QFN','qfn','底面四周是短焊盘，本例中央有裸露散热焊盘。','从顶面看不到全部焊点，需配合合适检测。'],
 ['BGA','bga','翻面可见二维阵列焊球。','装板后焊球不可见，外观无法排除内部开路。'],
 ['晶振','xtal','本例是四焊盘金属盖时钟器件，位号 Y。','有源与无源器件外形相似，核对料号。'],
 ['0402 与 0603','sizes','英制 0402 约 1.0 × 0.5 mm，0603 约 1.6 × 0.8 mm。','图中按相对尺寸并排。先确认使用英制还是公制代码。'],
 ['MLCC 机械裂纹','crack','从端帽附近向陶瓷体斜向延伸的细线。','关注板弯和装配应力，外观未见裂纹也不能排除内部损伤。'],
 ['电解电容鼓包','bulge','顶盖向外隆起，防爆槽附近有异常起伏。','对比同系列平整顶盖，记录外观并停止使用异常件。'],
 ['烧蚀碳化','burn','器件附近阻焊层局部焦黑，边缘有褐色热痕。','停止上电，记录碳化范围，交由维修人员判定。'],
 ['QFN 连锡','bridge','相邻两枚独立焊盘之间出现连续锡桥。','排除原设计同网络，再结合显微与电气证据。'],
 ['疑似虚焊','cold','端头与焊料交界处有明显缝隙。','仅凭焊面哑光不能确诊虚焊，需复核连接可靠性。'],
 ['端子氧化发黑','oxide','同排触点中有局部暗斑、变色。','区分氧化、磨损与过热，同时查看插座对侧。']
 ];
 function sample(index){
   const k=parts[index][1];
   const block=(color=dark)=>R(84,58,194,103,'#101421',9)+R(80,51,194,103,color,9);
   const pair=(color,tag)=>cap(100,59,160,color)+T(180,175,tag,16);
   const pads=(count=8)=>n(4,i=>`<g transform="rotate(${90*i} 180 104)">${n(count,j=>R(131+j*13,36,8,19,metal))}</g>`);
   const can=(color,top)=>R(122,63,116,66,'#091f22',6)+R(123,65,114,74,color)+
     `<ellipse cx="180" cy="138" rx="57" ry="18" fill="${color}"/><ellipse cx="180" cy="65" rx="57" ry="24" fill="url(#brushed)"/>`+
     (top?P('M151 48l58 34M209 48l-58 34','#626969',3):P('M132 63Q170 34 221 54','#803556',10));
   const chip=ic(122,46,116,116)+pads();
   let t='';
   switch(k){
     case 'mlcc':case 'crack':case 'cold':
       t=pair('#c69c6c','C 104');
       if(k==='crack')t+=P('M129 144l13-19 -3-8 23-21 4-11 13-5','#392833',3);
       if(k==='cold')t+=P('M105 61q16 17 1 37t5 45','#31221a',6)+P('M110 62q15 17 1 36t5 44','#e4d7b6',2);
       break;
     case 'tan':t=block('#cf974b')+R(98,51,18,103,'#593634')+T(181,111,'+ 107',20);break;
     case 'poly':t=can(metal,false)+T(180,70,'330',16,'#523041');break;
     case 'alu':case 'bulge':
       t=can('#213146',true)+R(135,83,17,63,'#b2c1be')+T(143,118,'−',15,'#233645')+T(190,116,'470µ',16);
       if(k==='bulge')t+=`<path d="M123 65Q181 -25 237 65Q184 100 123 65" fill="url(#brushed)"/>`+P('M150 59Q180 10 211 62M179 27v48','#737279',3);
       break;
     case 'coil':t=block('#4d5259')+R(86,48,180,95,'#888e90',10)+T(180,106,'R22',29,'#303940');break;
     case 'bead':t=pair('#3e4448','FB 07');break;
     case 'array':t=block()+n(4,i=>R(91+i*48,42,20,29,metal)+R(91+i*48,137,20,29,metal))+T(177,110,'103',21);break;
     case 'fuse':t=pair('#e9e6d9','F 02')+T(180,114,'P',31,'#33524f');break;
     case 'tvs':t=pair(dark,'D 16')+R(142,60,10,85,'#b1bcbf')+T(187,111,'TVS',17);break;
     case 'mos':case 'burn':
       t=block()+n(4,i=>R(101+i*45,30,17,31,metal)+R(101+i*45,145,17,31,metal))+T(178,106,'Q 35',19);
       if(k==='burn')t+=D(223,133,52,'#7d40198a')+D(217,139,42,'#2b211cea')+n(20,i=>D(213+Math.sin(i)*34,137+Math.cos(3*i)*24,8,'#121516e6'));
       break;
     case 'drmos':t=ic(81,56,99,97,'U 28')+R(206,61,87,87,'#878f94')+T(249,111,'R22',20,'#353937')+n(5,i=>cap(51,57+i*20,17));break;
     case 'qfn':case 'bridge':t=chip+R(143,68,72,72,metal);if(k==='bridge')t+=R(182,38,20,14,'#e7e6de',6)+D(192,41,4,'white');break;
     case 'bga':t=ic(97,22,165,164)+n(11,i=>n(11,j=>D(110+i*14,34+j*14,5,metal)));break;
     case 'xtal':t=block(metal)+R(88,58,177,87,'#bcc9cc',12)+D(102,72,5,'#565f64')+T(177,108,'25.000',19,'#34434e')+T(180,181,'Y 03',15);break;
     case 'sizes':t=cap(34,80,100)+cap(171,62,160)+T(83,168,'1.0 mm',16)+T(251,168,'1.6 mm',16);break;
     case 'oxide':t=R(36,42,288,122,dark,6)+n(8,i=>R(49+i*35,57,18,90,metal))+n(12,i=>D(196+8*Math.sin(i),88+i*3,6,'#392918a6'));break;
   }
   return `<svg class="part-art" role="img" aria-label="器件放大示意" viewBox="0 0 360 210">${defs}${R(0,0,360,210,'url(#pcb)',8)}${n(12,i=>P('M0 '+(18+i*15)+'H60l36 30H360','#acd8ba28',1.6))}${t}</svg>`;
 }
 return {boards,parts,draw,sample};
})();
