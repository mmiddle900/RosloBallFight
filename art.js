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
  function plainBall(ctx) {
    oval(ctx, 0, 0, 1, 1, '#c8cdab', ink, .062);
    oval(ctx, -.06, -.08, .92, .92, '#f7f3d9');
  }
  function soldier(ctx, side) {
    // Keep the ball plain. The rolled rim, band and badge carry the silhouette.
    plainBall(ctx);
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
    plainBall(ctx);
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
  function knight(ctx,time) {
    // Short crest, with the scarf tucked against the ball.
    ctx.save();
    ctx.translate(.02,-1.06);
    ctx.rotate(.04*Math.sin(time*2.5));
    path(ctx,'M.08 .02Q-.04 -.69 -.84 -.4L-1.26 -.22L-.99 -.19L-1.17 .02Q-.61 -.26 -.13 .12Z','#374667',ink,.055);
    path(ctx,'M0 -.09Q-.31 -.66 -1.05 -.26Q-.3 -.5 0 -.09','#8593b3');
    ctx.restore();
    plainBall(ctx);
    // One continuous shell wraps the temples. Leave the lower face open.
    path(ctx,'M-.16 -1.02L-.12 -1.22H.13L.18 -1.02Z','#bb965f',ink,.045);
    path(ctx,'M-1.035 -.08Q-1.04 -1.08 .04 -1.12Q.99 -1.04 1.035 -.12L.95 .33L.76 .53L.72 .06Q.12 .22 -.58 .06L-.7 .61L-.96 .35Z','#303949',ink,.064);
    path(ctx,'M-.94 -.25Q-.86 -.95 -.07 -1.04L-.34 -.31Z','#53627a');
    path(ctx,'M-.82 -.35L-.53 -.87L-.36 -.94L-.54 -.29Z M.52 -.9L.78 -.65L.9 -.29L.66 -.34Z','#222b3e');
    path(ctx,'M-.1 -1.1Q.13 -.82 .08 -.23L.32 -.21Q.23 -.92 .09 -1.1Z','#78869b',ink,.04);
    path(ctx,'M-.06 -1.06Q.14 -.75 .14 -.31',null,'#b4c2cd',.035);
    path(ctx,'M-.89 -.17L.16 -.03L1.02 -.19L.98 .02L.16 .21L-.81 .05Z','#111622',ink,.04);
    path(ctx,'M-.99 -.36L.16 -.21L1 -.39L1.04 -.15L.16 .045L-.99 -.13Z','#4b586d',ink,.055);
    path(ctx,'M-.94 -.31L.16 -.16L.98 -.34',null,'#9daec1',.045);
    path(ctx,'M.15 -.43L.34 -.17L.16 .12L-.05 -.15Z','#929eb0',ink,.043);
    path(ctx,'M.15 -.31L.24 -.16L.16 .002L.05 -.15Z','#c49451');
    path(ctx,'M-.98 -.09L-.54 .025L-.61 .65L-.92 .42Z M.76 .03L1.01 -.09L.94 .37L.73 .57Z','#495770',ink,.048);
    path(ctx,'M-.85 .13L-.8 .36M-.72 .16L-.69 .42M.88 .11L.85 .32',null,ink,.055);
    path(ctx,'M-.85 .03L-1.32 -.45L-1.06 -.4L-1.19 -.7L-.69 -.4Z','#7787a0',ink,.052);
    oval(ctx,-.83,-.18,.17,.17,'#343d50',ink,.04);
    path(ctx,'M-.83 -.3L-.73 -.18L-.83 -.06L-.93 -.18Z','#d0ad6d');
    path(ctx,'M-.76 .59Q-.04 .96 .73 .6L.55 .91Q-.11 1.2 -.69 .87Z','#313d60',ink,.046);
    path(ctx,'M-.62 .73Q-.12 .94 .41 .79Q-.04 1.03 -.62 .73','#7585a5');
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
  function commando(ctx) {
    plainBall(ctx);
    path(ctx,'M-.96 -.24Q-.13 .09 .98 -.28L.87 -.52H-.87Z','#aaae91');
    path(ctx,'M-.92 -.26Q-1.29 -.27 -1.19 -.67Q-1.07 -1.16 .15 -1.19Q1.08 -1.29 .94 -.38Z','#285543',ink,.065);
    path(ctx,'M-1.11 -.62Q-.95 -1.12 .35 -1.12Q-.43 -.98 -.64 -.63Z','#548165');
    path(ctx,'M-.93 -.43Q-.06 -.29 .94 -.55L.97 -.33Q.12 -.09 -.93 -.23Z','#202e2a',ink,.047);
    // Helmet gear sits high to leave the plain ball visible.
    path(ctx,'M-.89 -.6L-.74 -.95L-.54 -.94L-.43 -1.08L-.22 -1.1L-.28 -.82L-.55 -.76L-.6 -.57Z M.63 -1.08L.82 -.99L.9 -.69L.69 -.8Z','#183f34');
    path(ctx,'M.05 -1.1L.55 -1.12L.61 -.69L.1 -.63Z','#162925',ink,.036);
    chevrons(ctx,.33,-.91,.155);
    path(ctx,'M-.96 -.56L-.49 -.69L-.46 -.46L-.96 -.33Z','#34443b',ink,.04);
    path(ctx,'M-.84 -.54L-.81 -.42M-.69 -.58L-.66 -.46',null,'#9cac89',.055);
    // Curved cloth wraps the lower half behind the goggles and headset.
    ctx.save();
    ctx.beginPath();
    ctx.arc(0,0,1,0,Math.PI);
    ctx.bezierCurveTo(-.64,.3,-.12,.39,.23,.18);
    ctx.quadraticCurveTo(.72,.33,1,0);
    ctx.closePath();
    ctx.fillStyle='#65784b';ctx.fill();
    ctx.clip();
    path(ctx,'M-1 .08L-.69 .24L-.58 .46L-.32 .5L-.43 .74L-.79 .68L-.93 .87Z M.06 .24L.3 .14L.47 .34L.32 .52L.08 .46L-.06 .36Z M.52 .68L.7 .49L1 .52L.92 .91L.48 .98L.35 .84Z','#314937');
    path(ctx,'M-.53 .23L-.2 .27L-.13 .43L-.37 .5Z M-.24 .7L-.02 .54L.17 .62L.12 .76L-.06 .78L-.12 .94L-.34 .88Z M.65 .2L1 .06L.87 .39L.56 .45Z','#a2a972');
    path(ctx,'M-.79 .74L-.51 .66L-.35 .83L-.06 .98L-.53 1.09Z M.11 .98L.21 .79L.42 .74L.51 .96Z','#273e31');
    path(ctx,'M-1 .28Q-.22 1.27 .93 .43L1 1.03H-1Z','#142b2959');
    path(ctx,'M-.95 .09Q-.32 .55 .23 .22Q.68 .36 .96 .11',null,'#c5ce9766',.04);
    ctx.restore();
    path(ctx,'M-1 0C-.64 .3 -.12 .39 .23 .18Q.72 .33 1 0',null,ink,.044);
    // The strap passes under the ear cup and the lens sits below the beret.
    path(ctx,'M-.99 -.15L-.45 -.12V.13L-.98 .15Z','#313d38',ink,.045);
    path(ctx,'M-.64 -.16Q.15 -.27 .97 -.26L1.01 -.03L.89 .25L.48 .31L.23 .14L.015 .31L-.49 .26Z','#1b2732',ink,.057);
    path(ctx,'M-.53 -.085Q.13 -.18 .9 -.17L.82 .17L.5 .21L.23 .02L-.012 .21L-.41 .17Z','#f69a2d');
    path(ctx,'M-.49 -.055L.85 -.14L.84 -.055L-.46 .03Z','#ffbf43');
    path(ctx,'M-.28 -.08L-.11 -.095L-.27 .14H-.4Z M.57 -.13L.72 -.14L.54 .14L.42 .06Z','#ffecac');
    path(ctx,'M-.94 -.23L-1.19 -1.2',null,ink,.082);
    path(ctx,'M-.94 -.23L-1.19 -1.2',null,'#98a5a3',.032);
    path(ctx,'M-.91 -.13L-.75 -.48',null,'#39453d',.14);
    oval(ctx,-.9,.015,.28,.34,'#374639',ink,.065);
    oval(ctx,-.9,.015,.17,.23,'#768b61',ink,.042);
    oval(ctx,-.86,.09,.054,.054,'#85ffc7');
    path(ctx,'M-.92 .24Q-.8 .64 -.34 .56',null,ink,.081);
    oval(ctx,-.28,.55,.15,.09,'#505f62',ink,.046);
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
  function horror(ctx,opening) {
    for(const sign of [-1,1]) {
      ctx.save();
      ctx.scale(sign,1);
      ctx.beginPath();ctx.rect(0,-1.1,1.6,2.2);ctx.clip();
      ctx.translate(opening*.46,0);
      if(opening) for(let j=-4;j<=4;j++) {
        const y=j*.19;
        path(ctx,`M.03 ${y-.106}L${-.22-.11*Math.cos(j*2)} ${y+.04}L.03 ${y+.106}Z`,'#000');
      }
      ctx.beginPath();ctx.rect(0,-1.1,1.1,2.2);ctx.clip();
      oval(ctx,0,0,1,1,'#c8cdab',ink,.062);
      oval(ctx,-.06*sign,-.08,.92,.92,'#f7f3d9');
      path(ctx,'M0 -.77L.453 .623L-.732 -.238H.732L-.453 .623Z',null,'#000',.127);
      ctx.restore();
    }
  }
  function body(ctx, kind, side, time, flip, flash=0, opening=0) {
    ctx.save();
    ctx.lineJoin = 'round';
    if (flip) ctx.scale(-1, 1);
    if (kind === 'samurai') {
      wanderer(ctx, side);
    } else if (kind==='horrorMan') {
      horror(ctx,opening);
    } else if (kind === 'doorMan') {
      gentleman(ctx,side);
    } else if (kind==='commando') {
      commando(ctx);
    } else if (kind === 'lastKnight') {
      knight(ctx,time);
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
    if (kind==='commando') ctx.translate(0,.06+.028*Math.sin(time*2.6));
    body(ctx, kind, side, time, side === 1);
    if (kind==='commando') {
      ctx.scale(side ? -1 : 1,1);
      ctx.save();
      ctx.translate(-1.26,.39);
      ctx.rotate(-2.13+.035*Math.sin(time*2.6));
      ctx.scale(.82,.82);
      fieldKnife(ctx);
      ctx.restore();
      ctx.translate(1.1,.43);
      ctx.rotate(-.66+.038*Math.sin(time*2.6));
      sidearm(ctx);
    }
    if (kind==='doorMan') {
      ctx.scale(side ? -1 : 1,1);
      cane(ctx,1.02,.14,1.32+.035*Math.sin(time*2),.98);
    }
    if (kind === 'lastKnight') {
      ctx.scale(side ? -1 : 1, 1);
      greatsword(ctx,1.08,.39,-.91+.025*Math.sin(time*2),2.31);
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
  return { palette, chevrons, glove, fieldKnife, sidearm, cane, greatsword, trefoil, littleBoy, oval, glow, path, portrait, body, sword, rifle, wounds, alloy, pod };
})();
if (typeof module !== 'undefined') module.exports = Art;
