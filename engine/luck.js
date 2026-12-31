'use strict';
const {rnd}=require('./course');
const {RULES}=require('./rules');
function seedKey(value){
  const s=String(value).trim();
  if(!/^[0-9]{1,10}$/.test(s)||Number(s)>4294967295)
    throw Error('请输入 0 到 4294967295 之间的整数');
  return Number(s);
}
function freshSeed(previous){
  const n=crypto.getRandomValues(new Uint32Array(1))[0];
  return n===previous ? (n+1)>>>0 : n;
}
const regions=[
  [1.7,4.15,10,'skid,skid,veer,late'],
  [15.1,17.38,23.6,'veer,skid,late,land'],
  [26.95,29.95,36.9,'skid,land,veer,late'],
  [41.4,45.9,52,'skid,freeze,skid,veer'],
  [63.7,67.8,75.1,'freeze,skid,land,skid'],
  [82.1,87,95.8,'land,skid,veer,freeze'],
  [105.5,110.2,117,'freeze,skid,skid,land'],
  [122,125.1,131.9,'veer,late,land,skid'],
  [145,147.9,155,'skid,land,veer,skid'],
  [170,173,181,'skid,freeze,skid,freeze'],
  [193,195,202,'land,skid,veer,late'],
  [226,229,233,'skid,skid,freeze,land'],
  [244,249,254,'freeze,skid,skid,land'],
  [265,268,273,'skid,land,veer,freeze'],
  [290,293,297,'freeze,skid,skid,land'],
  [313,314.45,320,'skid,veer,land,late'],
  [336.2,339,346,'veer,late,land,skid'],
  [362,366,372,'skid,land,freeze,skid'],
  [384.5,387.1,393,'veer,land,skid,late'],
  [409,411.2,414,'land,freeze,skid,skid'],
  [433,435.1,438,'skid,land,skid,freeze'],
  [457.1,458.3,465,'late,veer,land,skid'],
  [479,482,486,'skid,freeze,land,skid'],
  [513,516,520,'skid,skid,freeze,land'],
  [528.3,530.6,535,'land,veer,late,skid'],
  [553,555.12,559,'skid,land,freeze,veer'],
  [576.8,578.31,586,'veer,land,late,skid'],
  [602,603.3,606,'skid,freeze,land,skid'],
  [625,627.34,631,'land,skid,freeze,skid'],
  [648.4,650.4,654,'skid,veer,late,land'],
  [674,675.3,679,'skid,freeze,land,skid'],
  [697.15,698.95,704,'late,veer,skid,land'],
  [720.55,722.21,725,'freeze,skid,land,skid'],
  [768.65,770.11,774.14,'land,skid,freeze,veer'],
  [820.14,822.88,828.24,'veer,land,skid,skid'],
  [856.26,858.46,862.26,'skid,land,freeze,veer'],
  [890.9,892.11,896.1,'land,skid,skid,freeze'],
  [937.5,938.68,943.09,'skid,veer,late,land'],
  [985.28,986.55,991.13,'skid,land,freeze,skid'],
  [1032.69,1034.44,1039.44,'land,skid,skid,freeze'],
  [1057.15,1058.95,1064,'late,veer,skid,land']
];
async function planFor(seed){
  const key=seedKey(seed),plan=[];
  // Domain separated from the two original courses.
  const blocks=await Promise.all(Array.from({length:Math.ceil(regions.length/8)},async(_,j)=>{
    const line='soda/ny27/'+j+'/'+key;
    return new Uint8Array(await crypto.subtle.digest('SHA-512',new TextEncoder().encode(line)));
  }));
  regions.forEach(([lo,hi,end,kinds],i)=>{
    const j=i%8*8,data=blocks[Math.floor(i/8)];
    if(i!==0 && i!==5 && data[j]<(i<8?54:82))return;
    const strength=data[j+4]/255;
    plan.push({at:rnd(lo+(hi-lo)*data[j+1]/255),end,kind:kinds.split(',')[data[j+2]%4],
      sign:(data[j+3]&1)?1:-1,strength,wait:2+data[j+5]%3,span:3+data[j+6]%3});
  });
  plan.rule=RULES[key % RULES.length];
  // A separate, deterministic shuffle stream. Neither the stream nor the
  // seed is passed to the controller. A training card is still seed % 7.
  plan.grid=new Uint8Array(await crypto.subtle.digest('SHA-512',new TextEncoder().encode('soda/ny27/pack/grid/'+key)));
  return plan;
}
module.exports={seedKey,freshSeed,planFor};
