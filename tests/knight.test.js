const test=require('node:test');
const assert=require('node:assert/strict');
const {create,advance,step,skillEnglish}=require('../combat');
function setup(kind='target') {
  const m=create('lastKnight',kind);
  const [a,b]=m.fighters;
  Object.assign(a,{x:2,y:5,dx:1,dy:0});
  Object.assign(b,{x:4,y:5,dx:-1,dy:0,stun:60});
  return {m,a,b};
}
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' vs '+y);
const notices=m=>m.fx.filter(e=>e.type==='notice').map(e=>skillEnglish[e.name]);
test('Last Sword pays 75 at five seconds, and a miss cannot start a lunge',()=>{
  const {m,a,b}=setup();
  assert.deepEqual([a.hp,a.maxHp,a.lastSword,a.dagger,a.storm],[1750,1750,5,3,20]);
  assert.ok(a.daggerAt<0);
  a.dagger=6; // Isolate the five-second sword cost.
  advance(m,5-step);
  assert.equal(a.hp,1750);
  Object.assign(a,{x:2,y:5,dx:1,dy:0});
  b.x=9+8*step+.01;
  advance(m,step);
  assert.deepEqual([a.hp,b.hp,a.lastSword,a.knight.mode],[1675,9999,5,'advance']);
  advance(m,.1);
  assert.equal(a.knight,null);
  assert.equal(a.attack.type,'lastSword');
  assert.equal(b.hp,9999);
  assert.deepEqual(notices(m),['Last Sword']);
});
test('Last Sword runs 2 cells before the five-cell sweep, visuals start at the new position',()=>{
  const {m,a,b}=setup();
  a.lastSword=0;
  b.x=9+8*step;
  advance(m,step);
  const start=a.x;
  advance(m,11*step);
  assert.equal(b.hp,9999);
  assert.equal(a.attack,null);
  near(a.x-start,11*step*20);
  advance(m,step);
  near(a.x-start,2);
  near(m.fx.find(e=>e.type==='slash').x,a.x);
  assert.equal(a.hp,1750);
  assert.equal(b.hp,9899);
  assert.equal(a.knight.mode,'lunge');
  assert.deepEqual(m.fx.filter(e=>e.type==='range'||e.type==='slash').map(e=>e.reach),[5,5]);
});
test('Close contact stops the opening run and triggers the swing without crossing the target',()=>{
  const {m,a,b}=setup();
  a.lastSword=0;
  advance(m,7*step);
  near(a.x,3);
  near(b.x,4);
  assert.deepEqual([a.hp,b.hp,a.knight.mode],[1750,9899,'lunge']);
});
test('The opening run stops at the wall if the target moves off the cast heading',()=>{
  const {m,a,b}=setup();
  Object.assign(a,{x:8.25,lastSword:0});
  b.x=9.5;
  advance(m,step);
  b.y=9;
  advance(m,8*step);
  near(a.x,9.5);
  assert.equal(a.attack.type,'lastSword');
  assert.equal(b.hp,9999);
});
function windup() {
  const state=setup(),{m,a,b}=state;
  a.lastSword=0;
  b.x=5.5;
  advance(m,13*step);
  assert.deepEqual([a.hp,b.hp,a.knight.mode],[1750,9899,'lunge']);
  const start=a.x;
  advance(m,step);
  near(a.x-start,20*step);
  advance(m,2*step);
  assert.equal(a.knight.mode,'windup');
  near(a.x,b.x-1);
  return state;
}
test('Last Sword prepares each follow-up for exactly 0.5s before striking and firing',()=>{
  const {m,a,b}=windup();
  advance(m,.5-step);
  near(a.x,4.5);
  assert.equal(b.hp,9899);
  assert.equal(m.projectiles.length,0);
  advance(m,step);
  assert.equal(b.hp,9674);
  assert.equal(a.knight.followup,'crescent');
  advance(m,.5-step);
  near(a.x,4.5);
  assert.equal(m.projectiles.length,0);
  advance(m,step);
  assert.equal(a.knight,null);
  const [p]=m.projectiles;
  assert.deepEqual([p.type,p.vx,p.vy,p.owner],['crescent',24,0,a]);
  advance(m,2*step);
  assert.equal(b.hp,9549);
  assert.equal(m.projectiles.length,0);
});
test('The crescent aims at the hit opponent at release',()=>{
  const {m,a,b}=windup();
  advance(m,.5);
  Object.assign(b,{x:a.x,y:a.y+3});
  advance(m,.5);
  near(m.projectiles[0].vx,0);
  near(m.projectiles[0].vy,24);
});
test('Cleave steps forward 0.5 after preparation and hits 3 cells from its new center',()=>{
  const {m,a,b}=windup();
  const start=a.x;
  b.x=start+3.5;
  advance(m,.5-step);
  near(a.x,start);
  advance(m,step);
  near(a.x,start+.5);
  assert.equal(b.hp,9674);
  assert.equal(a.knight.followup,'crescent');
  const zone=m.fx.find(e=>e.shape==='cleave');
  near(zone.x,a.x);
  assert.deepEqual([zone.width,zone.length],[3,3]);
});
test('A target outside the three-cell depth avoids both remaining hits',()=>{
  const {m,a,b}=windup();
  b.x=a.x+3.51;
  advance(m,.5);
  assert.equal(a.knight,null);
  advance(m,.5);
  assert.equal(b.hp,9899);
  assert.equal(m.projectiles.length,0);
});
test('Cleave follows a diagonal and stops before overlapping a nearby target',()=>{
  const {m,a,b}=windup();
  const x=a.x,y=a.y;
  Object.assign(b,{x:x+.75,y:y+1});
  advance(m,.5);
  near(a.x,x+.15);
  near(a.y,y+.2);
  near(Math.hypot(a.x-b.x,a.y-b.y),1);
  assert.equal(b.hp,9674);
});
test('Cleave stops at the wall if the locked target disappears',()=>{
  const {m,a,b}=windup();
  a.x=9.32;
  a.knight.angle=0;
  Object.assign(b,{smoke:1,x:2});
  advance(m,.5);
  near(a.x,9.5);
  assert.equal(b.hp,9899);
});
test('Robot parry stops the chain and reflects only the damage',()=>{
  const {m,a,b}=setup('robot333');
  a.lastSword=0;
  b.windup={left:1,angle:Math.PI};
  advance(m,7*step);
  assert.deepEqual([a.hp,b.hp,a.knight,b.windup],[1575,2250,null,null]);
});
test('Blood Dagger pays once and heals all three hits after hazmat reduction',()=>{
  const {m,a,b}=setup('nuclearPlanner');
  Object.assign(a,{dagger:0,hp:1000});
  b.x=3.65;
  advance(m,step);
  assert.equal(a.hp,950);
  assert.equal(a.daggerAt,m.time);
  assert.equal(a.dagger,3);
  assert.deepEqual(notices(m),['Blood Dagger']);
  assert.deepEqual(m.projectiles.map(p=>Math.round(p.angle*180/Math.PI)),[-15,0,15]);
  advance(m,.2);
  assert.deepEqual([a.hp,b.hp],[1070,1380]);
});
test('Blood Dagger cannot overheal or siphon overkill damage',()=>{
  for (const [hp,enemyHp,result] of [[1750,9999,1750],[900,13,863]]) {
    const {m,a,b}=setup();
    Object.assign(a,{dagger:0,hp});
    Object.assign(b,{x:3.6,hp:enemyHp});
    advance(m,.25);
    assert.equal(a.hp,result);
  }
});
test('Storm travels at 4 cells/s and keeps hitting every 0.1s when a target returns',()=>{
  const {m,a,b}=setup();
  Object.assign(a,{x:1.5-8*step,storm:0,hp:1000});
  b.x=3.35;
  advance(m,step);
  assert.deepEqual(notices(m),["Storm's Eye"]);
  assert.equal(a.storm,20);
  advance(m,.1-step);
  assert.equal(b.hp,9999);
  advance(m,step);
  assert.deepEqual([b.hp,a.hp],[9949,1025]);
  // Force re-entry on each pulse independently of random wall bounces.
  for (let tick=2;tick<=10;tick++) {
    advance(m,.1-step);
    Object.assign(b,{x:a.x+.8,y:5,dx:1,dy:0});
    advance(m,step);
    assert.equal(b.push.ticks,240-12*(tick-1));
  }
  near(a.x,5.5);
  assert.deepEqual([b.hp,a.hp],[9499,1250]);
  advance(m,1-step);
  assert.equal(a.knight.mode,'storm');
  advance(m,step);
  assert.equal(a.knight,null);
  near(a.x,9.5);
  assert.ok(a.dx<0);
});
test('Storm locks its original heading and respects the 2.5 cell radius',()=>{
  const {m,a,b}=setup();
  a.storm=0;
  advance(m,step);
  b.y=7.51;
  advance(m,.8);
  near(a.y,5);
  assert.equal(b.hp,9999);
});
test('Storm includes enemies on the 2.5 cell boundary',()=>{
  const {m,a,b}=setup();
  a.storm=0;
  advance(m,step);
  Object.assign(b,{x:a.x+.4,y:a.y+2.5});
  advance(m,.1);
  assert.equal(b.hp,9949);
  near(b.dy,1);
  advance(m,step);
  near(b.y,7.5+50*step);
});
test('Simultaneous mirror slashes can draw regardless of casting order',()=>{
  const {m,a,b}=setup('lastKnight');
  for (const f of [a,b]) Object.assign(f,{hp:150,stun:0,lastSword:0});
  advance(m,4*step);
  assert.deepEqual([a.hp,b.hp,m.over],[0,0,true]);
});
test('Duplicate knights only heal their own damage and never target teammates',()=>{
  const {m,a,b}=setup('lastKnight');
  a.team=b.team;
  Object.assign(a,{dagger:0,hp:1100});
  advance(m,step);
  assert.equal(m.projectiles.length,0);
  a.team=0;
  b.x=3.7;
  advance(m,.25);
  assert.deepEqual([a.hp,b.hp],[1200,1600]);
  near(b.dagger,3-m.time);
  near(b.storm,20-m.time);
  near(a.storm,20-m.time-.75);
});
test('Insufficient health holds charged skills without killing the knight',()=>{
  const {m,a}=setup();
  Object.assign(a,{hp:50,lastSword:0,dagger:0});
  advance(m,step);
  assert.deepEqual([a.hp,a.attack,m.projectiles.length],[50,null,0]);
});
test('Storm flings outward for 240 steps including wall bounces and outlasts the caster dash',()=>{
  const {m,a,b}=setup();
  Object.assign(a,{storm:0,x:6});
  Object.assign(b,{x:8,stun:0,dx:-1,dy:0});
  advance(m,step+.1);
  const start=b.x;
  assert.equal(b.push.ticks,240);
  near(b.dx,1);
  advance(m,step);
  near(b.x-start,50*step);
  advance(m,.05);
  assert.ok(b.dx<0);
  advance(m,2-.05-2*step);
  assert.equal(a.knight,null);
  assert.equal(b.push.ticks,1);
  advance(m,step);
  assert.equal(b.push,null);
});
test('Simultaneous storms knock both knights back on the same tick',()=>{
  const {m,a,b}=setup('lastKnight');
  for (const f of [a,b]) Object.assign(f,{storm:0,stun:0});
  advance(m,step+.1);
  assert.deepEqual([a.push.ticks,b.push.ticks],[240,240]);
  assert.ok(a.dx<0 && b.dx>0);
});
function projectile(owner,type,x,y,vx=-50) {
  return {type,side:owner.side,owner,x,y,vx,vy:0,angle:Math.PI,life:1,age:0,
    origin:{x,y},initialVy:0,duration:1,damage:type==='crescent'?125:50};
}
test('Storm blocks every hostile projectile class without damage, splash or fallout',()=>{
  const {m,a,b}=setup();
  a.storm=0;
  b.x=9;
  for (const type of ['bullet','missile','grenade','littleBoy','dagger','crescent']) {
    m.projectiles.push(projectile(b,type,4.7,5));
  }
  advance(m,step);
  assert.equal(m.projectiles.length,0);
  assert.equal(m.fx.filter(e=>e.type==='stormBlock').length,6);
  assert.equal(a.slowPct,0);
  assert.equal(m.fx.some(e=>e.type==='explosion'),false);
  assert.deepEqual([a.hp,a.stun,m.zones.length],[1750,0,0]);
});
test('A reflected shot crossing the entire moving storm is stopped, a near miss passes',()=>{
  const {m,a,b}=setup();
  Object.assign(a,{x:5,storm:0});
  b.x=9;
  advance(m,step);
  const shot=projectile(b,'bullet',9,5,-960);
  shot.reflected=true;
  const outside=projectile(b,'bullet',9,7.51,-960);
  m.projectiles.push(shot,outside);
  advance(m,step);
  assert.deepEqual(m.projectiles,[outside]);
  assert.equal(m.fx.filter(e=>e.type==='stormBlock').length,1);
});
test('Storm leaves friendly projectiles alone and blocks hostile launches inside the radius',()=>{
  const {m,a,b}=setup('lastKnight');
  Object.assign(a,{storm:0});
  Object.assign(b,{stun:0,dagger:0});
  const own=projectile(a,'dagger',2.7,6,18);
  const ally=projectile({side:2,team:a.team},'dagger',2.7,4,18);
  m.projectiles.push(own,ally);
  advance(m,step);
  assert.deepEqual(m.projectiles,[own,ally]);
  assert.equal(m.fx.filter(e=>e.type==='stormBlock').length,3);
  near(b.storm,20-step);
});
test('A blocked Little Boy cannot burst at the wall, protection ends with the spin',()=>{
  const {m,a,b}=setup();
  Object.assign(a,{x:8.25,storm:0});
  b.x=9.5;
  m.projectiles.push(projectile(b,'littleBoy',9.99,5,12));
  advance(m,step);
  assert.equal(m.zones.length,0);
  assert.equal(m.projectiles.length,0);
  advance(m,.4);
  assert.equal(a.knight,null);
  const hp=a.hp;
  m.projectiles.push(projectile(b,'bullet',a.x,a.y,0));
  advance(m,step);
  assert.equal(a.hp,hp-50);
});
test('Blood Dagger starts at 3 seconds and repeats 3 seconds from actual cast',()=>{
  const {m,a}=setup();
  a.lastSword=10;
  advance(m,3-step);
  assert.ok(a.daggerAt<0);
  advance(m,step);
  near(a.daggerAt,3);
  near(a.dagger,3);
  advance(m,3-step);
  near(a.daggerAt,3);
  advance(m,step);
  near(a.daggerAt,6);
  near(a.dagger,3);
});
test('One landed dagger reduces Storm by 0.25s and two missed blades give nothing',()=>{
  const {m,a,b}=setup();
  a.dagger=0;
  b.x=7;
  advance(m,.8);
  assert.equal(b.hp,9949);
  assert.equal(b.slowPct,6);
  assert.equal(m.projectiles.length,0);
  near(a.storm,20-m.time-.25);
});
test('Three hits reduce Storm by 0.75s even when two heals are capped',()=>{
  const {m,a,b}=setup();
  a.dagger=0;
  b.x=3.6;
  advance(m,.25);
  assert.deepEqual([a.hp,b.hp],[1750,9849]);
  assert.equal(b.slowPct,18);
  near(a.storm,20-m.time-.75);
});
test('Blood Dagger slows only the struck fighter and adds one second to remaining time',()=>{
  const {m,a,b}=setup('lastKnight');
  a.stun=60;
  const hit=()=>{
    m.projectiles.push(projectile(a,'dagger',b.x,b.y,0));
    advance(m,step);
  };
  hit();
  assert.deepEqual([b.slowPct,b.slowTicks*step,a.slowPct],[6,3,0]);
  Object.assign(b,{stun:0,dx:1,dy:0});
  advance(m,.25);
  near(b.x,4+8*.94*.25);
  b.stun=60;
  advance(m,1.75-step);
  hit();
  assert.deepEqual([b.slowPct,b.slowTicks*step],[12,2]);
  advance(m,2-step);
  assert.equal(b.slowTicks,1);
  advance(m,step);
  assert.deepEqual([b.slowPct,b.slowTicks],[0,0]);
  hit();
  assert.deepEqual([b.slowPct,b.slowTicks*step],[6,3]);
});
test('Simultaneous blades give five seconds at 82% speed, then restore full speed',()=>{
  const {m,a,b}=setup();
  a.stun=60;
  for (let n=0;n<3;n++) m.projectiles.push(projectile(a,'dagger',b.x,b.y,0));
  advance(m,step);
  assert.deepEqual([b.slowPct,b.slowTicks*step],[18,5]);
  advance(m,5-.25);
  Object.assign(b,{stun:0,dx:1,dy:0});
  advance(m,.25);
  near(b.x,4+8*.82*.25);
  advance(m,.25);
  near(b.x,4+8*.82*.25+8*.25);
});
test('Slow cannot reverse movement and extra hits at 100% still extend it',()=>{
  const {m,a,b}=setup();
  a.stun=60;
  for (let n=0;n<18;n++) m.projectiles.push(projectile(a,'dagger',b.x,b.y,0));
  advance(m,step);
  assert.deepEqual([b.slowPct,b.slowTicks*step],[100,20]);
  b.stun=0;
  advance(m,.25);
  near(b.x,4);
});
test('A ready dagger waits through the opening, lunge, both windups and the crescent',()=>{
  const {m,a,b}=setup();
  Object.assign(a,{lastSword:0,dagger:step*2});
  b.x=5.5;
  advance(m,16*step+1);
  assert.equal(a.dagger,0);
  assert.equal(a.daggerAt,-1);
  assert.equal(a.hp,1750);
  assert.equal(m.projectiles[0].type,'crescent');
  advance(m,step);
  assert.equal(a.daggerAt,-1);
  advance(m,step);
  assert.equal(m.projectiles.filter(p=>p.type==='dagger').length,3);
  assert.equal(a.hp,1700);
  assert.equal(a.dagger,3);
});
test('Storm wins a cooldown tie and the waiting volley fires only after wall contact',()=>{
  const {m,a,b}=setup();
  Object.assign(a,{storm:0,dagger:0,x:1.5-8*step});
  b.x=8;
  advance(m,step);
  b.y=9;
  advance(m,2);
  assert.equal(a.knight,null);
  assert.equal(a.daggerAt,-1);
  assert.equal(a.hp,1750);
  assert.equal(a.dagger,0);
  advance(m,step);
  assert.equal(a.daggerAt,m.time);
  assert.equal(a.dagger,3);
  assert.equal(a.hp,1700);
});
test('Dagger reduction stops at zero and Storm takes priority on the next step',()=>{
  const {m,a,b}=setup();
  Object.assign(a,{storm:.12,lastSword:step,dagger:step});
  m.projectiles.push(projectile(a,'dagger',b.x,b.y,0));
  advance(m,step);
  assert.equal(a.storm,0);
  assert.equal(a.daggerAt,-1);
  advance(m,step);
  assert.equal(a.knight.mode,'storm');
  assert.equal(a.storm,20);
  assert.equal(a.daggerAt,-1);
});
test('Last Sword heals all three hits separately, after paying 75 once',()=>{
  const {m,a,b}=setup();
  Object.assign(a,{hp:1000,lastSword:0});
  b.x=5.5;
  advance(m,step);
  assert.equal(a.hp,925);
  advance(m,15*step);
  assert.deepEqual([a.hp,b.hp],[1025,9899]);
  advance(m,.5);
  assert.deepEqual([a.hp,b.hp],[1250,9674]);
  advance(m,.5);
  assert.equal(a.hp,1250);
  advance(m,2*step);
  assert.deepEqual([a.hp,b.hp],[1375,9549]);
  assert.equal(m.fx.findLast(e=>e.type==='heal'&&e.side===a.side).amount,125);
});
test('All three Last Sword heals follow actual damage after hazmat mitigation',()=>{
  const {m,a,b}=setup('nuclearPlanner');
  Object.assign(a,{hp:1000,lastSword:0});
  b.x=5.5;
  advance(m,16*step);
  assert.equal(a.hp,925+80);
  advance(m,.5);
  assert.equal(a.hp,925+80+180);
  advance(m,.5+2*step);
  assert.deepEqual([a.hp,b.hp],[1285,1140]);
});
test('A finishing hit only heals remaining health and never exceeds the knight health cap',()=>{
  for (const [hp,victim,expected] of [[1000,13,938],[1750,100,1750]]) {
    const {m,a,b}=setup();
    Object.assign(a,{hp,lastSword:0});
    b.hp=victim;
    advance(m,7*step);
    assert.deepEqual([a.hp,b.hp],[expected,0]);
  }
});
test('A parried cleave does not heal or create a wave',()=>{
  const {m,a,b}=setup('robot333');
  Object.assign(a,{hp:1000,lastSword:0});
  b.x=5.5;
  advance(m,16*step);
  b.windup={left:1,angle:Math.PI};
  advance(m,.5);
  assert.deepEqual([a.hp,b.hp,a.knight],[800,2150,null]);
  assert.equal(m.projectiles.length,0);
});
test('A reflected crescent heals neither the knight nor the robot',()=>{
  const {m,a,b}=setup('robot333');
  Object.assign(a,{hp:1000,lastSword:0});
  b.x=5.5;
  advance(m,16*step+.5);
  b.windup={left:1,angle:Math.PI};
  advance(m,.5);
  assert.equal(m.projectiles[0].reflected,true);
  advance(m,step);
  assert.deepEqual([a.hp,b.hp],[1125,1925]);
});
test('Simultaneous nonlethal swings heal both knights equally',()=>{
  const {m,a,b}=setup('lastKnight');
  for (const f of [a,b]) Object.assign(f,{hp:1000,stun:0,lastSword:0});
  advance(m,4*step);
  assert.deepEqual([a.hp,b.hp],[925,925]);
});
