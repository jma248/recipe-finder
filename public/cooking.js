// Auto-play moves the same scroll position the visitor can control manually.
(() => {
  const story = document.querySelector('.story');
  const stage = story.querySelector('.stage');
  const canvas = document.querySelector('#shawarma');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const roast = story.querySelector('.roast');
  const poster = roast.querySelector('img');
  const firelight = story.querySelector('.firelight');
  const controls = story.querySelector('.story-controls');
  const chapter = document.querySelector('#chapter');
  const hint = story.querySelector('.scroll-hint');
  const toggle = document.querySelector('#motion-toggle');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const light = matchMedia('(max-width: 740px), (pointer: coarse)');
  const clamp = n => Math.min(1, Math.max(0, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const range = (n, a, b) => clamp((n - a) / (b - a));
  const ease = (n, a, b) => {
    const t = range(n, a, b);
    return t * t * (3 - 2 * t);
  };
  const labels = ['The Grill', 'The Slice', 'The Assembly', 'The Wrap', 'The Final Reveal'];
  const frames = {
    bread: [5, 9, 158, 156],
    knife: [334, 234, 165, 30], lamb: [2, 345, 161, 143], strip: [166, 361, 161, 109],
    onion: [333, 369, 163, 88], wrap: [6, 42, 484, 168], plate: [14, 244, 466, 468],
    fire: [0, 260, 500, 240], smoke: [0, 0, 500, 216]
  };
  const sources = {};
  let width, height, size, x, y, roastHeight, distance, rotation;
  let visible = true, paused = false, loaded = false, last = 0, time = 0, frame = 0;
  let scene = -1;
  let automatic = !location.hash && scrollY === 0 && !reduce.matches;
  let playhead = 0;
  const duration = 18000;
  const replay = story.querySelector('#replay-story');

  function manual() {
    automatic = false;
    toggle.textContent = '▶';
    toggle.setAttribute('aria-label', 'Play cooking story');
    hint.textContent = 'Scroll to explore ↓';
  }
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    window.addEventListener(event, e => {
      if (controls.contains(e.target) && event !== 'wheel') return;
      if (automatic) manual();
    }, { passive: true });
  }
  window.addEventListener('hashchange', manual);

  function measure() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    const mobile = matchMedia('(max-width: 740px) and (orientation: portrait)').matches;
    size = mobile ? Math.min(width * .91, height * .49) : Math.min(width * .48, height * .76);
    x = roast.offsetLeft;
    y = roast.offsetTop;
    roastHeight = roast.offsetHeight;
    distance = Math.max(1, story.offsetHeight - height);
    const scale = Math.min(devicePixelRatio, light.matches ? 1.15 : 1.6, 2048 / width);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    request();
  }

  // Sprite coordinates are in units of 1/500 of the source width.
  function draw(name, left, top, span, angle = 0, opacity = 1, depth = 1) {
    if (opacity <= 0 || !span) return;
    const [sx, sy, sw, sh] = frames[name];
    const image = sources[name];
    const unit = image.naturalWidth / 500;
    const h = span * sh / sw;
    ctx.save();
    ctx.translate(left, top);
    ctx.rotate(angle);
    ctx.scale(1, depth);
    ctx.globalAlpha *= clamp(opacity);
    ctx.drawImage(image, sx * unit, sy * unit, sw * unit, sh * unit, -span / 2, -h / 2, span, h);
    ctx.restore();
  }

  function atmosphere(p) {
    const intensity = 1 - .64 * ease(p, .2, .46) + .35 * ease(p, .78, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < (light.matches ? 1 : 3); i++) {
      const phase = time * (1.8 + i * .4) + i * 3;
      const flutter = Math.sin(phase) + .4 * Math.sin(phase * 2.6);
      draw('fire', x + size * (.12 + Math.cos(phase) * .03), y + size * (.36 - .02 * flutter),
        size * (1.58 - i * .3), -.08 + .06 * i, intensity * (.25 + .045 * flutter), 1 + flutter * .09);
    }
    fireEffects.steam(ctx, x, y, size * 1.35, time, .33);
    ctx.lineCap = 'round';
    for (let i = 1; i <= (light.matches ? 28 : 68); i++) {
      const age = (i * .618 + time * (.062 + (i % 8) * .014)) % 1;
      const left = x + size * (.75 * Math.sin(i * 17) - .31 * age + .04 * Math.cos(i + age * 8));
      const top = y + size * (.6 - age * 1.32);
      const streak = i % 11 === 0 ? size * .038 : 1 + i % 3;
      ctx.globalAlpha = (.3 + .52 * intensity) * Math.sin(Math.PI * age);
      ctx.lineWidth = .65 + i % 3 * .52;
      ctx.strokeStyle = i % 3 ? '#ff701b' : '#ffcd69';
      ctx.beginPath();
      ctx.moveTo(left, top);
      ctx.lineTo(left + streak * .45, top + streak);
      ctx.stroke();
    }
    ctx.restore();
  }

  const impacts = [.115, .176, .237];
  function cutHeight(i) {
    return y + roastHeight * (-.19 + i * .21 - 1.28 * ease(impacts[i], .214, .395));
  }

  function carve(p) {
    if (p < .055 || p > .31) return;
    const cut = p < .14 ? 0 : p < .201 ? 1 : 2;
    const phase = p - impacts[cut];
    const contact = ease(phase, -.024, .003);
    const recoil = ease(phase, .003, .025);
    const drop = contact - recoil;
    const height = cut === 0 ? cutHeight(0) : mix(cutHeight(cut - 1), cutHeight(cut), ease(phase, -.036, -.012));
    ctx.save();
    ctx.globalAlpha = ease(p, .055, .09) * (1 - ease(p, .255, .31));
    fireEffects.knife(ctx, x + size * (.18 - .18 * drop + .38 * (1 - ctx.globalAlpha)),
      height - size * .255 * (1 - drop), size * .86, -.51 + .28 * drop, range(phase, -.005, .023));
    ctx.restore();
  }

  function assemble(p, top) {
    const fade = 1 - ease(p, .694, .72);
    if (p < .1 || fade <= 0) return;
    const lower = ease(p, .55, .64);
    const upper = ease(p, .617, .705);
    const hinge = size * .133;
    // Project the two outer flaps around parallel fold lines. The middle
    // stays under the filling, so there is no dissolve through the bread.
    function flap(side, amount) {
      const cos = Math.cos(Math.PI * amount);
      const line = top + side * hinge;
      ctx.save();
      ctx.translate(x, line);
      ctx.scale(1, cos);
      ctx.beginPath();
      ctx.rect(-size / 2, 0, size, side * size / 2);
      ctx.clip();
      draw('bread', 0, -side * hinge, size * .91, 0, fade * ease(p, .21, .36));
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - size / 2, top - hinge - 1, size, hinge * 2 + 2);
    ctx.clip();
    draw('bread', x, top, size * .91, 0, fade * ease(p, .21, .36));
    ctx.restore();
    // Each shaving leaves the blade at its own height, then accelerates
    // toward a fixed place on the bread as the camera follows the pile.
    for (let i = 0; i < 17; i++) {
      const cut = i % 3;
      const release = impacts[cut] + .0016 * Math.floor(i / 3);
      const t = range(p, release, .365 + cut * .036 + (i % 5) * .012);
      if (!t) continue;
      const from = cutHeight(cut);
      const offset = ((i * 7) % 17 - 8) * .035;
      const left = x + size * (mix(.02 * Math.sin(i), offset, t) + .105 * Math.sin(t * Math.PI) * Math.cos(i));
      const target = y + size * (.034 * Math.cos(i * 3)) + (top - y) * ease(t, .68, 1);
      const fall = 1 - (1 - t) ** 2;
      const level = mix(from, target, fall * fall) + size * .12 * Math.sin(t * Math.PI * 2) * Math.sin(3 * i);
      draw(i % 4 ? 'strip' : 'lamb', left, level, size * (i % 4 ? .15 : .194),
        (1 - t) * (i % 2 ? 4 : -4) + .32 * Math.sin(i), fade * clamp(t * 10));
    }
    for (let i = 0; i < 8; i++) {
      const t = range(p, .368 + i * .01, .484 + i * .01);
      draw('onion', x + size * ((i - 3.5) * .078 + .08 * Math.sin(t * 6 + i) * (1 - t)),
        top - size * (.045 + .85 * (1 - t * t)), size * .138,
        (1 - t) * 5 + i * 1.7, fade * clamp(t * 5), .74 + .24 * Math.cos(t * 9));
    }
    flap(1, lower);
    flap(-1, upper);
  }

  function serve(p, top) {
    if (p < .55) return;
    const roll = ease(p, .664, .71);
    if (!roll) return;
    const land = ease(p, .73, .87);
    const tilt = -.32 * ease(p, .69, .78) + .14 * Math.sin(time * .28) * land + .25 * ease(p, .86, 1);
    const center = top + size * (.14 * land - .07 * Math.sin(land * Math.PI));
    const plateY = y + size * .85 * (1 - ease(p, .71, .85));
    const plateWidth = size * 1.04;
    draw('plate', x, plateY, plateWidth, tilt, ease(p, .71, .82));
    ctx.save();
    ctx.translate(x, center);
    ctx.rotate(tilt);
    ctx.globalAlpha = roll;
    const span = size * (.91 - .09 * land);
    ctx.fillStyle = 'rgba(0,0,0,' + .75 * land + ')';
    ctx.beginPath();
    ctx.ellipse(0, size * .06, span * .5, span * .142, 0, 0, Math.PI * 2);
    ctx.fill();
    draw('wrap', 0, 0, span);
    fireEffects.pour(ctx, range(p, .854, .988), span);
    ctx.restore();
    fireEffects.steam(ctx, x, center, size, time, .58 * ease(p, .82, .93));
  }

  function paint(now) {
    frame = 0;
    if (!visible || document.hidden || !loaded || reduce.matches) return;
    const elapsed = now - last;
    if (!paused && elapsed < (light.matches ? 41 : 32)) return request();
    const delta = Math.min(80, elapsed);
    if (!paused) time += delta / 1000;
    if (automatic && !paused) {
      playhead = Math.min(1, playhead + delta / duration);
      window.scrollTo({ top: Math.round(playhead * distance), behavior: 'instant' });
      if (playhead === 1) {
        manual();
        paused = true;
      }
    }
    last = now;
    const p = clamp(-story.getBoundingClientRect().top / distance);
    const current = [ .085, .32, .555, .785 ].filter(edge => p >= edge).length;
    if (scene !== current) {
      chapter.textContent = '0' + (current + 1) + ' / 05 · ' + labels[current];
      hint.textContent = automatic ? 'Auto · scroll to take over' : 'Scroll to explore ↓';
      scene = current;
    }
    controls.style.setProperty('--progress', .02 + .98 * p);
    const lift = roastHeight * 1.28 * ease(p, .214, .395);
    const top = y + size * (1.05 * (1 - ease(p, .22, .435)) - .14 * ease(p, .665, .735));
    roast.style.transform = 'translate(-50%, calc(-50% - ' + lift + 'px))';
    roast.style.opacity = 1 - ease(p, .315, .39);
    if (rotation && p < .39) rotation(time * .14 + p * .91);
    firelight.style.opacity = .82 - .49 * ease(p, .21, .47) + .16 * ease(p, .8, 1);
    ctx.clearRect(0, 0, width, height);
    atmosphere(p);
    carve(p);
    assemble(p, top);
    serve(p, top);
    if (!paused) request();
  }

  function request() {
    if (!frame && visible && !document.hidden && loaded && !reduce.matches) {
      frame = requestAnimationFrame(paint);
    }
  }

  async function loadSheet(file, names) {
    const img = new Image();
    img.src = '/images/cooking/' + file + (light.matches ? '-small' : '') + '.webp';
    await img.decode();
    for (const name of names) sources[name] = img;
  }

  async function syncMotion() {
    if (reduce.matches) {
      manual();
      story.classList.remove('playing');
      controls.hidden = true;
      poster.hidden = false;
      roast.removeAttribute('style');
      firelight.removeAttribute('style');
      canvas.hidden = true;
      roast.querySelector('canvas').hidden = true;
      return;
    }
    story.classList.add('playing');
    if (!loaded) {
      try {
        await Promise.all([
          fireEffects.load(),
          poster.decode(),
          loadSheet('parts', ['bread', 'knife', 'lamb', 'strip', 'onion']),
          loadSheet('finish', ['wrap', 'plate']),
          loadSheet('atmos', ['smoke', 'fire'])
        ]);
      } catch {
        story.classList.remove('playing');
        return;
      }
      if (reduce.matches) return;
      if (!light.matches && navigator.hardwareConcurrency !== 1) {
        try { rotation = createRotisserie(roast.querySelector('canvas'), poster); }
        catch { rotation = null; }
      }
      loaded = true;
    }
    if (scrollY > 0 || location.hash) manual();
    controls.hidden = false;
    canvas.hidden = false;
    roast.querySelector('canvas').hidden = !rotation;
    poster.hidden = Boolean(rotation);
    measure();
  }

  function play(position) {
    playhead = position;
    last = performance.now();
    paused = false;
    automatic = true;
    scene = -1;
    toggle.textContent = 'Ⅱ';
    toggle.setAttribute('aria-label', 'Pause cooking story');
    request();
  }
  toggle.addEventListener('click', () => {
    if (!automatic) {
      const current = clamp(scrollY / distance);
      play(current > .999 ? 0 : current);
    } else {
      paused = true;
      manual();
      request();
    }
  });
  replay.addEventListener('click', () => play(0));
  new IntersectionObserver(([entry]) => {
    // An anchor jump can leave the bottom edge touching the viewport.
    visible = entry.intersectionRatio > 0;
    request();
  }, { threshold: [0, .0001] }).observe(story);
  addEventListener('resize', measure);
  addEventListener('scroll', request, { passive: true });
  document.addEventListener('visibilitychange', request);
  reduce.addEventListener('change', syncMotion);
  syncMotion();
})();
