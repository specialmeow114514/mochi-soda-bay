'use strict';
const {fixed}=require('./precise');
const {GOAL,contact:C,clamp,rnd,pads,deck,edge,obstacle}=require('./course');
const {BODY,LINKS,DENSE,spinePoint,along,contact}=require('./spine');
const {abs,min,max,sqrt}=Math;
const {hypot}=fixed;
const full=BODY.concat(DENSE),medium=BODY.concat(LINKS);
const parts=g=>g.extend>.94?full:g.extend>.025?medium:BODY;
const ready=g=>!g.done&&!g.wet&&g.shieldEnd<=g.sub&&g.y>0&&g.best<GOAL;
function grid(n,stream){
  // Shuffle the sorted physical seats, never the input file enumeration.
  const q=Array.from({length:n},(_,i)=>i);
  let j=0;
  for(let i=n-1;i>0;i--){
    const cut=256-256%(i+1);
    let v;
    do{v=stream?.[j++]??0;}while(v>=cut);
    const b=v%(i+1);
    [q[b],q[i]]=[q[i],q[b]];
  }
  return q;
}
function volumes(g){
  return parts(g).map(d=>({...spinePoint(g,d.u,d.h),r:d.r,u:along(g,d.u),part:d.part}));
}
// Test all body stations but apply only one manifold per pair per step.
// An extended torso must not multiply either the impulse or the score.
function manifold(a,b){
  if(abs(a.y-b.y)>2.95||abs(a.x-b.x)>3.97+a.extend+b.extend||abs(a.z-b.z)>4.35+a.extend+b.extend)return;
  const A=a.probes??=volumes(a),B=b.probes??=volumes(b);
  let qa,qb,depth=0,ratio=0,r=0;
  for(const x of A)for(const y of B){
    const dx=x.x-y.x,R=x.r+y.r;
    if(abs(dx)>=R)continue;
    const dz=x.z-y.z,dy=x.y-y.y;
    const d2=dx*dx+dz*dz+dy*dy;
    if(d2>=R*R)continue;
    const distance=sqrt(d2),d=R-distance;
    if(d>depth){depth=d;qa=x;qb=y;ratio=distance;r=R;}
  }
  if(!qa)return;
  const dx=qa.x-qb.x,dz=qa.z-qb.z,dy=qa.y-qb.y;
  let nx=dx/(ratio||1),nz=dz/(ratio||1),ny=dy/(ratio||1);
  if(ratio<.00001){nx=0;ny=0;nz=a.grid>b.grid?1:-1;}
  // A perfectly axial head-to-tail queue slips to one side instead of
  // pinning the whole field behind a stopped runner.
  if(abs(nx)>.87&&abs(nz)<.29){
    const drift=a.z-b.z;
    nz=(abs(drift)>.036?Math.sign(drift):a.grid>b.grid?1:-1)*.29;
    nx=Math.sign(nx)*sqrt(max(0,1-nz*nz-ny*ny));
  }
  const wa=a.turn*qa.u,wb=b.turn*qb.u;
  const dvx=a.vx+a.kx+a.rideX-b.vx-b.kx-b.rideX-wa*fixed.sin(a.yaw)+wb*fixed.sin(b.yaw);
  const dvz=a.vz+a.kz+a.ride-b.vz-b.kz-b.ride+wa*fixed.cos(a.yaw)-wb*fixed.cos(b.yaw);
  const up=clamp(a.vy-b.vy,-6,6);
  const approach=clamp(-(nx*dvx+nz*dvz+ny*up),0,12);
  const s=qa.r/r;
  return {qa,qb,nx,ny,nz,approach,depth,cx:rnd(qa.x-dx*s),cy:rnd(qa.y-dy*s),cz:rnd(qa.z-dz*s)};
}
function reset(g){
  g.probes=null;g.cx=0;g.cz=0;g.ix=0;g.iz=0;g.iy=0;g.twist=0;g.force=0;g.touching=[];
}
function solve(crew,emit){
  if(crew.length<2){if(crew.length)crew[0].touching=[];return;}
  for(const g of crew)reset(g);
  // Jacobi accumulation: no writes to physical state until all pairs have
  // been measured. A single canonical sum order avoids rounding drift.
  for(let i=0;i<crew.length;i++){
    const a=crew[i];if(!ready(a))continue;
    for(let j=i+1;j<crew.length;j++){
      const b=crew[j];if(!ready(b))continue;
      const c=manifold(a,b);if(!c)continue;
      const {qa,qb,nx,ny,nz,approach,depth,cx,cy,cz}=c;
      const free=g=>g.actual[3]&&g.foot>=0?.64:1;
      const ma=free(a),mb=free(b),w=1/(ma+mb);
      const f=a.rule.softness;
      const enter=g=>g.shieldEnd>0?clamp(.27+(g.sub-g.shieldEnd)*.04,.27,1):1;
      const power=min(enter(a),enter(b));
      const skin=max(0,depth-C.softContact*f);
      const corr=min(.094,skin*.39/sqrt(f))*w*power;
      const impulse=min(C.maxImpulse,((1+C.restitution/f)*approach+min(1.16,skin*7/f))*w)*power;
      const previous=a.contacts[b.seat],delay=previous?a.sub-previous.last:9999;
      const retry=previous?a.sub-previous.event:9999;
      const mark=(approach>.58||depth>.063)&&(retry>=26&&delay>=7||retry>=61&&approach>2.75);
      a.contacts[b.seat]={last:a.sub,event:mark?a.sub:previous?.event??-9999};
      function push(g,peer,q,r,dir,mass){
        const kick=impulse*dir*mass,dx=nx*kick,dz=nz*kick;
        g.touching.push(peer.seat);
        g.cx+=nx*corr*mass*dir;g.cz+=nz*corr*mass*dir;
        g.ix+=dx;g.iz+=dz;
        g.iy+=ny*kick*.32;
        const torque=q.u*(dz*fixed.cos(g.yaw)-dx*fixed.sin(g.yaw));
        g.twist+=clamp(torque,-3.8,3.8);
        g.force=max(g.force,abs(kick));
        if(!mark)return;
        g.clashes++;
        emit(g,'clash',{other:peer.seat,part:q.part,otherPart:r.part,first:delay>=7,
          cx,cy,cz,nx:rnd(nx*dir),nz:rnd(nz*dir),dx:rnd(dx),dz:rnd(dz),
          speed:rnd(approach),impulse:rnd(impulse)});
      }
      push(a,b,qa,qb,1,ma);push(b,a,qb,qa,-1,mb);
    }
  }
  for(const g of crew){
    g.probes=null;
    if(!g.touching.length)continue;
    const k=min(1,.116/(hypot(g.cx,g.cz)||1e-9));
    g.x+=k*g.cx;g.z+=k*g.cz;
    g.kx=clamp(g.kx+clamp(g.ix,-7.2,7.2),-11.4,11.4);
    g.kz=clamp(g.kz+clamp(g.iz,-7.2,7.2),-13.6,13.6);
    if(g.foot<0)g.vy+=clamp(g.iy,-1.63,1.02);
    g.turn=clamp(g.turn+.46*g.twist,-9.9,9.9);
    g.curve=clamp(g.curve-.24*g.twist,-6,6);
    g.whip=clamp(g.whip+.14*g.iz,-3.18,3.18);
    g.spin=clamp(g.spin+.42*g.iz,-8.6,8.6);
    g.pulse=clamp(g.pulse+.24*g.force,0,6.6);
    if(g.force>1.15){
      g.wobble=max(g.wobble,min(.85,g.force*.138));
      g.lean=(Math.sign(g.iz)||Math.sign(g.ix)||1)*g.wobble;
    }
    if(g.foot>=0&&edge(pads[g.foot],g.x,g.z,g.t)<-.045){
      g.foot=-1;g.contact=0;g.off=.01;g.vz+=g.ride*.38;g.kx+=g.rideX*.38;g.ride=0;g.rideX=0;
    }
  }
}
// Keep physical support separate from scoring. Even a brief legal landing
// is recorded. A fly-over and a brush with the side of a pad never qualify.
function remember(g){
  const p=pads[g.foot],d=deck(p,g.t,g.x,g.z,g.cracks[p.id]);
  const prev=g.anchors.at(-1);
  if(prev?.id!==p.id)g.anchors.push({id:p.id});
  const row=g.anchors.at(-1);
  row.x=clamp(g.x,p.a,p.b);row.z=g.z;row.rel=g.z-d.z;row.t=g.t;
  if(g.anchors.length>90)g.anchors.splice(1,g.anchors.length-90);
}
function returnPlace(g,crew){
  const anchor=g.anchors.slice().reverse();
  let skipped='';
  for(const a of anchor){
    const p=pads[a.id],d=deck(p,g.t,a.x,a.z,g.cracks[a.id]);
    if(!d.solid||p.life&&anchor.length>1){skipped='ice';continue;}
    const last=pads.find(q=>q.a>=p.b-.001),jump=last&&last.a>p.b+.08;
    const room=jump?min(p.launch?1.93:p.surge>1?1.88:p.spin||p.amp?1.63:1.37,(p.b-p.a)*.48):.32;
    const near=g.x>=p.a&&g.x<=p.b&&abs(g.z-d.z)<p.width*.5+1.9;
    // A toe can touch just inside a lip for a single 10 ms substep.
    // Clamp it slightly inboard, but never credit this correction.
    const maxX=clamp(min(a.x,g.x),p.a+.26,p.b-room);
    const location=p.spin?d.z+a.rel*.19:p.amp?d.z+a.rel*.50:near?g.z:d.z+a.rel;
    const reason=skipped||(p.amp&&abs(d.z-(a.z-a.rel))>.21?'drift':near?'same':g.x<p.a?'back':'gap');
    let best=Infinity,point;
    const nearby=g.map.hazards.filter(h=>abs(h.x-maxX)<(h.length||h.travel||h.arm||0)+7.45).map(h=>[h,obstacle(h,g.t)]);
    // Search back along the *same* board for room. Blocking cats cannot
    // invalidate a spawn. A short shield handles a fully occupied island.
    for(const shift of [0,.49,1.02,1.64,2.3,3.05,3.79,4.58,5.45,6.28]){
      const x=maxX-shift;
      if(x<p.a+.14)break;
      const u=p.round?(x-(p.a+p.b)*.5)/p.axisX:0;
      const cap=p.width*.5*sqrt(max(0,1-u*u));
      if(cap<.47)continue;
      const margin=min(cap*.71,p.spin||p.amp?1.36:.86);
      const z0=clamp(location,d.z-cap+margin,d.z+cap-margin);
      for(const delta of [0,1.13,-1.13,2.26,-2.26,3.39,-3.39,4.52,-4.52,5.65,-5.65,6.78,-6.78,7.91,-7.91,9.04,-9.04,10.17,-10.17]){
        const z=z0+delta;
        if(abs(z-d.z)>cap-margin+.001||edge(p,x,z,g.t)<.115)continue;
        let cost=shift*1.43+abs(delta)*.74;
        for(const b of crew)if(b!==g&&!b.wet&&!b.done&&abs(x-b.x)<3.29+g.extend+b.extend&&abs(z-b.z)<1.09&&abs(d.y-b.y)<1.1)cost+=6;
        if(cost>=best)continue;
        const pose={x,y:d.y,z,extend:g.extend,yaw:0,pitch:0,bend:0,flick:0};
        for(const [h,b] of nearby)if(contact(pose,h,b))cost+=20;
        if(cost<best){best=cost;point={x,z,p,near,reason,anchorX:a.x,anchorTime:a.t,back:shift};}
        if(!best)return point;
      }
      if(best<shift*1.43+.2)break;
    }
    if(point)return point;
  }
  const p=pads[g.anchors[0].id],d=deck(p,g.t);
  return {x:g.origin,z:d.z,p,near:false,reason:'origin',anchorX:g.origin,anchorTime:0,back:0};
}
module.exports={solve,grid,remember,returnPlace};
