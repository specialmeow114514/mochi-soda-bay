'use strict';
// 从项目公开参考程序「潮汐」派生。每个席位一个闭包，调整起跳余量与走线。
// 不同选手只改决策，速度、重力、手滑和碰撞计算完全共用。
module.exports = function tide({lead, line}) {
  // 潮汐领航员。用当前反馈估计落点、对面线路和整条身体的通过时间。
  // 只有公开的地图和机关规律。前六关示范最简单的跳跃预测，之后开始选路。
  let aim = 0, lock = -1, dodge = 0;
  function decide(s, api) {
    if(s.me.x>=139||s.from>=6)return cruise(s,api);
    const m=s.me, pads=api.map.pads, v=api.map.speed, max=api.map.sideSpeed;
    const {clamp}=api;
    let run=1, jump=false, brace=false;
    const i=m.foot;
    if(i>=0)aim=i;
    const p=pads[aim], next=pads[aim+1];
    let target=api.pad(aim,s.t+.13).z, feed=0;
    if(i>=0){
      target=api.pad(i,s.t).z;
      feed=-api.pad(i,s.t).flow;
      if(next&&next.a>p.b+.1){
        const left=p.b-m.x;
        if(left<1.38+lead && m.vx>4.3 && m.canJump)jump=true;
        if(left<2.33 || m.late>0){
          const time=s.t+2*m.jumpSpeed/s.rule.gravity+Math.max(0,left-1.2)/v;
          const goal=api.pad(aim+1,time).z;
          target=m.z+clamp(goal-m.z,-.74,.74);
          feed-=m.rideZ*.57;
          if(jump||m.late)aim=i+1;
        }
      }
    }else{
      if(m.x>p.b+.05 && next){
        aim++;
        if(m.canJump)jump=true;
      }
      const dest=pads[aim];
      const air=api.flight(m.y,m.vy,dest.y)??0;
      target=api.pad(aim,s.t+air).z;
      // Aim at a moving landing point, match the raft near touchdown.
      if(air<.12)feed=api.pad(aim,s.t+air).vz*.22;
    }
    for(const h of s.hazards){
      const k=api.map.hazards[h.id];
      const dx=k.x-m.x;
      if(k.kind==='punch' && dx<3.11 && dx>1.2 && m.canJump)jump=true;
      if(k.kind==='bar' && dx<-.55 && dx> -5.41)target=-Math.sign(k.z)*.89;
      if(k.kind==='bar'&&dx<7&&dx> -4.8&&m.canJump&&m.vx>3){
        for(let j=3;j<=9;j++){
          const dt=.05*j,b=api.hazard(k.id,s.t+dt);
          const a=m.x+m.vx*dt-k.x, c=m.z-k.z;
          const ex=b.bx-b.ax,ez=b.bz-b.az;
          const r=clamp((a*ex+c*ez)/(ex*ex+ez*ez),0,1);
          if(Math.sqrt((r*ex-a)**2+(r*ez-c)**2)<.92){jump=true;break;}
        }
      }
      if(k.kind==='ball'&&dx<6.43&&dx> -2.48){
        // Reserve time for the *last* paw. Let a bad half-cycle pass.
        const when=s.t+Math.max(0,dx)/v+(v-Math.min(m.vx,v))**2/(60*v);
        const ball=api.hazard(k.id,when);
        if(dx>2.74||lock!==k.id){
          if(Math.abs(ball.bz)<3.24){
            run=0;
            target=0;
            continue;
          }
          dodge=ball.bz>0?-1:1;
          lock=k.id;
        }
        target=dodge*1.5;
      }
    }
    let dz=target-m.z+line;
    const drift=m.pushZ, steering=m.vz-drift-m.rideZ;
    const agility=i<0?12:26;
    const desired=clamp(dz*6.8,-Math.sqrt(2*agility*Math.abs(dz)),Math.sqrt(2*agility*Math.abs(dz)));
    let side=(desired+feed-drift*.9)/max;
    if(i>=0&&m.wobble>.43&&Math.abs(drift)>2.35&&m.edge>.4 && !jump && m.late===0)brace=true;
    if(i>=0&&m.edge<.38&&Math.abs(dz)>.64&&Math.abs(drift)>2.6&&!jump)brace=true;
    if(i<0&&Math.abs(dz)<.04&&Math.abs(steering)<.15)side=(feed-drift)/max;
    return {run,side,jump,brace};
  }

  // 估算落脚时间。升降台迭代两次，避免把当前高度误当落地高度。
  function flight(api,m,id,t,vy){
    let dt=Math.max(0,2*vy/api.map.gravity);
    for(let j=0;j<3;j++){
      const dy=m.y-api.pad(id,t+dt).y;
      dt=api.flight(dy,vy,0)??Math.max(0,vy/api.map.gravity);
    }
    return dt;
  }
  // 横杆在接近猫的过程中也会沿 x 移动。为头和尾都留出余量。
  function canPass(api,h,when,speed,m){
    const half=.5*m.length;
    for(let j=-15;j<=15;j++){
      const dt=.05*j,k=api.hazard(h.id,when+dt);
      if(Math.abs(speed*dt-(k.bx-h.x))<half+h.r+.14 && k.y<h.base+1.12+h.r)return false;
    }
    return true;
  }
  let melon=-1,lane=0;
  function slipBy(api,h,t,dx,m){
    let best=-100,choice=0;
    // 比较两边线路在整个通过窗口内的最小净空。实在没路时宁可等一等。
    const v=api.map.speed,eta=t+dx/v+(v-Math.min(v,m.vx))**2/(60*v);
    for(const z of [-2.17,2.17]){
      let score=8;
      for(let j=-12;j<=12;j++){
        const dt=j*.067,q=api.hazard(h.id,eta+dt);
        const gap=Math.max(0,Math.abs(h.x+v*dt-q.bx)-m.length*.5+.38);
        score=Math.min(score,Math.sqrt((z-q.bz)**2+gap**2)-h.r-.44);
      }
      score-=Math.abs(m.z-z)*.068;
      if(score>best){best=score;choice=z;}
    }
    return [choice,best];
  }
  function cruise(s,api){
    const {me:m,t}=s,{map,clamp}=api,{pads,speed:v,sideSpeed:max}=map;
    const i=m.foot,on=i>=0;
    if(on)aim=i;
    if(!on&&aim<15)aim=15;
    const p=pads[aim];
    let run=1,side=0,jump=false,brace=false;
    let next=pads[aim+1];
    // 两条并行路的 x 区间相同。第一处分流靠右，第二处靠左。
    if(p.route===1)next=pads[aim+2];
    else if(p.kind==='fork'&&p.a<400)next=pads[aim+2];
    const left=p.b-m.x;
    let goal=api.pad(aim,t).z,feed=0;
    if(on){
      const here=api.pad(i,t,m.x,m.z);
      feed=-here.flow;
      if(next&&next.a>p.b+.1){
        let lip=p.launch?1.14:p.round?1.68:p.surge>1?1.72:1.34;
        if(p.kind==='merge'&&p.b-p.a<3.5)lip=1.16;
        if(p.kind==='crack')lip=1.61;
        if(p.launch&&p.a>690)lip=.99;
        if(left<lip+lead&&m.vx>4.05&&m.canJump)jump=true;
        if(left<lip+1.14||m.late){
          const offset=Math.max(0,left-lip+.14)/v;
          const when=t+offset+flight(api,m,next.id,t+offset,m.jumpSpeed);
          const z=api.pad(next.id,when).z;
          goal=m.z+clamp(z-m.z,-.81,.81);
          feed=-m.rideZ*.67;
          if(jump||m.late)aim=next.id;
        }
      }
    }else{
      if(m.canJump&&next&&m.x>p.b-.08){aim=next.id;jump=true;}
      const hang=flight(api,m,aim,t,m.vy);
      const dest=api.pad(aim,t+hang);
      goal=dest.z;
      if(hang<.13)feed=dest.vz*.2;
    }
    for(const q of s.hazards){
      const h=map.hazards[q.id],dx=h.x-m.x;
      if(dx< -6.2||dx>9.25)continue;
      const speed=v+(p.surge||0),local=clamp(m.vx-(p.surge||0),0,v);
      const eta=t+dx/speed+(v-local)**2/(60*speed);
      if(h.kind==='press'||h.kind==='rope'){
        if(!on||dx<3.94||dx>6.1)continue;
        if(!canPass(api,h,eta,speed,m)){
          run=clamp((-(p.surge||0)+(dx-5.05)*4.5)/v,-.45,.52);
        }
      }
      if(h.kind==='gate'||h.kind==='pillar'){
        if(h.side===1||dx<-.5*m.length-.38||dx>8.25)continue;
        const a=api.hazard(q.id,Math.max(t+.08,eta));
        goal=a.bz+h.gap*.5+h.r;
        if(h.kind==='pillar'){
          goal*=.9;
          if(dx>2.57&&Math.abs(goal-m.z)>1.5)run=.76;
        }else{
          goal=clamp(goal,-1.94,1.94);
          if(dx<2.9)feed=.46*a.vz;
        }
      }
      if(h.kind==='pop'&&dx>-.82&&dx<3.85){
        goal=-Math.sign(h.z)*1.21;
        if(m.canJump&&dx>2.36&&dx<3.11&&!p.launch&&api.hazard(q.id,eta).y>h.base-.7)jump=true;
      }
      if(h.kind==='melon'&&dx>-3.38&&dx<7.07){
        if(melon!==q.id||dx>5.29){
          const [z,margin]=slipBy(api,h,t,dx,m);
          if(dx>4.93&&margin<.14){run=0;goal=0;continue;}
          lane=z;melon=q.id;
        }
        goal=lane;
      }
      if(h.kind==='ball'&&dx<7.27&&dx> -2.52){
        if(dx>3.5||lock!==q.id){
          const b=api.hazard(q.id,eta);
          if(Math.abs(b.bz)<3.73&&dx>3.38){run=clamp((-(p.surge||0)+(dx-5)*3)/v,-.37,.56);goal=0;continue;}
          dodge=b.bz>0?-1:1;lock=q.id;
        }
        goal=dodge*1.58;
      }
      if(h.kind==='bar'&&dx<7&&dx> -5.25&&m.canJump&&m.vx>3){
        for(let j=2;j<=10;j++){
          const dt=.05*j,b=api.hazard(h.id,t+dt);
          const a=m.x+m.vx*dt-h.x,c=m.z-h.z;
          const ex=b.bx-b.ax,ez=b.bz-b.az;
          const r=clamp((a*ex+c*ez)/(ex*ex+ez*ez),0,1);
          if(Math.sqrt((r*ex-a)**2+(r*ez-c)**2)<1.27){jump=true;break;}
        }
      }
      // 倒带区先去拳套的远侧等，跳起来反而会被下一台压模拍到。
      if(h.kind==='punch'&&h.x>600&&h.x<624&&dx<5.75&&dx>-2.96)goal=-h.side*1.916;
      if(h.kind==='punch'&&h.x>650&&dx<3.08&&dx>2.27&&m.canJump)jump=true;
    }
    const dz=goal-m.z+line,agility=on?25*(p.grip||1):12.3;
    const lim=Math.sqrt(2*agility*Math.abs(dz));
    const desired=clamp(dz*6.53,-lim,lim);
    side=(desired+feed-m.pushZ*.96-m.wind*.036)/max;
    if(on&&m.wobble>.43&&Math.abs(m.pushZ)>2.42&&m.edge>.46&&!jump&&!m.late&&!(p.life||p.launch))brace=true;
    return {run,side,jump,brace};
  }
  return decide;
};
