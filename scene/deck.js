import {T,V,PI,TAU,sin,cos,abs,max,min,group,box,ball,tube,segment,hoop,bake,light,shade,star,textTex,digit,decal,palette as P} from '../viewer/geo'
// No object here is a collision object. Cheering lights are on the far
// bank so that a trackside camera never has to look through them.
export function festival(scene){
 const banks=[],lights=[0xffd654,0x69fff0,0xff75ad,0xf9e9ff].map(light)
 for(let j=0;j<46;j++){
   const mid=24*j
   const g=group(scene,mid,0,-11.53)
   for(let k=0;k<2;k++){
     const x=12*k-12
     tube(g,0x32286a,x,1.77,0,.048,3.53,8)
     ball(g,lights[j%4],x,3.72,0,.111,.162,.111,10)
     for(let n=0;n<10;n++){
       const a=n/10,b=(n+1)/10,y=v=>3.4-1.37*sin(v*PI)
       segment(g,0x423374,[x+a*12,y(a),0],[x+b*12,y(b),0],.021,5)
       if(n%2)ball(g,lights[(j+n+k)%4],x+a*12,y(a)-.116,0,.091,.139,.09,9)
     }
   }
   bake(g,false)
   banks.push({g,mid})
 }
 const year=group(scene,2.91,0,-11.41)
 year.rotation.y=-.243
 box(year,0x202260,0,4.74,0,7.91,2.35,.36,.21)
 for(let i of [-1,1])tube(year,0x3d3379,i*3.29,1.96,0,.132,4,12)
 decal(year,textTex('2 0 2 6','#fff3b1','','normal',digit,3.19),0,4.68,.207,5.54,1.84)
 for(const side of [-1,1])star(year,lights[side<0?0:2],side*3.21,4.79,.26,.45)
 bake(year,false)
 return (x,photo)=>{
   year.visible=x<54&&!photo
   for(const b of banks)b.g.visible=abs(b.mid-x)<78&&(!photo||abs(b.mid-x)>17)
 }
}
