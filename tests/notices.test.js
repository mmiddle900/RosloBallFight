const test = require('node:test');
const assert = require('node:assert/strict');
const { create, advance, step, noticeColor } = require('../combat.js');
const notices = m => m.fx.filter(e => e.type === 'notice');

test('healing, utility and per-hit damage tiers', () => {
  assert.deepEqual([-1,0,5,99,100,249,250,300].map(noticeColor),
    ['#63f59a','#85eaff','#ffe460','#ffe460','#ff9c42','#ff9c42','#ff545c','#ff545c']);
});

test('one callout per cast for both grenade skills and the pod volley', () => {
  const m = create('robot333','majorJoe');
  m.fighters[0].pods=0;
  Object.assign(m.fighters[1],{grenade:0,bundle:0});
  advance(m,.15);
  assert.deepEqual(notices(m).map(e=>[e.name,e.count,e.color]),[
    ['미사일 포드',1,noticeColor(5)],['수류탄 묶음',1,noticeColor(250)],['수류탄',1,noticeColor(250)]
  ]);
  advance(m,1);
  assert.equal(notices(m).length,0);
});

test('guard alone is silent, simultaneous grenade parries share a counter', () => {
  const m=create('robot333','majorJoe');
  const [r,j]=m.fighters;
  Object.assign(r,{metal:0,dx:1,dy:0});
  Object.assign(j,{x:4,dx:1,dy:0,rifle:1});
  advance(m,step);
  assert.equal(notices(m).length,0);
  j.bundle=0;
  advance(m,step);
  assert.deepEqual(notices(m).filter(e=>e.side===0).map(e=>[e.name,e.count]),[['패링 성공!',3]]);
});

test('thrust includes bleed bonus and a direct counter announces on the other side', () => {
  const m=create('samurai','robot333');
  Object.assign(m.fighters[0],{thrust:0,dx:1,dy:0});
  Object.assign(m.fighters[1],{metal:0,bleed:4,dx:-1,dy:0});
  advance(m,step);
  assert.ok(notices(m).some(e=>e.side===0 && e.name==='찌르기' && e.color===noticeColor(250)));
  assert.ok(notices(m).some(e=>e.side===1 && e.name==='패링 성공!'));
});
