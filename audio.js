const AudioFx = (() => {
  let context = null;
  let master = null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  function ensure() {
    if (!AudioContextClass) return null;
    if (!context) {
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = .36;
      master.connect(context.destination);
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

  function play(type) {
    if (!ensure()) return;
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
    } else if (type === 'bayonetHit') {
      noise(.12, .12, 2300, 'highpass');
      tone(1800, 220, .14, .07, 'triangle');
    } else if (type === 'mist') {
      noise(.3, .08, 680, 'lowpass');
      tone(120, 42, .28, .05, 'sine');
    } else if (type === 'cut') {
      noise(.07, .05, 3000, 'highpass');
      tone(2100, 650, .08, .03, 'triangle');
    }
  }

  return { unlock: ensure, play };
})();
