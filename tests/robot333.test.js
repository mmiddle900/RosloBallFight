const test = require('node:test');
const assert = require('node:assert/strict');
const {create,advance,step,halfArc,podsScheduled,guarding} = require('../combat.js');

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

// Place a sword on the last tick of its wait to test dash behavior in isolation.
function ready(f) {
  f.metal=0;
  f.windup={duration:2,left:step,angle:0};
}

test('Robot - 333 has 2250 HP and independent timers on both sides', () => {
  const m=create('robot333','robot333');
  Object.assign(m.fighters[0], {dx:1,dy:0});
  Object.assign(m.fighters[1], {dx:-1,dy:0});
  ticks(m,8*120-1);
  for (const f of m.fighters) {
    assert.ok(guarding(f));
    assert.equal(f.hp,2250);
    assert.equal(f.maxHp,2250);
    assert.equal(f.charge,null);
    assert.equal(f.salvo,null);
    assert.equal(f.shield,null);
  }
  ticks(m,1);
  for (const f of m.fighters) {
    assert.equal(f.charge.phase,'dash');
    assert.equal(f.metal,6);
    near(f.pods,7);
    near(f.shieldIn,17);
  }
  ticks(m,50);
  for (const f of m.fighters) {
    assert.equal(f.hp,2000);
    assert.equal(f.charge,null);
  }
});

test('six seconds of cooldown precede exactly two seconds of parry, then a dash', () => {
  const {m,r}=duel();
  ticks(m,6*120-1);
  assert.equal(r.windup,null);
  ticks(m,1);
  near(r.windup.left,2);
  ticks(m,2*120-1);
  near(r.windup.left,step);
  assert.equal(r.charge,null);
  ticks(m,1);
  assert.equal(r.windup,null);
  assert.equal(r.charge.phase,'dash');
  near(m.time,8);
});

test('metal dash travels at 20, slashes once within 3 cells and ends on contact', () => {
  const {m,r,t}=duel();
  ready(r);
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
  assert.ok(r.x<end);
  near(Math.hypot(end-r.x,5-r.y),8*step);
});

test('metal dash holds its line, checks the full sector and stops at a wall on a miss', () => {
  for (const angle of [halfArc,-halfArc,halfArc+.01,-halfArc-.01]) {
    const {m,r,t}=duel();
    ready(r);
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
  const cues=m.sounds.filter(s=>s.type==='missiles');
  assert.equal(cues.length,200);
  for (const bank of [-1,1]) {
    const times=cues.filter(s=>s.bank===bank).map(s=>Math.round(s.time/step));
    assert.deepEqual(times,launches[bank<0 ? 0 : 1]);
  }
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
  assert.equal(r.charge,null);
  near(r.windup.left,2);
  ticks(m,2*120);
  assert.equal(r.charge.phase,'dash');
  assert.equal(r.metal,6);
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
  assert.equal(m.sounds.filter(s=>s.type==='missiles').length,2);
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
  near(r.windup.left,2);
  ticks(m,2*120-1);
  Object.assign(r,{x:2,y:5,dx:1,dy:0});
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
  ready(a); ready(b);
  ticks(m,1);
  assert.equal(m.over,true);
  assert.deepEqual(m.fighters.map(f=>f.hp),[0,0]);
});

test('shield shortens the cooldown to 3s and the parry to 1s', () => {
  const {m,r,t}=duel();
  r.shieldIn=step;
  r.metal=2+step;
  ticks(m,1);
  near(r.metal,1);
  ticks(m,120);
  near(r.windup.left,1);
  ticks(m,120);
  assert.equal(r.metal,3);
  assert.equal(r.charge.phase,'dash');
  ticks(m,3*120-1);
  near(r.metal,step);
  ticks(m,1);
  near(r.windup.left,1);
  ticks(m,120);
  assert.equal(r.metal,3);
  assert.equal(m.sounds.filter(s=>s.type==='shield').length,1);
  ticks(m,60);
  assert.equal(t.hp,9999-2*150);
});

test('the sword penalty starts on shield activation, including during a dash', () => {
  for (const [delay,expected] of [[3*step,250],[2*step,150]]) {
    const {m,r,t}=duel();
    Object.assign(r,{x:4.8,metal:0,shieldIn:delay});
    ready(r);
    ticks(m,1);
    assert.ok(r.charge && !r.charge.struck);
    ticks(m,1);
    assert.equal(t.hp,t.maxHp-expected);
    assert.equal(m.fx.find(e=>e.type==='damage').amount,expected);
    ticks(m,20);
    assert.equal(t.hp,t.maxHp-expected);
  }
});

test('the 40% sword penalty applies before the 25% frontal guard', () => {
  const m=create('robot333','robot333');
  const [a,b]=m.fighters;
  Object.assign(a,{x:3,dx:1,dy:0,metal:0,shieldIn:0});
  Object.assign(b,{x:5,dx:-1,dy:0,metal:0,shieldIn:0});
  ready(a); ready(b);
  ticks(m,1);
  for (const f of m.fighters) {
    assert.equal(f.hp,2250-112.5);
    assert.equal(f.metal,3);
  }
});

test('a mid-dash activation covers the dash heading without interrupting the attack', () => {
  const {m,r,t}=duel();
  Object.assign(r,{metal:0,shieldIn:2*step,x:4});
  ready(r);
  ticks(m,1);
  assert.equal(r.charge.angle,0);
  t.x=1;
  shot(m,r,Math.PI);
  ticks(m,1);
  near(r.shield.angle,0);
  near(r.metal,(6-step)/2);
  assert.ok(r.charge);
  assert.equal(r.hp,2245);
  ticks(m,40);
  assert.equal(r.charge,null);
  near(r.shield.angle,Math.atan2(t.y-r.y,t.x-r.x));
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
  assert.equal(r.hp,2241.25);
  assert.equal(r.shield.lastBlock,m.time);
  assert.equal(m.shake,.022);
  assert.equal(m.stop,0);
  assert.equal(m.fx.filter(e=>e.type==='damage').at(-1).amount,3.75);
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
      assert.equal(r.hp,2250-(guarded ? 3.75 : 5));
      assert.equal(m.sounds.some(s=>s.type==='block'),guarded);
    }
  }
});

test('simultaneous front and rear missile damage numbers remain distinct', () => {
  const {m,r}=duel();
  Object.assign(r,{shieldIn:0,stun:1});
  for (const angle of [0,Math.PI,0]) shot(m,r,angle);
  ticks(m,1);
  assert.equal(r.hp,2250-2*3.75-5);
  assert.deepEqual(m.fx.filter(e=>e.type==='damage').map(e=>[e.amount,e.count]),[[3.75,2],[5,1]]);
});

test('grenade protection depends on the blast center and preserves stun', () => {
  for (const rear of [true,false]) {
    const {m,r,t}=duel();
    Object.assign(r,{shieldIn:0,x:rear ? 2 : 8,y:5,dx:0,dy:1});
    t.x=9.4; t.y=6;
    const x=rear ? .1 : 9.9;
    m.projectiles.push({type:'grenade',age:0,origin:{x,y:5},side:1,vx:0,initialVy:0,duration:1});
    ticks(m,1);
    assert.equal(r.hp,2250-(rear ? 250 : 187.5));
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

test('shield reduces slash, thrust and sword damage by 25% but preserves bleed stacks', () => {
  for (const [kind,attack,amount] of [['samurai','slash',185],['samurai','thrust',175],['robot333','metal',250]]) {
    const {m,r,t}=duel(kind);
    Object.assign(r,{shieldIn:0,stun:2,bleed:1});
    Object.assign(t,{stun:0,x:4,dx:-1,dy:0,[attack]:0});
    if (attack==='metal') ready(t);
    ticks(m,1);
    assert.equal(r.hp,2250-amount*.75);
    assert.equal(r.bleed,attack==='thrust' ? 2 : 1);
  }
});

test('a shielded bayonet still pins and preserves fractional damage', () => {
  const {m,r,t}=duel('majorJoe');
  Object.assign(r,{shieldIn:0,stun:2});
  Object.assign(t,{x:4,stun:0,bayonet:0});
  ticks(m,183);
  assert.equal(r.hp,2250-168.75);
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
    assert.equal(r.hp,2250-(rear ? 300 : 225));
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
  assert.equal(reset.metal,6);
  assert.equal(podsScheduled(reset),true);
});

function guardingDuel(side=0) {
  const m=side ? create('target','robot333') : create('robot333','target');
  const r=m.fighters[side], t=m.fighters[1-side];
  Object.assign(r,{x:4-8*step,y:5,dx:1,dy:0,metal:step});
  Object.assign(t,{x:9,y:5,stun:10});
  return {m,r,t};
}
function round(m,r,x,y,damage,vx=0,vy=0) {
  const p={type:'bullet',side:1-r.side,origin:{x,y},x,y,damage,vx,vy,angle:Math.atan2(vy,vx),life:.5};
  m.projectiles.push(p);
  return p;
}

test('projectile parries include 100 damage, radius three and both edges of the front semicircle', () => {
  for(const side of [0,1]) {
    const {m,r,t}=guardingDuel(side);
    const front=[round(m,r,7,5,100),round(m,r,4,8,101),round(m,r,4,2,300)];
    const ignored=[round(m,r,7.001,5,100),round(m,r,3.999,6,250),round(m,r,5,5,99)];
    const own=round(m,r,6,5,200);
    own.side=r.side;
    ticks(m,1);
    for (const p of front) {
      assert.equal(p.side,r.side);
      assert.ok(p.reflected);
      near(Math.hypot(p.vx,p.vy),60);
      near(Math.atan2(p.vy,p.vx),Math.atan2(t.y-p.y,t.x-p.x));
    }
    assert.ok(ignored.every(p=>!p.reflected && p.side===t.side));
    assert.ok(!own.reflected);
    assert.equal(m.fx.filter(e=>e.type==='parry').length,3);
    assert.equal(m.sounds.filter(e=>e.type==='parry').length,3);
    assert.ok(!guarding(r));
  }
});

test('fast projectiles are intercepted at entry and retain their damage on the way back', () => {
  const {m,r,t}=guardingDuel();
  const p=round(m,r,7.1,5,100,-480);
  ticks(m,1);
  near(p.x,7);
  near(p.vx,60);
  ticks(m,1);
  near(p.x,7.5);
  ticks(m,2);
  assert.equal(m.projectiles.length,0);
  assert.equal(t.hp,t.maxHp-100);
  assert.equal(r.hp,r.maxHp);
  ticks(m,2*120-3);
  assert.equal(r.windup,null);
  assert.equal(r.charge,null);
  near(r.metal,4);
});

test('a deflected grenade flies straight at 60 and explodes on the shooter with the original stun', () => {
  const {m,r,t}=guardingDuel();
  const p={type:'grenade',side:t.side,x:7.02,y:5,origin:{x:7.02,y:5},age:0,initialVy:-1,
    duration:2/3,vx:-3,vy:-1};
  m.projectiles.push(p);
  ticks(m,1);
  assert.ok(p.reflected);
  const {x,y,vx,vy}=p;
  near(Math.hypot(vx,vy),60);
  t.stun=0;
  Object.assign(t,{dx:0,dy:1});
  ticks(m,1);
  near(p.x,x+vx*step);
  near(p.y,y+vy*step);
  ticks(m,4);
  assert.equal(t.hp,t.maxHp-250);
  assert.ok(t.stun>0);
  assert.equal(m.projectiles.length,0);
  assert.equal(r.hp,r.maxHp);
  assert.equal(r.stun,0);
});

test('a real grenade launched inside the parry zone changes side immediately', () => {
  const {m,r,t}=duel('majorJoe');
  Object.assign(t,{x:4,stun:0,grenade:0,rifle:1});
  r.metal=0;
  ticks(m,1);
  const p=m.projectiles[0];
  assert.equal(p.type,'grenade');
  assert.equal(p.side,r.side);
  assert.ok(p.reflected);
  ticks(m,1);
  assert.equal(t.hp,1750);
  assert.equal(r.hp,2250);
});

test('weak shots and a grenade behind the robot still hit, without a second parry of the blast', () => {
  const {m,r,t}=guardingDuel();
  round(m,r,4.6,5,99);
  m.projectiles.push({type:'grenade',side:t.side,x:3.4,y:5,origin:{x:3.4,y:5},age:0,
    initialVy:0,duration:2/3,vx:0,vy:0});
  ticks(m,1);
  assert.equal(r.hp,2250-99-250);
  assert.equal(t.hp,9999);
  assert.equal(r.parry,null);
});

test('first or last tick parry ends guard and spends the attack', () => {
  for (const delay of [0,239]) {
    const {m,r}=guardingDuel();
    ticks(m,delay);
    Object.assign(r,{x:4-8*step,y:5,dx:1,dy:0});
    const hit=round(m,r,6,5,100,-2);
    ticks(m,1);
    assert.ok(hit.reflected);
    assert.equal(r.metal,6);
    assert.equal(r.windup,null);
    const late=round(m,r,4.6,5,100,-2);
    ticks(m,1);
    assert.ok(!late.reflected);
    assert.equal(r.hp,2150);
    assert.equal(r.charge,null);
  }
});

test('counter precedes shield mitigation, works in either player slot and cancels new bleed', () => {
  for (const side of [0,1]) {
    const m=side ? create('samurai','robot333') : create('robot333','samurai');
    const r=m.fighters[side],t=m.fighters[1-side];
    Object.assign(r,{x:4,y:5,dx:1,dy:0,metal:0,shieldIn:0,bleed:2});
    Object.assign(t,{x:8,y:5,dx:-1,dy:0,thrust:0});
    ticks(m,1);
    assert.equal(r.hp,2250);
    assert.equal(r.bleed,2);
    assert.equal(t.hp,1800);
    assert.equal(r.parry.projectile,false);
    assert.equal(r.shield.lastBlock,-Infinity);
    assert.equal(m.fx.filter(e=>e.type==='damage').length,1);
    r.bleedTimer=1-step;
    ticks(m,1);
    assert.equal(r.hp,2248);
  }
});

test('a parried bayonet deals 225 to Joe with no pin and starts cooldown instead of dashing', () => {
  const {m,r,t}=duel('majorJoe');
  Object.assign(r,{x:4,metal:0});
  Object.assign(t,{x:5.7,stun:0,charge:{phase:'dash',trail:{x:5.7,y:5,angle:Math.PI}}});
  ticks(m,1);
  assert.equal(t.hp,1775);
  assert.equal(r.hp,2250);
  assert.equal(r.pin,0);
  assert.equal(r.stun,0);
  assert.equal(r.metal,6);
  ticks(m,2*120);
  assert.equal(r.charge,null);
  near(r.metal,4);
});

test('non-projectile reflection has no front or distance restriction and returns once', () => {
  const {m,r,t}=duel('samurai');
  Object.assign(r,{x:8,metal:0,dx:1,dy:0});
  Object.assign(t,{x:2,dx:1,dy:0,stun:0,thrust:0});
  ticks(m,1);
  assert.equal(t.hp,1850);
  assert.equal(r.hp,2250);
  assert.equal(m.sounds.filter(s=>s.type==='parry').length,1);
});

test('a sword leaving its own wait is countered exactly once by another waiting sword', () => {
  const m=create('robot333','robot333');
  const [a,b]=m.fighters;
  Object.assign(a,{x:4,dx:1,dy:0,metal:0});
  Object.assign(b,{x:6,dx:-1,dy:0});
  ready(b);
  ticks(m,1);
  assert.equal(a.hp,2250);
  assert.equal(b.hp,2000);
  assert.equal(m.fx.filter(e=>e.type==='parry').length,1);
});

test('a missile volley takes priority over simultaneous sword readiness at 15 seconds', () => {
  const {m,r}=duel();
  r.metal=15;
  advance(m,15);
  assert.ok(r.salvo);
  assert.equal(r.windup,null);
  assert.equal(m.sounds.filter(s=>s.type==='bayonetDash').length,0);
});

test('a 14s parry completes at 16s before the pending missile salvo starts', () => {
  const {m,r}=duel();
  advance(m,15);
  assert.equal(r.salvo,null);
  near(r.windup.left,1);
  advance(m,1);
  assert.equal(r.charge.phase,'dash');
  assert.equal(r.salvo,null);
  advance(m,1);
  assert.ok(r.salvo);
  assert.equal(m.sounds.filter(s=>s.type==='bayonetDash').length,2);
});

test('shield activation at 25s preserves progress halfway through a parry', () => {
  const {m,r}=duel();
  r.metal=24;
  r.pods=30;
  advance(m,24);
  near(r.windup.duration,2);
  near(r.windup.left,2);
  advance(m,1);
  near(r.shield.opened,25);
  near(r.windup.duration,1);
  near(r.windup.left,.5);
  ticks(m,59);
  near(r.windup.left,step);
  ticks(m,1);
  near(m.time,25.5);
  assert.equal(r.charge.phase,'dash');
  near(r.metal,3);
  advance(m,3);
  near(r.windup.duration,1);
  near(r.windup.left,1);
  advance(m,1);
  near(m.time,29.5);
  assert.equal(r.charge.phase,'dash');
});

test('simultaneous parries consume one sword cooldown before the next full guard', () => {
  for (const shield of [false,true]) {
    const {m,r}=guardingDuel();
    if (shield) r.shieldIn=0;
    const wait=shield ? 120 : 240;
    const cooldown=shield ? 3 : 6;
    round(m,r,6,5,100);
    round(m,r,6,5,105);
    ticks(m,1);
    assert.equal(r.windup,null);
    near(r.metal,cooldown);
    ticks(m,cooldown*120-1);
    assert.equal(r.windup,null);
    near(r.metal,step);
    ticks(m,1);
    near(r.windup.left,wait/120);
    ticks(m,wait);
    assert.equal(r.charge.phase,'dash');
    near(r.metal,cooldown);
  }
});
