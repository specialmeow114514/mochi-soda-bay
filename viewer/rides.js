import {T,PI,TAU,sin,cos,abs,max,min,group,mesh,box,ball,tube,bend,hoop,segment,bake,star,decal,shade,printTex,textTex,palette as P,font,digit,vinyl,light,logoPath,rng,sat,smooth,V} from './geo'
import {sight} from './sight'
import {pads,hazards,obstacle,fans,gust,stages,districts,GOAL} from '../engine/course'
const coral=0xff4c73,violet=0x8156ea,candy=0xf9479b,peach=0xff8a45,lime=0x6cde70,grape=0x5537bb,ink=0x112857
const icy=0x58e6f4, mint=0x19dca0,pearl=0xffcaca
const dots=['#fff7e2','#ff567d','#5cdefc','#ffe553']
export function padColor(p){
  const table={
    spring:[0xf349a4,0xa735a7],press:[peach,coral],disc:[p.spin>0?0xffbd21:0xc050e8,p.spin>0?0xeb6031:grape],
    gate:p.a>600?[0x674fdb,0x3037a0]:[0x21c8cb,0x116ea5],foam:[0xf3a359,0xdb415f],
    pearl:[0x8e63dc,grape],rope:[0x20b587,P.sea],fan:[0x2b9adf,P.blue],
    current:p.surge>0?[0x227eed,0x273fb7]:[0x1fc494,0x006f86],
    fork:[0xffbd26,0xe36427],merge:[0xff982e,P.red],lift:[0x5a89fa,0x5149d7],
    fruit:[0xff9961,0xdc3755],ice:[0x6addff,0x4581c5],crack:[0x839bff,0x75299e],
    rotor:[0x773bc6,0x3846af],raft:p.a>500?[0x14c8ce,0x2049bc]:[0x41bfcc,0x026d96],finish:[P.pink,0xa32f8a]
  }
  return table[p.kind]||[P.coral,P.red]
}
function paw(c,x,y,r,col){
  c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=col
  for(const [a,b,w,h,t] of [[0,.2,.66,.46,0],[-.66,-.36,.21,.32,-.55],[-.225,-.67,.207,.31,-.24],[.225,-.67,.207,.31,.24],[.66,-.36,.21,.32,.55]]){
    c.beginPath();c.ellipse(a,b,w,h,t,0,TAU);c.fill()
  }
  c.restore()
}
function stroke(c,p,color,width){
  c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function circle(c,x,y,r,size,color,start=0,end=TAU){
  c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=color;c.lineWidth=size;c.stroke()
}
function snow(c,x,y,r,rot=0,alpha=.73){
  c.save();c.translate(x,y);c.scale(r,r);c.rotate(rot);c.globalAlpha=alpha
  for(let i=0;i<6;i++){
    c.rotate(PI/3);stroke(c,[[0,0],[1,0]],'#fff',.087)
    stroke(c,[[.58,-.24],[.824,0],[.58,.24]],'#fff',.074)
  }
  c.restore()
}
function edgeMarks(c,w,d){
  for(const side of [.16,d-.16]){
    stroke(c,[[.1,side],[w-.1,side]],'#fff8eccc',.044)
    for(let j=.11;j<w-.11;j+=.285){
      c.fillStyle='#fff6';c.fillRect(j,side+(side<1?.055:-.114),.139,.054)
    }
  }
}
// Textures use local metric coordinates. Painted jump lines, warning
// footprints and mechanical motion all derive from public course geometry.
export function trim(c,p,w,d,arrow){
  if(p.id<15||p.kind==='finish')return false
  const white='#fff9e6',ghost='#fff6',q=p.kind,random=rng(p.id*142)
  const x=w*.5,y=d*.5
  if(q==='disc'){
    const sign=Math.sign(p.spin)
    c.save();c.translate(x,y);c.scale(1,sign)
    for(const [r,s,v] of [[.466,.042,white],[.423,.24,ghost],[.356,.054,white],[.176,.044,ghost]])circle(c,0,0,w*r,s,v)
    for(let j=0;j<5;j++){
      c.rotate(TAU/5)
      circle(c,0,0,w*.273,.064,white,.07,.84)
      c.save();c.rotate(.91);c.translate(w*.273,0);c.rotate(PI/2)
      arrow(c,0,0,.5,.775,white);c.restore()
      circle(c,w*.42,0,.066,.077,white)
    }
    c.restore();paw(c,x,y,.711,'#fff8cb')
    return true
  }
  edgeMarks(c,w,d)
  if(q==='ice'||q==='crack'||q==='lift'){
    for(let j=0;j<w*3;j++){
      c.beginPath();const x=random()*w,y=random()*d,u=.4+random()*1.52
      c.moveTo(x,y);c.lineTo(x+.81*u,y-.55*u);c.lineTo(x+.24*u,y+u);c.closePath()
      c.fillStyle=j%2?'#f1ffff29':'#3473eb17';c.fill()
    }
    if(q==='crack'){
      snow(c,x,y,min(w,d)*.338,.27,.91)
      circle(c,x,y,min(w,d)*.405,.046,'#fff7')
      for(const s of [-1,1])for(let j=0;j<4;j++)arrow(c,x+s*1.5,y+(j-1.5)*.47,.36,.28,'#fff')
    }else if(q==='ice'){
      for(let j=1;j<w;j+=2.46)snow(c,j,.72+random()*(d-1.44),.32+random()*.37,j,.56)
      if(w>12){
        c.beginPath();c.moveTo(.23,d*.47)
        c.bezierCurveTo(4,d*.5,4,d*.73,7.2,d*.73)
        c.bezierCurveTo(13,d*.73,14,d*.265,18.46,d*.265)
        c.lineTo(w-.35,d*.37)
        c.setLineDash([.33,.24]);c.lineWidth=.133;c.strokeStyle=white;c.stroke();c.setLineDash([])
      }
    }else{
      for(let j=-1;j<=1;j++)arrow(c,x+.73*j,y,1.05,1.99,j===0?white:ghost)
      for(const a of [-1,1])stroke(c,[[.36,y-.61*a],[.36,y-1.16*a],[.79,y-1.16*a]],white,.127)
    }
  }else if(q==='current'){
    for(let X=.33;X<w;X+=.4){
      stroke(c,[[X,.23],[X,d-.23]],'#ffffff24',.039)
      for(const y of [.33,d-.33])stroke(c,[[X,y],[X+.148,y]],white,.119)
    }
    for(let j=1;j<w-.55;j+=2.34){
      c.save();c.translate(j,y);if(p.surge<0)c.rotate(PI)
      arrow(c,-.08,0,1.04,d*.52,ghost);arrow(c,.45,0,1.04,d*.52,white);c.restore()
    }
  }else if(q==='spring'){
    const r=min(w,d)*.386
    circle(c,x,y,r,.143,'#fff9d4');circle(c,x,y,r-.212,.064,'#fff7')
    for(let j=0;j<13;j++){
      const a=j*TAU/13
      circle(c,x+cos(a)*r,y+sin(a)*r,.047,.089,'#ffd636')
    }
    for(let j=-2;j<3;j++)arrow(c,x+j*r*.235,y,r*.49,r*.93,['#ffbfb0','#ffda8a','#fff8e3','#fff8e3','#ffe146'][j+2])
    for(let j=0;j<52;j++){
      const a=random()*w,b=.41+random()*(d-.82)
      if(Math.hypot(a-x,b-y)<r+.14)continue
      c.save();c.translate(a,b);c.rotate(random()*PI);c.fillStyle=dots[j%4];c.fillRect(-.09,-.036,.18,.072);c.restore()
    }
  }else if(q==='belt'){
    for(let a=.95;a<w-.42;a+=1.69){
      c.save();c.translate(a,y);c.rotate(Math.sign(p.flow)*PI/2)
      arrow(c,-.33,0,1.22,1.14,ghost);arrow(c,.47,0,1.22,1.14,white)
      c.restore()
    }
  }else if(q==='fork'||q==='merge'){
    for(let s of [-1,1]){
      c.save();c.translate(x,y+s*min(1.67,d*.236));c.rotate(s*(q==='fork'?.59:-.59))
      if(q==='merge'&&d<6)c.scale(.65,.65)
      for(let j=0;j<2;j++)arrow(c,(j-.5)*.75,0,1.56,2.06,j?white:ghost)
      c.restore()
    }
  }else if(q==='fruit'){
    for(let i=0;i<w;i+=1.37){
      for(let j=.85;j<d-.33;j+=1.3){
        c.save();c.translate(i+.36,j);c.rotate(i+j)
        c.beginPath();c.ellipse(0,0,.13,.061,0,0,TAU);c.fillStyle='#9921493c';c.fill();c.restore()
      }
    }
    for(let j=0;j<3;j++)stroke(c,[[.06,(j+1)*d*.25],[w-.06,(j+1)*d*.25]],'#fff6',.058)
  }else if(q==='foam'||q==='pearl'){
    for(let j=0;j<w*3;j++)circle(c,random()*w,random()*d,.14+random()*.44,.037,'#ffffff4d')
    for(let j=1;j<w;j+=4)arrow(c,j,y,.98,1.66,ghost)
  }else{
    const count=max(1,Math.floor(w/3.7))
    for(let j=0;j<count;j++){
      const h=(j+.5)*w/count
      for(const step of [-.36,.36])arrow(c,h+step,y,1.14,1.91,step<0?ghost:white)
    }
  }
  if(pads[p.id+1]?.a>p.b+.09||p.route){
    const left=p.launch?1.06:1.3
    for(let j=.44;j<d-.39;j+=.21){
      c.fillStyle='#45216850';c.fillRect(w-left-.014,j,.118,.124)
      c.fillStyle='#fffadf';c.fillRect(w-left,j,.08,.117)
    }
  }
  return true
}
const flat=(parent,color,x,y,z,w,h,d)=>box(parent,color,x,y,z,w,h,d)
const ringZ=(g,col,x,y,z,r,w,segments=36)=>{const f=hoop(g,col,x,y,z,r,w,segments,9);f.rotation.x=0;return f}
function coil(g,x,y,z,H,r,w,cycles=4,color=P.lemon){
  const pts=Array.from({length:61},(_,i)=>[x+cos(i*TAU*cycles/60)*r,y+i/60*H,z+sin(i*TAU*cycles/60)*r])
  return bend(g,color,pts,w,78,7)
}
export function decorate(main,p,col){
  const kind=p.kind,w=p.b-p.a,d=p.width,h=p.y
  if(kind==='spring'){
    const g=group(main)
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const x=(j-1)*(w*.5-.47),z=s*(d*.5+.035)
      box(g,grape,x,-.849,z,.58,.976,.236,.093,1)
      coil(g,x,-1.27,z+s*.134,.85,.187,.038,3.2)
      for(const y of [-1.23,-.449])box(g,P.white,x,y,z+s*.092,.61,.096,.44,.046)
    }
    bake(g)
  }else if(kind==='lift'){
    const g=group(main)
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const x=sx*(w*.5-.387),z=sz*(d*.5-.36)
      tube(g,ink,x,-1.94,z,.248,3.53,12)
      for(let j=0;j<6;j++)tube(g,j%2===0?P.yellow:P.aqua,x,-.93-.414*j,z,.309,.23,12)
    }
    bake(g)
  }else if(kind==='current'||kind==='belt'){
    const lateral=kind==='belt',reach=lateral?d:w,runs=group(main),marks=[]
    const n=Math.ceil(reach/1.03)
    for(let j=0;j<n;j++){
      const g=group(runs)
      for(const side of [-1,1]){
        flat(g,P.cream,0,.013,side*((lateral?w:d)*.5-.379),.171,.018,.154)
      }
      if(lateral)g.rotation.y=-PI/2
      bake(g,false);marks.push(g)
    }
    return t=>{
      const u=reach-.32
      for(let j=0;j<marks.length;j++){
        const pos=((j*u/n+t*(p.flow||p.surge))%u+u)%u-u*.5
        if(lateral)marks[j].position.z=pos;else marks[j].position.x=pos
      }
    }
  }else if(kind==='crack'){
    const face=decal(main,printTex('split',768,576,(c,W,H)=>{
      const rand=rng(821)
      for(let j=0;j<7;j++){
        c.save();c.translate(W*.5,H*.5);c.rotate(j*TAU/7)
        let z=0
        for(let a=0;a<7;a++){
          const next=rand()*114-57
          stroke(c,[[a*83,z],[(a+1)*83,next]],'#3d3174',12-a)
          stroke(c,[[a*83,z+5],[(a+1)*83,next+5]],'#fbfdff',6)
          if(a===2||a===4)stroke(c,[[a*83,z],[a*83+44,z-77],[a*83+110,z-97]],'#50388d',5)
          z=next
        }
        c.restore()
      }
    }),0,.018,0,w-.25,d-.25,true)
    const strip=group(main)
    for(let side of [-1,1])flat(strip,0xff315e,0,.017,side*(d*.5-.198),w-.42,.027,.198)
    bake(strip,false)
    return (t,state)=>{
      const a=sat(1-state.remaining/p.life)
      face.visible=a>0;strip.visible=a>.16&&state.solid
      face.material.opacity=smooth(0,.65,a)
      strip.scale.x=max(.001,1-a)
      main.rotation.z=state.solid?0:.29*(1-sat((state.y+.6)/2.47))
    }
  }
}
// Candy press. The moving cylinder, the lights on the support and the
// warning painted on the mat all get their timing from obstacle().
function hBar(g,c,r,length){
  segment(g,c,[0,0,-length],[0,0,length],r,36)
  for(const side of [-1,1])ball(g,c,0,0,side*length,r,r,r,24)
}
function support(g,x,z,height){
  tube(g,P.navy,x,height*.5,z,.245,height,16)
  tube(g,P.blue,x,1,z,.441,2,22)
  for(let j=0;j<5;j++)tube(g,j%2?P.yellow:P.cream,x,2.23+j*.574,z,.274,.224,16)
  ball(g,P.red,x,height,z,.328)
}
const pawLogo=()=>printTex('logo:Paw',230,202,(c,w,h)=>paw(c,w/2,h*.59,w*.47,'#fffadf'))
function press(root,k){
  const g=group(root,k.x,k.base),cross=group(g),press=group(g),beam=group(press),legs=[]
  for(const s of [-1,1]){
    const leg=group(g);legs.push([s,leg])
    support(leg,0,s*4.47,5.52)
    tube(leg,ink,0,-1,s*4.47,.409,2.3)
    bake(leg)
  }
  box(cross,P.navy,0,5.53,0,.74,.59,9.23,.21)
  box(cross,P.coral,0,5.52,0,.83,.431,8.48,.149)
  for(const z of [-2.12,2.12])tube(cross,grape,0,5.24,z,.391,1.12)
  for(let j=-5;j<=5;j++){
    box(cross,P.lemon,-.369,5.56,j*.69,.148,.47,.18,.044).rotation.x=.336
  }
  bake(cross)
  const pistons=group(g)
  for(const z of [-2.12,2.12])tube(pistons,P.ice,0,.5,z,.209,1,22)
  bake(pistons)
  hBar(beam,coral,k.r,k.span)
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const z=s*(2.99+j*.292)
      segment(beam,j%2?P.white:P.yellow,[0,0,z-.104],[0,0,z+.104],k.r+.011,24)
    }
    for(let j=-2;j<=2;j++)decal(beam,pawLogo(),s*(k.r+.02),.018,j*1.03,.804,.73).rotation.y=s*PI/2
    for(const z of [-.46,.46]){
      const ear=group(beam,.014,.62,z);ear.rotation.x=-z*.93
      tube(ear,coral,0,.09,0,.291,.51,16,.059)
    }
  }
  bake(beam)
  const lamp=light(0x4cff94)
  for(const z of [-3.46,0,3.46])ball(cross,lamp,-.473,5.54,z,.114,.182,.182)
  const ground=group(g)
  for(let j=-8;j<=8;j++){
    const stripe=box(ground,0xffce75,0,.017,j*.368,1.22,.021,.163)
    stripe.rotation.y=-.26
  }
  bake(ground,false)
  return (t,cam,s)=>{
    const b=obstacle(k,t),y=b.y-k.base
    press.position.y=y
    pistons.position.y=y;pistons.scale.y=max(.1,5.39-y)
    const clear=y>1.78&&obstacle(k,t+.52).y-k.base>1.78
    lamp.color.set(clear?0x5dff96:y>1.78?0xffcd22:0xff2849)
    for(const [side,leg] of legs)leg.visible=cam.position.z*side<3.94
    cross.visible=!(s.m.x>k.x+.48&&cam.position.x<k.x&&cam.position.y>6.19)
    pistons.visible=cross.visible
  }
}
function slider(root,k){
  const side=k.side,ice=k.kind==='pillar'
  const ink=k.crown?0xff9e11:ice?0x458eed:side>0?0xf59f1d:0xfa5588,cap=k.crown?0xffdf58:ice?0x88dfff:side>0?0xffd765:0xffabaf
  const g=group(root,k.x,k.base+k.h),rod=group(g,0,0,side*k.span),head=group(g)
  const r=k.r
  segment(rod,ink,[0,0,0],[0,0,-side],r-.019,36)
  for(let j=0;j<6;j++){
    const z=-side*(j+.43)/6
    segment(rod,j%2?cap:P.cream,[0,0,z-.02],[0,0,z+.02],r-.006,32)
  }
  bake(rod)
  ball(head,cap,0,0,0,r,r,r,38)
  for(const d of [-1,1]){
    for(const z of [-.171,.171])ball(head,P.navy,d*.745,.107,z,.052,.12,.07,16)
    for(const z of [-.324,.324])ball(head,P.pink,d*.705,-.071,z,.044,.065,.113,16)
    bend(head,P.navy,[[d*.752,-.109,-.109],[d*.763,-.179,0],[d*.752,-.109,.109]],.024,9)
  }
  if(k.crown){
    for(const z of [-.247,0,.247]){
      tube(head,0xfabf22,0,.86,z,.189,.337,10,.044)
      ball(head,0xff4889,0,1.061,z,.068)
    }
    hoop(head,P.lemon,0,.729,0,.411,.081)
  }else if(ice){
    for(let j=0;j<3;j++)tube(head,P.ice,0,.65,side*(j-1)*.243,.16,.42-j*.042,6,.031)
  }else{
    tube(head,P.cream,0,.731,0,.273,.129)
    ball(head,coral,0,.866,0,.152)
    bend(head,0x2b9a60,[[0,.886,0],[0,1.051,.044],[0,1.133,.091]],.029,8,7)
  }
  bake(head)
  const dock=group(g)
  tube(dock,P.navy,0,-(k.base+.86)*.5,side*k.span,.637,k.base+1.13,24)
  box(dock,ink,0,-.087,side*k.span,1.84,2.02,1.29,.306)
  for(let j=0;j<3;j++)box(dock,P.cream,0,-.78+j*.337,side*k.span,1.91,.083,1.3,.033,1)
  box(dock,cap,0,1,side*k.span,1.62,.31,1.19,.145)
  bake(dock)
  const glint=group(g)
  box(glint,P.cream,0,-k.h+.028,-side*(k.r+.24),1.06,.031,.12)
  for(const v of [-1,1]){
    flat(glint,P.lemon,v*.142,-k.h+.033,-side*(k.r+.47),.417,.015,.083).rotation.y=-side*v*.59
  }
  bake(glint,false)
  return (t,cam,s)=>{
    const q=obstacle(k,t)
    head.position.z=glint.position.z=q.bz
    rod.scale.z=max(.01,abs(q.az-q.bz))
    dock.visible=cam.position.z*side<4.25||abs(k.x-s.m.x)>6||abs(cam.position.x-k.x)>4.6
  }
}
function popper(root,k){
  const g=group(root,k.x,k.base,k.z),head=group(g),socket=group(g),r=k.r
  const color=[0x8d59ea,0xff537b,0x0dacc1,0xfa8027][k.id%4]
  tube(socket,ink,0,.013,0,r+.102,.034,42)
  hoop(socket,P.cream,0,.036,0,r+.126,.048)
  for(let j=0;j<12;j++){
    const a=j*TAU/12
    const b=flat(socket,P.white,cos(a)*(r+.294),.021,sin(a)*(r+.294),.147,.027,.065)
    b.rotation.y=-a
  }
  bake(socket)
  const lamp=light(0xffe664)
  hoop(g,lamp,0,.068,0,r+.098,.029)
  ball(head,color,0,0,0,r,r,r,42)
  hoop(head,P.cream,0,-.28*r,0,.955*r,.034)
  for(let j=0;j<6;j++){
    const h=group(head);h.rotation.y=j*TAU/6
    const starShape=star(h,P.lemon,0,-.023,r,.143)
    starShape.rotation.z=-.19
  }
  for(const d of [-1,1]){
    ball(head,ink,-.871*r,.38*r,d*.345*r,.091,.146,.077)
    ball(head,pearl,-.806*r,.211*r,d*.557*r,.061,.064,.114)
  }
  bend(head,P.navy,[[-.941*r,.299*r,-.13],[-.969*r,.22*r,0],[-.941*r,.299*r,.13]],.026,12)
  ball(head,P.white,-.38*r,.85*r,.368*r,.139,.088,.129)
  bake(head,true,48)
  return t=>{
    const b=obstacle(k,t)
    head.position.y=b.y-k.base
    head.visible=head.position.y+r>.018
    lamp.color.set(b.vy>0?0xff3354:head.visible?0xffec73:0x4ffbea)
  }
}
function skipping(root,k){
  const g=group(root,k.x,k.base+k.h),arm=group(g),circles=[]
  for(const s of [-1,1]){
    const hub=group(g,0,0,s*(k.span+.33))
    const radius=k.arm
    circles.push([s,hub])
    tube(hub,P.navy,0,-1.92,0,.24,4.22)
    tube(hub,P.blue,0,-2.64,0,.356,2.18)
    ringZ(hub,P.navy,0,0,0,radius,.145)
    ringZ(hub,P.ice,0,0,-s*.095,radius,.069)
    for(let j=0;j<14;j++)ball(hub,j%2?P.white:P.yellow,radius*cos(j*TAU/14),radius*sin(j*TAU/14),-.12*s,.1)
    ringZ(hub,P.white,0,0,0,.339,.068)
    ball(hub,P.coral,0,0,0,.32)
    bake(hub)
  }
  const whip=group(arm,0,-k.arm)
  hBar(whip,candy,k.r,k.span)
  for(let j=-6;j<=6;j++){
    const z=j*.541
    segment(whip,j%2?P.white:P.lemon,[0,0,z-.113],[0,0,z+.113],k.r+.009,26)
  }
  for(const s of [-1,1]){
    const z=s*(k.span+.169)
    box(arm,P.yellow,0,-k.arm*.5,z,.249,k.arm,.144,.067,1)
    ball(arm,P.red,0,-k.arm,z,.308)
  }
  bake(arm)
  return (t,cam,s)=>{
    arm.rotation.z=obstacle(k,t).angle
    for(const [side,g] of circles)g.visible=cam.position.z*side<3.88||abs(s.m.x-k.x)>6
  }
}
function watermelon(root,k){
  const g=group(root),shell=group(g),top=group(shell)
  const r=k.r
  const skin=[0x009b77,0x75d346,0x117f74,0x5ac33c]
  for(let j=0;j<12;j++){
    const a=j*PI/6
    const geo=new T.SphereGeometry(r,7,23,a,PI/6+.002)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),b=.053*sin(y*9+.4),x=p.getX(i),z=p.getZ(i)
      p.setXYZ(i,x*cos(b)-z*sin(b),y,z*cos(b)+x*sin(b))
    }
    mesh(top,geo,skin[j%4])
  }
  tube(top,0x30773a,0,r,0,.086,.28,11)
  ball(top,0x99ea4c,0,r+.081,.22,.138,.063,.31).rotation.x=-.2
  for(const s of [-1,1]){
    // Two cut faces show both the spin and the fruit's trajectory.
    const face=group(shell);face.rotation.y=s*PI/2
    for(const [col,z,radius] of [[0x54dc51,.7,.752],[0xfaffac,.742,.696],[0xff4864,.787,.647]]){
      ball(face,col,0,0,z*r,r*radius,r*radius,r*.27,32)
    }
    for(let j=0;j<11;j++){
      const a=j*TAU/11
      ball(face,ink,r*.463*cos(a),r*.463*sin(a),.986*r,.036,.069,.037,12).rotation.z=a-PI/2
    }
    for(const d of [-1,1]){
      ball(face,ink,d*.183,.083,1.045*r,.05,.112,.044,12)
      ball(face,pearl,d*.236,-.046,1.041*r,.078,.035,.033,12)
    }
    bend(face,ink,[[-.094,-.124,1.051*r],[0,-.058,1.056*r],[.094,-.124,1.051*r]],.022,11)
  }
  bake(shell,true,39)
  const spot=shade(root,0,k.base+.014,0,3.24,3.01,.47)
  return t=>{
    const b=obstacle(k,t)
    g.position.set(b.bx,b.y,b.bz);spot.position.set(b.bx,k.base+.014,b.bz)
    shell.rotation.set((b.bz-k.z)/r,0,-(b.bx-k.x)/r,'ZXY')
  }
}
function blower(root,k){
  const s=k.side,x=(k.a+k.b)*.5,z=s*5.16
  const base=group(root,x,2.98,z),frame=group(base),wheel=group(base,0,0,-s*.34)
  const tint=s>0?0xff9d31:0x3aa3ff
  box(frame,ink,0,-1.88,0,1.81,2.52,1.06,.158)
  for(let i=0;i<3;i++)box(frame,P.yellow,0,-1.95-.271*i,0,1.99,.12,1.14,.048)
  segment(frame,tint,[0,0,-.17],[0,0,.17],1.528,48)
  segment(frame,ink,[0,0,-.231],[0,0,.231],1.353,48)
  ringZ(frame,P.white,0,0,-s*.279,1.437,.109,48)
  for(let i=0;i<15;i++)ball(frame,P.lemon,1.459*cos(i*TAU/15),1.459*sin(i*TAU/15),-s*.376,.065)
  for(let i=0;i<6;i++){
    const wing=group(wheel);wing.rotation.z=i*TAU/6
    ball(wing,P.ice,.162,.751,0,.324,.554,.104,16).rotation.z=-.37
    ball(wing,P.white,.436,.958,-s*.051,.071,.223,.054,12).rotation.z=-.42
  }
  ball(wheel,tint,0,0,0,.366,.366,.253)
  bake(frame);bake(wheel)
  const streaks=group(root),lines=[]
  const tintMat=new T.MeshBasicMaterial({color:0xf3ffff,transparent:true,opacity:.56,depthWrite:false})
  for(let j=0;j<13;j++){
    const g=group(streaks,x+sin(4.03*j)*2.43,2.61+sin(1.59*j)*.88)
    const length=.36+.65*abs(cos(j))
    segment(g,tintMat,[0,0,0],[0,.048,-s*length],.023,6,.007)
    lines.push(g)
  }
  const ribbon=group(root,x,1.836,0)
  for(let i=-1;i<=1;i++){
    const mark=group(ribbon,i*1.59,0,0)
    for(let side of [-1,1]){
      flat(mark,P.lemon,.192*side,0,0,.531,.013,.137).rotation.y=-s*side*.66
    }
  }
  bake(ribbon,false)
  return (t,cam,frame)=>{
    const power=abs(gust(k,t))/k.power
    wheel.rotation.z=s*k.power*(.71*t-.29*cos(k.omega*t+k.phase)/k.omega)
    base.visible=cam.position.z*s<3.75||abs(frame.m.x-x)>3.74
    ribbon.visible=k.a>=291&&k.b<312&&k.b<299
    ribbon.position.z=s*(1.14+.84*cos(3*t))
    const length=k.width<6?5.02:9.51
    for(let [j,o] of lines.entries()){
      o.position.z=s*(4.5-((t*1.61+j*.238)%1)*length)
      o.position.y=2.93+.816*sin(3.14*j+t*2.58)
      o.scale.z=power
    }
    tintMat.opacity=.19+.52*power
  }
}
function sign(root,at,index){
  const s=index%2?1:-1,x=at+1
  const g=group(root,x,0,s*6.31),hi=[P.yellow,0xff8d45,0x4ddaec,0xa2cfff,0xe68dff][index]
  for(let side of [-1,1]){
    tube(g,P.navy,side*1.146,1.39,0,.183,2.92)
    tube(g,P.aqua,side*1.146,.49,0,.388,.96)
    for(let j=0;j<3;j++)tube(g,P.white,side*1.146,1.31+.358*j,0,.19,.161)
  }
  const board=group(g,0,3.47,0)
  if(s>0)board.rotation.y=PI
  board.rotation.y-=.28*s*-1
  box(board,ink,0,0,0,4.07,2.52,.401,.182,2)
  box(board,hi,0,.043,.037,3.97,2.44,.428,.159,2)
  box(board,ink,0,.057,.239,3.604,2.024,.16,.079,2)
  decal(board,textTex('0'+(index+1)+'   '+districts[index],'#fffcee','','900',font,4.4),0,.423,.329,3.07,.753)
  decal(board,textTex('LEVEL UP','#fff676','','normal',digit,4.1),0,-.39,.339,2.241,.64)
  for(const d of [-1,1])for(const v of [-1,1])ball(board,P.lemon,d*1.84,v*1.064,.266,.061)
  star(board,hi,0,1.461,0,.474,.24)
  bake(g,false)
  return (t,cam,sample)=>{g.visible=cam.position.z*s<4.59||abs(sample.m.x-x)>5.12}
}
import {mapFor} from '../engine/rules'
export function extras(scene){
  const animated=[]
  const add=(at,build)=>{
    const layer=group(scene)
    animated.push({at,layer,show:build(layer)})
  }
  const makers={press,gate:slider,pillar:slider,pop:popper,rope:skipping,melon:watermelon}
  for(const spec of hazards)if(makers[spec.kind])add(spec.x,layer=>{
    const k={...spec}
    const show=makers[k.kind](layer,k)
    return (t,cam,s)=>{k.omega=mapFor(s.r.rule).hazards[k.id].omega;show(t,cam,s);sight(k,t,layer,cam,s.m)}
  })
  for(const k of fans)add(k.a,layer=>blower(layer,k))
  for(let i=1;i<5;i++)add(i*216,layer=>sign(layer,i*216,i))
  return (t,cam,s,mode)=>{
    for(const obj of animated){
      obj.layer.visible=abs(obj.at-s.m.x)<53
      if(obj.layer.visible)obj.show(t,cam,s,mode)
    }
  }
}
