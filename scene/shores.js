import {T,mesh,box,ball,bend,tube,hoop,segment,star,group,bake,decal,textTex,printTex,logoPath,shade,rng,PI,TAU,cos,sin,sqrt,abs,max,min,exp,smooth,palette as P,digit,font,V,light} from '../viewer/geo'
const tones=[0xff4b91,0xff973b,0x17cdd6,0x9054ed,0x3d6ad3,0xa9f4ff]
const neon=[0x64fff6,0xf690ff,0xffdb86,0x869aff,0xefffff].map(light)
function candy(g,x,z,rand,i){
  const o=group(g,x,0,z),col=tones[i%5]
  tube(o,P.navy,0,.51,0,4.4,1.22,20)
  tube(o,col,0,2.53,0,3.97,3.49,20,3.96)
  for(let j=0;j<5;j++)tube(o,j%2?P.cream:P.coral,0,1.56+j*.583,0,4.02,.24,20)
  tube(o,P.white,0,4.32,0,4.25,.58,24)
  for(let j=0;j<22;j++){
    const x=(rand()-.5)*4.58,z=(rand()-.5)*4.58
    ball(o,tones[Math.floor(rand()*6)],x,4.66+rand()*1.48,z,.982,.86,.944,12)
  }
  for(let d of [-1,1]){
    const x=d*1.57,h=8.41+d*1.76
    for(let j=0;j<7;j++)tube(o,j%2?P.cream:col,x,5.4+j*h/9,0,.782,h/9+.02,12)
    tube(o,P.yellow,x,5.39+6.29*h/9,0,1.076,.642,12)
    for(let j=0;j<5;j++)ball(o,0xffeee4,x+.42*j,5.5+(j+7)*h/9,.29*cos(2*j),.76+.071*j,.81+.072*j,.69,13)
  }
  for(let d of [-1,1]){
    const lolly=group(o,d*4.421,3.6,z>0?-2:2);lolly.rotation.z=-d*.21
    tube(lolly,P.white,0,2,0,.136,5.73,11)
    ball(lolly,P.pink,0,5.7,0,1.54,1.54,.61)
    const points=Array.from({length:69},(_,j)=>[j*.021*cos(j*.258),5.7+j*.021*sin(j*.258),(z>0?-1:1)*.59])
    bend(lolly,P.cream,points,.123,81,6)
  }
  bake(o,false,18)
}
function regatta(g,x,z,i){
  const o=group(g,x,0,z),c=tones[i%5]
  if(z>0)o.rotation.y=PI
  ball(o,P.white,0,-.19,0,6.82,1.43,2.219,24)
  box(o,P.navy,0,1,0,11.11,1.34,3.57,.546)
  box(o,c,0,1.73,0,12.398,.574,3.81,.27)
  for(let j=0;j<7;j++){
    ball(o,P.ice,(j-3)*1.426,.981,1.764,.327,.313,.064)
    const h=hoop(o,P.cream,(j-3)*1.426,.981,1.804,.315,.056,18,6);h.rotation.x=0
  }
  box(o,P.white,-.32,2.55,0,6.58,1.39,2.78,.217)
  for(let j=0;j<6;j++)box(o,P.blue,(j-2.54)*1.035-.22,2.548,1.392,.822,.858,.128,.051,1)
  box(o,P.lemon,-.33,3.463,0,7.19,.41,3.305,.109)
  tube(o,P.white,-.637,7.14,0,.134,7.36,11)
  for(const d of [-1,1]){
    const tri=new T.Shape();tri.moveTo(-.635,3.9);tri.lineTo(-.635,10.87);tri.lineTo(-.635+d*(d>0?5.39:4.13),4.08);tri.closePath()
    mesh(o,new T.ExtrudeGeometry(tri,{depth:.096,bevelEnabled:false}),d>0?P.white:c)
  }
  star(o,c,1.062,6.193,.136,.826)
  for(let j=0;j<5;j++)tube(o,P.cream,(j-2)*2.51,2.216,1.78,.042,.78,6)
  segment(o,P.white,[-5,2.59,1.78],[5,2.59,1.78],.044,6)
  bake(o,false)
  return t=>{o.position.y=.12*sin(x+t*1.85);o.rotation.x=.075*cos(t*1.3+x)}
}
function wheel(g,x,z,i){
  const root=group(g,x,0,z)
  if(z>0)root.rotation.y=PI
  const support=group(root),cabins=[],r=8.55,top=11.67
  const arm=group(root,0,top)
  for(const side of [-1,1]){
    for(const v of [-1,1])segment(support,P.navy,[v*5.43,0,side*1.72],[0,top,side*1.4],.363)
    const ring=hoop(arm,i%2?P.coral:P.blue,0,0,side*.692,r,.25,70,7);ring.rotation.x=0
    const lit=hoop(arm,neon[i%3],0,0,side*.737,r+.25,.082,73,6);lit.rotation.x=0
  }
  box(support,0x292561,0,.44,0,14,1.7,6.43,.54)
  box(support,P.pink,0,1.38,0,14.55,.452,7.11,.192)
  segment(support,P.navy,[0,top,-2],[0,top,2],.915,18)
  star(support,P.yellow,0,top,1.973,1.69,.352)
  star(support,neon[2],0,top,2.38,1.016,.161)
  for(let j=0;j<12;j++){
    const a=j*TAU/12
    segment(arm,j%2?P.ice:P.white,[0,0,0],[r*cos(a),r*sin(a),0],.13,6)
    for(let k=0;k<3;k++)ball(arm,neon[(j+k)%4],r*cos(a+k*TAU/36),r*sin(a+k*TAU/36),.882,.174,.174,.174,7)
    const chair=group(root)
    box(chair,tones[j%6],0,-1.21,0,2.17,1.37,1.781,.336,1)
    box(chair,0xfff5dd,0,-.613,0,2.269,.252,1.933,.116,1)
    for(let s of [-1,1]){
      tube(chair,P.navy,.72*s,-.29,0,.069,.65,7)
      ball(chair,P.navy,.432*s,-1.07,.89,.118,.169,.071,9)
    }
    bake(chair,false,11);cabins.push({a,chair})
  }
  bake(support,false);bake(arm,false)
  return t=>{
    const angle=t*.245+i
    arm.rotation.z=angle
    for(const {chair,a} of cabins)chair.position.set(r*cos(a+angle),top+r*sin(a+angle),0)
  }
}
function cream(g,x,z,i,rand){
  const o=group(g,x,0,z),c=tones[i%5]
  if(z>0)o.rotation.y=PI
  tube(o,0x393172,0,.38,0,5.31,1.17,14)
  tube(o,c,0,2.11,0,4.96,2.58,14)
  for(let j=0;j<3;j++)tube(o,j%2?P.cream:P.yellow,0,1.776+.463*j,0,4.995,.195,14)
  for(let j=0;j<5;j++){
    const a=j*TAU/5
    ball(o,0xffccdc,2.63*cos(a),3.782,2.63*sin(a),2.55,2.452,2.582,14)
  }
  const pts=Array.from({length:81},(_,j)=>{
    const a=j*.32,r=2.817-j*.032
    return [r*cos(a),4.86+j*.076,r*sin(a)]
  })
  bend(o,i%2?0xffe9be:0x82e7f9,pts,1.092,158,12)
  for(let j=0;j<17;j++){
    const a=rand()*TAU,y=rand()*5+.35,r=4.78-.434*y
    box(o,tones[j%5],r*cos(a),3.62+y,r*sin(a),.496,.142,.231,.064,1).rotation.z=a
  }
  ball(o,0xff4074,0,11.72,0,1.232)
  bend(o,0x30854d,[[0,12.15,0],[.27,13.22,0],[1.06,14.01,0]],.119,12)
  bake(o,false)
}
function glacier(g,x,z,i,rand){
  const o=group(g,x,0,z)
  tube(o,0x4eb4ef,0,-.221,0,7,1.63,9,6.44)
  tube(o,P.white,0,.71,0,6.37,.42,9)
  for(let j=0;j<14;j++){
    const x=10*(rand()-.5),z=6.19*(rand()-.5),h=1.5+11*rand()
    const shard=group(o,x,.55,z);shard.rotation.z=-x*.054
    tube(shard,[0x6d8dfa,0x72dbff,0xceb3ff][j%3],0,h/2,0,1.247,h,6,.972)
    tube(shard,0xfcf5ff,0,h+.86,0,1.088,1.855,6,.016)
    if(j%3===0)ball(shard,neon[j%4],0,h+1.918,0,.236,.236,.236,8)
  }
  bake(o,false,68)
}
function nightLights(root,x,z,n){
  const g=group(root,x,0,z)
  for(const s of [-1,1]){
    tube(g,P.navy,6*s,3.3,0,.122,6.9,9)
    ball(g,neon[n%3],6*s,6.713,0,.246)
    tube(g,P.ice,6*s,.53,0,.496,1.17,10)
  }
  const pts=[]
  for(let j=0;j<=16;j++){
    const x=j*.75-6,y=5+.046*x*x
    pts.push([x,y,0])
    if(j%2===1){
      tube(g,P.yellow,x,y-.19,0,.069,.38,6)
      ball(g,neon[(j+n)%5],x,y-.46,0,.293,.416,.293,8)
      tube(g,0xac367e,x,y-.88,0,.124,.274,7)
    }
  }
  bend(g,0x22224a,pts,.039,26,6)
  bake(g,false)
}
function castle(g,x,z){
  const root=group(g,x,0,z)
  for(let n=-2;n<=2;n++){
    const h=[7.45,10.07,14.2,10.07,7.45][n+2]
    box(root,n%2?0x93bcff:0x7387ee,0,h*.5,4*n,4.05,h,4,.47)
    for(const y of [h-.32,h-1.1]){
      box(root,0xd2ffff,0,y,4*n,4.27,.46,4.34,.152)
      box(root,neon[n+2],0,y-.27,4*n,4.28,.128,4.36)
    }
    tube(root,n%2?0x7a50cb:0x297ac9,0,h+2.03,n*4,2.99,4.57,8,.104)
    star(root,neon[2],0,h+4.84,n*4,.797,.2).rotation.y=-PI*.5
    for(let y=3;y<h-1.8;y+=2.67){
      box(root,neon[(n+2)%4],-2.021,y,4*n, .133,1.5,1,.059)
    }
  }
  bake(root,false)
}
export function shores(scene,props){
  const rand=rng(23451),tiles=[]
  const {stands,flags,islet,balloon,sailboat,beachBall,duckFloat,lighthouse}=props
  // Only nearby districts are traversed for reflections and shadows. Each
  // interval is stationary in world space, including when seeking backwards.
  for(let n=0;n<21;n++){
    const x=172+46*n,zone=x<432?1:x<648?2:x<864?3:4
    const g=group(scene),anim=[]
    for(const side of [-1]){
      const a=x+(side===1?8:0),z=side*(16+rand()*2)
      if(n&&n%3!==1)anim.push(stands(g,a,z,rand,n+(side>0?1:0)))
      const offset=n%3===1?0:22
      if(zone<=2){
        flags(g,a+offset,side*13,15.1)
        if(n%2)anim.push(duckFloat(g,a+offset,z,1.18,-side*PI/2+1.23))
        else anim.push(sailboat(g,a+offset,z,[P.red,P.pink,P.yellow][n%3]))
      }else nightLights(g,a+offset,side*13.4,n)
      anim.push(beachBall(g,a-8,side*10.9,tones[n%5],.679))
      if(zone===1){
        candy(g,a+5,side*28,rand,n+(side>0?1:0))
        islet(g,a+24,side*31,8.56,rand)
        anim.push(balloon(g,a-12,14+rand()*7,side*32,tones[n%4],rand))
      }
      if(zone===2){
        islet(g,a+18,side*33,8.81,rand)
        if(n%2===0)lighthouse(g,a+18,side*33)
        anim.push(regatta(g,a-5,side*24,n))
        anim.push(balloon(g,a+14,12+rand()*9,side*39,P.yellow,rand))
      }
      if(zone===3){
        cream(g,a+9,side*24,n,rand)
        wheel(g,a-12,side*31,n)
      }
      if(zone===4){
        glacier(g,a+13,side*25,n,rand)
        if(n%2===0)wheel(g,a-16,side*27,n)
        else glacier(g,a-14,side*31,n,rand)
      }
      const line=group(g)
      for(let j=0;j<22;j++){
        const X=161+46*n+j*46/22,R=j%5?.139:.236
        const col=zone<3?(j%2?P.cream:P.red):neon[(j+n)%4]
        ball(line,col,X,.071,side*11.9,R,R*.89,R,8)
      }
      segment(line,0x2c7cab,[161+46*n,.051,side*11.9],[207+46*n,.051,side*11.9],.034,6);bake(line,false)
    }
    tiles.push({g,x,anim})
  }
  castle(scene,1107,0)
  return (t,x,cam,s)=>{
    for(const a of tiles){
      a.g.visible=abs(a.x-x)<117
      if(a.g.visible)for(const f of a.anim)f(t,x,cam,s)
    }
  }
}
