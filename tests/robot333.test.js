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

test('Robot - 333 has 2500 HP and independent timers on both sides', () => {
  const m=create('robot333','robot333');
  Object.assign(m.fighters[0], {dx:1,dy:0});
  Object.assign(m.fighters[1], {dx:-1,dy:0});
  ticks(m,959);
  for (const f of m.fighters) {
    assert.equal(f.hp,2500);
    assert.equal(f.maxHp,2500);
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
    assert.equal(f.hp,2250);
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

test('each pod launches 100 single missiles, never more than 0.1 s apart, at speed 16 for 5 each', () => {
  const {m,r,t}=duel();
  r.metal=60;
  // Identical firing position on each tick makes all 200 projectiles hit.
  const seen=new Set(), launches=[[],[]];
  for (let i=1;i<=26*120;i++) {
    r.x=2-8*step;
    ticks(m,1);
    const fresh=m.projectiles.filter(p=>!seen.has(p));
    for (const p of fresh) {
      const times=launches[p.y<5 ? 0 : 1];
      if (times.length) {
        const interval=i-times.at(-1);
        assert.ok(interval>=1 && interval<=12);
      } else assert.equal(i,15*120);
      times.push(i);
      seen.add(p);
      near(Math.hypot(p.vx,p.vy),16);
      assert.equal(p.type,'missile');
      assert.ok(p.vx>0);
    }
  }
  assert.deepEqual(launches.map(times=>times.length),[100,100]);
  assert.equal(seen.size,200);
  assert.equal(t.hp,9999-200*5);
  assert.equal(m.projectiles.length,0);
  assert.equal(r.salvo,null);
  near(r.pods,4);
});

test('a zero delay fires one shot next tick while the other pod can wait the full 0.1 s', ctx => {
  const {m,r}=duel();
  r.pods=0;
  const delays=[0,.999999];
  ctx.mock.method(Math,'random',()=>delays.shift() ?? .999999);
  ticks(m,1);
  assert.equal(m.projectiles.length,2);
  ticks(m,1);
  assert.deepEqual(r.salvo.map(p=>p.left),[98,99]);
  near(r.salvo[0].firedAt-r.salvo[1].firedAt,step);
  ticks(m,10);
  assert.equal(m.projectiles.length,3);
  ticks(m,1);
  near(r.salvo[1].firedAt,step+.1);
  assert.deepEqual(r.salvo.map(p=>p.left),[98,98]);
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
  assert.deepEqual(r.salvo.map(p=>p.left),[99,99]);
  Object.assign(r,{metal:0,x:4,dx:1});
  r.arms.lock=1;
  for (const pod of r.salvo) pod.wait=0;
  m.projectiles.length=0;
  const hp=t.hp;
  ticks(m,11);
  assert.ok(r.charge);
  assert.equal(t.hp,hp-250);
  assert.deepEqual(r.salvo.map(p=>p.left),[99,99]);
  assert.equal(r.arms.wait,0);
  ticks(m,9);
  assert.equal(r.charge,null);
  assert.deepEqual(r.salvo.map(p=>p.left),[98,98]);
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
  assert.equal(r.hp,2200);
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
