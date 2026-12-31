const test=require('node:test');
const assert=require('node:assert/strict');
const {create,advance,step,treasureBonus}=require('../combat');

function setup(side=0,other='target'){
  const m=side ? create(other,'treasureHunter') : create('treasureHunter',other);
  const f=m.fighters[side], t=m.fighters[1-side];
  for (const a of [f,t]) Object.assign(a,{dx:1,dy:0,slowPct:100,slowTicks:20000});
  return {m,f,t};
}

test('Shovel waits 5s and for a visible enemy in range, then hits once and pushes to the first wall',()=>{
  for(const side of [0,1]) {
    const {m,f,t}=setup(side), sign=side?-1:1;
    assert.equal(f.hp,2000);
    t.x=f.x+2*sign;
    advance(m,5-step);
    assert.equal(t.hp,t.maxHp);
    t.x+=.001*sign;
    advance(m,.5);
    assert.equal(f.shovel,0);
    t.x=f.x+2*sign;
    t.smoke=.1;
    advance(m,.05);
    assert.equal(t.hp,t.maxHp);
    t.smoke=0;t.slowPct=0;t.dx=-sign;
    advance(m,step);
    assert.equal(f.shovel,5);assert.equal(t.hp,t.maxHp-100);
    assert.equal(t.push,true);
    const x=t.x;
    advance(m,step);assert.ok(Math.abs(t.x-x-sign*50*step)<1e-8);
    for(let i=0;i<30 && t.push;i++) advance(m,step);
    assert.equal(t.push,null);assert.equal(t.x,side ? .5 : 9.5);
    assert.equal(t.hp,t.maxHp-100);
  }
});

test('Excavation holds position for a full second and spends no ready shovel until completion',()=>{
  const {m,f,t}=setup();
  advance(m,8-step);
  assert.equal(f.dig,0);assert.equal(f.treasure,0);
  t.x=3.5;advance(m,step);
  assert.equal(f.dig,1);assert.equal(f.excavation,8);
  f.slowPct=0;f.dx=-1;
  const start=f.x;
  advance(m,1-step);
  assert.equal(f.x,start);assert.equal(f.treasure,0);
  assert.equal(t.hp,t.maxHp);assert.equal(f.shovel,0);
  advance(m,step);
  assert.equal(f.x,start);assert.equal(f.dig,0);
  assert.ok(Number.isInteger(f.treasure) && f.treasure>=10 && f.treasure<=50);
  assert.equal(m.sounds.filter(e=>e.type==='dig').length,3);
  assert.equal(t.hp,t.maxHp-100);assert.equal(f.shovel,5);
});

test('Treasure is cumulative, rolls both endpoints and only powers the next attack every 15 seconds',tst=>{
  const {m,f,t}=setup();
  const random=tst.mock.method(Math,'random',()=>0);
  advance(m,9);
  assert.equal(f.treasure,10);
  advance(m,6-step);
  assert.equal(f.empowered,false);
  advance(m,step);
  assert.equal(f.empowered,true);assert.equal(f.knowledge,15);
  random.mock.mockImplementation(()=>.999999);
  advance(m,2);
  assert.equal(f.treasure,60);assert.equal(treasureBonus(f),600);
  t.x=3.8;advance(m,step);
  assert.equal(t.hp,t.maxHp-700);assert.equal(f.empowered,false);
  assert.equal(f.treasure,60);
  while(m.stop>0) advance(m,step);
  t.push=null;
  advance(m,5);
  assert.equal(t.hp,t.maxHp-800);assert.equal(f.treasure,60);
  t.x=8;t.push=null;
  advance(m,30-m.time);
  assert.equal(f.empowered,true);assert.equal(f.treasure,110);
  assert.equal(create('treasureHunter','target').fighters[0].treasure,0);
});

test('Knowledge is applied before a same-tick swing and does not stack multiple pending charges',()=>{
  const {m,f,t}=setup();
  f.treasure=13;f.knowledge=f.shovel=0;t.x=3.5;
  advance(m,step);
  assert.equal(t.hp,t.maxHp-230);
  f.empowered=true;f.knowledge=f.shovel=0;
  advance(m,step);
  assert.equal(t.hp,t.maxHp-460);assert.equal(f.empowered,false);
  assert.equal(f.treasure,13);
});

test('Parry reflects the enhanced hit and prevents the shove',()=>{
  const {m,f,t}=setup(1,'robot333');
  Object.assign(f,{shovel:0,treasure:11,empowered:true});
  Object.assign(t,{x:6.3,windup:{left:1,duration:1,angle:0}});
  advance(m,step);
  assert.equal(f.hp,1790);assert.equal(t.hp,t.maxHp);
  assert.equal(t.push,null);assert.ok(t.parry);
  assert.equal(f.empowered,false);assert.equal(f.treasure,11);
});

test('Mirror hits are symmetric and each hunter has a separate gauge',()=>{
  const {m,f,t}=setup(0,'treasureHunter');
  Object.assign(f,{shovel:0,empowered:true,treasure:9});
  Object.assign(t,{shovel:0,x:3.8,empowered:true,treasure:7});
  advance(m,step);
  assert.equal(f.hp,1830);assert.equal(t.hp,1810);
  assert.ok(f.push && t.push);assert.ok(f.dx<0 && t.dx>0);
  assert.equal(f.treasure,9);assert.equal(t.treasure,7);
});

test('A Horror Man grasp freezes excavation progress and the three timers',()=>{
  const {m,f}=setup();
  f.excavation=0;advance(m,.25);
  const before=[f.dig,f.excavation,f.shovel,f.knowledge];
  f.claw={at:m.time,angle:0};advance(m,.9);
  assert.deepEqual([f.dig,f.excavation,f.shovel,f.knowledge],before);
  assert.equal(f.treasure,0);
  f.claw=null;advance(m,.8);
  assert.ok(f.treasure>=10);
});
