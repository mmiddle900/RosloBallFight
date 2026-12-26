const Recording = (() => {
  const $ = selector => document.querySelector(selector);
  const arena = $('#arena'), arm = $('#arm'), button = $('#record');
  const clips = $('#clips'), review = $('#review'), video = review.querySelector('video');
  const formats = ['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/webm;codecs=vp8,opus','video/mp4','video/webm'];
  const frameMs = 1000 / 30;
  const supported = !!(window.MediaRecorder && arena.captureStream &&
    (window.AudioContext || window.webkitAudioContext));
  let active, count = 0;
  function notice(message) {
    $('#recNotice').textContent = message;
    clips.hidden = !message && !count;
  }
  if (!supported) {
    arm.disabled = button.disabled = true;
    arm.parentNode.textContent = '이 브라우저에서는 녹화를 지원하지 않습니다.';
  }
  function publish(data, type) {
    const file = new Blob(data,{type});
    if (!file.size) return notice('녹화 파일이 비어 있습니다.');
    const url = URL.createObjectURL(file);
    const name = 'RosloBallFight-' + Date.now() + (type.includes('mp4') ? '.mp4' : '.webm');
    const open = document.createElement('button');
    open.textContent = '영상 ' + (++count) + ' · 미리보기 및 저장';
    open.onclick = () => {
      video.src = url;
      review.querySelector('a').href = url;
      review.querySelector('a').download = name;
      review.showModal();
    };
    clips.prepend(open);
    notice('');
  }
  review.onclose = () => video.pause();

  // Compose a fixed 16:9 frame independent of the device's CSS size.
  function draw(session, result) {
    const c = session.ctx;
    // The backdrop never changes. Only repaint the arena and header.
    c.fillStyle='#0b0d21';
    c.fillRect(480,0,960,150);
    c.drawImage(arena,500,150,920,920);
    function label(value,x,y,size,color,align='left') {
      c.fillStyle=color;
      c.font='bold '+size+'px Arial, sans-serif';
      c.textAlign=align;
      c.fillText(value,x,y);
    }
    label($('#clock').textContent,960,54,36,'white','center');
    session.panels.forEach((panel,i)=>{
      const x=i ? 1030 : 500, color=i ? '#48baff' : '#ff5365';
      label(panel.querySelector('b').textContent,x,47,32,'white');
      label(panel.querySelector('span').textContent,x+390,47,30,color,'right');
      const width=390*parseFloat(panel.querySelector('i').style.width)/100;
      c.fillStyle='#34374b';
      c.fillRect(x,59,390,12);
      c.fillStyle=color;
      c.fillRect(i ? x+390-width : x,59,width,12);
      panel.querySelectorAll('.cooldowns div').forEach((slot,n)=>{
        const start=x+(i ? 1-n : n)*200;
        const value=slot.querySelector('strong');
        c.fillStyle='#1d2038';
        c.fillRect(start,79,190,35);
        label(slot.firstChild.textContent,start+7,104,21,'#dfe3ff');
        label(value.textContent,start+182,104,21,value.classList.contains('ready')?'#75efb0':'white','right');
      });
      label(panel.querySelector('.action').textContent,x+195,139,20,'#dddff7','center');
    });
    if (result) {
      c.fillStyle='#040415bb';
      c.fillRect(500,150,920,920);
      label(result,960,630,80,'white','center');
    }
  }
  function stop() {
    if (!active) return;
    const s=active;
    active=null;
    clearTimeout(s.timeout);
    if (s.rec.state!=='inactive') s.rec.stop();
    button.classList.remove('active');
    button.textContent='녹화';
    button.disabled=s.ended || s.paused;
  }
  function start() {
    if (!supported || active) return;
    const canvas=document.createElement('canvas');
    canvas.height=Number($('#quality').value);
    canvas.width=canvas.height*16/9;
    const s={ctx:canvas.getContext('2d',{alpha:false}),next:0,
      panels:[...document.querySelectorAll('.player')]};
    function release() {
      s.audio?.disconnect();
      s.stream?.getTracks().forEach(track=>track.stop());
    }
    try {
      const bg=s.ctx;
      bg.scale(canvas.height/1080,canvas.height/1080);
      bg.drawImage($('#scenery'),0,0,1920,1080);
      bg.fillStyle='#06071bc7';
      bg.fillRect(0,0,1920,1080);
      bg.fillStyle='#08091bee';
      bg.fillRect(480,0,960,1080);
      // Capture each completed draw without a second, unsynchronised timer.
      s.stream=canvas.captureStream();
      s.audio=AudioFx.recordingOutput();
      s.stream.addTrack(s.audio.stream.getAudioTracks()[0]);
      const chunks=[];
      for (const mimeType of formats) {
        if (!MediaRecorder.isTypeSupported(mimeType)) continue;
        try {
          s.rec=new MediaRecorder(s.stream,{mimeType,videoBitsPerSecond:canvas.height===720 ? 4500000 : 8000000,audioBitsPerSecond:160000});
          break;
        } catch {}
      }
      if (!s.rec) throw Error('Unsupported format');
      s.rec.ondataavailable=e=>{ if(e.data.size) chunks.push(e.data); };
      s.rec.onerror=()=>{ s.failed=true; if(active===s) stop(); };
      s.rec.onstop=()=>{
        release();
        if(active===s) stop();
        if(s.failed) notice('녹화 오류가 발생했습니다. 다른 브라우저에서 시도해 주세요.');
        else publish(chunks,chunks[0]?.type || s.rec.mimeType);
      };
      s.rec.start(1000);
      draw(s);
      s.next=performance.now()+frameMs;
      active=s;
      button.classList.add('active');
      button.textContent='● 녹화 종료';
      notice('');
    } catch {
      if (s.rec?.state==='recording') s.rec.stop();
      else release();
      notice('소리 포함 녹화를 시작하지 못했습니다. 최신 Chrome에서 시도해 주세요.');
    }
  }
  button.onclick=()=>active ? stop() : start();
  return {
    begin() {
      button.disabled=!supported;
      if(arm.checked) start();
    },
    stop,
    paint(now) {
      if (!active || now+1<active.next) return;
      // Preserve fractional frame time on 60/90/120/144 Hz screens.
      active.next += frameMs * (1 + Math.floor((now+1-active.next)/frameMs));
      draw(active);
    },
    pause(paused) {
      button.disabled=!supported || (paused && !active);
      if(!active) return;
      active.paused=paused;
      if(paused) active.rec.pause();
      else {
        active.next=performance.now();
        active.rec.resume();
      }
    },
    finish(result) {
      if(!active) { button.disabled=true; return; }
      active.ended=true;
      draw(active,result);
      active.timeout=setTimeout(stop,1600);
    }
  };
})();
