const test = require('node:test');
const assert = require('node:assert/strict');
const {create,advance,step,halfArc,podsScheduled} = require('../combat.js');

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

test('Robot - 333 has 2250 HP and independent timers on both sides', () => {
  const m=create('robot333','robot333');
  Object.assign(m.fighters[0], {dx:1,dy:0});
  Object.assign(m.fighters[1], {dx:-1,dy:0});
  ticks(m,959);
  for (const f of m.fighters) {
    assert.equal(f.hp,2250);
    assert.equal(f.maxHp,2250);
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
    assert.equal(f.hp,2000);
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

test('each pod launches 100 single missiles, never more than 0.1 s apart, at speed 20 for 5 each', () => {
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
      near(Math.hypot(p.vx,p.vy),20);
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

test('a salvo holds a ready sword until the last shot of the slower pod', ctx => {
  const {m,r}=duel();
  ctx.mock.method(Math,'random',()=>.5);
  r.pods=0;
  r.metal=1;
  ticks(m,120);
  assert.equal(r.metal,0);
  assert.equal(r.charge,null);
  assert.ok(r.salvo);
  r.salvo[0].left=0;
  while (r.salvo && m.time<11) {
    ticks(m,1);
    assert.equal(r.charge,null);
    assert.equal(r.attack,null);
  }
  assert.equal(r.salvo,null);
  ticks(m,1);
  assert.equal(r.charge.phase,'dash');
  assert.equal(r.metal,8);
});

test('only the 15s volley fires, and arms take priority at 30s on both sides', () => {
  const m=create('robot333','robot333');
  for (const f of m.fighters) {
    f.metal=100;
    f.hp=f.maxHp=10000;
  }
  ticks(m,15*120);
  for (const f of m.fighters) assert.ok(f.salvo);
  ticks(m,14*120);
  for (const f of m.fighters) {
    assert.equal(f.salvo,null);
    assert.equal(f.arms,null);
    assert.equal(podsScheduled(f),false);
  }
  const launches=m.sounds.filter(s=>s.type==='missiles').length;
  assert.ok(launches>0);
  ticks(m,120);
  for (const f of m.fighters) {
    near(f.arms.opened,30);
    assert.equal(f.salvo,null);
  }
  ticks(m,31*120);
  assert.equal(m.sounds.filter(s=>s.type==='missiles').length,launches);
  assert.equal(m.sounds.filter(s=>s.type==='unfold').length,2);
});

test('arm release cancels unfinished pods but preserves missiles in flight', () => {
  const {m,r}=duel();
  r.pods=0;
  ticks(m,1);
  assert.ok(r.salvo);
  const missiles=[...m.projectiles];
  r.release=0;
  ticks(m,1);
  assert.ok(r.arms);
  assert.equal(r.salvo,null);
  assert.equal(m.projectiles.length,2);
  for (const p of missiles) assert.ok(m.projectiles.includes(p));
  ticks(m,100);
  assert.equal(m.projectiles.length,0);
  assert.equal(m.sounds.filter(s=>s.type==='missiles').length,1);
});

function holdAt(m, r, t, n, range=5) {
  for (let i=0; i<n; i++) {
    Object.assign(r,{x:t.x-range-8*step,y:t.y,dx:1,dy:0});
    ticks(m,1);
  }
}

test('a sword dash keeps scanning and can land all four blades on the same tick as the sword', () => {
  const {m,r,t}=duel();
  r.release=0;
  holdAt(m,r,t,119,3.1);
  r.metal=0;
  ticks(m,1);
  assert.ok(r.charge);
  near(r.arms.lock,119/120);
  ticks(m,1);
  assert.ok(r.charge);
  assert.equal(r.attack.type,'metal');
  assert.equal(r.arms.lock,1);
  assert.equal(r.arms.wait,.1);
  assert.equal(t.hp,9999-250-4*8);
  assert.equal(m.fx.filter(e=>e.type==='dagger').length,4);
});

test('partial scans accumulate, completed scans persist, and re-entry respects the 0.1s cooldown', () => {
  const {m,r,t}=duel();
  r.release=0;
  const hold=(n,range)=>holdAt(m,r,t,n,range);
  hold(61);
  near(r.arms.lock,.5);
  hold(120,5.01);
  assert.equal(r.arms.target,null);
  assert.equal(t.hp,9999);
  hold(59);
  assert.equal(t.hp,9999);
  hold(1);
  assert.equal(t.hp,9999-32);
  hold(10,5.01);
  hold(1);
  assert.equal(t.hp,9999-32);
  hold(1);
  assert.equal(t.hp,9999-64);
  hold(100,5.01);
  assert.equal(t.hp,9999-64);
  hold(1);
  assert.equal(t.hp,9999-96);
  assert.equal(r.arms.lock,1);
});

test('recognition belongs to each individual opponent, including two of the same kind', () => {
  const {m,r,t}=duel();
  r.release=0;
  holdAt(m,r,t,91);
  const other=duel().t;
  m.fighters[1]=other;
  holdAt(m,r,other,30);
  near(r.arms.lock,.25);
  assert.equal(other.hp,9999);
  m.fighters[1]=t;
  holdAt(m,r,t,30);
  assert.equal(r.arms.lock,1);
  assert.equal(t.hp,9999-32);
  m.fighters[1]=other;
  holdAt(m,r,other,1);
  near(r.arms.lock,31/120);
  assert.equal(other.hp,9999);
});

test('mist hides a recognized enemy without resetting progress or granting extra hits', () => {
  const {m,r,t}=duel('samurai');
  r.release=0;
  holdAt(m,r,t,121);
  assert.equal(t.hp,2000-32);
  t.smoke=2;
  holdAt(m,r,t,90);
  assert.equal(t.hp,2000-32);
  assert.equal(r.arms.target,null);
  t.smoke=0;
  holdAt(m,r,t,1);
  assert.equal(t.hp,2000-64);
});

test('mist blocks targeting, then releases the robot after knockback', () => {
  const {m,r,t}=duel('samurai');
  r.release=0;
  ticks(m,1);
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
  assert.equal(r.hp,1950);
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

test('all four arms cut every 12 ticks, reversing smoothly for ten volleys per second', () => {
  const {armPose}=require('../art.js');
  const {m,r,t}=duel();
  r.release=0;
  const blades=()=>m.fx.filter(e=>e.type==='dagger');
  holdAt(m,r,t,120,3);
  assert.equal(blades().length,0);
  let previous;
  for (let volley=1;volley<=10;volley++) {
    holdAt(m,r,t,1,3);
    near(m.time,1+step+(volley-1)*.1);
    assert.equal(t.hp,9999-32*volley);
    assert.equal(m.sounds.filter(s=>s.type==='daggers').length,volley);
    assert.deepEqual(blades().map(e=>e.arm),[0,1,2,3]);
    for (const hit of blades()) {
      assert.equal(hit.source,r);
      assert.equal(hit.target,t);
      const pose=age=>armPose(r,hit.arm,{...hit,age});
      if (previous) {
        const end=previous[hit.arm], next=pose(0);
        for (const key of ['x','y','elbowX','elbowY','extension','blade']) near(next[key],end[key]);
        assert.equal(next.slashDir,-end.slashDir);
      }
      const center=.05+hit.arm*.007;
      const middle=pose(center);
      near(middle.extension,1);
      const tipX=r.x+middle.x+Math.cos(middle.blade)*middle.length;
      const tipY=r.y+middle.y+Math.sin(middle.blade)*middle.length;
      assert.ok(Math.hypot(tipX-t.x,tipY-t.y)<.25);
      assert.ok(Math.abs(pose(center+.02).blade-pose(center-.02).blade)>1);
      assert.deepEqual(pose(.19),armPose(r,hit.arm));
    }
    previous=blades().map(hit=>armPose(r,hit.arm,{...hit,age:.1}));
    holdAt(m,r,t,11,3);
    assert.equal(blades().length,4);
    assert.equal(t.hp,9999-32*volley);
  }
  holdAt(m,r,t,13,5.1);
  assert.equal(blades().length,0);
  assert.equal(t.hp,9999-320);
  holdAt(m,r,t,1,3);
  assert.equal(blades().length,4);
  assert.ok(blades().every(hit=>!hit.from));
});

test('parked arms stay tucked against the hull regardless of facing or wall reflections', () => {
  const {armPose}=require('../art.js');
  const {r}=duel();
  for (let i=0;i<4;i++) {
    const parked=armPose(r,i);
    assert.ok(Math.hypot(parked.x,parked.y)<.7);
    assert.ok(Math.hypot(parked.elbowX,parked.elbowY)<.7);
    const hit={age:.09,angle:Math.PI-.01,x:1,y:5};
    const extended=armPose(r,i,hit);
    for (const dir of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
      r.dx=Math.cos(dir);
      r.dy=Math.sin(dir);
      assert.deepEqual(armPose(r,i),parked);
      assert.deepEqual(armPose(r,i,hit),extended);
    }
  }
});

test('a lost target cannot pull a retracting arm to a new spot or retrigger it', () => {
  const {armPose}=require('../art.js');
  const {m,r,t}=duel();
  r.release=0;
  holdAt(m,r,t,122,3);
  const hit=m.fx.find(e=>e.type==='dagger');
  const point=[hit.x,hit.y];
  t.x=.51;
  t.y=.51;
  ticks(m,1);
  assert.equal(hit.target,null);
  // The robot is moving right. Keep this target beyond five cells throughout.
  t.x=.6;
  t.y=8.9;
  ticks(m,10);
  assert.deepEqual([hit.x,hit.y],point);
  const pose=armPose(r,hit.arm,hit);
  assert.ok(Math.hypot(pose.x,pose.y)<=5.9);
  ticks(m,25);
  assert.equal(m.fx.some(e=>e.type==='dagger'),false);
  assert.equal(t.hp,9999-32);
});

test('a brief exit and re-entry resumes at the retracting pose without a jump', () => {
  const {armPose}=require('../art.js');
  const {m,r,t}=duel();
  r.release=0;
  holdAt(m,r,t,121,3);
  const hit=m.fx.find(e=>e.type==='dagger');
  t.x=.51;
  t.y=.51;
  ticks(m,16);
  assert.equal(hit.target,null);
  assert.equal(t.hp,9999-32);
  t.x=r.x;
  t.y=r.y+3;
  ticks(m,1);
  const next=m.fx.find(e=>e.type==='dagger');
  assert.equal(t.hp,9999-64);
  const last=armPose(r,0,hit), first=armPose(r,0,next);
  assert.ok(last.extension>0 && last.extension<1);
  for (const key of ['x','y','elbowX','elbowY','blade']) near(first[key],last[key]);
});
