'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {seedKey,freshSeed}=require('../engine/luck');
const {match,verify,validate,replayStep}=require('../engine/match');
const {simulate}=require('../engine/imported');

const help='node 试跑.cjs [--bot 猫猫.js ...] [--seed 2027] [--check] [--out 比赛.json]\nnode 试跑.cjs --replay 比赛.json';
function read(name,max){
  if(!fs.statSync(name).isFile()||fs.statSync(name).size>max)throw Error('文件过大或无效');
  return new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(name));
}
async function main(args){
  let seed,out,replay,check=false;
  const files=[];
  while(args.length){
    const key=args.shift();
    if(key==='--help'||key==='-h')return console.log(help);
    if(key==='--check'){check=true;continue;}
    if(!args[0]||args[0].startsWith('--'))throw Error('缺少参数\n'+help);
    const value=args.shift();
    if(key==='--bot'){
      if(files.length===16)throw Error('最多 16 席');
      files.push({name:path.basename(value),source:read(value,262144)});
    }else if(key==='--seed')seed=seedKey(value);
    else if(key==='--out')out=value;
    else if(key==='--replay')replay=value;
    else throw Error(help);
  }
  if(replay&&(files.length||seed!==undefined||out))throw Error('复验记录时请只用 --replay');
  if(out&&!/\.json$/i.test(out))throw Error('输出文件名须以 .json 结尾');
  const rec=replay?validate(JSON.parse(read(replay,6*1024*1024))):await simulate(seed??freshSeed(),files);
  console.log(rec.edition+'  种子 '+rec.seed+'  自带脚本 '+rec.players.length+' 席');
  if(check||replay){
    const m=await match(rec.seed,rec.players);
    while(!m.ended)replayStep(m,rec);
    verify(m,rec);
    console.log('全场 16 席复算一致');
  }
  for(const r of rec.results){
    const place=String(r.rank).padStart(2,'0'),id=String(r.i+1).padStart(2,'0');
    console.log(place+'  '+id+'号 '+r.name+'  '+r.metres.toFixed(2)+' m  '+
      (r.reason==='finish'?r.seconds.toFixed(2)+' s':'未完赛')+'  落水 '+r.falls+'  碰撞 '+r.clashes);
  }
  if(out)fs.writeFileSync(out,JSON.stringify(rec)+'\n',{flag:'wx'});
}
main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1;});
