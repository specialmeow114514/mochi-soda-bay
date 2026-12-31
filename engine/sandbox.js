'use strict';
const {scalarMath}=require('./precise');
const {newQuickJSWASMModuleFromVariant}=require('quickjs-emscripten-core');
const variant=require('@jitl/quickjs-singlefile-cjs-release-sync').default;
const {COURSE,clamp,deck,obstacle,gust}=require('./course');
const {command}=require('./physics');
let promise;
function ready(){return promise??=newQuickJSWASMModuleFromVariant(variant);}
// The script lives inside its own QuickJS VM. Only JSON strings cross.
// Keep helper functions self-contained so bundling does not capture host state.
function controller(map,deckAt,obstacleAt,windAt,limit,math,load){
  'use strict';
  const stringify=JSON.stringify,parse=JSON.parse;
  const api={map,height:(y,vy,dt)=>y+vy*dt-.5*map.gravity*dt*dt,flight:(y,vy,targetY)=>{const d=vy*vy+2*map.gravity*(y-targetY);if(d<0)return null;const t=(vy+Math.sqrt(d))/map.gravity;return t<0?null:t;},clamp:limit,pad:(id,t,x,z,cracked)=>deckAt(map.pads[id],t,x,z,cracked,math),wind:(id,t,x,z)=>windAt(map.fans[id],t,x,z,math),hazard:(id,t)=>obstacleAt(map.hazards[id],t,math)};
  let n=8172365;
  Math.random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  globalThis.Date=undefined;
  globalThis.performance=undefined;
  const decide=load();
  if(typeof decide!=='function')throw Error('请定义同步函数 decide(s, api)');
  return function(input){
    const m=decide(parse(input),api);
    if(!m||typeof m!=='object'||m.then)throw Error('decide 需要同步返回动作对象');
    return stringify([m.run,m.side,m.jump??false,m.brace??false]);
  };
}
function controllerSource(source,map){
  return '('+controller.toString()+')('+JSON.stringify(map)+',('+deck.toString()+'),('+obstacle.toString()+'),('+gust.toString()+'),('+clamp.toString()+'),('+scalarMath.toString()+')(),function(){"use strict";\n'+source+'\n;return decide;})';
}
function pilot(Q,source,map=COURSE){
  if(typeof source!=='string'||!source.trim()||source.length>65536)throw Error('脚本为空或超过 65536 个字符');
  const ctx=Q.newContext(),rt=ctx.runtime;
  rt.setMemoryLimit(16*1024*1024);
  rt.setMaxStackSize(384*1024);
  let budget=130,fn,closed=false;
  rt.setInterruptHandler(()=>--budget<=0);
  function checked(z){
    if(!z.error)return z.value;
    let message=budget<=0?'超出计算预算':'脚本执行失败';
    try{
      if(budget>0){
        const v=ctx.getProp(z.error,'message');
        if(ctx.typeof(v)==='string')message=ctx.getString(v).slice(0,160);
        v.dispose();
      }
    }finally{z.error.dispose();}
    throw Error(message);
  }
  function close(){if(closed)return;closed=true;if(fn)fn.dispose();ctx.dispose();}
  try{
    fn=checked(ctx.evalCode(controllerSource(source,map),'bot.js'));
    return {close,act(obs){
      budget=88;
      const input=ctx.newString(JSON.stringify(obs));
      let v;
      try{
        v=checked(ctx.callFunction(fn,ctx.undefined,input));
        if(ctx.typeof(v)!=='string')throw Error('动作格式不正确');
        const raw=ctx.getString(v);
        if(raw.length>128)throw Error('指令超长');
        return command(JSON.parse(raw));
      }finally{input.dispose();v?.dispose();}
    }};
  }catch(e){close();throw e;}
}
module.exports={ready,pilot};
