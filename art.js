// Fighter artwork uses a unit circle. The grip and blade rotate about the same hand.
const Art = (() => {
  const tau = Math.PI * 2;
  const palette = {
    health:'#ff3948', light:'#e2e7ff', glow:'#a8e5ff', robot:'#53dadd',
    knight:{light:'#7485a7',main:'#3d4c6c',mid:'#293454',low:'#13182c'},
    door:{light:'#b49b8e',low:'#553536',frame:'#ccb3a1'}
  };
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
    path(ctx, 'M-.8 -.51L-.65 -.49L-.67 -.29L-.83 -.32Z', '#abbc8b');
    path(ctx, 'M-1.09 -.36Q-.18 -.18 1.04 -.4L1.13 -.23Q.25 -.01 -1.12 -.18Z', '#75884b', ink, .055);
    path(ctx, 'M-.98 -.31Q0 -.16 .98 -.35', null, '#bec88a', .036);
    path(ctx, 'M.19 -1.04L.27 -.84L.5 -.83L.32 -.68L.38 -.46L.19 -.59L0 -.46L.06 -.68L-.12 -.83L.11 -.84Z', '#ffdb73', '#363823', .042);
  }
  function robot(ctx, side, time) {
    // Ceramic shell, recessed visor and three illuminated vents.
    const trim = palette.robot;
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
    path(ctx,'M-.47 .04H-.21L-.35 .3H-.56Z',palette.robot);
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
    // The same plain ball as Joe, with a low straw hat and a crimson ribbon.
    oval(ctx, 0, 0, 1, 1, '#c8cdab', ink, .062);
    oval(ctx, -.06, -.08, .92, .92, '#f7f3d9');
    path(ctx,'M-.96 -.31Q-.04 .12 .99 -.13L.89 -.52H-.83Z','#b8af8c');
    ctx.save();
    ctx.rotate(.06);
    path(ctx,'M-1.35 -.31L-.14 -1.24Q0 -1.32 .14 -1.24L1.35 -.31Q0 -.06 -1.35 -.31Z','#ad814d',ink,.065);
    path(ctx,'M-1.18 -.37L-.11 -1.2Q0 -1.26 .11 -1.2L.75 -.34Q0 -.26 -1.18 -.37Z','#ddbb79');
    path(ctx,'M-.85 -.55L-.15 -1.13L-.58 -.59Z','#f6dea0');
    path(ctx,'M-.42 -1.03Q0 -1.11 .42 -1.03L.62 -.87Q0 -.96 -.62 -.87Z','#bc384b',ink,.04);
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
    path(ctx,'M-.95 -.17L-.74 -.19V.08L-.95 .12Z','#9bd461');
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
  function knight(ctx,side,time) {
    const t=palette.knight;
    // Blackened steel. Only the raised edges catch the light against the arena.
    const rim='#828d9d', bevel='#485262', shadow='#111520', seam='#05070d';
    const steel=ctx.createLinearGradient(-.92,-.16,.84,-.68);
    steel.addColorStop(0,'#171c25');
    steel.addColorStop(.33,'#485260');
    steel.addColorStop(.49,'#252d3a');
    steel.addColorStop(.69,'#101521');
    steel.addColorStop(1,'#363f4f');
    const brass='#947956',highlight='#d6bf93';
    ctx.save();
    ctx.translate(-.15,-.91);
    ctx.rotate(.032*Math.sin(time*2.5));
    path(ctx,'M.2 -.06C.08 -.7 -.67 -.83 -1.15 -.43Q-1.45 -.14 -1.95 -.05L-1.47 .04L-1.74 .22Q-1.24 .19 -1.05 .1L-1.22 .34Q-.41 -.23 -.14 .15Z',t.low,t.mid,.032);
    path(ctx,'M.13 -.09Q-.22 -.76 -.91 -.24Q-1.25 .02 -1.69 -.05C-1.02 -.13 -.96 -.86 -.2 -.51Q.05 -.4 .13 -.09',t.main);
    path(ctx,'M.12 -.06Q-.19 -.69 -.97 -.15L-1.44 .12Q-1.16 .11 -.77 -.05Q-.38 -.24 -.11 .05Z',t.mid);
    path(ctx,'M-.02 -.32Q-.42 -.81 -1.18 -.28Q-.45 -.94 .02 -.3',t.light);
    ctx.restore();
    path(ctx,'M-.39 -.94L-.37 -1.12L-.08 -1.24L.13 -.93Z',brass,seam,.05);
    path(ctx,'M-.33 -1.09L-.1 -1.17L-.24 -.99Z',highlight);
    oval(ctx,0,0,1,1,shadow,bevel,.042);
    oval(ctx,0,-.012,.966,.965,steel);
    path(ctx,'M-.93 -.27Q-.63 -1.035 .1 -.953Q-.53 -.92 -.93 -.27',rim);
    path(ctx,'M-.96 .1Q-.66 .87 .37 .8L.17 .98Q-.74 1.03 -.96 .1Z',shadow,seam,.04);
    path(ctx,'M-.88 .34Q-.59 .85 .08 .95Q-.68 .89 -.88 .34',bevel);
    // A fluted crown and a raised, tapered ridge lead into the visor.
    path(ctx,'M-.71 -.35Q-.53 -.83 -.2 -.92L-.46 -.38Z M.48 -.31L.38 -.87Q.69 -.67 .78 -.42Z',shadow);
    path(ctx,'M-.66 -.42Q-.48 -.81 -.21 -.92Q-.45 -.76 -.58 -.4Z M.53 -.35L.4 -.85L.62 -.38Z',bevel);
    path(ctx,'M-.34 -.93L-.14 -1.055Q.25 -1 .48 -.27L.13 -.23Q.03 -.77 -.34 -.93Z','#252b37',seam,.044);
    path(ctx,'M-.32 -.93L-.14 -1.03Q.13 -.86 .3 -.28L.16 -.26Q.03 -.77 -.32 -.93Z',bevel);
    path(ctx,'M-.28 -.95L-.14 -1.03Q.13 -.86 .3 -.28Q.025 -.91 -.15 -.961Z','#a4afbb');
    // The opening stays completely empty, even at portrait scale.
    path(ctx,'M-.85 -.28L.28 -.16L1.035 -.33L1.044 .135L.28 .47L-.76 .18Z','#020307');
    path(ctx,'M-.96 -.55L.055 -.33L.31 -.54L.56 -.33L1 -.565L1.09 -.28L.32 -.005L-.81 -.21Z',shadow,seam,.045);
    path(ctx,'M-.93 -.514L.09 -.291L.31 -.49L.55 -.293L.98 -.526L1.024 -.4L.32 -.13L-.815 -.32Z',bevel);
    path(ctx,'M-.93 -.514L.09 -.291L.31 -.49L.55 -.293L.98 -.526L.55 -.23L.31 -.41L.1 -.234Z',rim);
    path(ctx,'M-.78 -.304L.32 -.102L1.023 -.383L1.04 -.32L.32 -.047L-.78 -.25Z','#353b46');
    path(ctx,'M.31 -.538L.5 -.262L.32 .015L.12 -.26Z',shadow,seam,.032);
    path(ctx,'M.31 -.499L.32 -.05L.155 -.26Z',rim);
    path(ctx,'M.31 -.499L.464 -.26L.32 -.05Z',bevel);
    path(ctx,'M.31 -.385L.366 -.253L.316 -.167L.26 -.253Z',brass);
    // Folded cheek plates and deeply cut vents on both sides of the bevor.
    path(ctx,'M-.77 -.075L.32 .26L1.055 -.055L.96 .422L.42 .925L.22 .955L-.535 .62Z','#262d39',seam,.055);
    path(ctx,'M-.71 -.014L.29 .298L.32 .82L-.54 .494Z','#36404e');
    path(ctx,'M.37 .286L1.012 .004L.91 .393L.42 .863Z','#1a202b');
    path(ctx,'M-.72 -.036L.322 .263L1.027 -.012L.977 .091L.325 .373L-.679 .055Z',bevel);
    path(ctx,'M-.72 -.036L.322 .263L1.027 -.012L.984 .036L.321 .313L-.685 .01Z','#98a5b6');
    path(ctx,'M-.57 .44L.32 .79L.94 .35L.411 .878L.25 .905L-.514 .59Z',shadow);
    path(ctx,'M-.522 .577L.318 .9L.92 .388L.42 .92L.247 .938Z',bevel);
    path(ctx,'M-.42 .19L-.312 .22L-.19 .56L-.31 .506Z M-.18 .26L-.07 .29L.039 .672L-.078 .62Z M.048 .334L.156 .36L.24 .765L.126 .711Z M.51 .362L.615 .308L.557 .645L.469 .727Z M.729 .267L.83 .22L.768 .46L.668 .55Z',seam);
    path(ctx,'M.23 .227L.32 .157L.445 .214L.409 .848L.327 .967Z',bevel,seam,.032);
    path(ctx,'M.32 .184L.421 .23L.386 .857L.327 .941Z',shadow);
    path(ctx,'M.265 .242L.32 .184L.327 .941Z',rim);
    // Swept temple fins lock into a single aged brass fastener.
    path(ctx,'M-.72 .19Q-1.05 .095 -1.32 -.495L-1.03 -.34L-1.139 -.648L-.62 -.342Z','#252d39',seam,.048);
    path(ctx,'M-1.13 -.62L-.677 -.333L-.747 -.286Z M-1.31 -.47L-.85 -.24L-.92 -.162Z',rim);
    path(ctx,'M-1.075 -.501L-.817 -.298L-.986 -.34Z M-1.19 -.351L-.88 -.159L-.916 -.074Z',bevel);
    path(ctx,'M-.971 -.225L-.771 -.376L-.541 -.257L-.514 -.035L-.714 .156L-.957 .031Z',bevel,seam,.044);
    path(ctx,'M-.95 -.22L-.768 -.354L-.551 -.247L-.766 -.292Z',rim);
    oval(ctx,-.748,-.114,.143,.143,shadow,seam,.033);
    path(ctx,'M-.748 -.235L-.643 -.115L-.748 -.008L-.855 -.115Z',brass);
    path(ctx,'M-.748 -.235L-.748 -.115L-.855 -.115Z',highlight);
  }
  function greatsword(ctx,x,y,angle,length) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.lineJoin='round';
    const gold='#ffc35c',light='#fff2b5';
    path(ctx,'M-.52 -.08H.12V.08H-.52Z','#6a263c',ink,.048);
    for (let i=0;i<3;i++) {
      const grip=-.42+i*.115;
      path(ctx,`M${grip} -.063l.07 .126`,null,'#cf7056',.034);
    }
    path(ctx,'M-.7 0L-.53 -.151L-.4 0L-.53 .151Z',gold,ink,.039);
    path(ctx,'M-.65 0L-.53 -.093L-.48 0Z',light);
    // Keep the blade socket at the guard even on a full-length attack.
    const h=length-.1;
    ctx.save();
    ctx.translate(.1,0);
    ctx.scale(h,1);
    path(ctx,'M0 -.185L.19 -.206L.79 -.137L1 0L.79 .137L.19 .206L0 .185Z','#e7f5ff',ink,.019);
    path(ctx,'M0 0H1L.78 .135L.19 .196L0 .18Z','#7285ab');
    path(ctx,'M.03 -.137L.18 -.157L.81 -.10L.96 0L.75 -.026L.18 -.068Z','#a8c2de');
    path(ctx,'M0 -.076L.22 -.082L.838 0L.22 .082L0 .076Z','#731734');
    path(ctx,'M0 -.043L.23 -.046L.818 0L.23 .023L0 .028Z','#ff3548');
    path(ctx,'M.09 0L.165 -.064L.245 0L.165 .064Z M.295 0L.336 -.038L.383 0L.336 .038Z',light);
    ctx.restore();
    for (const sign of [-1,1]) {
      ctx.save();
      ctx.scale(1,sign);
      path(ctx,'M-.069 .08L-.015 .349L.34 .552L.251 .317L.355 .325L.129 .094Z',gold,ink,.044);
      path(ctx,'M.012 .305L.315 .513L.192 .344L.245 .339L.088 .188Z','#b85b2c');
      path(ctx,'M.035 .29L.166 .37L.086 .183Z',light);
      ctx.restore();
    }
    path(ctx,'M-.122 0L.067 -.226L.412 0L.067 .226Z',gold,ink,.048);
    path(ctx,'M-.056 0L.079 -.141L.291 0L.079 .141Z','#941536',ink,.026);
    path(ctx,'M-.041 0L.078 -.122L.251 0L.088 .048Z','#ff3545');
    path(ctx,'M-.025 0L.078 -.122L.084 -.016Z','#fff4d0');
    ctx.restore();
  }
  // Commando's lens, unit insignia and gloves are shared across poses.
  function chevrons(ctx,x,y,scale) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    path(ctx,'M-1 -.1L0 -.74L1 -.1V.34L0 -.28L-1 .34Z M-1 .7L0 .08L1 .7V1.14L0 .52L-1 1.14Z','#f0f4ca');
    ctx.restore();
  }
  function commando(ctx,time) {
    const edge='#080e18',rubber='#18222a';
    const lens=ctx.createLinearGradient(0,-.32,0,.29);
    lens.addColorStop(0,'#9b371b');
    lens.addColorStop(.29,'#ff9b1d');
    lens.addColorStop(.55,'#ffe77b');
    lens.addColorStop(.57,'#ff8620');
    lens.addColorStop(1,'#b53817');
    // Helmet aerial, face wrap and angular filter.
    path(ctx,'M-.9 -.32L-1.17 -1.13',null,edge,.096);
    path(ctx,'M-.93 -.35L-1.19 -1.17',null,'#8d9ea4',.033);
    path(ctx,'M-1.15 -1.05L-1.19 -1.18',null,'#58685f',.074);
    oval(ctx,0,0,1,1,rubber,edge,.074);
    path(ctx,'M-.9 -.01Q-.62 .91 .11 .93L.56 .78L.91 .37L.95 -.14Z','#34444a');
    path(ctx,'M-.8 .37L-.05 .6L.12 .95Q-.44 .89 -.8 .37Z M-.51 .23L.07 .44L.01 .54Z',edge);
    path(ctx,'M-.27 .39L.32 .045L.85 .32L.76 .615L.36 .935L-.05 .83Z','#263039',edge,.047);
    path(ctx,'M-.22 .399L.315 .113L.313 .246L-.163 .507Z','#5b6c72');
    path(ctx,'M.316 .111L.804 .337L.752 .414L.316 .246Z','#425059');
    path(ctx,'M-.14 .536L.315 .305L.72 .45L.665 .59L.347 .845L-.015 .746Z',edge);
    path(ctx,'M-.025 .535L.048 .5L.13 .743L.059 .714Z M.117 .462L.201 .416L.269 .775L.19 .755Z M.305 .368L.38 .404L.393 .751L.32 .81Z M.471 .424L.55 .46L.499 .68L.438 .722Z','#617076');

    // Continuous amber lens with a clipped glint that moves across the glass.
    path(ctx,'M-.83 -.33L-.48 -.49L.946 -.391L1.061 -.19L.974 .218L.618 .334L.353 .158L.117 .368L-.472 .288Z',rubber,edge,.07);
    const glass='M-.541 -.267L.169 -.347L.94 -.296L.916 .133L.635 .214L.349 .04L.104 .247L-.364 .185Z';
    path(ctx,glass,lens,edge,.041);
    ctx.save();
    ctx.clip(new Path2D(glass));
    ctx.translate(.18+.6*Math.sin(time*1.45),0);
    path(ctx,'M-.34 .32L0 -.41H.172L-.167 .32Z M-.116 .32L.215 -.41H.26L-.069 .32Z','#fffadb91');
    ctx.restore();
    path(ctx,'M-.496 -.226L.158 -.302L.902 -.258L.164 -.232Z','#fff2a1');
    path(ctx,'M.322 -.332L.413 -.332L.439 .114L.348 .041L.264 .124Z','#9a411a88');
    path(ctx,'M-.348 .176L.095 .224L.287 .104L.112 .264Z M.652 .228L.916 .1L.896 .164Z','#ffba43');
    // Hard shell with discrete camouflage panels, raised side rail and brow.
    path(ctx,'M-1.077 -.143Q-1.02 -1.237 -.078 -1.231Q.723 -1.25 .981 -.559L1.1 -.388L1.07 -.252L.268 -.34L-.489 -.26L-.916 -.037Z','#536745',edge,.073);
    path(ctx,'M-.954 -.49Q-.716 -1.207 .026 -1.17L.332 -1.082L.187 -.833L-.569 -.51Z','#90a66b');
    path(ctx,'M-.937 -.53L-.706 -.669L-.579 -.636L-.52 -.792L-.305 -.818L-.27 -1.09L.04 -1.174L.147 -1.042L-.009 -.924L.053 -.655L-.494 -.484L-.846 -.322Z','#697f51');
    path(ctx,'M-.799 -.813L-.495 -1.036L-.386 -.975L-.424 -.854L-.605 -.825L-.683 -.699Z M.374 -1.057L.649 -.921L.64 -.768L.831 -.684L.92 -.511L.487 -.562L.341 -.801Z M-.36 -.724L-.149 -.737L-.06 -.481L-.328 -.43Z','#394c3b');
    path(ctx,'M-.996 -.468Q-.819 -1.203 .043 -1.174Q-.679 -1.113 -.996 -.468','#d6e5a3');
    path(ctx,'M-.96 -.583L-.354 -.741L-.289 -.493L-.989 -.3Z','#344138',edge,.046);
    for(let i=0;i<4;i++) {
      ctx.fillStyle='#a2b288';ctx.fillRect(-.891+i*.135,-.536-i*.038,.074,.097);
    }
    path(ctx,'M-.581 -.458Q.154 -.683 .975 -.562L1.114 -.364L1.061 -.259Q.202 -.408 -.57 -.25Z','#1b2826',edge,.044);
    path(ctx,'M-.455 -.417Q.165 -.559 .955 -.489L1.036 -.379Q.225 -.489 -.455 -.357Z','#85916a');
    path(ctx,'M-.099 -1.071L.4 -1.091L.526 -.568L.415 -.438L-.047 -.438L-.151 -.584Z','#28332f',edge,.046);
    path(ctx,'M-.086 -1.043L.389 -1.061L.41 -.985L-.093 -.964Z','#9da891');
    path(ctx,'M-.039 -.905L.346 -.924L.412 -.573L.334 -.521H.035L-.047 -.598Z','#111c23');
    chevrons(ctx,.179,-.77,.155);
    // Cushioned ear cup, comms light and flexible boom microphone.
    path(ctx,'M-.931 -.34L-.665 -.48L-.561 -.129',null,edge,.142);
    path(ctx,'M-.931 -.34L-.665 -.48L-.561 -.129',null,'#74817c',.063);
    path(ctx,'M-1.129 -.149L-.962 -.336L-.662 -.355L-.487 -.095L-.489 .257L-.693 .411L-1.012 .361L-1.135 .205Z','#293733',edge,.061);
    path(ctx,'M-1.069 -.113L-.932 -.272L-.714 -.272L-.606 -.082L-.62 .212L-.74 .307L-.987 .248L-1.069 .149Z','#718259');
    path(ctx,'M-1.02 -.064L-.9 -.217L-.746 -.191L-.679 .057L-.803 .203L-.991 .126Z','#42513f');
    path(ctx,'M-.981 -.043L-.903 -.156L-.753 -.127L-.921 -.023Z','#bfcc8a');
    oval(ctx,-.765,.121,.077,.077,edge);
    oval(ctx,-.768,.12,.043,.043,'#81ffc3');
    path(ctx,'M-.808 .287Q-.672 .778 -.101 .621',null,edge,.098);
    path(ctx,'M-.808 .282Q-.652 .713 -.14 .597',null,'#77898c',.034);
    path(ctx,'M-.28 .538L-.055 .452L.027 .566L-.004 .676L-.24 .726Z','#35434a',edge,.044);
    path(ctx,'M-.217 .55L-.067 .501L-.04 .549L-.199 .593Z','#869699');
  }
  function glove(ctx,x,y) {
    ctx.save();ctx.translate(x,y);
    path(ctx,'M-.277 -.08L-.143 -.227L.12 -.186L.238 -.08L.194 .14L.009 .232L-.228 .116Z','#46543e','#0b121a',.053);
    path(ctx,'M-.202 -.054L-.106 -.175L.096 -.14L.162 -.064L-.034 .021Z','#93a474');
    path(ctx,'M.084 -.095L.031 .064M-.011 -.127L-.074 .035M-.109 -.133L-.158 -.01',null,'#273331',.031);
    ctx.restore();
  }
  function sidearm(ctx,recoil=0,flash=0) {
    ctx.save();
    ctx.lineJoin='round';
    ctx.translate(-.145*recoil,0);
    ctx.rotate(-.195*recoil);
    const edge='#080f18';
    path(ctx,'M-.228 -.082H.78V.098H.32L.203 .243L.041 .262L-.018 .522L-.338 .482L-.199 .09Z','#344049',edge,.053);
    path(ctx,'M.048 .085H.257L.174 .204H.05Z',edge);
    path(ctx,'M.355 .09H.713L.662 .203H.369Z','#5b695b',edge,.031);
    ctx.save();ctx.translate(-.105*recoil,0);
    path(ctx,'M-.227 -.237L-.118 -.296H.754L.819 -.194V.016H-.221Z','#9e946d',edge,.046);
    path(ctx,'M-.212 -.229L-.118 -.273H.741L.782 -.224Z','#e4dfb8');
    path(ctx,'M-.22 -.091H.781V.009H-.22Z','#625e49');
    path(ctx,'M-.123 -.292L-.088 -.428H.118L.203 -.292Z',edge);
    path(ctx,'M-.055 -.337V-.394H.084L.133 -.337Z','#86ffd2');
    path(ctx,'M.639 -.281V-.365H.74V-.281Z',edge);
    path(ctx,'M-.075 -.213L-.112 -.069M.009 -.213L-.028 -.069M.098 -.213L.061 -.069M.341 -.154H.635',null,'#393e35',.039);
    ctx.restore();
    path(ctx,'M.787 -.221H.907L.957 -.278H1.52L1.58 -.219V-.014L1.521 .033H.96L.9 -.017H.783Z','#273039',edge,.045);
    path(ctx,'M.94 -.209H1.516V-.148H.94Z','#85949a');
    path(ctx,'M.988 -.237V-.021M1.065 -.237V-.021M1.442 -.237V-.021',null,'#10171f',.042);
    glove(ctx,-.118,.212);
    if(flash>0) {
      ctx.translate(1.58,-.117);
      ctx.globalAlpha*=flash;
      glow(ctx,0,0,.62,'#ff8535ec');
      ctx.scale(.5+.5*flash,.75+.25*flash);
      path(ctx,'M0 -.084L.332 -.271L.239 -.086L1.08 .007L.27 .089L.453 .29L0 .099Z','#ffb43e');
      path(ctx,'M0 -.072L.738 .006L0 .068Z','#fffce5');
    }
    ctx.restore();
  }
  function fieldKnife(ctx) {
    ctx.save();ctx.lineJoin='round';
    path(ctx,'M-.74 -.115H.034V.115H-.74L-.82 0Z','#434f39',ink,.044);
    path(ctx,'M-.691 -.104V.106M-.606 -.104V.106',null,'#92a074',.032);
    path(ctx,'M0 -.174H.882L1.073 -.098L1.54 0L1 .203H0Z','#7391a4',ink,.055);
    path(ctx,'M.037 -.114L.816 -.112L1.019 -.047L1.346 .002L.152 .016Z','#2b465a');
    path(ctx,'M.083 .081L.961 .082L1.54 0L1.006 .193H.083Z','#defaff');
    path(ctx,'M.184 -.168L.239 -.086L.298 -.168L.35 -.086L.408 -.168L.459 -.086L.522 -.168',null,ink,.031);
    path(ctx,'M-.071 -.32H.042L.095 .226L.017 .305H-.069Z','#819062',ink,.04);
    glove(ctx,-.326,.044);
    ctx.restore();
  }
  function explorer(ctx,time) {
    // A broad felt hat, a folded scarf and a brass compass on the hatband.
    oval(ctx,0,0,1,1,'#c9b690',ink,.065);
    oval(ctx,-.05,-.06,.94,.94,'#fff0c8');
    path(ctx,'M-.98 -.25Q-.15 .2 .99 -.12L.94 -.47H-.93Z','#d1b185');
    path(ctx,'M-.73 .44L-1.25 .51L-1.04 .69L-1.18 .91L-.56 .71Z','#197d7b',ink,.047);
    path(ctx,'M-.94 .29Q-.28 .67 .93 .31L.77 .67L.41 .78L.15 1.06L-.43 .91L-.8 .66Z','#14595d',ink,.056);
    path(ctx,'M-.88 .36Q-.16 .7 .84 .4L.59 .58Q-.34 .78 -.79 .56Z','#5ce1bc');
    path(ctx,'M-.61 .62L.11 .82L.57 .62L.16 .98Z','#25958c');
    ctx.save();
    ctx.rotate(.072+.018*Math.sin(time*3));
    oval(ctx,-.03,-.4,1.34,.26,'#855130',ink,.066);
    path(ctx,'M-1 -.47L-.8 -1.17Q-.76 -1.4 -.45 -1.33L-.09 -1.24L.5 -1.35Q.7 -1.39 .77 -1.17L.97 -.44Z','#a26337',ink,.061);
    path(ctx,'M-.85 -.54L-.72 -1.13Q-.7 -1.28 -.47 -1.23L-.08 -1.14L.56 -1.26L.66 -.65Z','#dc9751');
    path(ctx,'M-.61 -1.15L-.16 -1.06L-.54 -.97L-.77 -.78Z','#ffd88c');
    path(ctx,'M-.91 -.81Q0 -.6 .86 -.87L.96 -.53Q.05 -.24 -.99 -.5Z','#553123',ink,.047);
    path(ctx,'M-1.36 -.49Q-.11 -.31 1.29 -.65L1.33 -.47Q.13 -.02 -1.31 -.31Z','#e5ab67',ink,.05);
    path(ctx,'M-1.23 -.42Q-.03 -.28 1.23 -.58',null,'#ffe6a6',.046);
    oval(ctx,.43,-.63,.255,.255,'#ebb058',ink,.04);
    oval(ctx,.43,-.63,.181,.181,'#19383f','#ffecae',.028);
    path(ctx,'M.34 -.42L.37 -.66L.52 -.84L.49 -.61Z','#fff2c6');
    path(ctx,'M.37 -.66L.52 -.84L.49 -.61Z','#f86540');
    ctx.restore();
  }
  // Loot icons share a one-cell silhouette. The cover, handles and lid move
  // independently of the pop-up so each item reads even on a small screen.
  function excavationItem(ctx,kind,p) {
    ctx.save();
    ctx.lineJoin='round';
    const shine=Math.sin(Math.PI*p);
    if(kind==='book') {
      ctx.rotate(-.26+.16*shine);
      path(ctx,'M-.37 -.29H.37V.43H-.32Q-.43 .42 -.43 .31V-.21Z','#1461ac',ink,.06);
      path(ctx,'M-.35 .2H.34V.37H-.34Q-.44 .29 -.35 .2Z','#fff0c0',ink,.033);
      path(ctx,'M-.28 .3H.32',null,'#c0905b',.02);
      path(ctx,'M.09 .28H.24V.54L.17 .48L.09 .54Z','#ec4a52',ink,.027);
      ctx.translate(-.04*shine,-.03*shine);
      path(ctx,'M-.43 .29V-.35Q-.43 -.44 -.32 -.44H.38V.22H-.32Q-.41 .22 -.43 .29Z','#2488d0',ink,.05);
      path(ctx,'M-.29 -.43V.2L-.38 .23V-.36Z','#124789');
      path(ctx,'M-.2 -.36H.31V.14H-.2Z','#174a89','#7eecff',.03);
      path(ctx,'M.05 -.32L.1 -.16L.25 -.1L.1 -.05L.05 .1L-.01 -.05L-.15 -.1L-.01 -.16Z','#fff5bd');
      path(ctx,'M-.415 -.28H-.279M-.415 .078H-.279',null,'#f8c35f',.045);
    } else if(kind==='trophy') {
      ctx.rotate(.09*Math.sin(4*Math.PI*p)*(1-p));
      for(const sign of [-1,1]) {
        ctx.save();ctx.scale(sign,1);
        const handle='M.26 -.31H.49Q.54 -.01 .19 .063';
        path(ctx,handle,null,ink,.126);
        path(ctx,handle,null,'#deb3ff',.071);
        ctx.restore();
      }
      path(ctx,'M-.074 .08H.074L.09 .22L.21 .29H-.21L-.09 .22Z','#d397ff',ink,.04);
      path(ctx,'M-.24 .27H.24L.31 .46H-.31Z','#552984',ink,.05);
      path(ctx,'M-.132 .33H.132V.404H-.132Z','#fff7bb');
      path(ctx,'M-.35 -.42H.35Q.34 .118 0 .16Q-.34 .118 -.35 -.42Z','#884ddb',ink,.046);
      path(ctx,'M-.284 -.38H.072L-.066 .102Q-.28 .037 -.284 -.38Z','#d6a2ff');
      path(ctx,'M-.28 -.37Q-.28 -.11 -.165 -.029L-.14 -.37Z','#fff7ff');
      path(ctx,'M0 -.278L.102 -.123L0 .013L-.1 -.123Z','#fffbd4','#824aa5',.02);
      oval(ctx,0,-.412,.376,.085,'#573080',ink,.061);
      oval(ctx,0,-.412,.36,.068,null,'#f3ccff',.045);
    } else {
      const open=Math.min(1,Math.max(0,(p-.14)/.21));
      const lift=.22*(1-(1-open)**3);
      ctx.translate(0,.04);
      ctx.save();
      ctx.translate(0,-lift);
      path(ctx,'M-.47 -.06V-.21Q-.46 -.41 -.29 -.41H.29Q.46 -.41 .47 -.21V-.06Z','#ee9315',ink,.058);
      path(ctx,'M-.4 -.24Q-.38 -.365 -.26 -.365H.27Q.39 -.365 .4 -.24Z','#fff497');
      path(ctx,'M-.32 -.385V-.084M.32 -.385V-.084',null,'#ae580e',.113);
      path(ctx,'M-.32 -.385V-.084M.32 -.385V-.084',null,'#ffdc53',.062);
      ctx.restore();
      if(open>0) {
        ctx.fillStyle='#fff8ac';ctx.fillRect(-.43,-.09-lift,.86,lift+.1);
        for(let i=0;i<6;i++) oval(ctx,-.353+i*.14,-.05-lift*(i%3)*.29,.103,.079,'#ffcf32','#fffaca',.03);
        glow(ctx,0,-.2,.64*open,'#ffdf48f9');
      }
      path(ctx,'M-.47 -.07H.47L.43 .36H-.43Z','#ef9916',ink,.055);
      path(ctx,'M-.43 0H.42V.23H-.41Z','#ffcb30');
      path(ctx,'M-.3 -.03V.33M.3 -.03V.33',null,'#ae580e',.115);
      path(ctx,'M-.3 -.03V.33M.3 -.03V.33M-.45 -.04H.45',null,'#fff6a5',.057);
      path(ctx,'M-.13 -.085H.13V.117L0 .199L-.13 .117Z','#ffe466','#7b390e',.042);
      path(ctx,'M0 -.047L.077 .04L0 .133L-.077 .04Z','#ea5232');
    }
    ctx.restore();
  }
  // Local +X points from the grip to the cutting edge.
  function shovel(ctx,x,y,angle,length,charged=false,time=0) {
    ctx.save();
    ctx.translate(x,y);ctx.rotate(angle);
    ctx.lineJoin='round';
    const neck=length-.88;
    if(charged) {
      const pulse=.5+.5*Math.cos(time*9);
      glow(ctx,length-.38,0,1.28+.46*pulse,'#ff9816ee');
      ctx.save();ctx.translate(neck+.22,0);
      ctx.rotate(time*1.8);
      for(let i=0;i<8;i++){
        ctx.rotate(tau/8);
        ctx.fillStyle=i%2 ? '#fff9a8' : '#ffbd35';
        ctx.fillRect(.76+.09*pulse,-.032,i%2 ? .12 : .28,.064);
      }
      ctx.restore();
    }
    path(ctx,'M-.26 0L-.52 -.24H-.67V.24H-.52Z',null,ink,.14);
    path(ctx,'M-.26 0L-.52 -.24H-.67V.24H-.52Z',null,'#b77a43',.081);
    path(ctx,'M-.67 -.21V.21',null,'#ffc978',.096);
    ctx.fillStyle=ink;ctx.fillRect(-.3,-.104,neck+.41,.208);
    ctx.fillStyle='#ad6334';ctx.fillRect(-.29,-.073,neck+.37,.146);
    ctx.fillStyle='#ffd58b';ctx.fillRect(-.29,-.067,neck+.37,.045);
    glove(ctx,0,.035);
    ctx.translate(neck,0);
    if(charged) {
      ctx.scale(1.14,1.36);
      path(ctx,'M-.04 -.4H.37Q.71 -.36 .9 0Q.71 .36 .37 .4H-.04L.04 .12V-.12Z',null,'#fff8ad',.129);
    }
    path(ctx,'M-.04 -.4H.37Q.71 -.36 .9 0Q.71 .36 .37 .4H-.04L.04 .12V-.12Z',charged?'#ca752a':'#506984',ink,.064);
    path(ctx,'M.04 -.34H.37Q.65 -.29 .83 0L.49 .09L.1 .08Z',charged?'#ffcf54':'#adc8da');
    path(ctx,'M.38 -.38Q.73 -.29 .9 0Q.68 .34 .38 .38L.7 0Z',charged?'#fff7bc':'#f1f8fc');
    path(ctx,'M-.26 -.12L.04 -.13L.57 0L.04 .13L-.26 .12Z',charged?'#ffe795':'#738fa9',ink,.035);
    path(ctx,'M-.2 -.08H.04L.38 0L-.2 -.02Z','#fff7dc');
    if(charged) {
      ctx.fillStyle='#fff5be';ctx.fillRect(-neck+.23,-.038,neck-.49,.076);
      path(ctx,'M.17 -.14L.34 0L.17 .14L.003 0Z','#2ce8c4','#713510',.043);
      ctx.translate(.56,-.33);
      ctx.rotate(time*2.5);
      const glint=.85+.48*Math.sin(time*11);
      ctx.scale(glint,glint);ctx.translate(-.56,.33);
      path(ctx,'M.38 -.22L.54 -.34L.53 -.57L.61 -.38L.82 -.33L.62 -.29L.57 -.13L.52 -.29Z','#fff');
    }
    ctx.restore();
  }
  function gentleman(ctx,side) {
    const t={mid:'#812440',main:'#cf4865'};
    oval(ctx,0,0,1,1,'#19182b',ink,.07);
    oval(ctx,0,0,.96,.96,'#d9ac77');
    oval(ctx,.04,-.045,.9,.9,'#fff1ca');
    oval(ctx,-.28,-.045,.335,.335,'#b5e5f9',ink,.096);
    oval(ctx,-.28,-.045,.335,.335,null,'#f7ca68',.052);
    path(ctx,'M-.51 -.06L-.3 -.27 M-.445 .04L-.33 -.075',null,'#fff',.047);
    path(ctx,'M.04 .36C-.25 .13 -.41 .69 -.78 .32Q-.68 .89 .04 .55Q.76 .89 .86 .32C.49 .69 .33 .13 .04 .36Z','#201b28',ink,.035);
    ctx.save();
    ctx.translate(-.05,-.51);
    ctx.rotate(-.095);
    path(ctx,'M-.64 0L-.78 -.94Q0 -1.12 .78 -.94L.65 0Z','#1c1b2f',ink,.065);
    path(ctx,'M-.68 -.9L-.37 -.91L-.34 -.28L-.59 -.25Z','#46455b');
    oval(ctx,0,-.94,.776,.115,'#37364e',ink,.045);
    path(ctx,'M-.7 -.36Q0 -.23 .7 -.36L.67 -.095Q0 .02 -.67 -.095Z',t.mid,ink,.035);
    path(ctx,'M-.69 -.33Q0 -.2 .69 -.33L.68 -.25Q0 -.12 -.68 -.25Z',t.main);
    oval(ctx,0,0,1.11,.157,'#333347',ink,.06);
    path(ctx,'M-.94 .02Q0 .19 .93 .02',null,'#78768b',.033);
    ctx.restore();
  }
  function cane(ctx,x,y,angle,length) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.lineCap='round';
    for(const [width,color] of [[.17,'#a4adbc'],[.14,'#050509'],[.024,'#353642']]) {
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.beginPath(); ctx.moveTo(-.24,0); ctx.lineTo(length,0); ctx.stroke();
    }
    ctx.fillStyle='#121217';
    ctx.fillRect(length-.13,-.075,.13,.15);
    ctx.fillRect(-.23,-.09,.41,.18);
    oval(ctx,-.33,0,.17,.155,'#07070a','#999fab',.032);
    oval(ctx,-.38,-.05,.077,.05,'#454958');
    oval(ctx,-.4,-.068,.032,.023,'#c9d1dc');
    oval(ctx,0,0,.155,.18,'#fff9e7',ink,.05);
    path(ctx,'M-.054 -.12V0M.024 -.12V0',null,'#b4a89b',.024);
    ctx.restore();
  }
  // Generate a few soft, irregular billows once. Noise is local to the art,
  // so rendering cannot consume a random number from the combat simulation.
  const billows=[];
  function makeBillow(seed) {
    const tile=document.createElement('canvas'), n=112;
    tile.width=tile.height=n;
    const c=tile.getContext('2d'), pixels=c.createImageData(n,n);
    const grid=new Float32Array(4096);
    let state=973+seed*73;
    for(let i=0;i<grid.length;i++){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      grid[i]=state/2147483648-1;
    }
    function noise(x,y) {
      const a=Math.floor(x),b=Math.floor(y);
      let u=x-a,v=y-b;
      u=u*u*(3-2*u);v=v*v*(3-2*v);
      const i=(a+64*b)&4095;
      return (grid[i]*(1-u)+grid[(i+1)&4095]*u)*(1-v)+
        (grid[(i+64)&4095]*(1-u)+grid[(i+65)&4095]*u)*v;
    }
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){
      const u=(2*x+1)/n-1,v=(2*y+1)/n-1;
      const r=Math.sqrt(u*u+v*v);
      if(r>=1) continue;
      const a=3.5*u+noise(u*3,v*3)*.78,b=3.5*v+noise(u*3+9,v*3)*.78;
      const grain=noise(a,b)+.54*noise(a*2.1,b*2.1)+.28*noise(a*4.3,b*4.3)+.14*noise(a*9,b*9);
      const d=r+grain*.16;
      const opacity=Math.max(0,Math.min(1,(.88-d)*3.8,(1-r)*6));
      const edge=Math.exp(-47*(d-.68)**2);
      const light=3+Math.max(0,grain*9)+edge*(53-32*v-15*u);
      const i=4*(y*n+x);
      pixels.data[i]=light*.85;
      pixels.data[i+1]=light*.94;
      pixels.data[i+2]=light*1.11+3;
      pixels.data[i+3]=255*opacity*opacity*(3-2*opacity);
    }
    c.putImageData(pixels,0,0);
    return tile;
  }
  function puff(ctx,i,x,y,r,alpha=1) {
    const id=i%5;
    const tile=billows[id] || (billows[id]=makeBillow(id));
    const base=ctx.globalAlpha;
    ctx.globalAlpha=base*Math.min(1,alpha);
    ctx.drawImage(tile,x-r,y-r,r*2,r*2);
    ctx.globalAlpha=base;
  }
  // The outer wisps evaporate individually; the dense center survives at low HP.
  function blackCloud(ctx,time,density=1,orb=false,flash=0) {
    const hp=Math.min(1,Math.max(0,density));
    const scale=.4+.6*Math.sqrt(hp);
    ctx.save();
    ctx.scale(scale,scale);
    const t=time*(orb?1.7:1);
    glow(ctx,0,0,1.36,orb?'#6b7d9fc4':'#adc6e3f0');
    puff(ctx,2,0,0,1.25);
    for(let layer=0;layer<3;layer++){
      const count=(orb?[24,14,7]:[15,9,5])[layer];
      const drift=layer===1 ? -.54 : .42;
      for(let i=0;i<count;i++){
        const seed=i*17.37+layer*3.57;
        const mass=Math.min(1,Math.max(0,(hp-((i*7+layer*13)%23)/30+.20+layer*.16)*4));
        if(!mass) continue;
        const a=tau*i/count+t*drift+.17*Math.sin(t*2.65+seed);
        const pulse=Math.sin(4.4*t+seed);
        const d=.81-.27*layer+.082*Math.cos(t*3.2+seed)-.038*pulse;
        const r=(.47+.07*layer+.11*pulse)*(orb ? .84 : 1)*(.62+.38*mass);
        puff(ctx,i+layer,Math.cos(a)*d,Math.sin(a)*d,r,mass);
      }
    }
    puff(ctx,4,.04*Math.sin(t*4),-.06*Math.cos(t*3),.57+.09*Math.sin(t*4.9),.88);
    if(flash>0) glow(ctx,0,0,1.04,'#d2e8ff'+Math.round(Math.min(1,flash)*180).toString(16).padStart(2,'0'));
    ctx.restore();
  }
  function horror(ctx,opening) {
    if(opening) {
      ctx.save();ctx.scale(opening,1);
      path(ctx,'M-.91 -.94Q0 -1.16 .91 -.94V.94Q0 .69 -.91 .94Z','#000');
      ctx.restore();
    }
    for(const sign of [-1,1]) {
      ctx.save();
      ctx.scale(sign,1);
      ctx.beginPath();ctx.rect(0,-1.2,2.2,2.4);ctx.clip();
      ctx.translate(opening*.88,0);
      ctx.rotate(opening*.095);
      if(opening) for(let j=-4;j<=4;j++) {
        const y=j*.192;
        path(ctx,`M.03 ${y-.12}Q-.23 ${y-.04} ${-.44-.18*Math.cos(j*2)} ${y+.13}Q-.17 ${y+.09} .03 ${y+.107}Z`,'#000');
      }
      ctx.beginPath();ctx.rect(0,-1.1,1.1,2.2);ctx.clip();
      oval(ctx,0,0,1,1,'#c8cdab',ink,.062);
      oval(ctx,-.06*sign,-.08,.92,.92,'#f7f3d9');
      path(ctx,'M0 -.77L.453 .623L-.732 -.238H.732L-.453 .623Z',null,'#000',.127);
      ctx.restore();
    }
  }
  function body(ctx, kind, side, time, flip, flash=0, opening=0, density=1) {
    ctx.save();
    ctx.lineJoin = 'round';
    if (flip) ctx.scale(-1, 1);
    if (kind === 'samurai') {
      wanderer(ctx, side);
    } else if (kind==='treasureHunter') {
      explorer(ctx,time);
    } else if (kind==='gww') {
      blackCloud(ctx,time,density,false,flash);
    } else if (kind==='horrorMan') {
      horror(ctx,opening);
    } else if (kind === 'doorMan') {
      gentleman(ctx,side);
    } else if (kind==='commando') {
      commando(ctx,time);
    } else if (kind === 'lastKnight') {
      knight(ctx,side,time);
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
    if (flash > 0 && kind!=='gww') {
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
    oval(ctx, 190, 190, 94, 11, '#24252c', '#666782', 1.5);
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
    if (kind==='doorMan') ctx.translate(0,.08);
    if (kind==='treasureHunter') ctx.translate(-.15*(side ? -1 : 1),.1+.024*Math.sin(3*time));
    if (kind==='commando') ctx.translate(0,.06+.028*Math.sin(time*2.6));
    body(ctx, kind, side, time, side === 1);
    if (kind==='treasureHunter') {
      ctx.scale(side ? -1 : 1,1);
      shovel(ctx,1.01,.5,-.94+.046*Math.sin(time*3),2.23);
    }
    if (kind==='commando') {
      ctx.scale(side ? -1 : 1,1);
      ctx.save();
      ctx.translate(-1.133,.27);
      ctx.rotate(-2.27+.035*Math.sin(time*2.6));
      ctx.scale(.82,.82);
      fieldKnife(ctx);
      ctx.restore();
      ctx.translate(1.03,.455);
      ctx.rotate(-.66+.038*Math.sin(time*2.6));
      sidearm(ctx);
    }
    if (kind==='doorMan') {
      ctx.scale(side ? -1 : 1,1);
      cane(ctx,1.02,.14,1.32+.035*Math.sin(time*2),.98);
    }
    if (kind === 'lastKnight') {
      ctx.scale(side ? -1 : 1, 1);
      greatsword(ctx,.94,.56,-.91+.025*Math.sin(time*2),2.44);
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
  return { puff, blackCloud, palette, chevrons, glove, fieldKnife, sidearm, shovel, excavationItem, cane, greatsword, trefoil, littleBoy, oval, glow, path, portrait, body, sword, rifle, wounds, alloy, pod };
})();
if (typeof module !== 'undefined') module.exports = Art;
