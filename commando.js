// Battle art for Commando. Positions are in arena cells except for hand-held
// gear, which shares Art.body's local radius of one. All animation uses game time.
function CommandoFX(ctx) {
  const {path,oval,glow,body,glove,chevrons,sidearm,fieldKnife}=Art;
  const pi=Math.PI, turn=2*pi;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const ease=x=>x*x*(3-2*x);
  const lerp=(a,b,p)=>a+(b-a)*p;
  const edge='#09101b', mint='#72ffca', heat='#ff9d56';

  function arc(r,start,end,color,width) {
    ctx.beginPath();ctx.arc(0,0,r,start,end);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function brackets(r,color,weight) {
    ctx.save();ctx.scale(r,r);
    for(let i=0;i<4;i++) {
      path(ctx,'M.54 1H1V.54',null,color,weight);
      ctx.rotate(pi/2);
    }
    ctx.restore();
  }
  function radio(p,flip) {
    ctx.scale(flip?-1:1,1);
    const lift=ease(clamp(Math.min(p/.14,(1-p)/.12)));
    ctx.translate(1.12-.14*lift,.63-.59*lift);
    ctx.rotate(.49-.64*lift);
    path(ctx,'M.168 -.43V-1.12M-.126 -.46V-.666',null,edge,.108);
    path(ctx,'M.158 -.626V-1.118',null,'#8d9b9b',.047);
    path(ctx,'M-.32 -.419L-.246 -.54H.227L.316 -.434V.468L.211 .585H-.271Z','#3c4e45',edge,.051);
    path(ctx,'M-.231 -.437H.22V-.107H-.231Z','#112126',edge,.03);
    path(ctx,'M-.18 -.384H.166V-.221H-.18Z',mint);
    path(ctx,'M-.165 .003H.167M-.165 .098H.167M-.165 .19H.167',null,edge,.051);
    path(ctx,'M-.325 -.327V-.13',null,heat,.082);
    glove(ctx,-.16,.369);
    ctx.translate(.167,-1.112);
    glow(ctx,0,0,.26,'#83ffb0af');
    oval(ctx,0,0,.054,.054,mint);
    for(let i=0;i<3;i++) {
      const t=(p*2+i/3)%1;
      ctx.globalAlpha=lift*Math.sin(pi*t);
      arc(.16+.84*t,-1.22,.2,mint,.075);
    }
  }
  // A contracting sight marks the start of the burst. Keep it behind the fighter.
  function operation(f,time) {
    const age=time-f.operationAt;
    const p=clamp(age/.28), spread=(1-p)**3;
    const flash=f.attack?.rapid ? 1-clamp(f.attack.age/.095) : 0;
    ctx.save();
    ctx.translate(f.x,f.y);
    ctx.globalAlpha=.43+.32*flash;
    glow(ctx,0,0,1.28+.38*flash,'#ff8b2dd0');
    ctx.rotate(spread*.72);
    if(p<1) {
      ctx.globalAlpha=1-p*p;
      brackets(.76+spread*1.26,'#ffca77',.042);
      for(let i=0;i<8;i++) {
        ctx.rotate(pi/4);
        const x=.98+1.38*spread;
        ctx.fillStyle=i%2 ? '#ff9945' : '#fff5cc';
        ctx.fillRect(x,-.018,.17+.5*spread,.036);
      }
    }
    ctx.globalAlpha=.68+.3*flash;
    const r=.7+.065*flash+.58*spread;
    for(let i=0;i<4;i++){
      ctx.rotate(pi/2);
      arc(r,.32,1.23,'#ffbc62',.036);
    }
    ctx.restore();
  }
  function rapidStrike(e) {
    const t=e.age/e.life, fly=1-(1-t)**3;
    ctx.save();
    ctx.translate(e.x,e.y);
    ctx.rotate(e.angle);
    ctx.globalAlpha=(1-t)**1.6;
    if(e.knife) {
      // Alternate the edges of the thrust, leaving a short tapered wake.
      ctx.scale(1,e.hand);
      ctx.save();
      ctx.scale(e.reach,1);
      path(ctx,'M.07 .21Q.59 -.45 1.18 -.08Q.72 -.21 .07 .29Z','#b4f6ff');
      path(ctx,'M.15 -.04L1.23 0L.12 .15Z','#79e8ff8c');
      ctx.restore();
      ctx.translate(e.reach,0);
      glow(ctx,0,0,.72,'#8deafff5');
    } else {
      // The muzzle blast stays at the firing point as the shooter recoils.
      ctx.translate(1.48,0);
      glow(ctx,0,0,.81,'#ff7625bf');
      if(t<.48) {
        ctx.save();
        ctx.globalAlpha=1-t/.48;
        ctx.scale(.68-.39*t,.62*e.hand);
        path(ctx,'M0 -.09L.53 -.53L.32 -.17L1.85 0L.46 .16L.75 .41L0 .1Z','#ff922a');
        path(ctx,'M0 -.079L.28 -.22L.2 -.09L1.38 0L.25 .1L0 .079Z','#fff6ce');
        ctx.restore();
      }
    }
    for(let i=0;i<9;i++) {
      ctx.save();
      ctx.rotate((i-4)*.29*e.hand);
      ctx.translate(.13+fly*(.42+.53*Math.abs(Math.sin(i*4.7+e.hand))),0);
      ctx.scale(.42+.66*Math.cos(i*1.9)**2,1);
      path(ctx,'M0 -.024L.52 0L0 .024Z',i%2 ? '#fffcdd' : e.knife ? '#66d9ff' : '#ff9638');
      ctx.restore();
    }
    ctx.restore();
  }
  function brace(a) {
    const t=clamp(a.age/a.duration);
    const thrust=a.type==='knife';
    const pulse=thrust ? 1-ease(t) : Math.sin(pi*Math.sqrt(t));
    ctx.rotate(a.angle);
    ctx.translate((thrust ? .32 : -.21)*pulse,0);
    const stretch=(thrust ? .17 : -.11)*pulse;
    ctx.scale(1+stretch,1-stretch);
    ctx.rotate(-a.angle);
  }
  function stab(a) {
    const t=clamp(a.age/a.duration);
    const extension=1-ease(clamp((t-.22)/.78));
    const tip=lerp(2.44,Math.max(2.48,a.reach/Combat.radius-(a.rapid ? .32 : .77)),extension);
    ctx.rotate((a.rapid ? a.hand*.89 : .44)*(1-extension));
    ctx.save();
    ctx.globalAlpha*=extension;
    ctx.scale(tip,1);
    path(ctx,'M.075 0L.88 -.3L1 .01L.84 .21Z','#59dcff55');
    path(ctx,'M.16 -.21L.84 -.31L.73 -.23Z M.01 .28L.79 .19L.69 .25Z','#c9f7ff');
    ctx.restore();
    ctx.translate(tip,0);
    if(t<.56) {
      ctx.save();ctx.globalAlpha*=1-t/.56;
      glow(ctx,0,0,.71,'#b2f9ffe6');
      path(ctx,'M-.94 0L-.11 -.081L.25 -.51L.1 -.06L.49 0L.052 .064L-.26 .56L-.12 .08Z','#efffff');
      ctx.restore();
    }
    const scale=(a.rapid ? 1.19 : 1)+.28*clamp((tip-2.48)/1.64);
    ctx.scale(scale,scale);
    ctx.translate(-1.54,0);
    fieldKnife(ctx);
  }
  function gear(f,opponent,flip) {
    ctx.save();
    ctx.lineJoin='round';
    const a=f.attack;
    if(f.radio) {
      radio(1-f.radio,flip);
    } else {
      const angle=a?.angle ?? (Combat.hidden(opponent)?Combat.facing(f):Combat.direction(f,opponent));
      ctx.rotate(angle);
      if(Math.cos(angle)<0) ctx.scale(1,-1);
      if(a?.type==='knife') stab(a);
      else if(a?.rapid) {
        const t=clamp(a.age/a.duration);
        const kick=Math.sin(pi*Math.sqrt(t));
        ctx.translate(1.12-.2*kick,.125);
        ctx.rotate(-.29*kick);
        ctx.scale(1.18,1.18);
        sidearm(ctx,kick,0);
      } else {
        const recoil=a ? 1-ease(clamp(a.age/Math.min(.15,a.duration))) : 0;
        ctx.translate(1,.115);
        sidearm(ctx,recoil,a?clamp(1-a.age/.068):0);
      }
    }
    ctx.restore();
  }
  function tracer(distance,rapid) {
    if(rapid) {
      distance-=1.48;
      if(distance<=0) return;
    }
    ctx.scale(Math.min(rapid ? 1.6 : 1,distance/2.45),rapid ? 1.55 : 1);
    path(ctx,'M-2.45 0L0 -.106V.106Z','#ff6d275d');
    path(ctx,'M-2.09 0L-.066 -.059L.151 0L-.066 .059Z','#ff9946');
    path(ctx,'M-1.29 0L-.044 -.033L.138 0L-.044 .033Z','#fff8ce');
    glow(ctx,0,0,.19,'#fff6b8b5');
  }
  function immobilized(seconds) {
    const left=clamp(seconds/Combat.knifeRootDuration);
    ctx.save();
    ctx.globalAlpha=clamp(left*6);
    brackets(.544+.154*(1-clamp((1-left)*10)),'#8fe6ff',.089);
    arc(.59,-pi/2,-pi/2+turn*left,'#9deeff',.033);
    ctx.restore();
  }
  function rapid(f,left,y) {
    ctx.save();
    ctx.translate(left,y+(y>f.y?.12:-.145));
    ctx.fillStyle='#101821';
    ctx.fillRect(-.02,-.021,1.14,.154);
    for(let i=0;i<10;i++) {
      ctx.fillStyle=i<f.burst?'#ffb952':'#4c4842';
      ctx.fillRect(i*.11+.01,0,.085,.114);
    }
    ctx.restore();
  }

  // The shapes and light colors distinguish hazards from pickups at phone scale.
  function mine(t) {
    oval(ctx,0,.045,.353,.221,'#202926','#0e141c',.052);
    for(let i=-2;i<=2;i++) {
      const x=i*.121,y=.114-.036*Math.abs(i);
      ctx.fillStyle='#b98949';ctx.fillRect(x-.026,y,.052,.119);
    }
    oval(ctx,0,-.025,.351,.211,'#4a5541','#bfad88',.029);
    oval(ctx,0,-.069,.268,.169,'#1b2325',edge,.027);
    path(ctx,'M-.266 -.112L-.196 -.167L-.154 -.102L-.247 -.027Z M.266 -.112L.196 -.167L.154 -.102L.247 -.027Z','#929c72');
    oval(ctx,0,-.093,.141,.098,'#b42b20','#ff6243',.028);
    const pulse=Math.pow(.5+.5*Math.cos(t*6),4);
    glow(ctx,0,-.113,.218+.19*pulse,'#ff3517d9');
    oval(ctx,0,-.116,.084,.054,'#ffe7b5');
  }
  function medkit() {
    path(ctx,'M-.132 -.184V-.306H.132V-.184',null,'#bde4db',.058);
    path(ctx,'M-.34 -.164L-.263 -.236H.263L.34 -.164V.182L.275 .248H-.275L-.34 .182Z','#124536',edge,.042);
    path(ctx,'M-.32 -.161L-.257 -.222H.252L.317 -.161V.147L.265 .208H-.262L-.32 .147Z','#168060','#95e9c3',.024);
    path(ctx,'M-.309 -.115L-.238 -.192H.235L.305 -.115Z','#41c28d');
    path(ctx,'M-.229 -.195V.204M.229 -.195V.204',null,'#114c40',.055);
    path(ctx,'M-.272 -.055H-.187V.038H-.272Z M.187 -.055H.271V.038H.187Z','#97d7bb');
    path(ctx,'M-.147 0H.147M0 -.147V.147',null,'#f4ffff',.111);
  }
  function supply(item,t,x=item.x,y=item.y,flight=false) {
    ctx.save();ctx.translate(x,y);
    if(!flight) {
      const age=t-item.landed;
      const bounce=age<.22 ? Math.sin(pi*age/.22)*(1-age/.22) : 0;
      oval(ctx,0,.181,.36,.111,'#000b');
      if(!item.mine) glow(ctx,0,0,.494,'#47ffa43d');
      ctx.translate(0,-.148*bounce);
    }
    if(item.mine) mine(t);
    else medkit();
    ctx.restore();
  }
  function packageFlight(item,index,t,p) {
    const start=.265+.065*index, q=clamp((p-start)/(1-start));
    const color=item.mine?'#fd8053':mint;
    ctx.save();
    ctx.translate(item.x,item.y);
    ctx.globalAlpha=.75*(1-q);
    brackets(.36,color,.077);
    ctx.restore();
    if(!q) return;
    // Each parcel keeps its release point as the aircraft flies away.
    const from=flyby(start);
    const x=lerp(from.x-.19,item.x,1-(1-q)**2);
    const y=lerp(from.y+.34,item.y,q*q)-.25*Math.sin(pi*q);
    const open=clamp(q*5)*clamp((1-q)*7);
    ctx.save();ctx.translate(x,y);
    ctx.rotate(.14*Math.sin(pi*q)*(item.x<5?1:-1));
    ctx.save();
    ctx.scale(open,open);
    path(ctx,'M-.453 -.581L-.194 -.116L0 -.624L.194 -.116L.453 -.581',null,'#cddacc',.024);
    path(ctx,'M-.497 -.558C-.448 -1.097 .434 -1.097 .497 -.558Q.239 -.69 0 -.563Q-.236 -.69 -.497 -.558Z','#57684f',edge,.035);
    path(ctx,'M-.146 -.612Q-.099 -.953 0 -.958Q.104 -.958 .146 -.612L0 -.563Z',color);
    path(ctx,'M-.454 -.669Q-.324 -.948 0 -.958Q-.27 -.907 -.454 -.669','#dae2bf');
    ctx.restore();
    ctx.scale(.75+.25*q,.75+.25*q);
    supply(item,t,0,0,true);
    ctx.restore();
  }
  function pickup(e) {
    const p=e.age/e.life;
    ctx.save();ctx.translate(e.x,e.y);
    ctx.globalAlpha=1-p;
    for(let i=0;i<5;i++) {
      const x=.64*Math.sin(i*2.4),y=.56*Math.cos(i*2.4)-p*.91;
      ctx.fillStyle=mint;
      ctx.fillRect(x-.09,y-.03,.18,.06);
      ctx.fillRect(x-.03,y-.09,.06,.18);
    }
    ctx.restore();
  }

  // A moving tail rotor, open cargo bay and angled canopy keep the transport
  // readable in silhouette. The landing rope attaches to the door at x = -.19.
  function helicopter(x,y,pitch,t) {
    ctx.save();ctx.translate(x,y);ctx.rotate(pitch);
    ctx.lineJoin='round';
    const olive='#4a6049',lit='#82956a',graphite='#1a252a';
    const spin=t*32;
    // Landing gear, tail boom, high fin and stabilizer.
    path(ctx,'M-.563 .263L-.689 .651M.486 .339L.619 .651M-1.036 .64H.934L1.091 .546',null,edge,.108);
    path(ctx,'M-.566 .263L-.689 .63M.486 .339L.617 .63M-1.04 .62H.934L1.084 .526',null,'#839391',.045);
    path(ctx,'M-.679 .163L-2.261 -.278L-2.59 -.945H-2.304L-1.926 -.494L-.665 -.315Z',olive,edge,.052);
    path(ctx,'M-2.499 -.903L-2.322 -.892L-1.96 -.457L-.826 -.319L-.888 -.185L-2.084 -.405Z',lit);
    path(ctx,'M-1.73 -.412L-1.82 -.19M-1.557 -.382L-1.636 -.145',null,'#d4ad62',.067);
    path(ctx,'M-2.003 -.353L-2.433 -.095L-2.163 -.061L-1.73 -.271Z',graphite,lit,.028);
    path(ctx,'M-2.546 -.914L-2.322 -.914',null,'#ff844f',.065);
    ctx.save();ctx.translate(-2.24,-.421);ctx.rotate(spin*1.45);
    oval(ctx,0,0,.407,.407,'#a4aead2e','#b9cbba50',.019);
    for(let i=0;i<4;i++) {
      ctx.rotate(pi/2);
      path(ctx,'M0 -.026L.354 -.051L.408 .019L0 .035Z','#b5c5bf');
      path(ctx,'M.328 -.042V.018',null,'#ec9c40',.059);
    }
    oval(ctx,0,0,.084,.084,graphite,'#b2b9ac',.026);
    ctx.restore();
    // Engine nacelles, air inlets and exhaust.
    path(ctx,'M-1.14 -.331L-.929 -.586L-.577 -.664L.411 -.647L.669 -.392Z',olive,edge,.05);
    path(ctx,'M-1.077 -.422L-.903 -.576L-.592 -.633L.393 -.615L.484 -.525H-.654Z',lit);
    path(ctx,'M-.728 -.547H-.22L-.332 -.424H-.81Z M.055 -.537H.373L.433 -.414H.052Z',graphite);
    path(ctx,'M-.946 -.448L-1.263 -.528L-1.311 -.341L-1.034 -.273Z',graphite,'#92a19c',.031);
    // Composite hull, split windscreen and chin-mounted lamp.
    path(ctx,'M-1.206 -.279L-.835 -.431L.528 -.457Q1.01 -.457 1.274 -.022L1.573 .15L1.55 .325L1.314 .451L-.442 .45L-.971 .213Z',olive,edge,.062);
    path(ctx,'M-1.151 -.257L-.818 -.404H.574L.411 -.289L-.812 -.285L-1.059 -.106Z',lit);
    path(ctx,'M-1.028 -.026L-.62 .084L-.43 .176L.453 .158L.669 .297L1.472 .255L1.267 .419L-.424 .421L-.933 .194Z','#2b4036');
    path(ctx,'M-.429 .421H1.297L1.507 .304L1.32 .47H-.396Z',graphite);
    path(ctx,'M.26 -.358L.638 -.396Q.992 -.364 1.218 .033L1.034 .129L.297 .063Z','#142f3f',edge,.047);
    path(ctx,'M.32 -.316L.64 -.347Q.935 -.314 1.153 .005L.962 .033L.351 -.106Z','#28728a');
    path(ctx,'M.363 -.29L.589 -.326L.411 -.038Z M.732 -.322L.86 -.262L.639 .029L.553 .011Z','#9bdeea');
    path(ctx,'M.627 -.381L.828 .094M.32 .057L.314 .323H.831V.121',null,graphite,.043);
    path(ctx,'M.38 .141H.544L.529 .2H.384Z','#adb99b');
    path(ctx,'M.98 .181H1.431L1.51 .228L1.257 .26Z',lit);
    oval(ctx,1.13,.452,.156,.121,graphite,edge,.029);
    glow(ctx,1.186,.5,.244,'#aff7f5ae');
    oval(ctx,1.185,.5,.08,.051,'#e4ffff');
    // Open sliding door and the same double chevron as the helmet.
    path(ctx,'M-.638 -.34H.146V.386H-.512L-.638 .221Z','#101b22','#71866c',.029);
    path(ctx,'M-.549 -.232H.043V.296H-.46L-.549 .172Z','#060f19');
    path(ctx,'M-.49 -.287H-.18M-.406 .334H.071',null,'#ebb564',.038);
    chevrons(ctx,-.883,-.103,.151);
    path(ctx,'M-.983 .137L-.613 .319M-.475 .461H.125',null,'#839580',.024);
    glow(ctx,-2.446,-.926,.19,'#ff5038bf');
    if(Math.sin(t*7)>.28) glow(ctx,-.65,-.652,.219,'#ff3c23ff');
    oval(ctx,-.65,-.658,.052,.039,'#ff7261');
    // Slightly foreshortened rotating blades with a soft swept disc.
    path(ctx,'M-.069 -.63V-.817H.065V-.63',null,'#8b9c9c',.059);
    ctx.translate(0,-.842);
    oval(ctx,0,0,2.371,.134,'#d5efee29','#d0edee4a',.018);
    for(let i=0;i<4;i++) {
      const a=spin+i*pi/2,dx=Math.cos(a),dy=.058*Math.sin(a);
      ctx.fillStyle='#acbbb9b8';
      ctx.beginPath();ctx.moveTo(0,-.031);ctx.lineTo(2.36*dx,2.36*dy-.023);
      ctx.lineTo(2.36*dx,2.36*dy+.024);ctx.lineTo(0,.032);ctx.fill();
    }
    oval(ctx,0,0,.177,.063,graphite,'#99aaa3',.031);
    ctx.restore();
  }
  function flyby(p) {
    const u=2*p-1;
    return {x:5+3.9*u+4.3*u*u*u,y:1.68-.36*u*u};
  }
  function landing(t,crew) {
    const approach=clamp((4.1-t)/.78), exit=clamp((t-5)/.77);
    const x=5.19-8.36*approach**2+8.26*exit**2;
    const y=2.03-.79*approach-.86*exit+.042*Math.sin(t*11);
    const descent=clamp((t-4.1)/.9);
    const hover=clamp(1-2*approach)*clamp(1-2*exit);
    ctx.save();ctx.translate(5,5);
    ctx.globalAlpha=hover;
    const lamp=ctx.createLinearGradient(0,y-5,0,0);
    lamp.addColorStop(0,'#c0f6ff46');lamp.addColorStop(1,'#8bdfff08');
    ctx.fillStyle=lamp;
    ctx.beginPath();ctx.moveTo(x-3.85,y-4.5);ctx.lineTo(-1.1,0);ctx.lineTo(1.1,0);ctx.closePath();ctx.fill();
    oval(ctx,0,0,1.1,.32,'#82e0ff0d');
    ctx.save();
    ctx.globalAlpha*=1-descent;
    brackets(.79+.22*(1-descent),mint,.042);
    arc(.52,0,turn,'#62ffcf81',.029);
    ctx.restore();
    // Rotor wash and the dust thrown up on contact.
    for(let i=0;i<16;i++) {
      const q=(t*1.86+.618*i)%1;
      const d=.49+q*(1.48+.19*Math.cos(i));
      ctx.globalAlpha=hover*(1-q)*.58;
      ctx.fillStyle='#c2d2bb';
      ctx.fillRect((i%2?1:-1)*d,.26*Math.sin(i*3.6)-q*.41,.055+.18*q,.024);
    }
    ctx.restore();
    if(t>=4 && t<5.21) crew.forEach((f,i)=>{
      const q=ease(descent), offset=i-(crew.length-1)/2;
      const swing=Math.sin(pi*descent);
      const px=5+offset*(.48*(1-q)+.55*swing)+.13*swing;
      const py=lerp(y+.19,5,q);
      ctx.save();
      ctx.strokeStyle='#adac93';ctx.lineWidth=.046;
      ctx.beginPath();ctx.moveTo(x-.19+offset*.42,y);
      ctx.lineTo(px,lerp(y,5.2,clamp((t-4)*3.8)*clamp((5.21-t)/.21)));
      ctx.stroke();
      if(t>=4.1 && t<5) {
        ctx.translate(px,py);ctx.rotate(.11*Math.sin(turn*descent));
        const scale=Combat.radius*(.71+.29*q);
        ctx.scale(i?-scale:scale,scale);
        body(ctx,'commando',f.side,t,false);
        glove(ctx,-.14,-1.086);
        ctx.translate(.86,.281);ctx.rotate(.87-.45*q);sidearm(ctx);
      }
      ctx.restore();
    });
    helicopter(x,y,.125*exit-.068*approach,t);
  }
  function airSupport(m) {
    const t=m.time;
    if(t>=3.32 && t<5.77) {
      const crew=m.fighters.filter(f=>f.kind==='commando');
      if(crew.length) landing(t,crew);
    }
    // Simultaneous requests share one flight while keeping all destinations.
    if(!m.fighters.some(f=>f.pending)) return;
    const flights=new Set();
    for(const f of m.fighters) if(f.pending) {
      const p=1-f.radio;
      f.pending.forEach((item,i)=>packageFlight(item,i,t,p));
      flights.add(p);
    }
    for(const p of flights) {
      const {x,y}=flyby(p);
      helicopter(x,y,.042+.05*Math.sin(turn*p),t);
    }
  }

  // A two-cell strip measured perpendicular to each diagonal matches the hit test.
  function warning(t) {
    const lock=clamp(t/3), pulse=.5+.5*Math.cos(t*7+5*lock*lock);
    ctx.save();ctx.translate(5,5);
    const band=ctx.createLinearGradient(0,-1,0,1);
    band.addColorStop(0,'#ff3a2380');band.addColorStop(.2,'#ff352138');
    band.addColorStop(.5,'#ff4c1921');band.addColorStop(.8,'#ff352138');
    band.addColorStop(1,'#ff3a2380');
    for(const a of [-pi/4,pi/4]) {
      ctx.save();ctx.rotate(a);
      ctx.globalAlpha=.53+.28*lock+.16*pulse;
      ctx.fillStyle=band;ctx.fillRect(-8,-1,16,2);
      ctx.strokeStyle='#ff604d';ctx.lineWidth=.031;ctx.strokeRect(-8,-1,16,2);
      for(let i=-15;i<=15;i++) {
        if(Math.abs(i)<3) continue;
        ctx.save();ctx.translate(.52*i,0);
        path(ctx,'M-.12 -.975L.067 -.812H.157L-.03 -.975Z M-.12 .975L.067 .812H.157L-.03 .975Z','#ffa070a3');
        ctx.restore();
      }
      for(const sign of [-1,1]) {
        ctx.save();ctx.scale(sign,1);
        ctx.translate(6.9*(1-lock)+.18,0);
        glow(ctx,0,0,.49,'#ff4713cf');
        path(ctx,'M.33 -.3L0 0L.33 .3M.58 -.3L.25 0L.58 .3',null,'#ffbe82',.064);
        ctx.restore();
      }
      ctx.restore();
    }
    const size=.96-.32*lock;
    arc(size,0,turn,'#ff9a633d',.046);
    arc(size,-pi/2,-pi/2+turn*lock,'#ff9465',.053);
    for(let i=0;i<4;i++) {
      ctx.rotate(pi/2);
      ctx.fillStyle='#ffc19b';ctx.fillRect(size-.19,-.021,.32,.042);
    }
    brackets(size*.81,'#ff6040',.066);
    path(ctx,'M-.169 0H.169M0 -.169V.169',null,'#ffd8b0',.041);
    ctx.restore();
  }
  function barrage(p) {
    ctx.save();ctx.translate(5,5);
    for(const a of [-pi/4,pi/4]) {
      ctx.save();ctx.rotate(a);
      ctx.globalAlpha=.74*(1-p)**3;
      ctx.fillStyle='#ff4014';ctx.fillRect(-8,-1,16,2);
      ctx.globalAlpha=clamp(1-p*5);
      ctx.fillStyle='#fff1b7';ctx.fillRect(-8,-.205,16,.41);
      // The flash is simultaneous. Only the smoke and sparks are staggered.
      for(let i=-6;i<=6;i++) {
        if(!i && a>0) continue;
        const q=clamp(p*(1+.18*Math.sin(i*24))+.054*Math.cos(i*5));
        ctx.save();
        ctx.translate(i*1.12,.14*Math.sin(i*13));
        ctx.rotate(i*2.44);
        const r=.36+.54*(1-(1-q)**5);
        ctx.globalAlpha=(1-q)*.68;
        oval(ctx,0,0,r,r*.9,'#493535');
        oval(ctx,.31,.19,r*.71,r*.84,'#60443d');
        ctx.globalAlpha=(1-q)**2;
        glow(ctx,0,0,1.37,'#ff6610ff');
        ctx.scale(r,r);
        path(ctx,'M-1.39 -.21L-.56 -.4L-.67 -1.05L-.08 -.67L.48 -1.39L.56 -.37L1.27 .22L.53 .47L.61 .98L-.07 .65L-.74 1.4L-.69 .32Z','#ff8f25');
        ctx.globalAlpha=clamp(1-2.38*q);
        for(let j=0;j<5;j++) {
          const a=i*1.27+j*2.4;
          oval(ctx,.47*Math.cos(a),.49*Math.sin(a),.58,.49,j%2?'#fc651c':'#ffb738');
        }
        glow(ctx,0,0,1.1,'#fff8afff');
        path(ctx,'M-.85 -.24L-.26 -.28L-.07 -.79L.21 -.33L.89 -.06L.41 .17L.24 .81L-.16 .32L-.72 .52L-.4 .08Z','#fff7c9');
        ctx.globalAlpha=1-q;
        for(let j=0;j<6;j++) {
          ctx.rotate(2.4);
          ctx.fillStyle=j%2?'#ff982e':'#fff8cb';
          ctx.fillRect(.55+q*(1.13+.24*j),-.031,.46*(1-q),.057);
        }
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function fragments(p) {
    ctx.save();
    ctx.globalAlpha=(1-p)**2;
    for(let i=0;i<12;i++) {
      ctx.rotate(2.4);
      const x=.22+(1-(1-p)**3)*(1.04+.68*Math.abs(Math.sin(i*5)));
      ctx.fillStyle=i%3?'#ff7043':'#e8dfc3';
      ctx.fillRect(x,0,.17*(1-p),.084);
    }
    ctx.restore();
  }
  function ground(m) {
    if(m.time<3 && m.fighters.some(f=>f.inbound && !f.bombarded)) warning(m.time);
    for(const item of m.supplies) supply(item,m.time);
    for(const e of m.fx) if(e.type==='barrage') barrage(e.age/e.life);
    for(const f of m.fighters) if(Combat.inOperation(f)) operation(f,m.time);
    for(const e of m.fx) if(e.type==='rapidStrike') rapidStrike(e);
  }
  return {ground,airSupport,gear,brace,immobilized,rapid,tracer,fragments,pickup};
}
