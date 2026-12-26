const Arena = (() => {
  const canvas = document.querySelector('#arena');
  const ctx = canvas.getContext('2d', {alpha: false});
  const { teams, glow, path, oval, body, sword, rifle, wounds } = Art;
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
    const ready=f.thrust<.27 && !f.smoke && !m.fighters[1-f.side].smoke;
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
  function joeAim(f,m) {
    if (f.charge?.phase === 'dash') return f.charge.trail.angle;
    if (!f.charge && f.rifle > .045 && f.aim !== null) return f.aim;
    return m.fighters[1-f.side].smoke ? f.aim ?? Combat.facing(f) : Combat.direction(f, m.fighters[1-f.side]);
  }
  function joeWeapon(f, angle) {
    const windup = f.charge?.phase === 'prepare';
    const dash = f.charge?.phase === 'dash';
    const ready = windup ? Math.min(1, f.charge.age / 1.5) : 0;
    if (windup) {
      // The ring follows Joe while the short chevron sights follow his opponent.
      ctx.save();
      ctx.lineCap = 'round';
      for (const [r, end, stroke, width] of [
        [1.31, 1, '#4a3722', .085], [1.31, ready, '#ffd470', .078]
      ]) {
        ctx.beginPath();
        ctx.arc(0,0,r,-pi/2,pi*(2*end-.5));
        ctx.lineWidth = width;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
      ctx.rotate(angle);
      for (let i = 0; i < 2; i++) {
        ctx.globalAlpha = .44 + .48 * ready - i * .15;
        ctx.translate(i ? .38 : 2.87 + .14*Math.cos(ready*5*pi), 0);
        path(ctx,'M-.2 -.26L.07 0L-.2 .26',null,'#ffcb55',.09);
      }
      ctx.restore();
    }
    const sinceShot = f.charge || f.stun ? 1 : .1 - f.rifle;
    const recoil = Math.max(0,1 - sinceShot / .086);
    const flash = Math.max(0,1 - sinceShot / .055);
    rifle(ctx,angle,dash ? .38 : -.24*ready - .18*recoil**2,Math.sqrt(flash),
      dash ? 1 : ready*(.58+.42*Math.cos(ready*6*pi)));
  }
  function armLink(x,y,u,v) {
    const length = Math.hypot(u-x,v-y);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.atan2(v-y,u-x));
    ctx.fillStyle='#080b1a';
    ctx.fillRect(0,-.084,length,.168);
    ctx.fillStyle='#738ea6';
    ctx.fillRect(0,-.059,length,.118);
    ctx.fillStyle='#dbeeff';
    ctx.fillRect(0,-.052,length,.033);
    ctx.fillStyle='#364459';
    ctx.fillRect(.03,-.08,length*.49,.16);
    ctx.fillStyle='#5cf0ff';
    ctx.fillRect(.05,-.033,length*.32,.025);
    ctx.restore();
  }
  function robotArms(f,m,blades) {
    const {target,lock}=f.arms;
    ctx.save();
    ctx.translate(f.x,f.y);
    if (target && !target.smoke && !m.combo && lock>0 && lock<1) {
      ctx.beginPath();
      ctx.arc(target.x-f.x,target.y-f.y,.7,-pi/2,-pi/2+2*pi*lock);
      ctx.lineWidth=.033;
      ctx.strokeStyle='#74e7ffaa';
      ctx.stroke();
    }
    for (let i=0;i<4;i++) {
      const hit=m.fx.find(e=>e.type==='dagger' && e.source===f && e.arm===i);
      const a=Art.armPose(f,i,hit);
      armLink(a.shoulderX,a.shoulderY,a.elbowX,a.elbowY);
      armLink(a.elbowX,a.elbowY,a.x,a.y);
      oval(ctx,a.elbowX,a.elbowY,.115,.115,'#8fa9bd','#121626',.031);
      oval(ctx,a.elbowX,a.elbowY,.062,.062,teams[f.side].main,'#1d2b41',.022);
      // Keep the metalwork behind both fighters, but let the blade cross the target.
      if (a.extension>.85) blades.push({f,a});
      else Art.alloy(ctx,a.x,a.y,a.blade,a.length,true);
    }
    ctx.restore();
  }
  function daggerBlade(f,a) {
    ctx.save();
    ctx.translate(f.x,f.y);
    if (a.cut>0 && a.cut<.073) {
      // Leave space for the return cut on the next tenth of a second.
      const fade=limit((.073-a.cut)/.033,0,1);
      const end=2*a.sweep-1;
      const start=Math.max(-1,end-1.86);
      const curve=y=>-.13+.30*y*y;
      ctx.save();
      ctx.translate(a.cx,a.cy);
      ctx.rotate(a.radial);
      ctx.scale(1,a.slashDir*1.15);
      const middle=(start+end)*.5;
      const bend=-.13+.30*start*end;
      for (const [width,color,opacity] of [[.24,'#169cf8',.33],[.117,'#62eeff',.92],[.052,'#ffffff',1]]) {
        ctx.globalAlpha=fade*opacity;
        ctx.beginPath();
        ctx.moveTo(curve(start),start);
        ctx.quadraticCurveTo(bend-width,middle,curve(end),end);
        ctx.quadraticCurveTo(bend+width,middle,curve(start),start);
        ctx.fillStyle=color;
        ctx.fill();
      }
      ctx.translate(curve(end),end);
      ctx.globalAlpha=fade;
      path(ctx,'M-.26 0L-.046 -.038L0 -.23L.038 -.04L.27 0L.036 .04L0 .23L-.047 .035Z','#ffffd8');
      ctx.restore();
    }
    Art.alloy(ctx,a.x,a.y,a.blade,a.length,true);
    ctx.restore();
  }
  function robotGear(f,m) {
    const target=m.fighters[1-f.side];
    const aim=Combat.direction(f,target);
    const dash=f.charge;
    const volley=f.salvo && !dash && !target.smoke && !f.stun && !f.push && !m.combo;
    if (dash) {
      ctx.save();
      ctx.rotate(dash.angle);
      ctx.scale(1+.14*Math.sin(m.time*64),1);
      path(ctx,'M-.74 -.39L-2.5 -.32L-1.76 -.16L-4 0L-1.75 .18L-2.57 .33L-.74 .39Z','#29d7ffb0');
      path(ctx,'M-.86 -.17L-2.74 0L-.86 .17Z','#e1ffff');
      ctx.restore();
    }
    const lifting=Combat.podsScheduled(f) && !dash && !f.attack && !target.smoke &&
      f.pods<.22 && !f.stun && !f.push && !m.combo;
    if (volley || lifting) {
      const k=volley?1:1-f.pods/.22;
      for (const sign of [-1,1]) {
        const pod=volley ? f.salvo[sign<0 ? 0 : 1] : null;
        const flash=pod ? limit(1-(m.time-pod.firedAt)/.036,0,1) : 0;
        ctx.save();
        ctx.rotate(aim);
        ctx.translate(.05,sign*(.56+k));
        ctx.scale(k,k);
        Art.pod(ctx,f.side,flash,pod?.tube);
        ctx.restore();
      }
    }
  }
  function robotBlade(f,m) {
    const strike=f.attack;
    if (strike) {
      const arc=limit(strike.age/.106,0,1);
      const retract=limit((strike.age-.106)/.134,0,1);
      const angle=strike.angle+(arc*2-1)*Combat.halfArc;
      ctx.rotate(angle);
      Art.alloy(ctx,.92,0,-.83*retract,5.08-3.14*retract);
    } else if (f.charge) {
      ctx.rotate(f.charge.angle);
      Art.alloy(ctx,.55,-.68,-Combat.halfArc,2.32);
    } else if (!f.salvo && !f.arms) {
      if (m.fighters[1-f.side].smoke ? f.dx<0 : m.fighters[1-f.side].x<f.x) ctx.scale(-1,1);
      Art.alloy(ctx,.72,.62,-.92+Math.sin(m.time*4)*.04,2.08);
    }
  }
  function status(f, time) {
    if (!f.stun || f.smoke) return;
    ctx.save();
    ctx.lineCap = 'round';
    if (f.pin) {
      // Four retracting clamps keep the victim visible.
      ctx.scale(1.04 + .1*f.pin, 1.04 + .1*f.pin);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(pi/2);
        path(ctx,'M.47 .89H.89V.47',null,'#ffb458',.09);
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const a = i*2*pi/3 + time*9;
        ctx.save();
        ctx.translate(.95*Math.cos(a), -.96 + .22*Math.sin(a));
        ctx.rotate(a*.45);
        path(ctx,'M-.23 0L-.07 -.07L0 -.24L.07 -.07L.23 0L.07 .07L0 .24L-.07 .07Z','#fff08a','#af621b',.025);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function character(f, m) {
    if (!f.hp) return;
    const combo=m.combo?.attackers.includes(f);
    ctx.save();
    ctx.translate(f.x,f.y);
    if(f.smoke) {
      cloud(m.time,1.6,f.side);
      if (!f.used) oval(ctx,0,0,Combat.mistRadius,Combat.mistRadius,'#cfdeef12','#cfdeef63',.016);
    }
    ctx.scale(Combat.radius,Combat.radius);
    ctx.globalAlpha=f.smoke ? .19 : 1;
    const joe = f.kind === 'majorJoe';
    const aim = joe ? joeAim(f,m) : 0;
    const opponent = m.fighters[1-f.side];
    const flip = f.kind==='robot333' && !opponent.smoke ? opponent.x<f.x : joe ? Math.cos(aim)<0 : f.dx<0;
    if (f.kind==='robot333') robotGear(f,m);
    body(ctx,f.kind,f.side,m.time,flip,f.flash/.12);
    wounds(ctx, f.wounds, m.time);
    if(f.kind==='samurai') {
      if(combo) ctx.globalAlpha=1;
      blade(f,m);
    } else if (joe) {
      if (m.fighters[1-f.side].smoke) rifle(ctx,aim);
      else joeWeapon(f, aim);
    } else if (f.kind==='robot333') {
      ctx.save();
      robotBlade(f,m);
      ctx.restore();
    }
    status(f,m.time);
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
    if (p.type === 'missile') {
      ctx.rotate(p.angle);
      ctx.fillStyle='#ff772a';
      ctx.fillRect(-.36,-.023,.27,.046);
      ctx.fillStyle='#fff2ac';
      ctx.fillRect(-.25,-.014,.16,.028);
      ctx.fillStyle='#bfdbed';
      ctx.fillRect(-.115,-.038,.19,.076);
      ctx.fillStyle=teams[p.side].main;
      ctx.beginPath();
      ctx.moveTo(.04,-.044);
      ctx.lineTo(.16,0);
      ctx.lineTo(.04,.044);
      ctx.fill();
    } else if (p.type === 'bullet') {
      ctx.rotate(p.angle);
      const travel = Math.hypot(p.x-p.origin.x,p.y-p.origin.y);
      if (travel >= .86) {
        ctx.scale(Math.min(1,travel-.7),1);
        glow(ctx,0,0,.18,'#ffb93985');
        path(ctx,'M-1.14 0L-.04 -.052L.12 0L-.04 .052Z','#ff9629');
        path(ctx,'M-.84 0L0 -.028L.12 0L0 .028Z','#fffaca');
      }
    } else {
      // Reconstruct the last fraction of the arc using the integrator's gravity.
      const tail = Math.min(.23, p.age);
      for (let i=1;i<=9;i++) {
        const t = tail * i/9;
        const r = .057 - .0045*i;
        ctx.globalAlpha = 1-i/10;
        const travel = Math.min(p.age,p.duration) - Math.min(p.age-t,p.duration);
        oval(ctx,-p.vx*travel,-p.vy*t+9*t*t,r,r,'#f9c459');
      }
      ctx.globalAlpha=1;
      ctx.rotate(p.age * 12);
      path(ctx,'M-.07 -.16V-.28H.095L.23 -.075',null,'#d4dbe4',.054);
      oval(ctx,0,0,.175,.202,'#829457','#ebeba5',.024);
      path(ctx,'M-.13 -.09H.13M-.16 .01H.16M-.12 .11H.12M-.04 -.18V.18M.066 -.17V.17',null,'#36452d',.027);
      glow(ctx,-.08,-.26,.19,'#ff6c20ef');
      oval(ctx,-.08,-.26,.045,.045,'#fff7ae');
    }
    ctx.restore();
  }
  function explosion(e,p) {
    const rise = 1 - (1-Math.min(1,p*2.5))**3;
    const fade = 1-p;
    const r = e.radius*rise;
    ctx.globalAlpha = fade*fade;
    glow(ctx,0,0,1.1+r*.76,'#ff7123da');
    if (rise < 1) {
      ctx.globalAlpha = .86*(1-rise);
      oval(ctx,0,0,r,r,null,'#ffeeb0',.035+.12*(1-rise));
    }
    // Asymmetric smoke lobes cool and drift up as the hot core contracts.
    for(let i=0;i<12;i++) {
      const a = i*2.4, d = (.37+.15*Math.sin(i*4))*r;
      const x = d*Math.cos(a), y = d*Math.sin(a)-p*p*.7;
      const size = (.29+.41*rise) * (1+.2*Math.cos(i*5));
      ctx.globalAlpha = fade*.8;
      oval(ctx,x,y,size,size*.92,'#4a4045');
      ctx.globalAlpha = Math.max(0,1-p*2.15);
      oval(ctx,x*.82,y*.82,size*.9,size*.86,i%2 ? '#fa5612' : '#ff9936');
      ctx.globalAlpha = Math.max(0,1-p*3);
      oval(ctx,x*.72,y*.72,size*.65,size*.65,'#ffdd5b');
    }
    ctx.globalAlpha = Math.max(0,1-p*2.6);
    glow(ctx,0,0,1.25+r*.24,'#fffbd0ff');
    ctx.save();
    ctx.scale(.52+rise,.52+rise);
    path(ctx,'M-1.38 -.09L-.55 -.26L-.92 -1.31L-.16 -.57L.16 -.94L.29 -.47L1.16 -.88L.6 -.09L1.23 .35L.36 .32L.54 1.18L-.09 .53L-.69 .89L-.49 .25L-1.05 .34L-.67 .04Z','#ffef9d');
    ctx.restore();
    for(let i=0;i<24;i++) {
      ctx.rotate(2.4);
      const d=(.35+r*.81)*(.75+.22*Math.cos(i*7));
      ctx.globalAlpha = fade;
      ctx.fillStyle=i%3 ? '#ffc34d' : '#fffbcf';
      ctx.fillRect(d,-.018,fade*fade*(.23+.51*(i%4)/3),.04*fade);
    }
  }
  function brass(e,p) {
    const flip = Math.cos(e.angle)<0 ? -1 : 1;
    ctx.rotate(e.angle);
    ctx.scale(1,flip);
    ctx.translate(-.05-p*.66,-.24-p*(2.28-1.6*p));
    ctx.rotate(10*p);
    ctx.globalAlpha = Math.min(1,(1-p)*2);
    ctx.fillStyle = '#ffbc48';
    ctx.fillRect(-.078,-.035,.156,.07);
    ctx.fillStyle = '#fff2ac';
    ctx.fillRect(.04,-.044,.028,.088);
  }
  function rush(e,p) {
    ctx.rotate(e.angle);
    const length = e.length;
    ctx.globalAlpha = (1-p)**2;
    for (let i=-3;i<=3;i++) {
      const y=i*.14;
      const start = length * (.05 + .23*Math.abs(Math.sin(i*2))) - .42;
      const end = length * (1-.28*Math.abs(Math.cos(i))) + .28;
      ctx.fillStyle = i%2 ? '#ffab3c' : '#fff3b9';
      ctx.beginPath();
      ctx.moveTo(start,y*1.32);
      ctx.lineTo(end,y-.024);
      ctx.lineTo(end,y+.024);
      ctx.fill();
    }
  }
  function sparks(e,p) {
    const heavy = e.type==='bayonetHit';
    ctx.rotate(e.angle);
    if (heavy) {
      ctx.scale(1+p,1-p*.6);
      glow(ctx,0,0,1.15,'#ff9f36da');
      path(ctx,'M-1.63 0L-.17 -.105L1.36 0L-.17 .105Z','#ffe09b');
      path(ctx,'M-1.2 0L0 -.05L1.58 0L0 .05Z','#fff');
    } else {
      ctx.scale(.38,.38);
    }
    for(let i=0;i<(heavy?13:6);i++) {
      ctx.rotate(2.4);
      const d=.14+(.6+.23*Math.sin(i))*p;
      ctx.fillStyle=i%2?'#ffd65e':'#fff';
      ctx.fillRect(d,-.031,(1-p)*(.32+.13*Math.cos(i)),.062);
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
    if (e.shape === 'blast' || e.shape === 'mist' || e.shape === 'bladeZone') {
      ctx.globalAlpha = fade * (e.shape === 'bladeZone' ? .16 : .32);
      oval(ctx,0,0,e.reach,e.reach,'#ff233b','#ff7676',.04);
    } else if (e.shape === 'rifle') {
      ctx.globalAlpha = fade * .30;
      ctx.fillRect(0,-e.width/2,e.length,e.width);
    } else if (e.shape === 'slash') {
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
    const size=e.light ? .29 + pop*.04 : (heavy ? .62 : .49)+pop*.13;
    const dir = e.light ? (e.x < 1.55 ? 1 : e.x > 8.45 ? -1 : e.side ? 1 : -1) : e.side ? 1 : -1;
    const x = e.light ? e.x+dir*(.78+.52*p) : limit(e.x+dir*.27*p,.98,9.02);
    const y = e.light ? e.y+.27-p*.82 : e.y<1.72 ? e.y+1.13+p*.72 : e.y-1.13-p*.72;
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.globalAlpha=limit((1-p)*2.8,0,1);
    const hits = e.count>1 ? '×'+e.count : '';
    textAt('−'+e.amount+hits,hits ? limit(x,.58,9.42) : x,limit(y,.4,9.6),size,heavy?'#ffae52':'#fff5b7');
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
    if(e.type==='metal') {
      ctx.rotate(e.angle);
      const reach=2.96;
      const half=Combat.halfArc;
      const end=half*Math.min(1,4*p-1);
      const start=Math.max(-half,end-1.69);
      ctx.beginPath();
      ctx.arc(0,0,reach,start,end);
      ctx.arc(0,0,reach-.17,end,start,true);
      ctx.fillStyle='#82edff';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0,0,reach,start,end);
      ctx.lineWidth=.046;
      ctx.strokeStyle='#f4ffff';
      ctx.stroke();
    }
    if(e.type==='thrust') thrust(e,p,color);
    if(e.type==='explosion') explosion(e,p);
    if(e.type==='rush') rush(e,p);
    if(e.type==='brass') brass(e,p);
    if(e.type==='spark' || e.type==='bayonetHit') sparks(e,p);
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
    for(const e of m.fx) if(['range','slash','metal','thrust','cloud','explosion','rush'].includes(e.type)) effect(e);
    const blades=[];
    for(const f of m.fighters) if (f.arms && f.hp) robotArms(f,m,blades);
    for(const p of m.projectiles) projectile(p);
    for(const f of m.fighters) character(f,m);
    for(const {f,a} of blades) daggerBlade(f,a);
    for(const e of m.fx) if(['impact','cut','brass','spark','bayonetHit'].includes(e.type)) effect(e);
    for(const f of m.fighters) {
      if(!f.hp || f.smoke>0) continue;
      const left=limit(f.x-.55,.03,8.87);
      let y=f.kind==='samurai' ? f.y-1.12 : f.kind==='majorJoe' ? f.y-.87 : f.y>.77 ? f.y-.71 : f.y+.62;
      if (f.kind==='robot333' && (f.arms || f.salvo || (Combat.podsScheduled(f) && f.pods<.22))) {
        const gap=f.arms ? .95 : 1.24;
        y=f.y>gap+.03 ? f.y-gap : f.y+gap-.07;
      }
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
