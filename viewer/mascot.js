import {T,PI,sin,cos,exp,sat,smooth,mix,abs,max,min,group,ball,box,mesh,tube,bend,hoop,shade,printTex,textTex,decal,bake,digit,V,palette as P} from './geo'
import {dye,css} from './art'
import {tuft,head,edgeInk} from './head'
import {bodyModel} from './silk'
import {pads,edge,deck} from '../engine/course'
import {spinePoint} from '../engine/spine'
function tailModel(parent,i){
  const [hair,low,high,fur,,,accent,tip]=dye[i]
  const pivot=group(parent),g=group(pivot)
  {
    const fluff=i===11?1.26:i===3?.87:1
    g.scale.setScalar(fluff)
    tuft(g,hair,[[.027,.037,0],[-.219,.06,0],[-.392,.237,0],[-.426,.463,0],[-.337,.712,0],[-.159,.791,0]],.269,1.16,24)
    tuft(g,low,[[-.026,.074,0],[-.278,.131,0],[-.496,.213,.025],[-.632,.358,0]],.136,.927)
    for(let s of [-1,1]){
      tuft(g,hair,[[-.036,.138,s*.04],[-.262,.198,s*.141],[-.469,.406,s*.103],[-.617,.594,0]],.153,.83)
      tuft(g,high,[[-.244,.165,s*.15],[-.41,.256,s*.224],[-.527,.439,s*.161]],.064,.92)
      tuft(g,tip,[[-.367,.375,s*.139],[-.449,.587,s*.17],[-.337,.757,s*.086],[-.103,.806,0]],.128,.923)
    }
    tuft(g,tip,[[-.422,.419,.008],[-.361,.667,0],[-.225,.761,0],[-.061,.781,0]],.185,1.04)
    if(i===9||i===7||i===8||i===13)tuft(g,0x74ebfa,[[-.188,.171,.19],[-.354,.327,.242],[-.421,.516,.196]],.043)
  }
  bake(g,true,18);edgeInk(g,.008,low)
  return pivot
}
function model(scene,i){
  const [hair,low,high,fur]=dye[i]
  const root=group(scene),rack=group(root),curve=bodyModel(rack,i),front=head(rack,i),tail=tailModel(rack,i),legs=[]
  for(let end of [-1,1])for(let s of [-1,1]){
    const leg=group(rack,end*.826,-.097,s*.207),paw=group(leg)
    ball(paw,fur,0,-.126,0,.113,.175,.112,20)
    ball(paw,fur,.037,-.221,0,.161,.115,.133,20)
    for(let k=-1;k<=1;k++)ball(paw,fur,.143,-.242,k*.058,.074,.073,.061,13)
    ball(paw,0xffadb0,.028,-.313,0,.065,.017,.067,14)
    bake(paw,true,14);edgeInk(paw,.006,low)
    legs.push({s,end,leg})
  }
  root.userData.head=front.joint
  root.userData.face=front
  root.userData.paws=legs
  root.userData.tail=tail
  root.userData.fitCoat=swim=>curve.dress(front,swim)
  return {i,root,rack,curve,front,tail,legs}
}
export function mascot(scene){
  let current
  const cache=new Map()
  const marks=[-1.03,-.57,-.18,.18,.57,1.05].map(x=>({x,o:shade(scene,0,0,0,1.52,1.24,.33)}))
  function update(s,i=0,options={}){
    if(current?.i!==i){
      if(current)current.root.visible=false
      if(!cache.has(i))cache.set(i,model(scene,i))
      current=cache.get(i)
    }
    const {root,rack,curve,front,tail,legs}=current
    root.visible=options.active!==false
    const {t,m,slip,hit,land,save,finish,splash}=s
    const won=finish>=0,wet=splash>=0
    const leap=wet?0:s.air,run=won||wet?0:sat(Math.hypot(m.vx,m.vz)/5.1)*(1-leap)
    const p=m.phase,wiggle=sin(t*14),bounce=run*(.048*abs(sin(p))-.014)
    const slipAge=t-(slip?.t??-99),hitAge=t-(hit?.t??-99)
    const wobble=m.wobble,hitAmp=(1-smooth(.39,.827,hitAge))
    const landPulse=land<0?0:exp(-land*12),breath=sin(3*t)*.015
    const float=wet?smooth(.09,.806,splash):0,pose=won?smooth(.06,.77,finish):float
    const surfSide=m.streamSide||(s.impact?.z<0?-1:1)
    const splashYaw=surfSide*(m.lane?1.414:.847)
    const hop=won?abs(sin(finish*6.2))*.542:0
    let pitch=m.pitch
    if(!wet&&m.y<1.18&&m.vy<0)pitch=mix(pitch,-.813,smooth(1.18,0,m.y))
    if(wet)pitch=mix(-.813,.136,float)
    const yaw=m.yaw*(1-pose)+(wet?splashYaw:.758)*pose
    pitch+=won?.283*pose:0
    let roll=m.roll+.315*m.tilt*(1+.398*sin(slipAge*19))
    if(wet)roll=roll*(1-float)+.086*sin(t*8.71)
    const y=m.y+.434+bounce+breath-s.brace*.041+hop
    root.position.set(m.x,y+(wet?.206*float:0),m.z)
    root.rotation.set(roll,-yaw,pitch,'YZX')
    rack.scale.y=1-.043*s.brace+.017*leap
    const at=curve(s,run)
    const h=front.joint,f=at(1.044)
    h.position.set(f.x,.161+.65*f.y+.016*sin(p+.3)*run+.124*pose,f.z*.89)
    h.scale.y=1-.36*m.squash;h.scale.z=1+.167*m.squash
    // The runner glances towards a nearby broadcast camera without
    // swivelling backwards when the camera goes behind the tail.
    const cam=options.camera.position,behind=options.mode==='play'||options.mode==='chase'
    const ax=cam.x-m.x-f.x*cos(yaw),az=cam.z-m.z-f.x*sin(yaw)
    const rel=Math.atan2(az,ax)-yaw
    const glance=Math.atan2(sin(rel),cos(rel))
    const lens=options.mode==='portrait'?.821:options.mode==='hero'?.788:.61
    const look=behind?0:max(-.854,min(.854,lens*glance))*(1-smooth(1.65,2.85,abs(glance)))
    const up=behind?0:min(.225,max(.035,.5*Math.atan2(cam.y-y-.2,Math.hypot(ax,az))))
    const bob=.035*sin(p*.83)*run+.046*sin(t*3.6)
    const portrait=options.mode==='portrait'
    h.rotation.set(-up-pitch*(portrait?.834:.56)-bob,PI/2-look+.047*sin(t*6.1),-.39*roll+.065*cos(p)*run+.044*sin(4*t),'YXZ')
    if(won||wet){
      const end=PI/2-(wet?surfSide*(m.lane?.171:surfSide<0?.732:.615):.615)*pose
      h.rotation.y=portrait?mix(h.rotation.y,end,pose):end
    }
    front.curl.rotation.x=.13*sin(t*15)+.26*leap+.51*landPulse
    front.curl.rotation.z=.183*sin(t*8.4)+.33*roll
    const mood=wet?'dizzy':won?'happy':hitAmp>.22?'hit':wobble>.33&&slipAge<.64?'shock':m.y<1.24?'shock':save>=0&&save<.5?'wink':landPulse>.69?'ouch':leap>.32?'open':(t+.82+i*.674)%3.111<.092?'blink':'focus'
    s.mood=mood
    front.look(mood)
    const back=at(-1.079)
    tail.position.set(back.x,.043+back.y,back.z)
    tail.rotation.set(.11*cos(t*9)-roll*.27,m.flick+.18*sin(p)*run-.51*back.dz,.185*sin(t*8.8)+.125*leap-.266*hitAmp+.133*cos(p*2)*run)
    for(const {s:side,end,leg} of legs){
      const stride=sin(p+end*.75+side*1.571)*run
      const anchor=at(end*(.777+.084*leap))
      leg.position.x=anchor.x
      leg.position.z=side*(.259+.082*leap+.035*abs(stride))+anchor.z
      leg.rotation.z=stride*.968+leap*(end*.925+.32*sin(t*14+side))+.36*wobble*sin(t*17+side*1.5)-s.brace*.2
      leg.rotation.x=-side*(.04+leap*.335+.672*hitAmp+s.brace*.23)
      leg.position.y=-.092+.38*anchor.y-.034*run*abs(sin(p))+.067*max(0,stride)+.064*m.squash
      if(won||wet){leg.rotation.z=end*(.74+.51*sin(t*14+side));leg.rotation.x=-side*.471}
    }
    for(const {x:u,o} of marks){
      if(options.noShade){o.visible=false;continue}
      const a=spinePoint(m,u,.02)
      const surface=pads.find(p=>p.a-.056<=a.x&&p.b+.056>=a.x&&deck(p,t).y<=a.y+.22&&edge(p,a.x,a.z,t)>-.07)
      const y=surface?max(0,deck(surface,t,a.x,a.z,s.cracks?.[surface.id]).y):0,dist=max(0,a.y-y)
      o.visible=!wet&&m.y>=-.02
      o.position.set(a.x,y+.014,a.z)
      const w=(1.31+.28*m.extend+.136*dist)
      o.scale.set(w,w*(abs(u)>1?.784:.621),1)
      o.material.opacity=.317*exp(-dist*.94)*(surface?1:.5)
    }
    return root
  }
  return update
}
