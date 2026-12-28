const test=require('node:test');
const assert=require('node:assert/strict');
const {create,step,advance,skillEnglish,doorWidth,doorHeight}=require('../combat');

function setup(kind='target') {
  const m=create('doorMan',kind);
  const [f,t]=m.fighters;
  Object.assign(f,{x:2,y:5,dx:1,dy:0});
  Object.assign(t,{x:9,y:9,stun:100});
  return {m,f,t};
}
const door=(x,y=5,placed=-5)=>({x,y,placed});
const notices=m=>m.fx.filter(e=>e.type==='notice').map(e=>skillEnglish[e.name]);

test('Door Man starts at full HP, lays a door on each 3s beat and waits for a target',()=>{
  const {m,f}=setup();
  assert.deepEqual([f.hp,f.maxHp,f.cane,f.door,f.sabotage],[2000,2000,5,3,15]);
  assert.deepEqual([doorWidth,doorHeight],[.7,1.5]);
  f.slowPct=100;
  f.slowTicks=1000;
  advance(m,3-step);
  assert.equal(f.doors.length,0);
  advance(m,step);
  assert.deepEqual([f.doors[0].x,f.doors[0].y],[f.x,f.y]);
  assert.deepEqual(notices(m),['Door']);
  f.x=4;
  advance(m,3);
  assert.equal(f.doors.length,2);
  assert.equal(f.inside,null);
  assert.equal(f.cane,0);
  assert.equal(f.door,3);
});
test('Cane holds at zero, checks the exact forward rectangle, and pierces all enemies',()=>{
  const {m,f,t}=setup();
  Object.assign(f,{cane:0,dx:0,dy:1});
  const place=(x,y)=>{ Object.assign(t,{x:f.x+x,y:f.y+y+8*step}); advance(m,step); };
  place(0,-2);
  place(.626,3);
  place(0,4.001);
  assert.equal(f.cane,0);
  assert.equal(t.hp,t.maxHp);
  const other=create('target','target').fighters[1],ally=create('target','target').fighters[0];
  Object.assign(other,{x:1.375,y:7,side:2,stun:100});
  Object.assign(ally,{x:2,y:8,side:3,stun:100});
  m.fighters.push(other,ally);
  place(.625,4);
  assert.deepEqual([t.hp,other.hp,ally.hp],[9799,9799,9999]);
  assert.equal(f.cane,5);
  assert.deepEqual(notices(m),['Cane']);
  advance(m,.1);
  assert.equal(t.hp,9799);
});
test('A door opens after 3s, heals once, holds for 1s, and requires separation for reuse',()=>{
  const {m,f}=setup();
  Object.assign(f,{hp:1900,door:60,slowPct:100,slowTicks:1200});
  f.doors.push(door(2.675,5,0));
  advance(m,3-step);
  assert.equal(f.inside,null);
  advance(m,step);
  assert.equal(f.hp,1925);
  assert.equal(f.x,2.675);
  assert.equal(f.inside.current,f.doors[0]);
  advance(m,1-step);
  assert.ok(f.inside);
  advance(m,step);
  assert.equal(f.inside,null);
  advance(m,.5);
  assert.equal(f.hp,1925);
  f.x=4;
  advance(m,step);
  f.x=2.675; f.hp=1990;
  advance(m,2.5-2*step);
  assert.equal(f.inside,null);
  assert.equal(f.hp,1990);
  advance(m,step);
  assert.equal(f.hp,2000);
  assert.ok(f.inside);
});
test('Rounded door corners respect the fighter radius and ignore another Door Man’s doors',()=>{
  const {m,f,t}=setup('doorMan');
  t.doors.push(door(2));
  f.doors.push(door(2.815,6.18));
  advance(m,step);
  assert.equal(f.inside,null);
  f.y=5.95;
  advance(m,step);
  assert.ok(f.inside);
  assert.equal(t.inside,null);
});
test('Sabotage waits for contact, visits nearest unused doors, keeps the final 1.5s, resets on exit',()=>{
  const {m,f}=setup();
  Object.assign(f,{sabotage:step,door:.1,hp:1800});
  advance(m,step);
  assert.equal(f.sabotage,0);
  assert.equal(f.inside,null);
  const doors=[door(2),door(8),door(4),door(6)];
  f.doors.push(...doors);
  advance(m,step);
  assert.deepEqual(notices(m),["Door's Sabotage"]);
  assert.equal(f.hp,1800);
  for (const [i,d] of [doors[0],doors[2],doors[3],doors[1]].entries()) {
    assert.equal(f.inside.current,d);
    assert.equal(f.inside.visited.size,i+1);
    advance(m,1.5-step);
    assert.equal(f.inside.current,d);
    assert.equal(f.doors.length,4);
    advance(m,step);
  }
  assert.equal(f.inside,null);
  assert.equal(f.x,8);
  assert.equal(f.sabotage,15);
  assert.equal(f.doors.length,4);
  advance(m,step);
  assert.ok(f.x>8);
  f.x=2;
  f.sabotage=0;
  advance(m,step);
  assert.equal(f.inside.visited.size,1);
  assert.equal(f.inside.current,doors[0]);
});
test('Sabotage hits on contact, jumps immediately and hits once per door',()=>{
  const {m,f,t}=setup();
  Object.assign(f,{sabotage:0,door:0,cane:0});
  f.doors.push(door(2),door(8),door(4));
  Object.assign(t,{x:5,y:5});
  for(const [i,x] of [4,8,null].entries()){
    advance(m,step);
    assert.equal(t.hp,t.maxHp-(i+1)*150);
    assert.equal(f.inside?.current.x ?? null,x);
  }
  assert.equal(f.doors.length,3);
  assert.equal(f.sabotage,15);
});
test('Five doors stay in place when construction is ready again',()=>{
  const {m,f}=setup();
  f.doors=[1,2,3,4].map(x=>door(x,1));
  f.door=0;
  advance(m,step);
  assert.equal(f.doors.length,5);
  const placed=f.doors.map(d=>d.placed);
  advance(m,7);
  assert.deepEqual(f.doors.map(d=>d.placed),placed);
});
test('Sabotage does not swing outside the radius or target a hidden opponent',()=>{
  const {m,f,t}=setup('doorMan');
  f.sabotage=0;
  f.doors.push(door(2));
  Object.assign(t,{x:5.001,y:5});
  advance(m,step+.75);
  assert.equal(t.hp,2000);
  Object.assign(t,{x:4,stun:0,dx:1,dy:0,sabotage:0});
  t.doors.push(door(4));
  advance(m,.5);
  assert.ok(f.inside && t.inside);
  assert.deepEqual([f.hp,t.hp],[2000,2000]);
  assert.notEqual(f.inside.visited,t.inside.visited);
});
for (const mode of ['normal','sabotage']) {
  test(mode+' door avoids projectiles, fallout, collisions and melee but not Manhattan',()=>{
    const {m,f,t}=setup('nuclearPlanner');
    if (mode==='sabotage') f.sabotage=0;
    f.doors.push(door(2));
    advance(m,step);
    Object.assign(t,{x:mode==='normal'?2:6,y:5});
    m.projectiles.push({type:'missile',side:1,x:2,y:5,vx:1,vy:0,life:1});
    m.zones.push({owner:t,x:2,y:5,radius:1.5,ticks:0,interval:1,amount:75,gain:1});
    advance(m,.1);
    assert.equal(m.projectiles.length,1);
    assert.equal(f.hp,2000);
    assert.equal(t.fission,0);
    assert.deepEqual([f.x,f.y,t.x,t.y],[2,5,mode==='normal'?2:6,5]);
    t.fission=100;
    advance(m,step);
    assert.equal(f.hp,0);
  });
}
test('Robot dash passes through an occupied door and continues to the wall',()=>{
  const {m,f,t}=setup('robot333');
  f.doors.push(door(2));
  advance(m,step);
  Object.assign(t,{x:4,y:5,dx:-1,dy:0,stun:0,charge:{phase:'dash',angle:Math.PI,struck:false}});
  advance(m,.125);
  assert.ok(t.x<2 && t.charge);
  advance(m,.08);
  assert.equal(t.charge,null);
  assert.equal(f.hp,2000);
});
test('Ready sabotage does not trigger on placement but starts on a fresh contact',()=>{
  const {m,f}=setup();
  Object.assign(f,{sabotage:0,door:0});
  advance(m,.2);
  assert.equal(f.inside,null);
  f.dx=-1;
  advance(m,.17);
  assert.equal(f.inside.visited.size,1);
  assert.equal(f.inside.current,f.doors[0]);
});
test('Sabotage retains protection on its last swing for either player slot',()=>{
  for(const side of [0,1]){
    const m=create(...(side?['samurai','doorMan']:['doorMan','samurai']));
    const f=m.fighters[side],t=m.fighters[1-side];
    Object.assign(f,{x:2,y:5,dx:1,dy:0,sabotage:0});
    f.doors.push(door(2));
    Object.assign(t,{x:4,y:5,dx:-1,dy:0,slash:0,stun:step});
    advance(m,step);
    assert.deepEqual([f.inside,f.hp,t.hp],[null,2000,1850]);
    advance(m,step);
    assert.equal(f.hp,1815);
  }
});
test('Placement during a heal finds a distinct spot even at a corner with opposing doors',()=>{
  const {m,f,t}=setup('doorMan');
  Object.assign(f,{x:.5,y:.75,door:step*2,dx:0,dy:1});
  f.doors.push(door(.5,.75));
  t.doors.push(door(1.3,.75));
  advance(m,step*2);
  assert.ok(f.inside);
  assert.equal(f.doors.length,2);
  const d=f.doors[1];
  assert.ok(d.x>=.5 && d.x<=9.5 && d.y>=.75 && d.y<=9.25);
  for (const prev of [f.doors[0],t.doors[0]]) {
    assert.ok(Math.hypot(prev.x-d.x,prev.y-d.y)>=2.5);
  }
  assert.equal(f.door,3);
});
test('Sabotage skips cooling doors and starts each cooldown on departure',()=>{
  const {m,f,t}=setup();
  f.sabotage=0;
  f.doors=[door(2),{...door(3),reopenAt:2},door(8)];
  Object.assign(t,{x:4,y:5});
  advance(m,step);
  assert.equal(f.inside.current,f.doors[2]);
  assert.equal(f.doors[0].reopenAt,m.time+3);
  assert.equal(f.doors[2].reopenAt,undefined);
  assert.equal(m.fx.filter(e=>e.type==='caneSwing' && e.x===2).length,1);
  advance(m,1.5);
  assert.equal(f.inside,null);
  assert.equal(f.doors[2].reopenAt,m.time+3);
});
test('New doors maintain radial spacing even between two rival doors',()=>{
  const {m,f,t}=setup('doorMan');
  Object.assign(f,{x:5,y:5,door:0,slowPct:100,slowTicks:10});
  t.doors=[door(3),door(7)];
  advance(m,step);
  const d=f.doors[0];
  assert.ok(Math.abs(d.x-5)<1e-6 && Math.abs(Math.abs(d.y-5)-1.5)<1e-6);
  for (const other of t.doors) assert.ok(Math.hypot(d.x-other.x,d.y-other.y)>=2.5);
});
test('A fully covered board defers construction instead of overlapping',()=>{
  const {m,f,t}=setup('doorMan');
  const grid=[2,5,8].flatMap(x=>[2,5,8].map(y=>door(x,y)));
  f.doors=grid.slice(0,4);
  t.doors=grid.slice(4);
  f.door=0;
  advance(m,step);
  assert.equal(f.doors.length,4);
  assert.equal(f.door,3);
});
