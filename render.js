const Arena = (() => {
  const canvas = document.querySelector('#arena');
  const ctx = canvas.getContext('2d', {alpha: false});
  const { teams, glow, path, body, sword, rifle, wounds } = Art;
  const unit = canvas.width / Combat.size;
  const pi = Math.PI;
  const limit = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const swing = age => Math.min(1, .42 + age * 5.8) * 2 * Combat.halfArc - Combat.halfArc;

  function cloud(t, size, side) {
    // A few soft gray puffs keep the smoke readable without a bright aura.
    const puff = [[-.38,.02],[.12,-.29],[.43,.16],[-.08,.37]];
    for(let i=0;i<puff.length;i++) {
      const drift=Math.sin(t*2.4+i*1.7)*.09;
      const x=(puff[i][0]+drift)*size, y=puff[i][1]*size;
      ctx.globalAlpha *= .34;
      ctx.fillStyle='#85878c';
      ctx.beginPath();
      ctx.ellipse(x,y,.24*size,.16*size,i*.55,0,Math.PI*2);
      ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  function blade(f, m) {
    let aim=Combat.facing(f);
    const a=f.attack;
    const combo=m.combo?.attackers.includes(f);
    const ready=f.thrust<.27 && !f.smoke;
    if (combo) aim=m.combo.angle+f.side*pi;
    else if (a) aim=a.angle;
    else if (ready) aim=Combat.direction(f,m.fighters[1-f.side]);
    const mirror = Math.cos(aim)<0 ? -1:1;
    ctx.save();
    ctx.rotate(aim);
    if (combo) {
      // The hand reverses every 50 ms. Sweeps pass through the locked target.
      const phase=m.combo.ticks % 12;
      ctx.rotate((Math.abs(phase-6)/3-1)*.88);
      sword(ctx,.94,0,0,2.4,f.side);
    } else if (a?.type==='slash') {
      const recovery=limit((a.age-.11)/.2,0,1);
      ctx.rotate(swing(a.age));
      sword(ctx,1.07,0,-recovery*2.2,4.4-2.5*recovery,f.side);
    } else if (a?.type==='thrust') {
      const reach=Math.max(0,1-limit((a.age-.065)/.22,0,1));
      sword(ctx,.95+reach*.48,0,mirror*(reach-1),1.94+2.1*reach,f.side);
    } else {
      ctx.scale(1,mirror);
      const raised=f.slash===0;
      sword(ctx,ready ? .48 : .87,ready ? .46 : .52,ready ? -.04 : raised ? -1.24 : -.94,1.98,f.side);
    }
    ctx.restore();
  }
  function character(f, m) {
    if (!f.hp) return;
    const combo=m.combo?.attackers.includes(f);
    ctx.save();
    ctx.translate(f.x,f.y);
    if(f.smoke) cloud(m.time,1.6,f.side);
    ctx.scale(Combat.radius,Combat.radius);
    ctx.globalAlpha=f.smoke ? .19 : 1;
    body(ctx,f.kind,f.side,m.time,f.dx<0,f.flash/.12);
    wounds(ctx, f.wounds, m.time);
    if(f.kind==='samurai') {
      if(combo) ctx.globalAlpha=1;
      blade(f,m);
    } else if(f.kind==='majorJoe') {
      rifle(ctx, 0, .24, Combat.facing(f), 2.1);
    }
    ctx.restore();
  }
  function slash(e, p, color) {
    ctx.rotate(e.angle);
    const start=-.85+p*.28, end=-.12+p*1.42;
    ctx.globalAlpha=(1-p)*.74;
    ctx.lineCap='round';
    ctx.beginPath();
    ctx.arc(0,0,1.75,start,end);
    ctx.strokeStyle=color;
    ctx.lineWidth=.042;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0,0,1.70,start+.06,end-.06);
    ctx.strokeStyle='#e4e6e8';
    ctx.lineWidth=.018;
    ctx.stroke();
    ctx.globalAlpha=1;
  }
  function thrust(e,p,color) {
    ctx.save();
    ctx.rotate(e.angle);
    const fade = 1 - p;
    const pulse = Math.sin(Math.min(1, p * 3) * pi);
    const length = 8.4 - p * 5.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Layered spear trails make the thrust read as a fast, dangerous blade strike.
    ctx.globalAlpha = fade * .22;
    ctx.strokeStyle = '#780d20';
    ctx.lineWidth = .24 + pulse * .08;
    ctx.beginPath();
    ctx.moveTo(.45, 0);
    ctx.lineTo(length + .25, 0);
    ctx.stroke();

    ctx.globalAlpha = fade * .82;
    ctx.strokeStyle = '#ff243f';
    ctx.lineWidth = .115 + pulse * .035;
    ctx.beginPath();
    ctx.moveTo(.55, 0);
    ctx.lineTo(length, 0);
    ctx.stroke();

    ctx.globalAlpha = fade * .95;
    ctx.strokeStyle = '#fff0f2';
    ctx.lineWidth = .032;
    ctx.beginPath();
    ctx.moveTo(.62, 0);
    ctx.lineTo(length - .12, 0);
    ctx.stroke();

    for (let i = 0; i < 3; i++) {
      const y = (i - 1) * (.18 + pulse * .08);
      ctx.globalAlpha = fade * (.58 - i * .1);
      ctx.strokeStyle = i === 1 ? color : '#ff6878';
      ctx.lineWidth = .034;
      ctx.beginPath();
      ctx.moveTo(.7, y);
      ctx.lineTo(length - .45 - i * .22, y * .3);
      ctx.stroke();
    }

    ctx.globalAlpha = fade * .9;
    ctx.fillStyle = '#ff3048';
    ctx.beginPath();
    ctx.moveTo(length + .3, 0);
    ctx.lineTo(length - .42, -.27 - pulse * .08);
    ctx.lineTo(length - .18, 0);
    ctx.lineTo(length - .42, .27 + pulse * .08);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = fade * (.5 + pulse * .4);
    ctx.strokeStyle = '#ff9ca7';
    ctx.lineWidth = .035;
    ctx.beginPath();
    ctx.arc(length * .78, 0, .25 + pulse * .24, 0, pi * 2);
    ctx.stroke();
    ctx.restore();
  }
  function projectile(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.vy, p.vx));
    if (p.type === 'bullet') {
      ctx.strokeStyle = '#ffe7a8';
      ctx.lineWidth = .035;
      ctx.beginPath();
      ctx.moveTo(-.22, 0);
      ctx.lineTo(.25, 0);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#39432d';
      ctx.strokeStyle = '#d3d69a';
      ctx.lineWidth = .035;
      ctx.beginPath();
      ctx.arc(0, 0, .16, 0, pi * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  function explosion(e, p, color) {
    const q = Math.min(1, p * 2);
    const radius = e.radius * (.35 + q * .65);
    ctx.globalAlpha = (1 - p) * .8;
    ctx.strokeStyle = '#ffb52f';
    ctx.lineWidth = .08;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, pi * 2);
    ctx.stroke();
    ctx.globalAlpha = (1 - p) * .35;
    ctx.fillStyle = '#ff3d2e';
    ctx.beginPath();
    ctx.arc(0, 0, radius * .7, 0, pi * 2);
    ctx.fill();
    ctx.globalAlpha = 1 - p;
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate(i * pi / 4);
      ctx.fillStyle = i % 2 ? '#fff0a8' : '#ff6b32';
      ctx.fillRect(radius * .7, -.035, radius * .32, .07);
      ctx.restore();
    }
  }
  function range(e, p, color) {
    const fade = Math.max(0, 1 - p);
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);
    ctx.globalAlpha = fade * .46;
    ctx.fillStyle = '#ff263f';
    ctx.strokeStyle = '#ff6874';
    ctx.lineWidth = .018;
    if (e.shape === 'slash') {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, e.reach, -e.halfAngle, e.halfAngle);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = fade * .72;
      ctx.stroke();
    } else {
      ctx.fillRect(0, -e.width / 2, e.length, e.width);
      ctx.globalAlpha = fade * .72;
      ctx.strokeRect(0, -e.width / 2, e.length, e.width);
    }
    ctx.restore();
  }
  function textAt(str,x,y,size,color) {
    ctx.font='italic 900 '+Math.round(size*unit)+'px Arial, sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.lineWidth=.065*unit;
    ctx.strokeStyle='#08081c';
    ctx.fillStyle=color;
    ctx.strokeText(str,x*unit,y*unit);
    ctx.fillText(str,x*unit,y*unit);
  }
  function damage(e,p) {
    const heavy=e.amount===300;
    const pop=Math.sin(Math.min(1,p*4)*pi);
    const size=(heavy ? .62 : .49)+pop*.13;
    const x=limit(e.x+(e.side ? .27 : -.27)*p,.98,9.02);
    const y=e.y<1.72 ? e.y+1.13+p*.72 : e.y-1.13-p*.72;
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.globalAlpha=limit((1-p)*2.8,0,1);
    textAt('−'+e.amount,x,limit(y,.4,9.6),size,heavy?'#ffae52':'#fff5b7');
    ctx.restore();
  }
  function effect(e) {
    const p=e.age/e.life;
    const color=teams[e.side].glow;
    if(e.type==='damage') return damage(e,p);
    if(e.type==='range') return range(e,p,color);
    ctx.save();
    ctx.translate(e.x,e.y);
    ctx.globalAlpha=1-p;
    if(e.type==='slash') slash(e,p,color);
    if(e.type==='thrust') thrust(e,p,color);
    if(e.type==='explosion') explosion(e,p,color);
    if(e.type==='chargeReady') {
      ctx.rotate(e.angle);
      ctx.globalAlpha = (1-p) * .55;
      ctx.strokeStyle = '#ffd34a';
      ctx.lineWidth = .04;
      ctx.strokeRect(-.55, -.55, 1.1, 1.1);
    }
    if(e.type==='bayonetHit') {
      ctx.rotate(e.angle);
      ctx.globalAlpha = (1-p) * .9;
      ctx.strokeStyle = '#fff0a0';
      ctx.lineWidth = .08;
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(1.5*(1-p),0); ctx.stroke();
    }
    if(e.type==='cloud') cloud(e.age,1.6+p*1.8,e.side);
    if(e.type==='cut') {
      ctx.rotate(e.angle);
      ctx.scale(1.15+p*.3,1-p);
      path(ctx,'M-1.4 0 0 -.14 1.4 0 0 .14Z',color);
      path(ctx,'M-1.6 0 0 -.055 1.6 0 0 .055Z','#fff');
    }
    if(e.type==='impact') {
      const force=e.heavy?1.25:1;
      for(let i=0;i<6;i++) {
        ctx.rotate(2.4);
        const d=.28+p*force*(.6+.25*Math.sin(i));
        const length=(1-p)*(.18+.07*Math.cos(i))*force;
        ctx.beginPath();
        ctx.moveTo(d,-.035);
        ctx.lineTo(d+length,0);
        ctx.lineTo(d,.035);
        ctx.fillStyle=i%2?'#ffba4a':'#fff';
        ctx.fill();
      }
    }
    ctx.restore();
  }
  function draw(m, shake) {
    ctx.setTransform(unit,0,0,unit,0,0);
    ctx.fillStyle='#000';
    ctx.fillRect(0,0,10,10);
    ctx.save();
    if(shake && m.shake>0) {
      const s=m.shake*.62;
      ctx.translate(s*Math.sin(m.shake*183),s*Math.cos(m.shake*251));
    }
    ctx.fillStyle='#13131b';
    for (let i=1;i<10;i++) {
      ctx.fillRect(i,0,1/unit,10);
      ctx.fillRect(0,i,10,1/unit);
    }
    for(const e of m.fx) if(['range','slash','thrust','cloud','explosion','chargeReady','bayonetHit'].includes(e.type)) effect(e);
    for(const p of m.projectiles) projectile(p);
    for(const f of m.fighters) character(f,m);
    for(const e of m.fx) if(e.type==='impact'||e.type==='cut') effect(e);
    for(const f of m.fighters) {
      if(!f.hp || f.smoke>0) continue;
      const left=limit(f.x-.55,.03,8.87);
      let y=f.kind==='samurai' ? f.y-1.12 : f.y>.77 ? f.y-.71 : f.y+.62;
      if(y<.03) y=f.y+1.08;
      ctx.fillStyle='#33333f';
      ctx.fillRect(left,y,1.1,.067);
      ctx.fillStyle=teams[f.side].main;
      ctx.fillRect(left,y,1.1*f.hp/f.maxHp,.067);
    }
    ctx.restore();
    for(const e of m.fx) if(e.type==='damage') effect(e);
  }
  return {draw};
})();
