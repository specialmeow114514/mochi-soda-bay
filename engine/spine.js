'use strict';
const {fixed}=require('./precise');
// Long mochi, with x measured from its centre of mass along the spine.
// Each station is a separate sphere. The final station is the curled tail.
const BODY=[
  {part:'head',u:1.12,h:.564,r:.495},
  {part:'chest',u:.57,h:.443,r:.398},
  {part:'belly',u:0,h:.397,r:.342},
  {part:'hip',u:-.53,h:.412,r:.35},
  {part:'rump',u:-1.02,h:.434,r:.364},
  {part:'tail',u:-1.46,h:.657,r:.242}
];
// Up to 96 cm extra on each side. Keep the head and tip rigid while
// extending the waist. Four bridge spheres keep a roller from slipping
// between two adjacent body stations as their joint separation grows.
const LINKS=BODY.slice(0,4).map((a,i)=>{
  const b=BODY[i+1];
  return {part:i===2?'hip':i===3?'rump':b.part,u:(a.u+b.u)*.5,h:(a.h+b.h)*.5,r:Math.min(a.r,b.r)*.97};
});
// Two intermediate contacts per interval keep the extended waist continuous.
const DENSE=BODY.slice(0,4).flatMap((a,i)=>[1/3,2/3].map(t=>{
  const b=BODY[i+1];
  return {...LINKS[i],u:a.u*(1-t)+b.u*t,h:a.h*(1-t)+b.h*t};
}));
const EXTRA=BODY.concat(DENSE).sort((a,b)=>b.u-a.u);
const LONG=BODY.concat(LINKS).sort((a,b)=>b.u-a.u);
const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
function lengthAt(x,scale=1){
  let a=0;
  for(let j=1;j<=4;j++){
    const q=clip((x-j*216)/5.75,0,1);
    a+=.24*q*q*(3-2*q);
  }
  return a*scale+1.6585*(scale-1);
}
function along(m,u){
  // C1 transition into the non-stretching neck and rump.
  const q=clip(u/1.01,-1,1);
  return u+q*(1.5-.5*q*q)*(m.extend||0);
}
// Centreline modes are shared by joint measurements and the continuous
// surface. No springs live in the render loop or depend on frame rate.
function spineOffset(m,u){
  const w=clip(u/1.12,-1.25,1.1),q=clip(u/1.08,-1,1);
  const belly=1-q*q,curve=m.bend*w*w;
  return {y:(m.arch||0)*belly-(m.squash||0)*(.17+.11*belly),
    z:curve+(m.wave||0)*q*belly*2.59+(u<-1.05?(u+1.05)*m.flick:0)};
}
function spinePoint(m,u,h){
  const s=fixed.sin(m.yaw),c=fixed.cos(m.yaw),d=along(m,u)*fixed.cos(m.pitch);
  const off=spineOffset(m,u),bend=off.z;
  return {x:m.x+c*d-s*bend,y:m.y+h+off.y+along(m,u)*fixed.sin(m.pitch),z:m.z+s*d+c*bend};
}
function jointFrame(g){
  return {yaw:g.yaw,pitch:g.pitch,bend:g.bend,flick:g.flick,turn:g.turn,nod:g.nod,curve:g.curve,roll:g.roll,spin:g.spin,arch:g.arch,heave:g.heave,wave:g.wave,whip:g.whip,squash:g.squash,pulse:g.pulse};
}
function articulate(m,dt,brace){
  const grounded=m.foot>=0,f=m.rule?.softness||1,damper=Math.sqrt(f);
  const grip=m.stun>0?.12:grounded?(brace?1.37:1):.56;
  const goal=fixed.atan2(m.vz+.22*m.kz,Math.abs(m.vx)+3.1)*.79;
  const goalPitch=grounded?0:clip(m.vy*.034,-.43,.295)/(1+.49*(m.extend||0));
  m.turn+=((goal-m.yaw)*73*grip-m.turn*(3.1+10*grip))*dt;
  m.nod+=((goalPitch-m.pitch)*96*grip-m.nod*(2.1+11.5*grip))*dt;
  m.curve+=(-m.bend*118/f-m.curve*12/damper-m.turn*2.94*damper)*dt;
  m.spin+=(-m.roll*61*grip-m.spin*(2+9*grip))*dt;
  m.yaw=clip(m.yaw+m.turn*dt,-1.81,1.81);
  m.pitch=clip(m.pitch+m.nod*dt,-1.22,1.22);
  if(grounded)m.pitch*=fixed.exp(-dt*32);
  m.bend=clip(m.bend+m.curve*dt,-.385*damper,.385*damper);
  m.roll=clip(m.roll+m.spin*dt,-1.68,1.68);
  // Three damped modes. The vertical arch follows the footfall phase,
  // the side wave lags yaw, and local compression rebounds after impact.
  const rate=clip(fixed.hypot(m.vx,m.vz)*.17,0,1),long=1+.34*m.extend;
  const arch=grounded?(.049*fixed.sin(m.phase+.22)*rate-.017):(-.07+.008*m.vy);
  const flat=grounded?(brace?.125:.011+.018*fixed.sin(m.phase*2)*rate):-.025;
  m.heave+=dt*((arch*f-m.arch)*289/(long*f)-12.1*m.heave/damper);
  m.arch=clip(m.arch+m.heave*dt,-.139,.17);
  m.whip+=dt*(.94*m.turn+3.46*m.lean-111*m.wave/(long*f)-8.2*m.whip/damper);
  m.wave=clip(m.wave+dt*m.whip,-.204*damper,.204*damper);
  m.pulse+=dt*((flat*f-m.squash)*474/f-15.85*m.pulse/damper);
  m.squash=clip(m.squash+m.pulse*dt,-.099*damper,.29*damper);
  m.flick+=dt*9*(clip(m.turn*.128+.23*fixed.sin(m.t*10),-.96,.96)-m.flick);
}
// Resolve the first penetration. Front-to-back order makes a reported rear
// hit exclusive: all forward volumes were clear at the time of the impact.
function contact(m,k,b){
  const dx=b.bx-b.ax,dz=b.bz-b.az;
  let head;
  const parts=m.extend>.94?EXTRA:m.extend>.025?LONG:BODY;
  for(let i=0;i<parts.length;i++){
    const def=parts[i],p=spinePoint(m,def.u,def.h);
    if(!i)head=p;
    const q=clip(((p.x-b.ax)*dx+(p.z-b.az)*dz)/(dx*dx+dz*dz||1),0,1);
    const x=b.ax+q*dx,z=b.az+q*dz,ax=p.x-x,az=p.z-z,ay=p.y-b.y,r=k.r+def.r;
    if(ax*ax+az*az+ay*ay>r*r)continue;
    const l=Math.sqrt(ax*ax+az*az)||1;
    const f=k.r/r;
    return {part:def.part,u:along(m,def.u),rear:def.u<0,cleared:head.x-BODY[0].r>x+k.r,
      cx:x+ax*f,cy:b.y+ay*f,cz:z+az*f,q,nx:ax/l,nz:az/l};
  }
}
function torque(g,c){
  const lever=clip(c.u,-1.23-.5*g.extend,1.23+.5*g.extend),transverse=g.kz*fixed.cos(g.yaw)-g.kx*fixed.sin(g.yaw);
  g.turn=clip(g.turn*.24+transverse*lever*1.07,-11,11);
  g.nod=clip(g.nod*.24+g.vy*lever*1.18,-8.8,8.8);
  g.curve=clip(g.curve*.3+transverse*(Math.abs(lever)-.61)*1.52,-7,7);
  g.spin=clip(g.spin*.3+transverse*.62,-9,9);
  g.whip=clip(g.whip-.38*transverse*lever,-3.35,3.35);
  g.heave=clip(g.heave+(Math.abs(lever)>.62?-1.64:1.92),-2.45,2.45);
  g.pulse=clip(g.pulse+.27*fixed.hypot(g.kx,g.kz,g.vy),0,4.65);
}
module.exports={BODY,LINKS,DENSE,LONG,along,lengthAt,spineOffset,spinePoint,jointFrame,articulate,contact,torque};
