import {pads,deck,obstacle,GOAL} from '../engine/course'
import {ellipse,grad,kitten} from '../app/art'

export function chart(){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  const sprites=new Map()
  function sprite(i,wet,size,beat,tall){
    const pose=wet?0:Math.round(beat*5)
    const key=[i,wet,size,pose,tall].join('/')
    if(!sprites.has(key)){
      const paper=document.createElement('canvas')
      paper.width=352;paper.height=136
      const c=paper.getContext('2d')
      c.scale(.71,.71);c.translate(338,98)
      kitten(c,i,size*26,Math.asin(pose/5),wet,false,tall)
      if(sprites.size>=160)sprites.delete(sprites.keys().next().value)
      sprites.set(key,paper)
    }
    return sprites.get(key)
  }
  function draw(views,cam,w,h){
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    // On a portrait screen run towards the top, so the course still has depth.
    const tall=w<h*.87,width=tall?h:w,height=tall?w:h
    const c=ctx,t=cam.t
    c.setTransform(1,0,0,1,0,0)
    if(tall){c.translate(0,h);c.rotate(-Math.PI/2)}
    const px=Math.min(width/(cam.range*(tall?1.22:1.52)),height/(cam.range*(tall?.55:.73)))
    const X=x=>width*.43+px*(x-cam.x+1.6),Y=(z,y)=>height*.53+px*((z-cam.z)*.66-(y-1.75)*(tall?.38:.59))
    c.lineJoin='round';c.lineCap='round'
    c.fillStyle=grad(c,0,height,'#342578','#066597','#14a9c4','#146892','#262659')
    c.fillRect(0,0,width,height)
    const line=(x,y,u,v,w,col)=>{
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke()
    }
    const rect=(x,y,w,h,r,col)=>{
      c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
    }
    for(let k=0;k<172;k++){
      const x=(k*377.3+Math.sin(k*.92+t)*8+width*2-cam.x*px*.17)%width
      const y=(k*215.72+.13*k*k)%height
      line(x,y,x+px*(.19+k%7*.15),y,k%3+1,'#a2fcff4d')
    }
    for(const p of pads){
      const x=X(p.a),w=(p.b-p.a)*px,h=p.width*px*.66
      if(x>width||x+w<0)continue
      const d=deck(p,t,undefined,undefined,views[0].cracks[p.id])
      const z=Y(d.z,d.y),y=z-h/2
      const base=p.kind==='finish'?'#ffe876':p.launch?'#f797be':p.life?'#a2eafa':p.round?'#ffcc68':p.amp?'#56f1dd':p.id%2?'#ff9884':'#7ee3fa'
      const shape=(dy,gap,col)=>p.round?
        ellipse(c,col,x+w/2,z+dy,w/2-gap,h/2-gap):
        rect(x+gap,y+dy+gap,w-2*gap,h-2*gap,px*.36,col)
      if(!d.solid){shape(0,0,'#06386666');continue}
      shape(px*.39,0,'#192658');shape(px*.29,px*.029,'#4862ad')
      shape(0,0,'#34244e');shape(0,px*.065,'#fff6ed');shape(0,px*.135,base)
      if(p.round){
        for(let k=0;k<16;k++){
          const a=k*Math.PI/8-(p.spin||0)*t
          ellipse(c,'#fff4ce',x+w/2+(w/2-.3*px)*Math.cos(a),z+(h/2-.3*px)*Math.sin(a),px*.071)
        }
      }
      if(p.b<GOAL&&pads[p.id+1]?.a>p.b+.1){
        c.setLineDash([px*.17,px*.16]);line(x+w-px*1.25,z-h*.32,x+w-px*1.25,z+h*.32,.095*px,'#63265b9e');c.setLineDash([])
      }
      const a=Math.max(0,Math.ceil((-x-1.4*px)/(4*px)))
      for(let j=a;j<(w/px-2)/4&&x+j*4*px<width;j++){
        const tx=x+px*(1.57+4*j)
        for(let k of [-1,1])line(tx,z+k*px*.29,tx+px*.32,z,.145*px,'#ffffff99')
      }
      if(p.kind==='finish'||p.kind==='start'){
        const flag=X(p.kind==='start'?0:GOAL)
        for(let j=0;j<24;j++)for(let k=0;k<2;k++)c.fillStyle=(k+j)%2?'#fffef2':'#322c59',c.fillRect(flag+k*.33*px,y+j*h/24,.33*px+1,h/24+1)
      }
    }
    for(const h of views[0].r.map.hazards){
      if(Math.abs(h.x-cam.x)>cam.range*2)continue
      const u=obstacle(h,t),r=h.r*px
      if(u.y<.75)continue
      const ax=X(u.ax),bx=X(u.bx),ay=Y(u.az,u.y),by=Y(u.bz,u.y)
      const tint=u.y>3.4?'#a16dff':h.kind==='melon'?'#62d96e':'#ff467a'
      line(ax,Y(u.az,h.base),bx,Y(u.bz,h.base),2*r,'#31165a63')
      line(ax,ay,bx,by,2*r+4,'#3b1a54');line(ax,ay,bx,by,2*r,tint)
      ellipse(c,tint,bx,by,r,r,'#50204c',2)
      line(ax,ay-r*.42,bx,by-r*.42,.34*r,'#fffcdd80')
      ellipse(c,'#fff6d9b0',bx-r*.32,by-r*.32,r*.27,r*.16)
    }
    const marks=[]
    for(const s of [...views].sort((a,b)=>a.m.z-b.m.z)){
      const {m,i}=s,k=px/73
      const x=X(m.x),y=Y(m.z,m.y+.43)
      if(x< -px*5||x>width+4*px)continue
      if(m.wet||m.rescue){
        ellipse(c,'#fff7d3',x,y+px*.31,px,px*.51,'#f57a72',px*.18)
        ellipse(c,'#1494c9',x,y+px*.31,px*.63,px*.29)
      }else ellipse(c,'#351c5b4d',x,Y(m.z,Math.min(1.6,m.y)),px*(1.24+m.extend),px*.21)
      const size=Math.round(m.extend*4)
      const img=sprite(i,m.wet,size,Math.sin(m.phase),tall)
      if(cam.pick===i)ellipse(c,'#ffeb6d55',x,y,px*1.64,px*.83,'#fff595',3)
      const cx=x-(m.wet?49:0)*k
      c.drawImage(img,cx-240*k,y-70*k,352*k,136*k)
      marks.push({i,x:(cx+50*k)/width,y:y/height})
    }
    return tall?marks.map(({i,x,y})=>({i,x:y,y:1-x})):marks
  }
  return {canvas,draw}
}
