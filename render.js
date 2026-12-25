const Arena = (() => {
  const canvas = document.querySelector('#arena');
  const ctx = canvas.getContext('2d', {alpha: false});
  const { teams, glow, path, body, sword } = Art;
  const unit = canvas.width / Combat.size;
  const pi = Math.PI;
  const limit = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const swing = age => Math.min(1, .42 + age * 5.8) * 2 * Combat.halfArc - Combat.halfArc;

  function cloud(t, size, side) {
    for(let i=0; i<12; i++) {
      const a=i*2.4+t*1.9;
      const d=(.14+.46*(.5+.5*Math.cos(i+t*5)))*size;
      const x=d*Math.cos(a), y=d*Math.sin(a);
      glow(ctx,x,y,(.33+i%3*.12)*size, i%4 ? '#b6c9e246' : teams[side].glow+'44');
    }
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
    if(f.smoke) cloud(m.time,1,f.side);
    ctx.scale(Combat.radius,Combat.radius);
    ctx.globalAlpha=f.smoke ? .19 : 1;
    body(ctx,f.kind,f.side,m.time,f.dx<0,f.flash/.12);
    if(f.kind==='samurai') {
      if(combo) ctx.globalAlpha=1;
      blade(f,m);
    }
    ctx.restore();
  }
  function slash(e, p, color) {
    const a=swing(e.age), start=-Combat.halfArc;
    ctx.rotate(e.angle);
    ctx.globalAlpha=(1-p)*.58;
    const shade=ctx.createRadialGradient(0,0,.7,0,0,3);
    shade.addColorStop(0,color+'00');
    shade.addColorStop(.78,color+'44');
    shade.addColorStop(1,color);
    ctx.fillStyle=shade;
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.arc(0,0,3,start,a);
    ctx.fill();
    ctx.globalAlpha=1-p;
    for(let i=0;i<3;i++) {
      ctx.beginPath();
      const r=3-.15*i;
      ctx.arc(0,0,r,start+i*.22,a);
      ctx.arc(0,0,r-.09+i*.025,a,start+i*.22,true);
      ctx.fillStyle=i===0?'#fff':color;
      ctx.fill();
    }
  }
  function thrust(e,p,color) {
    ctx.rotate(e.angle);
    ctx.scale(1,1-p*.87);
    const g=ctx.createLinearGradient(0,0,0,.5);
    g.addColorStop(0,color+'aa');
    g.addColorStop(1,color+'00');
    for (const flip of [1,-1]) {
      ctx.save();
      ctx.scale(1,flip);
      ctx.fillStyle=g;
      ctx.fillRect(.5,0,9.5,.5);
      path(ctx,'M.9 .18 L9.8 .04 L3.2 .21Z',color);
      path(ctx,'M3 .35 8 .21 6 .31Z','#fff');
      ctx.restore();
    }
    path(ctx,'M1 0 L2 -.08 10 0 2 .08Z','#ffffff');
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
    ctx.save();
    ctx.translate(e.x,e.y);
    ctx.globalAlpha=1-p;
    if(e.type==='slash') slash(e,p,color);
    if(e.type==='thrust') thrust(e,p,color);
    if(e.type==='cloud') cloud(e.age,1+p*1.4,e.side);
    if(e.type==='cut') {
      ctx.rotate(e.angle);
      ctx.scale(1.15+p*.3,1-p);
      path(ctx,'M-1.4 0 0 -.14 1.4 0 0 .14Z',color);
      path(ctx,'M-1.6 0 0 -.055 1.6 0 0 .055Z','#fff');
    }
    if(e.type==='impact') {
      const force=e.heavy?1.5:1;
      glow(ctx,0,0,.95*force,'#ffcc6999');
      for(let i=0;i<14;i++) {
        ctx.rotate(2.4);
        const d=.31+p*force*(.8+.5*Math.sin(i));
        const length=(1-p)*(.3+.15*Math.cos(i))*force;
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
    for(const e of m.fx) if(['slash','thrust','cloud'].includes(e.type)) effect(e);
    for(const f of m.fighters) character(f,m);
    for(const e of m.fx) if(e.type==='impact'||e.type==='cut') effect(e);
    for(const f of m.fighters) {
      if(!f.hp || f.smoke>0) continue;
      const left=limit(f.x-.55,.03,8.87);
      const y=f.y>.77 ? f.y-.71 : f.y+.62;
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
