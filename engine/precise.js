'use strict';
// Small deterministic math kernel for the referee and the prediction API.
// V8 builds can use different host libm approximations. A single ULP in a
// hinge can change which of two touching body spheres wins the next solve.
// Only basic f64 arithmetic, integer rounding and IEEE square root are used.
// Self contained: the same source is installed inside the QuickJS VM.
function scalarMath(){
  const HALF=1.5707963267948966,TAIL=6.123233995736766e-17;
  function trig(x,phase){
    const n=Math.round(x/HALF),k=(n+phase)&3;
    const a=(x-n*HALF)-n*TAIL,u=a*a;
    // Nearest quarter turn reduces the argument to [-pi/4,pi/4].
    let y;
    if(k&1){
      let q=1/20922789888000;
      q=q*u-1/87178291200;q=q*u+1/479001600;q=q*u-1/3628800;
      q=q*u+1/40320;q=q*u-1/720;q=q*u+1/24;q=q*u-.5;
      y=1+q*u;
    }else{
      let q=1/355687428096000;
      q=q*u-1/1307674368000;q=q*u+1/6227020800;q=q*u-1/39916800;
      q=q*u+1/362880;q=q*u-1/5040;q=q*u+1/120;q=q*u-1/6;
      y=a+a*u*q;
    }
    return k>=2?-y:y;
  }
  function atan2(y,x){
    const yy=Math.abs(y),xx=Math.abs(x);
    if(!xx)return !yy?0:y<0?-HALF:HALF;
    let a=yy>xx?xx/yy:yy/xx,v=0;
    if(a>.41421356237309503){a=(a-1)/(a+1);v=HALF/2;}
    const u=a*a;
    let q=1/41;
    for(let i=39;i>0;i-=2)q=1/i-u*q;
    v+=a*q;
    if(yy>xx)v=HALF-v;
    if(x<0)v=2*HALF-v;
    return y<0?-v:v;
  }
  // The only arguments are fixed time-step damping factors in [-.32, 0].
  function exp(x){let v=1;for(let i=15;i>=1;i--)v=1+x*v/i;return v;}
  function hypot(a,b,c=0){return Math.sqrt(a*a+b*b+c*c);}
  function asin(v){return atan2(v,Math.sqrt(Math.max(0,(1-v)*(1+v))));}
  return {sin:x=>trig(x,0),cos:x=>trig(x,1),atan2,asin,hypot,exp};
}
const fixed=scalarMath();
module.exports={scalarMath,fixed};
