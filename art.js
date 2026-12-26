// Fighter artwork uses a unit circle. The grip and blade rotate about the same hand.
const Art = (() => {
  const tau = Math.PI * 2;
  const teams = [
    { light:'#ff9978', main:'#ff3948', mid:'#d51c3f', low:'#881331', glow:'#ff344b' },
    { light:'#9eeeff', main:'#279dff', mid:'#2264eb', low:'#183f9e', glow:'#39bcff' }
  ];
  const ink = '#08091c';
  function path(ctx, d, color, outline, width = .04) {
    const shape = new Path2D(d);
    if (color) { ctx.fillStyle=color; ctx.fill(shape); }
    if (outline) {
      ctx.lineWidth=width;
      ctx.strokeStyle=outline;
      ctx.stroke(shape);
    }
  }
  function oval(ctx, x, y, rx, ry, color, stroke, width) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,tau);
    if (color) { ctx.fillStyle=color; ctx.fill(); }
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
  }
  function glow(ctx,x,y,r,color) {
    const grad=ctx.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,color);
    grad.addColorStop(1,color.slice(0,7)+'00');
    oval(ctx,x,y,r,r,grad);
  }
  function soldier(ctx, side) {
    // Keep the ball plain. The rolled rim, band and badge carry the silhouette.
    oval(ctx, 0, 0, 1, 1, '#c8cdab', ink, .062);
    oval(ctx, -.06, -.08, .92, .92, '#f7f3d9');
    path(ctx, 'M-.98 -.23Q.15 .14 .99 -.14L.96 -.45H-.87Z', '#989878');
    path(ctx, 'M-1.01 -.25Q-1.01 -1.29 .02 -1.29Q1 -1.29 1.01 -.24Z', '#4e623e', ink, .065);
    path(ctx, 'M-.93 -.52Q-.81 -1.21 .02 -1.24Q.62 -1.23 .74 -.6L-.35 -.39Z', '#839857');
    path(ctx, 'M-.78 -.74Q-.51 -1.19 .09 -1.16Q-.49 -1.03 -.78 -.74', '#c2d18c');
    path(ctx, 'M-.99 -.56Q-.28 -.37 .99 -.58L1.01 -.32Q0 -.09 -1 -.32Z', '#394431', ink, .042);
    path(ctx, 'M-.8 -.51L-.65 -.49L-.67 -.29L-.83 -.32Z', teams[side].main);
    path(ctx, 'M-1.09 -.36Q-.18 -.18 1.04 -.4L1.13 -.23Q.25 -.01 -1.12 -.18Z', '#75884b', ink, .055);
    path(ctx, 'M-.98 -.31Q0 -.16 .98 -.35', null, '#bec88a', .036);
    path(ctx, 'M.19 -1.04L.27 -.84L.5 -.83L.32 -.68L.38 -.46L.19 -.59L0 -.46L.06 -.68L-.12 -.83L.11 -.84Z', '#ffdb73', '#363823', .042);
  }
  function body(ctx, kind, side, time, flip, flash=0) {
    ctx.save();
    ctx.lineJoin = 'round';
    if (flip) ctx.scale(-1, 1);
    if (kind === 'samurai') {
      // Plain white ball with a simple black Japanese kasa.
      oval(ctx, 0, 0, 1, 1, '#f5f5f5', ink, .055);
      path(ctx, 'M-1.34 -.86 Q-.70 -1.02 0 -.91 Q.70 -1.02 1.34 -.86 Q.68 -.69 0 -.78 Q-.68 -.69 -1.34 -.86Z', '#111216', ink, .045);
      path(ctx, 'M-.58 -.88 Q-.34 -1.30 -.13 -1.64 Q0 -1.76 .13 -1.64 Q.34 -1.30 .58 -.88 Q0 -.75 -.58 -.88Z', '#191a1e', ink, .045);
    } else if (kind === 'majorJoe') {
      soldier(ctx, side);
    } else {
      oval(ctx, 0, 0, 1, 1, '#183f9e', ink, .07);
      oval(ctx, 0, 0, .72, .72, '#fafaff', '#10152c', .045);
      oval(ctx, 0, 0, .52, .52, '#279dff');
      oval(ctx, 0, 0, .34, .34, '#fff');
      oval(ctx, 0, 0, .18, .18, '#2264eb');
    }
    if (flash > 0) {
      ctx.globalAlpha *= flash;
      oval(ctx, 0, 0, 1, 1, '#fff');
    }
    ctx.restore();
  }
  function sword(ctx, x, y, angle, length=1.48, side=0) {
    length *= 1.35;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineJoin = 'round';
    ctx.scale(length / 1.48, 1);
    path(ctx, 'M.18 -.055 Q.86 -.11 1.53 -.20 Q1.40 -.045 1.29 .015 Q.74 .105 .18 .065Z', '#afb6c0', ink, .045);
    path(ctx, 'M.23 -.035 Q.91 -.075 1.45 -.16', null, '#e1e3e5', .025);
    path(ctx, 'M-.38 -.055H.20V.055H-.38Z', '#35363c', ink, .04);
    path(ctx, 'M-.43 -.085H-.34V.085H-.43Z M.10 -.14H.19V.14H.10Z', '#55565a', ink, .035);
    oval(ctx, -.04, 0, .115, .105, '#414249', ink, .035);
    ctx.restore();
  }
  // Barrel centre is the local x axis. The tip sits below it, clear of tracers.
  function rifle(ctx, angle, slide = 0, flash = 0, glint = 0) {
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(1, Math.cos(angle) < 0 ? -1 : 1);
    ctx.translate(slide, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Stock, grip, magazine and fore-end.
    path(ctx, 'M-1.01 -.1H.04V.14H-.38L-.94 .39H-1.01Z', '#a05b34', ink, .06);
    path(ctx, 'M-.93 -.035H-.4L-.9 .1Z', '#f6b56e');
    path(ctx, 'M-1.06 -.12H-.94V.41H-1.06Z', '#47525a', ink, .045);
    path(ctx, 'M-.18 .1H.04L-.03 .5H-.3Z M.2 .08H.5Q.5 .31 .65 .5L.36 .61Q.21 .42 .2 .08Z', '#404b54', ink, .05);
    path(ctx, 'M.43 .25L.51 .46', null, '#8897a1', .04);
    path(ctx, 'M.95 -.08H1.75V.07H.95Z M1.34 -.07V-.24H1.44L1.52 -.07Z', '#8c9ca5', ink, .046);
    path(ctx, 'M1.62 -.1H1.8V.1H1.62Z', '#354350', ink, .038);
    path(ctx, 'M-.33 -.17H.6L.72 -.08H1.24V.15L.63 .2H-.31Z', '#45525c', ink, .055);
    path(ctx, 'M-.27 -.12H.52V-.065H-.27Z', '#cddbe2');
    path(ctx, 'M-.06 -.05H.26V.06H-.06Z', '#151927');
    path(ctx, 'M.55 -.11H1.25V.15H.55Z', '#c27441', ink, .045);
    path(ctx, 'M.65 -.055H1.15', null, '#ffc27b', .044);
    for (const x of [-.24,.82]) oval(ctx,x,.18,.155,.14,'#706047',ink,.042);
    // Silver bayonet with a bright bevel and a short crossguard.
    path(ctx, 'M1.27 .1H1.64V.25H1.27Z', '#685e55', ink, .035);
    path(ctx, 'M1.6 .09L2.65 .12L2.27 .31H1.6Z', '#e3f1ff', ink, .048);
    path(ctx, 'M1.67 .18L2.49 .15L2.24 .265H1.67Z', '#82a4bd');
    path(ctx, 'M1.51 .03H1.63V.35H1.51Z', '#d3ad60', ink, .037);
    if (glint > 0) {
      ctx.save();
      ctx.translate(2.34, .15);
      ctx.scale(glint,glint);
      glow(ctx,0,0,.62,'#ffe086aa');
      path(ctx,'M-.36 0L-.06 -.05L0 -.46L.06 -.05L.36 0L.06 .05L0 .46L-.06 .05Z','#ffffee');
      ctx.restore();
    }
    if (flash > 0) {
      ctx.translate(1.8, 0);
      ctx.scale(flash, flash);
      glow(ctx,.24,0,.69,'#ff981ca0');
      path(ctx,'M0 -.085L.52 -.29L.38 -.09L1.09 0L.38 .09L.55 .25L0 .08Z','#ff9a32');
      path(ctx,'M0 -.06L.29 -.13L.25 -.05L.81 0L.25 .055L.29 .13L0 .06Z','#fffbd0');
    }
    ctx.restore();
  }
  function wounds(ctx, marks = []) {
    if (!marks.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const mark of marks) {
      ctx.save();
      ctx.translate(mark.x, mark.y);
      ctx.rotate(mark.rotation);
      ctx.globalAlpha = Math.min(1, mark.age / .12) * .94;
      const s = mark.size * .72;
      ctx.strokeStyle = '#8e1027';
      ctx.lineWidth = .16 * s;
      ctx.beginPath();
      ctx.moveTo(-.44 * s, -.24 * s);
      ctx.lineTo(.44 * s, .20 * s);
      ctx.moveTo(-.34 * s, .02 * s);
      ctx.lineTo(.30 * s, .31 * s);
      ctx.stroke();
      ctx.strokeStyle = '#f12d48';
      ctx.lineWidth = .045 * s;
      ctx.beginPath();
      ctx.moveTo(-.40 * s, -.24 * s);
      ctx.lineTo(.40 * s, .18 * s);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  function portrait(canvas, kind, side, time) {
    const ctx = canvas.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 380, 230);
    // A small display disc keeps attention on the character.
    oval(ctx, 190, 192, 94, 14, '#11121b');
    oval(ctx, 190, 190, 94, 11, '#24252c', side ? '#39627b' : '#77434a', 1.5);
    oval(ctx, 190, 188, 84, 7, '#14151c', '#4a4b50', 1);
    ctx.save();
    ctx.translate(190, 111);
    ctx.scale(65, 65);
    body(ctx, kind, side, time, side === 1);
    if (kind === 'samurai') {
      ctx.scale(side ? -1 : 1, 1);
      sword(ctx, .82, .48, -.88, 1.55, side);
    } else if (kind === 'majorJoe') {
      ctx.scale(side ? -1 : 1, 1);
      ctx.translate(.02, .32 + Math.sin(time * 2.2) * .028);
      rifle(ctx, -.18 + Math.sin(time * 2.2) * .018, 0, 0, Math.max(0, Math.cos(time * 1.6)) ** 32 * .66);
    }
    ctx.restore();
  }
  return { teams, oval, glow, path, portrait, body, sword, rifle, wounds };
})();
