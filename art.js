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
  function body(ctx, kind, side, time, flip, flash=0) {
    ctx.save();
    ctx.lineJoin = 'round';
    if (flip) ctx.scale(-1, 1);
    if (kind === 'samurai') {
      // A plain dark hood, face wrap, and small cloth band.
      oval(ctx, 0, 0, 1, 1, '#292a2f', ink, .07);
      ctx.save();
      ctx.clip();
      oval(ctx, -.08, -.18, .91, .91, '#202127');
      path(ctx, 'M-.72 -.51 Q0 -.81 .74 -.48 L.68 -.31 Q0 -.58 -.69 -.30Z', '#34353a');
      path(ctx, 'M-.76 -.35 Q0 -.56 .76 -.33 L.72 -.24 Q0 -.45 -.73 -.23Z', side ? '#31506a' : '#70414a');
      path(ctx, 'M-.82 -.05 Q-.48 -.24 0 -.14 Q.48 -.24 .82 -.05 L.72 .55 Q0 .79 -.72 .55Z', '#393a40');
      path(ctx, 'M-.73 .10 Q0 .28 .73 .10', null, '#4a4b50', .045);
      path(ctx, 'M-.48 -.12 Q-.24 -.20 -.03 -.09 L-.12 -.035 Q-.30 -.07 -.48 -.04Z M.48 -.12 Q.24 -.20 .03 -.09 L.12 -.035 Q.30 -.07 .48 -.04Z', '#d2d0c9');
      path(ctx, 'M-.94 -.49 Q-.91 -.77 -.66 -.89 L-.76 -.60 M.94 -.49 Q.91 -.77 .66 -.89 L.76 -.60', null, '#404147', .045);
      ctx.restore();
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
    }
    ctx.restore();
  }
  return { teams, oval, glow, path, portrait, body, sword };
})();
