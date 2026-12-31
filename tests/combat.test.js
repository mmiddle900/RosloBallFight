const test = require('node:test');
const assert = require('node:assert/strict');
const {create,advance,step,inArc,inLine,halfArc} = require('../combat.js');

function setup(opponent = 'target') {
  const m = create('samurai',opponent);
  const [s,t] = m.fighters;
  Object.assign(s,{ x:2,y:5,dx:1,dy:0 });
  Object.assign(t,{ x:7,y:5,dx:-1,dy:0 });
  return {m,s,t};
}
const near = (n,x) => assert.ok(Math.abs(n-x)<1e-7, n+' differs from '+x);

test('slash triggers at two cells and covers three cells with a 150 degree arc', () => {
  const {m,s,t} = setup();
  s.slash = 0;
  t.x = 4.3;
  advance(m,step);
  assert.equal(t.hp,9999);
  assert.equal(inArc(s,t,0,3),true);
  const point = angle => ({x:s.x+2.5*Math.cos(angle),y:s.y+2.5*Math.sin(angle)});
  assert.ok(inArc(s,point(halfArc),0,3));
  assert.ok(!inArc(s,point(-halfArc-.01),0,3));
  advance(m,step);
  advance(m,step);
  assert.equal(t.hp,9999-185);
  assert.equal(s.slash,3);
  assert.equal(m.stop,0);
  assert.ok(m.shake>0);
  const position=t.x;
  advance(m,.05);
  assert.notEqual(t.x,position);
  advance(m,.42);
  assert.equal(t.flash,0);
  assert.equal(s.attack,null);
  assert.notEqual(t.x,position);
});

test('thrust waits for the forward 1x10 lane and applies one bleed per hit', () => {
  const {m,s,t} = setup();
  assert.ok(inLine(s,{x:12,y:5.5},0));
  assert.ok(!inLine(s,{x:12.1,y:5},0));
  assert.ok(!inLine(s,{x:7,y:5.51},0));
  assert.ok(!inLine(s,{x:1,y:5},0));
  s.thrust=0;
  s.dx=0;
  s.dy=1;
  advance(m,step);
  assert.equal(t.hp,9999);
  assert.equal(s.attack,null);
  s.dx=1;
  s.dy=0;
  advance(m,step);
  assert.equal(t.hp,9849);
  assert.ok(Math.abs(s.attack.angle)<.05);
  assert.equal(t.bleed,1);
  assert.equal(s.thrust,8);
  s.mist=0;
  advance(m,.25);
  assert.equal(s.smoke,0);
  advance(m,.25);
  assert.ok(s.smoke>0);
});

test('thrust uses existing stacks before adding one', () => {
  for (const n of [0,1,3,7]) {
    const {m,s,t}=setup();
    t.bleed=n;
    s.thrust=0;
    advance(m,step);
    assert.equal(t.hp,9999-150-25*n);
    assert.equal(t.bleed,n+1);
  }
});

test('mist triggers at the one-cell edge without pulling the enemy', () => {
  const {m,s,t}=setup();
  s.smoke=3;
  s.stun=t.stun=.2;
  t.x=s.x+1.501;
  advance(m,step);
  assert.equal(m.combo,null);
  t.x=s.x+1.5;
  advance(m,step);
  assert.equal(m.combo.attackers[0],s);
  near(t.x-s.x,1.5);
  assert.equal(m.fx.find(e=>e.shape==='mist').reach,1);
});

test('mist reduces speed immediately to 0.8 then fully restores it after 3s', () => {
  const {m,s,t}=setup();
  t.y=1;
  t.stun=4; // Isolate speed from random wall rebounds.
  s.mist=0;
  advance(m,step);
  assert.equal(s.smoke,3);
  const start=s.x;
  advance(m,1);
  near(s.x-start,.8);
  advance(m,2);
  assert.equal(s.smoke,0);
  const after=s.x;
  advance(m,.25);
  near(s.x-after,2);
});

test('mist collision produces 20 cuts, one 300 hit and 50 cells/s until the first wall', () => {
  const {m,s,t}=setup();
  s.smoke=3;
  t.x=3;
  const cuts=new Set();
  for(let i=0;i<120;i++){
    advance(m,step);
    for(const e of m.fx) if(e.type==='cut') cuts.add(e.count);
    if(i<119) {
      assert.equal(t.hp,9999);
      assert.ok(!m.fx.some(e=>e.type==='mistFinish'));
    }
  }
  assert.equal(cuts.size,20);
  const finish=m.fx.filter(e=>e.type==='mistFinish');
  assert.equal(finish.length,1);
  near(finish[0].x+finish[0].reach*Math.cos(finish[0].angle),t.x);
  near(finish[0].y+finish[0].reach*Math.sin(finish[0].angle),t.y);
  assert.equal(finish[0].age,0);
  assert.equal(t.bleed,3);
  assert.equal(t.hp,9699);
  assert.equal(m.combo,null);
  while(m.stop>0) advance(m,step);
  assert.equal(finish[0].age,0);
  const start=t.x;
  advance(m,step);
  near(t.x-start,50*step);
  for(let i=0;i<20 && t.push;i++) advance(m,step);
  assert.equal(t.push,null);
  near(t.x,9.5);
  advance(m,step);
  assert.ok(t.x<9.5);
  near(Math.hypot(t.x-9.5,t.y-5),8*step);
  assert.equal(t.hp,9699);
});

test('mirror match supports simultaneous attacks and draw', () => {
  const {m,s,t}=setup('samurai');
  s.hp=t.hp=150;
  s.thrust=t.thrust=0;
  advance(m,step);
  assert.equal(s.hp,0);
  assert.equal(t.hp,0);
  assert.equal(m.over,true);
  advance(m,2);
  assert.equal(m.fx.length,0);
});

test('P2 can attack, restarting resets the state and fighters stay in bounds', () => {
  const m = create('target','samurai');
  const [a,b]=m.fighters;
  Object.assign(b,{dx:-1,dy:0,thrust:0});
  advance(m,step);
  assert.equal(a.bleed,1);
  assert.equal(b.hp,2000);
  assert.equal(create('target','samurai').fighters[0].bleed,0);
  for(let i=0;i<1800;i++) {
    advance(m,1/30);
    for(const f of m.fighters) {
      assert.ok(f.x>=.5 && f.x<=9.5 && f.y>=.5 && f.y<=9.5);
      near(Math.hypot(f.dx,f.dy),1);
    }
  }
});

function soldier(opponent='target') {
  const m=create('majorJoe',opponent);
  const [joe,t]=m.fighters;
  Object.assign(joe,{x:2,y:5,dx:1,dy:0});
  Object.assign(t,{x:6,y:5,dx:-1,dy:0});
  return {m,joe,t};
}
function ticks(m,n) {
  for(let i=0;i<n;i++) advance(m,step);
}

test('Joe fires at 10 Hz, deals 5 and leaves a short trail without continuous shake', () => {
  const {m,joe,t}=soldier();
  advance(m,step);
  const shot=m.projectiles[0];
  near(Math.hypot(shot.vx,shot.vy),50);
  near(shot.angle,joe.aim);
  assert.equal(joe.hp,2000);
  assert.ok(m.time-joe.thrownAt > .76);
  ticks(m,8);
  assert.equal(t.hp,9994);
  assert.equal(t.wounds.length,1);
  assert.ok(m.fx.some(e=>e.shape==='rifle' && e.length>0));
  ticks(m,3);
  assert.equal(m.shake,0);
  assert.equal(m.sounds.length,1);
  advance(m,step);
  assert.equal(m.sounds[1].type,'rifle');
});

test('grenade follows its arc, bursts at a wall, and stuns only within 2.5 cells', () => {
  for(const inside of [true,false]){
    const {m,joe,t}=soldier();
    Object.assign(joe,{grenade:0,rifle:2});
    advance(m,step);
    const g=m.projectiles[0];
    assert.equal(joe.grenade,8);
    assert.equal(joe.thrownAt,m.time);
    near(g.vy,-6);
    advance(m,step);
    near(g.vy,-6+18*step);
    Object.assign(t,{x:inside ? 7.4 : 7.2,dx:0,dy:1});
    Object.assign(g,{origin:{x:9.8,y:t.y},age:0,initialVy:0});
    advance(m,step);
    assert.equal(m.projectiles.length,0);
    assert.equal(t.hp,inside ? 9749 : 9999);
    assert.equal(t.stun,inside ? .5 : 0);
    assert.equal(m.fx.find(e=>e.shape==='blast').reach,2.5);
    assert.deepEqual(m.sounds.map(e=>e.type),['grenade','explosion']);
  }
});

test('charge tracks until launch, blocks rifle and grenade, pins and releases a moving target', () => {
  const {m,joe,t}=soldier();
  Object.assign(joe,{bayonet:0,grenade:0});
  Object.assign(t,{x:8,y:6,dx:0,dy:-1});
  advance(m,step);
  const x=joe.x, y=joe.y;
  assert.equal(joe.bayonet,12);
  ticks(m,179);
  assert.equal(joe.charge.phase,'prepare');
  near(joe.x,x);
  near(joe.y,y);
  const angle=Math.atan2(t.y-y,t.x-x);
  advance(m,step);
  near(Math.atan2(joe.dy,joe.dx),angle);
  near(Math.hypot(joe.x-x,joe.y-y),100*step);
  for(let i=0;joe.charge && i<20;i++) advance(m,step);
  assert.equal(joe.charge,null);
  assert.deepEqual(m.sounds.map(e=>e.type),['bayonetReady','bayonetDash','bayonetHit']);
  assert.ok(m.fx.some(e=>e.shape==='bayonet' && e.length>1));
  assert.equal(t.hp,9774);
  assert.equal(t.pin,1.25);
  const fixed=[t.x,t.y];
  joe.grenade=8;
  ticks(m,149);
  assert.deepEqual([t.x,t.y],fixed);
  advance(m,step);
  assert.equal(t.pin,0);
  near(Math.hypot(t.dx,t.dy),1);
  near(Math.hypot(t.x-fixed[0],t.y-fixed[1]),8*step);
});

test('mist blocks rifle and blast damage including wounds', () => {
  const {m,joe,t}=soldier('samurai');
  joe.grenade=0;
  advance(m,step);
  const g=m.projectiles.find(p=>p.type==='grenade');
  t.smoke=2;
  Object.assign(g,{origin:{x:9.8,y:t.y},age:0,life:Infinity});
  ticks(m,84);
  assert.equal(m.fx.some(e=>e.type==='explosion'),false);
  assert.equal(m.sounds.filter(e=>e.type==='rifle').length,1);
  assert.equal(t.hp,2000);
  assert.equal(t.wounds.length,0);
});

test('mist suppresses rifle recoil timer and firing on either side until reacquisition', ctx => {
  ctx.mock.method(Math,'random',()=>.5); // Parallel paths keep mist from capturing Joe.
  for (const side of [0,1]) {
    const m = side ? create('samurai','majorJoe') : create('majorJoe','samurai');
    const joe=m.fighters[side], s=m.fighters[1-side];
    s.mist=0;
    joe.stun=.0;
    s.dx=joe.dx=0;
    s.dy=joe.dy=1;
    for(let i=0;i<360;i++){
      advance(m,step);
      assert.equal(joe.rifle,0);
      assert.ok(!m.fx.some(e=>e.type==='brass'));
    }
    assert.ok(!m.sounds.some(e=>e.type==='rifle'));
    advance(m,step);
    assert.equal(joe.rifle,.1);
    assert.equal(m.sounds.filter(e=>e.type==='rifle').length,1);
  }
});

test('unseen samurai cannot trigger targeting, and is reacquired after mist', () => {
  const {m,joe,t}=soldier('samurai');
  t.smoke=2;
  joe.grenade=joe.bayonet=0;
  ticks(m,10);
  assert.equal(m.projectiles.length,0);
  assert.equal(joe.charge,null);
  t.smoke=0;
  advance(m,step);
  assert.equal(joe.charge.phase,'prepare');
  t.smoke=2;
  advance(m,step);
  assert.equal(joe.charge,null);
});

test('grenade keeps falling past two cells until impact at the bottom wall', () => {
  for (const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
    const {m,joe,t}=soldier();
    Object.assign(joe,{x:5,y:5,grenade:0,rifle:10,stun:.1});
    Object.assign(t,{x:5+4*Math.cos(angle),y:5+4*Math.sin(angle),stun:10});
    ticks(m,12);
    const g=m.projectiles[0];
    const origin={...g.origin};
    const aim=Math.atan2(t.y-joe.y,t.x-joe.x);
    t.x=.5;t.y=.5;
    ticks(m,80);
    near(g.x-origin.x,2*Math.cos(aim));
    near(g.y-origin.y,2*Math.sin(aim));
    assert.equal(m.projectiles.length,1);
    const x=g.x;
    for(let i=0;i<150 && m.projectiles.includes(g);i++){
      const y=g.y;
      advance(m,step);
      near(g.x,x);
      assert.ok(g.y>y);
    }
    assert.ok(!m.projectiles.includes(g));
    near(g.y,9.81);
    near(m.fx.find(e=>e.type==='explosion').y,9.81);
    assert.equal(m.sounds.filter(e=>e.type==='explosion').length,1);
  }
});

test('simultaneous charges stop one diameter apart even if they would cross', () => {
  const {m,joe,t}=soldier('majorJoe');
  for(const f of m.fighters) f.bayonet=0;
  t.x=3.7;
  ticks(m,181);
  assert.equal(joe.pin,1.25);
  assert.equal(t.pin,1.25);
  near(t.x-joe.x,1);
  assert.equal(joe.hp,1775);
  assert.equal(t.hp,1775);
  ticks(m,149);
  near(t.x-joe.x,1);
});

test('Joe mirror match stays finite and releases all temporary effects', () => {
  const {m}=soldier('majorJoe');
  for(let i=0;i<120*90 && !m.over;i++) {
    advance(m,step);
    for(const f of m.fighters) {
      near(Math.hypot(f.dx,f.dy),1);
      assert.ok(f.x>=.5 && f.x<=9.5 && f.y>=.5 && f.y<=9.5);
    }
    assert.ok(m.fx.length<100);
    m.sounds.length=0;
  }
  assert.ok(m.over);
  advance(m,1);
  assert.equal(m.fx.length,0);
});

test('wall bounce offsets the reflection by up to 30 degrees without changing speed', ctx => {
  const m=create('target','target');
  const [a,b]=m.fighters;
  b.stun=10;
  let roll;
  const random=ctx.mock.method(Math,'random',()=>roll);
  for (roll of [0,.25,.5,.75,1-1e-10]) {
    Object.assign(a,{x:9.49,y:5,dx:1,dy:0});
    advance(m,step);
    const expected=Math.PI+(2*roll-1)*Math.PI/6;
    near(a.dx,Math.cos(expected));
    near(a.dy,Math.sin(expected));
    advance(m,step);
    near(Math.hypot(a.x-9.5,a.y-5),8*step);
  }
  assert.equal(random.mock.callCount(),5);
});

test('corners reflect both axes once and glancing hits stay inside', ctx => {
  const m=create('target','target');
  const [a,b]=m.fighters;
  b.stun=10;
  const rolls=[.75,0,.75];
  const random=ctx.mock.method(Math,'random',()=>rolls.shift() ?? .5);
  Object.assign(a,{x:.51,y:.51,dx:-Math.SQRT1_2,dy:-Math.SQRT1_2});
  advance(m,step);
  near(Math.atan2(a.dy,a.dx),Math.PI/3);
  assert.equal(random.mock.callCount(),1);
  Object.assign(a,{x:5,y:.501,dx:Math.cos(.02),dy:-Math.sin(.02)});
  advance(m,step);
  near(Math.atan2(a.dy,a.dx),.02+Math.PI/12);
  advance(m,step);
  assert.ok(a.y>.5);
  assert.equal(random.mock.callCount(),3);
});

test('fighter impacts give each moving fighter an independent offset only on approach', ctx => {
  const m=create('target','target');
  const [a,b]=m.fighters;
  Object.assign(a,{x:4,dx:1,dy:0});
  Object.assign(b,{x:5.1,dx:-1,dy:0});
  const rolls=[0,.75];
  const random=ctx.mock.method(Math,'random',()=>rolls.shift() ?? .5);
  advance(m,step);
  near(Math.atan2(a.dy,a.dx),5*Math.PI/6);
  near(Math.atan2(b.dy,b.dx),Math.PI/12);
  near(Math.hypot(a.dx,a.dy),1);
  near(Math.hypot(b.dx,b.dy),1);
  Object.assign(a,{x:4,y:5});
  Object.assign(b,{x:4.87,y:5});
  advance(m,step);
  assert.equal(random.mock.callCount(),2);
  near(Math.hypot(b.x-a.x,b.y-a.y),1);
});

test('glancing contact with a stunned fighter rerolls an inward offset and leaves the target fixed', ctx => {
  const m=create('target','target');
  const [a,b]=m.fighters;
  const v=Math.sqrt(1-.01);
  Object.assign(a,{x:4,y:5-v*8*step,dx:.1,dy:v});
  Object.assign(b,{x:5,y:5,dx:1,dy:0,stun:1});
  const rolls=[0,.75];
  const random=ctx.mock.method(Math,'random',()=>rolls.shift() ?? .5);
  advance(m,step);
  near(Math.atan2(a.dy,a.dx),Math.atan2(v,-.1)+Math.PI/12);
  assert.deepEqual([b.x,b.y,b.dx,b.dy],[5,5,1,0]);
  assert.equal(random.mock.callCount(),2);
});

test('mist adds three bleed stacks once at the finisher and preserves previous stacks', () => {
  const {m,s,t}=setup();
  s.smoke=3;
  t.x=3;
  t.bleed=2;
  ticks(m,119);
  assert.equal(t.bleed,2);
  ticks(m,1);
  assert.equal(t.bleed,5);
  while(m.stop>0) advance(m,step);
  const hp=t.hp;
  ticks(m,120);
  assert.equal(t.bleed,5);
  assert.equal(t.hp,hp-5);
});

test('bundle launches three grenades every 35s independently of the ordinary grenade', () => {
  const {m,joe}=soldier();
  joe.rifle=joe.bayonet=joe.grenade=100;
  ticks(m,35*120-1);
  assert.equal(m.projectiles.length,0);
  ticks(m,1);
  near(joe.bundleAt,35);
  near(joe.grenade,65);
  assert.equal(joe.bundle,35);
  assert.deepEqual(m.projectiles.map(p=>p.type),Array(3).fill('grenade'));
  ticks(m,35*120);
  near(joe.bundleAt,70);
  assert.equal(m.projectiles.length,3);
  assert.equal(m.sounds.filter(e=>e.type==='grenade').length,2);
});

test('bundle follows the same ballistic arc toward 1, 3 and 5 cells, then falls to the wall', () => {
  for(const side of [0,1]) {
    const m=side ? create('target','majorJoe') : create('majorJoe','target');
    const joe=m.fighters[side],t=m.fighters[1-side];
    Object.assign(joe,{x:side?8:2,y:6,stun:step,bundle:0,rifle:10,dx:0,dy:1});
    Object.assign(t,{x:side?2:8,y:3,stun:10});
    advance(m,step);
    const angle=Math.atan2(t.y-joe.y,t.x-joe.x);
    const shots=[...m.projectiles];
    assert.equal(shots.length,3);
    Object.assign(t,{x:5,y:9,smoke:3});
    for (const fraction of [.5,1]) {
      ticks(m,40);
      for (const [i,p] of shots.entries()) {
        assert.equal(p.side,side);
        near(p.x-p.origin.x,(2*i+1)*fraction*Math.cos(angle));
        near(p.y-p.origin.y,(2*i+1)*fraction*Math.sin(angle)-(fraction===.5?1:0));
      }
    }
    ticks(m,140);
    assert.equal(m.projectiles.length,0);
    assert.equal(m.sounds.filter(e=>e.type==='explosion').length,3);
    for (const p of shots) near(p.y,9.81);
  }
});

test('bundle waits for a visible target, then all three can be parried like ordinary grenades', () => {
  const {m,joe,t}=soldier('robot333');
  Object.assign(joe,{bundle:0,rifle:2});
  Object.assign(t,{x:4,smoke:1,metal:0});
  ticks(m,1);
  assert.equal(m.projectiles.length,0);
  t.smoke=0;
  ticks(m,1);
  assert.equal(m.projectiles.length,3);
  assert.ok(m.projectiles.every(p=>p.reflected && p.side===1));
  ticks(m,1);
  assert.equal(joe.hp,2000-3*250);
  assert.equal(joe.stun,.5);
  assert.equal(t.hp,2250);
});
