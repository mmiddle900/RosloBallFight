const test=require('node:test');
const assert=require('node:assert/strict');
const {create,step,advance,roster}=require('../combat');
function setup(){
  const m=create('gww','target'),[f,t]=m.fighters;
  for(const a of m.fighters) Object.assign(a,{dx:1,dy:0,slowPct:100,slowTicks:30000});
  return {m,f,t};
}
test('GWW corner counts once, fifth contact replaces both pairs',()=>{
  const {m,f}=setup();
  for(let i=0;i<5;i++) {
    Object.assign(f,{x:4,y:4}); advance(m,step);
    Object.assign(f,{x:.5,y:.5+i,dx:-1,dy:0});advance(m,.1);
    assert.equal(f.points.length,i%4+1);
  }
  assert.equal(f.points[0].y,4.5);
});
test('Each segment hits only once, samples live HP, and ignores invisible targets',()=>{
  const {m,f,t}=setup();
  f.points=[{x:5,y:.5},{x:5,y:9.5},{x:7,y:.5},{x:7,y:9.5}];
  t.x=5.5;t.smoke=.05;advance(m,step);assert.equal(t.hp,t.maxHp);
  t.smoke=0;advance(m,.1);assert.equal(t.hp,t.maxHp-265);
  f.hp=1500;t.x=7;advance(m,.1);assert.equal(t.hp,t.maxHp-265-205);
  t.x=5;advance(m,.2);assert.equal(t.hp,t.maxHp-470);
});
test('Black mist launches at ten seconds, moves ten cells per second and expires on bounce three',()=>{
  const {m,f,t}=setup();t.y=5;t.x=8;t.hp=9999;
  advance(m,10-step);assert.equal(m.projectiles.length,0);
  advance(m,step);const p=m.projectiles[0];assert.equal(p.r,2);assert.equal(p.vx,10);
  f.hp=1600;advance(m,.6);assert.equal(p.bounces,1);assert.equal(t.hp,9999-3*24);
  advance(m,.6);assert.equal(p.bounces,2);assert.equal(t.hp,9999-6*24);
  f.hp=1400;advance(m,.6);assert.equal(m.projectiles.length,0);
  assert.equal(t.hp,9999-6*24-3*21);
});
test('Mist ticks immediately and every 0.1s, using current HP even across a bounce',()=>{
  const {m,f,t}=setup();f.mist=0;t.x=5;
  advance(m,step);
  advance(m,.05);assert.equal(t.hp,t.maxHp-30);
  f.hp=1500;
  advance(m,.1-step);assert.equal(t.hp,t.maxHp-30);
  advance(m,step);assert.equal(t.hp,t.maxHp-30-22.5);
  t.x=8;
  advance(m,.3);assert.equal(t.hp,t.maxHp-30-22.5*3);
  advance(m,.1-step);assert.equal(t.hp,t.maxHp-30-22.5*3);
  advance(m,step);assert.equal(t.hp,t.maxHp-30-22.5*4);
  advance(m,.1);assert.equal(m.projectiles[0].bounces,1);
  assert.equal(t.hp,t.maxHp-30-22.5*5);
});
test('A second of continuous mist deals ten hits for 15% of caster HP',()=>{
  const {m,f,t}=setup();f.mist=0;
  advance(m,step);
  const p=m.projectiles[0];
  for(let i=0;i<120;i++){
    t.x=p.x+1.5;
    advance(m,step);
    assert.equal(t.hp,t.maxHp-30*(1+Math.floor(i/12)));
  }
  const label=m.fx.find(e=>e.type==='damage' && e.group==='blackMist');
  assert.equal(label.count,10);assert.equal(label.total,300);
});
test('Robot guard cannot counter smoke lines or reflect mist, and keeps its sword ready',()=>{
  const m=create('gww','robot333'),[f,t]=m.fighters;
  for(const a of m.fighters) Object.assign(a,{dx:1,dy:0,slowPct:100,slowTicks:30000});
  t.windup={left:1,angle:Math.PI};
  f.points=[{x:8,y:.5},{x:8,y:9.5}];
  f.mist=0;
  advance(m,.36);
  assert.equal(t.hp,t.maxHp-265-30);
  assert.equal(f.hp,f.maxHp);
  assert.equal(t.parry,null);assert.ok(t.windup.left>0);
  assert.equal(m.projectiles[0].side,f.side);assert.ok(f.points[1].spent);
});
test('Portrait accelerates and deals 150 only once',()=>{
  const {m,f,t}=setup();
  f.hp=1341;advance(m,step);assert.equal(m.projectiles.length,0);
  f.hp=1340;advance(m,step);
  const p=m.projectiles[0];assert.equal(p.model,t.kind);assert.equal(p.speed,.5);
  advance(m,.15);assert.ok(p.speed>.5 && p.speed<30);
  advance(m,1);assert.equal(t.hp,t.maxHp-150);assert.equal(m.projectiles.length,0);
});
test('Portrait counts every crossed 33% threshold once',()=>{
  const {m,f}=setup();
  f.hp=680;advance(m,step);assert.equal(m.projectiles.length,2);
  f.hp=21;advance(m,step);assert.equal(m.projectiles.length,2);
  f.hp=20;advance(m,step);assert.equal(m.projectiles.length,3);
  f.hp=2000;advance(m,step);f.hp=10;advance(m,step);assert.equal(m.projectiles.length,3);
});
test('GWW runs on either side against the whole roster',()=>{
  for(const k of Object.keys(roster)) for(const pair of [['gww',k],[k,'gww']]){
    const m=create(...pair);
    advance(m,30);
    for(const f of m.fighters) assert.ok(Number.isFinite(f.hp+f.x+f.y));
  }
});
test('Mist at a diagonal corner reflects both axes for one bounce',()=>{
  const {m,f,t}=setup();
  Object.assign(f,{x:5,y:5,mist:0});
  Object.assign(t,{x:9,y:9});
  advance(m,step);t.x=1;t.y=9;
  advance(m,.43);const p=m.projectiles[0];
  assert.equal(p.bounces,1);assert.ok(p.vx<0 && p.vy<0);
  assert.ok(Math.abs(Math.hypot(p.vx,p.vy)-10)<1e-6);
});
test('Grasp suspends active smoke and queued portrait',()=>{
  const {m,f,t}=setup();
  f.points=[{x:8,y:.5},{x:8,y:9.5}];
  f.hp=1100;f.claw={at:0,angle:0};
  advance(m,.5);assert.equal(t.hp,t.maxHp);
  assert.equal(f.mist,10);assert.equal(f.portraits,0);
  f.claw=null;advance(m,step);
  assert.equal(t.hp,t.maxHp-157);assert.equal(f.portraits,1);
});
test('Portrait turns after launch, follows changes of direction and hits only once',()=>{
  const {m,f,t}=setup();
  f.hp=1340;
  advance(m,.2);
  const p=m.projectiles[0];
  assert.equal(p.vy,0);
  t.x=.5;t.y=9.5;
  const incoming=p.vx;
  advance(m,step);assert.ok(p.vx>0 && p.vx<incoming && p.vy>0);
  advance(m,.25);assert.ok(p.vx<0 && p.vy>0);
  t.x=9.5;t.y=.5;
  advance(m,.35);assert.ok(p.vx>0 && p.vy<0);
  advance(m,1.5);
  assert.equal(t.hp,t.maxHp-150);assert.equal(m.projectiles.length,0);
});
test('Portrait keeps its lock at the arena wall and resumes after stealth',()=>{
  const {m,f,t}=setup();
  t.x=9.5;f.hp=1340;
  advance(m,step);
  t.smoke=62;t.x=3;t.y=1;f.mist=100;
  advance(m,60);
  const p=m.projectiles[0];
  assert.equal(p.speed,0);assert.equal(p.x,9.5);assert.equal(p.y,5);
  assert.equal(t.hp,t.maxHp);
  t.smoke=0;advance(m,step);assert.ok(p.vx<0 && p.vy<0);
  advance(m,1.6);assert.equal(t.hp,t.maxHp-150);
});
test('Reflected portraits follow the original caster at parry speed',()=>{
  const {m,f,t}=setup();f.hp=1340;
  advance(m,step);t.windup={left:1,angle:Math.PI};
  const p=m.projectiles[0];
  for(let i=0;i<120 && !p.reflected;i++) advance(m,step);
  assert.ok(p.reflected);
  f.y=9;advance(m,step);
  assert.ok(p.vy>0);assert.equal(p.speed,60);
  advance(m,.25);
  assert.equal(f.hp,1190);assert.equal(t.hp,t.maxHp);
});
test('Depleted smoke still has the full collision diameter',()=>{
  for(const hp of [2000,1000,50]){
    const {m,f,t}=setup();f.hp=hp;f.portraits=3;
    advance(m,step);
    if(hp<2000) assert.ok(f.fogDensity>hp/f.maxHp && f.fogDensity<1);
    advance(m,.9);
    assert.ok(Math.abs(f.fogDensity-hp/f.maxHp)<.001);
    t.x=f.x+.91;
    advance(m,step);
    assert.ok(Math.abs(t.x-f.x-1)<1e-8);
  }
});
test('Portrait accelerates according to distance and caps at 30 on a diagonal',()=>{
  const speeds=[];
  for(const separation of [2,4,8,12]){
    const {m,f,t}=setup();
    f.x=f.y=.6;t.x=t.y=.6+separation/Math.SQRT2;
    f.hp=1340;advance(m,step);
    const p=m.projectiles[0];let peak=p.speed;
    for(let i=0;i<240 && m.projectiles.length;i++){
      advance(m,step);
      assert.ok(Math.hypot(p.vx,p.vy)<=30+1e-9);
      peak=Math.max(peak,p.speed);
    }
    speeds.push(peak);
    assert.equal(t.hp,t.maxHp-150);
  }
  assert.ok(speeds.every((v,i)=>!i || v>speeds[i-1]));
  assert.ok(Math.abs(speeds[3]-30)<1e-9);
});
test('Portrait carries momentum into the wall, slides and reacquires the enemy',()=>{
  const {m,f,t}=setup();
  f.hp=1340;advance(m,step);
  const p=m.projectiles[0];
  Object.assign(p,{x:9.45,y:4,vx:17,vy:9});
  t.x=2;t.y=8;
  advance(m,step);
  assert.equal(p.x,9.5);assert.equal(p.vx,0);assert.ok(p.y>4);
  advance(m,step);assert.ok(p.x<9.5);
  advance(m,2);assert.equal(t.hp,t.maxHp-150);assert.equal(m.projectiles.length,0);
});
