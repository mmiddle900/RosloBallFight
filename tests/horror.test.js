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
  t.maxHp=2000;t.hp=800;t.slowPct=100;
  advance(m,step);assert.equal(t.hp,720);assert.equal(t.claw,null);
  advance(m,1.1);assert.equal(t.hp,720);
  t.x=7;advance(m,step);t.y=.5;advance(m,step);assert.ok(t.claw);
  advance(m,1);assert.equal(t.hp,648);
});
test('Wall damage also benefits from Fear and a corner triggers only once',()=>{
  const {m,h,t}=setup(3);advance(m,1.1);assert.equal(t.eyes.length,2);
  h.hp=1000;t.x=.5;t.y=.5;t.maxHp=2000;t.hp=1000;
  advance(m,1+step);assert.equal(t.hp,880);
});
test('Change catches an enemy already at the wall before it moves away',()=>{
  const {m,h,t}=setup(.5);
  h.hp=999;t.maxHp=2000;t.hp=1000;t.slowPct=0;
  advance(m,step);assert.equal(t.x,.5);assert.ok(t.claw);
  advance(m,1);assert.equal(t.claw,null);
  advance(m,step);assert.ok(t.x>.5);
});
function grab(kind,hp=1500){
  const m=create('horrorMan',kind),[h,t]=m.fighters;
  Object.assign(h,{hp:900,blackout:60});
  Object.assign(t,{x:9.5,y:5,dx:-1,dy:0,hp,inbound:false});
  return {m,h,t};
}
test('Claw suspends all fighters’ cooldowns for the hold',()=>{
  for(const [kind,keys] of Object.entries({
    commando:['training','drop','operation'],majorJoe:['rifle','grenade','bundle','bayonet'],
    robot333:['metal','pods','shieldIn'],lastKnight:['lastSword','storm','dagger'],
    doorMan:['cane','door','sabotage'],samurai:['slash','mist','thrust'],
    nuclearPlanner:['ground','littleBoy','smr'],horrorMan:['blackout','fearCd']
  })){
    const {m,h,t}=grab(kind);
    for(const key of keys)t[key]=2;
    advance(m,1);
    assert.ok(t.claw,kind);assert.equal(h.hp,900);
    for(const key of keys)assert.equal(t[key],2,kind+' '+key);
    advance(m,step);assert.equal(t.claw,null);
    advance(m,step);assert.ok(t[keys[0]]<2,kind);
  }
});
test('Ready attacks, a flying shot and medkit wait for release',()=>{
  const {m,h,t}=grab('commando');
  t.training=0;t.operation=16;
  m.supplies.push({side:1,x:t.x,y:t.y,mine:false});
  m.projectiles.push({side:1,type:'bullet',x:5,y:5,vx:-20,vy:0,life:1,angle:Math.PI,damage:35,origin:{x:5,y:5}});
  advance(m,1);assert.equal(h.hp,900);assert.equal(t.operation,16);
  assert.equal(m.projectiles.length,1);assert.equal(m.projectiles[0].x,5);
  advance(m,step*2);assert.ok(t.training>0);assert.ok(t.operation<12);
});
test('At exactly 17.5 percent the grab executes immediately, bypassing mitigation',()=>{
  for(const kind of ['commando','nuclearPlanner','lastKnight']){
    const {m,t}=grab(kind);
    t.hp=t.maxHp*.175;
    advance(m,step);
    assert.equal(t.hp,0);assert.ok(m.over);assert.equal(t.claw,null);
    const fx=m.fx.find(e=>e.type==='crushSpray');
    assert.equal(fx.amount,t.maxHp*.175);
    advance(m,1);assert.ok(!m.fx.some(e=>e.type==='crushSpray'));
  }
});
test('Above 17.5 percent a normal crush sprays only the HP actually lost',()=>{
  const {m,t}=grab('nuclearPlanner',351);
  advance(m,step);assert.ok(t.claw);
  advance(m,1);
  const fx=m.fx.find(e=>e.type==='crushSpray');
  assert.ok(t.hp>0);assert.equal(fx.amount,351-t.hp);
  assert.ok(!fx.execute);
});
test('Falling to 17.5 percent during the hold executes immediately',()=>{
  const {m,h,t}=grab('commando',400);
  h.blackoutHitAt=.5;
  advance(m,.5);
  assert.equal(t.hp,0);assert.ok(m.over);
});
