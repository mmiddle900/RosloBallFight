const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup() {
  const starts = [], stops = [];
  let decode;
  class Context {
    currentTime = 0;
    createGain() {
      return { connect() {}, gain: {setValueAtTime(){}, linearRampToValueAtTime(){},
        cancelScheduledValues(){}, setTargetAtTime(){}} };
    }
    createBufferSource() {
      return {
        connect: node => node,
        start(time, offset) { starts.push([time, offset, this.loop, this.loopEnd]); },
        stop(time) { stops.push(time); }
      };
    }
    decodeAudioData(url, done) {
      if (url.startsWith('overdrive.mp3')) {
        assert.ok(fs.existsSync(require.resolve('../overdrive.mp3')));
        decode = () => done({duration:60});
      }
    }
  }
  const fx = vm.runInNewContext(fs.readFileSync(require.resolve('../audio.js'),'utf8')+'\nAudioFx',
    {window:{AudioContext:Context}, fetch: async url => ({ok:true,arrayBuffer:()=>url})});
  const context = fx.unlock();
  return {fx,context,starts,stops,loaded:async () => {
    await new Promise(resolve=>setImmediate(resolve));
    decode();
  }};
}

test('music loops every minute, resumes at the wrapped offset and resets on restart', async () => {
  const {fx,context,starts,stops,loaded}=setup();
  await loaded();
  assert.equal(starts.length,0);
  fx.music(true,true);
  fx.music(true);
  assert.deepEqual(starts,[[0,0,true,60]]);
  context.currentTime=124;
  fx.music(false);
  assert.equal(stops.length,1);
  context.currentTime=135;
  fx.music(true);
  assert.deepEqual(starts[1],[135,4,true,60]);
  fx.music(true,true);
  assert.equal(stops.length,2);
  assert.deepEqual(starts[2],[135,0,true,60]);
});

test('a late decode respects the current battle and mute state', async () => {
  for (const active of [false,true]) {
    const {fx,starts,loaded}=setup();
    fx.music(true,true);
    if (!active) fx.music(false);
    await loaded();
    assert.equal(starts.length,Number(active));
  }
});
