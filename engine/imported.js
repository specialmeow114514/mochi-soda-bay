'use strict';
const {ready,pilot}=require('./sandbox');
const {match,record,scripts}=require('./match');
const {observe,peer}=require('./physics');
const {LIMIT,HZ}=require('./course');

// Run each submitted script in an independent QuickJS context. Only JSON
// observations and four action values cross this boundary.
async function simulate(seed,inputs,progress=()=>{}){
  const rows=inputs.length?scripts(inputs):[];
  const m=await match(seed,rows.map(r=>r.name));
  const pilots=[],Q=rows.length?await ready():null;
  let seat=-1;
  try{
    for(let i=0;i<rows.length;i++){
      seat=i;
      pilots.push(pilot(Q,rows[i].source,m.crew[i].map));
    }
    while(!m.ended){
      const cache=new Map();
      if(rows.length>1)for(const g of m.crew)if(!g.done)cache.set(g,peer(g));
      const actions=pilots.map((bot,i)=>{
        seat=i;
        const g=m.crew[i];
        return g.done?null:bot.act(observe(g,m.crew,cache));
      });
      seat=-1;
      m.advance(actions);
      if(m.tick%50===0)progress(m.tick/(LIMIT*HZ));
    }
    return record(m);
  }catch(e){
    const who=seat<0?'':rows[seat].name+' 在 '+(m.tick/HZ).toFixed(2)+' 秒 · ';
    throw Error(who+e.message);
  }finally{
    for(const bot of pilots)bot.close();
  }
}
module.exports={simulate};
