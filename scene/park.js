import {T,mesh,box,ball,bend,tube,hoop,segment,star,group,bake,decal,textTex,printTex,logoPath,shade,rng,PI,TAU,cos,sin,sqrt,abs,max,min,exp,smooth,palette as P,digit,font,V} from '../viewer/geo'
import {city} from '../viewer/city'
import {shores} from './shores'
import {GOAL} from '../engine/course'
const seaGreen=0x12be99
function sky(scene,rand){
  const dome=mesh(scene,new T.SphereGeometry(260,36,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{dusk:{value:0},night:{value:0},time:{value:0}},
    vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;
    uniform float night,dusk,time;
    void main(){
      vec3 eye=normalize(dir);
      float h=max(eye.y,0.);
      vec3 color=mix(vec3(.58,.931,1.),vec3(.042,.639,1.),smoothstep(0.,.25,h));
      color=mix(color,vec3(.013,.226,.815),smoothstep(.154,.72,h));
      float sun=max(0.,dot(eye,normalize(vec3(-.8,.47,-.35))));
      color+=vec3(1.,.847,.61)*(.24*pow(sun,18.)+.65*pow(sun,198.));
      vec3 late=mix(vec3(1.,.563,.286),vec3(.71,.217,.478),smoothstep(-.08,.29,h));
      late=mix(late,vec3(.15,.138,.54),smoothstep(.17,.52,h));
      late+=vec3(1.1,.65,.29)*pow(max(0.,dot(eye,normalize(vec3(.6,.17,-.59)))),32.);
      color=mix(color,late,dusk);
      if(night>.0001){
        vec3 evening=mix(vec3(.169,.173,.485),vec3(.012,.015,.134),smoothstep(-.04,.35,h));
        float phi=atan(eye.x,eye.z),rays=0.;
        for(int n=0;n<3;n++){
          float f=float(n),q=phi*3.+time*.09+f*1.83;
          float strip=(h-.209-.084*f)-(.087*sin(q)+.057*sin(1.7*q+.3*time));
          float glow=exp(-abs(strip)*(strip>0.?9.:34.));
          float bright=.658+.22*sin(17.*q+.3*time)+.12*sin(53.*q);
          evening+=mix(vec3(.037,.61,.496),vec3(.465,.062,.68),.5+.5*sin(q))*glow*bright*.46;
        }
        vec2 grid=vec2(phi*58.,h*78.);
        vec2 cell=floor(grid);
        float seed=fract(72.3213*sin(dot(cell,vec2(1.468,24.73))));
        float tiny=1.-smoothstep(.018,.128,length(fract(grid)-.5));
        evening+=vec3(.86,.96,1.)*tiny*step(.909,seed)*smoothstep(0.,.12,h)*(.6+.36*sin(3.*time+seed*460.));
        color=mix(color,evening,night);
      }
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
  }))
  dome.castShadow=false;dome.renderOrder=-6
  const clouds=group(scene)
  const cloudMat=new T.ShaderMaterial({uniforms:{dusk:dome.material.uniforms.dusk,night:dome.material.uniforms.night},vertexShader:`
    varying vec3 rgb;
    void main(){
      vec3 n=normalize(mat3(modelMatrix)*normal);
      float lam=dot(n,normalize(vec3(-.46,.9,.45)));
      rgb=mix(vec3(.62,.843,.978),vec3(1.04,1.015,.983),smoothstep(-.64,.56,lam));
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,fragmentShader:`
    varying vec3 rgb;
    uniform float night,dusk;
    void main(){gl_FragColor=vec4(rgb*mix(mix(vec3(1.),vec3(1.,.59,.47),dusk),vec3(.136,.167,.44),night),1.);
    #include <colorspace_fragment>
    }`})
  const form=new T.InstancedMesh(new T.SphereGeometry(1,19,12),cloudMat,480),obj=new T.Object3D()
  clouds.add(form)
  const start=.25
  let cnt=0
  for(let i=0;i<41;i++){
    const a=start+i*TAU/41,y=rand()**2*23+5
    const x=cos(a)*104,z=sin(a)*104,sz=.46+rand()*.91
    for(let j=0;j<10;j++){
      let off=(rand()-.5)*22,R=(1.2+rand()*5.1)*(1-abs(off)*.04)
      obj.position.set(x+off*sin(a),y+rand()*2.4,z-off*cos(a))
      obj.scale.set(R*1.48*sz,(j===9?.32:1)*R*sz,R*1.32*sz)
      obj.updateMatrix();form.setMatrixAt(cnt++,obj.matrix)
    }
  }
  form.count=cnt;form.frustumCulled=false
  return (t,x,cam)=>{
    dome.position.copy(cam.position)
    clouds.position.set(cam.position.x-9.6*sin(cam.position.x*.013)+sin(t*.041)*4,1,0)
    const u=dome.material.uniforms
    u.dusk.value=.79;u.night.value=.98-.176*sin(x*.00425)**2;u.time.value=t
  }
}
function islet(scene,x,z,r,rand){
  const g=group(scene,x,0,z)
  ball(g,0xffdc88,0,-.21,0,r,r*.157,r*.72,26)
  ball(g,0x71c963,0,.16,0,r*.841,r*.147,r*.61,24)
  for(let i=0;i<21;i++){
    const a=rand()*TAU,radius=rand()*.57+.28,v=.51+rand()*.98
    ball(g,[0x1baf82,0x57c95a,0x189e77,0x91d554][i%4],r*radius*cos(a),r*.11,r*.53*radius*sin(a),v,v*(1+rand()),v,11)
  }
  for(let j=0;j<3;j++)palm(g,(rand()-.5)*r,0,(rand()-.5)*r*.65,3.1+rand()*4.52,rand)
  bake(g,false,8)
}
function palm(g,x,y,z,h,rand){
  const o=group(g,x,y,z);o.rotation.y=rand()*TAU;o.scale.setScalar(h*.2)
  const dx=rand()*.69+.04
  for(let i=0;i<9;i++){
    const f=i/9,l=(i+1)/9
    segment(o,i%2?0xb9733b:0xc67e41,[f*f*dx,5*f,0],[l*l*dx,5*l+.025,0],.215-.071*f,9,.186-.054*f)
  }
  const head=group(o,dx,5)
  for(let j=0;j<11;j++){
    const v=group(head);v.rotation.y=TAU*j/11
    v.rotation.z=.093+(j%2)*.48
    const length=1.92+rand()*1.15
    const geo=new T.PlaneGeometry(1,1,8,2),pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i)+.5,w=pos.getY(i)*2,s=sin(u*PI)
      pos.setXYZ(i,u*length,s*.631-u*u*.78-.176*abs(w)*s,w*s*.614)
    }
    geo.computeVertexNormals()
    mesh(v,geo,[0x15ad64,0x67cc3a,0x2ac977,0x82da4a][j%4])
    const back=geo.clone();back.scale(1,-1,1)
    const inv=back.index.array
    for(let i=0;i<inv.length;i+=3){const a=inv[i];inv[i]=inv[i+1];inv[i+1]=a}
    back.scale(1,-1,1);back.computeVertexNormals()
    mesh(v,back,0x18a36b)
  }
  for(let i=0;i<3;i++)ball(head,0xff9e30,.25*cos(TAU*i/3),-.15,.25*sin(TAU*i/3),.23,.255,.23,10)
}
function lighthouse(scene,x,z){
  const g=group(scene,x,0,z)
  tube(g,P.navy,0,1,0,2.53,2,20,2.17)
  for(let i=0;i<5;i++)tube(g,i%2?P.red:P.white,0,3+i*2,0,2.18-.17*i,2.01,28,2.01-.17*i)
  tube(g,P.navy,0,12.17,0,1.97,.441,30)
  tube(g,0x9cedff,0,13.42,0,1.17,2.15,20)
  for(let i=0;i<8;i++)tube(g,P.red,cos(i*PI/4)*1.16,13.41,sin(i*PI/4)*1.16,.076,2.08,8)
  tube(g,P.red,0,15,0,1.92,1.64,26,.24)
  ball(g,P.yellow,0,15.84,0,.269)
  for(let i=0;i<3;i++)box(g,P.navy,0,4+i*2.8,2-i*.23,.553,1.05,.186,.08,1)
  bake(g,false)
}
function balloon(scene,x,y,z,color,rand){
  const g=group(scene,x,y,z)
  const panels=14
  for(let i=0;i<panels;i++){
    const a=i*TAU/panels
    const geo=new T.SphereGeometry(1,4,19,a,TAU/panels+.001)
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const t=pos.getY(i),rad=3.55*(1+.21*t)
      pos.setXYZ(i,pos.getX(i)*rad,t*4.13,pos.getZ(i)*rad)
    }
    mesh(g,geo,i%2?color:P.white)
  }
  tube(g,color,0,-4.17,0,.885,.972,20,1.17)
  for(let i of [-1,1])for(let j of [-1,1])segment(g,P.navy,[i*.574,-4.42,j*.574],[i*.69,-5.51,j*.69],.043,7)
  box(g,P.gold,0,-6.02,0,1.66,1.18,1.66,.16)
  bake(g,false,9);const phase=rand()*TAU
  return (t)=>{g.position.y=y+.52*sin(t*.7+phase);g.rotation.z=.082*sin(t*.52+phase)}
}
function sailboat(scene,x,z,col,sz=1){
  const g=group(scene,x,0,z)
  g.scale.setScalar(sz)
  ball(g,P.white,0,0,0,2.04,.67,.889)
  box(g,P.navy,0,.45,0,3.3,.196,1.39,.07)
  tube(g,P.gold,0,2.66,0,.073,4.67,10)
  for(let i of [-1,1]){
    const shape=new T.Shape();shape.moveTo(.12*i,.916);shape.lineTo(i*1.9,.941);shape.lineTo(i*.12,4.48+(i<0?.4:-.36));shape.closePath()
    mesh(g,new T.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:false}),i<0?col:P.white)
  }
  bake(g,false)
  return t=>{g.rotation.z=.079*sin(t*1.45+x);g.position.y=sin(t*1.76+x)*.14}
}
function beachBall(scene,x,z,col,R){
  const root=group(scene,x,0,z)
  for(let i=0;i<8;i++)mesh(root,new T.SphereGeometry(R,5,19,i*PI/4,PI/4+.001),i%2?P.white:[col,P.yellow,P.aqua,P.red][i/2])
  ball(root,col,0,R*.942,0,R*.337,R*.098,R*.337)
  bake(root,false)
  return t=>{root.position.y=R*.3+.096*sin(t*3+x);root.rotation.set(.34+sin(t+x)*.18,t*.3+.2,x*.31)}
}
function duckFloat(scene,x,z,sz,turn){
  const g=group(scene,x,0,z);g.scale.setScalar(sz);g.rotation.y=turn
  hoop(g,P.yellow,0,.44,0,1.43,.641,48,14)
  hoop(g,P.coral,0,.45,0,1.436,.655,48,8).scale.z*=.31
  ball(g,P.yellow,0,1.668,1.16,1.036,1.072,.97,32)
  ball(g,P.coral,0,1.459,2.033,.642,.213,.52,23)
  ball(g,P.gold,0,1.293,2.003,.55,.117,.46,23)
  for(const side of [-1,1]){
    ball(g,P.navy,side*.453,1.84,1.99,.102,.141,.094)
    ball(g,P.white,side*.47,1.889,2.079,.033)
    ball(g,P.pink,side*.699,1.62,1.88,.13,.08,.051)
    ball(g,P.lemon,side*1.69,.771,0,.46,.386,.94,20).rotation.x=.18
  }
  tube(g,P.blue,0,2.618,1.16,.634,.098)
  ball(g,P.blue,0,2.676,1.18,.524,.333,.519)
  tube(g,P.yellow,0,2.93,1.18,.125,.183)
  bake(g,false)
  return t=>{g.position.y=.086*sin(t*2+x);g.rotation.z=sin(t*1.6+z)*.043}
}
function stands(scene,x,z,rand,i){
  const groupRoot=group(scene,x,0,z);if(z>0)groupRoot.rotation.y=PI
  const g=group(groupRoot),col=[P.pink,P.blue,P.coral,P.violet][i%4],crowd=group(groupRoot)
  const baseWidth=15
  box(g,P.navy,0,.431,0,baseWidth,1.5,4.74,.38)
  box(g,P.white,0,1,0,baseWidth+.32,.5,5.03,.16)
  for(let row=0;row<3;row++){
    const y=1.257+row*.804,z=1.481-row*1.34
    box(g,i%2?P.ice:P.yellow,0,y,z,14.89,.87,1.28,.134)
    for(let j=0;j<15;j++){
      const x=j*.974-6.867
      const c=[0xffcf6a,0xff9bbb,0xb6f6ea,0xfbfcf2,0x91d9ff,0xffead1][Math.floor(rand()*6)]
      const o=group(crowd,x,y+.84+(rand()-.5)*.16,z)
      o.rotation.z=(rand()-.5)*.42
      ball(o,c,0,0,0,.403,.419,.404,11)
      for(let k of [-1,1]){
        ball(o,P.navy,k*.138,.003,.385,.037,.059,.034,8)
        if(rand()<.6)ball(o,c,k*.368,.17,.148,.088,.221,.126,9).rotation.z=-k*.61
      }
      if(rand()<.4){
        tube(o,col,0,.266,0,.432,.071,11)
        ball(o,col,0,.309,0,.291,.228,.291,11)
      }else if(rand()<.65)for(const s of [-1,1])tube(o,c,s*.194,.376,0,.125,.239,8,.023)
    }
  }
  for(let j=0;j<3;j++)tube(g,P.white,j*7.22-7.22,3.4,-1.81,.099,6.45,10)
  for(let j=0;j<12;j++){
    const c=j%2?col:P.white
    box(g,c,j*1.335-7.342,5.94,-.52,1.344,.211,4.97,.077,1).rotation.x=.177
    box(g,c,j*1.335-7.342,5.411,1.84,1.344,.42,.189,.085,1)
    ball(g,c,j*1.335-7.342,5.196,1.84,.676,.238,.091,12)
  }
  box(g,col,0,1.11,2.445,14.62,1.07,.28,.12)
  const slogan=['S P L A S H   !','M O C H I   D A S H','S O D A   B A Y','G O   !   G O   !'][i%4]
  decal(g,textTex(slogan,'#ffffec','','normal',digit,9),0,1.12,2.594,6.411,.914)
  for(const dir of [-1,1]){
    const mark=star(g,P.yellow,dir*5.402,1.09,2.6,.37)
    mark.rotation.z=-.25
  }
  bake(g,false,19);bake(crowd,false,15)
  return (t,xCam)=>{crowd.position.y=.08+.08*sin(t*8.14+x);groupRoot.visible=abs(xCam-x)<69}
}
function flags(scene,x,z,w,angle=0){
  const g=group(scene,x,.44,z)
  g.rotation.y=angle
  for(const s of [-1,1]){
    tube(g,P.blue,s*w/2,2.251,0,.066,5.51,10)
    ball(g,P.yellow,s*w/2,5,0,.136)
    tube(g,P.white,s*w/2,.036,0,.39,.371,12)
  }
  const cord=u=>[w*(u-.5),4.91-1.735*sin(u*PI),0]
  const pts=Array.from({length:22},(_,j)=>cord(j/21))
  bend(g,P.navy,pts,.023,32,5)
  const n=Math.floor(w/1.122)
  for(let j=0;j<n;j++){
    const [x,y]=cord((j+.5)/n)
    const shape=new T.Shape();shape.moveTo(-.434,0);shape.lineTo(0,-.76);shape.lineTo(.434,0);shape.closePath()
    const flag=mesh(g,new T.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:false}),[P.red,P.yellow,P.aqua,P.white,P.blue][j%5],x,y)
    flag.rotation.z=-Math.atan(1.735*PI*cos((j+.5)/n*PI)/w)
    flag.rotation.x=.21+.15*cos(j*3.51)
  }
  bake(g,false,11)
}
function slide(scene,x,z,color){
  const g=group(scene,x,0,z)
  const pts=[]
  for(let i=0;i<=55;i++){
    const a=i/55*TAU*1.4
    pts.push([cos(a)*6.66,10.4-i*.14,sin(a)*3.9])
  }
  pts.push([-6.83,1.27,6.06],[-8.8,.25,7.17])
  bend(g,color,pts,.68,142,13)
  for(let i=0;i<49;i+=6){
    const [x,y,z]=pts[i]
    tube(g,P.white,x,y*.5,z,.21,y,8)
    ball(g,P.blue,x,y,z,.74,.71,.73,11)
  }
  bake(g,false)
}
export function park(scene){
  const rand=rng(1791),updates=[sky(scene,rand),city(scene)]
  scene.background=new T.Color(0xb1ecff)
  scene.fog=new T.FogExp2(0xbdedff,.0182)
  for(let side of [-1]){
    const islands=group(scene)
    for(let i=-8;i<120;i++){
      const x=10*i+rand()*3,z=side*(46+rand()*34),h=2.71+rand()**1.43*(x>560?30.6:17.6)
      ball(islands,(x<420?[0x26b98b,0x35c3a3,0x129d87]:[0x6565ad,0x3c70bb,0x3e348c])[Math.abs(i%3)],x,-1,z,8.4+rand()*7,h,14,17)
      ball(islands,x<422?0x75cf6c:0x558ccc,x+5,-3,z-side*6,12,4+rand()*6,8,16)
    }
    bake(islands,false,6)
    for(let i=0;i<8;i++)islet(scene,-32+i*29,side*(23+rand()*9),7+rand()*4.91,rand)
    for(let i=0;i<6;i++)updates.push(stands(scene,i*31+7+(side>0?9:0),side*(15.2+rand()*2.9),rand,i+(side>0?1:0)))
    for(let i=0;i<6;i++){
      const x=-8+i*31+(side>0?9:0)
      flags(scene,x,side*(13.41+rand()*1.81),13.79)
    }
    const rope=group(scene)
    for(let j=0;j<75;j++){
      const x=-5+j*2.25,z=side*11.9
      const mark=j%5===0
      ball(rope,mark?P.coral:j%2?P.lemon:P.white,x,.057,z,mark?.214:.15,mark?.267:.129,mark?.214:.15,10)
    }
    segment(rope,P.blue,[-5,.063,side*11.9],[162,.063,side*11.9],.029,6);bake(rope,false)
    for(let j=0;j<6;j++){
      const x=-12.5+j*30.9+(side>0?9:0)
      if(j%2===0)updates.push(duckFloat(scene,x,side*18.2,1.625,side>0?-2.67:.42))
      else updates.push(sailboat(scene,x,side*19.52,[P.red,P.yellow,P.aqua][j%3],1.31))
      updates.push(balloon(scene,x-12,10+rand()*9,side*(32+rand()*17),[P.coral,P.yellow,P.pink,P.blue][j%4],rand))
      updates.push(beachBall(scene,x+5.7,side*(10.65+rand()*1.28),P.coral,.71))
      updates.push(beachBall(scene,x+7.5,side*11.56,P.violet,.44))
    }
  }
  islet(scene,-23,-19,7,rand);lighthouse(scene,-23,-19)
  islet(scene,GOAL+34,17,8,rand);lighthouse(scene,GOAL+35,17)
  islet(scene,-48,10,16,rand);islet(scene,GOAL+29,-13,10,rand)
  slide(scene,16,-27,P.pink);slide(scene,79,-23,P.yellow)
  slide(scene,158,-27,P.yellow)
  lighthouse(scene,56,-28);lighthouse(scene,119,-26)
  updates.push(duckFloat(scene,GOAL+22,-5,1.91,-1.49))
  updates.push(balloon(scene,GOAL+35,12,-5,P.aqua,rand))
  updates.push(shores(scene,{stands,flags,islet,balloon,sailboat,beachBall,duckFloat,slide,lighthouse}))
  const day=new T.Color(0xbdedff),late=new T.Color(0xffbdac),night=new T.Color(0x6362b6)
  return (t,x,cam,s)=>{
    scene.fog.color.copy(night).lerp(late,.12*sin(x*.00425)**2)
    scene.fog.density=.0138
    for(const f of updates)f(t,x,cam,s)
  }
}
