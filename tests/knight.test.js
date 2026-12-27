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
  assert.deepEqual([a.hp,a.maxHp,a.lastSword,a.dagger,a.storm],[1750,1750,5,8,20]);
  assert.ok(a.daggerAt<0);
  advance(m,5-step);
  assert.equal(a.hp,1750);
  Object.assign(a,{x:2,y:5,dx:1,dy:0});
  b.x=8.5+8*step+.01;
  advance(m,step);
  assert.deepEqual([a.hp,b.hp,a.lastSword,a.knight.mode],[1675,9999,5,'advance']);
  advance(m,.075);
  assert.equal(a.knight,null);
  assert.equal(a.attack.type,'lastSword');
  assert.equal(b.hp,9999);
  assert.deepEqual(notices(m),['Last Sword']);
});
test('Last Sword runs 1.5 cells before the five-cell sweep, visuals start at the new position',()=>{
  const {m,a,b}=setup();
  a.lastSword=0;
  b.x=8.5+8*step;
  advance(m,step);
  const start=a.x;
  advance(m,8*step);
  assert.equal(b.hp,9999);
  assert.equal(a.attack,null);
  near(a.x-start,8*step*20);
  advance(m,step);
  near(a.x-start,1.5);
  near(m.fx.find(e=>e.type==='slash').x,a.x);
  assert.equal(a.hp,1675);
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
  assert.deepEqual([a.hp,b.hp,a.knight.mode],[1675,9899,'lunge']);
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
  advance(m,10*step);
  assert.deepEqual([a.hp,b.hp,a.knight.mode],[1675,9899,'lunge']);
  const start=a.x;
  advance(m,step);
  near(a.x-start,20*step);
  advance(m,5*step);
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
test('Cleave hits at exactly three cells and reports a 3 by 3 area',()=>{
  const {m,a,b}=windup();
  b.x=a.x+3;
  advance(m,.5);
  assert.equal(b.hp,9674);
  assert.equal(a.knight.followup,'crescent');
  const zone=m.fx.find(e=>e.shape==='cleave');
  assert.deepEqual([zone.width,zone.length],[3,3]);
});
test('A target outside the three-cell depth avoids both remaining hits',()=>{
  const {m,a,b}=windup();
  b.x=a.x+3.01;
  advance(m,.5);
  assert.equal(a.knight,null);
  advance(m,.5);
  assert.equal(b.hp,9899);
  assert.equal(m.projectiles.length,0);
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
  assert.equal(a.dagger,8);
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
test('Storm travels through the target at 4 cells/s, hitting every 0.1s until the wall',()=>{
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
  advance(m,.9);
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
  advance(m,.1);
  assert.equal(b.hp,9949);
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
  assert.ok(b.dagger>7);
});
test('Insufficient health holds charged skills without killing the knight',()=>{
  const {m,a}=setup();
  Object.assign(a,{hp:50,lastSword:0,dagger:0});
  advance(m,step);
  assert.deepEqual([a.hp,a.attack,m.projectiles.length],[50,null,0]);
});
