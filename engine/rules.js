'use strict';
const {COURSE,G,rnd}=require('./course');
function card(id,label,changes){
  return Object.freeze({id,label,lengthScale:1,gravity:G,obstacleSpeed:1,softness:1,...changes});
}
const RULES=Object.freeze([
  card('long','超长年糕',{lengthScale:1.2}),
  card('light','月球漫步',{gravity:18.2}),
  card('heavy','地心引力',{gravity:21.6}),
  card('fast','机关加速',{obstacleSpeed:1.14}),
  card('slow','机关慢放',{obstacleSpeed:.86}),
  card('jelly','软乎乎',{softness:1.45}),
  card('firm','硬梆梆',{softness:.68})
]);
const maps=new Map();
function mapFor(rule){
  if(!rule)return COURSE;
  if(maps.has(rule.id))return maps.get(rule.id);
  const r=RULES.find(v=>v.id===rule.id);
  if(!r)throw Error('未知全场规则');
  const speed=v=>rnd(v*Math.sqrt(r.gravity/G),1000000);
  const obj={...COURSE,rule:r,gravity:r.gravity,jumpSpeed:speed(COURSE.jumpSpeed),
    pads:COURSE.pads.map(p=>p.launch?{...p,launch:speed(p.launch)}:p),
    hazards:COURSE.hazards.map(k=>({...k,omega:rnd(k.omega*r.obstacleSpeed,1000000)}))};
  maps.set(r.id,obj);return obj;
}
// The map can be reconstructed from a card. No secret seed enters this module.
function labelFor(r){
  return r.lengthScale!==1?'身长 ×1.20':r.gravity!==G?'重力 '+r.gravity+' m/s²':r.obstacleSpeed!==1?'机关 ×'+r.obstacleSpeed.toFixed(2):'柔软度 ×'+r.softness.toFixed(2);
}
const flavor={
  long:'从起跑起身长增加两成。头过去了，还得顾着尾巴。',
  light:'起跳变轻，落地更晚。小心越过落脚点。',
  heavy:'滞空时间缩短。往前多跑半步再起跳。',
  fast:'拳套、摆锤和闸门的节奏一起加快。',
  slow:'机关慢下来，门缝打开也要多等一会儿。',
  jelly:'身体更容易弯折，挨撞时能多吸收一些冲力。',
  firm:'身体回正更快，撞上机关也会弹得更远。'
};
module.exports={RULES,mapFor,labelFor,flavor};
