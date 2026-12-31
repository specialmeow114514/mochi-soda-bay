import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export {T}
export const {PI,sin,cos,sqrt,abs,max,min,atan2,exp,pow}=Math, TAU=PI*2
export const mix=(a,b,t)=>a+(b-a)*t
export const sat=v=>max(0,min(1,v))
export const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const palette={pink:0xff4178,red:0xee2853,coral:0xff6848,yellow:0xffbf18,gold:0xf28b0a,lemon:0xffe54a,aqua:0x13d4c3,blue:0x0771d2,ice:0x52d8ff,sea:0x009da8,navy:0x0c3260,ink:0x102549,white:0xfffaf0,cream:0xffefc1,violet:0x7751e7}
export function rng(seed=14){
  let n=seed|0
  return ()=>{n=Math.imul(n,1664525)+1013904223|0;return (n>>>0)/4294967296}
}
const materials=new Map(),geos=new Map()
function cached(key,create){if(!geos.has(key))geos.set(key,create());return geos.get(key)}
export function vinyl(color,shine=34){
  if(color?.isMaterial)return color
  const k=color+'/'+shine
  if(materials.has(k))return materials.get(k)
  const mat=new T.MeshPhongMaterial({color,specular:shine>50?0x505864:shine<12?0x08090a:0x303135,shininess:shine})
  mat.onBeforeCompile=program=>{
    program.fragmentShader=program.fragmentShader.replace('#include <opaque_fragment>',`
      float rim = pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
      outgoingLight+=rim*vec3(.087,.137,.18)*(.42+.58*max(0.,normal.y));
      #include <opaque_fragment>`)
  }
  materials.set(k,mat);return mat
}
export const light=color=>new T.MeshBasicMaterial({color})
export function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g}
export function mesh(g,geo,c,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,vinyl(c))
  obj.position.set(x,y,z);obj.castShadow=!obj.material.isMeshBasicMaterial;obj.receiveShadow=true
  g?.add(obj);return obj
}
export function ball(g,c,x,y,z,w,h=w,d=w,n=18){
  n=Math.max(7,Math.round(n*.64))
  const b=mesh(g,cached('sphere'+n,()=>new T.SphereGeometry(1,n,Math.max(6,Math.floor(n*.66)))),c,x,y,z)
  b.scale.set(w,h,d);return b
}
export function box(g,c,x,y,z,w,h,d,r=0,s=2){
  s=1
  const b=mesh(g,r?cached([w,h,d,r,s].join(),()=>new RoundedBoxGeometry(w,h,d,s,r)):cached('cube',()=>new T.BoxGeometry(1,1,1)),c,x,y,z)
  if(!r)b.scale.set(w,h,d)
  return b
}
export function tube(g,c,x,y,z,r,h,n=24,top=r){
  n=Math.min(n,14)
  const b=mesh(g,cached('cy'+n+'_'+top/r,()=>new T.CylinderGeometry(top/r,1,1,n)),c,x,y,z)
  b.scale.set(r,h,r);return b
}
export function hoop(g,c,x,y,z,r,thick,n=48,m=10){
  n=Math.min(n,26);m=Math.min(m,7)
  const b=mesh(g,cached('tor'+[n,m,thick/r].join(),()=>new T.TorusGeometry(1,thick/r,m,n)),c,x,y,z)
  b.scale.setScalar(r);b.rotation.x=-PI/2;return b
}
const Y=V(0,1,0)
export function segment(g,c,a,b,r,n=12,r2=r){
  const p=V(...a),q=V(...b),d=q.clone().sub(p),m=p.lerp(q,.5)
  const obj=tube(g,c,m.x,m.y,m.z,r,d.length(),n,r2)
  obj.quaternion.setFromUnitVectors(Y,d.normalize())
  return obj
}
export function bend(g,c,pts,r,n=24,s=9){
  const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
  return mesh(g,new T.TubeGeometry(curve,n,r,s,false),c)
}
export function star(g,c,x,y,z,r,depth=.035,n=5){
  const shape=new T.Shape()
  for(let j=0;j<2*n;j++){
    const a=j*PI/n,l=(j%2?.56:1)*r
    shape[j?'lineTo':'moveTo'](-sin(a)*l,cos(a)*l)
  }
  shape.closePath()
  return mesh(g,cached('star'+[r,depth,n].join(),()=>new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,bevelSize:r*.065,bevelThickness:r*.065})),c,x,y,z)
}
// Collapse opaque set dressing into indexed meshes. Vertices remain in the
// parent's local coordinate system, so a raft or a boxing glove can still move.
const batchMats={}
export function bake(g,shadows=true,shine=34){
  const verts=[],norms=[],cols=[],idx=[],drop=[]
  g.updateWorldMatrix(true,true)
  const inv=g.matrixWorld.clone().invert(),p=V(),normal=V()
  g.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||!o.material.isMeshPhongMaterial||o.material.map||o.material.transparent||o.material.vertexColors||o.userData.keep)return
    const geo=o.geometry,attr=geo.attributes,base=verts.length/3
    const transform=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)
    const trNormal=new T.Matrix3().getNormalMatrix(transform),c=o.material.color
    for(let i=0;i<attr.position.count;i++){
      p.fromBufferAttribute(attr.position,i).applyMatrix4(transform)
      normal.fromBufferAttribute(attr.normal,i).applyNormalMatrix(trNormal)
      verts.push(p.x,p.y,p.z);norms.push(normal.x,normal.y,normal.z)
      const ao=.92+.08*normal.y
      cols.push(c.r*ao,c.g*ao,c.b*ao)
    }
    if(geo.index)for(const k of geo.index.array)idx.push(k+base)
    else for(let k=0;k<attr.position.count;k++)idx.push(k+base)
    drop.push(o)
  })
  for(const o of drop)o.removeFromParent()
  if(verts.length){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(norms,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(cols,3))
    geo.setIndex(idx)
    if(!batchMats[shine]){
      const original=vinyl(0xffffff,shine),mat=original.clone()
      mat.vertexColors=true;mat.onBeforeCompile=original.onBeforeCompile;batchMats[shine]=mat
    }
    const o=mesh(g,geo,batchMats[shine])
    o.castShadow=shadows;o.receiveShadow=shadows
    geo.computeBoundingSphere()
  }
  return g
}
const textures=new Map()
export function printTex(key,w,h,draw){
  if(key&&textures.has(key))return textures.get(key)
  const canvas=document.createElement('canvas')
  const k=Math.min(1,(key?.startsWith?.("kit-")?416:768)/Math.max(w,h))
  canvas.width=Math.ceil(w*k);canvas.height=Math.ceil(h*k)
  const ctx=canvas.getContext('2d')
  ctx.scale(canvas.width/w,canvas.height/h)
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.lineJoin='round';ctx.lineCap='round'
  draw(ctx,w,h)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
  if(key)textures.set(key,tex)
  return tex
}
export function decal(g,tex,x,y,z,w,h,floor=false,opacity=1){
  const m=new T.MeshBasicMaterial({map:tex,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide,forceSinglePass:true})
  const o=mesh(g,cached('plane',()=>new T.PlaneGeometry()),m,x,y,z)
  o.scale.set(w,h,1)
  if(floor)o.rotation.x=-PI/2
  o.castShadow=o.receiveShadow=false
  return o
}
export function shade(g,x,y,z,w,d,alpha=.44){
  const tex=printTex('shade',128,128,c=>{
    const grad=c.createRadialGradient(64,64,0,64,64,64)
    grad.addColorStop(0,'#1c1a40');grad.addColorStop(.44,'rgba(28,26,64,.63)');grad.addColorStop(1,'rgba(28,26,64,0)')
    c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  const m=decal(g,tex,x,y,z,w,d,true,alpha);m.renderOrder=6;return m
}
export const font='"Noto Sans SC","Microsoft YaHei UI","Microsoft YaHei",sans-serif'
export const digit='Impact,"Arial Black","Noto Sans SC",sans-serif'
export function textTex(word,fg='#fff',bg='',style='900',type=font,ratio=4){
  const key=[word,fg,bg,style,type,ratio].join('|')
  return printTex(key,1024,Math.round(1024/ratio),(c,w,h)=>{
    if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
    c.font=style+' '+Math.round(h*.8)+'px '+type
    c.fillStyle=fg
    c.fillText(word,w*.5,h*.505,w*.95)
  })
}
export function logoPath(c,x,y,s,fg){
  c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=fg
  for(let i=0;i<2;i++){
    c.beginPath()
    c.moveTo(-1,-.45+.65*i)
    c.bezierCurveTo(-.4,-1.21+.65*i,.18,.04+.65*i,1,-.78+.65*i)
    c.lineTo(1,-.3+.65*i)
    c.bezierCurveTo(.16,.55+.65*i,-.35,-.68+.65*i,-1,.05+.65*i)
    c.closePath();c.fill()
  }
  c.restore()
}
