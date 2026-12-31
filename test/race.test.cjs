'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {planFor,freshSeed,seedKey}=require('../engine/luck');
const {match,record,replayStep,verify,validate,scripts}=require('../engine/match');
const {RULES}=require('../engine/rules');
const {GOAL,HZ,LIMIT,stages}=require('../engine/course');

test('种子边界与七种全场规则', async()=>{
  assert.equal(seedKey(' 0000 '),0);
  assert.equal(seedKey('4294967295'),4294967295);
  for(const s of ['','-1','+2','4e3','123.5','4294967296','00000000000'])assert.throws(()=>seedKey(s));
  const x=freshSeed();
  assert.notEqual(freshSeed(x),x);
  for(let i=0;i<7;i++)assert.equal((await planFor(i)).rule,RULES[i]);
  const a=await planFor(0),b=await planFor(7);
  assert.equal(a.rule,b.rule);
  assert.notDeepEqual(a.grid,b.grid);
  assert.notDeepEqual([...a],[...b]);
});
test('文件名固定席位，拦截重名和非法输入',()=>{
  const file=name=>({name,source:'function decide(){return {run:1,side:0}}'});
  assert.deepEqual(scripts([file('b.js'),file('a.js')]).map(r=>r.name),['a','b']);
  assert.throws(()=>scripts([file('a.js'),file('a.js')]));
  assert.throws(()=>scripts([file('../a.js')]));
  assert.throws(()=>scripts([file('a.exe')]));
  assert.throws(()=>validate({}));
});
test('两个独立的 16 猫世界逐拍对照，包含碰撞和浮板',async()=>{
  const a=await match(2027),b=await match(2027);
  assert.equal(stages.length,45);
  assert.equal(a.crew.length,16);
  assert.equal(new Set(a.crew.map(g=>g.grid)).size,16);
  while(!a.ended){a.advance();b.advance()}
  assert.ok(b.ended);
  assert.ok(a.tick<=HZ*LIMIT);
  const data=validate(JSON.parse(JSON.stringify(record(a))));
  verify(b,data);
  for(const [i,g] of a.crew.entries()){
    assert.deepEqual(g.commands,b.crew[i].commands);
    assert.deepEqual(g.events,b.crew[i].events);
  }
  const events=a.crew.flatMap(g=>g.events);
  assert.ok(events.some(e=>e.type==='clash'));
  assert.ok(events.some(e=>e.type==='respawn'));
  for(const g of a.crew){
    let splash=null;
    for(const e of g.events){
      if(e.type==='splash')splash=e;
      if(e.type==='respawn')assert.equal(Math.round((e.t-splash.t)*100),500);
    }
  }
  assert.equal(data.results[0].metres,GOAL);
  assert.equal(data.results[0].seconds,194.08);
  assert.equal(data.results.filter(r=>r.reason==='finish').length,14);
  data.results[0].metres--;
  assert.throws(()=>verify(b,data));
});
test('手操记录可按拍复现，先核验前十秒',async()=>{
  const a=await match(0,['小猫']),b=await match(0,['小猫']);
  for(let i=0;i<10*HZ;i++)a.advance([[1,i<6?.2:0,i===15,false]]);
  const data={controls:[a.crew[0].commands]};
  while(b.tick<a.tick)replayStep(b,data);
  assert.deepEqual(a.crew.map(g=>[g.best,g.events]),b.crew.map(g=>[g.best,g.events]));
});
