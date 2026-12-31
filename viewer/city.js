import {T,PI,TAU,sin,cos,abs,max,min,group,mesh,box,ball,tube,bend,hoop,segment,bake,star,decal,shade,printTex,textTex,palette as P,font,digit,vinyl,light,rng} from './geo'
import {GOAL} from '../engine/course'
export function city(scene){
 const rand=rng(202701),blocks=[],wheels=[]
 const glass=Array.from({length:6},(_,i)=>new T.MeshBasicMaterial({map:printTex('towers'+i,192,512,(c,w,h)=>{
   const glow=['#ffe787','#ffc3df','#91fcff','#dfaefe','#ff9279','#9bd9ff'][i]
   c.fillStyle=['#281e66','#2e1857','#142959','#271657','#411f58','#193264'][i];c.fillRect(0,0,w,h)
   for(let j=0;j<21;j++)for(let k=0;k<7;k++){
     c.fillStyle=rand()>.38?glow+(rand()>.48?'dd':'77'):'#302d6c'
     c.fillRect(10+k*26,12+j*24,13+(i%3)*3,10)
   }
   c.fillStyle=glow;c.fillRect(0,0,w,5);c.fillRect(0,0,3,h)
 })}))
 for(const side of [-1,1])for(let j=-1;j<=13;j++){
   const x=j*91
   const root=group(scene,x,0,(42+rand()*7)*side)
   const g=group(root)
   for(let k=0;k<11;k++){
     const w=5.5+rand()*5,z=rand()*11,h=8+rand()**1.43*23
     const mid=(k-5)*8.5
     const cube=box(root,glass[Math.floor(rand()*glass.length)],mid,h*.5,z,w,h,6.34)
     cube.castShadow=cube.receiveShadow=false
     if(k%2===0){
       box(g,0x1f2056,mid,h+.72,z,w*.82,1.58,4.75)
       tube(g,P.navy,mid,h+3,z,.099,5.37,8)
       ball(g,P.yellow,mid,h+5.8,z,.231)
     }
   }
   bake(g,false,8);blocks.push({root,x})
 }
 for(const [x,z] of [[31,-24],[92,28],[317,-29],[562,28],[689,-31],[748,17],[822,-27],[938,27],[1049,-31],[1108,17],[-19,16]]){
   const axis=group(scene,x,10.4,z)
   axis.rotation.y=z>0?PI+.29:-.41
   const wheel=group(axis),supports=group(axis)
   for(let s of [-1,1])segment(supports,0x394eab,[s*4,-10,0],[0,0,0],.42)
   for(let q=0;q<3;q++)hoop(wheel,[0xff5299,0xffd066,0x54f7ff][q],0,0,.15,8+q*.29,.113,76).rotation.x=0
   for(let k=0;k<20;k++){
     const a=k/20*TAU
     segment(wheel,0x8996ff,[0,0,0],[8.6*sin(a),8.6*cos(a),0],.071,7)
     ball(wheel,[0xffd54a,0x57e8ed,0xff4d74][k%3],8.45*sin(a),8.45*cos(a),.3,.51,.624,.55,10)
   }
   star(wheel,P.yellow,0,0,.59,1.82,.2)
   bake(wheel,false,7);bake(supports,false,9)
   wheels.push({axis,wheel,x})
 }
 for(const x of [-13,GOAL-10.35,GOAL+8]){
   const y=x>GOAL?4:1.2,z=x>0?-6.55:8.8
   const banner=group(scene,x,y,z),year=x>GOAL?'2027':'2026'
   banner.rotation.y=x<0?2.33:.68
   for(const j of [-1,1]){
     tube(banner,0x38448c,j*1.95,1.83,0,.183,4.2)
     ball(banner,P.yellow,j*1.95,4.9,0,.163)
   }
   box(banner,0x211949,0,3.55,0,5.85,2.54,.42,.151)
   for(let side of [-1,1])decal(banner,textTex(year,x>GOAL?'#ffed7b':'#93fcff','','900',digit,3.05),0,3.58,.224*side,5.28,2.11).rotation.y=side===1?0:PI
   for(let j=-7;j<=7;j++)for(let s of [-1,1])ball(banner,j%2?P.pink:P.yellow,.363*j,3.56+s*1.147,.217,.072)
   bake(banner)
 }
 return (t,x)=>{
   for(const b of blocks)b.root.visible=abs(b.x-x)<159
   for(const w of wheels){w.axis.visible=abs(w.x-x)<104;w.wheel.rotation.z=t*.137}
 }
}
