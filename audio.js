const AudioFx = (() => {
  let context = null;
  let master = null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  // Decode each asset once and share it across both fighters.
  const clips = {
    rifle:        [.106, .152, .59, .86],
    grenade:      [.465, .30, 1.08, 1],
    bayonetReady: [.918, .42, 1.23, .86],
    bayonetDash:  [1.47, .125, 1.36, .88],
    bayonetHit:   [1.588, .36, 1.56, .95],
    explosion:    [2.006, .91, .94, .83]
  };
  const preload = url => AudioContextClass && fetch(url)
    .then(response => response.ok ? response.arrayBuffer() : null).catch(() => null);
  const sprite = preload('joe-fx.mp3?v=0.3.2');
  const rocket = preload('robot333-missile.mp3?v=0.3.33');
  const soundtrack = preload('overdrive.mp3?v=0.3.34');
  let track = null, playing = null, musicWanted = false, offset = 0;
  function syncMusic() {
    if (!musicWanted || playing || !track) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const now = context.currentTime;
    source.buffer = track;
    source.loop = true;
    source.loopEnd = Math.min(60, track.duration);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.286, now + .04);
    source.connect(gain).connect(master);
    source.start(now, offset);
    playing = {source, gain, started:now};
  }
  function music(active, reset = false) {
    musicWanted = active;
    if (playing && (!active || reset)) {
      const {source, gain, started} = playing;
      const now = context.currentTime;
      offset = (offset + now - started) % source.loopEnd;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, .009);
      source.stop(now + .05);
      playing = null;
    }
    if (reset) offset = 0;
    syncMusic();
  }
  let samples = null, missile = null, shot = 0;
  let launchIndex = 0, lastLaunch = -Infinity, density = 0;
  function playBuffer(buffer, panValue, now, start, length, level, speed) {
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    gain.gain.setValueAtTime(level, now);
    gain.gain.setValueAtTime(level, now + (length - .024) / speed);
    gain.gain.linearRampToValueAtTime(0, now + length / speed);
    source.connect(gain);
    if (context.createStereoPanner) {
      const pan = context.createStereoPanner();
      pan.pan.value = panValue;
      gain.connect(pan).connect(master);
    } else gain.connect(master);
    source.start(now, start, length);
  }
  function launchMissile(x, bank, age) {
    // Keep sub-frame spacing when several launches reach the audio mixer together.
    const now = context.currentTime + Math.max(0, 1/60 - age);
    // Ease down overlapping tails from both pods, including robot mirror matches.
    density = 1 + density * Math.exp(-Math.max(0, now - lastLaunch) / .06);
    lastLaunch = now;
    const level = .24 / density ** .85;
    const speed = [1, .94, 1.09, .9, 1.04, .97, 1.07][launchIndex++ % 7] + bank * .055;
    playBuffer(missile, (x - 5) * .072 + bank * .19, now, 0, missile.duration, level, speed);
  }
  function ensure() {
    if (!AudioContextClass) return null;
    if (!context) {
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = .36;
      master.connect(context.destination);
      sprite.then(bytes => {
        if (bytes) context.decodeAudioData(bytes, decoded => { samples = decoded; }, () => {});
      });
      rocket.then(bytes => {
        if (bytes) context.decodeAudioData(bytes, decoded => { missile = decoded; }, () => {});
      });
      soundtrack.then(bytes => {
        if (bytes) context.decodeAudioData(bytes, decoded => {
          track = decoded;
          syncMusic();
        }, () => {});
      });
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function envelope(gain, now, duration, peak) {
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0001, peak), now + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
  }

  function tone(start, end, duration, peak, type = 'sawtooth', offset = 0) {
    const c = ensure();
    if (!c || !master) return;
    const now = c.currentTime + offset;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(start, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), now + duration);
    envelope(gain, now, duration, peak);
    osc.connect(gain).connect(master);
    osc.start(now);
    osc.stop(now + duration + .025);
  }

  function noise(duration, peak, cutoff, type = 'bandpass', offset = 0) {
    const c = ensure();
    if (!c || !master) return;
    const now = c.currentTime + offset;
    const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * duration), c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = c.createBufferSource();
    const filter = c.createBiquadFilter();
    const gain = c.createGain();
    filter.type = type;
    filter.frequency.value = cutoff;
    filter.Q.value = 1.1;
    envelope(gain, now, duration, peak);
    source.buffer = buffer;
    source.connect(filter).connect(gain).connect(master);
    source.start(now);
    source.stop(now + duration + .025);
  }

  function play({type, x = 5, bank = 0, time}, frameTime = time) {
    if (!ensure()) return;
    if (type === 'missiles' && missile) {
      launchMissile(x, bank, time == null ? 0 : frameTime - time);
      return;
    }
    if (samples && clips[type]) {
      const [start, length, level, rate] = clips[type];
      const speed = rate + (type === 'rifle' ? [0, .046, -.032, .02, -.012][shot++ % 5] : 0);
      playBuffer(samples, (x - 5) * .072, context.currentTime, start, length, level, speed);
      if (type === 'rifle') tone(198, 69, .076, .102, 'sine');
      if (type === 'explosion') tone(132, 35, .29, .22, 'sine');
      if (type === 'bayonetHit') tone(202, 51, .15, .17, 'triangle');
      return;
    }
    if (type === 'slash') {
      // Bright, descending blade swoosh: “피—쓩”.
      noise(.18, .11, 2400, 'highpass');
      tone(2300, 780, .08, .045, 'triangle');
      tone(980, 150, .18, .085, 'sine', .025);
    } else if (type === 'thrust') {
      noise(.22, .13, 2800, 'highpass');
      tone(2500, 900, .1, .055, 'triangle');
      tone(1200, 180, .2, .1, 'sine', .02);
    } else if (type === 'rifle') {
      noise(.025, .035, 1800, 'highpass');
      tone(950, 260, .035, .025, 'square');
    } else if (type === 'grenade') {
      tone(420, 180, .12, .045, 'triangle');
    } else if (type === 'explosion') {
      noise(.3, .22, 520, 'lowpass');
      tone(120, 38, .28, .12, 'sawtooth');
    } else if (type === 'bayonetReady') {
      tone(280, 980, .18, .045, 'triangle');
    } else if (type === 'bayonetDash') {
      noise(.14, .14, 760, 'bandpass');
    } else if (type === 'bayonetHit') {
      noise(.12, .12, 2300, 'highpass');
      tone(1800, 220, .14, .07, 'triangle');
    } else if (type === 'missiles') {
      // Fallback while the launch sample is unavailable.
      noise(.062, .042, 1450, 'bandpass');
      tone(620, 120, .045, .019, 'triangle');
    } else if (type === 'shield') {
      noise(.22, .08, 2700, 'highpass');
      tone(145, 680, .24, .06, 'sawtooth');
      tone(830, 390, .09, .08, 'triangle', .23);
    } else if (type === 'mist') {
      noise(.3, .08, 680, 'lowpass');
      tone(120, 42, .28, .05, 'sine');
    } else if (type === 'parry') {
      noise(.075,.095,3800,'highpass');
      tone(2150,1750,.15,.052,'triangle');
      tone(3280,3100,.22,.035,'sine',.009);
    } else if (type === 'block') {
      noise(.05,.047,3200,'bandpass');
      tone(920,510,.09,.028,'triangle');
    } else if (type === 'dig') {
      noise(.12,.08,560,'lowpass');
      noise(.09,.038,2200,'bandpass',.038);
      tone(146,54,.11,.075,'sine');
    } else if (type === 'treasure' || type === 'empower') {
      const ring=type==='empower' ? 1200 : 1840;
      tone(ring,ring*.99,.22,.048,'sine');
      tone(ring*1.48,ring*1.47,.31,.033,'sine',.064);
    } else if (type === 'shovel' || type === 'relicHit') {
      noise(.13,.115,1060,'bandpass');
      tone(200,48,.14,.17,'sine');
      tone(741,684,.16,.047,'triangle');
      if(type==='relicHit') tone(1660,1480,.37,.066,'sine');
    } else if (type === 'cut') {
      noise(.07, .05, 3000, 'highpass');
      tone(2100, 650, .08, .03, 'triangle');
    }
  }

  function recordingOutput() {
    const output = ensure().createMediaStreamDestination();
    master.connect(output);
    return {time:()=>context.currentTime, stream:output.stream, disconnect:()=>master.disconnect(output)};
  }
  return { unlock: ensure, play, music, recordingOutput };
})();
