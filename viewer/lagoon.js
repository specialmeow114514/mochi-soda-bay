import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {T,PI,TAU,sin,cos,sat,rng,group,mesh,V,max,min,exp,smooth} from './geo'
import {pads,deck} from '../engine/course'
// Periodic gradient and cellular fields. A single RGBA tile is reused for
// capillary slopes, broken foam and the converging light on the pool floor.
function noiseTile(){
  const n=256,arr=new Uint8Array(n*n*4),rand=rng(8141),cells=13
  const table=Array.from({length:cells*cells},()=>[.12+.76*rand(),.12+.76*rand()])
  const waves=Array.from({length:23},(_,i)=>{
    const a=rand()*TAU,mag=4*(1+i*.46)
    return [Math.round(sin(a)*mag)*TAU,Math.round(cos(a)*mag)*TAU,TAU*rand(),.45/Math.sqrt(mag)]
  })
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,j=(y*n+x)*4
    let ax=0,az=0,h=0
    for(const [a,b,t,w] of waves){
      const phase=a*u+b*v+t
      ax+=sin(phase)*w;az+=cos(phase)*w;h+=cos(phase*2+t)*w
    }
    const px=u*cells+.17*ax,py=v*cells+.17*az
    let f1=9,f2=9
    for(let i=(px|0)-2;i<=(px|0)+2;i++)for(let k=(py|0)-2;k<=(py|0)+2;k++){
      const pt=table[(i+cells)%cells+cells*((k+cells)%cells)]
      const d=(i+pt[0]-px)**2+(k+pt[1]-py)**2
      if(d<f1){f2=f1;f1=d}else if(d<f2)f2=d
    }
    arr[j]=sat(.5+ax*.41)*255;arr[j+1]=sat(.5+az*.41)*255
    arr[j+2]=sat(.42+.28*h+.46*exp(-10*(f2-f1)))*255
    arr[j+3]=255*sat(exp(-14*(f2-f1)))
  }
  const tex=new T.DataTexture(arr,n,n,T.RGBAFormat)
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter
  tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
  return tex
}
const shared=`
uniform float tick;
uniform vec4 splash;
float square(float x){return x*x;}
float crest(vec2 p){
  float d=distance(p,splash.xy);
  float a=splash.z;
  float ring=d-.18-3.1*a;
  return splash.w*exp(-1.43*a)*(.23*exp(-square(ring*3.2))+.079*cos(13.*ring)*exp(-square((ring+.85)*1.44)));
}
float hill(vec2 p){
 return .034*sin(dot(p,vec2(1.3,.84))+tick*1.75)+.023*sin(dot(p,vec2(-1.9,2.1))+tick*2.15)
  +.017*cos(dot(p,vec2(3.25,1.56))-tick*2.84)+crest(p);
}
`
const vertexShader=shared+`
uniform mat4 textureMatrix;
varying vec3 world;
varying vec4 mv;
void main(){
 vec3 pos=position;
 world=(modelMatrix*vec4(pos,1.)).xyz;
 pos.z+=hill(world.xz);
 world.y=pos.z;
 mv=textureMatrix * vec4(pos,1.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
}`
const fragmentShader=shared+`
uniform sampler2D tDiffuse;
uniform sampler2D noiseTex;
uniform vec4 pads[9];
uniform vec2 swimmer;
uniform float dusk,night;
varying vec3 world;
varying vec4 mv;
float sat(float x){return clamp(x,0.,1.);}
// Fresnel term for an air to water interface, following Salmon Run (MIT).
float dielectric(float c){
 float k=sqrt(.4375+.5625*c*c);
 return .5*(square((.75*c-k)/(.75*c+k))+square((c-.75*k)/(c+.75*k)));
}
float rim(vec2 p){
 float edge=80.;
 for(int i=0;i<9;i++){
  vec4 item=pads[i];
  vec2 d=abs(p-item.xy);
  if(item.w<0.)edge=min(edge,length(d*vec2(1.,item.z/max(.01,-item.w)))-item.z);
  else {
   vec2 v=d-item.zw+.23;
   edge=min(edge,length(max(v,0.))+min(max(v.x,v.y),0.)-.23);
  }
 }
 return edge;
}
void main(){
 vec2 p=world.xz;
 float t=tick,dist=distance(cameraPosition,world);
 vec3 view=normalize(cameraPosition-world);
 vec4 broad=texture2D(noiseTex,p*.107+vec2(.017,.013)*t);
 vec4 fine=texture2D(noiseTex,p*.267+vec2(-.018,.033)*t+broad.gr*.025);
 vec4 lap=texture2D(noiseTex,vec2(p.x-p.y,p.x+p.y)*.53+vec2(.019,-.06)*t);
 vec2 grad=vec2(hill(p+vec2(.02,0.))-hill(p-vec2(.02,0.)),hill(p+vec2(0.,.02))-hill(p-vec2(0.,.02)))*25.;
 vec2 noise=(broad.rg-.5)*.32+(fine.gr-.5)*.19+(lap.rg-.5)*.105;
 vec3 n=normalize(vec3(-grad.x+noise.x,1.,-grad.y+noise.y));
 float f=dielectric(max(.016,dot(n,view)));
 vec2 uv=clamp(mv.xy/mv.w+n.xz*(.16+.02*sin(t))+.017*(fine.rg-.5),vec2(.002),vec2(.998));
 vec3 mirror=texture2D(tDiffuse,uv).rgb;
 vec3 ray=refract(-view,n,.75);
 vec2 bed=p+ray.xz/max(.4,-ray.y)*1.7;
 vec2 q=bed*.131+vec2(.006,-.008)*t+.035*(broad.rg+fine.rg);
 float caustic=texture2D(noiseTex,q).a+texture2D(noiseTex,vec2(-q.y,q.x)*.735+t*.013).a;
 float shallow=.5+.25*sin(.38*bed.x+.4*bed.y)+.25*broad.r;
 vec3 color=mix(vec3(.008,.327,.588),vec3(.015,.768,.746),shallow);
 color+=vec3(.148,.246,.189)*caustic*(.45+.55*fine.r);
 float edge=rim(p);
 float contact=max(0.,1.-.73*exp(-max(0.,edge)*1.92));
 color=mix(color,color*vec3(.98,.61,.76)+vec3(.19,.018,.14),dusk);
 color=mix(color,color*vec3(.125,.153,.465)+vec3(.002,.009,.054),night);
 color*=contact;
 float strand=(fine.b*.66+lap.b*.43+broad.b*.31);
 float lace=smoothstep(.68,.91,strand);
 float bubbles=pow(sat(1.-abs(edge-.075+.11*(fine.g-.5))/.32),2.)*(.43+lace*.9);
 bubbles+=.62*lace*exp(-max(0.,edge)*1.78);
 float a=splash.z,d=distance(p,splash.xy),r=d-.23-a*3.1+(broad.r-.5)*.38;
 float wake=exp(-square(r/.31))+.56*exp(-square((r+.79)/.23));
 bubbles+=splash.w*(wake*(.3+.84*strand)*exp(-.81*a)+
    (1.-smoothstep(.6,1.84,d))*(1.3*strand+.66*lace)*exp(-a*1.26)+exp(-square((distance(swimmer,p)-.48)/.33))*.51);
 float reflected=clamp(.18+.69*f+.096*(fine.r-.5),.1,.88);
 color=mix(color,mirror,reflected);
 vec3 sun=normalize(vec3(-.36,.73,.62));
 float sparkle=max(dot(reflect(-view,n),sun),0.);
 float glitter=smoothstep(.865,1.,fine.r*.55+lap.r*.46+.18*broad.g);
 color+=vec3(1.,.95,.82)*(pow(sparkle,190.)*2.3+pow(sparkle,29.)*.21+glitter*.65);
 color=mix(color,vec3(.86,.992,1.),sat(bubbles));
 color=mix(color,mix(mix(vec3(.44,.831,.971),vec3(.93,.493,.474),dusk),vec3(.12,.14,.38),night),smoothstep(29.,112.,dist));
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}`
export function lagoon(scene){
  const geo=new T.PlaneGeometry(2,2,132,112),p=geo.attributes.position
  for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getY(i)
    p.setXY(i,14*a+346*a**5,12*b+340*b**5)
  }
  const water=new Reflector(geo,{textureWidth:800,textureHeight:450,multisample:0,clipBias:.002,shader:{
    name:'Soda water',uniforms:{tDiffuse:{value:null},color:{value:null},textureMatrix:{value:null},
      noiseTex:{value:null},tick:{value:0},pads:{value:[]},splash:{value:new T.Vector4()},swimmer:{value:new T.Vector2()},night:{value:0},dusk:{value:0}},
    vertexShader,fragmentShader}})
  water.rotation.x=-PI/2;water.frustumCulled=false;water.renderOrder=-1
  scene.add(water)
  const u=water.material.uniforms
  u.noiseTex.value=noiseTile()
  const near=Array.from({length:9},()=>new T.Vector4())
  u.pads.value=near
  function update(t,focus,impact,person,cracks={},offCourse=false){
    water.position.x=focus
    u.tick.value=t
    u.dusk.value=.42;u.night.value=.952-.085*Math.sin(focus*.00425)**2
    const first=min(pads.length-9,max(0,pads.findIndex(p=>p.b>focus)-4))
    for(let i=0;i<9;i++){
      const p=pads[first+i]
      const d=deck(p,t,undefined,undefined,cracks[p.id])
      near[i].set(offCourse||d.y<0?-1000:(p.a+p.b)/2,d.z,(p.b-p.a)*.5-.09,(p.round?-1:1)*(p.width*.5-.09))
    }
    const active=impact&&t>=impact.t
    u.splash.value.set(impact?.x||0,impact?.z||0,active?t-impact.t:0,active?1:0)
    u.swimmer.value.set(person.x,person.z)
  }
  return {update,resize(w){const width=min(840,max(320,Math.ceil(w*.47)));water.getRenderTarget().setSize(width,Math.round(width*9/16))}}
}
// Deterministic expanding splash sheet, ballistic droplets, and secondary
// spray. Everything is evaluated from impact time, never from wall time.
export function makeSpray(scene){
  const root=group(scene),rand=rng(2981),N=530
  const mat=new T.MeshPhongMaterial({color:0x95edff,shininess:47,specular:0xffffff,transparent:true,opacity:.6,depthWrite:false})
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float fresnel=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),2.);
      float glow=pow(max(0.,dot(normal,normalize(vec3(-.48,.64,.56)))),15.);
      outgoingLight+=vec3(.52,.67,.8)*fresnel+vec3(.91)*glow;
      diffuseColor.a=clamp(.29+.66*fresnel+glow,0.,1.);
      #include <opaque_fragment>`)
  }
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,8,6),mat,N)
  drops.frustumCulled=false;drops.renderOrder=4;root.add(drops)
  const seeds=Array.from({length:N},(_,i)=>{
    const a=rand()*TAU,k=i%5===0
    return {a,delay:k?.12+.38*rand():.1*rand(),side:1.15+4.65*rand(),up:(k?2.3:4.4)+4.55*rand(),size:.009+.049*rand()**2,offset:.18+.38*rand()}
  })
  const obj=new T.Object3D(),Y=V(0,1,0)
  const steps=168,rows=6,surf=new T.PlaneGeometry(1,1,steps,rows)
  const crown=mesh(root,surf,new T.MeshPhongMaterial({color:0x75e8ff,side:T.DoubleSide,transparent:true,opacity:.69,
    shininess:52,specular:0xffffff,depthWrite:false,forceSinglePass:true}))
  crown.frustumCulled=false;crown.castShadow=false;crown.renderOrder=3
  const line=new T.InstancedMesh(new T.SphereGeometry(1,10,6),mat,steps)
  line.frustumCulled=false;line.renderOrder=5;root.add(line)
  return (t,e)=>{
    const time=t-(e?.t??1e5)
    root.visible=time>=0&&time<1.85
    if(!root.visible)return
    root.position.set(e.x,0,e.z)
    const energy=Math.min(1.25,e.speed*.092),vx=e.vx,vz=e.vz
    const life=1-smooth(.31,.74,time),pos=surf.attributes.position
    crown.visible=line.visible=life>0
    if(life>0){
      const grow=1-exp(-time*13),lift=energy*grow*life
      for(let i=0;i<=steps;i++){
        const a=TAU*i/steps,dx=cos(a),dz=sin(a)
        const bumps=.82+.18*sin(a*7)+.14*cos(a*13)+.25*Math.pow(.5+.5*sin(19*a+.9),4)+.2*cos(a*4)
        const h=lift*bumps*(1.21-.052*(dx*vx+dz*vz))
        for(let j=0;j<=rows;j++){
          const v=j/rows,r=.23+time*2.52+(.13+.23*v**3)*grow+.07*sin(14*a+v)
          const x=dx*r+vx*time*.15,z=dz*r+vz*time*.15,y=-.08+(h+.14)*v
          pos.setXYZ(i+j*(steps+1),x,y,z)
          if(j===rows&&i!==steps){
            obj.position.set(x,y,z);obj.scale.set(.064*life,.047*life,.055*life)
            obj.rotation.set(0,-a+PI/2,0);obj.updateMatrix();line.setMatrixAt(i,obj.matrix)
          }
        }
      }
      pos.needsUpdate=true;line.instanceMatrix.needsUpdate=true;surf.computeVertexNormals()
      crown.material.opacity=.54*life
    }
    let count=0
    for(const d of seeds){
      const a=time-d.delay
      if(a<=0)continue
      const vertical=d.up*energy,y=.04+a*(vertical-7.2*a)
      if(y<-.02)continue
      const x=cos(d.a),z=sin(d.a),r=d.offset+d.side*a
      obj.position.set(x*r+vx*a*.17,y,z*r+vz*a*.17)
      const velocity=V(d.side*x+vx*.17,vertical-14.4*a,d.side*z+vz*.17)
      obj.scale.set(d.size,d.size*(1+.119*velocity.length()),d.size)
      obj.quaternion.setFromUnitVectors(Y,velocity.normalize());obj.updateMatrix()
      drops.setMatrixAt(count++,obj.matrix)
    }
    drops.count=count;drops.instanceMatrix.needsUpdate=true
  }
}
