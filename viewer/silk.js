import {T,PI,TAU,sin,cos,abs,min,max,exp,smooth,sat,mix,group,mesh,printTex,digit} from './geo'
import {dye,css} from './art'
import {along,spineOffset} from '../engine/spine'
import {edgeInk} from './head'

// One welded surface, including both poles. Longitudinal rings follow the
// measured spine up to the shoulders. The forward cap lives in the same
// geometry, sampled about the body axis even when the face turns sideways.
const tail=-.874,back=.502,shoulder=.302
const sides=36,round=10,trunk=38,neck=14,dome=18
const brow=trunk+neck,rings=brow+dome
const angles=Array.from({length:sides},(_,k)=>[cos(TAU*k/sides),sin(TAU*k/sides)])
const rest=Array.from({length:trunk+1},(_,i)=>{
  if(i<round){
    const q=(1-i/round)*PI/2
    return {u:tail-back*sin(q),radius:cos(q)}
  }
  return {u:mix(tail,shoulder,(i-round)/(trunk-round)),radius:1}
})
const join=Array.from({length:neck},(_,j)=>{
  const t=j/neck,a=t*t*(3-2*t)
  return {t,a,b:t*(1-t)*(1-t),c:t*t*(t-1)}
})
const caps=[-.076,-.83].map(start=>Array.from({length:dome+1},(_,j)=>{
  const angle=start+(PI/2-start)*j/dome
  return [sin(angle),cos(angle)]
}))
const ringPoint=(j,k)=>j===0?0:j===rings?1+(rings-1)*sides:1+(j-1)*sides+k%sides
const count=ringPoint(rings,0)+1
const faces=[]
for(let j=0;j<rings;j++)for(let k=0;k<sides;k++){
  const a=ringPoint(j,k),b=ringPoint(j,k+1),c=ringPoint(j+1,k),d=ringPoint(j+1,k+1)
  if(j>0)faces.push(a,b,c)
  if(j<rings-1)faces.push(b,d,c)
}

const ping=(dt,w,k)=>dt<=0||dt>1.3?0:sin(dt*w)*exp(-k*dt)
function coat(i){
  const [hair,low,high,fur]=dye[i]
  return printTex('mochi-coat'+i,1152,448,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,css(fur));grad.addColorStop(.71,css(fur));grad.addColorStop(1,'#ffe2de')
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    const patch=(x,y,dx,dy,color,tilt=0)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,dx,dy,tilt,0,TAU);c.fill()
    }
    c.save()
    c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w,h*.50);c.lineTo(w*.872,h*.50)
    if(i!==3){
      c.bezierCurveTo(w*.715,h*.50,w*.744,h*.313,w*.55,h*.464)
      c.bezierCurveTo(w*.4,h*.565,w*.355,h*.297,w*.213,h*.424)
      c.bezierCurveTo(w*.123,h*.511,w*.055,h*.589,0,h*.48)
    }else{
      c.bezierCurveTo(w*.761,h*.50,w*.799,h*.091,w*.687,-12)
      c.lineTo(w*.33,-12)
      c.bezierCurveTo(w*.154,h*.078,w*.137,h*.477,0,h*.521)
    }
    c.closePath();c.clip()
    const ombre=c.createLinearGradient(0,0,0,h*.62)
    ombre.addColorStop(0,css(hair));ombre.addColorStop(.49,css(hair));ombre.addColorStop(1,css(low))
    c.fillStyle=ombre;c.fillRect(0,0,w,h)
    c.fillStyle=css(high)+'32';c.fillRect(0,0,w,h)
    const nape=c.createLinearGradient(w*.43,0,w*.91,0)
    nape.addColorStop(0,css(hair)+'00');nape.addColorStop(1,css(hair))
    c.fillStyle=nape;c.fillRect(0,0,w,h)
    // One tapered stroke along the back and a fine gleam. No ridges.
    c.fillStyle=css(high)+'45'
    c.beginPath();c.moveTo(86,57)
    c.bezierCurveTo(300,-48,581,90,1018,34)
    c.bezierCurveTo(613,137,365,19,86,57);c.fill()
    patch(295,40,108,7,css(high)+'9f',-.012);patch(431,45,13,5,css(high)+'b8',.09)
    patch(230,122,38,18,css(high)+'c1',-.51);patch(298,101,16,10,css(high)+'a8',-.26)
    patch(768,89,25,12,css(high)+'cd',.28)
    c.restore()
    // A tiny paw print over one haunch, unique dye for each kit.
    const tone=css(hair)+(i===3?'70':'45')
    c.save();c.translate(284,247);c.rotate(-.31)
    patch(0,8,25,17,tone)
    for(const [x,y,a] of [[-26,-14,-.51],[0,-26,0],[26,-14,.51]])patch(x,y,8,11,tone,a)
    c.restore()
  })
}
function patch(i){
  return printTex('vest-'+i,384,244,(c,w,h)=>{
    c.fillStyle='#12284a'
    c.beginPath();c.roundRect(2,2,w-4,h-4,54);c.fill()
    c.fillStyle=css(dye[i][6]);c.beginPath();c.roundRect(14,14,w-28,h-28,41);c.fill()
    c.strokeStyle='#fff8debf';c.lineWidth=4;c.setLineDash([9,8])
    c.beginPath();c.roundRect(27,27,w-54,h-54,32);c.stroke()
    c.fillStyle='#fffdfa';c.font='177px '+digit;c.fillText(String(i+1).padStart(2,'0'),w/2,h*.485,215)
  })
}
function frame(line){
  const {dy,dz}=line
  const len=Math.hypot(1,dy,dz),inv=1/Math.hypot(1,dz)
  const lx=-dz*inv,lz=inv,ux=-lz*dy/len,uy=(lz-lx*dz)/len,uz=lx*dy/len
  return {lx,lz,ux,uy,uz}
}
function badge(parent,i,side){
  const geom=new T.PlaneGeometry(1,1,22,10),attr=geom.attributes.position
  const obj=mesh(parent,geom,new T.MeshPhongMaterial({map:patch(i),alphaTest:.36,shininess:6,side:T.DoubleSide,
    emissiveMap:patch(i),emissive:0xffffff,emissiveIntensity:.23}))
  obj.castShadow=false;obj.frustumCulled=false
  return (at,m)=>{
    const w=.295/(1+m.extend*1.462)
    for(let j=0;j<=22;j++){
      const u=w*side*(j/11-1)-.094/(1+m.extend*1.462)
      const line=at(u),{lx,lz,ux,uy,uz}=frame(line)
      for(let l=0;l<=10;l++){
        const a=(1-l/5)*.431+.038
        const y=sin(a)*line.ry,z=side*cos(a)*(line.rz+.011)
        attr.setXYZ(l*23+j,line.x+ux*y+lx*z,line.y+uy*y,line.z+uz*y+lz*z)
      }
    }
    attr.needsUpdate=true;geom.computeVertexNormals()
  }
}
function coatMaterial(i,ink,curl){
  const mat=new T.MeshPhongMaterial({vertexColors:true,map:coat(i),specular:0x201921,shininess:23})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.faceInk=ink
    shader.uniforms.nape=curl
    shader.vertexShader='attribute vec4 features; varying vec4 vFeatures;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vFeatures=features;')
    shader.fragmentShader='uniform sampler2D faceInk; uniform float nape; varying vec4 vFeatures;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 axis=normalize(vFeatures.xyz);
        float mask=clamp(vFeatures.w,0.,1.);
        float side=axis.y+.13-1.27*smoothstep(.09,.995,axis.z);
        side+=.83*nape*smoothstep(.06,.91,-axis.z);
        vec2 onCoat=vec2(vMapUv.x,mix(vMapUv.y,.5+.49*clamp(side,-.78,.93),mask));
        diffuseColor *= texture2D(map,onCoat);
        float cream=mask*smoothstep(.42,.48,1.-onCoat.y);
      `)
      .replace('#include <opaque_fragment>',`
        vec3 viewDir=normalize(vViewPosition);
        float velvet=pow(1.-clamp(dot(normal,viewDir),0.,1.),2.3);
        outgoingLight+=vec3(1.,.76,.72)*(.031+.124*cream+velvet*.112);
        if(mask>.001&&axis.z>0.){
          vec2 mark=.5+vec2(atan(axis.x,axis.z)/2.573,(asin(clamp(axis.y,-1.,1.))+.147)/1.44);
          vec4 ink=texture2D(faceInk,mark);
          outgoingLight=mix(outgoingLight,ink.rgb,ink.a*mask);
        }
        #include <opaque_fragment>`)
  }
  return mat
}
export function bodyModel(parent,i){
  const g=group(parent),geom=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const features=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  const uv=new Float32Array(count*2)
  for(let j=0;j<=rings;j++){
    const x=j<=trunk?(rest[j].u+1.38)/2.47:j<=brow?mix(.681,.923,(j-trunk)/neck):.923
    for(let k=0;k<sides;k++){
      const a=ringPoint(j,k)
      uv[a*2]=x;uv[a*2+1]=.5+.49*angles[k][0]
      features.setXYZW(a,0,0,1,0)
    }
  }
  uv[1]=.5
  geom.setAttribute('position',pos);geom.setAttribute('features',features)
  geom.setAttribute('color',new T.BufferAttribute(new Float32Array(count*3).fill(1),3))
  geom.setAttribute('uv',new T.BufferAttribute(uv,2))
  geom.setIndex(faces);geom.boundingSphere=new T.Sphere(new T.Vector3(0,0,0),4.1)
  const ink={value:null},curl={value:0},mat=coatMaterial(i,ink,curl)
  const skin=mesh(g,geom,mat)
  skin.name='Mochi | continuous coat'
  edgeInk(g,.0065,dye[i][1])
  const bib=group(g),patches=[badge(bib,i,1),badge(bib,i,-1)]
  const rot=new T.Matrix4()
  function curve(s,run){
    const {m,t,land,hit,air}=s,p=m.phase,slow=sin(t*3.4)
    const hitAge=hit?t-hit.t:8
    const hitZ=hit?Math.sign(hit.dz*cos(m.yaw)-hit.dx*sin(m.yaw)):0
    function center(u){
      const x=along(m,u),off=spineOffset(m,u)
      const spread=x-(hit?.u||0)
      const wave=ping(hitAge-(Math.sqrt(spread*spread+.024)-.155)*.073,23,6.6)
      const step=run*sin(p+u*1.57+.27)*.032
      const impact=land<0?0:ping(land-(Math.sqrt(x*x+.024)-.155)*.052,25,8.5)
      const y=off.y+step+.012*slow-.049*impact+.139*wave+.079*air*(u*u-.41)
      const z=off.z+.029*run*sin(p*.53+2.06*u)+.164*wave*hitZ
      const strain=m.squash+.09*impact+.164*wave+.018*run*cos(p*2+u*2.31)
      return {x:x*(1+.104*m.squash),y,z,strain}
    }
    function at(u){
      // Filter the visual pressure wave in space, never in replay time.
      // Tilting every ring to an instantaneous contact normal can turn
      // the inside of a tight bend inside out. Keep the station's x and
      // lean the section partway towards a broader, centred tangent.
      const a=center(u),b=center(u-.073),f=center(u+.073)
      const left=center(u-.146),right=center(u+.146)
      a.y=(left.y+right.y+4*(b.y+f.y)+6*a.y)/16
      a.z=(left.z+right.z+4*(b.z+f.z)+6*a.z)/16
      a.strain=(left.strain+right.strain+4*(b.strain+f.strain)+6*a.strain)/16
      const weight=.294/(right.x-left.x)
      const dy=weight*(right.y-left.y),dz=weight*(right.z-left.z)
      const paunch=.022*cos((u+.23)*3.14)+.009*slow+.018*run*sin(2.563*u+1.015*p)
      const ry=(.373+paunch)*(1-a.strain)
      const rz=(.395+paunch)*(1+.61*a.strain)
      return {...a,dy,dz,ry,rz}
    }
    for(let j=0;j<=trunk;j++){
      const {u,radius}=rest[j],line=at(u)
      const sy=radius*line.ry,sz=radius*line.rz
      const {lx,lz,ux,uy,uz}=frame(line)
      for(let k=0;k<(j?sides:1);k++){
        const y=angles[k][0]*sy,z=angles[k][1]*sz
        pos.setXYZ(ringPoint(j,k),line.x+ux*y+lx*z,line.y+uy*y,line.z+uz*y+lz*z)
      }
    }
    for(const f of patches)f(at,m)
    return at
  }
  // Position the muzzle in head-local coordinates. Its texture turns with
  // the head. The join stays across the shoulder, even during a big glance.
  function cap(j,k,d,r,R,M){
    const a=ringPoint(j,k),[ny,nz]=angles[k]
    const x=d,y=ny*r,z=nz*r
    const u=R[0]*x+R[1]*y+R[2]*z
    const v=R[4]*x+R[5]*y+R[6]*z
    const w=R[8]*x+R[9]*y+R[10]*z
    const cheek=1/(1+7.3*(v+.36)*(v+.36))
    const px=u*(.569+.047*cheek),py=.513*v+.019,pz=w*(.548+.015*cheek)+.002
    pos.setXYZ(a,M[0]*px+M[4]*py+M[8]*pz+M[12],M[1]*px+M[5]*py+M[9]*pz+M[13],M[2]*px+M[6]*py+M[10]*pz+M[14])
    features.setXYZW(a,u,v,w,1)
  }
  function attach(k,tuck){
    const a=ringPoint(trunk,k),b=ringPoint(trunk-1,k),c=ringPoint(brow,k),d=ringPoint(brow+1,k)
    const ax=pos.getX(a),ay=pos.getY(a),az=pos.getZ(a)
    const ex=pos.getX(c),ey=pos.getY(c),ez=pos.getZ(c)
    const bx=ax-pos.getX(b),by=ay-pos.getY(b),bz=az-pos.getZ(b)
    const dx=pos.getX(d)-ex,dy=pos.getY(d)-ey,dz=pos.getZ(d)-ez
    const len=max(.085,ex-ax)
    const m0=min(len*1.24/Math.hypot(bx,by,bz),len/max(.0001,bx))
    const m1=min(len*1.17/Math.hypot(dx,dy,dz),len/max(.0001,dx))
    const u=features.getX(c),v=features.getY(c),w=features.getZ(c)
    for(let j=1;j<neck;j++){
      const {t,a:f,b:s,c:h}=join[j],q=ringPoint(trunk+j,k)
      const before=s*m0,after=h*m1
      pos.setXYZ(q,mix(ax,ex,f)+bx*before+dx*after,mix(ay,ey,f)+by*before+dy*after,mix(az,ez,f)+bz*before+dz*after)
      features.setXYZW(q,u,v,w,mix(f,smooth(0,.8,t),tuck))
    }
  }
  function dress(front,tuck){
    const h=front.joint
    g.visible=true
    bib.visible=tuck<.28
    ink.value=front.ink;curl.value=tuck
    h.updateMatrix()
    const R=rot.makeRotationFromQuaternion(h.quaternion).elements,M=h.matrix.elements
    // The cheek latitude must extend farther around when the body turns
    // upright. Keep the chin on the rounded cap and the chest inside the buoy.
    const deep=max(tuck,smooth(.86,.09,R[8]))
    const pole=deep===1?caps[1]:caps[0]
    for(let j=0;j<=dome;j++){
      let [d,r]=pole[j]
      if(deep>0&&deep<1){
        const angle=mix(mix(-.076,-.83,deep),PI/2,j/dome)
        d=sin(angle);r=cos(angle)
      }
      for(let k=0;k<(j===dome?1:sides);k++)cap(brow+j,k,d,r,R,M)
    }
    for(let k=0;k<sides;k++)attach(k,tuck)
    pos.needsUpdate=true;features.needsUpdate=true
    geom.computeVertexNormals()
  }
  curve.dress=dress
  return curve
}
