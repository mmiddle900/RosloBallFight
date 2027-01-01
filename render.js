const Arena = (() => {
  const canvas = document.querySelector('#arena');
  const ctx = canvas.getContext('2d', {alpha: false});
  const edge = document.querySelector('#gaugeEdge');
  const edgeCtx = edge.getContext('2d');
  const { palette, glow, path, oval, body, sword, rifle, wounds } = Art;
  const unit = canvas.width / Combat.size;
  const commando = CommandoFX(ctx);
  const pi = Math.PI;
  const limit = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  function phaseAt(time, start, duration) {
    const p=limit((time-start)/duration,0,1);
    return p*p*(3-2*p);
  }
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
  const finishingAngle = age => .13+1.54*(1-(1-limit(age/.115,0,1))**3);
  function blade(f, m) {
    let aim=Combat.facing(f);
    const a=f.attack;
    const combo=m.combo?.attackers.includes(f);
    const finish=!combo && !a && m.fx.find(e=>e.type==='mistFinish' && e.side===f.side && e.age<.26);
    const ready=f.thrust<.27 && !f.smoke && !Combat.hidden(m.fighters[1-f.side]);
    if (combo) aim=m.combo.angle+f.side*pi;
    else if (finish) aim=finish.angle;
    else if (a) aim=a.angle;
    else if (ready) aim=Combat.direction(f,m.fighters[1-f.side]);
    const mirror = Math.cos(aim)<0 ? -1:1;
    ctx.save();
    if(combo || finish) ctx.globalAlpha=1;
    ctx.rotate(aim);
    if (combo) {
      // The hand reverses every 50 ms. Sweeps pass through the locked target.
      const phase=m.combo.ticks % 12;
      const raise=phaseAt(m.combo.ticks,110,9);
      ctx.rotate((Math.abs(phase-6)/3-1)*.88*(1-raise)-1.65*raise);
      sword(ctx,.94,0,0,2.4+.95*raise,f.side);
      if(raise>0) glow(ctx,4.18+.62*raise,-.24,.47*raise,'#b9faffee');
    } else if (finish) {
      const recover=phaseAt(finish.age,.105,.155);
      ctx.rotate(finishingAngle(finish.age)-.66*recover);
      sword(ctx,1,0,-1.35*recover,3.62-1.64*recover,f.side);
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
    return Combat.hidden(m.fighters[1-f.side]) ? f.aim ?? Combat.facing(f) : Combat.direction(f, m.fighters[1-f.side]);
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
  function tacticalShield(f,time) {
    const shield=f.shield;
    const age=time-shield.opened;
    const lift=phaseAt(age,0,.19);
    const inner=phaseAt(age,.11,.25), outer=phaseAt(age,.29,.26);
    const lock=phaseAt(age,.54,.12);
    const snap=Math.sin(pi*lock);
    const flash=limit(1-(time-shield.lastBlock)/.16,0,1);
    const trim=palette.robot;
    const ink='#070e1d';
    ctx.save();
    ctx.translate(f.x,f.y);
    ctx.rotate(shield.angle);
    ctx.scale(Combat.radius,Combat.radius);
    ctx.lineJoin='round';
    ctx.lineCap='round';

    // Two articulated plates per flank. Their outer tips mark the rear gap.
    const front=.5, span=(Combat.shieldHalfArc-front)/2;
    function rail(r,a,b,width,color) {
      ctx.beginPath();
      ctx.arc(0,0,r,a,b);
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.stroke();
    }
    // A thin projected guard shows the active coverage while the metal unfolds.
    if(age<.66) {
      ctx.save();
      ctx.globalAlpha=1-lock;
      rail(1.42,-Combat.shieldHalfArc,Combat.shieldHalfArc,.25,'#2ecbff32');
      rail(1.56,-Combat.shieldHalfArc,Combat.shieldHalfArc,.043,'#86efffba');
      ctx.restore();
    }
    const rim=front+span*(inner+outer);
    for (const sign of [-1,1]) {
      ctx.save();
      ctx.scale(1,sign);
      ctx.globalAlpha=lift;
      rail(1.23,front-.05,rim,.12,ink);
      if(age<.66) {
        rail(1.38,front-.05,rim,.055,'#60dfff');
        glow(ctx,1.47*Math.cos(rim),1.47*Math.sin(rim),.47,'#5ceaffcf');
      }
      for (let i=1;i>=0;i--) {
        const fold=i ? outer : inner;
        if(!fold) continue;
        ctx.save();
        ctx.rotate(front+span*((i ? inner : 0)+.5*fold));
        // Swing out from the previous hinge, then seat both sets of plates.
        ctx.translate(.35*Math.sin(pi*fold)+.095*snap,0);
        ctx.scale(1,fold);
        path(ctx,'M1.02 -.51L1.23 -.6L1.43 -.39L1.43 .32L1.27 .59L1.03 .49L1.13 .18V-.24Z','#647f9f',ink,.056);
        path(ctx,'M1.05 -.46L1.2 -.52L1.31 -.31V.27L1.19 .48L1.06 .42L1.16 .16V-.22Z','#182d46');
        path(ctx,'M1.25 -.53L1.41 -.38V.29L1.34 .4V-.29Z','#dbefff');
        path(ctx,'M1.34 -.32V.26L1.26 .41',null,'#50eaff',.052);
        for (const y of [-.32,.31]) oval(ctx,1.2,y,.046,.046,'#cbe3f4',ink,.02);
        if (i===1) path(ctx,'M1.08 .44L1.2 .49L1.28 .34L1.33 .38L1.23 .55L1.06 .49Z','#ffbc4e');
        ctx.restore();
      }
      ctx.restore();
    }

    // The folded nose extends first and recoils slightly as the latches close.
    ctx.save();
    ctx.translate(-.43*(1-lift)+.19*Math.sin(pi*lift)+.12*snap,0);
    ctx.scale(1,.2+.8*lift);
    path(ctx,'M.99 -.67L1.28 -.83L1.55 -.56V.56L1.28 .83L.99 .67L1.07 .34V-.34Z','#9fb9cf',ink,.064);
    path(ctx,'M1.04 -.6L1.25 -.72L1.45 -.49V.49L1.25 .72L1.04 .6L1.12 .3V-.3Z','#203751');
    path(ctx,'M1.28 -.74L1.5 -.53V.53L1.28 .74L1.4 .49V-.49Z','#f1fbff');
    path(ctx,'M1.54 -.5V.5',null,'#76f6ff',.052);
    for (const sign of [-1,1]) {
      ctx.save();
      ctx.scale(1,sign);
      path(ctx,'M1.14 .39L1.34 .39V.51L1.23 .63L1.11 .56Z',trim,ink,.027);
      ctx.restore();
    }
    path(ctx,'M1.1 -.34H1.39L1.46 -.25V.25L1.39 .34H1.1Z',ink);
    path(ctx,'M1.22 -.27H1.35L1.39 -.21V.21L1.35 .27H1.22Z','#1bb0e9');
    path(ctx,'M1.32 -.2V.2',null,'#ecffff',.056);
    ctx.restore();

    if(age>=.51 && age<.86) {
      const pulse=(age-.51)/.35;
      ctx.save();
      ctx.globalAlpha=Math.sin(pi*Math.sqrt(pulse))*(1-pulse);
      rail(1.51+.56*pulse,-Combat.shieldHalfArc,Combat.shieldHalfArc,.058,'#9affff');
      // Light walks from the two rear clasps to the central lock.
      for(const sign of [-1,1]) {
        ctx.save();
        ctx.scale(1,sign);
        ctx.rotate(Combat.shieldHalfArc*(1-phaseAt(pulse,0,.73)));
        glow(ctx,1.48,0,.74,'#57edffff');
        path(ctx,'M1.11 0L1.47 -.08L1.54 -.37L1.6 -.07L2.05 0L1.6 .07L1.54 .37L1.47 .08Z','#fff');
        ctx.restore();
      }
      ctx.restore();
    }
    if (flash>0) {
      ctx.rotate(shield.impact);
      ctx.globalAlpha=flash;
      glow(ctx,1.51,0,.58,'#49f5ffed');
      path(ctx,'M1.06 0L1.47 -.08L1.54 -.46L1.61 -.08L1.97 0L1.61 .08L1.54 .46L1.47 .08Z','#f5ffff');
    }
    ctx.restore();
  }
  function parryZone(f) {
    const r=Combat.parryRadius;
    const progress=limit(1-f.windup.left/f.windup.duration,0,1);
    ctx.save();
    ctx.translate(f.x,f.y);
    ctx.rotate(f.windup.angle);
    const field=ctx.createRadialGradient(0,0,.5,0,0,r);
    field.addColorStop(0,'#42dcff04');
    field.addColorStop(.87,'#42dcff10');
    field.addColorStop(1,'#44eaff36');
    ctx.beginPath();
    ctx.arc(0,0,r,-pi/2,pi/2);
    ctx.closePath();
    ctx.fillStyle=field;
    ctx.fill();
    ctx.lineWidth=.018;
    ctx.strokeStyle='#76dfff80';
    ctx.stroke();
    // Fill the two halves of the rim towards the aim point as the slash nears.
    for (const sign of [-1,1]) {
      ctx.save();
      ctx.scale(1,sign);
      ctx.beginPath();
      ctx.arc(0,0,r,(1-progress)*pi/2,pi/2);
      ctx.lineWidth=.043;
      ctx.strokeStyle='#a6f8ff';
      ctx.stroke();
      for (let i=1;i<=6;i++) {
        ctx.rotate(pi/12);
        ctx.fillStyle=i===6 ? '#ecffff' : '#66d6f4';
        ctx.fillRect(r-.105,-.012,.105,.024);
      }
      ctx.restore();
    }
    ctx.translate(r,0);
    path(ctx,'M-.19 -.12L.04 0L-.19 .12L-.12 0Z','#ecffff','#36cbf1',.016);
    ctx.restore();
  }
  function robotGear(f,m) {
    const target=m.fighters[1-f.side];
    const aim=Combat.direction(f,target);
    const dash=f.charge;
    const volley=f.salvo && !dash && !Combat.hidden(target) && !f.stun && !f.push && !m.combo;
    if (dash) {
      ctx.save();
      ctx.rotate(dash.angle);
      ctx.scale(1+.14*Math.sin(m.time*64),1);
      path(ctx,'M-.74 -.39L-2.5 -.32L-1.76 -.16L-4 0L-1.75 .18L-2.57 .33L-.74 .39Z','#29d7ffb0');
      path(ctx,'M-.86 -.17L-2.74 0L-.86 .17Z','#e1ffff');
      ctx.restore();
    }
    const lifting=Combat.podsScheduled(f) && !f.windup && !dash && !f.attack && !Combat.hidden(target) &&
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
    const age=f.parry ? m.time-f.parry.time : Infinity;
    if (age < .32) {
      const p=age/.32;
      const sweep=1-(1-Math.min(1,p/.42))**3;
      const t=limit((p-.42)/.58,0,1);
      const settle=t*t*(3-2*t);
      const delta=f.parry.angle-f.parry.guardAngle;
      ctx.rotate(f.parry.guardAngle+(1-settle)*Math.atan2(Math.sin(delta),Math.cos(delta)));
      const x=1.05+(f.shield ? .69 : .22)*settle, y=.06+1.07*settle;
      const length=2.55+Math.max(0,f.parry.reach/Combat.radius-3.6)*(1-settle);
      const angle=(-.14+1.04*sweep)*(1-settle)-1.5*settle;
      ctx.save();
      ctx.translate(x,y);
      ctx.globalAlpha*=(1-settle);
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.arc(0,0,length,-1.34,angle);
      ctx.fillStyle='#48edff45';
      ctx.fill();
      ctx.lineWidth=.095;
      ctx.strokeStyle='#ccffff';
      ctx.stroke();
      ctx.restore();
      Art.alloy(ctx,x,y,angle,length);
      glow(ctx,x+length*Math.cos(angle),y+length*Math.sin(angle),.6,'#afffffef');
    } else if (strike) {
      const arc=limit(strike.age/.106,0,1);
      const retract=limit((strike.age-.106)/.134,0,1);
      const angle=strike.angle+(arc*2-1)*Combat.halfArc;
      ctx.rotate(angle);
      Art.alloy(ctx,.92,0,-.83*retract,5.08-3.14*retract);
    } else if (f.charge) {
      ctx.rotate(f.charge.angle);
      Art.alloy(ctx,.55,-.68,-Combat.halfArc,2.32);
    } else if (Combat.guarding(f)) {
      const elapsed=f.windup.duration-f.windup.left;
      ctx.rotate(f.windup.angle);
      const x=f.shield ? 1.74 : 1.27;
      const angle=-.94-.53*limit(elapsed/.12,0,1)-.08*Math.sin(pi*elapsed/f.windup.duration);
      Art.alloy(ctx,x,1.13,angle,2.55);
      glow(ctx,x+2.55*Math.cos(angle),1.13+2.55*Math.sin(angle),.33,'#7cffffae');
    } else if (!f.salvo && !f.shield) {
      if (Combat.hidden(m.fighters[1-f.side]) ? f.dx<0 : m.fighters[1-f.side].x<f.x) ctx.scale(-1,1);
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
  function knightRange(f,m) {
    const k=f.knight;
    ctx.save();
    ctx.translate(f.x,f.y);
    ctx.rotate(k.angle);
    if (k.followup==='crescent') {
      const fraction=k.ticks/Combat.knightPrepTicks;
      ctx.translate(.76,0);
      ctx.scale(.4+.6*fraction,.26+.74*fraction);
      ctx.globalAlpha=.3+.7*fraction;
      projectile({type:'crescent',x:0,y:0,angle:0});
    } else if (k.mode==='windup') {
      const fraction=k.ticks/Combat.knightPrepTicks;
      const depth=Combat.cleaveDepth;
      ctx.translate(Combat.cleaveTravel(m,f,k.angle),0);
      ctx.fillStyle='#ed123225';
      ctx.fillRect(0,-1.5,depth,3);
      ctx.fillStyle='#ff34543d';
      ctx.fillRect(0,-1.5,depth*fraction,3);
      ctx.lineWidth=.028;
      ctx.strokeStyle='#ff5c75';
      ctx.strokeRect(0,-1.5,depth,3);
      ctx.fillStyle='#fff4d6';
      ctx.fillRect(depth*fraction,-1.5,.035,3);
    } else if (k.mode==='storm') {
      ctx.scale(Combat.stormRadius/1.5,Combat.stormRadius/1.5);
      oval(ctx,0,0,1.5,1.5,'#dc103732','#ff637884',.025);
      ctx.rotate(k.ticks*2*pi/24);
      for (let i=0;i<2;i++) {
        ctx.rotate(pi);
        path(ctx,'M1.5 0A1.5 1.5 0 0 0 -1.5 0Q-1.25 -1.1 0 -1.1Q.96 -1.1 1.27 0Z','#e8103baf');
        path(ctx,'M1.5 0A1.5 1.5 0 0 0 0 -1.5Q1.15 -1.32 1.4 0Z','#fff6ef');
      }
    } else {
      path(ctx,'M-.15 -.36L-1.83 0L-.15 .36Z','#da153caa');
    }
    ctx.restore();
  }
  function knightBlade(f,flip) {
    const k=f.knight,a=f.attack;
    ctx.save();
    if (k?.mode==='storm') {
      Art.greatsword(ctx,0,0,k.angle+k.ticks*2*pi/24,Combat.stormRadius/Combat.radius);
    } else if (a) {
      const cleave=a.type==='cleave';
      const recovery=limit((a.age-.105)/.14,0,1);
      ctx.rotate(a.angle);
      if (cleave) {
        ctx.save();
        ctx.scale(Combat.cleaveDepth/Combat.radius/2,1/Combat.radius);
        ctx.globalAlpha=1-a.age/a.duration;
        path(ctx,'M.1 -1.45Q1.95 -.52 2 1.5Q1.44 -.34 .1 -1.45Z','#ff3655');
        path(ctx,'M.1 -1.45Q1.95 -.52 2 1.5Q1.77 -.47 .1 -1.45Z','#fff');
        ctx.restore();
      }
      ctx.rotate(swing(a.age)*(cleave ? .66 : 1));
      const extended=(cleave ? Combat.cleaveDepth : Combat.lastSwordReach)/Combat.radius-.94;
      Art.greatsword(ctx,.94,0,-recovery*2.15,extended+(2.18-extended)*recovery);
    } else if (k) {
      ctx.rotate(k.angle);
      const raise=k.mode==='windup' ? Math.min(1,1.75*k.ticks/Combat.knightPrepTicks) : 0;
      Art.greatsword(ctx,.87,-.42,-.17-raise*1.17,2.3);
    } else {
      ctx.scale(flip?-1:1,1);
      Art.greatsword(ctx,.94,.56,-.91,2.44);
    }
    ctx.restore();
  }
  function drawDoor(f,d,time) {
    const t=palette.door, state=f.inside, current=state?.current===d;
    const spent=state?.visited?.has(d), age=time-d.placed;
    const remaining=Math.max(0,Combat.doorDelay-age,(d.reopenAt ?? 0)-time);
    const ready=remaining<=1e-9;
    const w=Combat.doorWidth, h=Combat.doorHeight;
    const trim=ready ? t.frame : '#8f88a3';
    ctx.save();
    ctx.translate(d.x,d.y);
    ctx.globalAlpha=current ? 1 : spent ? .3 : ready ? .9 : .62;
    const rise=current ? 1 : limit(age/.17,.01,1);
    ctx.translate(0,h/2*(1-rise));
    ctx.scale(1,rise);
    ctx.fillStyle='#0f0e1e';
    ctx.fillRect(-w/2,-h/2,w,h);
    ctx.fillStyle=spent && !current ? '#46405a' : t.low;
    ctx.fillRect(-w/2+.05,-.69,w-.1,1.38);
    ctx.strokeStyle=t.light;
    ctx.lineWidth=.014;
    ctx.strokeRect(-w/2+.11,-.59,w-.22,.52);
    ctx.strokeRect(-w/2+.11,.19,w-.22,.38);
    oval(ctx,w/2-.1,.063,.047,.047,'#e7bd72','#302237',.016);
    ctx.strokeStyle=current ? '#b2ff61' : trim;
    ctx.lineWidth=current ? .055 : .031;
    ctx.strokeRect(-w/2,-h/2,w,h);
    if (!ready && !current) {
      ctx.fillStyle=t.light;
      ctx.fillRect(-w/2,.78,w*(1-remaining/Combat.doorDelay),.036);
    }
    ctx.restore();
  }
  function doorField(f,time) {
    for (const d of f.doors) if (d!==f.inside?.current) drawDoor(f,d,time);
    if (f.inside) drawDoor(f,f.inside.current,time);
    else if (!f.cane && !f.stun && !f.push) {
      ctx.save();
      ctx.translate(f.x,f.y);
      ctx.rotate(Combat.facing(f));
      ctx.fillStyle='#a6dcff12';
      ctx.strokeStyle='#b8deff80';
      ctx.lineWidth=.02;
      ctx.setLineDash([.11,.09]);
      ctx.fillRect(0,-Combat.caneWidth/2,Combat.caneLength,Combat.caneWidth);
      ctx.strokeRect(0,-Combat.caneWidth/2,Combat.caneLength,Combat.caneWidth);
      ctx.restore();
    }
  }
  function caneThrust(attack) {
    const p=limit(attack.age/attack.duration,0,1);
    const reach=p<.26 ? 1-(1-p/.26)**3 : p<.43 ? 1 : .5+.5*Math.cos(pi*(p-.43)/.57);
    const grip=.46+.23*reach, tip=1.02+(Combat.caneLength-1.02)*reach;
    ctx.save();
    ctx.scale(1/Combat.radius,1/Combat.radius);
    ctx.rotate(attack.angle);
    ctx.rotate((1-reach)*(p<.26 ? -.28 : .55));
    if (reach>.2) {
      ctx.save();
      ctx.globalAlpha*=reach;
      for (const sign of [-1,1]) {
        ctx.scale(1,sign);
        path(ctx,`M${tip-.1} .09L${tip-1.2} .15L${tip-.33} .16Z`,'#e2f9ffdc');
        path(ctx,`M${tip-.45} .23l-1.2 .06l.94 -.012Z`,'#9fdfffaa');
      }
      glow(ctx,tip,0,.32,'#bdefffdb');
      ctx.restore();
    }
    ctx.scale(.66,.66);
    Art.cane(ctx,grip/.66,0,0,(tip-grip)/.66);
    ctx.restore();
  }
  function horrorLight(m) {
    let alpha=0;
    for(const f of m.fighters) if(f.kind==='horrorMan'){
      const a=m.time-f.darkAt,d=Combat.flickerDuration;
      if(a<d) alpha=Math.max(alpha,.68*Math.sin(3*pi*a/d)**2);
      else if(a<d+1-1e-9) alpha=1;
      else if(a<d+1.18) alpha=Math.max(alpha,.82*limit((d+1.18-a)/.18,0,1));
    }
    if(alpha && !m.over) {
      ctx.save();ctx.resetTransform();ctx.fillStyle='#000';ctx.globalAlpha=alpha;
      ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();
      edgeCtx.clearRect(0,0,2,10);
    }
  }
  function roots(f,time) {
    const age=time-f.changeAt;
    const growth=1-Math.max(0,1-age/.78)**3;
    ctx.save();ctx.translate(f.x,f.y);ctx.lineCap='round';
    for(let i=-3;i<=3;i++){
      const dx=limit(5+i*1.56+.31*Math.sin(i*14),.1,9.9)-f.x;
      const p=limit(.06+growth*1.24-.07*Math.abs(i),.04,1);
      const point=u=>({
        x:dx*u**1.6+Math.sin(u*pi)*(.24*Math.sin(u*15+i*7+time*1.5)+i*.18),
        y:-(f.y+.12)*u
      });
      let last=point(0);
      ctx.strokeStyle='#000';
      for(let j=1;j<=22;j++){
        const u=p*j/22,q=point(u);
        ctx.lineWidth=(.23-.17*u)*(1-.1*Math.abs(i));
        ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(q.x,q.y);ctx.stroke();
        if(j===7 || j===14 || j===18) {
          const side=(i+j)%2 ? 1 : -1;
          ctx.beginPath();ctx.moveTo(q.x,q.y);
          ctx.quadraticCurveTo(q.x+side*.61*p,q.y-.21*p,q.x+side*.82*p,q.y-.85*p);
          ctx.quadraticCurveTo(q.x+side*.48*p,q.y-.08*p,q.x,q.y+.06);
          ctx.fillStyle='#000';ctx.fill();
        }
        last=q;
      }
    }
    ctx.restore();
  }
  function fearEyes(f,time,opening) {
    for(const e of f.eyes){
      const a=time-e.at;
      const blink=1-.95*Math.max(0,Math.cos(2.5*a+e.x*8))**50;
      ctx.save();ctx.translate(e.x+Math.sign(e.x)*opening*.88,e.y);
      ctx.scale(1+.38*Math.exp(-8*a),blink*limit(a*8,.06,1));
      path(ctx,'M-.235 0Q0 -.295 .235 0Q0 .295 -.235 0Z','#fffde6','#05040a',.045);
      oval(ctx,.039*Math.sin(a*3),0,.073,.136,'#05040a');
      oval(ctx,-.03,-.054,.024,.024,'#fff');
      ctx.restore();
    }
  }
  function crushSpray(e) {
    const p=e.age/e.life;
    const strength=Math.min(1,e.amount/400);
    const count=Math.round(6+strength*35);
    ctx.save();
    ctx.translate(e.x,e.y);
    ctx.rotate(e.angle);
    ctx.translate(-.38,0);
    if(e.execute && p<.32){
      ctx.save();
      ctx.globalAlpha=1-p/.32;
      ctx.scale(1-p*2.6,1);
      path(ctx,'M-.14 -.8Q.55 -1 .84 -.4L.25 -.55L.7 -.26L.25 -.31L.76 .04L.2 -.03L.71 .32L.24 .2Q.64 .67 -.14 .73Z','#000');
      ctx.restore();
    }
    // Stable trajectories, aimed away from the wall. No per-frame random jitter.
    for(let i=0;i<count;i++){
      const u=(i*.618034+.13)%1,v=(i*.38197+i*i*.037)%1;
      const t=limit((p-.07*v)/(.66+.26*u),0,1);
      if(t<=0 || t>=1) continue;
      const a=(u-.5)*2.72;
      const travel=(.54+1.96*strength)*(.43+.68*v)*t*(2-t);
      ctx.save();
      ctx.translate(Math.cos(a)*travel,Math.sin(a)*travel+.32*Math.sin(i*5));
      ctx.rotate(-e.angle);
      ctx.translate(0,.5*t*t);
      ctx.rotate(a+e.angle);
      ctx.globalAlpha=1-t*t;
      const r=(.018+.046*v+.027*strength)*(1-.6*t);
      oval(ctx,0,0,r*(3.3-2.25*t),r,i%3?'#f52641':'#980c28');
      ctx.restore();
    }
    ctx.restore();
  }
  function pressure(f,time) {
    const p=limit(time-f.claw.at,0,1);
    return (.22+.04*f.eyes.length)*Math.min(1,p*5)*(.55+.45*p*p);
  }
  function wallHand(f,time) {
    const a=time-f.claw.at,close=1-Math.max(0,1-a*4)**3;
    const s=pressure(f,time);
    ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.claw.angle);
    ctx.translate(-.5,0);ctx.scale(close*(1-s*.83),1+s*.42);
    ctx.fillStyle='#000';
    path(ctx,'M-.18 -.85Q.31 -.95 .72 -.51L.31 -.24L.26 .32L.64 .54Q.18 .88 -.18 .73Z','#000');
    for(let i=0;i<4;i++){
      ctx.save();ctx.translate(0,-.49+i*.235);
      ctx.rotate((i-2)*(.37-.27*close));
      ctx.scale(1.1+.15*Math.sin(i*1.3),1);
      path(ctx,'M0 -.12Q.56 -.18 .89 -.07L1.04 .08L.95 .23L.83 .055Q.44 .02 0 .113Z','#000');
      ctx.restore();
    }
    path(ctx,'M-.05 .39Q.76 .82 .93 .38Q.73 .24 .51 .36L.09 .14Z','#000');
    ctx.restore();
  }
  function shovelAngle(age) {
    return .08+1.24*(1-(1-limit(age/.115,0,1))**3);
  }
  function hunterTool(f,time,flip,down) {
    const a=f.attack;
    ctx.save();
    if(f.dig) {
      ctx.scale(f.digSide,1);
      Art.shovel(ctx,.92-.27*down,.35-.49*down,-1.14+1.87*down,2.08-.66*down,f.empowered,time);
    } else if(a?.type==='shovel') {
      const settle=phaseAt(a.age,.12,.22);
      ctx.rotate(a.angle);
      ctx.scale(1,Math.cos(a.angle)<0 ? -1 : 1);
      ctx.rotate(shovelAngle(a.age)-.85*settle);
      Art.shovel(ctx,.95,0,-1.26*settle,3.08-1.05*settle,a.empowered,time);
    } else {
      ctx.scale(flip ? -1 : 1,1);
      Art.shovel(ctx,1.01,.5,-.94+.055*Math.sin(time*4),2.07,f.empowered,time);
    }
    ctx.restore();
  }
  function digSite(f) {
    ctx.save();
    ctx.translate(f.x+.76*f.digSide,f.y+.41);
    const r=.17+.36*phaseAt(1-f.dig,.13,.73);
    oval(ctx,0,0,r,.19,'#291c19','#a86c41',.046);
    oval(ctx,0,.024,r*.84,.117,'#0a0a15');
    for(let i=0;i<7;i++) {
      const a=pi*i/6;
      oval(ctx,r*Math.cos(a),.17*Math.sin(a),.065+.027*(i%3),.062,i%2?'#8c5735':'#cf9351');
    }
    if(f.dig<.35) glow(ctx,0,0,.61*(1-f.dig/.35),'#ffc63cdb');
    ctx.restore();
  }
  // Cumulative treasure remains visible after the gold Knowledge charge is spent.
  const treasureColors=[
    null,
    {base:'#08c791',edge:'#4affbb',light:'#d4fff0'},
    {base:'#186dff',edge:'#4acbff',light:'#dcfaff'},
    {base:'#8a35ff',edge:'#d28aff',light:'#fff0ff'},
    {base:'#f21848',edge:'#ff663e',light:'#ffeb88'}
  ];
  function relicWings(tier,colors,beat) {
    const {base,edge,light}=colors;
    for(const side of [-1,1]) {
      ctx.save();
      ctx.scale(side,1);
      ctx.translate(.34,.26);
      const span=tier===4 ? 1.09 : .87;
      ctx.scale(span,span);
      ctx.rotate(-.08*beat);
      for(let i=0;i<3;i++) {
        ctx.save();
        ctx.rotate(.48*i);
        const length=1-i*.19;
        ctx.scale(length,length);
        path(ctx,'M0 0Q.34 -.36 1.04 -1.06Q.96 -.24 .28 .04L0 .17Z',base+'b8');
        path(ctx,'M.07 0Q.53 -.3 1.04 -1.06Q.88 -.37 .07 0Z',edge);
        path(ctx,'M.34 -.19Q.76 -.56 1.04 -1.06Q.86 -.52 .34 -.19Z',light);
        ctx.restore();
      }
      ctx.restore();
    }
  }
  function treasureAura(f,m,tier) {
    const colors=treasureColors[tier], {base,edge,light}=colors;
    const time=m.time, beat=Math.sin(time*4.5);
    const upgrade=m.fx.find(e=>e.type==='treasure' && e.side===f.side && e.tierUp);
    const flash=upgrade ? 1-phaseAt(upgrade.age,0,.62) : 0;
    const r=.83+.075*tier+.04*beat;
    ctx.save();
    ctx.translate(f.x,f.y);
    glow(ctx,0,0,r*1.53+flash*.55,base+'da');
    if(flash>0) {
      ctx.save();
      ctx.globalAlpha=flash;
      const wave=r+.92*(1-flash);
      oval(ctx,0,0,wave,wave,null,light,.08*flash);
      ctx.restore();
    }
    if(tier>=3) relicWings(tier,colors,beat);
    // Rising flecks use simulation time, so pausing also freezes the aura.
    ctx.save();
    for(let i=0;i<5+2*tier;i++){
      const p=(time*.91+i*.382)%1;
      const x=(i%2 ? -1 : 1)*(.52+.38*Math.sin(i*7.3+p*2)**2);
      const y=.86-1.97*p;
      ctx.globalAlpha=Math.sin(p*pi);
      ctx.fillStyle=i%3 ? edge : light;
      ctx.fillRect(x,y,.034,.05+.095*(i%4)/3);
    }
    ctx.restore();
    for(let i=0;i<=tier;i++) {
      const a=i*2*pi/(tier+1)+time*(1.28+.16*tier);
      ctx.save();
      // Let the gems fade behind the health bar and crown.
      ctx.globalAlpha=.12+.88*phaseAt(Math.sin(a),-.94,.32);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.arc(0,0,r,0,-1.04,true);
      ctx.quadraticCurveTo(r,-r*.58,r+.074,0);
      ctx.fillStyle=edge+'b0';
      ctx.fill();
      ctx.translate(r,0);
      ctx.rotate(-a);
      path(ctx,'M0 -.16L.102 0L0 .16L-.102 0Z',edge,base,.031);
      path(ctx,'M0 -.16L0 .16L-.102 0Z',light);
      ctx.restore();
    }
    if(tier===4) {
      ctx.translate(0,-1.29+.042*beat);
      glow(ctx,0,0,.53,'#ff772ba8');
      path(ctx,'M-.26 .13L-.37 -.14L-.15 -.045L0 -.25L.15 -.045L.37 -.14L.26 .13Z','#ffac24','#fff5a5',.034);
      path(ctx,'M-.26 .07H.26V.13H-.26Z',light);
      path(ctx,'M0 -.12L.069 -.02L0 .06L-.069 -.02Z','#c61244');
    }
    ctx.restore();
  }
  function gildedAura(f,time,tier) {
    ctx.save();
    ctx.translate(f.x,f.y);
    const pulse=.5+.5*Math.cos(time*9);
    glow(ctx,0,0,1.19+.27*pulse,tier ? '#ff8b0a5c' : '#ff8b0ab8');
    ctx.rotate(time*.97);
    for(let i=0;i<4;i++){
      ctx.rotate(pi/2);
      ctx.beginPath();
      ctx.arc(0,0,.74+.046*pulse,.14,pi/2-.14);
      ctx.lineWidth=.034;
      ctx.strokeStyle='#ffd668';
      ctx.stroke();
      path(ctx,'M.56 0L.76 -.074L.96 0L.76 .074Z','#ffed95');
    }
    ctx.rotate(-time*.97);
    for(let i=0;i<9;i++) {
      const t=(time*1.64+i*.381)%1;
      const x=.85*Math.cos(i*2.37+t*.56),y=.65-1.94*t;
      ctx.globalAlpha=Math.sin(t*pi);
      ctx.fillStyle=i%3 ? '#ffd453' : '#fffad3';
      ctx.fillRect(x,y,.037,.044+.1*t);
    }
    ctx.restore();
  }
  function empowerBurst(e,f) {
    const p=e.age/e.life;
    const open=1-(1-limit(p/.48,0,1))**3;
    const fade=1-phaseAt(p,.34,.66);
    ctx.save();
    ctx.translate(f.x,f.y);
    ctx.globalAlpha=fade;
    glow(ctx,0,0,1.4+1.2*open,'#ffb527cb');
    ctx.rotate((1-open)*-1.08+p*.4);
    const size=.54+.91*open+.28*p;
    ctx.scale(size,size);
    oval(ctx,0,0,.92,.92,null,'#ffc347aa',.029);
    oval(ctx,0,0,1,1,null,'#fff49e',.016);
    for(let i=0;i<32;i++) {
      ctx.rotate(pi/16);
      if(i%4) {
        ctx.fillStyle='#ffd365';
        ctx.fillRect(.94,-.012,i%2 ? .101 : .18,.024);
      } else {
        ctx.save();
        if(i%8) ctx.scale(.77,.77);
        path(ctx,'M.34 0L.84 -.116L1.56 0L.84 .116Z','#faba35');
        path(ctx,'M.34 0L.84 -.116L1.56 0Z','#fffbd5');
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function relicImpact(e) {
    const p=e.age/e.life, out=1-(1-p)**3;
    const flash=(1-limit(p/.41,0,1))**2;
    ctx.save();
    ctx.translate(e.x,e.y);ctx.rotate(e.angle);
    const size=1+.32*e.power;
    ctx.scale(size,size);
    if(flash>0) {
      ctx.globalAlpha=flash;
      glow(ctx,0,0,1.62,'#ff9e16ef');
      path(ctx,'M-.69 0L-.22 -.15L-.45 -.76L.016 -.27L.53 -1.22L.31 -.28L1.2 -.55L.46 -.09L2.24 0L.34 .13L.89 .63L.16 .34L.08 1.08L-.14 .22Z','#ffaf24');
      path(ctx,'M-.8 0L-.1 -.11L.4 -.92L.21 -.11L1.84 0L.12 .12L.1 .83L-.08 .13Z','#fffbd4');
    }
    for(let i=0;i<22;i++) {
      ctx.save();
      const seed=Math.sin(i*71.31);
      ctx.rotate(i*2.4);
      ctx.globalAlpha=(1-p)**1.5;
      ctx.translate(.26+out*(1.05+seed*.64),0);
      ctx.scale((1-.68*p)*(.73+.31*seed),1-p);
      path(ctx,'M0 0L.2 -.042L.93 0L.22 .064Z',i%3 ? '#ffb228' : '#fff4a6');
      if(i%2) {
        ctx.translate(.22,.095);ctx.rotate(5*p+seed);
        path(ctx,'M-.14 0L.024 -.075L.14 0L0 .076Z','#fffdd0');
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function shovelSwing(e,p) {
    ctx.rotate(e.angle);
    ctx.scale(1,Math.cos(e.angle)<0 ? -1 : 1);
    const sweep=shovelAngle(e.age);
    const start=-1.54+(sweep+1.54)*p*p;
    const bright=e.empowered;
    ctx.globalAlpha=(1-p)**1.25;
    const bands=bright
      ? [[2.32+.35*p,.047,'#ffcc71'],[2.15,1.17,'#ff751595'],[2.11,.71,'#ffab20'],[2.08,.255,'#fff68f'],[2.05,.107,'#fffff2'],[1.62,.073,'#ffe473']]
      : [[2,.38,'#84caef7a'],[2,.087,'#d6f7ff'],[1.64,.038,'#8fd6ff']];
    for(const [r,w,color] of bands){
      ctx.beginPath();ctx.arc(0,0,r,start,sweep);
      for(let i=14;i>=0;i--) {
        const u=i/14,a=start+u*(sweep-start),d=r-w*u;
        ctx.lineTo(d*Math.cos(a),d*Math.sin(a));
      }
      ctx.fillStyle=color;ctx.fill();
    }
    if(bright) {
      glow(ctx,2*Math.cos(sweep),2*Math.sin(sweep),.83,'#fff9a7f5');
      for(let i=0;i<15;i++){
        ctx.save();ctx.rotate(sweep-(sweep-start)*i/15);
        ctx.translate(2.19+.82*p+.16*Math.cos(i*4),0);
        ctx.rotate(p*3+i*.57);
        path(ctx,'M-.17 0L-.045 -.047L0 -.15L.044 -.046L.17 0L.044 .046L0 .15L-.045 .047Z',i%2?'#ffba37':'#fff5ab');
        ctx.restore();
      }
    }
  }
  function digDebris(e,p) {
    const fly=1-(1-p)**3;
    ctx.save();
    ctx.translate(e.x,e.y);
    ctx.globalAlpha=limit((1-p)*3,0,1);
    for(let i=0;i<8;i++){
      ctx.save();
      ctx.translate(e.sign*fly*(.15+.68*Math.cos(2.2*i)),p*(p-1)*(1.6+i*.25));
      ctx.rotate(7*p+i);
      ctx.scale(1-p,1-p);
      path(ctx,'M-.09 0L-.03 -.08L.08 -.04L.06 .06L-.04 .05Z',i%2?'#dc9e58':'#875033');
      ctx.restore();
    }
    ctx.restore();
  }
  function showFind(e) {
    const p=e.age/e.life;
    const rise=1-(1-limit(p/.32,0,1))**3;
    const pop=Math.sin(pi*limit(p/.24,0,1));
    const x=limit(e.x+.76*e.sign,1.35,8.65);
    const y=limit(e.y+.41+(e.y<2.9 ? 1.09 : -1.87)*rise-.14*pop-.22*p,.89,9.12);
    const color=e.item.color;
    ctx.save();
    ctx.globalAlpha=limit((1-p)*4,0,1);
    ctx.translate(x-.59-.07*pop,y);
    const scale=.26+.74*rise+.32*pop;
    ctx.scale(scale,scale);
    glow(ctx,0,0,1.06,color+'94');
    for(let i=0;i<7;i++) {
      ctx.save();
      ctx.rotate(i*2*pi/7+p*.73);
      ctx.translate(.62+.12*Math.sin(i+p*8),0);
      const r=.7+.45*Math.cos(i*4+p*15);
      ctx.scale(r,r);
      path(ctx,'M-.12 0L-.02 -.025L0 -.08L.02 -.025L.12 0L.02 .025L0 .08L-.02 .025Z',i%2 ? '#fff' : color);
      ctx.restore();
    }
    Art.excavationItem(ctx,e.item.kind,p);
    ctx.resetTransform();
    ctx.globalAlpha*=phaseAt(p,0,.1);
    textAt('+'+e.gain,x+.58+.07*pop,y,.57+.09*pop,color);
    ctx.restore();
  }
  function character(f, m) {
    if(f.inbound) return;
    if (!f.hp) return;
    if (f.inside) return;
    ctx.save();
    ctx.translate(f.x,f.y);
    if(f.rooted) commando.immobilized(f.rooted);
    if(f.smoke) {
      cloud(m.time,1.6,f.side);
      if (!f.used) oval(ctx,0,0,Combat.mistRadius,Combat.mistRadius,'#cfdeef12','#cfdeef63',.016);
    }
    ctx.scale(Combat.radius,Combat.radius);
    ctx.globalAlpha=f.smoke ? .19 : 1;
    if (f.kind==='doorMan') {
      const p=limit((m.time-f.exitAt)/.18,0,1);
      ctx.globalAlpha=p;
      ctx.scale(.3+.7*p,.6+.4*p);
    }
    const joe = f.kind === 'majorJoe';
    const aim = joe ? joeAim(f,m) : 0;
    const opponent = m.fighters[1-f.side];
    const flip = f.shield ? Math.cos(f.shield.angle)<0 : f.dig ? f.digSide<0 :
      (f.kind==='commando' || f.kind==='robot333' || f.kind==='lastKnight' || f.kind==='treasureHunter') && !Combat.hidden(opponent) ? opponent.x<f.x : joe ? Math.cos(aim)<0 : f.dx<0;
    if (f.kind==='robot333') robotGear(f,m);
    if(f.claw){
      const s=pressure(f,m.time);
      ctx.rotate(f.claw.angle);
      ctx.translate(-s,0);ctx.scale(1-s,1+s*.42);
      ctx.rotate(-f.claw.angle);
    }
    const age=m.time-f.changeAt;
    const opening=f.changed ? 1-.93*Math.exp(-14*age)+.22*Math.sin(age*16)*Math.exp(-4*age) : 0;
    if(f.kind==='horrorMan'){
      const breath=.035*Math.sin(m.time*4);
      ctx.scale(1-breath,1+breath+opening*.15);
    }
    if(f.kind==='gww') windPose(f,opponent);
    let down=0;
    if(f.dig) {
      // Three scoops, with soil released at 0.20, 0.52 and 0.84 seconds.
      const beat=(1-f.dig)%.32;
      down=phaseAt(beat,.085,.115)*(1-phaseAt(beat,.21,.11));
      ctx.translate(.095*f.digSide*down,.11*down);
      ctx.rotate(.13*down*f.digSide);
      ctx.scale(1+.06*down,1-.09*down);
    }
    if(f.kind==='commando' && f.attack?.rapid && !f.claw && !f.radio) commando.brace(f.attack);
    body(ctx,f.kind,f.side,m.time,f.kind==='gww' ? false : flip,f.flash/.12,opening,f.fogDensity);
    if(f.kind!=='gww') wounds(ctx, f.wounds, m.time);
    if(f.kind==='commando') commando.gear(f,opponent,flip);
    else if(f.kind==='treasureHunter') hunterTool(f,m.time,flip,down);
    else if(f.kind==='doorMan') {
      if (f.attack?.type==='cane') caneThrust(f.attack);
      else {
        ctx.save();
        ctx.scale(flip ? -1 : 1,1);
        Art.cane(ctx,1.02,.14,1.32+.05*Math.sin(m.time*6),.98);
        ctx.restore();
      }
    } else if(f.kind==='samurai') {
      blade(f,m);
    } else if (f.kind==='lastKnight') {
      knightBlade(f,flip);
    } else if (joe) {
      if (Combat.hidden(m.fighters[1-f.side])) rifle(ctx,aim);
      else joeWeapon(f, aim);
    } else if (f.kind==='robot333') {
      ctx.save();
      robotBlade(f,m);
      ctx.restore();
    }
    if(f.eyes.length) fearEyes(f,m.time,opening);
    status(f,m.time);
    ctx.restore();
  }
  function mistFinish(e,p) {
    ctx.rotate(e.angle);
    const sweep=finishingAngle(e.age);
    const fade=(1-p)**1.45;
    const start=-1.67+(sweep+1.67)*phaseAt(p,.18,1);
    // The tip traces a broad sickle, leaving progressively finer edges behind it.
    function edgeBand(r,width,color) {
      ctx.beginPath();
      ctx.arc(0,0,r,start,sweep);
      for(let j=24;j>=0;j--) {
        const u=j/24, a=start+(sweep-start)*u;
        const d=r-width*Math.sin(pi*u)*(.32+1.26*u);
        ctx.lineTo(d*Math.cos(a),d*Math.sin(a));
      }
      ctx.fillStyle=color;
      ctx.fill();
    }
    ctx.globalAlpha=fade;
    edgeBand(3.18+.22*p,.055,'#b5e8ff');
    edgeBand(3.05,1.37,'#459bd062');
    edgeBand(3.05,.66,'#93dfffbc');
    edgeBand(3.05,.32,'#ffffff');
    edgeBand(2.45,.084,'#ebfbff');
    // Split the fog across the actual contact point as the opponent is launched.
    ctx.translate(e.reach,0);
    ctx.rotate(1.04);
    const split=1-(1-p)**3;
    for(const sign of [-1,1]) {
      ctx.save();
      ctx.scale(sign,sign);
      for(let i=0;i<7;i++) {
        const x=.35+i*.28+split*(.5+.52*Math.cos(i*2.1));
        const y=(.09+split)*(.34+.65*Math.sin(i*2.8));
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(.16*Math.sin(i*2.8));
        ctx.globalAlpha=fade*.24;
        ctx.scale(.63+.46*split,.42+.55*split);
        path(ctx,'M-.78 0Q-.21 -.16 .09 -.13T.87 .03Q.32 -.03 .06 .06T-.78 0Z','#a4d2eb');
        ctx.globalAlpha=fade;
        path(ctx,'M0 0L.32 -.028L.55 -.01Z','#edffff');
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.globalAlpha=fade;
    ctx.scale(1+.28*split,1-p);
    glow(ctx,0,0,.92,'#c1fbffdf');
    path(ctx,'M-3.16 0L0 -.19L3.16 0L0 .19Z','#69deff85');
    path(ctx,'M-3.21 0L-.16 -.069L0 -.58L.08 -.071L3.21 0L.16 .069L0 .58L-.08 .071Z','#fff');
  }
  function slash(e, p) {
    // Follow the blade through its 150-degree sweep, then retract the tail.
    ctx.rotate(e.angle);
    const end = swing(e.age);
    const start = -Combat.halfArc + (end + Combat.halfArc) * p * p;
    const fade = 1 - p * p;
    function crescent(radius, width, alpha) {
      ctx.globalAlpha = fade * alpha;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0,0,radius,start,end);
      for (let i=19;i>=0;i--) {
        const t = i/20, angle = start + t*(end-start);
        const r = radius - width * Math.sin(pi*t) * (.45 + t);
        ctx.lineTo(r*Math.cos(angle),r*Math.sin(angle));
      }
      ctx.closePath();
      ctx.fill();
    }
    const reach=e.reach ?? 3;
    crescent(reach-.04,.49,.16);
    crescent(reach-.04,.145,1);
    crescent(reach-.32,.038,.68);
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
  const windPhase=(f,event,life)=>event?.at==null ? 1 : limit((f.windTime-event.at)/life,0,1);
  function windArc(r,angle,width,color,weight) {
    ctx.beginPath();ctx.arc(0,0,r,angle-width/2,angle+width/2);
    ctx.lineWidth=weight;ctx.strokeStyle=color;ctx.stroke();
  }
  // Gesture coordinates are in body radii. Restore the axes before drawing the cloud.
  function windPose(f,opponent) {
    if(f.claw) return;
    const point=f.points.at(-1);
    const stamp=windPhase(f,point,.32);
    if(stamp<1) {
      const press=.28*Math.cos(stamp*2*pi)*(1-stamp)**2;
      ctx.rotate(point.normal);
      ctx.scale(1-press,1+.68*press);ctx.rotate(-point.normal);
    }
    const charge=(!f.stun && !f.push && !Combat.hidden(opponent)) ? limit(1-f.mist/.38,0,1) : 0;
    const puff=windPhase(f,f.mistPose,.45);
    if(charge || puff<1) {
      const aim=charge ? Combat.direction(f,opponent) : f.mistPose.angle;
      const fire=Math.sin(pi*Math.min(1,puff*2))*(1-puff);
      ctx.rotate(aim);
      ctx.save();
      for(let i=0;i<3;i++) {
        const a=i*2*pi/3+charge*3+puff*3.9;
        const r=charge?2.3-charge*1.25:1+1.13*puff;
        ctx.globalAlpha*=charge || 1-puff;
        windArc(r,a,1.48,'#87cbc9',.074);
        windArc(r+.11,a-.32,.71,'#d5eaff',.032);
        ctx.globalAlpha=1;
      }
      ctx.restore();
      ctx.translate(-fire*.27,0);
      ctx.scale(1-.16*charge+.18*fire,1+.11*charge-.13*fire);
      ctx.rotate(-aim);
    }
    const mirror=windPhase(f,f.mirrorPose,.4);
    if(mirror<1) {
      const draw=Math.sin(2*pi*mirror)*(1-mirror);
      ctx.rotate(f.mirrorPose.angle);
      ctx.translate(.23*draw,0);
      ctx.scale(1+.41*draw,1-.27*draw);
      ctx.rotate(-f.mirrorPose.angle);
    }
  }
  function windField(f,time) {
    ctx.save();ctx.lineCap='round';
    f.points.forEach((b,i)=>{
      if(i%2===0) return;
      const a=f.points[i-1], len=Math.hypot(b.y-a.y,b.x-a.x);
      if(len<1e-6) return;
      const join=windPhase(f,b,.23);
      const snap=b.spent && b.cutAt!=null ? limit((f.windTime-b.cutAt)/.24,0,1) : 1;
      ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(len,0);
      if(b.spent) ctx.setLineDash([.15,.14]);
      ctx.strokeStyle=b.spent?'#52566a':'#9aafc8';ctx.lineWidth=b.spent ? .036 : .09;ctx.stroke();
      ctx.setLineDash([]);
      if(!b.spent || snap<1){
        const start=b.spent?0:len*(1-join)**3;
        for(let j=0;j<len*8;j++){
          const x=(j/8+time*.47)%len;
          if(x<start || (b.spent && x>b.cut*len*(1-snap) && x<len*(b.cut+(1-b.cut)*snap))) continue;
          const phase=j*17.36+time*6;
          const y=.062*Math.sin(phase+x*3);
          const r=.205+.06*Math.cos(phase);
          Art.puff(ctx,j,x,y,r);
          if(j%2===0) Art.puff(ctx,j+2,x,-y,r*.75,.85);
        }
        if(join<1 && !b.spent) {
          const h=(1-join)*.14;
          path(ctx,'M'+(start-.32)+' 0l.35 '+(-h)+' .4 '+h+' -.4 '+h+'Z','#cdffff');
        }
      }
      ctx.restore();
    });
    f.points.forEach((a,i)=>{
      const spent=f.points[i|1]?.spent, u=windPhase(f,a,.43);
      ctx.save();ctx.translate(a.x,a.y);
      if(u<1){
        ctx.save();ctx.globalAlpha=1-u;
        for(let j=-1;j<=1;j+=2) windArc(.24+.59*u,a.normal+j*(.27+u),.86,'#a8efee',.064*(1-u));
        ctx.restore();
        const size=1+.35*Math.sin(u*pi*2)*(1-u);
        ctx.scale(size,size);
      }
      oval(ctx,0,0,.203,.203,'#080916',spent?'#4c5268':'#bdc8e3',.026);
      ctx.fillStyle=spent?'#8990a5':'white';ctx.font='bold .255px Arial';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),0,.012);
      ctx.restore();
    });
    ctx.restore();
  }
  function windImpact(e) {
    const u=e.age/e.life, reach=1-(1-u)**3;
    ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle||0);
    ctx.globalAlpha=(1-u)**1.25;
    if(e.type==='mistBounce'){
      ctx.scale(.45,1);
      windArc(.18+1.5*reach,0,2.7,'#a6c3e8',.11*(1-u));
      windArc(.12+1.14*reach,0,2.3,'#587597',.16*(1-u));
    } else if(e.type==='mirrorBreak'){
      ctx.rotate(-e.angle);
      const s=.9+reach*.57;
      ctx.drawImage(windOutline(e.model),-s,-s,2*s,2*s);
      for(let i=0;i<12;i++){
        ctx.rotate(pi/6);ctx.save();
        ctx.translate(.26+reach*(.54+.39*Math.sin(i*16)),0);ctx.rotate(i+u*4);
        path(ctx,'M-.14 0L.04 -.058L.16 .04Z',i%2?'#b5d4ec':'#f8ffff');ctx.restore();
      }
    } else if(e.type==='threadCut') {
      for(const d of [-1,1]){
        ctx.save();ctx.scale(1,d);ctx.translate(0,.19+.76*reach);
        path(ctx,'M-.12 -.54L.06 -.2L.13 .05L0 .35Z','#c1fcfb');ctx.restore();
      }
    } else {
      const dissolve=e.type==='mistDissolve';
      for(let j=0;j<14;j++){
        ctx.rotate(2*pi/14);
        const r=(dissolve ? .52 : .25)*(1-u*.52);
        Art.puff(ctx,j,(dissolve?1.47:.24)+reach*(.7+.29*Math.sin(j*7)),0,r*1.65);
      }
    }
    ctx.restore();
  }
  // Cache only the outer contour. The arena stays visible through the copy.
  const outlines=new Map();
  function windOutline(kind) {
    if(outlines.has(kind)) return outlines.get(kind);
    const mask=document.createElement('canvas'),image=document.createElement('canvas');
    mask.width=mask.height=image.width=image.height=256;
    const c=mask.getContext('2d'),o=image.getContext('2d');
    c.translate(128,128);c.scale(64,64);body(c,kind,0,0,false);
    for(let i=0;i<16;i++) o.drawImage(mask,5*Math.cos(i*pi/8),5*Math.sin(i*pi/8));
    o.globalCompositeOperation='source-in';o.fillStyle='#e1edff';o.fillRect(0,0,256,256);
    o.globalCompositeOperation='destination-out';o.drawImage(mask,0,0);
    outlines.set(kind,image);
    return image;
  }
  // The smoke tissue narrows in the middle before the two lobes separate.
  // Everything here is in arena cells; projectile motion and collisions stay independent.
  function windBlend(t) {
    const u=limit(t,0,1);
    return u*u*(3-2*u);
  }
  function splitSmoke(f,x,y,phase,portrait) {
    const dx=x-f.x,dy=y-f.y,len=Math.hypot(dx,dy);
    if(phase>=1 || len<.06 || len>5) return;
    ctx.save();ctx.translate(f.x,f.y);ctx.rotate(Math.atan2(dy,dx));
    const pinch=windBlend((phase-.22)/.49);
    const gap=windBlend((phase-.7)/.3);
    const width=(portrait ? .31 : .23)*(1-.83*pinch)*(1-gap);
    const base=(portrait ? .35 : .26)*(.4+.6*Math.sqrt(f.fogDensity))*(1-gap);
    const end=(1-gap)*len/2;
    for(let side=0;side<2;side++){
      ctx.save();
      if(side){ctx.translate(len,0);ctx.scale(-1,1);}
      ctx.beginPath();ctx.moveTo(0,-base);
      ctx.bezierCurveTo(end*.5,-base*.82,end*.4,-width,end,-width);
      ctx.lineTo(end,width);
      ctx.bezierCurveTo(end*.4,width,end*.5,base*.82,0,base);
      ctx.fillStyle='#070912';ctx.fill();
      ctx.lineWidth=.021;ctx.strokeStyle=portrait?'#b4d5ef99':'#879ab177';ctx.stroke();
      for(let i=0;i<9;i++){
        const u=i/9;
        const r=width+(base-width)*(1-u)**2;
        Art.puff(ctx,i+side,u*end,.38*r*Math.sin(phase*13+i),1.55*r,.96);
      }
      ctx.restore();
    }
    if(gap>0){
      for(let i=0;i<6;i++){
        const a=i*pi/3+.4;
        Art.puff(ctx,i,len*.5+Math.cos(a)*gap*.49,Math.sin(a)*gap*.42,.13+.12*gap,1-gap);
      }
    }
    ctx.restore();
  }
  function windOrb(p) {
    const f=p.caster, portrait=p.type==='portrait';
    const age=p.reflected ? 1 : p.age;
    const u=limit(age/(portrait ? .32 : .30),0,1);
    let x=p.x,y=p.y;
    ctx.save();
    if(u<1){
      if(portrait){
        // A sideways bud is still visible when the two move in the same direction.
        const arc=.39*Math.sin(pi*u)**2;
        x=limit(x-arc*Math.sin(p.angle),.5,9.5);
        y=limit(y+arc*Math.cos(p.angle),.5,9.5);
      } else {
        // A large orb's collider starts inset from walls; its seed starts on the caster.
        const travel=windBlend(age/.105);
        x=f.x+(x-f.x)*travel;
        y=f.y+(y-f.y)*travel;
        ctx.save();ctx.globalAlpha=.48*(1-u);
        oval(ctx,p.x,p.y,p.r,p.r,'#13172455','#9eaccdb0',.025);
        ctx.restore();
      }
      splitSmoke(f,x,y,u,portrait);
    }
    ctx.translate(x,y);
    if(portrait){
      const image=windOutline(p.model);
      const clear=windBlend((u-.46)/.54);
      const grow=.4+.6*windBlend(u/.62)+.12*Math.sin(pi*u);
      if(u<1){
        ctx.save();ctx.globalAlpha=1-clear;
        ctx.scale(grow*.48,grow*.48);
        Art.blackCloud(ctx,p.age,.9);
        ctx.restore();
      }
      const facing=p.vx<0 ? -1 : 1;
      ctx.scale(facing,1);
      // Sample the path actually travelled, including bends and wall slides.
      for(let j=p.trail.length-1;j>=0;j-=2){
        const prev=p.trail[j];
        ctx.globalAlpha=clear*.36*(1-j/6)*Math.min(1,p.speed/8);
        ctx.drawImage(image,(prev.x-x)*facing-grow,prev.y-y-grow,2*grow,2*grow);
      }
      ctx.globalAlpha=windBlend(u/.59);
      ctx.drawImage(image,-grow,-grow,2*grow,2*grow);
    } else {
      if(p.rebound){
        const v=limit((p.age-p.rebound.age)/.16,0,1);
        const press=.18*(1-v)*Math.cos(2*pi*v);
        ctx.rotate(p.rebound.normal);ctx.translate(-2*press,0);
        ctx.scale(1-press,1+.5*press);ctx.rotate(-p.rebound.normal);
      }
      // Condense into a dark seed, then unfold into the full two-cell cloud.
      const expand=windBlend((u-.26)/.74);
      const r=.47-.29*windBlend(u/.26)+(p.r-.18)*expand;
      if(u<.58){
        ctx.save();ctx.globalAlpha=Math.sin(pi*u/.58)*.7;
        glow(ctx,0,0,r*1.7,"#c2e3ffff");ctx.restore();
      }
      ctx.save();ctx.scale(r,r);
      Art.blackCloud(ctx,p.age,1,true);
      ctx.restore();
      ctx.globalAlpha=expand;
      for(let j=0;j<3-p.bounces;j++) oval(ctx,(j-(2-p.bounces)/2)*.22,0,.067,.067,'#d3ffff');
    }
    ctx.restore();
  }
  function projectile(p) {
    if(p.type==='portrait' || p.type==='blackMist') return windOrb(p);
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.reflected) {
      ctx.save();
      ctx.rotate(p.angle);
      ctx.scale(Math.min(1,p.age*55),1);
      path(ctx,'M-1.54 0L-.13 -.11L.08 0L-.13 .11Z','#35bfffaa');
      path(ctx,'M-1.02 0L-.06 -.044L.09 0L-.06 .044Z','#e8ffff');
      ctx.restore();
    }
    if (p.type==='dagger') {
      ctx.rotate(p.angle);
      path(ctx,'M-.88 0L-.13 -.09V.09Z','#e70a3db0');
      path(ctx,'M-.13 -.093L.36 0L-.13 .093Z','#f84254','#600e27',.025);
      path(ctx,'M-.13 -.093L.36 0H-.13Z','#fff0ef');
      path(ctx,'M-.36 0H-.13M-.13 -.14V.14',null,'#ffcb72',.054);
    } else if (p.type==='crescent') {
      ctx.rotate(p.angle);
      path(ctx,'M-.25 -2Q.75 0 -.25 2Q.1 0 -.25 -2Z','#e60d39','#ff6581',.024);
      path(ctx,'M-.25 -2Q.75 0 -.25 2Q.58 0 -.25 -2Z','#fff4ed');
      path(ctx,'M-.56 -1.57Q.08 0 -.56 1.57Q-.12 0 -.56 -1.57Z','#fc235886');
    } else if (p.type === 'littleBoy') {
      ctx.rotate(p.angle);
      path(ctx,'M-.45 -.12L-1.45 0L-.45 .12Z','#afff4777');
      path(ctx,'M-.42 -.07L-1.05 0L-.42 .07Z','#feffb3');
      Art.littleBoy(ctx);
    } else if (p.type === 'missile') {
      ctx.rotate(p.angle);
      ctx.fillStyle='#ff772a';
      ctx.fillRect(-.36,-.023,.27,.046);
      ctx.fillStyle='#fff2ac';
      ctx.fillRect(-.25,-.014,.16,.028);
      ctx.fillStyle='#bfdbed';
      ctx.fillRect(-.115,-.038,.19,.076);
      ctx.fillStyle=palette.robot;
      ctx.beginPath();
      ctx.moveTo(.04,-.044);
      ctx.lineTo(.16,0);
      ctx.lineTo(.04,.044);
      ctx.fill();
    } else if (p.type === 'bullet') {
      ctx.rotate(p.angle);
      const travel = Math.hypot(p.x-p.origin.x,p.y-p.origin.y);
      if (p.pistol) commando.tracer(travel,p.rapid);
      else if (travel >= .86) {
        ctx.scale(Math.min(1,travel-.7),1);
        glow(ctx,0,0,.18,'#ffb93985');
        path(ctx,'M-1.14 0L-.04 -.052L.12 0L-.04 .052Z','#ff9629');
        path(ctx,'M-.84 0L0 -.028L.12 0L0 .028Z','#fffaca');
      }
    } else {
      // Reconstruct the last fraction of the arc using the integrator's gravity.
      const tail = p.reflected ? 0 : Math.min(.23, p.age);
      for (let i=1;tail && i<=9;i++) {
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
    if(e.rapid) ctx.scale(1.48,1.48);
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
  function range(e, p, fighter) {
    const fade = Math.max(0, 1 - p);
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.angle);
    ctx.globalAlpha = fade * .46;
    ctx.fillStyle = '#ff263f';
    ctx.strokeStyle = '#ff6874';
    ctx.lineWidth = .018;
    if (e.shape === 'blast' || e.shape === 'mist') {
      ctx.globalAlpha = fade * .32;
      oval(ctx,0,0,e.reach,e.reach,'#ff233b','#ff7676',.04);
    } else if (e.shape === 'rifle') {
      ctx.globalAlpha = fade * .30;
      ctx.fillRect(0,-e.width/2,e.length,e.width);
    } else if (e.shape === 'slash') {
      const white = fighter?.kind === 'samurai';
      if (white) {
        ctx.fillStyle = ctx.strokeStyle = '#fff';
        ctx.globalAlpha = fade * .10;
      }
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, e.reach, -e.halfAngle, e.halfAngle);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = fade * (white ? .26 : .72);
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
  function radiationZone(z) {
    ctx.save();
    ctx.translate(z.x,z.y);
    const r=z.radius, t=z.ticks*Combat.step;
    ctx.globalAlpha=Math.min(1,.6+t*3);
    const fog=ctx.createRadialGradient(0,0,0,0,0,r);
    fog.addColorStop(0,'#94ff362c');
    fog.addColorStop(.8,'#5df73918');
    fog.addColorStop(1,'#b6ff5462');
    oval(ctx,0,0,r,r,fog,'#b3fc6d',.031);
    ctx.setLineDash([.17,.16]);
    ctx.lineDashOffset=-t*.35;
    oval(ctx,0,0,r-.09,r-.09,null,palette.light,.035);
    ctx.setLineDash([]);
    Art.trefoil(ctx,0,0,Math.min(.83,r*.29),'#bcff636e');
    for (let i=0;i<(r>2 ? 54 : 12);i++) {
      const a=i*2.4, d=r*(.14+.77*((i*37%53)/53));
      const phase=(i*.37+t*.52)%1;
      const s=.039*Math.sin(phase*pi);
      oval(ctx,Math.cos(a)*d,Math.sin(a)*d-.31*phase,s,s,'#d6ff87');
    }
    ctx.restore();
  }
  function gauge(ctx, f) {
    ctx.save();
    const n=Math.min(100,f.fission);
    ctx.translate(f.x+1.29,limit(f.y+.18,.32,9.68));
    ctx.lineCap='round';
    ctx.beginPath();
    ctx.moveTo(-.4,0);
    ctx.lineTo(.4,0);
    ctx.lineWidth=.55;
    ctx.strokeStyle='#101727f5';
    ctx.stroke();
    const color=n>=90 ? '#ffac4e' : '#c2ff67';
    Art.trefoil(ctx,-.36,0,.195,color);
    ctx.beginPath();
    ctx.arc(-.36,0,.24,-pi/2,-pi/2+n*pi/50);
    ctx.lineWidth=.032;
    ctx.strokeStyle=color;
    ctx.stroke();
    ctx.scale(1/unit,1/unit);
    ctx.fillStyle=color;
    ctx.font='900 '+Math.round(.37*unit)+'px Arial,sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(n,.25*unit,.02*unit,.63*unit);
    ctx.restore();
  }
  function manhattanCloud(p) {
    const expand=1-(1-Math.min(1,p*2.2))**3;
    const fade=Math.min(1,(1-p)*2.2);
    ctx.globalAlpha=fade;
    glow(ctx,0,0,1+expand*10,'#ff8f21fc');
    oval(ctx,0,0,7.2*expand,7.2*expand,null,'#fff7ab',.18*(1-p));
    ctx.scale(.12+expand,.12+expand);
    ctx.translate(0,.9-p*1.9);
    for (let i=0;i<9;i++) {
      const y=2.72-.62*i;
      const w=.53+.34*Math.cos(i*.78);
      oval(ctx,0,y,w,.92,'#af4222');
      oval(ctx,0,y,w*.67,.69,'#ffbd38');
    }
    for (let i=0;i<15;i++) {
      const a=2*pi*i/15;
      const x=2.24*Math.cos(a), y=-1.56+1.04*Math.sin(a);
      const r=.9+.15*Math.sin(5*i+p*7);
      oval(ctx,x,y,r,r,'#9a3b23');
      oval(ctx,x*.96,y-.14,r*.83,r*.84,'#ff9025');
    }
    oval(ctx,0,-1.68,2.6,1.19,'#ffcd46');
    glow(ctx,0,-1.54,2.5,'#ffffb8ff');
    Art.trefoil(ctx,0,-1.54,.94,'#4a261a');
  }
  function drawNotices(m) {
    const rows = [0,0];
    for (const e of m.fx) {
      if (e.type !== 'notice') continue;
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      const fade = limit((e.life-e.age)/.2,0,1);
      const entry = (1-limit(e.age/.11,0,1))**2;
      ctx.globalAlpha = fade;
      const label = e.name + (e.count>1 ? ' ×'+e.count : '');
      ctx.font = '900 '+Math.round(.38*unit)+'px "Noto Sans KR", "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      const english=Combat.skillEnglish[e.name];
      const mainFont=ctx.font, titleWidth=ctx.measureText(label).width;
      ctx.font='bold '+Math.round(.31*unit)+'px Arial,sans-serif';
      const w=Math.min(4.65*unit,Math.max(titleWidth,ctx.measureText(english).width)+1.16*unit);
      ctx.font=mainFont;
      const x = e.side ? canvas.width-w-.14*unit : .14*unit;
      const y = (.62 + rows[e.side]++*1.02 - .12*entry)*unit;
      ctx.translate(x,y);
      ctx.lineCap = 'round';
      ctx.lineWidth = .93*unit;
      ctx.strokeStyle = '#08091ce6';
      ctx.beginPath();
      ctx.moveTo(.465*unit,0);
      ctx.lineTo(w-.465*unit,0);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = e.color;
      ctx.fillText(label,(w+.62*unit)/2,-.154*unit,w-1.08*unit);
      ctx.font='bold '+Math.round(.31*unit)+'px Arial,sans-serif';
      ctx.fillStyle='#e0e5f6';
      ctx.fillText(english,(w+.62*unit)/2,.195*unit,w-1.08*unit);
      ctx.fillStyle = palette.light;
      ctx.font = 'bold '+Math.round(.28*unit)+'px Arial, sans-serif';
      ctx.fillText('P'+(e.side+1),.38*unit,0);
      ctx.restore();
    }
  }
  function damage(e,p) {
    const heavy=e.amount>=300;
    const pop=Math.sin(Math.min(1,p*4)*pi);
    const size=e.light ? .29 + pop*.04 : (heavy ? .62 : .49)+pop*.13;
    const dir = e.light ? (e.x < 1.55 ? 1 : e.x > 8.45 ? -1 : e.side ? 1 : -1) : e.side ? 1 : -1;
    const x = e.group==='crescent' ? limit(e.x+dir*1.12,.8,9.2) : e.light ? e.x+dir*(.78+.52*p) : limit(e.x+dir*.27*p,.98,9.02);
    let y = e.y<1.72 ? e.y+1.13+p*.72 : e.y-1.13-p*.72;
    if (e.light) {
      y = e.y+.27-p*.82;
      if (e.group==='radiation') y=e.y>8.5 ? e.y-.85-p*.42 : e.y+.85+p*.42;
    }
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.globalAlpha=limit((1-p)*2.8,0,1);
    if (e.rapid) {
      const cx=limit(x,1.55,8.45),cy=limit(y,.4,9.6);
      textAt('−'+Number(e.total.toFixed(2)),cx-.44,cy,.5+pop*.07,'#ffb963');
      textAt(e.count+'연타',cx+.85,cy,.315,'#d4faff');
    } else {
      const hits = e.count>1 ? '×'+e.count : '';
      textAt('−'+Number(e.amount.toFixed(1))+hits,hits ? limit(x,.58,9.42) : x,limit(y,.4,9.6),size,heavy?'#ffae52':'#fff5b7');
    }
    ctx.restore();
  }
  function parryImpact(e,p) {
    // A stationary cut at the contact point survives even a last-tick parry.
    ctx.rotate(e.angle);
    const burst=1-(1-p)**3;
    ctx.globalAlpha=1-p*p;
    glow(ctx,0,0,1.14-.72*p,'#42ecffbe');
    ctx.save();
    ctx.rotate(-.32);
    ctx.scale(1-p*.84,.65+.55*burst);
    path(ctx,'M-.32 -1.38Q.53 -.23 -.16 1.24Q.15 -.14 -.32 -1.38','#36f5ffb0');
    path(ctx,'M-.32 -1.38Q.53 -.23 -.16 1.24Q.36 -.2 -.32 -1.38','#fff');
    ctx.restore();
    for(let i=0;i<10;i++){
      ctx.save();
      ctx.rotate(i*2*pi/10+.12);
      ctx.translate(.12+burst*(i%2 ? .83 : .52),0);
      ctx.scale((1-p)*(i%2?1:.72),1-p);
      path(ctx,'M0 0L.12 -.046L.56 0L.12 .046Z',i%2?'#ffda73':'#adffff');
      ctx.restore();
    }
    ctx.rotate(.48);
    ctx.scale(1-p,1-p);
    path(ctx,'M-.88 0L-.1 -.1L0 -1.06L.1 -.1L.88 0L.1 .1L0 1.06L-.1 .1Z','#fff');
  }
  function effect(e, fighters) {
    const p=e.age/e.life;
    const color=palette.glow;
    if(e.type==='damage') return damage(e,p);
    if(e.type==='waveAfterimage') {
      ctx.save();
      ctx.globalAlpha=(1-p)*.86;
      projectile({...e,type:'crescent',x:e.x+p*.7*Math.cos(e.angle),y:e.y+p*.7*Math.sin(e.angle)});
      ctx.restore();
      return;
    }
    if(e.type==='heal') {
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      ctx.globalAlpha=limit(3*(1-p),0,1);
      const y=e.y>8.5 ? e.y-1.1-p*.5 : e.y+1.3-p*.5;
      textAt('+'+e.amount,limit(e.x,.72,9.28),y,.42,'#63f59a');
      ctx.restore();
      return;
    }
    if(e.type==='range') return range(e,p,fighters[e.side]);
    ctx.save();
    ctx.translate(e.x,e.y);
    ctx.globalAlpha=1-p;
    if (e.type==='caneSwing') {
      const t=limit(p/.8,0,1), sweep=-1.23*Math.cos(pi*t);
      const tip=Math.max(1.12,e.length+.14);
      ctx.rotate(e.angle);
      ctx.scale(1,e.side ? -1 : 1);
      ctx.globalAlpha=limit((1-p)*4,0,1);
      ctx.lineCap='round';
      for (let i=0;i<14;i++) {
        const a=sweep-i*.1;
        if (a<=-1.23) break;
        ctx.beginPath();
        ctx.arc(0,0,tip-.06,Math.max(-1.23,a-.11),a);
        ctx.lineWidth=.16*(1-i/15);
        ctx.strokeStyle='rgba(183,231,255,'+(.74-i*.05)+')';
        ctx.stroke();
      }
      ctx.rotate(sweep);
      glow(ctx,tip,0,.24,'#e7faffda');
      ctx.scale(.7,.7);
      Art.cane(ctx,.48,0,0,tip/.7-.48);
    }
    if (e.type==='doorJump') {
      const dx=e.toX-e.x,dy=e.toY-e.y;
      ctx.rotate(Math.atan2(dy,dx));
      const len=Math.hypot(dx,dy);
      ctx.fillStyle='#dce4ff';
      ctx.fillRect(len*p,-.024,len*(1-p),.048);
      glow(ctx,len*p,0,.44,'#b9bdffcb');
    }
    if(e.type==='stormBlock') {
      ctx.rotate(e.angle);
      glow(ctx,0,0,.54,'#ff4468ce');
      ctx.scale(1-p*.55,1+p*.75);
      path(ctx,'M-.44 0L-.07 -.06L0 -.47L.07 -.06L.44 0L.07 .06L0 .47L-.07 .06Z','#fff7ce');
    }
    if(e.type==='slash') slash(e,p);
    if(e.type==='shovelSwing') shovelSwing(e,p);
    if(e.type==='mistFinish') mistFinish(e,p);
    if(e.type==='parry') parryImpact(e,p);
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
    if(e.type==='explosion') {
      explosion(e,p);
      if(e.mine) commando.fragments(p);
    }
    if(e.type==='manhattan') manhattanCloud(p);
    if(e.type==='rush') rush(e,p);
    if(e.type==='brass') brass(e,p);
    if(e.type==='spark' || e.type==='bayonetHit') sparks(e,p);
    if(e.type==='cloud') cloud(e.age,1.6+p*1.8,e.side);
    if(e.type==='cut') {
      ctx.rotate(e.angle);
      ctx.scale(1.15+p*.3,1-p);
      path(ctx,'M-1.5 0Q0 -.32 1.5 0Q0 .28 -1.5 0Z','#ffffff36');
      path(ctx,'M-1.6 0L.26 -.065L1.6 0L.26 .065Z','#fff');
      path(ctx,'M-.94 .09L.48 .11L-.2 .14Z','#ffffffbd');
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
        ctx.fillStyle=e.blackHit?'#000':i%2?'#ffba4a':'#fff';
        ctx.fill();
      }
    }
    ctx.restore();
  }
  function draw(m, shake) {
    ctx.setTransform(unit,0,0,unit,0,0);
    const horrorMatch=m.fighters.some(f=>f.kind==='horrorMan');
    ctx.fillStyle=horrorMatch?'#37394f':'#000';
    ctx.fillRect(0,0,10,10);
    ctx.save();
    if(shake && m.shake>0) {
      const s=m.shake*.62;
      ctx.translate(s*Math.sin(m.shake*183),s*Math.cos(m.shake*251));
    }
    ctx.fillStyle=horrorMatch?'#42455e':'#13131b';
    for (let i=1;i<10;i++) {
      ctx.fillRect(i,0,1/unit,10);
      ctx.fillRect(0,i,10,1/unit);
    }
    commando.ground(m);
    for(const f of m.fighters) if(f.dig && f.hp) digSite(f);
    for(const f of m.fighters) if(f.points && f.hp) windField(f,m.time);
    for(const z of m.zones) radiationZone(z);
    for(const f of m.fighters) if (f.doors && f.hp) doorField(f,m.time);
    for(const e of m.fx) if (e.type==='doorJump') effect(e);
    for(const e of m.fx) if(['range','slash','metal','thrust','cloud','explosion','rush'].includes(e.type)) effect(e,m.fighters);
    for(const f of m.fighters) if(f.kind==='treasureHunter' && f.hp) {
      const tier=Combat.treasureTier(f.treasure);
      if(tier) treasureAura(f,m,tier);
      if(f.empowered) gildedAura(f,m.time,tier);
    }
    for(const e of m.fx) {
      if(e.type==='empower') empowerBurst(e,m.fighters[e.side]);
      if(e.type==='shovelSwing') effect(e);
    }
    for(const f of m.fighters) if (f.knight && f.hp) knightRange(f,m);
    for(const f of m.fighters) if (Combat.guarding(f) && f.hp) parryZone(f);
    for(const f of m.fighters) if (f.shield && f.hp) tacticalShield(f,m.time);
    commando.airSupport(m);
    for(const p of m.projectiles) projectile(p);
    for (const f of m.fighters) if (f.hp && f.push?.ticks) {
      ctx.save();
      ctx.translate(f.x,f.y);
      ctx.rotate(Combat.facing(f));
      path(ctx,'M-.1 -.37L-1.96 0L-.1 .37Z','#ee284d70');
      path(ctx,'M-.3 -.24L-1.68 -.19L-.32 -.13Z M-.34 .09L-2.21 .18L-.29 .22Z','#fff3dcbd');
      ctx.restore();
    }
    if(horrorMatch) {
      const dusk=Math.max(...m.fighters.map(f=>f.changed ? limit((5-(m.time-f.changeAt))/.38,0,1) : 0));
      if(dusk){
        ctx.fillStyle='rgba(0,0,0,'+.66*dusk+')';ctx.fillRect(-1,-1,12,12);
      }
      for(const f of m.fighters) if(f.changed && f.hp) roots(f,m.time);
    }
    for(const f of m.fighters) character(f,m);
    for(const e of m.fx) {
      if(e.type==='dirt') digDebris(e,e.age/e.life);
      if(e.type==='relicHit') relicImpact(e);
    }
    for(const f of m.fighters) if(f.claw && f.hp) wallHand(f,m.time);
    for(const e of m.fx) if(['threadCut','mistBounce','mistContact','mistDissolve','mirrorBreak'].includes(e.type)) windImpact(e);
    for(const e of m.fx) if(e.type==='crushSpray') crushSpray(e);
    for(const e of m.fx) if (e.type==='caneSwing') effect(e);
    for(const e of m.fx) if(['impact','cut','brass','spark','stormBlock','waveAfterimage','bayonetHit','parry','manhattan','mistFinish'].includes(e.type)) effect(e);
    for(const f of m.fighters) {
      if(!f.hp || f.inbound || f.smoke>0) continue;
      const left=limit(f.x-.55,.03,8.87);
      let y=(f.kind==='samurai' || f.kind==='lastKnight') ? f.y-1.12 : f.kind==='majorJoe' ? f.y-.87 : f.y>.77 ? f.y-.71 : f.y+.62;
      if (f.kind==='horrorMan' || f.claw) y=f.y>1.21 ? f.y-1.18 : f.y+1.08;
      if (f.kind==='doorMan') y=f.y-1.04;
      if (f.kind==='commando') y=f.y>1.07 ? f.y-.88 : f.y+.68;
      if (f.kind==='treasureHunter') y=f.y>1.18 ? f.y-.94 : f.y+.81;
      if (f.kind==='robot333' && (f.shield || f.salvo || (Combat.podsScheduled(f) && f.pods<.22))) {
        const gap=f.shield ? .96 : 1.24;
        y=f.y>gap+.03 ? f.y-gap : f.y+gap-.07;
      }
      if(y<.03) y=f.y+1.08;
      ctx.fillStyle='#33333f';
      ctx.fillRect(left,y,1.1,.067);
      ctx.fillStyle=palette.health;
      ctx.fillRect(left,y,1.1*f.hp/f.maxHp,.067);
      if(f.burst) commando.rapid(f,left,y);
      if(f.dig) {
        ctx.fillStyle='#59432f';ctx.fillRect(left,y+.105,1.1,.063);
        ctx.fillStyle='#ffca62';ctx.fillRect(left,y+.105,1.1*(1-f.dig),.063);
      }
    }
    ctx.restore();
    for(const e of m.fx) if(e.type==='treasure') showFind(e);
    for(const e of m.fx) if(e.type==='damage'||e.type==='heal') effect(e);
    for(const e of m.fx) if(e.type==='kitPickup') {
      commando.pickup(e);
      ctx.save();ctx.resetTransform();ctx.globalAlpha=limit((e.life-e.age)*4,0,1);
      textAt('작전 개시 −25%',limit(e.x,1.52,8.48),e.y<2?e.y+1.46-e.age*.48:e.y-1.19-e.age*.58,.36,'#76ffba');
      ctx.restore();
    }
    // Continue only the gauge beyond the right wall, in the same world coordinates.
    edgeCtx.resetTransform();
    edgeCtx.clearRect(0,0,edge.width,edge.height);
    edgeCtx.setTransform(unit,0,0,unit,-canvas.width,0);
    for (const f of m.fighters) {
      if (!f.hp || f.kind!=='nuclearPlanner') continue;
      gauge(ctx,f);
      if (f.x+2>Combat.size) gauge(edgeCtx,f);
    }
    drawNotices(m);
    if(horrorMatch) horrorLight(m);
  }
  return {draw};
})();
