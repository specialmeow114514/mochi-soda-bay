import {T,V,min,max,abs,sat,smooth} from './geo'
import {spinePoint} from '../engine/spine'
import {obstacle} from '../engine/course'
// When a foreground prop gets between the lens and the head/torso, gently
// fade just that prop. Physical contact, timing and shadows do not change.
const cache=new WeakMap()
function fade(layer,alpha){
  let entry=cache.get(layer)
  if(alpha>.992&&!entry)return
  if(!entry){
    entry={parts:[],materials:new Map()}
    layer.traverse(o=>{
      if(!o.isMesh||Array.isArray(o.material))return
      const original=o.material
      if(!entry.materials.has(original)){
        const faded=original.clone()
        faded.transparent=true;faded.depthWrite=false;faded.onBeforeCompile=original.onBeforeCompile
        entry.materials.set(original,faded)
      }
      entry.parts.push([o,original,entry.materials.get(original)])
    })
    cache.set(layer,entry)
  }
  for(const [o,original,faded] of entry.parts){
    o.material=alpha>.992?original:faded
    if(alpha<=.992){faded.opacity=original.opacity*alpha;faded.color?.copy(original.color)}
  }
}
function cover(cam,m,x,y,z,r){
  let risk=0
  const p=cam.position,aim=cam.userData.portraitAim
  if(aim){
    const dx=p.x-aim.x,dy=p.y-aim.y,dz=p.z-aim.z
    const fx=x-aim.x,fy=y-aim.y,fz=z-aim.z
    const d2=dx*dx+dy*dy+dz*dz
    const t=sat((fx*dx+fy*dy+fz*dz)/d2)
    const gap=Math.hypot(fx-dx*t,fy-dy*t,fz-dz*t)-r
    return (1-smooth(.11,.83,gap))*smooth(.04,1.12,t*Math.sqrt(d2))
  }
  for(const u of [1.06,.19,-.72]){
    const pt=spinePoint(m,u,u>1?.72:.56)
    const dx=p.x-pt.x,dy=p.y-pt.y,dz=p.z-pt.z
    const fx=x-pt.x,fy=y-pt.y,fz=z-pt.z
    const d2=dx*dx+dy*dy+dz*dz
    const t=sat((fx*dx+fy*dy+fz*dz)/d2)
    if(!t)continue
    const gap=Math.hypot(fx-dx*t,fy-dy*t,fz-dz*t)-r
    const far=smooth(.47,1.87,t*Math.sqrt(d2))
    risk=max(risk,(1-smooth(-.26,.48,gap))*far*(u<0?.62:1))
  }
  return risk
}
export function sight(k,t,layer,cam,m){
  if(abs(m.x-k.x)>18){if(cache.has(layer))fade(layer,1);return}
  const b=obstacle(k,t),n=Math.ceil(Math.hypot(b.bx-b.ax,b.bz-b.az)/.68)
  let risk=0
  const test=(x,y,z,r)=>risk=max(risk,cover(cam,m,x,y,z,r))
  for(let j=0;j<=n;j++){
    const q=n?j/n:1
    test(b.ax+(b.bx-b.ax)*q,b.y,b.az+(b.bz-b.az)*q,k.r)
  }
  if(k.kind==='punch')test(k.x,k.base+.65,k.side*(k.origin?k.origin+.59:3.99),1.05)
  if(k.kind==='bar')test(k.x,k.base+.74,k.z,.62)
  if(k.kind==='press')for(let j=-4;j<=4;j++)test(k.x,k.base+5.51,j,.55)
  if(k.kind==='ball')for(let j=-5;j<=5;j++)test(k.x,k.base+k.r+.07+k.arm,j,.36)
  if(cam.userData.portraitAim){
    // The camera can descend below the platform while following a fall.
    // Include the visible supports all the way down to the water.
    if(k.kind==='punch'||k.kind==='gate'||k.kind==='pillar'){
      const punch=k.kind==='punch'
      const side=k.side*(punch?(k.origin?k.origin+.59:3.99):k.span)
      for(let y=.36;y<k.base+2;y+=.73)test(k.x,y,side,punch?1.17:1.1)
      if(punch){
        const n=Math.ceil(Math.abs(side-b.bz)/.5)
        for(let j=1;j<n;j++)test(k.x,b.y,side+(b.bz-side)*j/n,.452)
      }
    }
    fade(layer,1-.96*risk)
  }else fade(layer,1-.845*risk)
}
