import {T,V,PI,cos,sin,mix,smooth,group,ball,tube,hoop,bake,mesh,palette as P} from './geo'
import {mascot} from './mascot'
import {makeSpray} from './lagoon'
function float(scene){
  const raft=group(scene)
  hoop(raft,P.white,0,0,0,.7,.159)
  const red=new T.TorusGeometry(.7,.163,10,11,.722)
  for(let j=0;j<4;j++){
    const stripe=mesh(raft,red,j%2?P.red:P.coral)
    stripe.rotation.set(-PI/2,0,j*PI/2-.28)
  }
  bake(raft,false)
  return raft
}
function pontoon(obj){
 const base=group(obj)
 tube(base,P.navy,0,-.253,0,1.043,.357,32)
 tube(base,P.cream,0,-.053,0,1.091,.107,40)
 tube(base,P.aqua,0,-.021,0,.94,.049,40)
 hoop(base,P.coral,0,-.17,0,1.006,.115,40,8)
 hoop(base,P.lemon,0,-.031,0,.981,.051,40,6)
 for(let j=0;j<4;j++){
   const a=j*PI/2
   ball(base,P.white,cos(a)*.766,.011,sin(a)*.766,.083,.03,.083,9)
 }
 bake(base,false)
 return base
}
function protection(scene){
  const root=group(scene),line=new T.MeshBasicMaterial({color:0x89ffef,transparent:true,depthWrite:false})
  const rim=hoop(root,line,0,0,0,1,.026)
  const outer=hoop(root,line,0,.043,0,1.18,.014)
  return {root,update(m,t){
    root.visible=m.shield>0&&!m.wet
    if(!root.visible)return
    root.position.set(m.x,m.y+.056,m.z)
    root.rotation.y=-m.yaw
    root.scale.set(1.49+m.extend,.75,.73)
    outer.scale.setScalar(1.063+.098*sin(t*11.4))
    line.opacity=smooth(.02,.26,m.shield)*(.79+.19*sin(t*14))
  }}
}
// Live camera only has the last supporting surface.
function landingHeight(s){ return s.landingY ?? 1.56 }
function aboutToRise({m,r,impact,tend}){
  return m.wet&&m.respawnIn<.42&&impact&&(impact.returnAt<=tend||!r.result.reason)
}
// Shared by the swimming rig and the solo portrait camera. This is
// presentation only. No sample, clock, pose key or contact is written.
export function buoyPose(s,i=s.r.runner.skin,photo=false,lifting=aboutToRise(s)){
  const {m,t}=s
  const up=lifting?smooth(.42,.008,m.respawnIn):0
  const landing=lifting?landingHeight(s):0
  const reach=1.044+m.extend
  const theta=(1-up)*PI/2
  const wave=.052*sin(4.55*t+i*.975)
  const y=.161+wave-(photo?0:1.59*(1-smooth(.48,.926,s.splash)))
  const lift=mix(y+.55,landing+.595+sin(t*3)*.015,up)+.38*sin(up*PI)
  const dy=.161*up
  return {up,landing,reach,theta,y,lift,dy}
}
// One reusable character per seat. The upright body and swimming pose are
// derived from a film timestamp. Seeking cannot leave a cat in the water.
export function athlete(scene,i){
 const obj=group(scene),drive=mascot(obj),raft=float(obj),board=pontoon(obj),halo=protection(obj)
 const inverse=new T.Quaternion()
  function emerge(s,config,root,head,lifting){
    // Keep the head in view as the shoulders lift out of the ring. The
    // replay still supplies the board height and the exact return clock.
    const {m,t}=s,{photo,pose:person,pack}=config
    const {up,landing,reach,theta,y,lift,dy}=buoyPose(s,i,photo,lifting)
    const yaw=(photo?person.angle:1.087)+.075*sin(t*2.62+i)
    const px=photo?person.x:m.x,pz=photo?person.z:m.z
    const size=mix(.922,pack?.955:1,up)
    root.position.set(px,lift-reach*sin(theta)-dy*cos(theta),pz)
    root.rotation.set(0,0,theta,'YZX')
    if(lifting){
      // Let the pontoon surface *under* the turning body. Stay below the
      // lowest part over its rim, then meet the recorded height at zero.
      const clearance=(1.115*sin(theta)+.445)/Math.max(.02,cos(theta))
      const rise=mix(-.67,landing,smooth(.52,1,up))
      board.position.y=Math.max(-.67,Math.min(rise,root.position.y-clearance))
    }
    // Keep the selectable base and the group-photo label at the buoy.
    // The spine extends below that pivot by the length under the water.
    const below=(reach-.55)*sin(theta)
    root.position.y+=below
    head.parent.position.set(-below*sin(theta),-below*cos(theta),0)
    head.position.set(reach,dy,0);head.scale.setScalar(size)
    head.rotation.set(mix(-.02+.058*sin(t*2+i),pack?-.083:0,up),
      mix(yaw,PI/2-(pack?.239+.091*sin(2.2*t+i):0),up),.074*cos(t*4+i)*(1-up),'YXZ')
    head.quaternion.premultiply(inverse.copy(root.quaternion).invert())
    root.userData.face.look(photo?(i%4===0?'wink':i%4===1?'open':i%4===2?'happy':'dizzy'):s.splash<1.95?'dizzy':up>.96?'focus':(t+i)%3.2<.15?'blink':'open')
    const away=smooth(.018,.46,up)
    raft.position.set(px,y-.54*away,pz)
    raft.rotation.set(.05*sin(t*3+i),yaw,.079*cos(t*4+i))
    raft.scale.setScalar(1-away*.26);raft.visible=away<1
    for(const {leg,end,s:side} of root.userData.paws){
      if(end>0){
        // Rest the actual front paws on the ring. They tuck against the
        // chest as the shoulders rise, then open towards the pontoon.
        const land=smooth(.034,.84,up)
        const offset=.25+.011*sin(4*t+i+side)
        const x=-offset*sin(yaw)+side*.27*cos(yaw)
        const z=offset*cos(yaw)+side*.27*sin(yaw)
        const p=leg.position
        leg.visible=true
        p.set(mix(reach-.292+.022*sin(3*t+i+side),p.x,land),
          mix(x,p.y,land),mix(z,p.z,land))
        const grip=1-land
        leg.scale.set(1+.06*grip,1+.22*grip,1+.073*grip)
        leg.rotation.x=(yaw-PI/2-side*.083)*grip
        leg.rotation.z=-.703*grip+.265*sin(land*PI)
      }else{
        const show=smooth(.39,.82,up)
        leg.visible=show>0
        leg.scale.setScalar(.29+show*.71)
        leg.rotation.z=mix(leg.rotation.z,0,up)
        leg.rotation.x=mix(leg.rotation.x,0,up)
      }
    }
    const tail=root.userData.tail
    tail.visible=up>.36;tail.scale.setScalar(.26+.74*smooth(.36,.85,up))
    return 1-up
  }
 let spray
 function present(s,config){
   const {m,t}=s,photo=config.photo,person=config.pose
   const lifting=!photo&&aboutToRise(s)
   const h2o=photo?person.wet:m.wet&&s.splash>=.48
   obj.visible=true
   obj.position.set(0,0,0)
   const body=h2o?{...s,air:0,brace:0,land:-1,hit:null,slip:null,m:{...m,arch:0,wave:0,bend:0,squash:0}}:s
   const root=drive(body,i,{...config,noShade:!!(photo||m.wet||config.noShade)})
   const head=root.userData.head
   let tuck=0
   if(!h2o){
     head.parent.position.set(0,0,0)
     root.userData.tail.scale.setScalar(1);root.userData.tail.visible=true
     for(const {leg} of root.userData.paws){leg.visible=true;leg.scale.setScalar(1)}
     if(m.wet)root.position.y-=(1.42+.92*m.extend)*smooth(.12,.475,s.splash)
   }
   root.scale.setScalar(1)
   head.scale.x=1
   halo.root.visible=false
   raft.visible=h2o
   board.visible=!!(m.rescue||lifting)&&!photo
   if(board.visible){
     const d=m.rescue||m
     board.position.set(d.x,d.y,d.z)
     const scale=lifting?smooth(.42,.125,m.respawnIn):1
     board.scale.set(scale,1,scale)
   }
   if(spray||m.wet&&!photo&&s.splash<1.85){
     if(!spray)spray=makeSpray(obj)
     spray(t,photo?null:s.impact)
   }
   if(h2o){
     tuck=emerge(s,config,root,head,lifting)
   }else if(photo){
     const a=person.angle
     root.position.set(person.x,person.y+.397+person.bounce,person.z)
     root.rotation.set(0,a-PI/2,.046*sin(4*t+i),'YZX')
     root.scale.setScalar(person.scale)
     head.rotation.set(-.117+.036*sin(t*3+i),PI/2-.26*Math.sign(a),.087*sin(t*3+i),'YXZ')
     head.scale.setScalar(.957)
     root.userData.face.look(person.mood)
   }else{
     if(config.pack){
       head.rotation.y-=.239+.091*sin(2.2*t+i)
       head.rotation.x-=.083
       head.scale.multiplyScalar(.955)
     }
     if(config.after){
       const q=config.after
       const k=smooth(.04,1.83,s.finish)
       root.position.x=mix(root.position.x,q.x,k)
       root.position.z=mix(root.position.z,q.z,k)
       root.position.y-=.28*k*Math.abs(sin(s.finish*6.2))
       root.rotation.y=mix(root.rotation.y,q.angle-PI/2,k)
       head.rotation.y=mix(head.rotation.y,PI/2-.29,k)
     }
     halo.update(m,t)
   }
   // Pose the wet, finish and portrait rigs first. Skin and markings share
   // this very same transform in all playback and export paths.
   s.mood=root.userData.face.mood
   head.scale.multiplyScalar(.914)
   root.userData.fitCoat(tuck)
   return root
 }
 return {obj,present}
}
