// Distances are in cells, times in simulation seconds.
const Combat = (() => {
  const size = 10;
  const radius = 0.5;
  const mistRadius = 1;
  const blackMistInterval = .1;
  const blackMistDamage = caster => caster.hp * .15 * blackMistInterval;
  const speed = 8;
  const step = 1 / 120;
  const clawExecutionRatio = .075;
  const bundleCooldown = 35;
  const shovelCooldown = 3;
  const knowledgeCooldown = 11;
  const knifeRootDuration = .35;
  const lastSwordReach = 5;
  const openingRun = 2;
  const cleaveStep = .5;
  const knightDashSpeed = 20;
  const cleaveDepth = 3;
  const knightPrepTicks = Math.round(.5 / step);
  const daggerCooldown = 3;
  const doorLimit=5, doorSpacing=2.5, doorWidth=.7, doorHeight=1.5, doorDelay=3;
  const caneWidth=1.25, caneLength=4, sabotageRadius=3;
  const visitTicks=Math.round(1.5/step), caneDuration=.28;
  const daggerSlowPct = 6;
  const daggerSlowTicks = Math.round(3 / step);
  const daggerExtensionTicks = Math.round(1 / step);
  const stormReductionPerDagger = .25;
  const stormRadius = 2.5;
  const stormInterval = Math.round(.1 / step);
  const shieldReductionPct = 25;
  const shieldSwordPenaltyPct = 40;
  const shieldHalfArc = 3 * Math.PI / 4;
  const swordCooldown = 6;
  const swordWait = 2;
  const shieldTimeScale = .5;
  const parryRadius = 3;
  const parryThreshold = 100;
  const returnSpeed = 60;
  const halfArc = Math.PI * 75 / 180;
  const rangeLife = 0.34;
  const bleedDamagePerStack = 1;
  const skillEnglish = {
    '도굴삽':'Digging Shovel', '발굴':'Excavation', '지식의 힘':'Knowledge',
    '검은 안개':'Black mist', '자화상':'Self portrait',
    '암전':'Blackout', '공포':'Fear', '변신':'Change',
    '작전':'Operation', '코만도 훈련':'Commando training', '데드 드롭':'Dead drop', '작전 개시':'Start operation',
    '지팡이':'Cane', '문':'Door', '문의 공작':"Door's Sabotage",
    '마지막 검':'Last Sword', '피의 단검':'Blood Dagger', '폭풍의 눈':"Storm's Eye",
    '안개 동화':'Mist Form', '찌르기':'Thrust', '안개 베기':'Mist Slash',
    '수류탄':'Grenade', '총검 돌격':'Bayonet Charge', '수류탄 묶음':'Grenade Bundle',
    '미사일 포드':'Missile Pods', '전술 방패':'Tactical Shield', '패링 성공!':'Parry!',
    '맨해튼 프로젝트':'Manhattan Project', '초록생 땅':'Green ground',
    '작은 남자':'Little boy', '소형 핵분열기':'SMR', '방호복':'hazmat suit'
  };
  const roster = {
    samurai: { name: 'Samuri Man', hp: 2000 },
    target: { name: 'Target', hp: 9999 },
    majorJoe: { name: 'Major Joe', hp: 2000 },
    nuclearPlanner: { name: 'Nuclear Planner', hp: 1500 },
    robot333: { name: 'Robot - 333', hp: 2250 },
    lastKnight: { name:'Last Knight', hp:1750 },
    doorMan: { name:'Door Man', hp:2000 },
    gww: { name:'G.W.W', fullName:'Go away with the wind', hp:2000 },
    horrorMan: { name:'Horror Man', hp:2000 },
    commando: { name:'Commando', hp:2000 },
    treasureHunter: { name:'Treasure Hunter', hp:2000 }
  };
  const direction = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const distance = (a, b) => Math.hypot(b.y - a.y, b.x - a.x);
  const facing = f => Math.atan2(f.dy, f.dx);
  const unit = angle => ({ dx: Math.cos(angle), dy: Math.sin(angle) });
  function fighter(kind, side) {
    return {
      kind, side, team:side, x: side ? 8 : 2, y: 5, ...unit(Math.random() * 2 * Math.PI),
      hp: roster[kind].hp, maxHp: roster[kind].hp, bleed: 0, bleedTimer: 0, wounds: [],
      slowPct: 0, slowTicks: 0,
      slash: 3, mist: 10, thrust: 8, smoke: 0, used: false,
      rooted:0, eyes:[], claw:null, wallHeld:false,
      ...(kind==='treasureHunter' && {shovel:shovelCooldown,excavation:8,knowledge:knowledgeCooldown,dig:0,treasure:0,empowered:false}),
      ...(kind==='gww' && {points:[],onWall:false,portraits:0,windTime:0,fogDensity:1}),
      ...(kind==='horrorMan' && {blackout:5,blackoutHitAt:Infinity,darkAt:-100,fearCd:0,changed:false,changeAt:-100}),
      ...(kind==='commando' && {x:5,y:5,inbound:true,training:6,drop:11.3,operation:60,radio:0,burst:0}),
      ...(kind==='doorMan' && {cane:5, door:doorDelay, sabotage:15, doors:[], inside:null, exitAt:-1}),
      rifle: 0, grenade: 8, bundle: bundleCooldown, bundleAt: -1, thrownAt: -1, bayonet: 12, charge: null, dashEnded: -1, stun: 0, pin: 0, aim: null,
      ...(kind === 'lastKnight' && {lastSword:5, dagger:daggerCooldown, daggerAt:-1, storm:20, knight:null}),
      ...(kind === 'nuclearPlanner' && { ground:10, littleBoy:20, smr:30, fission:0, reactor:false, reactorTicks:0 }),
      ...(kind === 'robot333' && { metal: swordCooldown, windup: null, parry: null, pods: 15, shieldIn: 25, salvo: null, shield: null }),
      attack: null, push: null, flash: 0
    };
  }
  function create(left, right) {
    return {
      fighters: [fighter(left, 0), fighter(right, 1)], time: 0, supplies: [], zones: [], fx: [], sounds: [], projectiles: [],
      stop: 0, shake: 0, combo: null, over: false, elapsed: 0
    };
  }
  function inArc(a, b, angle, reach) {
    return distance(a, b) <= reach && Math.cos(direction(a, b) - angle) >= Math.cos(halfArc) - 1e-9;
  }
  function inLine(a, b, angle, reach = 10) {
    const x = b.x - a.x, y = b.y - a.y;
    const along = x * Math.cos(angle) + y * Math.sin(angle);
    const side = y * Math.cos(angle) - x * Math.sin(angle);
    return along >= 0 && along <= reach + 1e-9 && Math.abs(side) <= 0.5;
  }
  function effect(m, type, f, life, extra = {}) {
    m.fx.push({ type, x: f.x, y: f.y, side: f.side, life, age: 0, ...extra });
  }
  function effectAt(m, type, x, y, side, life, extra = {}) {
    m.fx.push({ type, x, y, side, life, age: 0, ...extra });
  }
  // Cast labels use per-hit power before mitigation. Negative amounts denote healing.
  function noticeColor(amount) {
    if (amount < 0) return '#63f59a';
    if (!amount) return '#85eaff';
    return amount < 100 ? '#ffe460' : amount < 250 ? '#ff9c42' : '#ff545c';
  }
  function notifySkill(m, f, name, amount = 0) {
    // Simultaneous deflections share a single readable callout.
    const repeat = m.fx.find(e => e.type === 'notice' && e.side === f.side && e.name === name);
    if (repeat) {
      repeat.age = 0;
      repeat.count++;
      return;
    }
    effect(m, 'notice', f, .96, { name, color:noticeColor(amount), count:1 });
  }
  function sound(m, type, f) {
    m.sounds.push({ type, side: f.side, x: f.x });
  }
  // Attack range rule: every attack briefly paints a translucent red preview.
  function attackRange(m, f, shape, extra = {}) {
    effect(m, 'range', f, rangeLife, { shape, ...extra });
  }
  function shieldImpact(target, source) {
    // A shot can arrive from behind even if the shooter is now in front.
    const angle = ['bullet','missile','dagger','crescent'].includes(source.type)
      ? Math.atan2(-source.vy, -source.vx) : direction(target, source);
    const offset = angle - target.shield.angle;
    return Math.cos(offset) >= Math.cos(shieldHalfArc) - 1e-9 ? offset : null;
  }
  const guarding = f => !f.claw && f.windup?.left > 0;
  function consumeSword(f) {
    f.windup = null;
    f.metal = swordCooldown * (f.shield ? shieldTimeScale : 1);
  }
  function parry(m, f, contact, projectile) {
    const angle = direction(f,contact);
    const reach = Math.min(parryRadius,distance(f,contact));
    f.parry = { time:m.time, angle, reach, projectile, guardAngle:f.windup.angle };
    effectAt(m,'parry',f.x+reach*Math.cos(angle),f.y+reach*Math.sin(angle),
      f.side,.36,{angle});
    sound(m,'parry',f);
    notifySkill(m, f, '패링 성공!');
  }
  const hidden = f => !!(f.inbound || f.smoke || f.inside);
  function damage(m, target, amount, source, group = null) {
    // Manhattan has no attacking source for counter or shield calculations.
    if (target.inbound || (hidden(target) && group !== 'manhattan')) return false;
    // Only a fighter's direct hit can be countered here. Swap once, before
    // mitigation, so a second waiting sword cannot start a reflection loop.
    const counter = group !== 'blackSmoke' && guarding(target) && source?.kind && amount >= parryThreshold;
    if (counter) {
      parry(m,target,source,false);
      if (source.inside) return false;
      [target,source] = [source,target];
    }
    const light = group === 'blackMist' || (amount === 5 && (!!source || group === 'radiation'));
    // Damage over time has no incoming direction and makes no new wound.
    if (target.shield && source) {
      const offset = shieldImpact(target, source);
      if (offset !== null) {
        amount *= 1 - shieldReductionPct / 100;
        const shield = target.shield;
        if (m.time - shield.lastBlock > .075) sound(m, 'block', target);
        shield.lastBlock = m.time;
        shield.impact = offset;
      }
    }
    if (target.kind==='nuclearPlanner' && group!=='manhattan' && group!=='execution') {
      // Apply to each hit, including small DoT ticks, without rounding to whole HP.
      amount=amount*80/100;
      if (!target.hazmatShown) {
        target.hazmatShown=true;
        notifySkill(m,target,'방호복');
      }
    }
    if(group!=='execution') amount*=1+target.eyes.length*.1;
    target.hp = Math.max(0, target.hp - amount);
    change(m,target);
    // Keep each hit independent, but combine overlapping numbers from the same volley.
    if (group) {
      const recent = m.fx.find(e => e.group === group && e.side === target.side && e.amount === amount && e.age < (group==='storm' ? .85 : .05));
      if (recent) {
        recent.count++;
        if (group==='storm') {
          recent.age=.16;
          recent.x=target.x;
          recent.y=target.y;
          target.flash=.065;
        }
        return true;
      }
    }
    target.flash = Math.max(target.flash, light ? .038 : .12);
    const blackHit=group==='blackout' || group==='crush' || group==='execution';
    if (source && !blackHit) {
      const positionAngle = Math.random() * Math.PI * 2;
      const positionRadius = Math.sqrt(Math.random()) * .48;
      target.wounds.push({
        x: Math.cos(positionAngle) * positionRadius,
        y: Math.sin(positionAngle) * positionRadius,
        rotation: Math.random() * Math.PI * 2,
        size: .66 + Math.random() * .38,
        age: 0
      });
      if (target.wounds.length > 6) target.wounds.shift();
    }
    const heavy = amount >= 300;
    if (!light) effect(m, 'impact', target, 0.31, { heavy, blackHit });
    // Accumulate only the floating label. Every shot still resolves independently.
    const rapid = source?.rapid || source?.attack?.rapid;
    const tally = rapid && m.fx.find(e=>e.type==='damage' && e.rapid && e.side===target.side);
    if (tally) {
      tally.total+=amount;
      tally.count++;
      tally.age=0;
      tally.x=target.x;
      tally.y=target.y;
    } else {
      const numberLife = light ? .38 : .87;
      const data={ amount, light, group, count:1 };
      if (rapid) { data.rapid=true; data.total=amount; }
      effect(m, 'damage', target, numberLife, data);
    }
    // Normal basic attacks do not pause the simulation; only heavy hits use hitstop.
    m.stop = Math.max(m.stop, heavy ? 0.12 : 0);
    m.shake = Math.max(m.shake, heavy ? 0.26 : light ? .022 : 0.16);
    if(target.claw && target.hp<=target.maxHp*clawExecutionRatio) crush(m,target,true);
    return !counter;
  }
  const bounceSpread = Math.PI / 6;
  const scatter = angle => unit(angle + (Math.random()*2 - 1)*bounceSpread);
  function inward(f, v) {
    return (f.x > radius || v.dx > 0) && (f.x < size-radius || v.dx < 0) &&
           (f.y > radius || v.dy > 0) && (f.y < size-radius || v.dy < 0);
  }
  function walls(f) {
    let touched = false;
    for (const axis of ['x', 'y']) {
      const v = 'd' + axis;
      const edge = size - radius;
      if (f[axis] <= radius && f[v] < 0 || f[axis] >= edge && f[v] > 0) {
        f[v] *= -1;
        touched = true;
      }
      f[axis] = Math.max(radius, Math.min(edge, f[axis]));
    }
    // Resolve both axes before sampling once for a corner. Reject directions
    // that immediately cross the wall again, rather than clipping the angle.
    if (touched) {
      const angle = facing(f);
      for (let i=0; i<16; i++) {
        const v = scatter(angle);
        if (inward(f,v)) {
          Object.assign(f,v);
          break;
        }
      }
    }
    if(f.points) windWall(f);
    return touched;
  }
  // Keep the unused part of a step after a wall bounce so the full trip is 100 cells.
  function moveBlownFighter(f) {
    let travel=50*step;
    const edge=size-radius;
    while (travel>1e-9) {
      const tx=f.dx ? ((f.dx>0 ? edge : radius)-f.x)/f.dx : Infinity;
      const ty=f.dy ? ((f.dy>0 ? edge : radius)-f.y)/f.dy : Infinity;
      const d=Math.max(0,Math.min(travel,tx,ty));
      f.x+=f.dx*d;
      f.y+=f.dy*d;
      if (d===tx) f.x=f.dx>0 ? edge : radius;
      if (d===ty) f.y=f.dy>0 ? edge : radius;
      travel-=d;
      if (!walls(f)) break;
    }
    if (!--f.push.ticks) f.push=null;
  }
  function move(m, f) {
    if (f.inside || f.inbound || f.rooted || f.changed || f.claw || f.radio || f.dig) return;
    if (f.push?.ticks) return moveBlownFighter(f);
    if (f.stun > 0 || (f.charge?.phase === 'prepare')) return;
    if (f.knight && !f.push) return moveKnight(m,f);
    if (f.charge?.phase === 'dash') {
      const travel = (f.kind === 'robot333' ? 20 : 100) * step;
      f.x += f.dx * travel;
      f.y += f.dy * travel;
      // Keep the last segment alive until contact has been checked at the wall.
      f.charge.wall = walls(f);
      return;
    }
    if (f.kind!=='commando' && f.attack && f.attack.type !== 'metal' && f.attack.age < 0.09) return;
    const velocity = f.push ? 50 : speed * (f.smoke > 0 ? 0.1 : 1) * (1 - f.slowPct / 100) * (1 - .05*f.eyes.length);
    f.x += f.dx * velocity * step;
    f.y += f.dy * velocity * step;
    if (walls(f) && f.push) {
      f.push = null;
      effect(m, 'impact', f, 0.25);
      m.shake = Math.max(m.shake, 0.12);
    }
  }
  const projectileDamage = p => p.damage ?? (p.type === 'grenade' ? 250 : 5);
  function beginStorm(m,f) {
    if (f.storm || f.knight || f.attack || f.stun || f.push || !f.hp) return;
    const target=nearest(m,f);
    if (!target) return;
    const angle=direction(f,target);
    f.storm=20;
    f.knight={mode:'storm',angle,ticks:0,started:m.time,launched:new Set(),lastBlock:-1};
    Object.assign(f,unit(angle));
    sound(m,'bayonetDash',f);
    notifySkill(m,f,'폭풍의 눈',50);
  }
  // Test relative motion so a moving storm catches a shot even between frames.
  function stormBlocks(m,p,x0,y0) {
    for (const f of m.fighters) {
      const k=f.knight;
      if (k?.mode!=='storm' || !f.hp) continue;
      const team=p.owner?.team ?? m.fighters.find(t=>t.side===p.side)?.team ?? p.side;
      if (team===f.team) continue;
      const start=x0!==undefined && k.moved===m.time;
      const x=(x0??p.x)-(start?k.fromX:f.x), y=(y0??p.y)-(start?k.fromY:f.y);
      const dx=p.x-f.x-x, dy=p.y-f.y-y;
      const a=dx*dx+dy*dy, b=x*dx+y*dy, c=x*x+y*y-stormRadius*stormRadius;
      let t=0;
      if (c>1e-9) {
        const det=b*b-a*c;
        if (!a || b>=0 || det<0) continue;
        t=(-b-Math.sqrt(det))/a;
        if (t>1+1e-9) continue;
      }
      const bx=(x0??p.x)*(1-t)+p.x*t, by=(y0??p.y)*(1-t)+p.y*t;
      effectAt(m,'stormBlock',bx,by,f.side,.17,{angle:Math.atan2(by-f.y,bx-f.x)});
      if (m.time-k.lastBlock>.075) {
        sound(m,'block',f);
        k.lastBlock=m.time;
      }
      return true;
    }
    return false;
  }
  function launch(m,p) {
    if (stormBlocks(m,p)) return;
    m.projectiles.push(p);
    deflect(m,p,p.x,p.y);
  }
  function deflect(m,p,x0,y0) {
    if (p.reflected || projectileDamage(p) < parryThreshold) return false;
    for (const f of m.fighters) {
      if (!f.hp || !guarding(f) || f.team === (p.owner?.team ?? p.side)) continue;
      if (tryDeflect(m,p,x0,y0,f)) return true;
    }
    return false;
  }
  function tryDeflect(m,p,x0,y0,f) {

    // Intersect the flight segment with both the forward half-plane and
    // the radius. Check the whole segment, including a shot already inside.
    const {dx,dy} = unit(f.windup.angle);
    const x=x0-f.x, y=y0-f.y, vx=p.x-x0, vy=p.y-y0;
    const front=x*dx+y*dy, along=vx*dx+vy*dy;
    let lo=0, hi=1;
    if (Math.abs(along)<1e-9) {
      if (front < -1e-9) return false;
    } else if (along>0) lo=Math.max(lo,-front/along);
    else hi=Math.min(hi,-front/along);
    const a=vx*vx+vy*vy, b=x*vx+y*vy, c=x*x+y*y-parryRadius*parryRadius;
    if (a>1e-12) {
      const det=b*b-a*c;
      if (det < -1e-9) return false;
      const root=Math.sqrt(Math.max(0,det));
      lo=Math.max(lo,(-b-root)/a);
      hi=Math.min(hi,(-b+root)/a);
    } else if (c>1e-9) return false;
    if (lo>hi+1e-9) return false;

    p.x=x0+vx*lo;
    p.y=y0+vy*lo;
    parry(m,f,p,true);
    const shooter=p.owner ?? m.fighters[p.side];
    if (p.owner) p.owner=f;
    // A grenade can be parried on its spawn tick, at its thrower's center.
    const angle=direction(distance(p,shooter)<1e-9 ? f : p,shooter);
    Object.assign(p,{ side:f.side, reflected:true, angle, origin:{x:p.x,y:p.y},
      age:0, life:Math.SQRT2*size/returnSpeed+step,
      vx:returnSpeed*Math.cos(angle), vy:returnSpeed*Math.sin(angle) });
    return true;
  }
  function shoot(m, f) {
    const target = m.fighters.find(t => t.side !== f.side && t.hp > 0 && !hidden(t));
    if (!target) return;
    const angle = direction(f, target);
    f.aim = angle;
    f.rifle = .1;
    effect(m, 'brass', f, .29, { angle });
    launch(m,{
      type: 'bullet', side: f.side, x: f.x, y: f.y, origin: { x: f.x, y: f.y }, angle,
      vx: Math.cos(angle) * 50, vy: Math.sin(angle) * 50, life: .24
    });
    sound(m, 'rifle', f);
  }
  function explode(m, p) {
    const reach = 2.5;
    attackRange(m, p, 'blast', { reach, angle: 0 });
    effect(m, 'explosion', p, .68, { radius: reach });
    sound(m, 'explosion', p);
    for (const target of m.fighters) {
      if (target.side === p.side || !target.hp || hidden(target)) continue;
      if (distance(target, p) <= reach) {
        damage(m, target, projectileDamage(p), p);
        target.stun = Math.max(target.stun, .5);
      }
    }
  }
  // Each zone owns its clock and caster. Team decides hostility, never character kind.
  function fallout(m, owner, position, large) {
    m.zones.push({
      owner, side:owner.side, x:position.x, y:position.y, radius:large ? 6 : 1.5,
      amount:large ? 5 : 75, gain:large ? 0.5 : 1, ticks:0,
      interval:Math.round((large ? .05 : .25)/step)
    });
  }
  function plannerSkills(m,f) {
    if (f.stun || f.push || (f.ground && f.littleBoy)) return;
    let target;
    for (const t of m.fighters) {
      if (!t.hp || t.team===f.team || hidden(t)) continue;
      if (!target || distance(f,t)<distance(f,target)) target=t;
    }
    if (!f.ground) {
      f.ground=10;
      fallout(m,f,f,false);
      notifySkill(m,f,'초록생 땅',75);
    }
    if (!f.littleBoy && target) {
      f.littleBoy=20;
      const angle=direction(f,target);
      const {dx,dy}=unit(angle);
      notifySkill(m,f,'작은 남자',500);
      sound(m,'missiles',f);
      launch(m,{type:'littleBoy',owner:f,side:f.side,x:f.x,y:f.y,angle,
        vx:12*dx,vy:12*dy,damage:500,age:0});
    }
  }
  function wallBurst(m,p) {
    fallout(m,p.owner,p,true);
    effect(m,'explosion',p,.8,{radius:6});
    sound(m,'explosion',p);
    for (const t of m.fighters) {
      if (!t.hp || t.team===p.owner.team || distance(t,p)>6) continue;
      if (damage(m,t,p.damage,p) && p.owner.kind==='nuclearPlanner') p.owner.fission+=10;
    }
  }
  function updateFallout(m) {
    for (const z of m.zones) {
      if (z.owner.claw) continue;
      if (++z.ticks % z.interval !== 0) continue;
      for (const t of m.fighters) {
        if (!t.hp || t.team===z.owner.team || distance(t,z)>z.radius) continue;
        if (damage(m,t,z.amount,null,'radiation') && z.owner.kind==='nuclearPlanner') {
          z.owner.fission+=z.gain;
        }
      }
    }
  }
  function plannerClock(m,f) {
    for (const key of ['ground','littleBoy','smr']) f[key]=f[key]<=step+1e-9 ? 0 : f[key]-step;
    if (!f.smr && !f.reactor) {
      f.reactor=true;
      notifySkill(m,f,'소형 핵분열기');
    } else if (f.reactor && ++f.reactorTicks===Math.round(1/step)) {
      f.reactorTicks=0;
      f.fission++;
    }
  }
  function manhattan(m,f) {
    f.fission=100;
    f.detonated=true;
    notifySkill(m,f,'맨해튼 프로젝트',2000);
    effectAt(m,'manhattan',size/2,size/2,f.side,1.5,{});
    sound(m,'explosion',f);
    for (const t of m.fighters) {
      damage(m,t,2000,null,'manhattan');
    }
  }
  // A knight's combo, projectiles and healing belong to that fighter alone.
  const foe = (f,t) => t.team!==f.team && t.hp>0 && !hidden(t);
  function nearest(m,f) {
    let best;
    for (const t of m.fighters) {
      if (foe(f,t) && (!best || distance(f,t)<distance(f,best))) best=t;
    }
    return best;
  }
  function drain(m,owner,victim,amount,source,ratio) {
    const hp=victim.hp;
    const dagger=source.type==='dagger';
    if (!damage(m,victim,amount,source,dagger?'dagger':'storm')) return;
    if (dagger) {
      victim.slowPct=Math.min(100,victim.slowPct+daggerSlowPct);
      victim.slowTicks+=victim.slowTicks ? daggerExtensionTicks : daggerSlowTicks;
    }
    if (!owner.hp) return;
    // Count each landed blade even if the heal is capped or damage labels merge.
    if (dagger && owner.kind==='lastKnight') {
      owner.storm=Math.max(0,owner.storm-stormReductionPerDagger);
    }
    heal(m,owner,(hp-victim.hp)*ratio);
  }
  function heal(m,owner,amount) {
    if (!owner.hp) return;
    const gained=Math.min(owner.maxHp-owner.hp,amount);
    if (gained<=0) return;
    owner.hp+=gained;
    const recent=m.fx.find(e=>e.type==='heal' && e.side===owner.side && e.age<.13);
    if (recent) recent.amount+=gained;
    else effect(m,'heal',owner,.52,{amount:gained});
  }
  function caneStrike(m,f,angle,length,amount) {
    if (f.inside) effect(m,'caneSwing',f,.32,{angle,length});
    else attackRange(m,f,'cane',{angle,length,width:caneWidth});
    notifySkill(m,f,'지팡이',amount);
    sound(m,f.inside ? 'slash' : 'thrust',f);
  }
  function basicCane(m,f) {
    if (f.cane) return;
    const angle=facing(f), c=Math.cos(angle), s=Math.sin(angle);
    const targets=m.fighters.filter(t=>{
      if (!foe(f,t)) return false;
      const x=t.x-f.x, y=t.y-f.y, forward=x*c+y*s;
      return forward>=0 && forward<=caneLength+1e-9 && Math.abs(y*c-x*s)<=caneWidth/2+1e-9;
    });
    if (!targets.length) return;
    f.cane=5;
    f.attack={type:'cane',angle,age:0,duration:caneDuration};
    caneStrike(m,f,angle,caneLength,200);
    for (const target of targets) damage(m,target,200,f);
  }
  function touchesDoor(f,d) {
    const x=Math.max(0,Math.abs(f.x-d.x)-doorWidth/2);
    const y=Math.max(0,Math.abs(f.y-d.y)-doorHeight/2);
    return x*x+y*y<=radius*radius+1e-9;
  }
  function placeDoor(m,f) {
    // Keep construction ready until the entire door fits at the fighter's center.
    if (f.y<doorHeight/2 || f.y>size-doorHeight/2) return;
    for (const fighter of m.fighters) {
      if (fighter.doors?.some(d=>distance(f,d)<doorSpacing)) return;
    }
    f.doors.push({x:f.x,y:f.y,placed:m.time,blocked:false,fresh:true});
    f.door=doorDelay;
    notifySkill(m,f,'문');
  }
  function doorClock(f) {
    for (const key of ['cane','door','sabotage']) {
      if (f.inside?.visited && key!=='cane') continue;
      f[key]=f[key]<=step+1e-9 ? 0 : f[key]-step;
    }
  }
  const coolingDoor=(d,time)=>time+1e-9<(d.reopenAt ?? 0);
  function visitDoor(m,f,d) {
    const state=f.inside;
    if (state.current) {
      state.current.reopenAt=m.time+doorDelay;
      effect(m,'doorJump',f,.38,{toX:d.x,toY:d.y});
    }
    f.x=d.x;
    f.y=d.y;
    state.current=d;
    state.visited?.add(d);
    state.ticks=0;
    state.entered=m.time;
    sound(m,'mist',f);
  }
  function doorContact(m,f) {
    if (f.inside || f.claw || f.stun || f.push || !f.hp) return;
    let entry;
    for (const d of f.doors) {
      if (!touchesDoor(f,d)) {
        d.blocked=false;
        d.fresh=false;
        continue;
      }
      // Sabotage can use a newly touched door, but placing one is not a new contact.
      if (d.blocked || coolingDoor(d,m.time) || ((f.sabotage || d.fresh) && m.time-d.placed<doorDelay-1e-9)) continue;
      if (!entry || distance(f,d)<distance(f,entry)) entry=d;
    }
    if (!entry) return;
    const sabotage=!f.sabotage;
    f.attack=null;
    f.inside={visited:sabotage ? new Set() : null};
    visitDoor(m,f,entry);
    if (sabotage) notifySkill(m,f,'문의 공작',150);
    else {
      heal(m,f,25);
      notifySkill(m,f,'문',-25);
    }
  }
  function leaveDoor(m,f) {
    f.inside.current.reopenAt=m.time+doorDelay;
    if (f.inside.visited) f.sabotage=15;
    f.inside=null;
    f.exitAt=m.time;
    // Overlapping doors must all be cleared before another entry.
    for (const d of f.doors) d.blocked=touchesDoor(f,d);
    walls(f);
  }
  function doorSkills(m,f) {
    const state=f.inside;
    if (f.stun || f.push || !f.hp) return;
    if (!state && !f.door && f.doors.length<doorLimit) placeDoor(m,f);
    if (!state) {
      basicCane(m,f);
      return;
    }
    if (state.entered!==m.time) state.ticks++;
    if (!state.visited) {
      if (state.ticks>=Math.round(1/step)) state.done=true;
      return;
    }
    const target=nearest(m,f);
    if (target && distance(f,target)<=sabotageRadius+1e-9) {
      caneStrike(m,f,direction(f,target),distance(f,target),150);
      damage(m,target,150,f);
    } else if (state.ticks<visitTicks) return;
    let next;
    for (const d of f.doors) {
      if (state.visited.has(d) || coolingDoor(d,m.time)) continue;
      if (!next || distance(f,d)<distance(f,next)) next=d;
    }
    if (next) visitDoor(m,f,next);
    else state.done=true;
  }
  function lastSwordHit(m,owner,target,amount,shot=null) {
    const before=target.hp;
    if (!damage(m,target,amount,shot ?? owner,shot ? 'crescent' : null)) return false;
    const dealt=before-target.hp;
    if (shot) {
      if (!shot.reflected && owner.kind==='lastKnight') heal(m,owner,dealt);
    } else {
      // Resolve simultaneous swings before healing either knight.
      owner.swordHeal=(owner.swordHeal ?? 0)+dealt;
    }
    return true;
  }
  function bloodShot(m,f,angle,dagger) {
    const velocity=dagger ? 18 : 24;
    launch(m,{type:dagger?'dagger':'crescent',owner:f,side:f.side,x:f.x,y:f.y,angle,
      damage:dagger?50:125,vx:velocity*Math.cos(angle),vy:velocity*Math.sin(angle),life:1,age:0});
  }
  function bloodFlight(m,p) {
    const x=p.x,y=p.y;
    p.x+=p.vx*step;
    p.y+=p.vy*step;
    p.age+=step;
    if (stormBlocks(m,p,x,y)) return true;
    if (deflect(m,p,x,y)) return false;
    const dagger=p.type==='dagger';
    const c=Math.cos(p.angle),s=Math.sin(p.angle);
    for (const t of m.fighters) {
      if (!foe(p.owner,t)) continue;
      const dx=t.x-p.x,dy=t.y-p.y;
      // Project the target onto the axes of the moving 4 x 0.5 wave.
      const along=Math.max(0,Math.abs(dx*c+dy*s)-.25);
      const across=Math.max(0,Math.abs(dy*c-dx*s)-2);
      if (dagger ? distance(p,t)>radius+.11 : Math.hypot(along,across)>radius) continue;
      if (dagger) drain(m,p.owner,t,p.damage,p,1);
      else {
        lastSwordHit(m,p.owner,t,p.damage,p);
        effect(m,'waveAfterimage',p,.21,{angle:p.angle});
      }
      effect(m,'cut',t,.15,{angle:p.angle});
      sound(m,'cut',t);
      return true;
    }
    return p.x<=0 || p.y<=0 || p.x>=size || p.y>=size;
  }
  // Preview and hit detection use the same stopping point. Only the knight moves.
  function cleaveTravel(m,f,angle) {
    const {dx,dy}=unit(angle);
    const toWall=(pos,v)=>v===0 ? Infinity : ((v>0 ? size-radius : radius)-pos)/v;
    let travel=Math.min(cleaveStep,toWall(f.x,dx),toWall(f.y,dy));
    for (const t of m.fighters) {
      if (t===f || !t.hp || hidden(t)) continue;
      const x=t.x-f.x, y=t.y-f.y;
      const along=x*dx+y*dy, across=y*dx-x*dy;
      const d=4*radius*radius-across*across;
      if (along>0 && d>0) travel=Math.min(travel,along-Math.sqrt(d));
    }
    return Math.max(0,travel);
  }
  function moveKnight(m,f) {
    const k=f.knight;
    if (k.mode==='windup') return;
    if (k.mode==='advance') {
      // Run on the cast heading. Contact can end this leg before the full run.
      const travel=Math.min(knightDashSpeed*step,k.left);
      f.x+=travel*Math.cos(k.angle);
      f.y+=travel*Math.sin(k.angle);
      k.left-=travel;
      if (walls(f)) k.left=0;
      return;
    }
    if (k.mode==='storm') {
      k.fromX=f.x;
      k.fromY=f.y;
      k.moved=m.time;
      // Snap the final partial step to the boundary, even after a long diagonal.
      for (const axis of ['x','y']) {
        const v=f['d'+axis];
        f[axis]+=4*step*v;
        if (v<0 && f[axis]<radius+1e-9) f[axis]=radius;
        if (v>0 && f[axis]>size-radius-1e-9) f[axis]=size-radius;
      }
      k.wall=walls(f);
      return;
    }
    const target=m.fighters.find(t=>t.side===k.target && foe(f,t));
    if (!target) { f.knight=null; return; }
    k.angle=direction(f,target);
    const travel=Math.min(knightDashSpeed*step,Math.max(0,distance(f,target)-2*radius));
    f.x+=travel*Math.cos(k.angle);
    f.y+=travel*Math.sin(k.angle);
    if (distance(f,target)<=2*radius+1e-8) {
      k.mode='windup';
      k.followup='cleave';
      k.ticks=0;
      k.arrived=m.time;
    }
  }
  function daggerLocked(m,f) {
    return !!(f.knight || f.attack || f.stun || f.push || m.combo ||
      m.projectiles.some(p=>p.type==='crescent' && p.owner===f));
  }
  function knightSkills(m,f,castHp) {
    if (f.stun || f.push) return;
    const k=f.knight;
    if (k) {
      if (k.mode==='advance') {
        if (k.left>1e-9) return;
        const angle=k.angle;
        f.knight=null;
        f.attack={type:'lastSword',angle,age:0,duration:.24};
        attackRange(m,f,'slash',{angle,reach:lastSwordReach,halfAngle:halfArc});
        effect(m,'slash',f,.24,{angle,reach:lastSwordReach});
        sound(m,'slash',f);
        for (const t of m.fighters) {
          if (foe(f,t) && inArc(f,t,angle,lastSwordReach+1e-9) && lastSwordHit(m,f,t,100) && t.hp && (!f.knight || t.side===k.target)) {
            f.knight={mode:'lunge',angle:direction(f,t),target:t.side};
          }
        }
        return;
      }
      if (k.mode==='storm') {
        if (k.started===m.time) return;
        if (++k.ticks%stormInterval===0) {
          let hit=false;
          for (const t of m.fighters) if (foe(f,t) && distance(f,t)<=stormRadius+1e-9) {
            drain(m,f,t,50,f,.5);
            if (t.hp && !k.launched.has(t)) {
              k.launched.add(t);
              t.blowAngle=distance(f,t)<1e-9 ? k.angle : direction(f,t);
            }
            hit=true;
          }
          if (hit) sound(m,'cut',f);
        }
        if (k.wall) f.knight=null;
        return;
      }
      if (k.mode!=='windup' || k.arrived===m.time) return;
      const locked=m.fighters.find(t=>t.side===k.target && foe(f,t));
      if (locked) k.angle=direction(f,locked);
      if (++k.ticks<knightPrepTicks) return;
      const angle=k.angle;
      f.knight=null;
      if (k.followup==='crescent') {
        bloodShot(m,f,angle,false);
        sound(m,'slash',f);
        return;
      }
      const travel=f.claw ? 0 : cleaveTravel(m,f,angle);
      if (travel>1e-9) {
        effect(m,'rush',f,.16,{angle,length:travel});
        f.x+=travel*Math.cos(angle);
        f.y+=travel*Math.sin(angle);
      }
      f.attack={type:'cleave',angle,age:0,duration:.26};
      attackRange(m,f,'cleave',{angle,length:cleaveDepth,width:3});
      sound(m,'slash',f);
      let struck;
      for (const t of m.fighters) {
        if (!foe(f,t)) continue;
        const dx=t.x-f.x,dy=t.y-f.y;
        const along=dx*Math.cos(angle)+dy*Math.sin(angle);
        const across=dy*Math.cos(angle)-dx*Math.sin(angle);
        if (along>=0 && along<=cleaveDepth+1e-9 && Math.abs(across)<=1.5+1e-9 && lastSwordHit(m,f,t,225)) {
          if (!struck || t===locked) struck=t;
        }
      }
      if (struck) {
        f.knight={mode:'windup',followup:'crescent',target:struck.side,
          angle:direction(f,struck),ticks:0,arrived:m.time};
      }
      return;
    }
    // A dagger hit can make Storm ready after this tick's storm-start pass.
    if (!f.storm || f.attack || (f.lastSword && f.dagger)) return;
    const target=nearest(m,f);
    if (!target) return;
    const angle=direction(f,target);
    if (!f.dagger && castHp>50 && !daggerLocked(m,f)) {
      f.hp=Math.max(0,f.hp-50);
      f.dagger=daggerCooldown;
      f.daggerAt=m.time;
      for (const offset of [-1,0,1]) bloodShot(m,f,angle+offset*Math.PI/12,true);
      sound(m,'thrust',f);
      notifySkill(m,f,'피의 단검',50);
    } else if (!f.lastSword && castHp>75) {
      f.hp=Math.max(0,f.hp-75);
      f.lastSword=5;
      f.knight={mode:'advance',angle,target:target.side,left:openingRun};
      Object.assign(f,unit(angle));
      notifySkill(m,f,'마지막 검',100);
    }
  }
  function windWall(f) {
    const contact=Math.min(f.x,f.y,size-f.x,size-f.y)<=radius+1e-9;
    if(contact && !f.onWall && !f.claw) {
      if(f.points.length===4) f.points.length=0;
      const gap=Math.min(f.x,f.y,size-f.x,size-f.y);
      const normal=gap===f.x ? 0 : gap===f.y ? Math.PI/2 : gap===size-f.x ? Math.PI : -Math.PI/2;
      f.points.push({x:f.x,y:f.y,spent:false,at:f.windTime,normal});
    }
    f.onWall=contact;
  }

  function smokeLines(m,f) {
    const t=m.fighters[1-f.side];
    if(f.claw || !f.hp || !foe(f,t)) return;
    for(let i=1;i<f.points.length;i+=2) {
      const a=f.points[i-1], b=f.points[i];
      if(b.spent) continue;
      const dx=b.x-a.x, dy=b.y-a.y;
      const u=Math.max(0,Math.min(1,((t.x-a.x)*dx+(t.y-a.y)*dy)/(dx*dx+dy*dy || 1)));
      if(Math.hypot(t.x-a.x-u*dx,t.y-a.y-u*dy)>radius+1e-9) continue;
      b.spent=true;
      b.cutAt=f.windTime;
      b.cut=u;
      effect(m,'threadCut',t,.31,{angle:Math.atan2(dy,dx)});
      damage(m,t,25+f.hp*.12,f,'blackSmoke');
      effect(m,'mistContact',t,.35);
      sound(m,'cut',f);
      if(!t.hp || !f.hp) break;
    }
  }

  function windShot(m,f,t,mist) {
    const r=mist ? 2 : radius;
    const fit=v=>Math.max(r,Math.min(size-r,v));
    const x=fit(f.x),y=fit(f.y);
    const angle=direction(distance({x,y},t)<1e-8 ? f : {x,y},t);
    const speed=mist ? 10 : .5;
    const p={type:mist?'blackMist':'portrait',side:f.side,caster:f,model:t.kind,
      x,y,angle,r,age:0,speed,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),
      damage:mist ? blackMistDamage(f) : 150,rapid:mist,bounces:0,nextHit:0};
    if(!mist) { p.trail=[]; p.aimX=t.x; p.aimY=t.y; }
    // Keep animation state independent of f.attack, which would stop movement.
    f[mist?'mistPose':'mirrorPose']={at:f.windTime,angle};
    m.projectiles.push(p);
    sound(m,mist?'mist':'thrust',f);
    notifySkill(m,f,mist?'검은 안개':'자화상');
  }
  function windSkills(m,f) {
    if(!f.hp || f.stun || f.push) return;
    const t=nearest(m,f);
    if(!t) return;
    if(!f.mist) {
      f.mist=10;
      windShot(m,f,t,true);
    }
    while(f.portraits<3 && f.hp*100<=f.maxHp*(67-33*f.portraits)+1e-7) {
      f.portraits++;
      windShot(m,f,t,false);
    }
  }

  // Match the desired velocity gradually, retaining lateral motion on turns.
  function steerPortrait(p,dx,dy,d) {
    const gap=Math.max(0,d-p.r-radius);
    const wanted=Math.min(30,.5+gap*(30-.5)/6);
    const ax=dx*wanted/d-p.vx, ay=dy*wanted/d-p.vy;
    const delta=Math.hypot(ax,ay);
    if(delta>1e-9) {
      const change=Math.min(1,100*step/delta);
      p.vx+=ax*change;
      p.vy+=ay*change;
    }
  }

  function portraitFlight(m,p) {
    const t=m.fighters[1-p.side];
    const x=p.x,y=p.y;
    p.age+=step;
    // Continue to the last visible position, then wait without expiring.
    const visible=!hidden(t);
    if(visible) { p.aimX=t.x; p.aimY=t.y; }
    const dx=p.aimX-x,dy=p.aimY-y,d=Math.hypot(dx,dy);
    if(d>1e-9) {
      if(p.reflected) {
        // Robot-333 owns a reflected shot and sets its return speed.
        p.vx=dx*returnSpeed/d;
        p.vy=dy*returnSpeed/d;
      } else steerPortrait(p,dx,dy,d);
    }
    if(!visible && d<=Math.max(.04,Math.hypot(p.vx,p.vy)*step)){
      p.x=p.aimX; p.y=p.aimY;
      p.vx=p.vy=0;
    } else {
      p.x+=p.vx*step;
      p.y+=p.vy*step;
      // Lose only the outward velocity. Slide along a wall until steering turns inward.
      for(const axis of ['x','y']) {
        const v='v'+axis;
        if(p[axis]<p.r || p[axis]>size-p.r) {
          p[axis]=Math.max(p.r,Math.min(size-p.r,p[axis]));
          p[v]=0;
        }
      }
    }
    p.speed=Math.hypot(p.vx,p.vy);
    if(p.speed>1e-9) p.angle=Math.atan2(p.vy,p.vx);
    p.trail.unshift({x,y});
    if(p.trail.length>6) p.trail.pop();
    if(stormBlocks(m,p,x,y)) return true;
    if(deflect(m,p,x,y)) {
      p.speed=returnSpeed; p.trail.length=0;
      p.aimX=p.caster.x; p.aimY=p.caster.y;
      return false;
    }
    if(visible && t.hp && distance(t,p)<=radius+p.r+1e-9) {
      damage(m,t,p.damage,p,p.type);
      effect(m,'mirrorBreak',t,.34,{angle:p.angle,model:p.model});
      return true;
    }
    return false;
  }

  function mistFlight(m,p) {
    const x=p.x,y=p.y;
    p.age+=step;
    const untilWall=(v,d)=>d ? ((d>0 ? size-p.r : p.r)-v)/d : Infinity;
    const tx=untilWall(x,p.vx),ty=untilWall(y,p.vy);
    const dt=Math.max(0,Math.min(step,tx,ty));
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(stormBlocks(m,p,x,y)) return true;
    // Black Mist can be blocked by Storm but cannot be reflected.
    const t=m.fighters[1-p.side];
    if(t.hp && !hidden(t) && p.age+1e-9>=p.nextHit && distance(t,p)<=radius+p.r+1e-9) {
      p.damage=blackMistDamage(p.caster);
      damage(m,t,p.damage,p,p.type);
      effect(m,'mistContact',t,.16,{angle:p.angle});
      p.nextHit=p.age+blackMistInterval;
    }
    if(Math.min(tx,ty)>step+1e-9) return false;
    const normal=tx<=ty ? (p.vx>0?Math.PI:0) : (p.vy>0?-Math.PI/2:Math.PI/2);
    effectAt(m,'mistBounce',p.x-p.r*Math.cos(normal),p.y-p.r*Math.sin(normal),p.side,.28,{angle:normal});
    p.rebound={age:p.age,normal};
    if(++p.bounces===3) {
      effect(m,'mistDissolve',p,.36);
      return true;
    }
    if(tx<=dt+1e-9) p.vx*=-1;
    if(ty<=dt+1e-9) p.vy*=-1;
    p.angle=Math.atan2(p.vy,p.vx);
    // Keep the remaining travel, including near-simultaneous corner impacts.
    for(const axis of ['x','y']) {
      const v='v'+axis;
      p[axis]+=p[v]*(step-dt);
      if(p[axis]<p.r || p[axis]>size-p.r) {
        p[axis]=2*(p[axis]<p.r?p.r:size-p.r)-p[axis];
        p[v]*=-1;
        if(++p.bounces===3) return true;
      }
    }
    return false;
  }

  function updateProjectiles(m) {
    for (let i = m.projectiles.length - 1; i >= 0; i--) {
      const p = m.projectiles[i];
      if (m.fighters[p.side]?.claw) continue;
      if(p.type==='blackMist' || p.type==='portrait') {
        const done=p.type==='portrait' ? portraitFlight(m,p) : mistFlight(m,p);
        if(done) m.projectiles.splice(i,1);
        continue;
      }
      if (p.type==='dagger' || p.type==='crescent') {
        if (bloodFlight(m,p)) m.projectiles.splice(i,1);
        continue;
      }
      const grenade = p.type === 'grenade';
      const x0=p.x, y0=p.y;
      if (p.type==='littleBoy') {
        // Clip the segment to the first wall. A fighter can parry it, never detonate it.
        const tx=p.vx>0 ? (size-x0)/p.vx : p.vx<0 ? -x0/p.vx : Infinity;
        const ty=p.vy>0 ? (size-y0)/p.vy : p.vy<0 ? -y0/p.vy : Infinity;
        const dt=Math.min(step,tx,ty);
        p.x+=p.vx*dt;
        p.y+=p.vy*dt;
        p.age+=dt;
        if (stormBlocks(m,p,x0,y0)) m.projectiles.splice(i,1);
        else if (!deflect(m,p,x0,y0) && Math.min(tx,ty)<=step+1e-9) {
          m.projectiles.splice(i,1);
          wallBurst(m,p);
        }
        continue;
      }
      if (grenade && !p.reflected) {
        // Only horizontal travel is capped. Gravity continues to the arena edge.
        p.age += step;
        p.x = p.origin.x + p.vx * Math.min(p.duration, p.age);
        p.y = p.origin.y + p.initialVy * p.age + 9 * p.age * p.age;
        p.vy = p.initialVy + 18 * p.age;
      } else {
        if (p.reflected) p.age += step;
        p.life -= step;
        p.x += p.vx * step;
        p.y += p.vy * step;
      }
      if (stormBlocks(m,p,x0,y0)) {
        m.projectiles.splice(i,1);
        continue;
      }
      if (deflect(m,p,x0,y0)) continue;
      const edge = grenade ? .19 : p.pistol || p.type === 'missile' ? .05 : radius;
      const wall = p.x <= edge || p.x >= size-edge || p.y <= edge || p.y >= size-edge;
      if (grenade && wall) {
        p.x = Math.max(edge, Math.min(size-edge, p.x));
        p.y = Math.max(edge, Math.min(size-edge, p.y));
      }
      const target = m.fighters.find(f => f.side !== p.side && f.hp > 0 && !hidden(f) &&
        distance(f,p) <= radius + (grenade ? edge : .12));
      if (!(wall || target || ((!grenade || p.reflected) && p.life <= 0))) continue;
      if (p.type === 'grenade') {
        explode(m, p);
      } else if (p.type === 'missile') {
        if (target) damage(m, target, projectileDamage(p), p, 'missile');
        if (wall || target) effect(m, 'spark', p, .11, { angle: p.angle });
      } else {
        const length = distance(p.origin, p);
        const start = Math.min(.86, length);
        effectAt(m, 'range', p.origin.x + Math.cos(p.angle)*start, p.origin.y + Math.sin(p.angle)*start,
          p.side, .12, { shape: 'rifle', length: length - start, width: .065, angle: p.angle });
        if (target) damage(m, target, projectileDamage(p), p);
        if ((!target && wall) || (target && !hidden(target))) {
          effect(m, 'spark', p, .135, { angle: p.angle });
        }
      }
      m.projectiles.splice(i, 1);
    }
  }
  // At 100 cells/s two charging fighters can cross in one tick. Stop both
  // at first contact before either pin freezes the overlapping positions.
  function resolveDash(m, before) {
    const [a,b] = m.fighters;
    const [u,v] = before;
    const x = u.x-v.x, y = u.y-v.y;
    const dx = a.x-b.x-x, dy = a.y-b.y-y;
    const speed2 = dx*dx+dy*dy, dot = x*dx+y*dy;
    const det = dot*dot - speed2*(x*x+y*y-4*radius*radius);
    if (!a.inside && !b.inside && speed2 > 0 && dot < 0 && det >= 0) {
      const time = Math.max(0,(-dot-Math.sqrt(det))/speed2);
      if (time < 1) {
        for (const f of m.fighters) {
          const start = before[f.side];
          f.x = start.x + (f.x-start.x)*time;
          f.y = start.y + (f.y-start.y)*time;
        }
      }
    }
    for (const f of m.fighters) {
      if (f.claw || f.charge?.phase !== 'dash') continue;
      if (f.kind === 'robot333') {
        const target = m.fighters[1-f.side];
        metalStrike(m, f, target);
        if (f.charge.wall || (!target.inside && distance(f,target) <= 2*radius + 1e-9)) {
          if (f.charge.wall) effect(m, 'spark', f, .18, { angle: f.charge.angle });
          f.charge = null;
          f.dashEnded = m.time;
        }
        continue;
      }
      const target = m.fighters.find(t => t.side !== f.side && t.hp > 0 && !hidden(t));
      f.charge.trail.length = distance(f.charge.trail, f);
      const hit = target && distance(f, target) <= 2 * radius + 1e-9;
      if (!hit && !f.charge.wall) continue;
      const trail = f.charge.trail;
      f.charge = null;
      f.dashEnded = m.time;
      attackRange(m, trail, 'bayonet', { angle: trail.angle, width: 2 * radius, length: trail.length });
      if (!hit) {
        effect(m, 'spark', f, .18, { angle: trail.angle });
        continue;
      }
      if (!damage(m, target, 225, f)) continue;
      // move() already holds the target. Preserve its unit vector for release.
      target.stun = target.pin = 1.25;
      effectAt(m, 'bayonetHit', target.x, target.y, f.side, .32, { angle: trail.angle });
      sound(m, 'bayonetHit', target);
    }
  }
  function majorJoeSkills(m, f) {
    if (f.stun > 0 || f.push?.ticks || f.charge || f.dashEnded === m.time) return;
    const target = m.fighters.find(t => t.side !== f.side && t.hp > 0 && !hidden(t));
    if (!target) return;
    if (f.bayonet <= 0) {
      f.bayonet = 12;
      f.charge = { phase: 'prepare', age: 0 };
      sound(m, 'bayonetReady', f);
      notifySkill(m, f, '총검 돌격', 225);
      return;
    }
    if (f.bundle <= 0) {
      f.bundle = bundleCooldown;
      f.bundleAt = m.time;
      throwGrenades(m, f, target, [1, 3, 5]);
    }
    if (f.grenade <= 0) {
      f.grenade = 8;
      f.thrownAt = m.time;
      throwGrenades(m, f, target, [2]);
    }
  }
  function throwGrenades(m, f, target, ranges) {
    const {dx,dy} = unit(direction(f,target));
    const duration = 2 / 3;
    for (const range of ranges) {
      const vx = dx * range / duration;
      const vy = dy * range / duration - 9 * duration;
      launch(m,{
        type: 'grenade', age: 0, side: f.side, x: f.x, y: f.y,
        origin: { x:f.x, y:f.y }, duration, initialVy:vy, vx, vy
      });
    }
    sound(m, 'grenade', f);
    notifySkill(m, f, ranges.length > 1 ? '수류탄 묶음' : '수류탄', projectileDamage({type:'grenade'}));
  }
  function resolveContact(m) {
    const [a, b] = m.fighters;
    const d = distance(a, b);
    if (a.inbound || b.inbound || a.inside || b.inside || d > mistRadius + radius || a.push || b.push) return;
    const attackers = m.fighters.filter(f => f.smoke > 0 && !f.used && !m.fighters[1-f.side].smoke);
    if (d > 2 * radius + 1e-9 && !attackers.length) return;
    if (!attackers.length) {
      if (a.knight?.mode==='advance') a.knight.left=0;
      if (b.knight?.mode==='advance') b.knight.left=0;
    }
    // Storm passes through fighters without bouncing or changing its locked heading.
    if (!attackers.length && (a.knight?.mode==='storm' || b.knight?.mode==='storm')) return;
    const angle = direction(a, b);
    const nx = Math.cos(angle), ny = Math.sin(angle);
    const heldA = a.changed || a.claw || a.rooted || a.radio || a.dig || a.stun > 0 || a.knight?.mode==='windup' || a.charge?.phase === 'prepare';
    const heldB = b.changed || b.claw || b.rooted || b.radio || b.dig || b.stun > 0 || b.knight?.mode==='windup' || b.charge?.phase === 'prepare';
    const overlap = Math.max(0, radius * 2 - d);
    const shiftA = heldA ? 0 : heldB ? overlap : overlap / 2;
    const shiftB = heldB ? 0 : heldA ? overlap : overlap / 2;
    a.x -= nx * shiftA;
    a.y -= ny * shiftA;
    b.x += nx * shiftB;
    b.y += ny * shiftB;
    if (attackers.length) {
      // A mist capture takes movement control, including the subsequent knockback.
      for (const f of m.fighters) {
        if (f.kind === 'robot333') f.charge = null;
        if (f.knight) f.knight = null;
      }
      for (const f of attackers) {
        f.used = true;
        notifySkill(m, f, '안개 베기', 300);
        attackRange(m, f, 'mist', { angle: 0, reach: mistRadius });
      }
      // Hold both at the point of contact. Each participating blade gets 20 cuts.
      m.combo = { attackers, ticks: 0, angle };
    } else if ((heldA ? 0 : a.dx*nx + a.dy*ny) > (heldB ? 0 : b.dx*nx + b.dy*ny)) {
      const reflectedA = 2*angle + Math.PI - facing(a);
      const reflectedB = 2*angle + Math.PI - facing(b);
      // Sample independently, but only accept a pair moving apart.
      // Use the original reflections if all attempts fail.
      for (let i=0; i<=16; i++) {
        const sample = i === 16 ? unit : scatter;
        const va = heldA ? null : sample(reflectedA);
        const vb = heldB ? null : sample(reflectedB);
        if (i < 16) {
          const alongA = heldA ? 0 : va.dx*nx + va.dy*ny;
          const alongB = heldB ? 0 : vb.dx*nx + vb.dy*ny;
          if (alongA >= alongB || (va && !inward(a,va)) || (vb && !inward(b,vb))) continue;
        }
        if (va) Object.assign(a,va);
        if (vb) Object.assign(b,vb);
        break;
      }
    }
    walls(a);
    walls(b);
  }
  function flurry(m) {
    const c = m.combo;
    for (const f of c.attackers) {
      const victim = m.fighters[1 - f.side];
      const angle = c.angle + f.side * Math.PI;
      if (c.ticks % 6 === 0) {
        effect(m, 'cut', victim, 0.17, {
          angle: angle + c.ticks / 6 * 2.4, side: f.side, count: c.ticks / 6 + 1
        });
        sound(m, 'cut', f);
      }
      if (c.ticks === 119) {
        // Anchor the finishing stroke before either fighter moves or is knocked back.
        effect(m,'mistFinish',f,.42,{angle,reach:distance(f,victim)});
        sound(m,'slash',f);
        if (!damage(m, victim, 300, f)) continue;
        victim.bleed += 3;
        Object.assign(victim, unit(angle));
        victim.push = true;
        victim.attack = null;
      }
    }
    if (++c.ticks === 120) m.combo = null;
  }
  function metalStrike(m, f, target) {
    const dash = f.charge;
    if (dash.struck || f.stun || hidden(target) || !inArc(f,target,dash.angle,3)) return;
    dash.struck = true;
    f.attack = { type:'metal', angle:dash.angle, age:0, duration:.24 };
    attackRange(m, f, 'slash', { angle:dash.angle, reach:3, halfAngle:halfArc });
    effect(m, 'metal', f, .23, { angle:dash.angle });
    sound(m, 'slash', f);
    // Apply the attacker's sword penalty at contact, before the defender's guard.
    const amount = 250 * (f.shield ? 1 - shieldSwordPenaltyPct / 100 : 1);
    damage(m, target, amount, f);
  }
  // The shield takes priority even if the pods become ready on the same tick.
  const podsScheduled = f => !f.shield && f.pods + 1e-9 < f.shieldIn;
  // Each pod has its own clock. Even a zero delay waits for the next simulation tick.
  function firePods(m, f, target) {
    const inside = v => Math.max(.08, Math.min(size-.08, v));
    for (const pod of f.salvo) {
      if (!pod.left || (pod.wait -= step) > 1e-9) continue;
      const {dx,dy} = unit(direction(f,target));
      pod.tube = (100 - pod.left) % 8;
      const offset = pod.bank * .78 + (pod.tube % 4 - 1.5) * .0825;
      const x = inside(f.x + .385*dx - offset*dy);
      const y = inside(f.y + .385*dy + offset*dx);
      const port = { side:f.side, x, y };
      const angle = direction(port,target);
      attackRange(m, port, 'rifle', { angle, width:.024, length:distance(port,target), life:.045 });
      launch(m,{
        type:'missile', side:f.side, x, y, angle, vx:20*Math.cos(angle), vy:20*Math.sin(angle), life:1
      });
      pod.left--;
      pod.firedAt = m.time;
      pod.wait = Math.random() * .1;
      m.sounds.push({type:'missiles', side:f.side, x, bank:pod.bank, time:m.time});
    }
    if (f.salvo.every(pod => !pod.left)) f.salvo = null;
  }
  function activateShield(m, f) {
    f.salvo = null;
    // Preserve progress through either phase when the shield comes online.
    f.metal *= shieldTimeScale;
    if (f.windup) {
      f.windup.left *= shieldTimeScale;
      f.windup.duration *= shieldTimeScale;
    }
    f.shield = { opened:m.time, angle:facing(f), lastBlock:-Infinity, impact:0 };
    sound(m, 'shield', f);
    notifySkill(m, f, '전술 방패');
  }
  function faceShield(f, opponent) {
    if (f.charge) f.shield.angle = f.charge.angle;
    else if (!hidden(opponent)) f.shield.angle = direction(f,opponent);
  }
  const podsReady = f => podsScheduled(f) && !f.pods && !f.attack;
  function swordTiming(m,f,opponent) {
    // Register both robots' guard windows before resolving any hits this tick.
    // A salvo due on the same tick takes priority. Once started, a windup
    // finishes before a new salvo can open.
    if (f.windup || f.metal || f.stun || f.push || f.charge || f.salvo || m.combo ||
        hidden(opponent) || podsReady(f)) return;
    const duration = f.shield ? swordWait * shieldTimeScale : swordWait;
    f.windup = { duration, left:duration, angle:direction(f,opponent) };
  }
  function robotSkills(m, f) {
    if (f.stun || f.push || f.charge || f.dashEnded === m.time) return;
    const target = m.fighters[1-f.side];
    if (hidden(target)) return;
    if (!f.windup && !f.salvo && podsReady(f)) {
      f.pods = 15;
      notifySkill(m, f, '미사일 포드', projectileDamage({type:'missile'}));
      f.salvo = [-1,1].map(bank => ({ bank, left:100, wait:0, firedAt:-1, tube:0 }));
    }
    if (f.salvo) {
      firePods(m,f,target);
      return;
    }
    if (f.windup && !f.windup.left) {
      consumeSword(f);
      const angle = direction(f,target);
      f.charge = { phase:'dash', angle, struck:false };
      Object.assign(f, unit(angle));
      sound(m,'bayonetDash',f);
      metalStrike(m,f,target);
    }
  }
  function commandoClock(m,f) {
    for (const key of ['drop','operation','training','radio']) {
      f[key]=f[key]<=step+1e-9 ? 0 : f[key]-step;
    }
    if (f.inbound && !f.bombarded && m.time>=3-1e-9) {
      f.bombarded=true;
      notifySkill(m,f,'작전',200);
      sound(m,'explosion',f);
      // Perpendicular distance to either diagonal. The intersection counts once.
      for (const t of m.fighters) {
        if (foe(f,t) && Math.min(Math.abs(t.x-t.y), Math.abs(t.x+t.y-size))<=Math.SQRT2+1e-9)
          damage(m,t,200,{x:size/2,y:size/2,side:f.side});
      }
      // One visual for the whole X, including simultaneous insertions.
      if (!m.fx.some(e=>e.type==='barrage')) effect(m,'barrage',f,.73);
    }
    if (f.pending && !f.radio) {
      for (const item of f.pending) {
        if (item.mine && m.supplies.filter(s=>s.mine).length>=3)
          m.supplies.splice(m.supplies.findIndex(s=>s.mine),1);
        item.landed=m.time;
        m.supplies.push(item);
      }
      f.pending=null;
    }
  }
  function callDrop(m,f) {
    f.radio=1;
    f.drop=11.3;
    f.pending=[];
    for(const mine of [true,false,false]){
      let item;
      for (let tries=0;tries<32;tries++) {
        item={x:.55+Math.random()*8.9,y:.55+Math.random()*8.9,mine,side:f.side};
        if (![...m.supplies,...f.pending].some(s=>distance(s,item)<.85)) break;
      }
      f.pending.push(item);
    }
    notifySkill(m,f,'데드 드롭');
    sound(m,'bayonetReady',f);
  }
  function supplies(m) {
    for(let i=m.supplies.length-1;i>=0;i--){
      const item=m.supplies[i], owner=m.fighters[item.side];
      if(owner.claw) continue;
      if(item.mine){
        if(!m.fighters.some(t=>foe(owner,t) && distance(t,item)<=radius+.3)) continue;
        effect(m,'explosion',item,.62,{radius:2,mine:true});
        attackRange(m,item,'blast',{reach:2,angle:0});
        sound(m,'explosion',item);
        for(const t of m.fighters) if(foe(owner,t) && distance(t,item)<=2) damage(m,t,200,item);
      } else {
        const taker=m.fighters.find(t=>t.kind==='commando' && t.hp && !t.inbound && distance(t,item)<=radius+.32);
        if(!taker || taker.claw) continue;
        taker.operation*=.75;
        effect(m,'kitPickup',taker,.65);
        sound(m,'block',taker);
      }
      m.supplies.splice(i,1);
    }
  }
  function commandoSkills(m,f) {
    if (f.inbound || f.stun || f.push || !f.hp) return;
    if (!f.operation && !f.burst) {
      f.operation=60;
      f.burst=10;
      f.operationAt=m.time;
      f.training=Math.min(f.training,.1);
      // A regular shot less than a second ago must not count as burst shot 1.
      m.fx=m.fx.filter(e=>!(e.type==='notice' && e.side===f.side && e.name==='코만도 훈련'));
      notifySkill(m,f,'작전 개시');
    }
    if (!f.drop) callDrop(m,f);
    if (f.radio || f.training) return;
    const target=nearest(m,f);
    if (!target) return;
    const angle=direction(f,target), reach=distance(f,target);
    const knife=reach<=3+1e-9;
    f.attack={type:knife?'knife':'pistol',angle,reach,age:0,rapid:f.burst>0,duration:f.burst ? .1 : .22};
    if(f.burst) {
      f.burst--;
      f.attack.hand=f.burst%2 ? 1 : -1;
      effect(m,'rapidStrike',f,knife ? .14 : .12,{angle,knife,reach,hand:f.attack.hand});
    }
    f.training=f.burst ? .1 : 1;
    notifySkill(m,f,'코만도 훈련',knife?75:35);
    if (knife) {
      if(damage(m,target,75,f)) target.rooted=knifeRootDuration;
      sound(m,'thrust',f);
    } else {
      effectAt(m,'brass',f.x+.57*Math.cos(angle),f.y+.57*Math.sin(angle),f.side,.26,{angle,rapid:f.attack.rapid});
      launch(m,{type:'bullet',side:f.side,x:f.x,y:f.y,origin:{x:f.x,y:f.y},angle,
        vx:80*Math.cos(angle),vy:80*Math.sin(angle),life:.2,damage:35,pistol:true,rapid:f.attack.rapid});
      sound(m,'rifle',f);
    }
  }
  const treasureBonus = f => 10*f.treasure;
  function treasureTier(total) {
    if(total<100) return 0;
    if(total<=250) return 1;
    if(total<=500) return 2;
    if(total<=1000) return 3;
    return 4;
  }
  // A find describes this dig alone, independent of the running treasure total.
  const finds = [
    {kind:'book',name:'책',color:'#72ddff'},
    {kind:'trophy',name:'트로피',color:'#e0a2ff'},
    {kind:'chest',name:'금 도색 상자',color:'#ffda51'}
  ];
  const treasureFind = gain => finds[gain<=10 ? 0 : gain<=20 ? 1 : 2];
  function excavationStep(m,f) {
    // Resolve after movement so the last tick of the dig is stationary too.
    const remaining=f.dig;
    f.dig=remaining<=step+1e-9 ? 0 : remaining-step;
    for(const hit of [.8,.48,.16]) {
      if(remaining>hit+1e-9 && f.dig<=hit+1e-9) {
        effectAt(m,'dirt',f.x+.76*f.digSide,f.y+.41,f.side,.34,{sign:f.digSide});
        sound(m,'dig',f);
      }
    }
    if(f.dig) return;
    const gain=10+Math.floor(Math.random()*21);
    const previousTier=treasureTier(f.treasure);
    f.treasure+=gain;
    const tierUp=treasureTier(f.treasure)>previousTier;
    effect(m,'treasure',f,1.35,{gain,item:treasureFind(gain),sign:f.digSide,tierUp});
    sound(m,'treasure',f);
  }
  function hunterSkills(m,f) {
    if (!f.hp || f.stun || f.push) return;
    // Knowledge can arm during excavation. It affects one swing, even if
    // several periods pass without a target entering melee range.
    if(!f.knowledge) {
      f.knowledge=knowledgeCooldown;
      if(!f.empowered) {
        f.empowered=true;
        effect(m,'empower',f,.69);
        notifySkill(m,f,'지식의 힘',100+treasureBonus(f));
        sound(m,'empower',f);
      }
    }
    if(!f.excavation) {
      f.excavation=8;
      f.dig=1;
      f.digSide=f.x>size-1.2 ? -1 : f.x<1.2 ? 1 : f.dx<0 ? -1 : 1;
      f.attack=null;
      notifySkill(m,f,'발굴');
    }
    if(f.dig || f.shovel) return;
    const t=nearest(m,f);
    if(!t || distance(f,t)>2+1e-9) return;
    const angle=direction(f,t), empowered=f.empowered;
    const amount=100+(empowered ? treasureBonus(f) : 0);
    f.shovel=shovelCooldown;
    f.empowered=false;
    f.attack={type:'shovel',angle,empowered,age:0,duration:.34};
    attackRange(m,f,'blast',{reach:2,angle});
    effect(m,'shovelSwing',f,empowered ? .44 : .27,{angle,empowered});
    notifySkill(m,f,'도굴삽',amount);
    sound(m,empowered ? 'relicHit' : 'shovel',f);
    if(damage(m,t,amount,f)) {
      t.shovelAngle=angle;
      if(empowered) effect(m,'relicHit',t,.52,{angle,power:Math.min(1,f.treasure/60)});
    }
  }
  const flickerDuration=1.2;
  function change(m,f) {
    if (f.kind!=='horrorMan' || f.changed || !f.hp || f.hp>f.maxHp/2) return;
    f.changed=true;
    f.changeAt=m.time;
    f.push=null;
    notifySkill(m,f,'변신');
    sound(m,'mist',f);
  }
  function fearContact(m,f) {
    const t=m.fighters[1-f.side];
    if (f.claw || f.fearCd || t.eyes.length>=10 || !foe(f,t) || distance(f,t)>2*radius+1e-9) return;
    // Keep the placement for the lifetime of the stack, even when the body turns.
    let eye, best=-1;
    for(let i=0;i<32;i++){
      const a=Math.random()*Math.PI*2,r=.76*Math.sqrt(Math.random());
      const pos={x:r*Math.cos(a),y:r*Math.sin(a)};
      const gap=Math.min(...t.eyes.map(e=>distance(pos,e)));
      if(gap>best) { eye=pos;best=gap; }
      if(gap>.43) break;
    }
    t.eyes.push({...eye,at:m.time});
    f.fearCd=1;
    notifySkill(m,f,'공포');
    sound(m,'cut',f);
  }
  function horrorClock(m,f) {
    change(m,f);
    for(const key of ['blackout','fearCd']) f[key]=f[key]<=step+1e-9 ? 0 : f[key]-step;
    if (!f.blackout) {
      f.blackout=5;
      f.darkAt=m.time;
      f.blackoutHitAt=m.time+flickerDuration+1;
      notifySkill(m,f,'암전');
      sound(m,'mist',f);
    }
  }
  function horrorHits(m,f) {
    const t=m.fighters[1-f.side];
    if (!f.claw && m.time+1e-9>=f.blackoutHitAt) {
      f.blackoutHitAt=Infinity;
      damage(m,t,50+t.hp*.05,null,'blackout');
      sound(m,'thrust',f);
    }
    if(!f.changed) return;
    if (!f.claw) wallCatch(m,t);
  }
  function crush(m,t,execute=false) {
    const {angle}=t.claw;
    t.claw=null;
    const before=t.hp;
    if(before) damage(m,t,execute ? before : before*.1,null,execute?'execution':'crush');
    const amount=before-t.hp;
    if(amount>0) effect(m,'crushSpray',t,.61,{angle,amount,execute});
    if(execute) t.executed=true;
    sound(m,'bayonetHit',t);
  }
  function wallCatch(m,t) {
    if(t.claw) return;
    const gap=Math.min(t.x,t.y,size-t.x,size-t.y);
    if(gap>radius+1e-9) { t.wallHeld=false; return; }
    if(!t.wallHeld && t.hp && !hidden(t)) {
      t.wallHeld=true;
      const angle=gap===t.x ? 0 : gap===t.y ? Math.PI/2 : gap===size-t.x ? Math.PI : -Math.PI/2;
      t.claw={at:m.time,angle};
      sound(m,'block',t);
      if(t.hp<=t.maxHp*clawExecutionRatio) crush(m,t,true);
    }
  }
  function skills(m, f) {
    if (f.kind==='treasureHunter') return hunterSkills(m,f);
    if (f.kind==='gww') return windSkills(m,f);
    if (f.kind==='horrorMan') return;
    if (f.kind==='commando') return commandoSkills(m,f);
    if (f.kind==='doorMan') return doorSkills(m,f);
    if (f.kind==='lastKnight') return knightSkills(m,f,f.castHp);
    if (f.kind==='nuclearPlanner') return plannerSkills(m,f);
    if (f.kind === 'robot333') return robotSkills(m, f);
    if (f.kind === 'majorJoe') {
      majorJoeSkills(m, f);
      return;
    }
    if (f.kind !== 'samurai' || (f.stun && !f.pin) || f.push || f.attack || f.smoke > 0) return;
    const enemies = m.fighters.filter(t => t.side !== f.side && !hidden(t));
    if (f.mist <= 0) {
      f.smoke = 3;
      f.mist = 10;
      f.used = false;
      effect(m, 'cloud', f, 0.56);
      sound(m, 'mist', f);
      notifySkill(m, f, '안개 동화');
    } else if (f.thrust <= 0 && enemies.some(t => inLine(f, t, facing(f), 10))) {
      const target = enemies.find(t => inLine(f, t, facing(f), 10));
      const angle = direction(f, target);
      f.thrust = 8;
      f.attack = { type: 'thrust', angle, age: 0, duration: 0.36 };
      attackRange(m, f, 'thrust', { angle, length: 10, width: 1 });
      effect(m, 'thrust', f, 0.42, { angle });
      sound(m, 'thrust', f);
      notifySkill(m, f, '찌르기', 150 + 25 * target.bleed);
      for (const t of enemies.filter(t => inLine(f, t, angle))) {
        if (damage(m, t, 150 + 25 * t.bleed, f)) t.bleed++;
      }
    } else if (f.slash <= 0 && enemies.some(t => inArc(f, t, facing(f), 2))) {
      const angle = facing(f);
      f.slash = 3;
      f.attack = { type: 'slash', angle, age: 0, duration: 0.31 };
      attackRange(m, f, 'slash', { angle, reach: 3, halfAngle: halfArc });
      effect(m, 'slash', f, 0.26, { angle });
      sound(m, 'slash', f);
      for (const t of enemies.filter(t => inArc(f, t, angle, 3))) damage(m, t, 185, f);
    }
  }
  function tick(m) {
    m.time += step;
    // Resolve existing wall contact before charging any ability.
    for (const f of m.fighters) if(f.kind==='horrorMan') change(m,f);
    for (const f of m.fighters) if(f.changed && !f.claw) wallCatch(m,m.fighters[1-f.side]);
    if(m.fighters.some(f=>f.executed)){ m.over=true; return; }
    for (const f of m.fighters) {
      if(f.claw) {
        // Keep absolute deadlines in sync with the paused countdowns.
        if(f.blackoutHitAt<Infinity){ f.darkAt+=step; f.blackoutHitAt+=step; }
        for(const d of f.doors || []) {
          if(d.reopenAt>m.time-step) d.reopenAt+=step;
          if(m.time-step-d.placed<doorDelay) d.placed+=step;
        }
      } else {
        for(const key of ['slash','mist','thrust','rifle','grenade','bundle','bayonet'])
          f[key]=f[key]<=step+1e-9 ? 0 : f[key]-step;
        if (f.kind==='gww') f.windTime+=step;
        if (f.kind==='horrorMan') horrorClock(m,f);
        if (f.kind==='commando') commandoClock(m,f);
        if (f.kind==='treasureHunter') {
          for(const key of ['shovel','excavation','knowledge'])
            f[key]=f[key]<=step+1e-9 ? 0 : f[key]-step;
        }
        if (f.kind==='doorMan') doorClock(f);
        if (f.kind==='lastKnight') {
          for (const key of ['lastSword','dagger','storm']) f[key]=f[key]<=step+1e-9 ? 0 : f[key]-step;
        }
        if (f.kind==='nuclearPlanner') plannerClock(m,f);
        if (f.kind === 'robot333') {
          for (const key of ['metal','pods','shieldIn']) {
            f[key] = f[key] <= step + 1e-9 ? 0 : f[key] - step;
          }
          if (f.windup) f.windup.left = f.windup.left <= step+1e-9 ? 0 : f.windup.left-step;
          // Activate before contact, projectile or combo damage, even while stunned.
          if (!f.shieldIn && !f.shield) activateShield(m,f);
        }
      }
      for (const key of ['smoke', 'flash', 'stun', 'pin', 'rooted']) {
        f[key] = f[key] <= step + 1e-9 ? 0 : f[key] - step;
      }
      for (const wound of f.wounds) wound.age += step;
      // Visual mass eases toward HP; physics always uses the same fighter radius.
      if(f.kind==='gww') f.fogDensity+=(f.hp/f.maxHp-f.fogDensity)*step*8;
      if (f.bleed > 0 && f.hp > 0) {
        f.bleedTimer += step;
        while (f.bleedTimer >= 1) {
          f.bleedTimer -= 1;
          damage(m, f, f.bleed * bleedDamagePerStack, null);
        }
      }
      if (f.claw || f.executed) continue;
      if (f.attack && (f.attack.age += step) >= f.attack.duration) f.attack = null;
      if (f.stun === 0 && f.dx === 0 && f.dy === 0) Object.assign(f, unit(Math.random() * 2 * Math.PI));
      if (f.kind === 'majorJoe' && f.charge?.phase === 'prepare') {
        const target = m.fighters.find(t => t.side !== f.side && t.hp > 0 && !hidden(t));
        if (!target) {
          f.charge = null;
          f.bayonet = 0;
          continue;
        }
        f.charge.age += step;
        if (f.charge.age >= 1.5 - 1e-9 && !f.stun && !m.combo) {
          const angle = direction(f, target);
          Object.assign(f, unit(angle));
          f.charge.phase = 'dash';
          const trail = { type: 'rush', x: f.x, y: f.y, side: f.side, age: 0, life: .38, angle, length: 0 };
          m.fx.push(trail);
          f.charge.trail = trail;
          sound(m, 'bayonetDash', f);
        }
      }
    }
    for (const f of m.fighters) {
      if (!f.claw && f.kind==='robot333') swordTiming(m,f,m.fighters[1-f.side]);
    }
    if (!m.combo) {
      const before = m.fighters.some(f => f.charge?.phase === 'dash')
        ? m.fighters.map(f => ({ x:f.x, y:f.y })) : null;
      for(const f of m.fighters) if(f.kind==='horrorMan') {
        fearContact(m,f);

      }
      for (const f of m.fighters) {
        if(f.points) windWall(f);
        move(m,f);
      }
      for (const f of m.fighters) {
        const opponent = m.fighters[1-f.side];
        if (f.shield) faceShield(f,opponent);
        if (guarding(f) && !hidden(opponent)) f.windup.angle = direction(f,opponent);
      }
      for(const f of m.fighters) if(f.changed && !f.claw) wallCatch(m,m.fighters[1-f.side]);
      if(m.fighters.some(f=>f.executed)){ m.over=true; return; }
      if (before) resolveDash(m, before);
      for(const f of m.fighters) if(f.kind==='horrorMan') fearContact(m,f);
      resolveContact(m);
      // Resolve entries for both sides before any projectile or active skill can target them.
      if (!m.combo) for (const f of m.fighters) if (f.kind==='doorMan') doorContact(m,f);
    }
    // A hit follows movement. Count full movement ticks before the next volley lands.
    for (const f of m.fighters) {
      if (f.slowTicks && !--f.slowTicks) f.slowPct=0;
      if (f.dig && !f.claw && f.hp) excavationStep(m,f);
    }
    for(const f of m.fighters) if(f.inbound && m.time>=5-1e-9) {
      f.inbound=false;
      effect(m,'impact',f,.28);
    }
    for(const f of m.fighters) if(f.kind==='horrorMan') horrorHits(m,f);
    if(m.fighters.some(f=>f.executed)){ m.over=true; return; }
    if (m.supplies.length) supplies(m);
    updateFallout(m);
    for(const f of m.fighters) if(f.points) smokeLines(m,f);
    // Establish both players' guards before any projectile can hit on the cast tick.
    if (!m.combo) for (const f of m.fighters) if (!f.claw && f.kind==='lastKnight') beginStorm(m,f);
    updateProjectiles(m);
    if (m.combo) flurry(m);
    // Resolve both attacks in the same tick before checking for a draw.
    else {
      // Resolve mist before attacks regardless of the player's side.
      const order = m.fighters[1].kind === 'samurai' && !m.fighters[1].mist
        ? [m.fighters[1], m.fighters[0]] : m.fighters;
      // Both knights pay for simultaneous swings based on pre-swing health.
      for (const f of order) if (f.kind==='lastKnight') f.castHp=f.hp;
      for (const f of order) {
        if(f.claw || f.executed) continue;
        skills(m, f);
        if (f.kind === 'majorJoe' && !f.push?.ticks && !f.stun && !f.charge && f.dashEnded !== m.time && f.rifle <= 0) {
          shoot(m, f);
        }
      }
      for (const f of order) if (f.swordHeal) {
        heal(m,f,f.swordHeal);
        f.swordHeal=0;
      }
    }
    // Resolve simultaneous triggers before deciding a winner.
    for (const f of m.fighters) {
      if (f.inside?.done) leaveDoor(m,f);
      // Apply the shove only after both fighters have had their turn.
      if(f.shovelAngle!==undefined) {
        if(!f.changed && !f.push?.ticks) {
          Object.assign(f,unit(f.shovelAngle));
          f.push=true;
          f.charge=null;
          if(f.knight) f.knight=null;
        }
        delete f.shovelAngle;
      }
      // Apply after both skill passes so simultaneous Storm hits are symmetric.
      if (f.changed) { f.push=null; delete f.blowAngle; }
      if (f.blowAngle!==undefined) {
        Object.assign(f,unit(f.blowAngle));
        delete f.blowAngle;
        f.push={ticks:Math.round(2/step)};
        f.attack=null;
        f.charge=null;
        if (f.knight) f.knight=null;
      }
      if (!f.claw && !f.executed && f.fission>=100 && !f.detonated) manhattan(m,f);
      // All hits on this tick share the parry, spending one attack.
      if (f.parry?.time === m.time) consumeSword(f);
    }
    for(const f of m.fighters) if(f.claw && m.time-f.claw.at>=1-1e-9) crush(m,f);
    m.over = m.fighters.some(f => f.hp <= 0);
  }
  // The last shot consumes the counter immediately, but its motion still plays at half speed.
  const inOperation = f => f.kind==='commando' && f.hp>0 &&
    (f.burst>0 || (f.attack?.rapid===true && f.attack.age < f.attack.duration-1e-9));
  function advance(m, dt, {realtime=false}={}) {
    m.elapsed += dt;
    // The browser supplies real seconds. Keep all physics, cooldowns and effects
    // on the same fixed simulation step, even if a frame spans a speed change.
    while (m.elapsed >= step - 1e-10) {
      const interval=realtime && !m.over && m.fighters.some(inOperation) ? 2*step : step;
      if (m.elapsed < interval-1e-10) break;
      m.elapsed = Math.max(0,m.elapsed - interval);
      m.shake = Math.max(0, m.shake - step);
      if (m.stop > 0) {
        m.stop = Math.max(0, m.stop - step);
        continue;
      }
      for (const e of m.fx) e.age += step;
      m.fx = m.fx.filter(e => e.age < e.life);
      if (!m.over) tick(m);
    }
  }
  return { create, advance, treasureBonus, treasureFind, treasureTier, inOperation, hidden, flickerDuration, knifeRootDuration, doorLimit, doorWidth, doorHeight, doorDelay, caneLength, caneWidth, sabotageRadius, visitTicks,
    daggerLocked, lastSwordReach, cleaveDepth, cleaveTravel, knightPrepTicks, stormRadius, noticeColor, skillEnglish, roster, size, radius, mistRadius, step, halfArc, swordWait, parryRadius, guarding, shieldHalfArc, shieldReductionPct, inArc, inLine, facing, direction, podsScheduled };
})();
if (typeof module !== 'undefined') module.exports = Combat;
