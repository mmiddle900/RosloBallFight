// Pixel scenery for the character selection screen. Only redrawn on resize.
(() => {
  const canvas = document.querySelector('#scenery');
  const ctx = canvas.getContext('2d');
  function landscape() {
    const h = 360, w = Math.round(h * innerWidth / innerHeight);
    canvas.width = w;
    canvas.height = h;
    let seed = 53;
    function rand() {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function rect(x, y, a, b, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
    }
    function circle(x, y, r, color) {
      for (let i = -r; i <= r; i++) {
        const s = Math.round(Math.sqrt(r * r - i * i));
        rect(x - s, y + i, s * 2 + 1, 1, color);
      }
    }
    function gradient(stops) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      for (const [k, v] of stops) g.addColorStop(k, v);
      return g;
    }
    rect(0,0,w,h,gradient([[0,'#060923'],[.24,'#1c1d52'],[.39,'#51438b'],[.53,'#c46695'],[.61,'#ff9679'],[.75,'#2e214d'],[1,'#08091c']]));
    for (let i = 0; i < w * .65; i++) {
      const x = rand()*w, y = rand()*172;
      rect(x,y,1,1,rand()<.6 ? '#aba8f66a' : '#fde9fcba');
      if (rand() < .08) {
        rect(x-1,y,3,1,'#dbcaff9a');
        rect(x,y-1,1,3,'#dbcaff9a');
      }
    }
    const mx = w * .823, my = 72, r = w < 310 ? 14 : 22;
    const moon = ctx.createRadialGradient(mx,my,r*.55,mx,my,r*3.1);
    moon.addColorStop(0,'#ffd5ee70');
    moon.addColorStop(1,'#a8b5ff00');
    rect(mx-r*4,my-r*4,r*8,r*8,moon);
    circle(mx,my,r,'#ffebe2');
    circle(mx-3,my-2,r-3,'#fff2d8');
    for (let i=0;i<22;i++) {
      const a = rand()*6.28, d = rand()*r*.74;
      rect(mx+Math.cos(a)*d,my+Math.sin(a)*d,rand()*3+1,rand()*2+1,'#f7c5c64a');
    }
    // Layered, wind-swept clouds.
    for (let i=0;i<46;i++) {
      const x=rand()*w, y=rand()*121+66;
      const light = y>136 ? '#ef89a179' : '#a68de855';
      const dark = y>136 ? '#69478e8a' : '#47428677';
      const len=12+rand()*50;
      rect(x-len,y,len*2,1,light);
      for (let j=0;j<6;j++) {
        const offset = rand()*len*.7, thickness = 1+rand()*4;
        rect(x-offset,y-thickness,rand()*len,thickness,dark);
      }
    }
    // The distant peak is mirrored about the valley with broken snow ridges.
    for (let x=0;x<w;x++) {
      const d = Math.abs(x-w/2);
      const ridge = Math.max(0,d-9)*.65 - Math.max(0,d-47)*.3;
      const y = 151+ridge+Math.sin(x/3)*.7+rand()*1.4;
      rect(x,y,1,145,'#403467');
      if (d<44) {
        const snow = Math.max(0, 15-d*.34+Math.sin(x*1.3)*2+Math.sin(x*.43)*3);
        rect(x,y,1,snow,x>w/2 ? '#fc9dba' : '#b292cb');
      }
    }
    for (let layer=0;layer<4;layer++) {
      let noise=0;
      for (let x=0;x<w;x++) {
        noise = noise*.95+(rand()-.5)*3;
        const edge=Math.abs(x/w-.5)*2;
        const y=202+layer*20-edge*49+Math.sin(x*.043+layer*7)*9+Math.sin(x*.09+layer*3)*4+noise;
        const color=['#3b3168','#292453','#17163b','#0e0e29'][layer];
        rect(x,y,1,190,color);
        if (layer>0 && rand()<.35) pine(x,y,4+rand()*10,color);
      }
    }
    function pine(x,y,n,c) {
      for(let j=0;j<n;j++) {
        const b = Math.floor(j*.23+rand()*1.4);
        rect(x-b,y-n+j,b*2+1,2,c);
      }
    }
    function roof(x,y,n) {
      for(let i=-n;i<=n;i++) {
        const t=Math.abs(i)/n;
        const top=y+Math.sin(t*2.2)*n*.38;
        rect(x+i,top-1,1,2,'#875080');
        rect(x+i,top,1,Math.ceil(4+(1-t)*n*.18),'#0b0a24');
      }
    }
    function tower(x,base) {
      rect(x-1,base-109,2,104,'#0b0a24');
      for(let i=0;i<5;i++) rect(x-2,base-106+i*3,5,1,'#0b0a24');
      for(let i=0;i<5;i++) {
        const y=base-i*17-23, n=17-i*2;
        rect(x-n,y+3,n*2,22,'#0c0c26');
        for(let j=1-n;j<n;j+=4) rect(x+j,y+11,2,4,rand()>.4?'#ff9b72':'#9f5266');
        roof(x,y-3,n+7);
      }
    }
    const towerX=w-(w>360 ? 48 : 10);
    tower(towerX,211);
    function gate(x,y) {
      const c='#150f2a';
      for(let i=-46;i<=46;i++) {
        const top=y-6*Math.pow(i/46,4);
        rect(x+i,top,1,5,c);
        if(Math.abs(i)<39) rect(x+i,top+5,1,3,'#7b2e4d');
      }
      for(const dx of [-27,27]) {
        rect(x+dx-3,y+7,7,76,c);
        rect(x+dx+3,y+8,1,56,'#8f3850');
        rect(x+dx-5,y+4,11,4,c);
        rect(x+dx-4,y+53,9,30,'#100e29');
      }
      rect(x-38,y+16,77,5,c);
      rect(x-4,y+6,8,11,c);
      for(const dx of [-19,19]) {
        rect(x+dx,y+21,1,7,c);
        rect(x+dx-2,y+28,5,6,'#ff5061');
        rect(x+dx-1,y+29,3,4,'#ffca85');
        rect(x+dx-2,y+34,5,2,c);
      }
    }
    gate(w>360?47:7,153);
    for (const sign of [1,-1]) {
      for(let i=0;i<w*.42;i++){
        const x=sign===1?i:w-i-1;
        const y=211+Math.sqrt(i)*5+Math.sin(i*.11)*3+rand()*5;
        rect(x,y,1,180,'#090b22');
        if(rand()<.27) pine(x,y,9+rand()*21,'#090b22');
      }
    }
    rect(0,0,w,h,gradient([[0,'#05051700'],[.52,'#08091f00'],[.74,'#08091fba'],[.97,'#060719']]));
    // Hanging branches, with lit edges on the blossom clusters.
    function branch(x,y,len,angle,depth) {
      const dx=Math.cos(angle), dy=Math.sin(angle);
      for(let i=0;i<len;i++) {
        x+=dx; y+=dy+.25*Math.sin(i*.19);
        rect(x,y,depth+1,depth*1.45,'#08091e');
      }
      if(depth>1) {
        branch(x,y,len*.7,angle+.47,depth-1);
        branch(x,y,len*.82,angle-.49,depth-1);
      } else {
        for(let k=0;k<29;k++){
          const u=x+rand()*28-15, v=y+rand()*15-8;
          rect(u,v,3+rand()*7,2+rand()*4,rand()>.43?'#251535':'#481b43');
          if(k%3===0) rect(u+2,v+4,2,2,'#a73860');
        }
      }
    }
    branch(-15,6,Math.min(w*.095,60),.44,4);
    branch(w+10,2,Math.min(w*.07,48),Math.PI-.29,4);
    for(let i=0;i<w*.17;i++){
      let x=rand()*w, y=rand()*h;
      if(Math.abs(x/w-.5)<.35 && y<255) continue;
      rect(x,y,2,1,'#f56b93b0');
      rect(x+1,y-1,2,1,'#ec557277');
    }
  }
  window.addEventListener('resize', landscape);
  landscape();
})();
