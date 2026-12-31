import {T,PI,TAU,sin,cos,abs,max,min,group,mesh,box,ball,tube,bend,hoop,segment,bake,star,decal,shade,printTex,textTex,palette as P,font,digit,vinyl,light,logoPath,rng} from './geo'
import {sight} from './sight'
import {extras,trim,padColor,decorate} from './rides'
import {mapFor} from '../engine/rules'
import {pads,hazards,obstacle,deck,stages,GOAL} from '../engine/course'
function arrow(c,x,y,w,h,color){
  c.save();c.translate(x,y);c.scale(w,h);c.fillStyle=color;c.beginPath()
  c.moveTo(-.46,-.5);c.lineTo(.06,-.5);c.lineTo(.53,0);c.lineTo(.06,.5);c.lineTo(-.46,.5);c.lineTo(-.04,0);c.closePath();c.fill();c.restore()
}
const colors=[
  [P.blue,P.aqua],[P.pink,P.red],[P.yellow,P.gold],[P.aqua,P.sea],
  [P.yellow,P.gold],[P.coral,P.red],[P.aqua,P.sea],[P.yellow,P.gold],
  [P.pink,P.red],[P.violet,P.blue],[P.pink,P.red],[P.violet,P.blue],[P.aqua,P.sea],
  [P.pink,P.red],[P.yellow,P.gold],[P.blue,P.aqua]
]
function topPaint(p,w,d){
  const round=p.round
  const tex=printTex('top'+[p.kind,w,d,p.flow,p.surge,p.spin,p.route,pads[p.id+1]?.a>p.b+.01].join('-'),Math.min(2370,Math.round(w*112)),Math.round(d*112),(c,W,H)=>{
    c.scale(W/w,H/d)
    const line=(r,s,color)=>{c.beginPath();c.arc(w/2,d/2,r,0,TAU);c.lineWidth=s;c.strokeStyle=color;c.stroke()}
    if(p.year===2026){
      c.save();c.translate(w*.35,d/2);c.rotate(PI/2)
      c.font='1.14px '+digit;c.fillStyle='#fffce0';c.textAlign='center';c.textBaseline='middle';c.fillText('2026',0,0,d-.34);c.restore()
      arrow(c,w-.74,d*.5,1.1,2.61,'#fffce0')
      return
    }
    if(trim(c,p,w,d,arrow))return
    if(round){
      line(w*.442,.038,'rgba(255,255,255,.75)')
      line(w*.392,.09,'rgba(255,255,255,.3)')
      c.setLineDash([.034,.052]);line(w*.415,.013,'#fff3d9');c.setLineDash([])
      line(w*.318,.025,'rgba(255,255,255,.34)')
      for(let a=0;a<4;a++){
        const rad=a*PI/2+PI/4
        c.fillStyle='rgba(255,255,255,.82)';c.beginPath();c.arc(w/2+cos(rad)*w*.39,d/2+sin(rad)*d*.39,.084,0,TAU);c.fill()
      }
      for(let a=0;a<2;a++)arrow(c,w*.5-.39+a*.85,d/2,1.26,2.11,'#fff8db')
      return
    }
    for(const y of [.19,d-.19]){
      c.fillStyle='#ffffffcc';c.fillRect(.1,y-.025,w-.2,.05)
      c.fillStyle='rgba(255,255,255,.4)'
      for(let x=.17;x<w-.04;x+=.136)c.fillRect(x,y+(y<1?.094:-.11),.072,.016)
    }
    if(p.kind==='belt'){
      c.save();c.translate(w/2,d/2);c.rotate(p.flow>0?PI/2:-PI/2)
      for(let i=-1;i<=1;i++)arrow(c,0,i*1.14,1.41,.95,'#ffefc7')
      c.restore()
    }else if(p.kind==='start'||p.kind==='finish'){
      const mark=(p.kind==='start'?0:GOAL)-(p.a+.12)
      for(let i=0;i<Math.floor((d-1.24)/.28);i++)for(let j=0;j<2;j++){
        c.fillStyle=(i+j)%2?'#103962':'#fff'
        c.fillRect(mark-.56+.28*j,.66+i*.28,.281,.281)
      }
      c.save();c.translate(mark-1.47,d/2);c.rotate(PI/2)
      c.font='1.14px '+digit;c.fillStyle='#fff';c.fillText(p.kind==='start'?'2026':'2027',0,0,d-1.56)
      c.restore()
      for(let j=0;j<3;j++)arrow(c,mark+.98+j*.9,d/2,1.39,2.66,'#fffad8')
    }else{
      const num=max(1,Math.floor(w/3.52))
      for(let j=0;j<num;j++){
        const x=(j+.5)*w/num
        arrow(c,x-.31,d*.5,1.06,1.74,'rgba(255,255,255,.68)');arrow(c,x+.38,d*.5,1.06,1.74,'rgba(255,255,255,.94)')
      }
    }
    for(let side of [0,1]){
      const v=side?w-.18:.09
      c.fillStyle='rgba(255,255,255,.67)'
      for(let z=.4;z<d-.44;z+=.29)c.fillRect(v,z,.075,.16)
    }
    if(p.b<GOAL&&pads[p.id+1]?.a>p.b+.01){
      for(let z=.48;z<d-.48;z+=.16){
        c.fillStyle='#fff8edaa';c.fillRect(w-1.38,z,.034,.08)
      }
    }
  })
  return tex
}
function sideBadge(g,p,x,y,z,side,size=.66){
  const badge=group(g,x,y,z)
  if(side<0)badge.rotation.y=PI
  tube(badge,P.white,0,0,0,size*.53,.057,36).rotation.x=PI/2
  tube(badge,P.navy,0,0,.041,size*.445,.026,36).rotation.x=PI/2
  const id=String(p.id).padStart(2,'0')
  decal(badge,textTex(id,'#fffad8','','normal',digit,1.3),0,0,.063,size*.78,size*.7)
}
function floating(scene,p){
  const w=p.b-p.a,d=p.round?w:p.width,x=(p.a+p.b)/2,H=p.y,main=group(scene,x,H,p.z),g=group(main)
  const [ink,deep]=p.id<15?colors[p.id]:padColor(p)
  const tw=w-.22,td=d-.22
  if(p.round){
    g.scale.z=p.width/w
    // Stacked pneumatic tubes with a rolled edge around the printable top.
    tube(g,deep,0,-.98,0,d/2-.17,1.1,64)
    hoop(g,P.navy,0,-1.33,0,d/2-.27,.22,64)
    hoop(g,P.white,0,-1.12,0,d/2-.17,.145,64)
    hoop(g,deep,0,-.92,0,d/2-.15,.18,64)
    hoop(g,ink,0,-.62,0,d/2-.19,.23,64)
    hoop(g,P.white,0,-.414,0,d/2-.153,.113,64)
    hoop(g,ink,0,-.23,0,d/2-.225,.22,64,18)
    tube(g,ink,0,-.135,0,d/2-.216,.27,72)
    hoop(g,P.cream,0,-.018,0,d/2-.215,.023,72)
    for(let i=0;i<14;i++){
      const a=TAU*i/14
      const x=cos(a)*(d/2+.028),z=sin(a)*(d/2+.028)
      ball(g,P.white,x,-.62,z,.045,.04,.045,10)
    }
    for(const k of [-1,1])sideBadge(g,p,0,-.707,k*(d/2+.061),k,.68)
  }else{
    const base=H-1.25
    box(g,P.navy,0,-1.22-base*.5,0,w-.58,base+.36,d-.55,.19)
    box(g,deep,0,-1.04,0,w-.23,.56,d-.18,.23)
    box(g,P.white,0,-.812,0,w-.092,.196,d-.055,.09)
    box(g,deep,0,-.54,0,w-.025,.485,d,.185)
    box(g,P.white,0,-.35,0,w-.01,.114,d,.054)
    box(g,ink,0,-.182,0,w,.366,d,.137,3)
    for(const side of [-1,1]){
      const z=side*(d/2+.018)
      if(w<7){
        for(const x of [-w*.335,w*.335]){
          box(g,P.navy,x,-.76,z,.248,.38,.093,.04)
          bend(g,P.white,[[x-.15,-.7,z],[x,-.68,z+side*.154],[x+.15,-.7,z]],.034,8)
        }
        if(p.kind==='raft'){
          sideBadge(g,p,0,-.754,z,side,.72)
          for(const x of [-1,1]){
            ball(g,P.coral,x*.97,-.67,z,.25,.168,.137)
            ball(g,P.pink,x*1.06,-.59,z,.146,.118,.122)
          }
        }
      }else{
        let count=Math.floor(w/3.4)
        for(let i=0;i<count;i++){
          const x=w*((i+.5)/count-.5)
          const a=decal(g,textTex('SODA  BAY','#fff9dc','','normal',digit,5.6),x,-.562,z,1.74,.316)
          if(side<0)a.rotation.y=PI
          for(const size of [-.9,.9])ball(g,P.yellow,x+size*1.23,-.563,z,.055,.055,.037,10)
        }
      }
      for(let x=-w/2+.55;x<w/2-.33;x+=1.54){
        box(g,ink===P.yellow?P.pink:P.yellow,x,-1.061,z-side*.084,.64,.123,.042,.02,1)
      }
    }
    if(p.kind==='belt'){
      for(const side of [-1,1]){
        for(let j=-1;j<=1;j++)box(g,P.navy,j*1.14,-.51,side*d*.49,.65,.21,.08,.04,1)
      }
    }
    if(p.kind==='step'){
      for(const side of [-1,1])for(const x of [-1,1]){
        box(g,P.white,x*w*.38,-1.39-base*.44,side*(d/2-.262),.11,base,.06,.03,1)
      }
    }
  }
  decal(g,topPaint(p,tw,td),0,.005,0,tw,td,true)
  if(p.kind==='start'||p.kind==='finish'){
    for(const k of [-1,1]){
      for(let i=0;i<5;i++)ball(g,P.lemon,(i-2)*1.81,-.012,k*(d/2-.23),.091,.073,.091)
    }
  }
  bake(g)
  return {main,p,animate:decorate(main,p,ink)}
}
function rotor(scene,k){
  const root=group(scene,k.x,k.base,k.z)
  const base=group(root)
  tube(base,P.navy,0,-.57,0,.61,1.67,32)
  tube(base,P.white,0,.22,0,.57,.183,32)
  tube(base,P.red,0,.62,0,.49,.82,32)
  tube(base,P.yellow,0,1.07,0,.48,.18,32)
  ball(base,P.pink,0,1.16,0,.425,.26,.425,32)
  hoop(base,P.white,0,1.16,0,.4,.028)
  for(let i=0;i<12;i++)ball(base,P.lemon,cos(i*PI/6)*.5,.24,sin(i*PI/6)*.5,.064)
  bake(base)
  const arm=group(root,0,k.h)
  const r=k.r,w=k.length
  segment(arm,P.pink,[0,0,0],[w,0,0],r,38)
  ball(arm,P.pink,w,0,0,r,r,r,32)
  for(let i=0;i<6;i++){
    const x=.59+i*(w-1.12)/5
    segment(arm,i%2?P.white:P.lemon,[x,0,0],[x+.29,0,0],r+.007,32)
    for(let t of [x+.01,x+.28])hoop(arm,P.cream,t,0,0,r,.014,28,6).rotation.z=PI/2
  }
  for(const x of [.56,w-.25])segment(arm,P.red,[x-.07,0,0],[x+.07,0,0],r+.021,32)
  bake(arm,true,48)
  return t=>{arm.rotation.y=-obstacle(k,t).angle}
}
function punch(scene,k){
  const base=group(scene,k.x,k.base,k.side*(k.origin?k.origin+.59:3.99))
  const housing=group(base)
  box(housing,P.blue,0,-.32,0,1.65,3,1.44,.25,3)
  box(housing,P.navy,0,.67,0,1.76,1.98,1.63,.32,3)
  box(housing,P.yellow,0,.74,-k.side*.12,1.57,1.7,1.67,.236)
  ball(housing,P.red,0,1.73,0,.35,.31,.35,24)
  hoop(housing,P.white,0,1.61,0,.31,.052)
  for(let i=-1;i<=1;i++)box(housing,P.navy,i*.39,-.667,-k.side*.73,.164,.58,.076,.026,1).rotation.z=-.45
  bake(housing)
  const rod=group(base,0,k.h)
  for(let j=0;j<10;j++)segment(rod,j%2?P.navy:P.ice,[0,0,-k.side*j/10],[0,0,-k.side*(j+1)/10],j%2?.255:.293,24)
  bake(rod)
  const glove=group(base,0,k.h)
  glove.scale.setScalar(k.r/.62)
  if(k.side>0)glove.rotation.y=PI
  box(glove,P.red,0,0,-.08,1.25,1.13,1.19,.415,4)
  box(glove,P.pink,0,.194,.207,1.26,.862,.834,.36,4)
  box(glove,0xc91a4a,.293,-.182,.32,.63,.5,.44,.22,3)
  ball(glove,0xff5671,.455,-.212,.29,.31,.279,.397,28).rotation.x=.21
  segment(glove,P.white,[0,0,-.81],[0,0,-.49],.567,36)
  segment(glove,P.red,[0,0,-.91],[0,0,-.78],.587,36)
  star(glove,P.lemon,-.058,.21,.618,.273,.016)
  bake(glove,true,46)
  return t=>{
    const pos=obstacle(k,t)
    glove.position.z=pos.bz-base.position.z;rod.scale.z=max(.22,abs(glove.position.z)-.55)
  }
}
function pendulum(scene,k){
  const top=k.base+k.r+.07+k.arm
  const root=group(scene,k.x,top)
  const frame=group(root),poles=[]
  for(const side of [-1,1]){
    const frame=group(root),z=side*5.85
    poles.push({frame,side})
    tube(frame,P.blue,0,-top/2,z,.221,top,20)
    tube(frame,P.navy,0,-top+1,z,.39,1.9,20)
    tube(frame,P.aqua,0,-top+1.46,z,.42,1.14,20)
    for(let h of [-2.4,-2.73,-3.06])tube(frame,P.white,0,h,z,.237,.158)
    bend(frame,P.blue,[[0,-1,z],[0,-.15,z-side*.12],[0,0,z-side*1.2]],.22)
    ball(frame,P.yellow,0,-.11,z,.34)
    shade(frame,0,-top+.07,z,1.8,1.8);bake(frame)
  }
  segment(frame,P.blue,[0,0,-5],[0,0,5],.208,20)
  box(frame,P.yellow,0,0,0,.82,.76,1.64,.21)
  for(const s of [-1,1])segment(frame,P.red,[s*.396,0,0],[s*.48,0,0],.266,20)
  bake(frame)
  const arm=group(root)
  tube(arm,P.navy,0,-k.arm/2,0,.135,k.arm,16)
  for(let i=0;i<8;i++)tube(arm,i%2?P.yellow:P.white,0,-.7-i*.408,0,.152,.28,17)
  const h=-k.arm,r=k.r
  ball(arm,0xffbd12,0,h,0,r,r*1.03,r,44)
  ball(arm,P.yellow,0,h+.042,0,r*1.004,r*.99,r*1.004,44)
  tube(arm,0x62aa2f,0,h+1.19,0,.237,.313)
  for(const i of [-1,1]){
    ball(arm,0x80d438,0,h+1.31,i*.39,.31,.136,.63,18).rotation.x=-i*.39
    ball(arm,P.navy,-.991,h+.106,i*.38,.11,.144,.09,20)
    ball(arm,0xf88737,-.927,h-.119,i*.573,.059,.105,.177,20)
    bend(arm,P.navy,[[-1,h+.397,.69*i],[-1.053,h+.37,.403*i],[-1.079,h+.275,.207*i]],.046,12)
  }
  bend(arm,P.navy,[[-1.09,h-.26,-.217],[-1.115,h-.14,0],[-1.09,h-.26,.217]],.043,12)
  for(const side of [-1,1]){
    const mark=star(arm,P.white,0,h,side*r,.427,.025)
    if(side<0)mark.rotation.y=PI
  }
  bake(arm,true,44)
  return (t,camera)=>{
    arm.rotation.x=-obstacle(k,t).angle
    // From the outside of the course use the cantilever shot. A foreground
    // support would otherwise wipe the entire frame at the key impact.
    for(const p of poles)p.frame.visible=camera.position.z*p.side<4.24
  }
}
function gate(scene,finish){
  const x=finish?GOAL+4.2:-6.72, h=finish?pads.at(-1).y:1.6
  const g=group(scene,x,h,0),supports=[]
  for(const side of [-1,1]){
    const z=side*(finish?6.22:10.28)
    const g=group(scene,x,h,0)
    supports.push({side,g})
    tube(g,P.navy,0,.325,z,.365,.72)
    tube(g,P.yellow,0,2.46,z,.223,4.46)
    for(let i=0;i<6;i++){
      tube(g,i%2?P.red:P.white,0,.91+i*.562,z,.245,.3)
    }
    ball(g,P.yellow,0,4.5,z,.46)
    star(g,P.lemon,-.13,5.12,z,.451,.19).rotation.y=-PI/2
    bake(g)
  }
  box(g,P.navy,0,4.56,0,.531,1.24,finish?12.38:20.64,.187)
  box(g,finish?P.pink:P.aqua,0,4.653,0,.667,1.12,finish?12.19:20.37,.19)
  for(let side of [-1,1]){
    decal(g,textTex(finish?'2 0 2 7':'2 0 2 6','#fffadc','','normal',digit,5.4),side*.35,4.654,0,5.43,.982).rotation.y=side*PI/2
    for(let i=0;i<21;i++)ball(g,P.lemon,side*.35,4.075,(i-10)*(finish?.57:.98),.087)
  }
  bake(g)
  g.scale.y=finish?1.18:1.29
  for(const q of supports)q.g.scale.y=g.scale.y
  const position=(mode,cam)=>{
    g.visible=finish||!['chase','play','wide'].includes(mode)
    for(const q of supports)q.g.visible=g.visible&&(cam.position.z*q.side<4.9)
  }
  if(!finish)return position
  const prize=group(scene,GOAL+9.47,h,-7.57)
  prize.rotation.y=-.53
  tube(prize,P.gold,0,.17,0,2.06,.34,64);tube(prize,P.yellow,0,.36,0,1.92,.17,64)
  box(prize,0xa6194b,0,2.39,0,2.23,3.97,1.75,.24,3)
  for(const [y,H] of [[1.789,2.61],[3.8,1.3]]){
    box(prize,P.pink,0,y,.82,2.16,H,.46,.16,3)
    box(prize,P.cream,-.793,y,1.13,.162,H*.45,.18,.068)
  }
  star(prize,P.lemon,.45,3.8,1.065,.302)
  box(prize,P.yellow,0,4.37,0,2.37,.245,1.84,.082)
  for(const s of [-1,1])hoop(prize,P.yellow,s*.42,4.83,0,.51,.138).rotation.set(0,0,s*.35)
  ball(prize,P.coral,0,4.72,0,.351);bake(prize)
  return position
}
export function track(scene){
  const floats=pads.map(p=>floating(scene,p))
  const updates=hazards.map(spec=>{
    const k={...spec}
    const layer=group(scene)
    const animate=({bar:rotor,punch,ball:pendulum})[k.kind]?.(layer,k)
    return {k,layer,animate}
  })
  const rides=extras(scene)
  const start=gate(scene,false),finish=gate(scene,true)
  return (t,mode,camera,s)=>{
    start(mode,camera);finish(mode,camera)
    const x=s.m.x
    for(const {main,p,animate} of floats){
      main.visible=p.b>x-46&&p.a<x+64
      if(!main.visible)continue
      const state=deck(p,t,undefined,undefined,s.cracks[p.id])
      main.position.z=state.z;main.position.y=state.y
      if(p.spin)main.rotation.y=-p.spin*t
      animate?.(t,state,s)
    }
    for(const {k,layer,animate} of updates){
      layer.visible=abs(k.x-x)<50
      if(layer.visible&&animate){k.omega=mapFor(s.r.rule).hazards[k.id].omega;animate(t,camera,s);sight(k,t,layer,camera,s.m)}
    }
    rides(t,camera,s,mode)
  }
}
