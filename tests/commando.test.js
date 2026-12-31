const test=require('node:test');
const assert=require('node:assert/strict');
const {create,advance,step,hidden,inOperation}=require('../combat');

function setup(x=9,y=5){
  const m=create('commando','target');
  const [f,t]=m.fighters;
  Object.assign(f,{slowPct:100,slowTicks:20000});
  Object.assign(t,{x,y,stun:100});
  return {m,f,t};
}
test('Operation hits both diagonals once at 3 s, lands at center at 5 s',()=>{
  for(const [x,y,dmg] of [[5,5,200],[1,9,200],[2,3.41,200],[2,3.42,0]]){
    const {m,f,t}=setup(x,y);
    advance(m,3-step);
    assert.equal(t.hp,t.maxHp);
    advance(m,step);
    assert.equal(t.maxHp-t.hp,dmg);
    advance(m,2-step);
    assert.ok(hidden(f));
    advance(m,step);
    assert.deepEqual([hidden(f),f.x,f.y,f.hp],[false,5,5,2000]);
  }
});
test('Commando training fires at 80 tiles/s, hits for 35 once per second',()=>{
  const {m,t}=setup();
  advance(m,6);
  assert.equal(m.projectiles[0].vx,80);
  advance(m,.99);
  assert.equal(t.maxHp-t.hp,35);
  advance(m,.1);
  assert.equal(t.maxHp-t.hp,70);
});
test('Knife at exactly three tiles deals 75 and pins movement for 0.35 seconds',()=>{
  const {m,t}=setup(8);
  advance(m,6);
  assert.equal(t.maxHp-t.hp,75);
  assert.equal(t.rooted,.35);
  Object.assign(t,{stun:0,dx:1,dy:0});
  advance(m,.35-step);
  assert.ok(t.rooted>0);
  assert.equal(t.x,8);
  advance(m,step);
  assert.equal(t.rooted,0);
  assert.ok(t.x>8);
});
test('Dead drop waits one second, places one mine and two kits, replaces oldest mine',()=>{
  const {m,f}=setup();
  advance(m,11.3);
  assert.equal(f.radio,1);
  const place=y=>f.pending.forEach((s,i)=>Object.assign(s,{x:i+1,y}));
  place(1);
  advance(m,1-step);
  assert.equal(m.supplies.length,0);
  advance(m,step);
  assert.deepEqual(m.supplies.map(s=>s.mine),[true,false,false]);
  const first=m.supplies[0];
  for(let n=2;n<=4;n++){
    advance(m,10.3);
    assert.deepEqual(f.pending.map(s=>s.mine),[true,false,false]);
    place(n);
    advance(m,1);
    assert.equal(m.supplies.filter(s=>!s.mine).length,2*n);
  }
  assert.equal(m.supplies.length,11);
  assert.equal(m.supplies.filter(s=>s.mine).length,3);
  assert.ok(!m.supplies.includes(first));
});
test('Mine triggers only for an enemy, kit reduces remaining operation time by 25%',()=>{
  const {m,f,t}=setup();
  advance(m,5);
  m.supplies.push({mine:true,side:0,x:5,y:5},{mine:false,side:0,x:5,y:5});
  advance(m,step);
  assert.ok(Math.abs(f.operation-(55-step)*.75)<1e-8);
  assert.equal(m.supplies.length,1);
  m.supplies[0].x=9;
  advance(m,step);
  assert.equal(t.maxHp-t.hp,200);
  assert.equal(m.supplies.length,0);
});
test('Start operation at 60 s gives exactly ten fast attacks then normal cooldown',()=>{
  const {m,f,t}=setup(7);
  f.drop=100;
  advance(m,60-step);
  assert.equal(f.burst,0);
  const hp=t.hp;
  advance(m,step);
  for(let i=1;i<=10;i++){
    assert.equal(hp-t.hp,i*75);
    assert.equal(f.burst,10-i);
    if(i<10) advance(m,.1);
  }
  advance(m,1-step);
  assert.equal(hp-t.hp,750);
  advance(m,step);
  assert.equal(hp-t.hp,825);
});

test('Overlapping insertions share one barrage effect',()=>{
  const m=create('commando','commando');
  advance(m,3);
  assert.equal(m.fx.filter(e=>e.type==='barrage').length,1);
  assert.ok(m.fighters.every(f=>f.bombarded && hidden(f)));
  advance(m,2);
  assert.ok(m.fighters.every(f=>!hidden(f) && f.hp===2000));
  assert.ok(!m.fx.some(e=>e.type==='barrage'));
});

test('Burst counter excludes the prior shot and counts both pistol and knife hits',()=>{
  const {m,f,t}=setup();
  advance(m,6.1);
  assert.equal(t.maxHp-t.hp,35);
  f.operation=step;
  advance(m,.57);
  t.x=7;
  advance(m,.5);
  const tally=m.fx.filter(e=>e.type==='damage' && e.rapid);
  assert.equal(tally.length,1);
  assert.equal(tally[0].count,10);
  assert.equal(tally[0].total,5*35+5*75);
  assert.equal(t.maxHp-t.hp,35+tally[0].total);
  assert.equal(m.fx.find(e=>e.type==='notice' && e.name==='코만도 훈련').count,10);
});

test('Operation slows the whole battle through the last attack then restores normal speed',()=>{
  for (const x of [7,9]) {
    const {m,f,t}=setup(x);
    advance(m,5);
    f.operation=step;
    f.training=0;
    const hp=t.hp, stun=t.stun;
    const frame=dt=>advance(m,dt,{realtime:true});
    frame(step);
    assert.ok(inOperation(f));
    for(let i=0;i<10;i++){
      const fx=m.fx.find(e=>e.type==='rapidStrike' && e.age===0);
      assert.equal(fx.knife,x===7);
      assert.equal(f.burst,9-i);
      frame(.2-step);
      assert.ok(inOperation(f));
      assert.equal(f.burst,9-i);
      frame(step);
    }
    assert.equal(inOperation(f),false);
    assert.equal(hp-t.hp,10*(x===7?75:35));
    assert.ok(Math.abs(stun-t.stun-1-step)<1e-8);
    frame(.5);
    assert.ok(Math.abs(m.time-6.5-step)<1e-8);
    assert.ok(!m.fx.some(e=>e.type==='rapidStrike'));
  }
});

test('Two simultaneous operations stay at half speed across frame boundaries',()=>{
  const m=create('commando','commando');
  for(const [side,f] of m.fighters.entries()){
    Object.assign(f,{x:side?8:2,inbound:false,slowPct:100,slowTicks:500,training:.05,operation:.05});
  }
  advance(m,.15,{realtime:true});
  assert.ok(Math.abs(m.time-.1)<1e-8);
  assert.ok(m.fighters.every(inOperation));
  for(let i=0;i<120;i++) advance(m,1/60,{realtime:true});
  assert.ok(Math.abs(m.time-1.15)<1e-8);
  assert.ok(!m.fighters.some(inOperation));
  assert.ok(m.fighters.every(f=>f.maxHp-f.hp===350));
});
