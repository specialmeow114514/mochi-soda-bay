// All graphics here are original paths and local system text.
import {dye,css} from '../viewer/art'
const TAU=Math.PI*2
const fill=(c,col,edge,w)=>{
  c.fillStyle=col;c.fill()
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
export function ellipse(c,col,x,y,a,b=a,edge=null,w=3,angle=0){
  c.beginPath();c.ellipse(x,y,a,b,angle,0,TAU);fill(c,col,edge,w)
}
function path(c,col,d,outline,w=5){
  const p=new Path2D(d)
  if(col){c.fillStyle=col;c.fill(p)}
  if(outline){c.lineWidth=w;c.strokeStyle=outline;c.stroke(p)}
}
export function grad(c,a,b,...colors){
  const g=c.createLinearGradient(0,a,0,b)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
export function sparkle(c,x,y,r,col='#fff8bf'){
  c.save();c.translate(x,y);c.scale(r,r)
  path(c,col,'M0 -1 Q.1 -.1 .84 0 Q.1 .12 0 1 Q-.14 .12 -.84 0 Q-.14 -.1 0 -1')
  c.restore()
}
const ink='#301d51'
export function kitten(c,i,stretch=0,step=0,wet=false,hero=false,upright=false){
  const [hair,shadow,shine,fur,,,coat]=dye[i].map(css)
  const cream=grad(c,-28,43,'#fffef8',fur,'#e3bee3')
  const cap=grad(c,-84,26,shine,hair,shadow)
  const bow=hero?'#04d9ce':coat
  c.save()
  c.lineJoin='round';c.lineCap='round'
  const d=stretch
  if(!wet){
    c.save();c.translate(-d,0)
    c.save();c.translate(-54,17);c.rotate(.09*Math.sin(step))
    path(c,cap,'M-10 8 Q-95 12 -103 -37 Q-106 -68 -81 -65 C-58 -65 -85 -31 -52 -24 Q-7 -19 6 -14 Z',ink,6)
    path(c,shine,'M-91 -22 Q-72 -24 -71 -33 C-75 -50 -72 -58 -85 -59 Q-110 -60 -91 -22')
    path(c,null,'M-93 -44 Q-91 -53 -86 -53','#fff7d5',4)
    c.restore()
    c.save();c.translate(-50,26);c.rotate(-.35+.5*Math.sin(step))
    ellipse(c,cream,-24,0,36,15,ink,6)
    c.restore();c.restore()
    ellipse(c,cream,63,42,36,13,ink,6,-.28)
    ellipse(c,cream,-9-d/2,10,78+d/2,37,ink,6)
    c.save();c.translate(-d,0)
    path(c,hair,'M-83 6 Q-79 -22 -41 -23 C-32 -10 -38 -5 -48 -5 C-62 -5 -62 20 -83 6')
    ellipse(c,cream,-57,36,32,14,ink,5,.22+.5*Math.sin(step+.7))
    path(c,null,'M-73 39l-3 6 M-62 41l-2 6','#dcb0b1',3)
    c.restore()
    path(c,bow,'M20 -22 C-15 -53 -28 -64 -56 -57 L-51 -48 L-68 -38 Q-8 -42 15 5Z',ink,5)
    path(c,null,'M-40 -47Q-16 -46 3 -29','#fff8ce',3)
    ellipse(c,bow,14,9,17,38,ink,5,-.36)
    ellipse(c,'#ffce4d',25,39,12,12,ink,4)
  }
  c.translate(70,wet?13:-10)
  if(upright)c.rotate(Math.PI/2)
  const head='M-55 -25 Q-68 -54 -59 -74 Q-55 -82 -23 -57 Q2 -65 24 -57 Q50 -78 58 -72 Q66 -65 56 -36 Q73 -16 65 10 Q63 17 70 20 L59 24 Q47 48 1 48 Q-37 48 -56 30 L-68 27 L-63 16 Q-74 -3 -55 -25Z'
  path(c,cap,head,ink,6)
  path(c,'#ffb3ae','M-51 -62 L-34 -49 L-51 -36 Z M35 -50 L52 -63 L50 -40 Z',shadow,3)
  path(c,cream,'M-48 -1 Q-29 -34 7 -29 Q57 -31 61 1 Q56 40 8 43 Q-32 44 -49 24 L-56 22 Q-48 17 -48 -1')
  path(c,cap,'M-53 -13 Q-46 -59 8 -57 Q49 -55 57 -21 Q51 -12 38 -18 Q34 -9 15 -14 Q23 -22 19 -30 Q11 -7 -13 -12 Q-5 -18 -7 -27 Q-16 -10 -32 -9 L-34 -16 Q-40 0 -52 4',shadow,3)
  path(c,null,'M-29 -41 Q-20 -47 -7 -45 M1 -46 L8 -45','#fff3de',5)
  for(const s of [-1,1]){
    const x=8+s*24
    ellipse(c,'#ffafb0',8+s*36,17,11,6)
    if(!hero&&s<0&&i%2||hero&&s===1||wet){
      c.save();c.translate(x,4);c.scale(s,1)
      path(c,null,wet?'M-8 -6 L8 9 M-8 9 L8 -6':'M8 -6 L-7 0 L10 6',ink,5);c.restore()
    }else{
      ellipse(c,ink,x,3,9,13)
      ellipse(c,'#ffb967',x+1,8,5,4)
      ellipse(c,'#fff',x-3,-3,3.6)
    }
  }
  path(c,'#ff6788','M-2 15 Q2 20 8 14 Q14 20 20 15 Q15 32 8 32 Q1 31 -2 15',ink,3.2)
  if(hero){
    c.save();c.translate(-44,-23)
    for(let n=0;n<5;n++){c.rotate(TAU/5);ellipse(c,'#fffbdf',0,-10,7,10,ink,2.6)}
    ellipse(c,'#ffc434',0,0,7,7,ink,3);c.restore()
  }else if(i%3===1)sparkle(c,-43,-19,17)
  if(!wet){
    c.translate(-3,52);c.rotate(-.08-.44*Math.sin(step))
    ellipse(c,cream,17,1,34,14,ink,5)
    path(c,null,'M27 2l7 2 M26 9l6 1','#dcb0b1',3)
  }
  c.restore()
}

export function sky(canvas){
  const w=canvas.width=2048,h=canvas.height=1152,c=canvas.getContext('2d')
  let n=4312
  const rand=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
  c.fillStyle=grad(c,0,h,'#211758','#6340aa','#ec83ba','#4551a1','#302473')
  c.fillRect(0,0,w,h)
  for(let j=0;j<300;j++){
    const x=w*rand(),y=rand()*660
    if(j%11===0)sparkle(c,x,y,4+rand()*8)
    else ellipse(c,'#fff6dbaa',x,y,rand()*2.3)
  }
  const moon=c.createRadialGradient(406,311,20,406,311,320)
  moon.addColorStop(0,'#ffdf9faa');moon.addColorStop(1,'#ffb49b00')
  ellipse(c,moon,406,311,330);ellipse(c,'#fff4bc',406,311,136)
  for(const [x,y,r,col] of [[1076,245,169,'#97fffa'],[162,448,131,'#ffa4ca'],[1860,385,220,'#ffda91'],[792,312,87,'#ffc994']]){
    c.save();c.translate(x,y);c.lineCap='round'
    c.shadowColor=col;c.shadowBlur=7
    for(let k=0;k<38;k++){
      c.rotate(TAU/38)
      const d=r*(.5+rand()*.5)
      c.strokeStyle=col+'96';c.lineWidth=2+rand()*3;c.beginPath();c.moveTo(.27*d,0);c.lineTo(d*.81,0);c.stroke()
      ellipse(c,col,d,0,3);ellipse(c,col,d*.89,0,1.6)
    }
    c.restore()
  }
  for(let layer=0;layer<2;layer++){
    for(let x=-40;x<w;){
      const height=rand()*170+55-layer*56,width=27+rand()*83
      c.fillStyle=layer?'#382379':'#5b3d98';c.fillRect(x,800-height,width,height)
      if(rand()>.75)c.fillRect(x+width/2,740-height,4,60)
      for(let y=812-height;y<790;y+=21)for(let z=x+9;z<x+width-8;z+=13){
        if(rand()>.4){c.fillStyle=rand()>.5?'#ffbf8cad':'#93eff074';c.fillRect(z,y,6,10)}
      }
      x+=width+2
    }
  }
  c.fillStyle=grad(c,782,h,'#28badd','#1671b4','#2a2566')
  c.fillRect(0,782,w,370)
  for(let i=0;i<720;i++){
    c.fillStyle=i%3?'#c3ffff55':'#ffd39883'
    c.fillRect(rand()*w,rand()*370+782,rand()*63,rand()*4)
  }
}
export function logo(canvas){
  const c=canvas.getContext('2d')
  canvas.width=1600;canvas.height=1340
  c.scale(2,2);c.lineJoin='round';c.lineCap='round'
  c.save();c.translate(384,149);c.rotate(-.094);c.transform(1,0,-.12,1,0,0)
  for(const s of [-1,1]){
    c.save();c.scale(s,1)
    c.beginPath();c.moveTo(169,64);c.lineTo(299,-95);c.strokeStyle=ink;c.lineWidth=13;c.stroke()
    for(let j=0;j<4;j++)for(let k=0;k<3;k++){
      c.fillStyle=(k+j)%2?'#fff8f1':ink
      c.fillRect(252+j*22, k*21-96,23,22)
    }
    c.restore()
  }
  c.textAlign='center';c.textBaseline='middle';c.font='1000 127px "Microsoft YaHei",sans-serif'
  const title='麻薯向前冲'
  for(const [offset,border,color] of [[12,36,ink],[0,34,ink],[0,22,'#fff2d4'],[0,14,'#472056'],[6,3,'#db4657'],[0,0,null]]){
    for(const [i,char] of [...title].entries()){
      c.save();c.translate((i-2)*122,offset+Math.abs(i-2)*4);c.rotate((i-2)*.045)
      if(border){c.strokeStyle=color;c.lineWidth=border;c.strokeText(char,0,0)}
      c.fillStyle=color??grad(c,-45,54,'#fffbe8','#ffed9a','#ffae39');c.fillText(char,0,0)
      c.restore()
    }
  }
  c.restore()
  c.save();c.translate(386,262);c.rotate(-.078)
  path(c,'#ff5275','M-245 -22 L245 -22 L223 6 L244 41 L-244 41 L-222 6Z',ink,7)
  c.textAlign='center';c.textBaseline='middle'
  c.font='1000 34px "Microsoft YaHei",sans-serif'
  c.fillStyle='#fffbee';c.fillText('苏 打 湾  ·  跨 年 赛',0,8)
  for(let x of [-185,185])sparkle(c,x,9,15)
  c.restore()
  for(const [x,y,r,rot,col] of [[172,435,18,-.5,'#54f9ff'],[636,553,39,.9,'#76ecff'],[77,444,13,-.4,'white'],[664,393,26,1,'#fff5ac'],[101,564,31,-1,'#87f7ff']]){
    ellipse(c,col,x,y,r*.56,r,null,0,rot)
  }
  for(const [x,y,s,i,a] of [[196,394,.7,5,-.16],[600,342,.72,10,.21],[398,479,1.65,2,-.12]]){
    c.save();c.translate(x,y);c.scale(s,s);c.rotate(a)
    kitten(c,i,0,.7,false,i===2)
    c.restore()
  }
  c.save();c.translate(373,598);c.rotate(-.091)
  path(c,'#35c3f7','M-300 9 Q-340 -47 -270 -30 Q-230 -26 -188 -9 Q-184 -59 -113 -10 C44 -17 173 -36 208 -9 Q286 -53 250 -8 Q344 -48 292 20 Q170 61 -152 47 Q-266 38 -300 9Z',ink,6)
  path(c,'#c7ffff','M-284 -1 Q-316 -40 -263 -21 L-160 9 Q-178 -45 -123 -2 Q80 -5 201 -1 Q268 -42 236 6 Q327 -37 273 11 Q26 32 -284 -1')
  c.restore()
  for(let [x,y,r] of [[122,300,27],[711,485,23],[396,323,13],[247,46,24],[679,217,18],[328,629,13]])sparkle(c,x,y,r)
}
