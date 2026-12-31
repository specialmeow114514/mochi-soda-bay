import {currentPose} from '../engine/physics'
import {HZ,clamp} from '../engine/course'

// The whole match needs only two poses per cat. Rendering can fall behind the
// fixed-step clock, but neither interpolation nor camera state enters physics.
const keys='x y z vx vy vz extend tilt wobble yaw pitch turn nod roll spin curve bend flick phase arch squash wave brace'.split(' ')
export function frameBuffer(game){
  const states=game.crew.map((g,i)=>({
    i,n:0,a:null,b:currentPose(g),last:{},landingY:g.y,
    r:{runner:{skin:i},map:g.map,rule:g.rule,result:{reason:''}}
  }))
  function capture(){
    const events=[]
    for(const q of states){
      const g=game.crew[q.i]
      q.a=q.b
      if(q.r.result.reason)continue
      q.b=currentPose(g)
      if(g.foot>=0)q.landingY=g.y
      q.r.result.reason=g.done
      for(;q.n<g.events.length;q.n++){
        const e=g.events[q.n]
        if(e.type==='respawn')q.last={}
        q.last[e.type]=e
        events.push({i:q.i,e})
      }
    }
    return events
  }
  function read(alpha){
    const t=Math.max(0,(game.tick-1+alpha)/HZ)
    return states.map(({i,a,b,last,r,landingY})=>{
      const g=game.crew[i],m={...b,rule:g.rule}
      if(a&&a.wet===b.wet&&!!a.rescue===!!b.rescue)
        for(const k of keys)m[k]=a[k]+(b[k]-a[k])*alpha
      const age=k=>last[k]?Math.max(0,t-last[k].t):-1
      const splash=age('splash'),finish=age('finish')
      const impact=last.splash
      if(impact){
        m.respawnIn=Math.max(0,impact.returnAt-t)
        m.y=-1.32*(1-Math.exp(-splash*10))+.82*clamp((splash-.33)*2,0,1)+.06*Math.sin(8*splash)
      }
      return {
        i,t,r,m,landingY,tend:270,impact,splash,finish,cracks:g.cracks,
        hit:last.hit,slip:last.slip,clash:last.clash,save:age('save'),land:age('land'),
        brace:m.brace,air:m.foot>=0||m.rescue||m.wet?0:1
      }
    })
  }
  return {capture,read}
}

// Focus on the first unfinished runner, or lock on any seat including a swimmer.
export function chooseCamera(views,order,seat){
  const pick=seat<0?(order.find(v=>!v.reason&& !views[v.i].m.wet)??order.find(v=>!v.reason)??order[0]).i:seat
  const s=views[pick],m=s.m
  const focus=seat>=0
  const ramp=clamp(m.x/21,0,1)
  return {pick,focus,x:m.x+(focus?2.35:1.25),y:focus?Math.max(.75,m.y*.46+1.05):1.93,
    z:m.z*(focus?.62:.25)*ramp,range:(focus?14.5:19)+(1-ramp)*(focus?5.5:8),t:s.t}
}
