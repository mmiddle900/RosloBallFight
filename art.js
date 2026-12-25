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
      // Plain white ball with a simple black Japanese kasa.
      oval(ctx, 0, 0, 1, 1, '#f5f5f5', ink, .055);
      path(ctx, 'M-1.34 -.86 Q-.70 -1.02 0 -.91 Q.70 -1.02 1.34 -.86 Q.68 -.69 0 -.78 Q-.68 -.69 -1.34 -.86Z', '#111216', ink, .045);
      path(ctx, 'M-.58 -.88 Q-.34 -1.30 -.13 -1.64 Q0 -1.76 .13 -1.64 Q.34 -1.30 .58 -.88 Q0 -.75 -.58 -.88Z', '#191a1e', ink, .045);
    } else if (kind === 'majorJoe') {
      oval(ctx, 0, 0, 1, 1, '#4b5942', ink, .07);
      oval(ctx, 0, -.16, .72, .7, '#657457', '#10152c', .045);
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
  function rifle(ctx, x, y, angle, length = 2.1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1b1d22';
    ctx.lineWidth = .13;
    ctx.beginPath();
    ctx.moveTo(-.65, .08);
    ctx.lineTo(length, .08);
    ctx.stroke();
    ctx.strokeStyle = '#575b62';
    ctx.lineWidth = .055;
    ctx.beginPath();
    ctx.moveTo(-.2, 0);
    ctx.lineTo(length + .24, 0);
    ctx.stroke();
    ctx.strokeStyle = '#d9dde2';
    ctx.lineWidth = .035;
    ctx.beginPath();
    ctx.moveTo(length + .18, 0);
    ctx.lineTo(length + .65, 0);
    ctx.stroke();
    ctx.fillStyle = '#6b432b';
    ctx.fillRect(-.7, -.08, .45, .16);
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
      rifle(ctx, .35, .3, -.06, 1.9);
    }
    ctx.restore();
  }
  return { teams, oval, glow, path, portrait, body, sword, rifle, wounds };
})();
