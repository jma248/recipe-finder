// All times on this cue sheet are fractions of the rendered scroll sequence.
const storySound = (() => {
  const button = document.querySelector('#story-sound');
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!button || !AudioEngine) return;
  const cues = [
    [.101, 'slice1', .35], [.148, 'slice2', .34], [.195, 'slice3', .38],
    [.237, 'air', .15], [.383, 'air', .12], [.43, 'land', .49],
    [.468, 'land', .17, 1.54], [.512, 'land', .12, 1.92],
    [.725, 'air', .21], [.864, 'plate', .47], [.929, 'finale', .32]
  ].map(([at, name, volume, rate = 1]) => ({ at, name, volume, rate, armed: true, last: -10 }));
  let context, master, loading, ready = false, enabled = false, visible = false;
  let previous = null, suspendTimer, duckUntil = 0, movingUntil = 0;
  const buffers = new Map();
  const beds = {};
  const shots = new Set();

  function gain(parent) {
    const node = context.createGain();
    node.gain.value = 0;
    node.connect(parent);
    return node;
  }

  function fade(node, value, seconds) {
    if (node.target === value) return;
    node.target = value;
    node.gain.setTargetAtTime(value, context.currentTime, seconds);
  }

  // The 24 kHz MP3 exports include 1,105 samples of encoder/decoder delay.
  const offset = 1105 / 24000;
  const loops = { oud: 24, embers: 7, rustle: .83, pour: 2 };

  async function load() {
    const names = new Set([...Object.keys(loops), ...cues.map(c => c.name)]);
    await Promise.all([...names].map(async name => {
      const response = await fetch('/audio/' + name + '.mp3');
      if (!response.ok) throw Error('Sound unavailable');
      buffers.set(name, await context.decodeAudioData(await response.arrayBuffer()));
    }));
    for (const [name, length] of Object.entries(loops)) {
      const source = context.createBufferSource();
      source.buffer = buffers.get(name);
      source.loop = true;
      source.loopStart = offset;
      source.loopEnd = offset + length;
      beds[name] = gain(master);
      source.connect(beds[name]);
      source.start(0, offset);
    }
    ready = true;
  }

  function hit(cue) {
    const now = context.currentTime;
    cue.armed = false;
    if (now - cue.last < 1.2) return;
    cue.last = now;
    const source = context.createBufferSource();
    source.buffer = buffers.get(cue.name);
    source.playbackRate.value = cue.rate;
    const level = gain(master);
    source.connect(level);
    const end = now + (source.buffer.duration - offset) / cue.rate;
    level.gain.linearRampToValueAtTime(cue.volume, now + .008);
    level.gain.setTargetAtTime(0, end - .05, .012);
    source.onended = () => { shots.delete(source); level.disconnect(); };
    shots.add(source);
    source.start(0, offset);
    duckUntil = Math.max(duckUntil, end);
  }

  function mix(p) {
    if (!ready || !enabled || !visible || document.hidden) return;
    const now = context.currentTime;
    const from = previous ?? p;
    const delta = p - from;
    previous = p;
    if (Math.abs(delta) > .00004 && Math.abs(delta) < .1) movingUntil = now + .14;
    for (const cue of cues) {
      if (p < cue.at - .045) cue.armed = true;
      // Skip large seeks instead of firing every sound crossed at once.
      if (cue.armed && delta > 0 && delta < .1 && from < cue.at && p >= cue.at && p - cue.at < .026) hit(cue);
    }
    const moving = now < movingUntil;
    const pouring = moving && ((p > .46 && p < .58) || (p > .87 && p < .992));
    const folding = moving && p > .565 && p < .729;
    const duck = now < duckUntil || pouring || folding;
    fade(beds.oud, duck ? .073 : .165, duck ? .035 : .23);
    fade(beds.embers, .31 * Math.max(0, Math.min(1, (.36 - p) / .14)), .11);
    fade(beds.pour, pouring ? .17 : 0, .04);
    fade(beds.rustle, folding ? .22 : 0, .045);
  }

  function pause(immediate) {
    previous = null;
    clearTimeout(suspendTimer);
    if (!context) return;
    fade(master, 0, .024);
    const stop = () => {
      for (const source of shots) source.stop();
      duckUntil = movingUntil = 0;
      context.suspend().catch(() => {});
    };
    if (immediate) stop();
    else suspendTimer = setTimeout(stop, 140);
  }

  async function sync() {
    if (!enabled || !visible || document.hidden) return pause(document.hidden);
    clearTimeout(suspendTimer);
    try {
      if (!context) {
        context = new AudioEngine();
        master = gain(context.destination);
      }
      await context.resume();
      loading ||= load();
      await loading;
      if (enabled && visible && !document.hidden) fade(master, .85, .14);
    } catch {
      loading = null;
      enabled = false;
      button.setAttribute('aria-pressed', 'false');
      button.title = 'Sound unavailable. Try again';
      pause(true);
    }
  }

  button.addEventListener('click', () => {
    enabled = !enabled;
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? 'Mute sound' : 'Enable sound';
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', () => pause(true));
  window.addEventListener('pageshow', sync);
  return {
    mix,
    show(value) {
      if (visible === value) return;
      visible = value;
      button.hidden = !visible;
      sync();
    }
  };
})();
