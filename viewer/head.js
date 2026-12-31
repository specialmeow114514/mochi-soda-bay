import {expression} from './face'
import {T,PI,TAU,sin,cos,sqrt,group,ball,tube,mesh,bend,box,bake,star,hoop,V,printTex,decal,textTex,palette as P,vinyl,max,min} from './geo'
import {dye,css} from './art'
const black=0x201634
const gold=0xffc438
const rose=0xff92a1
// Tapered, curved locks with a changing cross section. The tip is part of the
// mesh and follows its parent bone in both the reflected and the shadow pass.
export function tuft(g,color,points,width,round=.84,n=17){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p))),v=9
  const geom=new T.TubeGeometry(path,n,1,v,false)
  const a=geom.attributes.position
  for(let i=0;i<=n;i++){
    const u=i/n,b=path.getPointAt(u)
    const w=width*(.043+.957*Math.pow(sin(PI*(.148+.852*u)),.69))*(1.04-.22*u)
    for(let j=0;j<=v;j++){
      const k=i*(v+1)+j
      a.setXYZ(k,b.x+(a.getX(k)-b.x)*w,b.y+(a.getY(k)-b.y)*w*round,b.z+(a.getZ(k)-b.z)*w)
    }
  }
  geom.computeVertexNormals();return mesh(g,geom,color)
}
const outlines=new Map()
export function edgeInk(g,amount=.008,c=0x281936){
  const list=[]
  g.traverse(o=>{if(o.isMesh&&o.material.vertexColors&&o.material.isMeshPhongMaterial&&!o.userData.inked)list.push(o)})
  const id=amount+':'+c
  if(!outlines.has(id))outlines.set(id,new T.ShaderMaterial({
    side:T.BackSide,uniforms:{ink:{value:new T.Color(c)},size:{value:amount}},
    vertexShader:`uniform float size;
      void main(){vec4 mv=modelViewMatrix*vec4(position,1.);
      mv.xyz+=normalize(normalMatrix*normal)*size;
      gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 ink;
      void main(){gl_FragColor=vec4(ink,1.);
      #include <colorspace_fragment>
      }`
  }))
  for(const o of list){
    o.userData.inked=true
    const b=new T.Mesh(o.geometry,outlines.get(id));o.add(b)
  }
}
function daisy(g,skin,color){
  const n=skin===1?13:9
  for(let i=0;i<n;i++){
    const a=i*TAU/n
    ball(g,color,.129*sin(a),.129*cos(a),0,.066,.105,.036,13).rotation.z=-a
  }
  ball(g,gold,0,0,.051,.093,.093,.037,18)
  ball(g,skin===1?P.yellow:P.white,0,0,.067,.074,.074,.044)
  for(const s of [-1,1]){
    box(g,s>0?0x723339:0x49212b,s*.137+.04,-.192,-.052,.185,.218,.072,.033).rotation.z=s*.738
    box(g,s<0?0xffecd4:0x562635,s*.072+.034,-.276,-.04,.12,.301,.041,.017).rotation.z=s*.26
  }
  if(skin===2){
    for(let j=0;j<5;j++)ball(g,gold,-.039,-.215-j*.051,.069,.03,.03,.03,10)
    tube(g,gold,-.039,-.516,.069,.062,.191,14,.03)
  }
}
function jewel(g,scale=1){
  for(let s of [1,-1]){
    const k=s===1?1:.43,x=s===1?0:-.173,y=s===1?0:-.176
    const st=star(g,gold,x,y,.052,.197*k*scale,.037,4);st.scale.y=1.153
    const cut=star(g,P.ice,x,y,.085,.154*k*scale,.026,4);cut.scale.y=1.154
    star(g,P.white,x+.012,y+.008,.121,.059*k,.005,4)
  }
}
function decor(g,skin,hair){
  const badge=group(g,.535,.182,.318)
  if([2,1,3].includes(skin)){badge.position.set(.575,.239,.283);badge.scale.setScalar(skin===3?.89:.955)}
  if(skin===7)badge.position.set(.566,.216,.284)
  badge.rotation.y=.916
  if([2,1,3].includes(skin))daisy(badge,skin,skin===1?0xff9d15:skin===3?0xffb94e:0xff8539)
  if(skin===1||skin===11){
    for(let j=0;j<10;j++){
      ball(g,hair,.463+.029*sin(j*2.85),.273-.079*j,.239+.036*cos(j*2.5),.094,.109,.074,15).rotation.z=(j%2?.62:-.62)
    }
    if(skin===1){
      const glass=group(g,.228,-.023,.507);glass.rotation.y=.367
      hoop(glass,gold,0,0,.04,.143,.013,46,8).rotation.x=0
      for(let j=0;j<10;j++)ball(glass,gold,.138+j*.019,-.177*sin(j*.3),.048-j*.014,.014,.014,.014,9)
    }else{
      box(badge,0xeee8f6,.04,-.39,.033,.19,.137,.055,.025).rotation.z=.35
      box(badge,black,.04,-.39,.067,.121,.076,.041,.008).rotation.z=.35
      const tag=group(g,.31,.181,.442);tag.rotation.y=.48
      for(const j of [-1,1])box(tag,P.white,0,j*.069,.108,.171,.031,.032,.014)
      box(tag,P.white,0,0,.108,.19,.031,.031,.014).rotation.z=-.77
    }
  }
  if(skin===8||skin===9){
    for(let s of [-1,1]){
      ball(badge,0xfceaf9,.079*s,.086,.06,.068,.141,.041).rotation.z=-s*.779
      ball(badge,0xc6fbff,.068*s,-.061,.061,.059,.094,.038).rotation.z=s*.61
    }
    for(let j=0;j<6;j++)ball(badge,0xfff5ed,0,-.096-.056*j,.066,.022,.025,.022,10)
    ball(badge,skin===9?0x53deff:0xff9bd8,0,-.472,.066,.045,.076,.041,15)
    if(skin===9){star(badge,P.lemon,0,0,.112,.099,.024,4);return}
    const eyeglass=group(g,.227,-.025,.508);eyeglass.rotation.y=.361
    hoop(eyeglass,0x8ef6ff,0,0,.041,.143,.012,48,8).rotation.x=0
    box(eyeglass,P.ice,.185,.033,.036,.128,.032,.032,.012)
  }
  if(skin===5){
    for(let i=0;i<4;i++){
      const a=i*PI/2
      hoop(badge,0x906dc0,.062*cos(a),.062*sin(a),.07,.073,.024,22,7).rotation.x=0
    }
    for(let s of [-1,1]){
      bend(badge,0xaa78db,[[s*.023,-.103,.042],[s*.048,-.236,.058]],.024,5)
      tube(badge,0x997ada,s*.048,-.302,.058,.037,.106,9,.019)
    }
  }
  if(skin===7){
    for(const s of [-1,1]){
      ball(g,hair,s*.484,.177,-.117,.19,.193,.182,25)
      hoop(g,dye[skin][2],s*.587,.177,-.058,.109,.025).rotation.y=PI/2
    }
    jewel(badge,1.18)
  }
}
export function head(parent,skin){
  const [hair,shade,tint,fur]=dye[skin]
  const joint=group(parent),g=group(joint)
  // The skull and coat now use a single surface. This joint carries only
  // locks, whisker-side accessories and the expression's local frame.
  // Frame the eyes and leave enough room for cheek volume.
  for(let s of [-1,1]){
    if(skin===5||skin===4){
      const horn=group(g)
      const base=skin===5?0xe4d0ff:0x443452,metal=skin===5?0xb499de:0x262237
      tuft(horn,base,[[s*.335,.231,.022],[s*.479,.536,.04],[s*.452,.732,.054],[s*.296,.858,.068]],.161,1.2)
      for(let j=0;j<3;j++)hoop(horn,metal,s*(.429+.016*j),.468+j*.086,.045,.151-j*.017,.012,24,6).rotation.z=s*j*.09
    }else{
      const ear=group(g,s*.348,.322,-.017)
      ear.rotation.z=-s*.319;ear.rotation.x=-.14
      // The lower side of a tilted beret is over one tucked ear.
      // Both ears fold below the broad brim of the feathered hat.
      if(skin===12||skin===2&&s<0||skin===14&&s>0){
        ear.position.set(s*.294,.26,-.014)
        ear.rotation.z=-s*.48
        ear.scale.set(.83,.366,.78)
      }
      const outline=[.208,.204,.169,.119,.059,.019,.001].map((r,i)=>new T.Vector2(r,[0,.085,.209,.331,.427,.471,.478][i]))
      mesh(ear,new T.LatheGeometry(outline,27),hair).scale.z=.71
      ball(ear,0xffa0a2,0,.213,.083,.125,.199,.05,21).rotation.x=-.194
      for(let j=-1;j<=1;j++)ball(ear,0xfff3e8,j*.053,.152,.12,.054,.107,.033,13).rotation.z=-j*.397
    }
    tuft(g,hair,[[.061*s,.503,.09],[s*.316,.413,.23],[s*.477,.168,.28],[s*.494,-.111,.244],[s*.349,-.216,.281]],.131)
    tuft(g,hair,[[s*.324,.303,.141],[s*.533,.087,.148],[s*.549,-.102,.102],[s*.516,-.229,.189],[s*.394,-.267,.287]],.116)
    tuft(g,hair,[[s*.396,.278,.135],[s*.532,.13,.158],[s*.635,.047,.068],[s*.747,.125,-.007]],.102)
    tuft(g,tint,[[s*.58,-.083,.198],[s*.576,-.14,.211],[s*.54,-.181,.226]],.018,.6,9)
    const lock=[[s*.013,.518,.127],[s*.229,.363,.39],[s*.357,.175,.383],[s*.452,.036,.335],[s*.512,.051,.267]]
    if(skin===8&&s===-1)lock.splice(2,3,[-.307,.145,.473],[-.389,.051,.409],[-.324,-.108,.447])
    tuft(g,hair,lock,skin===8&&s===-1?.154:.133)
    ball(g,tint,.233*s,.372,.5,.069,.021,.016,16).rotation.z=-s*.59
    ball(g,tint,.301*s,.324,.492,.021,.016,.012,12)
  }
  tuft(g,hair,[[0,.518,.137],[-.048,.42,.359],[-.065,.247,.511],[-.02,.082,.558],[.092,.014,.556]],.111,.72)
  tuft(g,tint,[[-.079,.409,.415],[-.092,.334,.527],[-.061,.298,.571]],.023)
  const curl=group(joint,0,.491,.049)
  if(![2,10,11,12,14,15].includes(skin))tuft(curl,hair,[[.037,-.024,-.017],[.125,.111,0],[.076,.235,.095],[-.063,.273,.15],[-.224,.196,.129],[-.211,.118,.111]],.058,.86,24)
  decor(g,skin,hair)
  festival(g,skin,hair,shade,tint)
  const collar=group(g,0,-.364,.124)
  collar.scale.setScalar(.88)
  ball(collar,gold,0,-.057,.274,.082,.079,.039)
  ball(collar,dye[skin][6],0,-.057,.294,.061,.059,.034)
  if(skin===6)prism(collar,0,-.059,.332,.086)
  if([10,15,3,4].includes(skin)){
    for(let j=-4;j<=4;j++)ball(collar,P.white,.317*sin(.32*j),-.025,.302*cos(.32*j),.077,.075,.054,11)
    bow(collar,0,-.067,.372,skin===3?0x512521:0x242644,.89)
  }
  bake(g,true,17);edgeInk(g,.008,shade)
  return {joint,curl,look(mood){this.mood=mood},get ink(){return expression(skin,this.mood)}}
}

function bow(g,x,y,z,color,k=1){
  const b=group(g,x,y,z);b.scale.setScalar(k)
  for(let a of [-1,1]){
    ball(b,color,.096*a,.005,0,.105,.072,.042,16).rotation.z=a*.46
    box(b,color,.055*a,-.107,-.028,.077,.16,.049,.018).rotation.z=a*.377
  }
  ball(b,gold,0,0,.039,.043)
  return b
}
function froth(g){
  for(let j=-6;j<=6;j++){
    const a=j*.202
    ball(g,0xfffafc,.537*sin(a),.543*cos(a),.022,.089,.134,.083,16).rotation.z=-a
    ball(g,0xe6e5ff,.537*sin(a),.532*cos(a),.069,.054,.078,.042,11).rotation.z=-a
  }
  bend(g,0xffffff,Array.from({length:13},(_,i)=>[.532*sin((i-6)*.189),.51*cos((i-6)*.189),.124]),.038,25,9)
}
// The iridescent clip and pendant share the same eight cut facets.
function prism(parent,x,y,z,size){
  const pin=group(parent,x,y,z)
  pin.scale.set(size,size*1.13,size)
  const points=Array.from({length:8},(_,i)=>{
    const a=i*PI/4,r=i%2?.38:1
    return new T.Vector2(-sin(a)*r,cos(a)*r)
  })
  const rim=new T.Shape(points)
  rim.closePath()
  mesh(pin,new T.ExtrudeGeometry(rim,{depth:.065,bevelThickness:.034,bevelSize:.047,bevelSegments:2}),0xffdf9f)
  const glass=[0xfff6ff,0xbcefff,0x9997e0,0xe6d6ff,0xffcbe1,0xbcafff,0x90dcfe,0xfffbea]
  const edge=p=>V(p.x*.884,p.y*.884,.106)
  for(let i=0;i<8;i++){
    const f=new T.BufferGeometry().setFromPoints([V(0,0,.365),edge(points[i]),edge(points[(i+1)%8])])
    f.computeVertexNormals()
    mesh(pin,f,glass[i])
  }
  return pin
}
function festival(g,id,hair,shade,tint){
  const badge=group(g,.527,.253,.332);badge.rotation.y=.76
  if(id===0){
    const flower=group(badge,.034,.007,.023);flower.scale.setScalar(.985)
    daisy(flower,1,0xffb531)
    for(const a of [-1,1]){
      const wing=group(g,a*.535,.046,-.275);wing.rotation.y=a*.27;wing.scale.setScalar(.936)
      for(const b of [-1,1]){
        const fin=group(wing,.179*a,.11*b,0);fin.rotation.z=-a*b*.71
        ball(fin,0xf3ac52,0,0,0,.16,.371,.057,21)
        ball(fin,0x753496,0,0,.012,.131,.332,.057,21)
        ball(fin,0xbc55bc,0,0,.051,.084,.264,.037,16)
        star(fin,0xffdd7c,0,.088,.08,.075,.02,4)
      }
    }
  }
  if(id===2||id===14){
    const cap=group(g,-.127,.49,.058)
    cap.rotation.z=id===2?.207:.368
    if(id===14){cap.position.x=.255;cap.rotation.z=-.369;cap.scale.setScalar(.82)}
    const wool=id===2?0x36283a:0x48437b
    ball(cap,wool,0,.066,0,.583,.228,.471,32)
    hoop(cap,id===2?gold:P.white,0,.018,0,.474,.035,36).scale.z*=1.2
    ball(cap,wool,0,.268,0,.083,.053,.064,14)
    if(id===14){
      const flower=group(badge)
      flower.scale.setScalar(.989);daisy(flower,3,P.white)
      for(let j=0;j<8;j++)ball(badge,P.cream,.182,-.092-j*.043,.091,.028)
      for(const side of [-1,1])for(let j=0;j<9;j++){
        ball(g,hair,side*(.516+.026*sin(j*2.85)),.105-.074*j,.174+.036*cos(j*2.5),.112,.103,.099,16).rotation.z=(j%2?.64:-.64)
      }
    }
  }
  if(id===4){
    for(const s of [-1,1]){
      const frame=group(g,s*.241,-.026,.512);frame.rotation.y=s*.357
      const lens=hoop(frame,black,0,0,.041,.167,.016,48,8);lens.rotation.x=0;lens.scale.y*=.865
      box(frame,black,s*.189,.034,.033,.122,.028,.036,.008)
      ball(frame,0xffefd3,s*.173,.036,.064,.016)
    }
    bend(g,black,[[-.1,-.018,.605],[0,.019,.611],[.1,-.018,.605]],.016,9)
    for(let j=0;j<6;j++)ball(badge,0xf2f0ff,.111*sin(j*PI/3),.11*cos(j*PI/3),.022,.083,.095,.057,16)
    ball(badge,black,0,0,.085,.072)
    star(badge,P.white,0,.005,.138,.042,.008,4)
  }
  if(id===6){
    for(const s of [-1,1]){
      const bun=group(g,s*.568,.189,-.073)
      bun.rotation.y=s*.65
      ball(bun,hair,0,0,0,.196,.203,.174,23)
      for(let j=0;j<6;j++){
        const a=TAU*j/6
        ball(bun,j%2?hair:0x4f445f,.114*cos(a),.122*sin(a),.078,.087,.112,.083,14).rotation.z=a+.48
      }
      tuft(bun,shade,[[0,-.039,0],[s*.093,-.239,-.085],[s*.039,-.434,-.13],[-s*.128,-.506,-.084]],.083)
    }
    // The head rig mirrors X. Keep the clip on the wearer's left.
    const clip=group(g,-.467,.254,.374)
    clip.rotation.y=-.694
    prism(clip,0,.013,.072,.175).rotation.z=.16
    prism(clip,.112,-.119,.095,.07)
    bend(clip,0xfce8c5,[[-.085,-.107,.031],[-.096,-.275,.045],[-.095,-.393,.05]],.009,8)
    ball(clip,0xffedd0,-.096,-.314,.05,.022)
    prism(clip,-.095,-.433,.061,.074)
  }
  if(id===9){
    for(const s of [-1,1]){
      ball(g,hair,s*.564,.013,-.149,.212,.221,.218,23)
      tuft(g,0xff99ca,[[s*.48,.099,-.142],[s*.732,-.03,-.029],[s*.749,-.242,.053],[s*.598,-.265,.18]],.127)
      star(g,0xffd482,s*.678,.297,.158,.1,.023,4)
    }
  }
  if(id===10){
    froth(g)
    const crown=group(g,.028,.534,.182);crown.rotation.z=-.131
    tube(crown,0xf69c23,0,.073,0,.209,.131,32,.239)
    for(let j=0;j<7;j++){
      const a=j*TAU/7,x=.229*sin(a),z=.229*cos(a)
      const tip=group(crown,x,.128,z);tip.rotation.order='YXZ';tip.rotation.y=a;tip.rotation.x=.265
      const h=j===0?.224:.166
      tube(tip,gold,0,h*.44,0,.107,h,8,.008)
      ball(tip,0xffd76d,0,h,0,.038)
      ball(crown,j%2?0xeb4766:0x37c2ff,x*1.079,.087,z*1.079,.037)
    }
    for(const y of [.024,.135])hoop(crown,0xffdc72,0,y,0,y>.1?.235:.213,.022,34)
    bow(badge,0,0,.024,0x183c7f,.83)
    star(badge,P.ice,0,.016,.101,.052,.018,4)
  }
  if(id===12){
    const cap=group(g,-.085,.445,.044);cap.rotation.z=.189
    tube(cap,0xaa2420,0,.143,0,.491,.269,41,.443)
    ball(cap,0xd83631,0,.267,0,.44,.068,.437,32)
    ball(cap,0xd88a2a,0,.031,0,.794,.067,.59,36)
    ball(cap,0xb52228,0,.065,0,.75,.071,.574,36)
    hoop(cap,gold,0,.169,0,.471,.022)
    const feather=group(cap,-.337,.192,.196)
    tuft(feather,P.white,[[0,0,0],[-.169,.194,0],[-.44,.283,0],[-.733,.199,0]],.132)
    bend(feather,gold,[[.029,-.063,.119],[-.14,.136,.121],[-.428,.284,.069]],.015)
    star(badge,gold,.036,.001,.111,.181,.042,4)
    ball(badge,P.red,.036,.001,.168,.068)
  }
  if(id===13){
    for(const s of [-1,1]){
      const bun=group(g,s*.483,.318,-.13)
      ball(bun,hair,0,0,0,.247,.264,.242,26)
      hoop(bun,P.ice,s*.068,.02,.069,.219,.052,28).rotation.z=1.12*s
      tuft(bun,0x63bbff,[[0,0,-.09],[s*.258,-.163,-.11],[s*.309,-.58,-.109],[s*.17,-.806,.045]],.212)
    }
    hoop(badge,0x4becff,0,0,.067,.128,.046,34).rotation.x=0
    ball(badge,0x6d43e8,0,0,.055,.094,.094,.047)
  }
  if(id===15){
    froth(g)
    const jewel=group(badge,.036,.038,.072)
    const tri=new T.Shape()
    tri.moveTo(-.157,-.082);tri.lineTo(.157,-.082);tri.lineTo(0,.164);tri.closePath()
    mesh(jewel,new T.ExtrudeGeometry(tri,{depth:.034,bevelSize:.014,bevelThickness:.015,bevelSegments:2}),0x1d203a)
    bend(jewel,0xffeedc,[[-.148,-.08,.048],[0,.159,.048],[.148,-.08,.048]],.011,12)
    ;[0xf44068,0xf8a333,0xffdd29,0x6ae399,0x56adff,0x944fff].forEach((v,j)=>{
      box(jewel,v,.237,.069-j*.021,.02,.322,.026,.029,.01).rotation.z=.313-.037*j
    })
    bend(jewel,P.ice,[[-.209,-.031,.061],[.018,.02,.061],[.13,.036,.06]],.009)
    bow(badge,0,-.229,.061,0x272845,.92)
    for(let j=0;j<4;j++)ball(badge,0xf7da9e,.03,-.303-j*.041,.086,.017)
    star(badge,P.white,.03,-.511,.066,.062,.019,4)
  }
}
