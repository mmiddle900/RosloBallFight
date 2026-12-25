// Distances are in cells, times in simulation seconds.
const Combat = (() => {
  const size = 10;
  const radius = 0.5;
  const speed = 8;
  const step = 1 / 120;
  const halfArc = Math.PI * 75 / 180;
  const rangeLife = 0.34;
  const bleedDamagePerStack = 1;
  const roster = {
    samurai: { name: 'Samuri Man', hp: 2000 },
    target: { name: 'Target', hp: 9999 },
    majorJoe: { name: 'Major Joe', hp: 2000 }
  };
  const direction = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const distance = (a, b) => Math.hypot(b.y - a.y, b.x - a.x);
  const facing = f => Math.atan2(f.dy, f.dx);
  const unit = angle => ({ dx: Math.cos(angle), dy: Math.sin(angle) });
  function fighter(kind, side) {
    return {
      kind, side, x: side ? 8 : 2, y: 5, ...unit(Math.random() * 2 * Math.PI),
      hp: roster[kind].hp, maxHp: roster[kind].hp, bleed: 0, bleedTimer: 0, wounds: [],
      slash: 3, mist: 10, thrust: 8, smoke: 0, used: false,
      rifle: 0, grenade: 8, bayonet: 12, charge: null, stun: 0,
      attack: null, push: null, flash: 0
    };
  }
  function create(left, right) {
    return {
      fighters: [fighter(left, 0), fighter(right, 1)], time: 0, fx: [], sounds: [], projectiles: [],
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
  function sound(m, type, f) {
    m.sounds.push({ type, side: f.side });
  }
  // Attack range rule: every attack briefly paints a translucent red preview.
  function attackRange(m, f, shape, extra = {}) {
    effect(m, 'range', f, rangeLife, { shape, ...extra });
  }
  function damage(m, target, amount, addWound = true) {
    // Mist form is fully invulnerable while the samurai is transparent.
    if (target.smoke > 0) return;
    target.hp = Math.max(0, target.hp - amount);
    target.flash = 0.12;
    if (addWound) {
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
    effect(m, 'impact', target, 0.31, { heavy });
    effect(m, 'damage', target, 0.87, { amount });
    // Normal 150-damage attacks do not pause the simulation; only heavy hits use hitstop.
    m.stop = Math.max(m.stop, heavy ? 0.12 : 0);
    m.shake = Math.max(m.shake, heavy ? 0.26 : 0.16);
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
    return touched;
  }
  function move(m, f) {
    if (f.stun > 0 || (f.charge?.phase === 'prepare')) return;
    if (f.charge?.phase === 'dash') {
      f.x += f.dx * 100 * step;
      f.y += f.dy * 100 * step;
      if (walls(f)) f.charge = null;
      return;
    }
    if (f.attack && f.attack.age < 0.09) return;
    const velocity = f.push ? 50 : f.smoke > 0 ? speed * 0.1 : speed;
    f.x += f.dx * velocity * step;
    f.y += f.dy * velocity * step;
    if (walls(f) && f.push) {
      f.push = null;
      effect(m, 'impact', f, 0.25);
      m.shake = Math.max(m.shake, 0.12);
    }
  }
  function shoot(m, f) {
    const target = m.fighters.find(t => t.side !== f.side && t.hp > 0);
    if (!target) return;
    const angle = direction(f, target);
    m.projectiles.push({
      type: 'bullet', side: f.side, x: f.x, y: f.y,
      vx: Math.cos(angle) * 50, vy: Math.sin(angle) * 50, life: .24
    });
    sound(m, 'rifle', f);
  }
  function explode(m, p) {
    const owner = m.fighters[p.side];
    effectAt(m, 'explosion', p.x, p.y, p.side, .55, { radius: 3.5 });
    sound(m, 'explosion', owner);
    for (const target of m.fighters) {
      if (target.side === p.side || !target.hp) continue;
      if (Math.hypot(target.x - p.x, target.y - p.y) <= 3.5) {
        damage(m, target, 250);
        target.stun = Math.max(target.stun, .5);
      }
    }
  }
  function updateProjectiles(m) {
    for (let i = m.projectiles.length - 1; i >= 0; i--) {
      const p = m.projectiles[i];
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.life -= step;
      if (p.type === 'grenade') p.vy += 18 * step;
      const wall = p.x <= radius || p.x >= size - radius || p.y <= radius || p.y >= size - radius;
      const target = m.fighters.find(f => f.side !== p.side && f.hp > 0 &&
        Math.hypot(f.x - p.x, f.y - p.y) <= radius + .12);
      if (p.type === 'bullet' && target) {
        damage(m, target, 5);
        m.projectiles.splice(i, 1);
      } else if (p.type === 'grenade' && (wall || target || p.life <= 0)) {
        explode(m, p);
        m.projectiles.splice(i, 1);
      } else if (p.type === 'bullet' && (wall || p.life <= 0)) {
        m.projectiles.splice(i, 1);
      }
    }
  }
  function resolveDash(m) {
    for (const f of m.fighters) {
      if (f.kind !== 'majorJoe' || f.charge?.phase !== 'dash') continue;
      const target = m.fighters.find(t => t.side !== f.side && t.hp > 0);
      if (!target || distance(f, target) > 1) continue;
      damage(m, target, 225);
      target.stun = Math.max(target.stun, 1.25);
      target.dx = target.dy = 0;
      f.charge = null;
      effectAt(m, 'bayonetHit', f.x, f.y, f.side, .35, { angle: direction(f, target) });
      sound(m, 'bayonetHit', f);
    }
  }
  function majorJoeSkills(m, f) {
    if (f.stun > 0 || f.charge) return;
    const target = m.fighters.find(t => t.side !== f.side && t.hp > 0);
    if (!target) return;
    if (f.bayonet <= 0) {
      f.bayonet = 12;
      f.charge = { phase: 'prepare', age: 0 };
      f.dx = Math.cos(direction(f, target));
      f.dy = Math.sin(direction(f, target));
      effectAt(m, 'chargeReady', f.x, f.y, f.side, 1.5, { angle: facing(f) });
      sound(m, 'bayonetReady', f);
      return;
    }
    if (f.grenade <= 0) {
      f.grenade = 8;
      const angle = direction(f, target);
      m.projectiles.push({
        type: 'grenade', side: f.side, x: f.x, y: f.y,
        vx: Math.cos(angle) * 12, vy: Math.sin(angle) * 12 - 6, life: 2.5
      });
      sound(m, 'grenade', f);
    }
  }
  function resolveContact(m) {
    const [a, b] = m.fighters;
    const d = distance(a, b);
    if (d > 2 * radius || a.push || b.push) return;
    const angle = direction(a, b);
    const nx = Math.cos(angle), ny = Math.sin(angle);
    const over = (radius * 2 - d) / 2;
    a.x -= nx * over;
    a.y -= ny * over;
    b.x += nx * over;
    b.y += ny * over;
    const attackers = m.fighters.filter(f => f.smoke > 0 && !f.used);
    if (attackers.length) {
      for (const f of attackers) f.used = true;
      // Hold both at the point of contact. Each participating blade gets 20 cuts.
      m.combo = { attackers, ticks: 0, angle };
    } else if ((a.dx - b.dx) * nx + (a.dy - b.dy) * ny > 0) {
      for (const f of m.fighters) {
        const normal = f.dx * nx + f.dy * ny;
        f.dx -= 2 * normal * nx;
        f.dy -= 2 * normal * ny;
        const length = Math.hypot(f.dx, f.dy);
        f.dx /= length;
        f.dy /= length;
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
        damage(m, victim, 300);
        Object.assign(victim, unit(angle));
        victim.push = true;
        victim.attack = null;
      }
    }
    if (++c.ticks === 120) m.combo = null;
  }
  function skills(m, f) {
    if (f.kind === 'majorJoe') {
      majorJoeSkills(m, f);
      return;
    }
    if (f.kind !== 'samurai' || f.push || f.attack || f.smoke > 0) return;
    const enemies = m.fighters.filter(t => t.side !== f.side);
    if (f.mist <= 0) {
      f.smoke = 3;
      f.mist = 10;
      f.used = false;
      effect(m, 'cloud', f, 0.56);
      sound(m, 'mist', f);
    } else if (f.thrust <= 0 && enemies.some(t => inLine(f, t, facing(f), 10))) {
      const target = enemies.find(t => inLine(f, t, facing(f), 10));
      const angle = direction(f, target);
      f.thrust = 8;
      f.attack = { type: 'thrust', angle, age: 0, duration: 0.36 };
      attackRange(m, f, 'thrust', { angle, length: 10, width: 1 });
      effect(m, 'thrust', f, 0.42, { angle });
      sound(m, 'thrust', f);
      for (const t of enemies.filter(t => inLine(f, t, angle))) {
        damage(m, t, 150);
        t.bleed++;
      }
    } else if (f.slash <= 0 && enemies.some(t => inArc(f, t, facing(f), 2))) {
      const angle = facing(f);
      f.slash = 3;
      f.attack = { type: 'slash', angle, age: 0, duration: 0.31 };
      attackRange(m, f, 'slash', { angle, reach: 3, halfAngle: halfArc });
      effect(m, 'slash', f, 0.26, { angle });
      sound(m, 'slash', f);
      for (const t of enemies.filter(t => inArc(f, t, angle, 3))) damage(m, t, 150);
    }
  }
  function tick(m) {
    m.time += step;
    for (const f of m.fighters) {
      for (const key of ['slash', 'mist', 'thrust', 'smoke', 'flash', 'rifle', 'grenade', 'bayonet', 'stun']) {
        f[key] = f[key] <= step + 1e-9 ? 0 : f[key] - step;
      }
      for (const wound of f.wounds) wound.age += step;
      if (f.bleed > 0 && f.hp > 0) {
        f.bleedTimer += step;
        while (f.bleedTimer >= 1) {
          f.bleedTimer -= 1;
          damage(m, f, f.bleed * bleedDamagePerStack, false);
        }
      }
      if (f.attack && (f.attack.age += step) >= f.attack.duration) f.attack = null;
      if (f.stun === 0 && f.dx === 0 && f.dy === 0) Object.assign(f, unit(Math.random() * 2 * Math.PI));
      if (f.kind === 'majorJoe' && f.charge?.phase === 'prepare') {
        f.charge.age += step;
        if (f.charge.age >= 1.5) f.charge.phase = 'dash';
      }
    }
    if (!m.combo) {
      for (const f of m.fighters) move(m, f);
      resolveDash(m);
      resolveContact(m);
    }
    updateProjectiles(m);
    for (const f of m.fighters) {
      if (f.kind === 'majorJoe' && !f.stun && !f.charge && f.rifle <= 0) {
        shoot(m, f);
        f.rifle = .1;
      }
    }
    if (m.combo) flurry(m);
    // Resolve both attacks in the same tick before checking for a draw.
    else for (const f of m.fighters) skills(m, f);
    m.over = m.fighters.some(f => f.hp <= 0);
  }
  function advance(m, dt) {
    m.elapsed += dt;
    while (m.elapsed >= step) {
      m.elapsed -= step;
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
  return { create, advance, roster, size, radius, step, halfArc, inArc, inLine, facing, direction };
})();
if (typeof module !== 'undefined') module.exports = Combat;
