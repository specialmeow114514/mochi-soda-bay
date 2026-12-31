import {T,V,group,smooth} from '../viewer/geo'
import {athlete} from '../viewer/rescue'
import {lagoon} from '../viewer/lagoon'
import {track} from '../viewer/track'
import {park} from './park'
import {festival} from './deck'
import {GOAL} from '../engine/course'

const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
export async function createWorld(note){
  const canvas=document.createElement('canvas')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'default'})
  renderer.setPixelRatio(1)
  renderer.outputColorSpace=T.SRGBColorSpace
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,16/9,.1,338)
  const sun=new T.DirectionalLight(0xffeddb,1.91)
  scene.add(sun,sun.target,new T.HemisphereLight(0xbed2ff,0x9c96ff,1.52))
  const rim=new T.DirectionalLight(0xadbeff,1.78)
  rim.position.set(4,6,-8)
  scene.add(rim)
  const edge=new T.DirectionalLight(0xa8efff,.54)
  edge.position.set(0,2,10)
  scene.add(edge)
  note('点亮苏打湾的夜灯',.17)
  await nextPaint()
  const sky=park(scene)
  for(const b of scene.children){
    if(b.position.z!==-6.55)continue
    if(b.position.x===GOAL+8)b.position.set(GOAL+.3,3.77,-7.21)
    if(b.position.x===GOAL-10.35)b.position.z=-4.27
  }
  const fringe=scene.children.filter(o=>o.position.z>8)
  const pool=lagoon(scene)
  note('搭好 45 关浮台',.4)
  await nextPaint()
  const route=track(group(scene)),fest=festival(scene)
  const actors=[]
  for(let i=0;i<16;i++){
    if(i%5===0){note('给长猫系好救生圈',.55+i*.024);await nextPaint()}
    actors.push(athlete(scene,i))
  }
  const aim=V()
  let previous=-1
  function draw(views,cam,width,height,reset){
    if(canvas.width!==width||canvas.height!==height){
      renderer.setSize(width,height,false)
      pool.resize(width)
      camera.aspect=width/height
      camera.updateProjectionMatrix()
    }
    const {pick,focus,range,t}=cam
    const tall=camera.aspect<.87
    const dist=range*(tall?Math.max(1.1,.62/camera.aspect):Math.max(1,1.46/camera.aspect))
    const target=V(cam.x,cam.y,cam.z)
    const cut=reset||previous<0||Math.abs(target.x-aim.x)>7||t<previous
    const gain=cut?1:1-Math.exp(-Math.max(.001,t-previous)*9)
    aim.lerp(target,gain)
    previous=t
    const x=aim.x,opening=1-smooth(1,21,x)
    const yaw=tall?-1.39:focus?-.79:.14-1.06*opening
    const pitch=tall?.85:(focus?.55:.396)+opening*.18
    camera.position.set(dist*Math.sin(yaw)*Math.cos(pitch),dist*Math.sin(pitch),dist*Math.cos(yaw)*Math.cos(pitch)).add(aim)
    camera.lookAt(aim)
    camera.updateMatrixWorld()
    const q={...views[pick],m:{...views[pick].m,x}}
    sun.target.position.set(x,1,0)
    sun.position.set(x-12,27,8)
    sky(t,x,camera,q)
    scene.fog.density=.009
    scene.fog.color.setHex(0x35377e)
    for(const o of fringe)if(o.position.z>8)o.visible=false
    fest(x,false)
    const latest=views.map(v=>v.impact).filter(e=>e&&Math.abs(e.x-x)<33).sort((a,b)=>b.t-a.t)[0]
    pool.update(t,x,latest,latest||q.m,q.cracks,false)
    route(t,'wide',camera,q)
    const winners=views.filter(v=>v.finish>=0).sort((a,b)=>b.finish-a.finish||a.i-b.i)
    const marks=[]
    for(const s of views){
      const {i,m}=s,actor=actors[i]
      const j=winners.indexOf(s)
      const home=j<0?null:{x:GOAL+3.46+5.06*(j>>3),z:.55+(j%8-3.5)*1.42,angle:1.47}
      const pos=V(m.x,m.y+.7,m.z).project(camera)
      actor.obj.visible=i===pick||(Math.abs(m.x-x)<range+9&&pos.z>0&&pos.z<1&&Math.abs(pos.x)<1.6)
      if(!actor.obj.visible)continue
      const root=actor.present(s,{mode:'chase',camera,pack:true,after:home,noShade:!!home})
      if(home)root.scale.setScalar(1-.259*smooth(.15,1.82,s.finish))
      root.updateWorldMatrix(true,true)
      const head=root.userData.head.getWorldPosition(V()).project(camera)
      if(head.z>0&&head.z<1)marks.push({i,x:(head.x+1)/2,y:(1-head.y)/2})
    }
    renderer.render(scene,camera)
    return marks
  }
  return {draw,canvas}
}
