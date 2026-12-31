'use strict';
const {fixed}=require('./precise');
const {grid,solve,remember,returnPlace}=require('./pack');
const {contact:C,HZ,SUB,LIMIT,GOAL,G,JUMP,SPEED,SIDE,stages,stageAt,pads,hazards,fans,clamp,rnd,deck,edge,obstacle,gust}=require('./course');
const {mapFor,RULES}=require('./rules');
const {BODY,LINKS,DENSE,lengthAt,along,spinePoint,jointFrame,articulate,contact,torque}=require('./spine');
const DT=1/(HZ*SUB),PUSH=.045;
const towards=(v,target,step)=>v+clamp(target-v,-step,step);
const zero=()=>[0,0,false,false];
function command(m){
  if(!Array.isArray(m)||m.length!==4||!Number.isFinite(m[0])||!Number.isFinite(m[1])||
     typeof m[2]!=='boolean'||typeof m[3]!=='boolean')throw Error('动作应含 run、side 两个有限数字及 jump、brace 两个布尔值');
  return [rnd(clamp(m[0],-1,1),1000),rnd(clamp(m[1],-1,1),1000),m[2],m[3]];
}
const surface=(g,p,t=g.t)=>deck(p,t,g.x,g.z,g.cracks[p.id]);
function windAt(x,z,t){
  let w=0;
  for(const k of fans)if(x>k.a&&x<k.b)w+=gust(k,t,x,z);
  return w;
}
// Stage starts are explicitly marked as training. An official run always
// begins on pad zero and visits every zone in a single uninterrupted take.
function start(plan=[],film=false,from=0,seat=1,slot=0,pack=[seat-1]){
  if(!Number.isInteger(from)||from<0||from>=stages.length)throw Error('起跑关卡应为 1 到 '+stages.length);
  const rule=plan.rule??RULES[0],map=mapFor(rule);
  const x=stages[from].spawn,p=pads.find(p=>p.a<=x&&p.b>=x),d=deck(p,0);
  const g={
    seat,grid:slot,pack,creditAfter:null,anchors:[],boat:null,wet:false,expires:0,shieldEnd:0,falls:0,respawns:0,clashes:0,contacts:{},touching:[],
    tick:0,sub:0,t:0,x,y:d.y,z:d.z+slot*C.gridSpacing,vx:0,vy:0,vz:0,kx:0,kz:0,ride:0,rideX:0,
    from,rule,map,origin:x,cracks:{},extend:lengthAt(x,rule.lengthScale),
    arch:0,heave:0,wave:0,whip:0,squash:0,pulse:0,
    yaw:0,pitch:0,bend:0,flick:0,turn:0,nod:0,curve:0,roll:0,spin:0,rear:0,
    foot:p.id,contact:.2,off:0,wobble:0,lean:0,stun:0,phase:0,
    best:x,bestTick:0,stage:from,done:'',events:[],commands:[],frames:film?[]:null,
    last:zero(),actual:zero(),freeze:0,late:0,cool:0,next:0,plan,risks:[],
    feedbackStart:0,hits:0,slips:0,saves:0,steady:0,worst:0,prevHit:-1
  };
  if(from){
    while(plan[g.next]&&plan[g.next].at<stages[from].at)g.next++;
    const q=surface(g,p);
    g.rideX=q.surge;g.ride=q.flow+q.vz;
  }
  remember(g);
  filmFrame(g);
  return g;
}
function lineup(plan,roster,film=false,from=0){
  if(!roster.length||roster.length>16||new Set(roster.map(w=>w.skin)).size!==roster.length)throw Error('同一轮需要 1 至 16 个不同席号');
  if(new Set(roster.map(w=>w.name)).size!==roster.length)throw Error('同一轮选手重名');
  if(from&&roster.length!==1)throw Error('选关限单人练习');
  const pack=roster.map(w=>w.skin).sort((a,b)=>a-b),order=grid(pack.length,plan.grid);
  const cracks={};
  return pack.map((i,j)=>{
    const g=start(plan,film,from,i+1,order[j]-(pack.length-1)/2,pack);
    g.cracks=cracks;
    return g;
  });
}
const on=g=>g.foot>=0;
function event(g,type,extra={}){
  const e={type,t:rnd(g.t),x:rnd(g.x),z:rnd(g.z),y:rnd(g.y),...extra};
  g.events.push(e);
  return e;
}
function filmFrame(g){
  if(g.frames)g.frames.push(currentPose(g));
}
function currentPose(g){
  return {
    rescue:raftState(g),wet:g.wet,shield:Math.max(0,g.shieldEnd-g.sub)*DT,respawnIn:g.wet?(g.expires-g.sub)*DT:0,
    falls:g.falls,clashes:g.clashes,respawns:g.respawns,
    x:g.x,y:g.y,z:g.z,extend:g.extend,vx:g.vx+g.kx+g.rideX,vy:g.vy,vz:g.vz+g.kz+g.ride,
    ...jointFrame(g),rear:g.rear,tilt:g.lean,wobble:g.wobble,foot:g.foot,rideX:g.rideX,rideZ:g.ride,phase:g.phase,stun:g.stun,
    brace:+g.actual[3],best:g.best,saves:g.saves,hits:g.hits,slips:g.slips
  };
}
function canJump(g){return !g.wet&&g.stun<=0&&(on(g)||g.off<=.115||g.boat?.aboard===true)&&g.late===0;}
function status(g){
  return {seat:g.seat,rescue:raftState(g),wet:g.wet,shield:rnd(Math.max(0,g.shieldEnd-g.sub)*DT),respawnIn:g.wet?rnd(Math.max(0,g.expires-g.sub)*DT):0};
}
function peer(g){
  return {...status(g),x:rnd(g.x),y:rnd(g.y),z:rnd(g.z),vx:rnd(g.vx+g.kx+g.rideX),vy:rnd(g.vy),vz:rnd(g.vz+g.kz+g.ride),
    foot:g.foot,yaw:rnd(g.yaw),pitch:rnd(g.pitch),length:rnd(3.317+2*g.extend),
    body:BODY.map(def=>{const p=spinePoint(g,def.u,def.h);return {part:def.part,x:rnd(p.x),y:rnd(p.y),z:rnd(p.z),r:def.r};})};
}
function observe(g,crew=[g],snapshots,compact=false){
  const {pads,hazards,jumpSpeed}=g.map,p=pads[g.foot];
  const sphere=def=>{const p=spinePoint(g,def.u,def.h);return {part:def.part,x:rnd(p.x),y:rnd(p.y),z:rnd(p.z),r:def.r};};
  return {tick:g.tick,t:rnd(g.t),rule:g.rule,best:rnd(g.best),stage:stageAt(g.x),from:g.from,
    others:compact?[]:crew.filter(b=>b!==g&&!b.done&&Math.abs(g.x-b.x)<=C.range).map(b=>snapshots?.get(b)??peer(b)),
    me:{...status(g),creditAfter:g.creditAfter==null?null:rnd(g.creditAfter),falls:g.falls,respawns:g.respawns,clashes:g.clashes,touching:g.touching.slice(),x:rnd(g.x),y:rnd(g.y),z:rnd(g.z),vx:rnd(g.vx+g.kx+g.rideX),vy:rnd(g.vy),vz:rnd(g.vz+g.kz+g.ride),
      extend:rnd(g.extend),length:rnd(3.317+2*g.extend),wind:rnd(windAt(g.x,g.z,g.t)),
      rideX:rnd(g.rideX),jumpSpeed:p?.launch||jumpSpeed,rideY:p?rnd(surface(g,p).vy):0,
      pushX:rnd(g.kx),pushZ:rnd(g.kz),rideZ:rnd(g.ride),wobble:rnd(g.wobble),lean:rnd(g.lean),stun:rnd(g.stun),
      foot:g.foot,canJump:canJump(g),edge:p?rnd(edge(p,g.x,g.z,g.t)):null,late:g.late,freeze:g.freeze},
    ...(compact?{}:{joints:Object.fromEntries(Object.entries(jointFrame(g)).map(([k,v])=>[k,rnd(v)])),
    body:BODY.map(sphere),links:g.extend>.94?DENSE.map(sphere):g.extend>.025?LINKS.map(sphere):[],
    last:g.last.slice(),actual:g.actual.slice(),
    pads:pads.filter(p=>p.b>=g.x-3&&p.a<=g.x+16).map(p=>{
      const {z,vz,flow,y,vy,surge,solid,remaining}=surface(g,p);
      return {id:p.id,z:rnd(z),vz:rnd(vz),flow:rnd(flow),y:rnd(y),vy:rnd(vy),surge:rnd(surge),solid,remaining:remaining===null?null:rnd(remaining),cracked:g.cracks[p.id]??null};
    }),
    fans:fans.filter(k=>k.b>=g.x-3&&k.a<=g.x+16).map(k=>({id:k.id,az:rnd(gust(k,g.t,g.x,g.z))})),
    }),
    hazards:hazards.filter(k=>Math.abs(k.x-g.x)<=14).map(k=>{
      const s=obstacle(k,g.t);
      return {id:k.id,ax:rnd(s.ax),az:rnd(s.az),bx:rnd(s.bx),bz:rnd(s.bz),y:rnd(s.y),vx:rnd(s.vx),vz:rnd(s.vz),vy:rnd(s.vy)};
    }),
    feedback:compact?[]:g.events.slice(g.feedbackStart).map(e=>({...e}))
  };
}
function risk(g,e,sign){
  // Several knocks before the runner regains control are one recovery.
  const last=g.risks.pop();
  g.risks.push({e,sign,corrected:false,margin:last?.margin??10,from:g.x,stable:0,
    chain:(last?.chain||0)+1,first:last?.first??e.t,hit:e.type==='hit'||!!last?.hit});
}
function slip(g,input,out){
  const d=g.plan[g.next];
  if(!d||g.x<d.at||g.stun>0)return;
  let kind=d.kind;
  if(g.x>=d.end)kind='skid';
  if((kind==='veer'||kind==='late')&&!(out[2]&&canJump(g)))return;
  if(kind==='land'&&(!on(g)||g.contact>.085))return;
  if((kind==='skid'||kind==='freeze')&&(!on(g)||Math.abs(g.vx)<1.4))return;
  g.next++;g.slips++;
  const sign=d.sign,level=d.strength;
  let kick=0,wait=0;
  if(kind==='late'){
    wait=g.late=d.wait;
    out[2]=false;
    kick=sign*(.9+level*1.7);
  }else if(kind==='freeze'){
    wait=d.span;g.freeze=wait-1;
    out[0]=g.actual[0]*.6;out[1]=g.actual[1];out[2]=false;out[3]=false;
    kick=sign*(2.6+2.5*level);
  }else if(kind==='veer'){
    kick=sign*(2.95+2.1*level);
    out[1]=clamp(out[1]+sign*(.37+.45*level),-1,1);
    g.kx-=.37+level*.63;
  }else{
    kick=sign*((kind==='land'?4.2:3.75)+2.58*level);
    out[1]=sign;
    if(kind==='land')g.kx+=1.3;
  }
  g.kz+=kick;
  g.wobble=Math.max(g.wobble,.64+.33*level);
  g.lean=sign*g.wobble;
  const e=event(g,'slip',{kind,kick:rnd(kick),wait,request:input.slice(),applied:out.map(v=>typeof v==='number'?rnd(v):v)});
  risk(g,e,sign);
}
function begin(g,input){
  if(g.boat){
    g.last=input;g.actual=input.slice();
    if(input[2]&&canJump(g)){
      g.boat.aboard=false;g.vy=g.map.jumpSpeed;
      event(g,'jump',{rescue:true});
    }else g.actual[2]=false;
    return;
  }
  const out=input.slice(),controlled=g.stun<=0&&g.freeze<=0;
  if(g.late>0){g.late--;out[2]=g.late===0;}
  if(g.freeze>0){
    g.freeze--;out[0]=g.actual[0];out[1]=g.actual[1];out[2]=false;out[3]=false;
  }else if(g.stun<=0)slip(g,input,out);
  if(g.stun>0){out[0]=0;out[1]=0;out[2]=false;out[3]=false;}
  if(out[2]&&canJump(g)){
    // A deliberate takeoff while supported proves the landing even if the
    // player sprang off faster than the normal contact threshold.
    if(on(g))credit(g);
    const board=g.map.pads[g.foot],launch=board?.launch;
    if(board?.year===2026)event(g,'leap',{id:board.id});
    g.vy=launch||g.map.jumpSpeed;
    g.foot=-1;g.contact=0;g.off=1;
    g.vz+=g.ride*.38;g.ride=0;
    g.kx+=g.rideX*.38;g.rideX=0;
    event(g,'jump',launch?{launch}:{});
  }else out[2]=false;
  g.last=input;g.actual=out;
  // A locked previous command and a brake with no surface underfoot
  // cannot earn an active recovery.
  for(const a of g.risks)if(g.t>a.e.t+.001&&controlled&&((out[3]&&on(g))||out[1]*a.sign<-.18))a.corrected=true;
}
function ground(g,y0,oldFoot){
  let found=-1;
  if(g.vy<=0){
    for(const p of pads){
      if(p.a>g.x+PUSH)break;
      if(g.x>p.b+PUSH)continue;
      const d=surface(g,p);
      if(!d.solid)continue;
      if(oldFoot!==p.id&&(y0<(p.lift?surface(g,p,g.t-DT).y:d.y)-1e-6||g.y>d.y+1e-6))continue;
      if(edge(p,g.x,g.z,g.t)>=-PUSH){found=p.id;break;}
    }
  }
  g.foot=found;
  if(found<0){
    if(oldFoot>=0){g.off=0;g.vz+=g.ride*.38;g.kx+=g.rideX*.38;}
    g.off+=DT;g.contact=0;g.ride=0;g.rideX=0;
    return;
  }
  const p=pads[found],d=surface(g,p);
  if(oldFoot<0){
    const impact=d.vy-g.vy;
    if(p.year===2027)event(g,'shore',{id:p.id});
    if(impact>1.1)event(g,'land',{id:found,speed:rnd(impact),edge:rnd(edge(p,g.x,g.z,g.t))});
    if(impact>1.1){
      g.pulse=clamp(g.pulse+.61*impact,0,7.85);
      g.heave=clamp(g.heave+.195*impact,-2.3,2.67);
    }
    g.kx*=.87;g.kz*=.82;
  }
  g.y=d.y;g.vy=0;g.off=0;g.contact+=DT;
  remember(g);
  if(p.life&&g.cracks[found]==null){
    g.cracks[found]=rnd(g.t);
    g.crackNow=found;
  }
  g.ride=d.vz+d.flow;g.rideX=d.surge;
}
// A foot can still take a late jump just off the lip. Below that window
// the runner meets the soft side wall and is kept out of the pontoon.
function collideSides(g){
  if(on(g)||g.off<=.115||g.vy>0)return;
  for(const p of pads){
    if(p.a>g.x+.68)break;
    if(g.x>p.b+.68)continue;
    const d=surface(g,p);
    if(!d.solid||g.y>=d.y-.045)continue;
    const x=g.x-(p.a+p.b)/2,z=g.z-d.z;
    const w=(p.b-p.a)/2,h=p.width/2;
    const radius=clamp((d.y-g.y)*.61,.075,.566);
    let nx,nz,depth;
    if(p.round){
      const u=x/w,v=z/h,len=fixed.hypot(u,v)||1e-6;
      const d=fixed.hypot(u/w,v/h)||1e-6;
      nx=u/w/d;nz=v/h/d;depth=radius+(1-len)*Math.min(w,h);
    }else{
      const dx=x-clamp(x,-w,w),dz=z-clamp(z,-h,h);
      const len=fixed.hypot(dx,dz);
      if(len>.000001){nx=dx/len;nz=dz/len;depth=radius-len;}
      else if(w-Math.abs(x)<h-Math.abs(z)){nx=x>0?1:-1;nz=0;depth=w+radius-Math.abs(x);}
      else{nz=z>0?1:-1;nx=0;depth=h+radius-Math.abs(z);}
    }
    if(depth<=0)continue;
    g.x+=nx*depth;g.z+=nz*depth;
    const inward=-nx*(g.vx+g.kx)-nz*(g.vz+g.kz-d.vz);
    if(inward>.00001){
      const power=inward*1.36;
      g.kx+=nx*power;g.kz+=nz*power;
      if(inward>1.45&&(!g.bump||g.t-g.bump>.21)){
        g.bump=g.t;
        event(g,'bump',{id:p.id,nx:rnd(nx),nz:rnd(nz),speed:rnd(inward)});
      }
    }
  }
}
// The airborne spine can rotate freely over water. When the head or
// haunch is about to meet a solid deck, project the pitch onto the allowed
// interval and absorb angular momentum at that end. Only feet can earn
// progress. A forepaw brushing an edge cannot grant an extra jump.
function supportSpine(g){
  if(on(g)||Math.abs(g.pitch)<.005||g.y>5.48)return;
  const front=g.pitch<0,def=BODY[front?0:4];
  const pt=spinePoint(g,def.u,def.h),arm=along(g,def.u);
  for(const p of pads){
    if(p.a>pt.x+def.r)break;
    if(pt.x>p.b+def.r)continue;
    const d=surface(g,p);
    if(!d.solid||d.y>g.y+.18)continue;
    const gap=Math.max(0,-edge(p,pt.x,pt.z,g.t));
    if(gap>=def.r)continue;
    const depth=d.y+Math.sqrt(def.r*def.r-gap*gap)-pt.y;
    if(depth<=0)continue;
    const limit=fixed.asin(clamp(fixed.sin(g.pitch)+depth/arm,-1,1));
    const delta=front?clamp(limit-g.pitch,0,-g.pitch):clamp(limit-g.pitch,-g.pitch,0);
    if(!delta)continue;
    g.pitch+=delta;
    // At the support point the relative normal speed, rather than
    // angular speed alone, determines the remaining angular impulse.
    const rate=clamp((d.vy-g.vy)/(arm*Math.max(.38,fixed.cos(g.pitch))),-6,6);
    if((g.nod-rate)*delta<0)g.nod=rate+.096*(rate-g.nod);
    break;
  }
}
function strike(g){
  if(g.cool>0)return;
  for(const k of g.map.hazards){
    if(Math.abs(g.x-k.x)>(k.length||k.travel||(k.kind==='rope'?k.arm:0))+k.r+1.96+g.extend)continue;
    const b=obstacle(k,g.t);
    if(k.kind==='pop'&&b.y+k.r<k.base+.035)continue;
    const c=contact(g,k,b);
    if(!c)continue;
    const {nx,nz}=c,body=k.kind==='bar'?c.q:1;
    const vx=b.vx*body,vz=b.vz*body;
    const incoming=clamp((vx-g.vx-g.rideX)*nx+(vz-g.vz-g.ride)*nz+Math.abs(b.vy||0)*(k.kind==='ball'?0:.37),0,12);
    const speed=fixed.hypot(vx,vz);
    const brace=g.actual[3]&&on(g);
    const mul=(1-.27*(g.rule.softness-1))*(brace?.74:1)*(k.kind==='ball'?1.08:1)*(c.part==='tail'?.63:c.rear?.87:1);
    g.vx*=.28;g.vz*=.3;g.ride=0;g.rideX=0;
    g.kx=clamp((vx*.66+nx*(2.25+incoming*.31))*mul,-10.8,10.8);
    g.kz=clamp((vz*.68+nz*(2.25+incoming*.35))*mul,-12.5,12.5);
    if(k.kind==='bar')g.kz=clamp(g.kz+Math.sign(g.z-k.z)*(1.1+.21*speed)*mul,-13.5,13.5);
    // A press that comes down on the spine squeezes the mochi sideways.
    // A front impact throws it back onto the approach for another attempt.
    if(k.kind==='press'||k.kind==='rope'){
      const dir=Math.sign(g.z)||Math.sign(c.u)||1;
      g.kz=clamp(g.kz+dir*(2.52+1.35*Math.abs(b.vy)/4)*mul,-12.5,12.5);
    }
    if(k.kind==='pillar'&&Math.abs(nz)<.46){
      // Rounded ribs deflect a square-on impact toward the open channel.
      // A held straight line otherwise gets stuck bouncing at the same x.
      g.kz=-k.side*(5.84+.29*incoming)*mul;
    }
    if(k.kind==='pop')g.vy=Math.max(g.vy,6.05*mul);
    g.vy=Math.max(g.vy,(3.1+.15*incoming+.095*speed)*mul);
    g.foot=-1;g.off=1;g.contact=0;
    g.stun=(.155+.011*incoming)*mul;g.cool=.5;
    g.late=0;g.freeze=0;
    const sign=Math.sign(g.kz)||1;
    torque(g,c);
    if(c.rear)g.rear++;
    g.hits++;g.wobble=1;g.lean=sign;g.prevHit=g.t;
    const e=event(g,'hit',{id:k.id,kind:k.kind,part:c.part,rear:c.rear,cleared:c.cleared,u:rnd(c.u),
      cx:rnd(c.cx),cy:rnd(c.cy),cz:rnd(c.cz),turn:rnd(g.turn),dx:rnd(g.kx),dz:rnd(g.kz),up:rnd(g.vy),speed:rnd(fixed.hypot(g.kx,g.kz,g.vy))});
    risk(g,e,sign);
    break;
  }
}
function credit(g){
  if(g.x>=GOAL&&pads[g.foot]?.year!==2027)return;
  if(g.creditAfter!=null){
    if(g.x<g.creditAfter)return;
    g.creditAfter=null;
  }
  if(g.x>g.best){
    g.best=Math.min(g.x,GOAL);g.bestTick=g.sub;
    g.extend=lengthAt(g.best,g.rule.lengthScale);
    if(stageAt(g.best)>g.stage){
      g.stage=stageAt(g.best);event(g,'gate',{stage:g.stage});
      if(g.stage%9===0)event(g,'grow',{stage:g.stage,zone:g.stage/9,length:rnd((3.317+.48*(g.stage/9))*g.rule.lengthScale,100)});
    }
  }
}
function evaluate(g){
  if(on(g)&&g.contact>=.095&&g.stun<=0)credit(g);
  for(let j=g.risks.length-1;j>=0;j--){
    const a=g.risks[j],age=g.t-a.e.t;
    if(age>3.3){g.risks.splice(j,1);continue;}
    if(!on(g)){a.stable=0;continue;}
    const p=pads[g.foot],d=deck(p,g.t);
    const side=p.width/2-Math.abs(g.z-d.z);
    a.margin=Math.min(a.margin,side);
    if(age>.32&&g.wobble<.28&&Math.abs(g.kz)<1.65&&side>.17&&Math.abs(g.vz+g.kz)<3.6)a.stable+=DT;
    else a.stable=0;
    if(a.stable>.085&&g.best>=a.from-.5){
      const saved=a.corrected;
      if(saved)g.saves++;else g.steady++;
      event(g,saved?'save':'steady',{from:a.e.t,source:a.hit?'hit':'slip',first:a.first,chain:a.chain,margin:rnd(a.margin),elapsed:rnd(age)});
      g.risks.splice(j,1);
    }
  }
  if(g.best>=GOAL){g.done='finish';event(g,'finish');}
  else if(g.y<=0){
    const vx=g.vx+g.kx,vz=g.vz+g.kz,vy=g.vy;
    const speed=fixed.hypot(vx,vz,vy);
    const power=rnd(speed,100);
    g.worst=Math.max(g.worst,power);
    g.wet=true;g.falls++;g.expires=g.sub+C.respawnSeconds*HZ*SUB;
    event(g,'splash',{vx:rnd(vx),vz:rnd(vz),vy:rnd(vy),speed:power,hitAgo:g.prevHit<0?null:rnd(g.t-g.prevHit),returnAt:rnd(g.expires*DT),fall:g.falls});
    g.vx=g.vy=g.vz=g.kx=g.kz=g.ride=g.rideX=0;
    g.foot=-1;g.touching=[];g.risks=[];g.freeze=g.late=0;
    g.actual=zero();g.stun=g.cool=g.wobble=g.lean=0;g.shieldEnd=0;
  }
}
function raftState(g){
  const b=g.boat;
  if(!b)return null;
  return {x:rnd(b.x),y:rnd(b.y),z:rnd(b.z),radius:C.rescueRadius,aboard:b.aboard,
    id:b.id,targetX:rnd(b.tx),targetZ:rnd(b.tz),remaining:rnd(Math.max(0,b.duration-b.elapsed))};
}
// The first live frame is at exactly the impact x/z. The private rescue
// craft is not an extra scoring platform. It returns to proved support even
// when a jump has carried a runner clear over a long, unvisited fork.
function revive(g,crew){
  const {x:tx,z:tz,p,near,reason,anchorX,anchorTime,back}=returnPlace(g,crew);
  const x=g.x,z=g.z,d=deck(p,g.t,tx,tz,g.cracks[p.id]);
  const distance=fixed.hypot(x-tx,z-tz);
  const duration=rnd(Math.min(C.rescueMaxSeconds,.39+distance/10.4),100);
  const y=d.y+.079;
  g.creditAfter=Math.max(tx+.12,anchorX,g.creditAfter??-Infinity);
  Object.assign(g,{y,foot:-1,wet:false,off:1,contact:0,ride:0,rideX:0,
    arch:0,heave:0,wave:0,whip:0,squash:.09,pulse:0,yaw:0,pitch:0,bend:0,flick:0,
    turn:0,nod:0,curve:0,roll:0,spin:0,actual:zero(),contacts:{},prevHit:-1,
    boat:{x,y,z,x0:x,z0:z,tx,tz,offset:tz-d.z,id:p.id,duration,elapsed:0,aboard:true,dx:0,dz:0,anchorX}
  });
  g.respawns++;g.shieldEnd=g.sub+C.shieldSeconds*HZ*SUB;
  event(g,'respawn',{id:p.id,shield:C.shieldSeconds,fall:g.falls,near,reason,dropX:rnd(x),dropZ:rnd(z),
    anchorX:rnd(anchorX),anchorTime:rnd(anchorTime),setback:0,avoid:rnd(back),creditAfter:rnd(g.creditAfter),
    targetX:rnd(tx),targetZ:rnd(tz),rescueSeconds:duration});
}
function ferry(g){
  const b=g.boat,p=pads[b.id],[run,side,,brace]=g.actual;
  const x0=g.x,z0=g.z;
  g.sub++;g.t=g.sub*DT;
  const pos=deck(p,g.t,b.tx,b.tz,g.cracks[p.id]);
  b.tz=pos.z+b.offset;
  const dx=b.tx-b.x,dz=b.tz-b.z,dist=fixed.hypot(dx,dz);
  // Steering towards the landing brings it closer; steering away cannot
  // delay the board indefinitely. The cat may jump at once and land early.
  const assist=dist>.06?clamp((run*dx+side*dz)/dist,0,1):0;
  b.elapsed+=DT*(1+.62*assist);
  const a=clamp(b.elapsed/b.duration,0,1),q=a*a*(3-2*a);
  b.x=b.x0+(b.tx-b.x0)*q;b.z=b.z0+(b.tz-b.z0)*q;
  b.y=pos.y+.079*(1-q)+.235*4*q*(1-q);
  const rate=brace?.42:1;
  g.vx=towards(g.vx,run*SPEED*rate,(b.aboard?30:8)*DT);
  g.vz=towards(g.vz,side*SIDE*rate,(b.aboard?32:16.2)*DT);
  g.phase+=fixed.hypot(g.vx,g.vz)*2.23*DT;
  const reach=b.aboard?C.rescueRadius-.24:2.32;
  b.dx=clamp(b.dx+g.vx*DT,-reach,reach);
  b.dz=clamp(b.dz+g.vz*DT,-reach,reach);
  const scale=Math.min(1,reach/(fixed.hypot(b.dx,b.dz)||1));
  b.dx*=scale;b.dz*=scale;
  // The short tether to the board is taut only over water. No horizontal
  // rescue velocity or horizontal metres are awarded on contact.
  g.x=b.x+b.dx*(1-q);g.z=b.z+b.dz*(1-q);
  g.rideX=(g.x-x0)/DT-g.vx;g.ride=(g.z-z0)/DT-g.vz;
  if(b.aboard){g.y=b.y;g.vy=0;}
  else{
    g.y+=g.vy*DT-.5*g.rule.gravity*DT*DT;g.vy-=g.rule.gravity*DT;
    if(g.vy<=0&&g.y<=b.y){g.y=b.y;g.vy=0;b.aboard=true;}
  }
  const early=a<1&&b.aboard&&g.x<=b.anchorX&&g.x<=b.tx+.22&&
    dist<.79&&edge(p,g.x,g.z,g.t)>.29&&assist>.22;
  if(early||a>=1){
    const d=deck(p,g.t,g.x,g.z,g.cracks[p.id]);
    g.boat=null;g.contact=0;g.stun=0;
    if(b.aboard){g.foot=p.id;g.y=d.y;g.off=0;g.rideX=d.surge;g.ride=d.vz+d.flow;}
    else{g.foot=-1;g.off=1;g.rideX=0;g.ride=0;}
    g.vx=clamp(g.vx,-4.7,5.23);g.vz=clamp(g.vz,-2.72,2.72);
    g.creditAfter=Math.max(g.creditAfter,g.x+.12);
    event(g,'dock',{id:p.id,fall:g.falls,early,air:!b.aboard});
  }
  articulate(g,DT,brace);
}
function integrate(g){
  const [run,side,,brace]=g.actual;
  const foot=g.foot,grounded=foot>=0,brake=brace&&grounded;
  const ratio=g.stun>0?.08:(1-.25*g.wobble);
  const grip=grounded?(pads[foot].grip||1):1;
  const target=brake?.32:1;
  g.vx=towards(g.vx,run*SPEED*target,(brake?40:grounded?30*grip:8)*DT*ratio);
  g.vz=towards(g.vz,side*SIDE*(brake?.7:1),(brake?42:grounded?32*grip:16.2)*DT*ratio);
  if(grounded){
    const d=surface(g,pads[foot],g.t+.5*DT);
    g.ride=d.vz+d.flow;g.rideX=d.surge;
    g.phase+=fixed.hypot(g.vx,g.vz)*2.23*DT;
  }
  if(g.x>=290)g.kz+=windAt(g.x,g.z,g.t+.5*DT)*DT*(brake?.31:grounded?.76:1);
  g.x+=(g.vx+g.kx+g.rideX)*DT;
  g.z+=(g.vz+g.kz+g.ride)*DT;
  const y0=g.y;
  g.y+=g.vy*DT-.5*g.rule.gravity*DT*DT;g.vy-=g.rule.gravity*DT;
  const damp=fixed.exp(-DT*(brake?8.7:grounded?3.65:g.stun>0?.52:1.49));
  g.kz*=damp;g.kx*=damp;
  g.stun=Math.max(0,g.stun-DT);g.cool=Math.max(0,g.cool-DT);
  g.wobble=Math.max(0,g.wobble-DT*(brake?2.75:grounded?1.43:.82));
  g.lean=Math.sign(g.lean)*g.wobble;
  g.sub++;g.t=g.sub*DT;
  ground(g,y0,foot);
  collideSides(g);
  articulate(g,DT,brace);
  supportSpine(g);
  strike(g);

}
function stepAll(crew,moves){
  // Bind each command to its seat, then hold one canonical update order.
  // The caller has already gathered *all* decisions from the left-hand state.
  const active=crew.filter(g=>!g.done);
  if(!active.length)throw Error('本局已结束');
  const orders=new Map();
  for(const [i,g] of crew.entries())if(!g.done)orders.set(g,command(moves[i]));
  active.sort((a,b)=>a.seat-b.seat);
  for(const g of active){
    const input=orders.get(g);
    g.feedbackStart=g.events.length;g.commands.push(input);
    if(g.wet){g.last=input;g.actual=zero();}
    else begin(g,input);
  }
  for(let i=0;i<SUB;i++){
    const rows=active.filter(g=>!g.done);
    if(!rows.length)break;
    const cracks=rows[0].cracks;
    for(const key in cracks){
      const p=pads[key];
      if(rows[0].t+DT>=cracks[key]+p.life+p.reset-1e-7)delete cracks[key];
    }
    for(const g of rows){
      if(g.wet){g.sub++;g.t=g.sub*DT;}
      else if(g.boat)ferry(g);
      else integrate(g);
    }
    for(const a of rows)if(a.crackNow!=null){
      const id=a.crackNow;
      for(const g of rows)event(g,'crack',{id,life:pads[id].life});
      a.crackNow=null;
    }
    // Birth reservations use the seed-shuffled grid, never the host's file
    // order. A just-returned cat is not eligible for this contact pass.
    const due=rows.filter(g=>g.wet&&g.sub>=g.expires).sort((a,b)=>a.grid-b.grid);
    for(const g of due)revive(g,rows);
    solve(rows,event);
    for(const g of rows){
      if(!g.wet&&!g.boat)evaluate(g);
      if(!g.done&&g.sub>=LIMIT*HZ*SUB){g.done='time';event(g,'time');}
      filmFrame(g);
    }
  }
  for(const g of active)g.tick++;
}
function step(g,move){stepAll([g],[move]);}
function result(g){
  return {reason:g.done,metres:rnd(g.best-g.origin,100),marker:rnd(g.best,100),seconds:rnd(g.t,100),reached:rnd(g.bestTick*DT,100),
    stage:g.stage,falls:g.falls,respawns:g.respawns,clashes:g.clashes,slips:g.slips,hits:g.hits,rear:g.rear,saves:g.saves,steady:g.steady,splash:g.worst};
}
module.exports={currentPose,command,start,step,observe,result,lineup,stepAll,peer};
