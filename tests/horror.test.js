const test=require('node:test');
const assert=require('node:assert/strict');
const {create,advance,step,flickerDuration}=require('../combat');
function setup(x=8){
  const m=create('horrorMan','target'),[h,t]=m.fighters;
  for(const f of m.fighters) Object.assign(f,{dx:1,dy:0,slowPct:100,slowTicks:9000});
  t.x=x;
  return {m,h,t};
}
test('Blackout starts every five seconds, then hits after the flickers and a full second',()=>{
  const {m,h,t}=setup();
  advance(m,5);assert.equal(h.blackout,5);
  advance(m,flickerDuration+1-step);assert.equal(t.hp,t.maxHp);
  t.hp=1000;
  advance(m,step);assert.equal(t.hp,900);
  advance(m,5);assert.equal(t.hp,805);
});
test('Fear adds one persistent eye per second of contact up to ten',()=>{
  const {m,h,t}=setup(3);h.blackout=60;
  advance(m,step);assert.equal(t.eyes.length,1);
  const first=t.eyes[0];
  advance(m,1-step);assert.equal(t.eyes.length,1);
  advance(m,step);assert.equal(t.eyes.length,2);
  advance(m,11);assert.equal(t.eyes.length,10);assert.equal(t.eyes[0],first);
  assert.ok(t.eyes.every(e=>Math.hypot(e.x,e.y)<=.76));
});
test('Fear slows movement by 5% per stack and scales incoming damage by 10%',()=>{
  for(const n of [1,5,10]){
    const {m,h,t}=setup(3);
    h.blackout=60;
    advance(m,n-.5);
    Object.assign(t,{x:5,dx:1,dy:0,slowPct:0});
    advance(m,.25);
    assert.ok(Math.abs(t.x-5-2*(1-.05*n))<1e-8);
    t.slowPct=100;t.hp=1000;h.blackout=0;
    advance(m,step+flickerDuration+1);
    assert.equal(t.hp,1000-100*(1+.1*n));
  }
});
test('Change anchors at half health and remains after five seconds',()=>{
  const {m,h}=setup();
  h.hp=1001;advance(m,step);assert.equal(h.changed,false);
  h.hp=1000;h.slowPct=0;advance(m,step);assert.ok(h.changed);
  const start=h.changeAt;
  h.push={ticks:240};advance(m,6);
  assert.equal(h.changeAt,start);assert.equal(h.x,2);assert.equal(h.y,5);
});
test('Wall holds for one second, reads current HP at release and requires a new contact',()=>{
  const {m,h,t}=setup(9.49);
  h.hp=950;t.slowPct=0;
  advance(m,step);assert.ok(t.claw);assert.equal(t.x,9.5);
  advance(m,1-step);assert.equal(t.x,9.5);assert.equal(t.hp,t.maxHp);
  t.hp=800;t.slowPct=100;
  advance(m,step);assert.equal(t.hp,720);assert.equal(t.claw,null);
  advance(m,1.1);assert.equal(t.hp,720);
  t.x=7;advance(m,step);t.y=.5;advance(m,step);assert.ok(t.claw);
  advance(m,1);assert.equal(t.hp,648);
});
test('Wall damage also benefits from Fear and a corner triggers only once',()=>{
  const {m,h,t}=setup(3);advance(m,1.1);assert.equal(t.eyes.length,2);
  h.hp=1000;t.x=.5;t.y=.5;t.hp=1000;
  advance(m,1+step);assert.equal(t.hp,880);
});
test('Change catches an enemy already at the wall before it moves away',()=>{
  const {m,h,t}=setup(.5);
  h.hp=999;t.hp=1000;t.slowPct=0;
  advance(m,step);assert.equal(t.x,.5);assert.ok(t.claw);
  advance(m,1);assert.equal(t.claw,null);
  advance(m,step);assert.ok(t.x>.5);
});
