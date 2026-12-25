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
      noise(.12, .15, 1500, 'highpass');
      tone(520, 130, .14, .06, 'sawtooth');
    } else if (type === 'thrust') {
      noise(.22, .19, 1200, 'lowpass');
      tone(210, 58, .2, .11, 'sawtooth');
      tone(1400, 2200, .08, .045, 'triangle');
    } else if (type === 'mist') {
      noise(.3, .08, 680, 'lowpass');
      tone(120, 42, .28, .05, 'sine');
    } else if (type === 'cut') {
      noise(.055, .045, 2100, 'highpass');
      tone(700, 240, .06, .025, 'square');
    }
  }

  return { unlock: ensure, play };
})();
