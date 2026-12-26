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
    assert.equal(f.shield,null);
  }
  ticks(m,1);
  for (const f of m.fighters) {
    assert.equal(f.charge.phase,'dash');
    assert.equal(f.metal,8);
    near(f.pods,7);
    near(f.shieldIn,17);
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

test('only the 15s volley fires, and shields take priority at 25s on both sides', () => {
  const m=create('robot333','robot333');
  for (const f of m.fighters) {
    f.metal=100;
    f.hp=f.maxHp=10000;
  }
  ticks(m,15*120);
  for (const f of m.fighters) assert.ok(f.salvo);
  ticks(m,10*120-1);
  for (const f of m.fighters) {
    assert.equal(f.salvo,null);
    assert.equal(f.shield,null);
    assert.equal(podsScheduled(f),false);
  }
  const launches=m.sounds.filter(s=>s.type==='missiles').length;
  assert.ok(launches>0);
  ticks(m,1);
  for (const f of m.fighters) {
    near(f.shield.opened,25);
    assert.equal(f.salvo,null);
  }
  ticks(m,31*120);
  assert.equal(m.sounds.filter(s=>s.type==='missiles').length,launches);
  assert.equal(m.sounds.filter(s=>s.type==='shield').length,2);
});

test('shield activation cancels unfinished pods but preserves missiles in flight', () => {
  const {m,r}=duel();
  r.pods=0;
  ticks(m,1);
  assert.ok(r.salvo);
  const missiles=[...m.projectiles];
  r.shieldIn=0;
  ticks(m,1);
  assert.ok(r.shield);
  assert.equal(r.salvo,null);
  assert.equal(m.projectiles.length,2);
  for (const p of missiles) assert.ok(m.projectiles.includes(p));
  ticks(m,100);
  assert.equal(m.projectiles.length,0);
  assert.equal(m.sounds.filter(s=>s.type==='missiles').length,1);
});

test('mist blocks targeting, then releases the robot after knockback', () => {
  const {m,r,t}=duel('samurai');
  ticks(m,1);
  r.metal=0;
  t.smoke=3;
  ticks(m,1);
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

test('shield halves the remaining sword timer once, then grants a four-second cooldown', () => {
  const {m,r,t}=duel();
  r.shieldIn=step;
  r.metal=6+step;
  ticks(m,1);
  near(r.metal,3);
  ticks(m,359);
  assert.equal(r.charge,null);
  ticks(m,1);
  assert.equal(r.metal,4);
  assert.equal(r.charge.phase,'dash');
  ticks(m,479);
  near(r.metal,step);
  ticks(m,1);
  assert.equal(r.metal,4);
  assert.equal(m.sounds.filter(s=>s.type==='shield').length,1);
  ticks(m,60);
  assert.equal(t.hp,9999-2*162.5);
});

test('the sword penalty starts on shield activation, including during a dash', () => {
  for (const [delay,expected] of [[3*step,250],[2*step,162.5]]) {
    const {m,r,t}=duel();
    Object.assign(r,{x:4.8,metal:0,shieldIn:delay});
    ticks(m,1);
    assert.ok(r.charge && !r.charge.struck);
    ticks(m,1);
    assert.equal(t.hp,t.maxHp-expected);
    assert.equal(m.fx.find(e=>e.type==='damage').amount,expected);
    ticks(m,20);
    assert.equal(t.hp,t.maxHp-expected);
  }
});

test('a shielded sword and a frontal guard each reduce damage by 35%', () => {
  const m=create('robot333','robot333');
  const [a,b]=m.fighters;
  Object.assign(a,{x:3,dx:1,dy:0,metal:0,shieldIn:0});
  Object.assign(b,{x:5,dx:-1,dy:0,metal:0,shieldIn:0});
  ticks(m,1);
  for (const f of m.fighters) {
    assert.equal(f.hp,2250-105.625);
    assert.equal(f.metal,4);
  }
});

test('a mid-dash activation covers the dash heading without interrupting the attack', () => {
  const {m,r,t}=duel();
  Object.assign(r,{metal:0,shieldIn:2*step,x:4});
  ticks(m,1);
  assert.equal(r.charge.angle,0);
  t.x=1;
  shot(m,r,Math.PI);
  ticks(m,1);
  near(r.shield.angle,0);
  near(r.metal,(8-step)/2);
  assert.ok(r.charge);
  assert.equal(r.hp,2245);
  ticks(m,40);
  assert.equal(r.charge,null);
  near(Math.abs(r.shield.angle),Math.PI);
});

test('the shield has no automatic dagger damage even in sustained contact range', () => {
  const {m,r,t}=duel();
  Object.assign(r,{shieldIn:0,metal:60,dx:0,dy:1,x:5});
  ticks(m,1200);
  assert.equal(t.hp,t.maxHp);
  assert.deepEqual(m.sounds.map(s=>s.type),['shield']);
});

function shot(m,r,angle,type='missile') {
  const vx=-Math.cos(angle)*(type==='bullet'?50:20), vy=-Math.sin(angle)*(type==='bullet'?50:20);
  const origin={x:r.x-vx*.05,y:r.y-vy*.05};
  m.projectiles.push({type,side:1-r.side,origin,angle:angle+Math.PI,vx,vy,life:1,
    x:r.x-vx*(step+.009),y:r.y-vy*(step+.009)});
}

test('a front hit on tick 3000 is reduced, even while stunned, and the previous tick is not', () => {
  const {m,r}=duel();
  r.stun=60;
  ticks(m,2998);
  shot(m,r,0,'bullet');
  ticks(m,1);
  assert.equal(r.hp,2245);
  assert.equal(r.shield,null);
  shot(m,r,0,'bullet');
  ticks(m,1);
  near(m.time,25);
  assert.equal(r.hp,2241.75);
  assert.equal(r.shield.lastBlock,m.time);
  assert.equal(m.shake,.022);
  assert.equal(m.stop,0);
  assert.equal(m.fx.filter(e=>e.type==='damage').at(-1).amount,3.25);
});

test('both robots guard 270 degrees relative to aim, leaving a 90 degree rear gap', () => {
  for (const side of [0,1]) for (const type of ['missile','bullet']) {
    for (const degrees of [-180,-136,-135,-90,0,90,135,136,180]) {
      const m=side ? create('target','robot333') : create('robot333','target');
      const r=m.fighters[side], t=m.fighters[1-side];
      const angle=side ? Math.PI-.02 : .06;
      Object.assign(r,{x:5,y:5,stun:2,shieldIn:0,dx:-1,dy:0});
      Object.assign(t,{x:5+3*Math.cos(angle),y:5+3*Math.sin(angle),stun:1});
      shot(m,r,angle+degrees*Math.PI/180,type);
      ticks(m,1);
      const guarded=Math.abs(degrees)<=135;
      near(r.shield.angle,angle);
      assert.equal(r.hp,2250-(guarded ? 3.25 : 5));
      assert.equal(m.sounds.some(s=>s.type==='block'),guarded);
    }
  }
});

test('simultaneous front and rear missile damage numbers remain distinct', () => {
  const {m,r}=duel();
  Object.assign(r,{shieldIn:0,stun:1});
  for (const angle of [0,Math.PI,0]) shot(m,r,angle);
  ticks(m,1);
  assert.equal(r.hp,2238.5);
  assert.deepEqual(m.fx.filter(e=>e.type==='damage').map(e=>[e.amount,e.count]),[[3.25,2],[5,1]]);
});

test('grenade protection depends on the blast center and preserves stun', () => {
  for (const rear of [true,false]) {
    const {m,r,t}=duel();
    Object.assign(r,{shieldIn:0,x:rear ? 2 : 8,y:5,dx:0,dy:1});
    t.x=9.4; t.y=6;
    const x=rear ? .1 : 9.9;
    m.projectiles.push({type:'grenade',age:0,origin:{x,y:5},side:1,vx:0,initialVy:0,duration:1});
    ticks(m,1);
    assert.equal(r.hp,2250-(rear ? 250 : 162.5));
    assert.equal(r.stun,.5);
  }
});

test('a visible enemy is tracked, smoke holds the last angle and bleed ignores the shield', () => {
  const {m,r,t}=duel('samurai');
  Object.assign(r,{shieldIn:0,x:5,y:5,stun:10,bleed:3,bleedTimer:1-step});
  ticks(m,1);
  near(r.shield.angle,0);
  assert.equal(r.hp,2247);
  assert.equal(r.wounds.length,0);
  t.x=5; t.y=2;
  ticks(m,1);
  near(r.shield.angle,-Math.PI/2);
  t.smoke=1;
  t.y=8;
  ticks(m,1);
  near(r.shield.angle,-Math.PI/2);
  t.smoke=0;
  ticks(m,1);
  near(r.shield.angle,Math.PI/2);
});

test('shield reduces slash, thrust and sword damage by 35% but preserves bleed stacks', () => {
  for (const [kind,attack,amount] of [['samurai','slash',150],['samurai','thrust',175],['robot333','metal',250]]) {
    const {m,r,t}=duel(kind);
    Object.assign(r,{shieldIn:0,stun:2,bleed:1});
    Object.assign(t,{stun:0,x:4,dx:-1,dy:0,[attack]:0});
    ticks(m,1);
    assert.equal(r.hp,2250-amount*.65);
    assert.equal(r.bleed,attack==='thrust' ? 2 : 1);
  }
});

test('a shielded bayonet still pins and preserves fractional damage', () => {
  const {m,r,t}=duel('majorJoe');
  Object.assign(r,{shieldIn:0,stun:2});
  Object.assign(t,{x:4,stun:0,bayonet:0});
  ticks(m,183);
  assert.equal(r.hp,2250-146.25);
  assert.ok(r.pin>1);
});

test('shield activates during the mist combo and mitigates only a covered finisher', () => {
  for(const rear of [false,true]){
    const {m,r,t}=duel('samurai');
    Object.assign(r,{x:5,dx:1,dy:0,stun:3,shieldIn:.5});
    Object.assign(t,{x:rear?4:6,smoke:3});
    ticks(m,59);
    assert.equal(r.shield,null);
    assert.ok(m.combo);
    ticks(m,1);
    near(r.shield.opened,.5);
    ticks(m,60);
    assert.equal(r.hp,2250-(rear ? 300 : 195));
    assert.ok(r.push);
  }
});

test('the shield wins a cooldown tie, never opens pods and starts fresh in a new battle', () => {
  const {m,r}=duel();
  r.pods=r.shieldIn=step;
  ticks(m,120);
  assert.ok(r.shield);
  assert.equal(r.salvo,null);
  assert.equal(m.projectiles.length,0);
  assert.equal(m.sounds.some(s=>s.type==='missiles'),false);
  const reset=duel().r;
  assert.equal(reset.shield,null);
  assert.equal(reset.shieldIn,25);
  assert.equal(reset.metal,8);
  assert.equal(podsScheduled(reset),true);
});
