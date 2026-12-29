const test=require('node:test');
const assert=require('node:assert/strict');
const {create,advance,step}=require('../combat');
function setup(kind='target',x=8){
  const m=create('horrorMan',kind),[h,t]=m.fighters;
  Object.assign(h,{x:2,y:5,slowPct:100,slowTicks:9000});
  Object.assign(t,{x,y:5,dx:1,dy:0,slowPct:100,slowTicks:9000});
  return {m,h,t};
}
test('Trauma pins at five seconds for one second and deals 100 once',()=>{
  const {m,h,t}=setup();
  assert.equal(h.hp,2000);
  advance(m,5-step);assert.equal(t.pierced,0);
  advance(m,step);assert.equal(t.pierced,1);
  t.slowPct=0;
  advance(m,1-step);assert.equal(t.x,8);
  advance(m,step);assert.ok(t.x>8);assert.equal(t.hp,t.maxHp-100);
});
test('Meal tracks turns beyond three cells until contact',()=>{
  const {m,h,t}=setup();
  h.meal=0;
  advance(m,.25);assert.ok(h.x>5 && h.bite);
  t.y=9.5;
  advance(m,.1);assert.ok(h.y>6);
  advance(m,.3);assert.equal(h.bite,null);assert.equal(t.hp,t.maxHp-100);
  assert.equal(t.bleed,5);
});
test('Meal waits through concealment and resumes after a relocation',()=>{
  const {m,h,t}=setup();
  h.meal=0;
  advance(m,.1);
  const x=h.x;
  t.smoke=.5;t.x=.5;
  advance(m,.4);assert.equal(h.x,x);assert.ok(h.bite);
  advance(m,.4);assert.equal(h.bite,null);assert.equal(t.bleed,5);
});
test('Meal strikes once, stuns for two seconds and freezes skill cooldowns for three',()=>{
  const {m,h,t}=setup('commando',4);
  t.inbound=false;t.training=20;h.meal=0;
  advance(m,step*9);
  assert.equal(t.hp,1900);assert.equal(t.stun,2);assert.equal(t.bleed,5);
  const cd=t.drop;
  advance(m,2);assert.equal(t.stun,0);assert.equal(t.sealed.toFixed(1),'1.0');
  advance(m,1);assert.equal(t.drop,cd);assert.equal(t.sealed,0);
  advance(m,step);assert.ok(t.drop<cd);
});
test('Hug at 24s deals 100 each second and releases on the 500th damage point',()=>{
  const {m,h,t}=setup();
  h.meal=h.trauma=100;
  advance(m,24);assert.ok(t.grabbed);
  assert.equal(h.x,9);assert.equal(h.y,5);
  for(let hit=1;hit<=3;hit++){
    advance(m,1-step);assert.equal(t.maxHp-t.hp,(hit-1)*100);
    advance(m,step);assert.equal(t.maxHp-t.hp,hit*100);
  }
  assert.equal(h.x,9);assert.equal(h.y,5);
  for(const damage of [250,249,1]){
    m.projectiles.push({type:'bullet',side:1,x:h.x,y:h.y,origin:{x:t.x,y:t.y},angle:Math.PI,vx:-1,vy:0,life:1,damage});
    advance(m,step);
    assert.equal(t.grabbed,damage!==1);
  }
  assert.equal(h.grip,null);
  advance(m,1);assert.equal(t.maxHp-t.hp,300);
});
test('Grabbed fighters can counterattack',()=>{
  const {m,h,t}=setup('commando',4);
  h.hug=0;t.inbound=false;t.training=.2;
  advance(m,.2);
  assert.ok(t.grabbed);assert.equal(h.hp,1925);assert.equal(h.grip.taken,75);
});

test('Hug follows heading and keeps one cell of space against walls',()=>{
  const {m,h,t}=setup();
  h.hug=0;t.dx=.6;t.dy=.8;
  advance(m,step);
  assert.equal(h.x,8.6);assert.equal(h.y,5.8);
  t.x=t.y=9.5;
  advance(m,step);
  assert.equal(h.x,8.9);assert.equal(h.y,8.7);
});
