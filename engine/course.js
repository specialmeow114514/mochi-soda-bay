'use strict';
const {fixed}=require('./precise');
// Metres. +x is forward and +z is the runner's right. Five 216 m districts.
const HZ=20, SUB=5, LIMIT=270, GOAL=1080, G=20, JUMP=7.85, SPEED=6.9, SIDE=5.55;
const VERSION='soda-ny27-2.1';
const districts=['启航夜城','拳套工厂','泡面船坞','雪夜藏猫街','零点天桥'];
const stages=[
  [0,'跳跳汽水鼓','在虚线附近蹬地，空中对准下一块鼓。',0],
  [24.6,'螃蟹横着走','筏子会把落脚的猫一起带走。瞄准它将要到的位置。',27.45],
  [40.5,'双旋风车','低杆可以跳，留意扫回来的另一根。'],
  [64,'弹力果冻拳','拳套有收放节奏。跳过或贴远侧绕行。',64.3],
  [81.5,'左右为难桥','三段传送带交替横移，注意脚下箭头。',84.6],
  [103,'柠檬流星锤','先等大锤摆远，冲过两座吊桥再上阶梯。',106.15],
  [144,'加糖弹射台','螺旋糖垫能增强起跳。跑到虚线再跳，飞越大缺口。',144],
  [168,'猫爪压模机','等印章抬起，贴地穿过。跳起来会撞到头。'],
  [192,'搅糖转盘','转盘把猫甩向侧边。到圆盘远端之前就要起跳。'],
  [216,'夹心饼干门','跟着门缝横移，给尾巴多留半秒。'],
  [240,'冒泡糖浆锅','地面亮圈里会冒出糖球。预判下一颗，走另一侧。'],
  [264,'双轴跳绳','看清糖绳上下翻转。可以从高绳下钻过，也能跨过低绳。'],
  [288,'迎风晾猫架','留意风扇朝向。压低身子能减轻侧风，腾空最容易飘。'],
  [312,'海豚双航道','蓝线顺流快但有拳套，绿线较慢。提前选好一侧。'],
  [336,'涨潮升降台','浮标上下起伏。高处落地更早，低处落地更远。'],
  [360,'西瓜保龄球','看西瓜滚向哪条线，横移到另一侧，别贴着它跑。'],
  [384,'侧风跳船','交错的船和阵风一起推你。先看旗子再起跳。'],
  [408,'逆流吊锤港','逆流会拖慢脚步。看准钟摆走到对岸再加速。'],
  [432,'冰面穿针','冰上转向慢。沿虚线提早斜切，记得冰柱也会晃。'],
  [456,'薄冰保质期','踩过的冰会裂开下沉，别停！趁它还亮着起跳。'],
  [480,'珍珠弹珠台','弯着绕开跳动的珍珠，最后从弹射垫跳过水面。'],
  [504,'长猫切片机','一扇门横移，另一扇上下压。进门前先看尾巴。'],
  [528,'云端刨冰机','横移弹跳垫会把猫抛到高处，空中瞄准下一块。'],
  [552,'双打刨冰棒','正反两根旋杆几乎交接。前半截过了别急着转向。'],
  [576,'极光分岔口','选一侧跳上冰筏，再跳回中间。窄路有捷径，宽路有风。'],
  [600,'倒带洗衣房','逆行带上跨滚筒，变速带上钻压模，别踩错节拍。'],
  [624,'台风水果摊','阵风会把你推向迎面滚来的水果。提前换边。'],
  [648,'碎冰华尔兹','转盘、会裂的冰和横移台连跳，中途没有安全岛。'],
  [672,'尾巴质检站','两道移动门夹着一只拳套。后脚通过再换线。'],
  [696,'闪电分流站','左侧窄带顺流，拳套会扫边。右侧宽路慢，汇合后赶紧回中。'],
  [720,'钟楼交班','两只钟摆错峰扫过。第一只刚走，先看第二只再冲。'],
  [744,'海风摆渡','横移筏上有伸到水面的扫杆。看清杆尖和侧风，再起跳。'],
  [768,'拉链巷','两条传送带把猫往反方向送，门缝还在移动。给尾巴留余地。'],
  [792,'三色胶片','反转的唱片、脆冰和转盘连跳。注意外圈的切向带速。'],
  [816,'糖霜弯道','窄道有顺流，宽道有逆风。两边都要争同一块落脚台。'],
  [840,'连环礼炮','前后相向的拳套轮流出击，出口还有迎面滚来的西瓜。'],
  [864,'半空换乘','转盘离心线会推走猫，空中还要对准上下起伏的中继台。'],
  [888,'零点双拍','先看跳绳的高度，再看落下的压模。逆行带上很难刹住。'],
  [912,'侧风漂冰','风把船头吹偏，第二块薄冰有人踩过就要看剩余时间。'],
  [936,'抢五岔路口','左路短促加速，右路宽且慢。并道时别让旁边的尾巴扫下水。'],
  [960,'风眼接力','侧风和扫杆同时经过中间筏子，抢跳前先预判着陆时刻。'],
  [984,'双锤倒计时','一快一慢的两只摆锤，中间只够缓一步。看后半身是否出圈。'],
  [1008,'礼花跳台','用弹射垫追横移落点。第二跳压住横速再上窄台。'],
  [1032,'末班检票口','移动门、反向拳套和压模都盯着尾巴。躲过拳套再压低身体。'],
  [1056,'跨年最后一跳','先上 2026 升降台，再从台上起跳，顶住侧风，跨过七米缺口落在 2027。']
].map(([at,name,hint,spawn],i)=>({at,name,short:name,hint,spawn:spawn??at+1.06,zone:Math.floor(i/9)}));
const stageAt=x=>{let i=Math.max(0,Math.min(stages.length-1,Math.floor(x/24)));while(i>0&&x<stages[i].at)i--;while(i+1<stages.length&&x>=stages[i+1].at)i++;return i;};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const rnd=(v,n=10000)=>Math.round(v*n)/n+0;
const pads=[];
function pad(a,b,z,width,y,kind,props={}){
  pads.push({id:pads.length,a,b,z,width,y,kind,...props});
}
pad(-5,6,0,6.4,1.6,'start');
pad(8,12.2,-1.25,4.2,1.73,'drum',{round:true});
pad(14.2,18.4,1.25,4.2,1.78,'drum',{round:true});
pad(20.4,24.6,-.92,4.2,1.65,'drum',{round:true});
pad(26.5,31.4,0,3.9,1.6,'raft',{amp:1.93,omega:1.42,phase:.22});
pad(33.5,38.4,0,3.9,1.6,'raft',{amp:1.93,omega:1.42,phase:2.8});
pad(40.5,64,0,5,1.6,'rotor');
pad(64,81.5,0,6.05,1.6,'boxing');
pad(83.6,88.9,0,4.7,1.7,'raft',{amp:1.7,omega:1.8,phase:.8});
pad(91,95,0,2.82,1.85,'belt',{flow:2.25});
pad(95,99,0,2.82,1.85,'belt',{flow:-2.55});
pad(99,103,0,2.82,1.85,'belt',{flow:2.4});
pad(104.9,125.9,0,5.2,1.65,'swing');
pad(128,132,-.95,3.85,2.03,'step');
pad(134,138,.95,3.85,2.41,'step');

const hazards=[
  {id:0,kind:'bar',x:48.7,z:-2.68,base:1.6,h:.52,r:.31,length:5.52,omega:2.46,phase:1.27},
  {id:1,kind:'bar',x:58.3,z: 2.68,base:1.6,h:.54,r:.32,length:5.52,omega:-2.71,phase:.69},
  {id:2,kind:'punch',x:67.6,side:-1,base:1.6,h:.65,r:.54,stroke:3.58,omega:2.94,phase:1.32},
  {id:3,kind:'punch',x:73,  side: 1,base:1.6,h:.65,r:.54,stroke:3.51,omega:3.33,phase:2.93},
  {id:4,kind:'punch',x:77.94,side:-1,base:1.6,h:.65,r:.54,stroke:3.21,omega:3.52,phase:5.76},
  {id:5,kind:'ball',x:111.2,base:1.65,r:1.11,omega:2.07,phase:.37,arm:5.35,angle:1.05},
  {id:6,kind:'ball',x:120.2,base:1.65,r:1.13,omega:2.31,phase:3.28,arm:5.35,angle:1.05}
];
const fans=[];
const platform=(a,b,kind='pier',width=6.5,props={},z=0,y=1.8)=>pad(a,b,z,width,y,kind,props);
function hazard(kind,x,values){hazards.push({id:hazards.length,kind,x,base:1.8,phase:0,omega:0,...values});}
function press(x,omega,phase,opts={}){hazard('press',x,{r:.67,span:3.6,h:.8,lift:3.15,omega,phase,...opts});}
function slit(x,amp,omega,phase,gap,style='gate'){
  for(const side of [-1,1])hazard(style,x,{r:.79,span:5.05,h:.9,side,gap,amp,omega,phase});
}
function pop(x,z,omega,phase,r=.87){hazard('pop',x,{z,h:.78,r,lift:2,omega,phase});}
function rope(x,omega,phase,base=1.8){hazard('rope',x,{base,h:2.08,r:.32,span:3.65,arm:1.65,omega,phase});}
function roll(x,z,amp,omega,phase,r=1.21){hazard('melon',x,{z,travel:1.86,amp,omega,phase,r});}
function wind(a,b,side,power,omega,phase,z=0,width=12){
  fans.push({id:fans.length,a,b,z,width,side,power,omega,phase});
}
// 07–12 • An elastic launch changes vertical velocity only. The two gates
// consist of separate solid padded rails, each ending at the same opening.
platform(140,151.7,'spring',6.4,{launch:11.94},0,2.79);
platform(157.35,162.5,'spring',4.92,{launch:11.8},-1.26,2.26);
platform(168,192,'press');
press(175.75,1.82,1.71);press(185.6,2.1,4.59);
platform(192,198.2,'disc',6.2,{spin:1.24,round:true},.12);
platform(200,206.2,'disc',6.2,{spin:-1.63,round:true},1.59);
platform(208,214.25,'disc',6.25,{spin:1.83,round:true},-1.41);
platform(216,240,'gate',5.64);
slit(224.1,1.96,1.17,.28,3.46);slit(234.3,2.04,1.68,2.36,2.81);
platform(240,264,'foam',4.62);
pop(246,-.95,2.55,2.16);pop(251,1.02,2.3,.4,.97);pop(256,-1.22,2.32,4.08);pop(260.7,1.19,2.63,5.56);
platform(264,288,'rope',6.12);
rope(271.4,2.42,.3);rope(282,-2.14,5.1);
// 13–18 • Wind is a volume in world space, including the air above water.
// Forks share identical x intervals. The pilot can take either line.
platform(288,296,'fan',5.65);
platform(296,304,'belt',2.96,{flow:-1.94},-.56);
platform(304,312,'belt',2.84,{flow:1.99},.62);
wind(291.25,298.8,-1,13.5,2.38,0);
wind(299.35,306.6,1,20.95,1.71,.94);
wind(306.94,311.48,-1,18.1,2.42,3);
platform(312,317,'fork',7.9);
platform(319.05,329.48,'current',3.1,{route:1,surge:2.65},-2.37);
platform(319.05,329.48,'current',3.86,{route:2,surge:-1.18},2.17);
hazard('punch',324.1,{side:-1,r:.53,h:.64,origin:5.15,stroke:3.64,omega:3.13,phase:1.83});
platform(331.25,334.35,'merge',7.9);
platform(336,341.4,'lift',4.29,{lift:.41,omega:1.94,phase:1.2},-.6,2.18);
platform(343.4,349.07,'lift',3.22,{lift:.65,omega:2.35,phase:3.46},1.34,2.58);
platform(351,357.98,'lift',3.08,{lift:.59,omega:2.25,phase:2.04},-1.54,2.49);
platform(360,384,'fruit',7.5);
roll(368.3,0,3.48,-1.43,1.08);roll(378.25,0,3.61,1.69,1.85);
platform(384,390,'raft',4.15,{amp:.88,omega:1.73,phase:4},.48);
platform(392.21,397.95,'raft',3.34,{amp:1.68,omega:1.55,phase:2.21},-1);
platform(400.21,406,'raft',3.22,{amp:1.05,omega:1.79,phase:.09},1.11);
wind(386,394.9,1,9.1,1.84,0);
wind(396,404,-1,10.9,2.13,2.11);
platform(408,420,'current',5.88,{surge:-1.23});
platform(420,432,'current',5.18,{surge:.97});
for(const [x,omega,phase] of [[416.5,1.74,1.1],[426.71,2.22,3.03]])
  hazard('ball',x,{r:1.16,omega,phase,arm:5.35,angle:1.08});
// 19–24 • Soft ice and fragile tiles have deliberately different affordances.
platform(432,456,'ice',7.24,{grip:.34});
slit(439.2,1.58,0,Math.PI*.5,3.46,'pillar');
slit(450.58,1.75,0,-Math.PI*.5,3.31,'pillar');
for(const h of hazards.slice(-4)){
  h.sway=.82;h.omega=1.36;h.offset=h.amp*fixed.sin(h.phase);h.amp=h.sway;
}
platform(456,461.86,'ice',4.65,{grip:.58},-.65);
platform(464,468.65,'crack',3.51,{life:.41},1.31);
platform(470.78,475.43,'crack',3.04,{life:.395},-1.38);
platform(477.48,486.52,'pearl',5.36);
pop(483.59,1.06,3.47,2.3,.91);
platform(486.52,498.13,'spring',5.29,{launch:12.48});
pop(488.8,-1.16,2.99,4,.96);pop(493.17,1.15,2.85,.57,.91);
platform(504,528,'gate',5.66);
slit(511.48,2.12,1.65,.05,2.86);press(522.29,2.26,2.08,{lift:3.41});
platform(528,534.35,'spring',4.55,{launch:11.58,amp:1.16,omega:1.91,phase:.4});
platform(539.42,545.82,'spring',3.8,{launch:12.37,amp:1.41,omega:1.63,phase:2.61},.12,2.88);
platform(552,576,'rotor',4.82);
hazard('bar',562.59,{z:2.89,h:.56,r:.32,length:5.46,omega:-2.86,phase:.08});
hazard('bar',571.43,{z:-2.81,h:.56,r:.319,length:5.79,omega:2.76,phase:4.17});
// 25–29 • The first rapid succession of mixed hazards.
platform(576,581.91,'fork',7.46);
platform(584.22,593.82,'current',2.18,{route:1,surge:1.82},-2.11);
platform(584.22,593.82,'ice',3.84,{route:2,grip:.54},2.18);
wind(583.62,594.25,1,16.72,2.76,.66,2.22,4.28);
platform(596.09,600,'merge',7.46);
platform(600,613,'current',5.3,{surge:-1.24});
rope(607.56,-2.03,.81);
platform(613,624,'current',5.17,{surge:1.3});
press(618.73,2.35,3.7);
platform(624,648,'fruit',6.52);
roll(632.28,0,3.29,1.78,1.63,1.26);roll(642.24,0,3.18,-1.74,.09,1.28);
wind(628,637.24,-1,12.66,2.08,2);
wind(637.41,645.63,1,12.61,1.72,.3);
platform(648,654.03,'disc',6.03,{spin:-1.32,round:true},-.61);
platform(656.04,660.8,'crack',3.31,{life:.44},1.11);
platform(663,669.71,'raft',2.82,{amp:1.66,omega:2.02,phase:1.57},-.55);
platform(672,696,'gate',5.93);
slit(679.35,1.98,1.47,2.8,2.64);
hazard('punch',685.44,{side:1,h:.64,r:.54,omega:3.47,phase:1.98});
slit(691.43,1.89,1.45,4,2.57);
// 30–35. The first new fork ends in a bottleneck. Route hints are public
// properties of the conveyor and have no per-player coefficients.
platform(696,701.86,'fork',8.14);
platform(704.12,713.04,'current',2.51,{route:1,surge:3.16},-2.22);
platform(704.12,713.04,'current',4.15,{route:2,surge:-1.46},1.97);
hazard('punch',708.16,{side:-1,h:.71,r:.58,origin:4.72,stroke:3.51,omega:3.46,phase:.16});
platform(715.25,720,'merge',5.23);
platform(720,744,'swing',5.52);
hazard('ball',726.44,{r:1.19,omega:2.11,phase:2.82,arm:5.21,angle:1.03});
hazard('ball',736.22,{r:1.17,omega:2.23,phase:.22,arm:5.42,angle:1.07});
platform(744,750.32,'raft',4.76,{amp:1.12,omega:1.78,phase:1.39},.34);
platform(752.62,758.28,'raft',3.97,{amp:1.72,omega:1.68,phase:4.1},-.35);
platform(760.64,765.96,'lift',3.93,{lift:.49,omega:2.13,phase:.28},.94,2.05);
wind(746.17,755.53,1,13.1,2.46,1.48);
hazard('bar',755.84,{z:-3.54,h:.51,r:.32,length:5.55,omega:2.15,phase:3.31});
platform(768,780,'belt',5.63,{flow:1.93});
platform(780,792,'belt',5.42,{flow:-1.79});
slit(775.46,1.58,1.76,4.2,2.71);
slit(785.8,1.74,1.48,.69,2.49);
platform(792,798.24,'disc',6.24,{spin:1.81,round:true},-.73);
platform(800.43,805.69,'crack',3.61,{life:.434},1.31);
platform(807.77,813.94,'disc',6.17,{spin:-1.62,round:true},-.74);
platform(816,821.78,'fork',7.65);
platform(823.94,832.89,'current',2.4,{route:1,surge:2.81},-2.2);
platform(823.94,832.89,'ice',4.03,{route:2,surge:-1.54,grip:.59},1.96);
wind(824,833,-1,14.4,2.11,.33,1.97,4.03);
platform(835.12,840,'merge',5.11);
// 36–41. A long body has to stay clear of both beats. All sweepers have
// a real pivot and the same public forecast as their collision geometry.
platform(840,854,'boxing',6.14);
hazard('punch',844.72,{side:1,r:.59,h:.65,origin:3.46,stroke:4.71,omega:3.42,phase:.4});
hazard('punch',850.86,{side:-1,r:.54,h:.69,origin:3.46,stroke:4.7,omega:3.76,phase:4.12});
platform(854,864,'fruit',6.71);
roll(858.8,.29,3.48,-1.86,2.27,1.23);
platform(864,870.45,'disc',6.45,{spin:-1.71,round:true},.38);
platform(872.6,878.04,'lift',3.53,{lift:.55,omega:2.51,amp:1.27,phase:3.64},-.82,2.28);
platform(880.2,885.87,'disc',5.67,{spin:1.48,round:true},1.23,2.17);
platform(888,899.74,'current',5.41,{surge:-1.16});
rope(894.62,-1.91,4.13);
platform(899.74,912,'current',5.14,{surge:1.76});
press(905.38,2.29,1.87,{lift:3.47});
platform(912,917.91,'raft',4.14,{amp:1.55,omega:1.74,phase:.41},-.54);
platform(920.14,925.5,'crack',3.34,{life:.433},1.39);
platform(927.64,933.76,'raft',3.73,{amp:1.69,omega:1.92,phase:3.18},-.69);
wind(914.54,922.87,1,14.66,1.86,1.3);
wind(925.08,932.36,-1,16,2.27,.33);
platform(936,941.82,'fork',7.69);
platform(944.06,953.06,'current',2.17,{route:1,surge:3.31},-2.28);
platform(944.06,953.06,'current',4.28,{route:2,surge:-1.72},2.02);
hazard('punch',947.9,{side:-1,r:.54,h:.7,origin:4.4,stroke:3.53,omega:3.23,phase:2.36});
platform(955.21,960,'merge',4.54);
platform(960,966.18,'raft',4.19,{amp:.88,omega:1.91,phase:.93},.53);
platform(968.39,973.82,'raft',3.84,{amp:1.73,omega:1.81,phase:2.82},-.48);
platform(976,981.95,'raft',3.64,{amp:1.52,omega:1.98,phase:1.27},.7);
hazard('bar',971.77,{z:3.53,h:.55,r:.33,length:5.8,omega:-2.38,phase:2.48});
wind(963.84,974.1,-1,13.83,2.18,2.85);
// 42–45. One chance to gain time on a tired leader, then a clean run-up
// to the physical jump from the midnight elevator.
platform(984,996,'current',5.61,{surge:1.03});
platform(996,1008,'current',5.15,{surge:-.84});
hazard('ball',990.85,{r:1.2,omega:2.37,phase:.52,arm:5.49,angle:1.05});
hazard('ball',1001.68,{r:1.24,omega:1.92,phase:3.81,arm:5.37,angle:1.07});
platform(1008,1014,'spring',4.93,{launch:11.96},-.5);
platform(1019.48,1026.06,'spring',3.75,{amp:1.91,omega:1.8,phase:4.58,launch:12.25},.25,2.46);
platform(1032,1056,'gate',5.44);
slit(1038.46,1.84,1.67,4.01,2.43);
hazard('punch',1044.42,{side:1,r:.57,h:.65,origin:3.35,stroke:4.84,omega:3.56,phase:1.68});
press(1050.55,2.15,1.39,{lift:3.38});
platform(1056,1062,'spring',5.74,{launch:12.53});
platform(1067.5,1071.45,'lift',4.12,{lift:.46,omega:2.48,phase:1.11,year:2026,launch:13.85},-.65,3.45);
platform(1078.5,1091,'finish',5.8,{year:2027},.55,3.9);
wind(1071.5,1078.4,1,11.4,2.42,.22);
hazard('punch',613.45,{side:-1,h:.7,r:.55,stroke:4.47,omega:3.86,phase:1.92});
// One physical course for the pack. Only the three early drums are
// elliptical. All widths are in metres, including in the camera and bot API.
const contact=Object.freeze({range:16,respawnSeconds:5,shieldSeconds:1.2,gridSpacing:1.12,
  rescueRadius:1.12,rescueMaxSeconds:1.14,
  substeps:SUB,iceReset:1.15,softContact:.024,restitution:.17,maxImpulse:6.45});
const widths=[20.8,13.8,12.7,11.2,10.1,9.5,8.1,7.08,7.4,5.4,5.15,4.96,7.5,5.6,5.4];
for(const p of pads){
  if(p.id<widths.length)p.width=widths[p.id];
  else if(p.kind==='finish')p.width=12.5;
  else if((p.a<696||p.a>=1056)&&!p.round&&!p.route)p.width=rnd(p.width*(p.kind==='spring'?1.32:p.width<4.5?1.38:1.19));
  if(p.round)p.axisX=rnd((p.b-p.a)/2);
  if(p.life){p.reset=contact.iceReset;p.life=rnd(p.life+.13);}
}
for(const k of hazards){
  if(k.kind==='bar'&&k.x<65){k.z=Math.sign(k.z)*3.82;k.length=6.97;}
  if(k.kind==='punch'&&k.x<82){k.origin=4.03;k.stroke=rnd(k.stroke+.57);}
  if(k.kind==='press'||k.kind==='rope')k.span=4.16;
}
// Keep these three functions self-contained. The runner receives independent
// copies in the VM. No future referee action enters any of these transforms.
function deck(p,t,x=(p.a+p.b)*.5,z=p.z,cracked=null,F=fixed){
  const a=(p.phase||0)+t*(p.omega||0),s=F.sin(a),c=F.cos(a);
  const spin=p.spin||0,elapsed=cracked==null?0:Math.max(0,t-cracked);
  const age=p.reset&&elapsed>=p.life+p.reset-1e-7?0:elapsed;
  const fall=p.life?Math.max(0,age-p.life):0;
  return {z:p.z+(p.amp||0)*s,vz:(p.amp||0)*(p.omega||0)*c,
    flow:(p.flow||0)+spin*(x-(p.a+p.b)*.5),surge:(p.surge||0)-spin*(z-p.z),
    y:p.y+(p.lift||0)*s-Math.min(p.y+.65,9*fall*fall),vy:(p.lift||0)*(p.omega||0)*c-(9*fall*fall<p.y+.65?18*fall:0),
    solid:fall===0,remaining:p.life?Math.max(0,p.life-age):null};
}
function gust(k,t,x=(k.a+k.b)*.5,z=k.z,F=fixed){
  const edge=Math.max(0,Math.min(1,(x-k.a)*1.27,(k.b-x)*1.27,(k.width*.5-Math.abs(z-k.z))*2.5));
  return -k.side*edge*k.power*(.71+.29*F.sin(k.omega*t+k.phase));
}
function edge(p,x,z,t){
  const dx=Math.abs(x-(p.a+p.b)/2),dz=Math.abs(z-deck(p,t).z);
  if(p.round){
    const a=p.axisX||p.width/2,b=p.width/2;
    const h=fixed.hypot(dx/a,dz/b);
    return (1-h)*Math.min(a,b);
  }
  return Math.min((p.b-p.a)/2-dx,p.width/2-dz);
}
function obstacle(k,t,F=fixed){
  const a=k.phase+t*k.omega,s=F.sin(a),c=F.cos(a);
  if(k.kind==='bar')return {ax:k.x,az:k.z,bx:k.x+k.length*c,bz:k.z+k.length*s,
    y:k.base+k.h,vx:-k.length*k.omega*s,vz:k.length*k.omega*c,vy:0,angle:a};
  if(k.kind==='punch'){
    const q=(s+1)*.5,u=q*q*(3-2*q),stroke=k.stroke??4.18;
    return {ax:k.x,az:k.side*(k.origin??3.4),bx:k.x,bz:k.side*((k.origin??3.46)-stroke*u),
      y:k.base+k.h,vx:0,vz:-k.side*stroke*3*q*(1-q)*c*k.omega,vy:0,angle:a};
  }
  if(k.kind==='ball'){
    const ang=k.angle*s,z=k.arm*F.sin(ang);
    return {ax:k.x,az:z,bx:k.x,bz:z,y:k.base+k.r+.07+k.arm*(1-F.cos(ang)),
      vx:0,vz:k.arm*k.angle*k.omega*c*F.cos(ang),vy:k.arm*k.angle*k.omega*c*F.sin(ang),angle:ang};
  }
  if(k.kind==='gate'||k.kind==='pillar'){
    const centre=(k.offset||0)+k.amp*s;
    return {ax:k.x,az:k.side*k.span,bx:k.x,bz:centre+k.side*(.5*k.gap+k.r),
      y:k.base+k.h,vx:0,vz:k.amp*k.omega*c,vy:0,angle:a};
  }
  if(k.kind==='press'||k.kind==='pop'){
    const q=.5+.5*s,u=q*q*(3-2*q);
    return {ax:k.x,az:k.z??-k.span,bx:k.x,bz:k.z??k.span,
      y:k.base+k.h+k.lift*(u-(k.kind==='pop'?1:0)),vx:0,vz:0,vy:k.lift*3*q*(1-q)*c*k.omega,angle:a};
  }
  if(k.kind==='rope'){
    const x=k.x+k.arm*s;
    return {ax:x,az:-k.span,bx:x,bz:k.span,y:k.base+k.h-k.arm*c,
      vx:k.arm*k.omega*c,vz:0,vy:k.arm*k.omega*s,angle:a};
  }
  if(k.kind==='melon'){
    const x=k.x+k.travel*c,z=k.z+k.amp*s;
    return {ax:x,az:z,bx:x,bz:z,y:k.base+k.r,vx:-k.travel*k.omega*s,vz:k.amp*k.omega*c,vy:0,angle:a};
  }
  throw Error('未知机关');
}
const COURSE={contact,kernel:"pack-f64-3",version:VERSION,hz:HZ,limit:LIMIT,goal:GOAL,gravity:G,jumpSpeed:JUMP,speed:SPEED,sideSpeed:SIDE,
  body:require('./spine').BODY,links:require('./spine').LINKS,denseLinks:require('./spine').DENSE,districts,stages,pads,hazards,fans};
module.exports={contact,VERSION,HZ,SUB,LIMIT,GOAL,G,JUMP,SPEED,SIDE,districts,stages,stageAt,pads,hazards,fans,clamp,rnd,deck,edge,obstacle,gust,COURSE};
