'use strict';
const {HZ,LIMIT,COURSE,VERSION,clamp,deck,obstacle}=require('./course');
const {lineup,observe,stepAll,result,command}=require('./physics');
const {seedKey,planFor}=require('./luck');
const tide=require('./tide');

const EDITION='soda-open-1.0.0';
const NAMES='山楂 橘子 焦糖 蜂蜜 芋圆 牛奶 黑糖 蓝莓 葡萄 樱花 苏打 芝麻 芒果 薄荷 海盐 椰果'.split(' ');
// Each entry changes the tolerance for jumping off an edge and the cross-track aim, in metres.
const TRAITS=[[0,0],[.06,.08],[-.04,-.1],[.1,.02],[0,.12],[-.08,.06],[.03,-.14],[-.03,.03],
  [.12,-.08],[.04,.04],[-.07,-.05],[.03,.15],[.08,-.06],[.01,-.02],[-.09,.09],[.09,-.12]];
const size=NAMES.length;
const timeout=HZ*LIMIT;

function cleanName(s){
  if(typeof s!=='string'||!s.trim()||s.length>32||/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069/\\:*?"<>|]/u.test(s))
    throw Error('请用 1 至 32 个普通字符作昵称，文件名里不要放路径或控制字符');
  return s.trim();
}
function slots(entries){
  if(!Array.isArray(entries)||entries.length>size)throw Error('每局最多 16 份 Bot');
  const names=entries.map(cleanName);
  if(new Set(names).size!==names.length)throw Error('请为每份 Bot 取不同的文件名');
  return names;
}
function scripts(files){
  if(!files.length)throw Error('请选择 JS 文件');
  const rows=files.map(({name,source})=>{
    if(!/\.js$/i.test(name))throw Error('请选择扩展名为 .js 的文件');
    if(!source.trim()||source.length>65536||new TextEncoder().encode(source).length>262144)
      throw Error('脚本为空或超过 65536 个 UTF-16 代码单元 / 256 KiB');
    return {name:cleanName(name.slice(0,-3)),source};
  }).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  slots(rows.map(r=>r.name));
  return rows;
}
function predict(map){
  return {map,clamp,
    pad:(i,t,x,z)=>deck(map.pads[i],t,x,z),
    hazard:(i,t)=>obstacle(map.hazards[i],t),
    flight:(y,vy,level)=>{
      const d=vy*vy+2*map.gravity*(y-level);
      if(d<0)return null;
      const t=(vy+Math.sqrt(d))/map.gravity;
      return t<0?null:t;
    }};
}
function compare(a,b){
  return b.metres-a.metres || Number(b.reason==='finish')-Number(a.reason==='finish') ||
    (a.reason==='finish'?a.seconds-b.seconds:0) || b.saves-a.saves;
}
function table(m){
  const list=m.crew.map((g,i)=>({i,name:m.names[i],...result(g)})).sort(compare);
  for(let j=0;j<list.length;j++)list[j].rank=j&&compare(list[j],list[j-1])===0?list[j-1].rank:j+1;
  return list;
}
async function match(value,players=[]){
  const seed=seedKey(value),custom=slots(players),plan=await planFor(seed);
  const names=NAMES.map((name,i)=>custom[i]??name);
  const crew=lineup(plan,names.map((name,skin)=>({name:(skin+1)+' '+name,skin})));
  const api=predict(crew[0].map);
  const pilots=TRAITS.map(([lead,line])=>tide({lead,line}));
  const m={seed,custom,names,crew,rule:plan.rule,tick:0,ended:false};
  m.advance=(input=[])=>{
    if(m.ended)throw Error('比赛已结束');
    const moves=crew.map((g,i)=>{
      if(g.done)return null;
      if(i<custom.length){
        if(!input[i])throw Error('缺少 '+(i+1)+' 号第 '+m.tick+' 拍动作');
        return input[i];
      }
      // Built-in pilots do not use neighbouring bodies or future states.
      const a=pilots[i](observe(g,crew,null,true),api);
      return [a.run,a.side,!!a.jump,!!a.brace];
    });
    stepAll(crew,moves);
    m.tick++;
    m.ended=crew.every(g=>g.done);
    if(m.tick>=timeout&&!m.ended)throw Error('赛钟与物理步不一致');
  };
  return m;
}
// Store inputs for manual and imported seats only. Built-ins are deterministic.
// Never include any script, path, system clock or account identifier.
function record(m){
  if(!m.ended)throw Error('请先跑完比赛');
  return {edition:EDITION,course:VERSION,kernel:COURSE.kernel,seed:m.seed,
    players:m.custom,controls:m.custom.map((_,i)=>m.crew[i].commands),results:table(m)};
}
function validate(v){
  if(v?.edition!==EDITION||v.course!==VERSION||v.kernel!==COURSE.kernel)throw Error('请使用本版导出的比赛记录');
  const names=slots(v.players);
  if(!Number.isInteger(v.seed)||seedKey(v.seed)!==v.seed||!Array.isArray(v.controls)||
    v.controls.length!==names.length||!Array.isArray(v.results)||v.results.length!==size)
    throw Error('记录格式有误');
  for(const seq of v.controls){
    if(!Array.isArray(seq)||seq.length<1||seq.length>timeout)throw Error('动作数量有误');
    for(const step of seq)if(command(step).some((u,i)=>u!==step[i]))throw Error('记录中的动作超出范围');
  }
  return v;
}
function replayStep(m,v){
  m.advance(v.controls.map(seq=>seq[m.tick]));
}
function verify(m,v){
  if(!m.ended||JSON.stringify(record(m))!==JSON.stringify(v))
    throw Error('记录与实算结果不同，请核对文件及游戏版本');
}
module.exports={EDITION,NAMES,match,record,table,validate,replayStep,verify,scripts};
