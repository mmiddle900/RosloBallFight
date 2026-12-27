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
  function robot(ctx, side, time) {
    // Ceramic shell, recessed visor and three illuminated vents.
    const trim = teams[side].main;
    oval(ctx,0,0,1,1,'#46516a',ink,.074);
    oval(ctx,-.05,-.09,.92,.89,'#a2b7ca');
    path(ctx,'M-.96 -.08Q-.87 -1.02 .06 -.96Q.72 -.89 .93 -.37L.5 -.12L-.44 -.02Z','#edf6ff');
    path(ctx,'M-.76 -.52Q-.42 -.97 .23 -.9Q-.31 -.79 -.53 -.48Z','#fff');
    path(ctx,'M-.64 -.72L-.48 -.46L-.26 -.41L-.04 -.25 M.54 -.8L.42 -.52L.23 -.42',null,'#52657a',.035);
    for (let i=-1;i<=1;i++) {
      ctx.save();
      ctx.translate(i*.14,-.68);
      path(ctx,'M-.057 .077L-.01 -.072H.085L.036 .077Z',trim);
      ctx.restore();
    }
    path(ctx,'M-.89 -.24L-.52 -.36L.16 -.24L.82 -.36L.96 -.2L.82 .18L.41 .39H-.48L-.84 .18Z','#394961',ink,.047);
    path(ctx,'M-.68 -.21L.16 -.1L.87 -.23L.73 .11L.45 .27H-.39L-.65 .13Z','#071426');
    const eye=.17+.27*Math.sin(2.1*time);
    path(ctx,'M-.58 -.095L.18 -.012L.78 -.11L.62 .046L.16 .116L-.38 .051Z','#26dfff');
    glow(ctx,eye,.03,.38,'#03dbffb8');
    oval(ctx,eye,.031,.086,.069,'#e8ffff');
    path(ctx,'M-.75 .44L-.49 .35L-.19 .48H.48L.73 .33L.86 .43Q.62 .93 .13 .93L-.27 .81Z','#d8e6ee',ink,.041);
    path(ctx,'M-.27 .64L-.15 .55H.46L.56 .64L.42 .83H-.09Z','#394a64');
    path(ctx,'M-.057 .62H.387M.019 .72H.32',null,'#101829',.047);
    path(ctx,'M-1.03 -.25L-.78 -.38L-.61 -.2V.24L-.82 .43L-1.03 .31Z','#4d627d',ink,.057);
    path(ctx,'M-.95 -.16L-.81 -.25L-.72 -.15V.17L-.83 .29L-.95 .21Z',trim);
    oval(ctx,-.83,.01,.075,.075,'#fff5ba',ink,.031);
  }
  function alloy(ctx, x, y, angle, length) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(length/2,1);
    ctx.lineJoin='round';
    path(ctx,'M-.38 -.065H.24V.065H-.38Z','#596981',ink,.04);
    path(ctx,'M.17 -.16L1.43 -.16L2 -.065L1.63 .14L.42 .19L.18 .09Z','#95abc0',ink,.052);
    path(ctx,'M.22 -.11H1.4L1.88 -.062L1.45 .02H.39Z','#374b64');
    path(ctx,'M.24 .04H1.54L1.98 -.062L1.61 .13L.44 .17Z','#f3fcff');
    path(ctx,'M.43 -.057H1.39L1.52 -.025H.48Z','#59ecff');
    path(ctx,'M.04 -.27L.21 -.23L.28 .18L.11 .31L.022 .19Z','#f8b543',ink,.045);
    oval(ctx,-.07,0,.143,.146,'#384961',ink,.043);
    oval(ctx,-.07,0,.078,.078,'#b4cada');
    ctx.restore();
  }
  function pod(ctx, side, flash, tube=0) {
    ctx.save();
    ctx.lineJoin='round';
    path(ctx,'M-.62 -.32L-.39 -.47H.4L.72 -.28V.28L.4 .47H-.39L-.62 .32Z','#61758e',ink,.065);
    path(ctx,'M-.53 -.32L-.34 -.4H.35L.54 -.29H.03L-.09 -.09H-.53Z','#c8dae5');
    path(ctx,'M-.47 .04H-.21L-.35 .3H-.56Z',teams[side].main);
    path(ctx,'M-.13 -.37H.59L.72 -.28V.28L.59 .37H-.13Z','#1a2133',ink,.041);
    for (let i=0;i<8;i++) {
      const x=.08+Math.floor(i/4)*.34,y=(i%4-1.5)*.165;
      oval(ctx,x,y,.102,.073,'#8095a5');
      oval(ctx,x+.015,y,.078,.051,i===tube && flash>0?'#fffab2':'#ec5b32',ink,.02);
    }
    if (flash>0) {
      ctx.globalAlpha*=flash;
      ctx.translate(.69,(tube%4-1.5)*.165);
      glow(ctx,0,0,.36,'#ff9522e0');
      path(ctx,'M0 -.068L.43 0L0 .068Z','#fff7b0');
    }
    ctx.restore();
  }
  function wanderer(ctx, side) {
    // The same plain ball as Joe, with a low straw hat and a team ribbon.
    oval(ctx, 0, 0, 1, 1, '#c8cdab', ink, .062);
    oval(ctx, -.06, -.08, .92, .92, '#f7f3d9');
    path(ctx,'M-.96 -.31Q-.04 .12 .99 -.13L.89 -.52H-.83Z','#b8af8c');
    ctx.save();
    ctx.rotate(.06);
    path(ctx,'M-1.35 -.31L-.14 -1.24Q0 -1.32 .14 -1.24L1.35 -.31Q0 -.06 -1.35 -.31Z','#ad814d',ink,.065);
    path(ctx,'M-1.18 -.37L-.11 -1.2Q0 -1.26 .11 -1.2L.75 -.34Q0 -.26 -1.18 -.37Z','#ddbb79');
    path(ctx,'M-.85 -.55L-.15 -1.13L-.58 -.59Z','#f6dea0');
    path(ctx,'M-.42 -1.03Q0 -1.11 .42 -1.03L.62 -.87Q0 -.96 -.62 -.87Z',teams[side].main,ink,.04);
    path(ctx,'M-1.36 -.35Q0 -.45 1.36 -.35L1.42 -.24Q0 -.14 -1.42 -.24Z','#795432',ink,.05);
    ctx.restore();
  }
  // Vector trefoil stays legible on devices without the radiation glyph.
  function trefoil(ctx,x,y,r,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(r,r);
    oval(ctx,0,0,.21,.21,color);
    for (let i=0;i<3;i++) {
      ctx.beginPath();
      ctx.arc(0,0,1,-Math.PI/3,0);
      ctx.arc(0,0,.34,0,-Math.PI/3,true);
      ctx.closePath();
      ctx.fillStyle=color;
      ctx.fill();
      ctx.rotate(tau/3);
    }
    ctx.restore();
  }
  function planner(ctx,side,time) {
    // Yellow containment hood, tinted faceplate and one compact filter.
    oval(ctx,0,0,1,1,'#b46e25',ink,.065);
    oval(ctx,-.04,-.06,.93,.91,'#ffc849');
    path(ctx,'M-.8 -.45Q-.55 -.96 .17 -.92Q-.34 -.83 -.55 -.53Z','#fff4b4');
    path(ctx,'M-.98 -.29L-.65 -.33V.21L-.99 .25Z','#424659',ink,.045);
    path(ctx,'M-.95 -.17L-.74 -.19V.08L-.95 .12Z',teams[side].main);
    path(ctx,'M-.67 -.35Q-.55 -.6 .65 -.52Q1.08 -.49 .97 .08Q.93 .38 .17 .34Q-.77 .37 -.67 -.35Z','#173241',ink,.064);
    path(ctx,'M-.59 -.31Q-.46 -.54 .64 -.45Q.95 -.44 .91 -.14Q.62 .09 -.58 .12Z','#377476');
    path(ctx,'M-.51 -.27Q-.44 -.43 .03 -.4L-.35 -.04H-.53ZM.19 -.39L.34 -.38L.02 -.08H-.1Z','#baf4dd');
    oval(ctx,.44,.58,.33,.31,'#525969',ink,.05);
    oval(ctx,.44,.58,.22,.21,'#192435',ink,.03);
    path(ctx,'M.30 .52H.58M.30 .63H.58',null,'#86959c',.048);
    trefoil(ctx,-.33,.57,.22,ink);
    glow(ctx,.76,-.07,.21+.04*Math.sin(time*4),'#98ff72bf');
    oval(ctx,.76,-.07,.055,.055,'#e5ffb1');
  }
  function littleBoy(ctx) {
    path(ctx,'M-.48 -.07L-.65 -.23H-.4L-.22 -.11V.11L-.4 .23H-.65L-.48 .07Z','#89b84d',ink,.035);
    path(ctx,'M-.45 -.15H.19Q.42 -.14 .61 0Q.42 .14 .19 .15H-.45Z','#e5e8c9',ink,.035);
    path(ctx,'M.23 -.14Q.43 -.13 .60 0Q.43 .13 .23 .14Z','#ffb82c');
    path(ctx,'M-.38 -.14H-.26V.14H-.38Z','#354452');
    trefoil(ctx,-.025,0,.12,ink);
  }
  function knight(ctx,side) {
    const t=teams[side];
    // A single swept horsehair crest, brass brow band and slotted steel visor.
    path(ctx,'M.14 -.88Q-.12 -1.98 -1.25 -1.34Q-1.56 -1.15 -1.79 -.71Q-1.32 -.9 -1.15 -.76Q-.89 -1.21 -.31 -.81Z',t.mid,ink,.072);
    path(ctx,'M-.07 -1.09Q-.61 -1.94 -1.56 -1Q-.87 -1.51 -.07 -1.09',t.main);
    oval(ctx,-.13,-.96,.23,.15,'#ffd989',ink,.055);
    oval(ctx,0,0,1,1,'#535c77',ink,.07);
    oval(ctx,.05,-.08,.94,.88,'#a2b1c7');
    path(ctx,'M-.82 -.36Q-.53 -1.11 .35 -.86Q.73 -.72 .87 -.38Q.08 -.7 -.82 -.36','#e8f4ff');
    path(ctx,'M-.13 -.96L.05 -.96L.34 -.26L.11 -.2Z','#f4c15d',ink,.033);
    path(ctx,'M-.84 -.34Q.06 -.52 .96 -.34L1.07 -.16L.91 .42L.47 .91Q-.21 .92 -.59 .38Z','#73809a',ink,.055);
    path(ctx,'M.27 -.31L.98 -.26L.89 .37L.47 .84Z','#d2deec');
    path(ctx,'M-.76 -.24L.27 -.31L1.03 -.25L.93 .02L.32 .18L-.57 .05Z',ink);
    path(ctx,'M-.51 -.11L.19 -.044L.22 .054Z M.44 -.04L.92 -.15L.45 .05Z',t.light);
    path(ctx,'M-.28 .15L-.17 .17L-.08 .52L-.19 .45Z M-.04 .2L.07 .22L.18 .68L.05 .6Z M.19 .24L.29 .26L.38 .76L.27 .7Z M.53 .22L.62 .2L.57 .64L.49 .72Z M.73 .17L.81 .15L.74 .41L.68 .5Z',ink);
    path(ctx,'M-.79 -.35L.24 -.44L1 -.34L1.05 -.24L.26 -.31L-.79 -.23Z','#ffd583',ink,.033);
    oval(ctx,-.71,-.11,.193,.193,'#efb550',ink,.05);
    oval(ctx,-.74,-.15,.085,.085,'#fff1b1');
  }
  function greatsword(ctx,x,y,angle,length) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.lineJoin='round';
    path(ctx,'M-.44 -.066H.19V.066H-.44Z','#89344a',ink,.05);
    oval(ctx,-.44,0,.105,.105,'#ffd083',ink,.035);
    ctx.save();
    ctx.scale(length,1);
    path(ctx,'M.08 -.164L.77 -.128L1 0L.77 .128L.08 .164Z','#f5fbff',ink,.026);
    path(ctx,'M.09 0H.993L.77 .128L.09 .164Z','#8397b7');
    path(ctx,'M.08 -.071L.81 0L.08 .071Z','#ba1836');
    ctx.restore();
    path(ctx,'M.04 -.37L.32 -.46L.18 -.16V.16L.32 .46L.04 .37L-.05 0Z','#ffcd6c',ink,.045);
    oval(ctx,.086,0,.139,.139,'#ffce70',ink,.036);
    oval(ctx,.086,0,.085,.085,'#ce1234');
    ctx.restore();
  }
  function body(ctx, kind, side, time, flip, flash=0) {
    ctx.save();
    ctx.lineJoin = 'round';
    if (flip) ctx.scale(-1, 1);
    if (kind === 'samurai') {
      wanderer(ctx, side);
    } else if (kind === 'lastKnight') {
      knight(ctx,side);
    } else if (kind === 'majorJoe') {
      soldier(ctx, side);
    } else if (kind === 'robot333') {
      robot(ctx,side,time);
    } else if (kind === 'nuclearPlanner') {
      planner(ctx,side,time);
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
    path(ctx, 'M.18 -.055 Q.86 -.11 1.53 -.20 Q1.40 -.045 1.29 .015 Q.74 .105 .18 .065Z', '#859bac', ink, .045);
    path(ctx, 'M.21 .02Q1.24 .025 1.49 -.17L1.28 .002Q.66 .092 .21 .051Z', '#f4fcff');
    path(ctx, 'M-.38 -.055H.20V.055H-.38Z', '#35363c', ink, .04);
    path(ctx, 'M-.43 -.085H-.34V.085H-.43Z M.10 -.14H.19V.14H.10Z', '#b59a70', ink, .035);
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
    if (kind === 'robot333') {
      ctx.save();
      ctx.scale(side ? -1 : 1, 1);
      for (const sign of [-1,1]) {
        ctx.save();
        ctx.translate(1.12*sign,-.60 + Math.sin(time*2.2)*.04);
        ctx.rotate(-.44);
        ctx.scale(.87,.87);
        pod(ctx,side,0);
        ctx.restore();
      }
      ctx.restore();
    }
    if (kind === 'nuclearPlanner') {
      ctx.save();
      ctx.scale(side ? -1 : 1,1);
      ctx.translate(-1.13,-.32+.035*Math.sin(time*2));
      ctx.rotate(-1.98);
      ctx.scale(1.92,1.92);
      littleBoy(ctx);
      ctx.restore();
    }
    body(ctx, kind, side, time, side === 1);
    if (kind === 'lastKnight') {
      ctx.scale(side ? -1 : 1, 1);
      greatsword(ctx,.84,.52,-.94+.025*Math.sin(time*2),2.25);
    }
    if (kind === 'samurai') {
      ctx.scale(side ? -1 : 1, 1);
      sword(ctx, .82, .48, -.88, 1.55, side);
    } else if (kind === 'majorJoe') {
      ctx.scale(side ? -1 : 1, 1);
      ctx.translate(.02, .32 + Math.sin(time * 2.2) * .028);
      rifle(ctx, -.18 + Math.sin(time * 2.2) * .018, 0, 0, Math.max(0, Math.cos(time * 1.6)) ** 32 * .66);
    } else if (kind === 'robot333') {
      ctx.scale(side ? -1 : 1, 1);
      alloy(ctx,.71,.65,-.86+Math.sin(time*2.2)*.02,2.4);
    }
    ctx.restore();
  }
  return { teams, greatsword, trefoil, littleBoy, oval, glow, path, portrait, body, sword, rifle, wounds, alloy, pod };
})();
if (typeof module !== 'undefined') module.exports = Art;
