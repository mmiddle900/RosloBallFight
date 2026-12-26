const test = require('node:test');
const assert = require('node:assert/strict');
const {create,advance,step,halfArc} = require('../combat.js');

function ticks(m, count) {
  for (let i=0; i<count; i++) advance(m,step);
}
function duel(opponent = 'target') {
  const m=create('robot333',opponent);
  const [r,t]=m.fighters;
  Object.assign(r,{x:2,y:5,dx:1,dy:0});
  Object.assign(t,{x:8,y:5,dx:-1,dy:0,stun:60});
  return {m,r,t};
}
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-7, a+' != '+b);

test('Robot - 333 has 2000 HP and independent timers on both sides', () => {
  const m=create('robot333','robot333');
  Object.assign(m.fighters[0], {dx:1,dy:0});
  Object.assign(m.fighters[1], {dx:-1,dy:0});
  ticks(m,959);
  for (const f of m.fighters) {
    assert.equal(f.hp,2000);
    assert.equal(f.charge,null);
    assert.equal(f.salvo,null);
    assert.equal(f.arms,null);
  }
  ticks(m,1);
  for (const f of m.fighters) {
    assert.equal(f.charge.phase,'dash');
    assert.equal(f.metal,8);
    near(f.pods,7);
    near(f.release,22);
  }
  ticks(m,50);
  for (const f of m.fighters) {
    assert.equal(f.hp,1750);
    assert.equal(f.charge,null);
  }
});

test('an eight-second advance starts the sword dash without an extra tick', () => {
  const {m,r}=duel();
  advance(m,8);
  assert.equal(r.charge.phase,'dash');
  near(m.time,8);
});

test('metal dash travels at 20, slashes once within 3 cells and ends on contact', () => {
  const {m,r,t}=duel();
  r.metal=0;
  ticks(m,1);
  const x=r.x;
  ticks(m,17);
  near(r.x-x,20*17*step);
  assert.equal(t.hp,9999);
  ticks(m,1);
  assert.equal(t.hp,9749);
  assert.ok(r.charge);
  const zone=m.fx.find(e=>e.shape==='slash');
  near(zone.halfAngle,Math.PI*75/180);
  assert.equal(zone.reach,3);
  ticks(m,12);
  near(t.x-r.x,1);
  assert.equal(r.charge,null);
  assert.equal(t.hp,9749);
  const end=r.x;
  ticks(m,1);
  near(end-r.x,8*step);
});

test('metal dash holds its line, checks the full sector and stops at a wall on a miss', () => {
  for (const angle of [halfArc,-halfArc,halfArc+.01,-halfArc-.01]) {
    const {m,r,t}=duel();
    r.metal=0;
    ticks(m,1);
    t.x=r.x+20*step+2.5*Math.cos(angle);
    t.y=r.y+2.5*Math.sin(angle);
    ticks(m,1);
    assert.equal(t.hp,Math.abs(angle)>halfArc ? 9999 : 9749);
    while (r.charge && m.time<1) ticks(m,1);
    assert.equal(r.charge,null);
    near(r.x,9.5);
    near(r.y,5);
    assert.equal(t.hp,Math.abs(angle)>halfArc ? 9999 : 9749);
  }
});

test('two pods fire 100 missiles apiece in 0.2 second waves at speed 16 for 5 each', () => {
  const {m,r,t}=duel();
  r.metal=60;
  // Identical firing position on each tick makes all 200 projectiles hit.
  const seen=new Set(), waves=[];
  for (let i=1;i<=18*120;i++) {
    r.x=2-8*step;
    ticks(m,1);
    const fresh=m.projectiles.filter(p=>!seen.has(p));
    if (!fresh.length) continue;
    const perPod=i===15*120+12*24 ? 4 : 8;
    assert.equal(fresh.filter(p=>p.y<5).length,perPod);
    assert.equal(fresh.filter(p=>p.y>5).length,perPod);
    waves.push(i);
    for (const p of fresh) {
      seen.add(p);
      near(Math.hypot(p.vx,p.vy),16);
      assert.equal(p.type,'missile');
      assert.ok(p.vx>0);
    }
  }
  assert.deepEqual(waves,Array.from({length:13},(_,i)=>1800+24*i));
  assert.equal(seen.size,200);
  assert.equal(t.hp,9999-200*5);
  assert.equal(m.projectiles.length,0);
  assert.equal(r.salvo,null);
  near(r.pods,12);
});

test('dash blocks new abilities and suspends both a running volley and locked blades', () => {
  const {m,r,t}=duel();
  r.release=r.pods=r.metal=0;
  ticks(m,14);
  assert.ok(r.charge);
  assert.equal(r.arms,null);
  assert.equal(r.salvo,null);
  ticks(m,18);
  assert.ok(r.arms);
  assert.equal(r.salvo.left,92);
  Object.assign(r,{metal:0,x:4,dx:1});
  r.arms.lock=1;
  r.salvo.wait=0;
  m.projectiles.length=0;
  const hp=t.hp;
  ticks(m,11);
  assert.ok(r.charge);
  assert.equal(t.hp,hp-250);
  assert.equal(r.salvo.left,92);
  assert.equal(r.arms.wait,0);
  ticks(m,9);
  assert.equal(r.charge,null);
  assert.equal(r.salvo.left,84);
  assert.equal(t.hp,hp-250-4*8);
});

test('arms deploy once at 30s, acquire for one second, cut every half second and lose lock beyond 5', () => {
  const {m,r,t}=duel();
  r.pods=r.metal=100;
  function hold(n, range=5) {
    for(let i=0;i<n;i++) {
      r.x=t.x-range-8*step;
      ticks(m,1);
    }
  }
  hold(3599);
  assert.equal(r.arms,null);
  hold(1);
  near(r.arms.opened,30);
  hold(119);
  assert.equal(t.hp,9999);
  hold(1);
  assert.equal(t.hp,9999-4*8);
  hold(59);
  assert.equal(t.hp,9999-4*8);
  hold(1);
  assert.equal(t.hp,9999-8*8);
  hold(1,5.001);
  assert.equal(r.arms.lock,0);
  hold(119);
  assert.equal(t.hp,9999-8*8);
  hold(1);
  assert.equal(t.hp,9999-12*8);
  hold(30*120,5.1);
  assert.equal(m.sounds.filter(e=>e.type==='unfold').length,1);
});

test('mist breaks lock and blocks targeting, then releases the robot after knockback', () => {
  const {m,r,t}=duel('samurai');
  r.release=0;
  ticks(m,1);
  r.arms.lock=1;
  r.pods=r.metal=0;
  t.smoke=3;
  ticks(m,1);
  assert.equal(r.arms.lock,0);
  assert.equal(r.charge,null);
  assert.equal(m.projectiles.length,0);
  assert.equal(t.hp,2000);
  t.smoke=0;
  ticks(m,1);
  assert.ok(r.charge);
  t.smoke=3;
  ticks(m,195);
  assert.equal(r.charge,null);
  assert.equal(r.push,null);
  assert.equal(r.hp,1700);
  assert.equal(t.hp,2000);
});

test('simultaneous lethal sword attacks resolve as a draw', () => {
  const m=create('robot333','robot333');
  const [a,b]=m.fighters;
  Object.assign(a,{x:3,dx:1,dy:0,hp:250,metal:0});
  Object.assign(b,{x:5,dx:-1,dy:0,hp:250,metal:0});
  ticks(m,1);
  assert.equal(m.over,true);
  assert.deepEqual(m.fighters.map(f=>f.hp),[0,0]);
});
