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
    const p=teams[side], samurai=kind==='samurai';
    ctx.save();
    ctx.lineJoin='round';
    ctx.scale(flip ? -1:1,1);
    if(samurai) {
      ctx.save();
      ctx.translate(-.82,-.26);
      ctx.rotate(.08*Math.sin(time*4));
      path(ctx,'M0 0 Q-.34 -.54 -.77 -.44 L-.57 -.29 -.74 -.23 Q-.37 -.23 -.15 .12Z',p.main,ink,.065);
      path(ctx,'M0 0 Q-.41 -.02 -.55 .12 Q-.76 .27 -.97 .15 L-.82 .4 -.98 .49 Q-.63 .64 -.34 .37 Q-.18 .18 0 .25Z',p.mid,ink,.065);
      path(ctx,'M-.12 .08 Q-.42 .13 -.61 .27 L-.38 .21Z',p.light);
      ctx.restore();
    }
    oval(ctx,0,0,1,1,p.low,ink,.085);
    ctx.save();
    ctx.clip();
    oval(ctx,-.06,-.17,1,1,p.mid);
    oval(ctx,-.10,-.28,.97,.97,p.main);
    path(ctx,'M-.95 -.23 Q-.7 -1.1 .21 -.92 Q-.64 -.88 -.95 -.23',p.light);
    if (samurai) {
      // Mask and narrow eyes leave the silhouette readable at game scale.
      path(ctx,'M-1 -.24 Q-.77 -.36 -.55 -.31 Q.3 -.22 1 -.28 L1 .27 Q.42 .14 -.53 .30 Q-.87 .34 -1 .18Z',ink);
      path(ctx,'M-.56 -.22 Q.2 -.14 .94 -.22 L.91 -.15 Q.18 -.07 -.56 -.22','#2c2940');
      path(ctx,'M-.39 -.145 L.14 .015 Q.13 .17 -.15 .12 Q-.37 .08 -.39 -.145 M.83 -.16 L.38 .006 Q.37 .14 .58 .09 Q.76 .05 .83 -.16','#fffdf3');
      path(ctx,'M-.88 .32 Q-.31 .38 .55 .24 Q-.54 .55 -.88 .32',p.low);
    } else {
      oval(ctx,0,0,.79,.79,'#fafaff',p.low,.05);
      oval(ctx,0,0,.59,.59,p.main);
      oval(ctx,0,0,.40,.40,'#fff');
      oval(ctx,0,0,.22,.22,p.mid);
      path(ctx,'M-1 .25 Q-.23 .83 .88 .01 L1 1H-1Z','#0a15511d');
    }
    path(ctx,'M-.61 -.62 Q-.48 -.8 -.29 -.78 Q-.25 -.74 -.36 -.67 L-.53 -.56 Q-.66 -.52 -.61 -.62','#ffffffaa');
    if(flash>0) {
      ctx.globalAlpha *= flash;
      oval(ctx,0,0,1,1,'#fff');
    }
    ctx.restore();
    ctx.restore();
  }
  function sword(ctx, x, y, angle, length=1.93, side=0) {
    const p=teams[side];
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.lineJoin='round';
    ctx.save();
    ctx.scale(length/1.93,1);
    path(ctx,'M.22 -.1 Q1.29 -.07 2.13 -.24 Q2.03 -.1 1.88 -.045 Q1.17 .078 .22 .08Z','#effcff',ink,.045);
    path(ctx,'M.23 -.07 Q1.31 -.06 2.06 -.21 Q1.83 -.09 1.59 -.07 L.23 .017Z','#91aed6');
    path(ctx,'M.26 .045 Q1.13 .056 1.94 -.078',null,'#fff',.035);
    ctx.restore();
    path(ctx,'M-.56 -.08H.23V.08H-.56Z','#262439',ink,.045);
    for(let i=0;i<5;i++) {
      ctx.save();
      ctx.translate(-.46+.14*i,0);
      path(ctx,'M-.046 0 0 -.067 .046 0 0 .067Z',p.main);
      ctx.restore();
    }
    path(ctx,'M-.58 -.093H-.49V.093H-.58Z M.15 -.23H.25V.23H.15Z M.25 -.09H.38V.09H.25Z','#ffbd49',ink,.04);
    path(ctx,'M.19 -.19V.15',null,'#fff3a3',.045);
    oval(ctx,-.045,0,.195,.19,p.mid,ink,.055);
    oval(ctx,-.025,-.036,.16,.135,p.main);
    ctx.restore();
  }
  function portrait(canvas,kind,side,time) {
    const ctx=canvas.getContext('2d');
    const p=teams[side], sign=side?-1:1;
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,380,230);
    ctx.save();
    ctx.translate(190,188);
    ctx.scale(1,.26);
    glow(ctx,0,0,178,p.glow+'b0');
    ctx.restore();
    oval(ctx,190,199,131,24,'#0b0c23','#0a091f',4);
    oval(ctx,190,196,132,24,p.low,p.glow,1);
    oval(ctx,190,193,134,23,'#201b38');
    oval(ctx,190,189,134,23,'#16132b',ink,4);
    oval(ctx,190,189,129,21,p.low,p.glow,3);
    oval(ctx,190,189,122,18,'#111126',p.light,1.5);
    oval(ctx,190,189,91,13,p.glow+'42',p.glow,1);
    ctx.save();
    ctx.translate(190,170);
    ctx.scale(1,.34);
    glow(ctx,0,0,122,p.glow+'aa');
    ctx.restore();
    oval(ctx,190,186,61+Math.sin(time*3)*4,9,'#09081bc9');
    for(let i=0;i<36;i++) {
      const phase = (time*.45+i*.351)%1;
      const x=190+Math.sin(i*38.1)*132, y=190-phase*(80+60*Math.sin(i));
      ctx.globalAlpha=Math.sin(phase*Math.PI);
      ctx.fillStyle=i%3?p.glow:p.light;
      ctx.fillRect(x,y,i%3+1,i%3+3);
    }
    ctx.globalAlpha=1;
    ctx.save();
    ctx.translate(190+(kind==='samurai'?-6*sign:0),104+Math.sin(time*3+side)*4);
    ctx.scale(64,64);
    body(ctx,kind,side,time,side===1);
    if(kind==='samurai') {
      ctx.scale(sign,1);
      sword(ctx,.88,.43,-1.075+Math.sin(time*3)*.028,1.95,side);
    }
    ctx.restore();
  }
  return { teams, oval, glow, path, portrait, body, sword };
})();
