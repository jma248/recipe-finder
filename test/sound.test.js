const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

test('sound requires opt-in, ducks music, gates repeats and pauses on hide', async () => {
  const events = {};
  const listen = (name, handle) => { events[name] = handle; };
  const button = { addEventListener: listen, setAttribute() {} };
  const document = { querySelector: () => button, addEventListener: listen };
  const played = [];
  const gains = [];
  const requests = [];
  let engine;
  class AudioContext {
    constructor() { engine = this; this.currentTime = 0; }
    resume() { this.state = 'running'; }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
    decodeAudioData(url) { return { url, duration: 1 }; }
    createGain() {
      const gain = { linearRampToValueAtTime() {}, setTargetAtTime(v) { this.value = v; } };
      gains.push(gain);
      return { gain, connect() {} };
    }
    createBufferSource() {
      return { playbackRate: {}, connect() {}, stop() {}, start() { if (!this.loop) played.push(this.buffer.url); } };
    }
  }
  const sound = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/sound.js'), 'utf8') + '\nstorySound', {
    window: { AudioContext, addEventListener: listen }, document, clearTimeout, setTimeout,
    fetch(url) {
      requests.push(url);
      return { ok: true, arrayBuffer: () => url };
    }
  });
  sound.show(true);
  sound.mix(0);
  assert.equal(engine, undefined);
  assert.deepEqual(requests, []);
  events.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(requests.length, 11);
  for (const url of requests) assert.ok(fs.statSync(path.join(__dirname, '../public', url)).size > 0);
  sound.mix(.09);
  const music = gains[1].value;
  sound.mix(.105);
  assert.ok(gains[1].value < music);
  engine.currentTime = 2;
  sound.mix(.099);
  sound.mix(.108);
  assert.deepEqual(played, ['/audio/slice1.mp3']);
  sound.mix(.03);
  sound.mix(.105);
  assert.equal(played.length, 2);
  sound.mix(.87);
  assert.equal(played.length, 2);
  sound.mix(.9);
  assert.ok(gains[4].value > 0);
  engine.currentTime += .3;
  sound.mix(.9);
  assert.equal(gains[4].value, 0);
  document.hidden = true;
  events.visibilitychange();
  assert.equal(engine.state, 'suspended');
});
