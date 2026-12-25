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
  assert.equal(t.hp,9849);
  assert.equal(s.slash,3);
  assert.ok(m.stop>0 && m.shake>0);
  const position=t.x;
  advance(m,.05);
  assert.equal(t.x,position);
  advance(m,.42);
  assert.equal(t.flash,0);
  assert.equal(s.attack,null);
  assert.notEqual(t.x,position);
});

test('thrust aims across the direction of travel and applies one bleed per hit', () => {
  const {m,s,t} = setup();
  assert.ok(inLine(s,{x:12,y:5.5},0));
  assert.ok(!inLine(s,{x:12.1,y:5},0));
  assert.ok(!inLine(s,{x:7,y:5.51},0));
  assert.ok(!inLine(s,{x:1,y:5},0));
  s.thrust=0;
  s.dx=0;
  s.dy=1;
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

test('mist reduces speed immediately to 0.8 then fully restores it after 3s', () => {
  const {m,s,t}=setup();
  t.y=1;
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
    if(i<119) assert.equal(t.hp,9999);
  }
  assert.equal(cuts.size,20);
  assert.equal(t.hp,9699);
  assert.equal(m.combo,null);
  while(m.stop>0) advance(m,step);
  const start=t.x;
  advance(m,step);
  near(t.x-start,50*step);
  for(let i=0;i<20 && t.push;i++) advance(m,step);
  assert.equal(t.push,null);
  near(t.x,9.5);
  advance(m,step);
  near(t.x,9.5-8*step);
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
  b.thrust=0;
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
