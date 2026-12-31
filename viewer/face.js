import {PI,TAU,cos,sin,printTex} from './geo'
import {css,dye} from './art'

// Ink is sampled on the cat's own skin. Empty texels leave the fur visible,
// including the soft shading under the bangs. The coloured lower iris is
// deliberately small, with just one soft catchlight rather than white eyes.
const liner=['#39283b','#522829','#482325','#55302c','#362845','#432c4d','#36283c','#202544','#392440','#402745','#242345','#2e233c','#562927','#38274b','#322948','#3b3052']
export function expression(i,mood){
  return printTex('kit-'+i+'-'+mood,768,396,(c,w,h)=>{
    const ink=liner[i],happy=mood==='happy',wink=mood==='wink',air=mood==='open'||wink,hit=mood==='hit',ouch=mood==='ouch'
    const shock=mood==='shock',wet=mood==='dizzy',blink=mood==='blink'
    const oval=(x,y,rx,ry,color,a=0)=>{
      c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fillStyle=color;c.fill()
    }
    const line=(width,trace,color=ink)=>{
      c.beginPath();trace();c.lineWidth=width;c.strokeStyle=color;c.stroke()
    }
    c.lineCap='round';c.lineJoin='round'
    function sparkle(x,y,r,col){
      c.save();c.translate(x,y)
      c.beginPath();c.moveTo(0,-r)
      for(let t=0;t<4;t++){c.quadraticCurveTo(.13*r,-.13*r,r,0);c.rotate(PI/2)}
      c.closePath();c.fillStyle=col;c.fill();c.restore()
    }
    function blush(){
      c.save();c.translate(63,64);c.scale(1,.57)
      const g=c.createRadialGradient(0,0,0,0,0,73)
      g.addColorStop(0,'#ff7491bb');g.addColorStop(.54,'#ff91a79a');g.addColorStop(1,'#ff9e9f00')
      oval(0,0,74,74,g);c.restore()
      for(const j of [-1,0,1])line(4.1,()=>{c.moveTo(58+14*j,69);c.lineTo(65+14*j,58)},'#e7627e92')
    }
    function tear(x,y){
      c.save();c.translate(x,y);c.rotate(-.47)
      c.beginPath();c.moveTo(-7,-17);c.bezierCurveTo(6,-11,18,4,10,12)
      c.bezierCurveTo(4,19,-15,14,-7,-17);c.fillStyle='#64d4ff';c.fill()
      c.lineWidth=2.7;c.strokeStyle='#866898';c.stroke();oval(4,6,4,3,'#fff');c.restore()
    }
    function eye(side){
      const iris=css(dye[i][side<0?4:5])
      const sleep=i===11||i===5||i===4
      const lift=shock?1.13:air?1.034:i===11?.78:sleep?.9:.96
      c.save();c.scale(shock?1.045:1,lift)
      c.beginPath();c.moveTo(-36,1)
      c.bezierCurveTo(-36,-48,31,-53,35,-6)
      c.bezierCurveTo(42,50,-35,52,-36,1)
      c.fillStyle=ink;c.fill()
      c.save();c.clip()
      const col=c.createLinearGradient(0,-21,0,36)
      col.addColorStop(0,ink);col.addColorStop(.33,ink);col.addColorStop(.85,iris);col.addColorStop(1,iris)
      oval(-.5,-2,31,34,col)
      oval(-3,-7,23,27,ink)
      // A single glance in the running direction; both eyes catch the
      // same key light. Keep the individual two-colour eyes recognisable.
      const x=-11*side
      if([7,8,9,13].includes(i))sparkle(x,-14,10.5,'#fff8e9')
      else oval(x,-14,7.4,8.1,'#fffaf4')
      oval(11*side,20,3.4,2.6,'#fff7dcaf')
      c.restore()
      line(5,()=>{c.moveTo(-33,-13);c.bezierCurveTo(-20,-41,20,-42,33,-14)})
      c.restore()
    }
    for(const side of [-1,1]){
      c.save()
      c.translate(384+126*side,179);c.scale(side,1)
      blush()
      if(hit||ouch){
        line(13,()=>{c.moveTo(30,-24);c.quadraticCurveTo(0,-18,-32,1);c.quadraticCurveTo(1,7,30,23)})
        if(hit)tear(49,29)
      }else if(wet){
        line(9,()=>{for(let a=0;a<13.5;a+=.11)c.lineTo(cos(a)*a*2.95,sin(a)*a*2.95)})
        tear(54,26)
      }else if(happy||blink||wink&&side===1){
        line(13,()=>{c.moveTo(-35,6);c.quadraticCurveTo(-2,happy||wink?-36:27,35,3)})
        if(wink)sparkle(57,-19,12,'#ffa833')
      }else eye(side)
      if(!wet&&!blink&&!happy){
        const y=shock?-63:hit?-51:-54
        line(5.6,()=>{c.moveTo(-18,y+2);c.quadraticCurveTo(-2,y-9,17,y-1)},ink+'70')
      }
      c.restore()
    }
    c.save();c.translate(384,215)
    if(wet||shock){
      oval(0,37,20,23,ink);oval(0,46,14,10,'#ff8b9f')
      if(wet)oval(-26,50,7,5,'#fffdfa')
    }else if(hit||ouch){
      line(8,()=>{c.moveTo(-33,27);c.quadraticCurveTo(-22,13,-13,24);c.quadraticCurveTo(1,33,11,24);c.quadraticCurveTo(21,14,33,27)})
    }else{
      if(air||happy){
        c.beginPath();c.moveTo(-28,20);c.quadraticCurveTo(0,13,28,20)
        c.bezierCurveTo(24,happy?91:78,-24,happy?91:78,-28,20);c.closePath()
        c.fillStyle=ink;c.fill();c.save();c.clip()
        oval(0,happy?70:59,23,23,'#ff7792');oval(-5,happy?52:42,9,3.5,'#ffacb4',-.14)
        if([0,2,3,6,8,12].includes(i)){
          c.beginPath();c.moveTo(-24,21);c.lineTo(-12,22);c.quadraticCurveTo(-17,41,-24,21);c.fillStyle='#fff5ea';c.fill()
        }
        c.restore()
      }
      line(8,()=>{c.moveTo(-39,12);c.bezierCurveTo(-34,30,-11,27,0,11);c.bezierCurveTo(11,27,34,30,39,12)})
      if(!air&&!happy&&i===3){
        c.beginPath();c.moveTo(9,25);c.quadraticCurveTo(16,49,26,23);c.fillStyle='#ff7490';c.fill()
      }
    }
    line(4.5,()=>{c.moveTo(0,0);c.lineTo(0,11)},ink+'cc')
    c.beginPath();c.moveTo(-10,-5);c.bezierCurveTo(-8,-12,8,-12,10,-5)
    c.quadraticCurveTo(10,-1,0,5);c.quadraticCurveTo(-10,-1,-10,-5);c.fillStyle=ink;c.fill()
    oval(-2,-6,4.9,2.2,'#ff9a9c')
    c.restore()
  })
}
