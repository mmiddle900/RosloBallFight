const Recording = (() => {
  const $ = selector => document.querySelector(selector);
  const arena = $('#arena'), arm = $('#arm'), button = $('#record');
  const clips = $('#clips'), review = $('#review'), video = review.querySelector('video');
  const formats = ['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/webm;codecs=vp8,opus','video/webm'];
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
  // Finalize fragmented recordings locally, copying compressed packets without re-encoding.
  async function publish(data, mime) {
    const type = mime.split(';')[0];
    let file = new Blob(data,{type});
    let label = type.includes('mp4') ? 'MP4' : 'WebM';
    if (file.size) {
      notice('유튜브용 영상 정리 중…');
      let input;
      try {
        const m = await Promise.race([
          import('https://cdn.jsdelivr.net/npm/mediabunny@1.24.0/+esm'),
          new Promise((_,reject)=>setTimeout(()=>reject(Error('Module timeout')),15000))
        ]);
        input = new m.Input({source:new m.BlobSource(file), formats:m.ALL_FORMATS});
        const tracks = [await input.getPrimaryVideoTrack(), await input.getPrimaryAudioTrack()];
        if (!tracks.every(Boolean)) throw Error('Missing track');
        // Both tracks already use the recorder's timeline. Keep their relative
        // offset and never infer playback speed from the last painted frame.
        const starts = await Promise.all(tracks.map(t=>t.getFirstTimestamp()));
        const origin = Math.min(...starts);
        const target = new m.BufferTarget();
        const format = type.includes('mp4') ? new m.Mp4OutputFormat({fastStart:'in-memory'}) : new m.WebMOutputFormat();
        const output = new m.Output({format,target});
        const sources = [new m.EncodedVideoPacketSource(tracks[0].codec),
                         new m.EncodedAudioPacketSource(tracks[1].codec)];
        output.addVideoTrack(sources[0]);
        output.addAudioTrack(sources[1]);
        await output.start();
        await Promise.all(tracks.map(async (track,i) => {
          const sink = new m.EncodedPacketSink(track);
          let decoderConfig = await track.getDecoderConfig();
          if (i === 0 && decoderConfig) {
            decoderConfig = {...decoderConfig,displayAspectWidth:16,displayAspectHeight:9};
          }
          let first = true;
          for await (const packet of sink.packets()) {
            const aligned = packet.clone({timestamp:packet.timestamp-origin});
            await sources[i].add(aligned, first ? {decoderConfig} : undefined);
            first = false;
          }
          sources[i].close();
          if (first) throw Error('Empty track');
        }));
        await output.finalize();
        if (!target.buffer?.byteLength) throw Error('Empty output');
        file = new Blob([target.buffer],{type});
        label += ' · 유튜브용';
      } catch (error) {
        console.warn('Video finalization failed',error);
        label += ' · 원본 (정리 실패)';
      } finally {
        input?.dispose?.();
      }
    }
    if (!file.size) return notice('녹화 파일이 비어 있습니다.');
    const url = URL.createObjectURL(file);
    const name = 'RosloBallFight-' + Date.now() + (type.includes('mp4') ? '.mp4' : '.webm');
    const open = document.createElement('button');
    open.textContent = '영상 ' + (++count) + ' · ' + label + ' · 저장';
    open.onclick = () => {
      video.src = url;
      review.querySelector('a').textContent = label + ' 저장';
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
    session.lastFrame = session.audio.time()-session.origin;
    const c = session.ctx;
    // Restore the background beneath the moving gauge beyond the arena.
    c.fillStyle='#0b0d21';
    c.fillRect(480,0,960,150);
    c.drawImage(arena,500,150,920,920);
    if (session.edgeBackdrop) {
      c.drawImage(session.edgeBackdrop,1420,150);
      c.drawImage($('#gaugeEdge'),1420,150,138,920);
    }
    function label(value,x,y,size,color,align='left') {
      c.fillStyle=color;
      c.font='bold '+size+'px Arial, "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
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
      const slots=panel.querySelectorAll('.cooldowns div');
      const compact=slots.length>2;
      const stride=compact ? 132 : 200;
      slots.forEach((slot,n)=>{
        const start=x+(i ? slots.length-1-n : n)*stride;
        const value=slot.querySelector('strong');
        c.fillStyle='#1d2038';
        const title=slot.querySelector('.skill-name');
        const center=start+(compact ? 63 : 95);
        c.fillRect(start,76,compact ? 126 : 190,51);
        label(title.firstChild.textContent,center,92,16,'#eef0ff','center');
        label(title.querySelector('small').textContent,center,107,14,'#b8c2e2','center');
        label(value.textContent,center,123,15,value.classList.contains('ready')?'#75efb0':'white','center');
      });
      label(panel.querySelector('.action').textContent,x+195,145,17,'#dddff7','center');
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
    const fullHD = $('#quality').value === '1080';
    canvas.width = fullHD ? 1920 : 1280;
    canvas.height = fullHD ? 1080 : 720;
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
      if (s.panels.some(panel=>panel.dataset.kind==='nuclearPlanner')) {
        const strip=s.edgeBackdrop=document.createElement('canvas');
        strip.width=138;
        strip.height=920;
        const scale=canvas.height/1080;
        strip.getContext('2d').drawImage(canvas,1420*scale,150*scale,138*scale,920*scale,0,0,138,920);
      }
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
      s.origin=s.audio.time();
      s.rec.start(1000);
      draw(s);
      s.next=frameMs;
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
    paint(hasSound = false) {
      if (!active || active.paused || active.ended) return;
      const now=(active.audio.time()-active.origin)*1000;
      // Capture a hit on its sound frame, replacing the next scheduled frame.
      if (now+1<active.next) {
        if (!hasSound || now-active.lastFrame*1000 < frameMs/2) return;
        active.next = now + frameMs;
        draw(active);
        return;
      }
      // Preserve fractional frame time on 60/90/120/144 Hz screens.
      active.next += frameMs * (1 + Math.floor((now+1-active.next)/frameMs));
      draw(active);
    },
    pause(paused) {
      button.disabled=!supported || (paused && !active);
      if(!active) return;
      if (!!active.paused===paused) return;
      active.paused=paused;
      if(paused) {
        active.pauseAt=active.audio.time();
        active.rec.pause();
      } else {
        active.origin+=active.audio.time()-active.pauseAt;
        active.rec.resume();
        draw(active);
        active.next=active.lastFrame*1000+frameMs;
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
