// Auto-play moves the same scroll position the visitor can control manually.
(() => {
  const story = document.querySelector('.story');
  const stage = story.querySelector('.stage');
  const canvas = document.querySelector('#steak-story');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const poster = story.querySelector('.steak-poster');
  const copy = story.querySelector('.hero-copy');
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
  const labels = ['The Grill', 'The Cut', 'On the Bread', 'Onion & Spice', 'Garlic & Herbs'];
  const frames = {
    bread: [0, 0, 500, 514], onion: [0, 548, 171, 184],
    parsley: [175, 523, 187, 222], mint: [364, 535, 136, 205],
    plate: [14, 244, 466, 468], fire: [0, 260, 500, 240]
  };
  const sources = {};
  let width, height, size, x, y, distance;
  let visible = true, paused = false, loaded = false, last = 0, time = 0, frame = 0;
  let scene = -1;
  let automatic = !location.hash && scrollY === 0 && !reduce.matches;
  let playhead = 0, plateTurn = 0;
  const duration = 20500;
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
    size = Math.min(width * .91, height * .79);
    x = poster.offsetLeft;
    y = poster.offsetTop;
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

  // Sparks hang in the scene as the camera descends. Longer strands trace
  // arcs behind the food and brighten in response to the blade impacts.
  const strikes = [.139, .188, .237];
  function trails(p, camera, center) {
    const pulse = Math.max(...strikes.map(at => Math.exp(-Math.abs(p - at) * 90)));
    const flight = ease(p, .08, .19);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 0; i < (light.matches ? 19 : 33); i++) {
      const direction = i % 2 ? 1 : -1;
      const phase = (time * (.12 + i % 4 * .03) + i * .618 + camera * .23) % 1;
      const u = direction * (phase * 2 - 1);
      const length = direction * (.13 + (i % 6) * .024 + pulse * .18);
      const base = ((i * .386 + 2 - camera * .41) % 1) * 1.4 - .7;
      const curve = a => [
        center + a * width * .71,
        height * (.5 + base + direction * .14 * a + .07 * Math.sin(a * 3 + i))
      ];
      const start = curve(u - length);
      const tip = curve(u);
      const glow = ctx.createLinearGradient(...start, ...tip);
      glow.addColorStop(0, '#fa760000');
      glow.addColorStop(.68, '#ff9a16ad');
      glow.addColorStop(.96, '#ffe99b');
      glow.addColorStop(1, '#fff6d3');
      ctx.globalAlpha = (.49 + .46 * pulse) * flight * Math.sin(phase * Math.PI);
      ctx.strokeStyle = glow;
      ctx.beginPath();
      ctx.moveTo(...start);
      for (let j = 1; j <= 12; j++) ctx.lineTo(...curve(u - length * (1 - j / 12)));
      ctx.lineWidth = 1.1 + .5 * (i % 3);
      ctx.stroke();
      ctx.globalAlpha *= .22;
      ctx.lineWidth *= 3.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Cut the photograph along the actual seams. The entire right half
  // remains one piece throughout the fall, landing and final plate spin.
  const seams = [[0, 0], [93, 60], [148, 123], [248, 248], [500, 500]];
  function sirloin(index, cx, cy, span, angle, pitch = 1) {
    const [a, b] = seams[index], [c, d] = seams[index + 1];
    const pivot = index === 3 ? 374 : 250;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(span / 500, pitch * span / 500);
    ctx.translate(-pivot, -125);
    ctx.beginPath();
    ctx.moveTo(a - .6, 0);
    ctx.lineTo(c + .6, 0);
    ctx.lineTo(d + .6, 250);
    ctx.lineTo(b - .6, 250);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(poster, 0, 0, 500, 250);
    ctx.restore();
  }

  function season(p, span) {
    // Deterministic trajectories keep every pepper flake in place on rewind.
    for (let i = 0; i < 158; i++) {
      const t = range(p, .454 + (i * 31 % 137) * .00094, .59 + (i * 19 % 117) * .00055);
      if (!t) continue;
      const px = Math.cos(i * 53) * .35;
      const py = Math.sin(i * 19) * (.28 - .28 * Math.abs(px));
      ctx.fillStyle = ['#4f210b', '#efae40', '#fff3bf', '#ae3914', '#3c2111'][i % 5];
      const radius = span * (.002 + (i % 5) * .00085);
      ctx.beginPath();
      ctx.ellipse(span * (px + .1 * Math.cos(t * 5 + i) * (1 - t)),
        span * py - height * .89 * (1 - t * t), radius * 1.5, radius, i + t * 12, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  function garnish(p, span, leaves, angle) {
    for (let i = 0; i < (leaves ? 10 : 8); i++) {
      const arrival = (leaves ? .837 : .49) + i * .014;
      const t = range(p, arrival - .141, arrival);
      if (!t) continue;
      const a = i * 2.39;
      const radius = leaves ? .33 - (i % 3) * .085 : .13 + (i % 3) * .068;
      const spin = (1 - t) * Math.PI * 2;
      const left = span * (radius * Math.cos(a + spin) + .13 * (1 - t) * Math.sin(a + spin * 2));
      const altitude = height * .92 * (1 - t * t);
      const top = radius * .83 * Math.sin(a) * span - altitude * Math.cos(angle);
      const name = leaves ? (i % 3 ? 'mint' : 'parsley') : 'onion';
      const width = span * (leaves ? .077 + i % 3 * .022 : .116 + i % 4 * .018);
      const turn = a + spin * (i % 2 ? -1 : 1);
      ctx.save();
      ctx.shadowBlur = span * .012;
      ctx.shadowOffsetY = span * .009;
      ctx.shadowColor = '#29120295';
      draw(name, left - altitude * Math.sin(angle), top, width, turn, clamp(t * 6), .83 + .16 * Math.cos(spin * 2 + a));
      ctx.restore();
    }
  }

  function sequence(p) {
    const focus = ease(p, .055, .128);
    const cx = mix(x, width / 2, focus);
    const cy = mix(y, height * .465, focus);
    const first = range(p, .237, .425);
    const second = range(p, .603, .773);
    // World coordinates are in viewport heights. Follow each drop without
    // locking the subject to the center of the screen.
    const drop = Math.min(1.2 * height, height * .72 + width * .36);
    const breadDrop = drop * second * second;
    const camera = drop * (.18 * first * first + .82 * ease(first, 0, 1))
      + drop * (.72 * second * second + .28 * ease(second, 0, 1));
    const grillY = cy - camera;
    const landing = p - .425;
    const bounce = landing > 0 ? Math.sin(Math.min(Math.PI, landing * 82)) * .043 : 0;
    const bob = Math.sin(time * 2.25) * .025 * (1 - ease(p, .59, .712));
    const plateBounce = .018 * Math.sin(Math.PI * range(p, .773, .82));
    const breadY = cy + drop + breadDrop - camera + size * (bob + bounce - plateBounce);
    const plateY = cy + 2 * drop - camera;
    const spin = ease(p, .69, .995) * 2.4 + plateTurn;
    const breadAngle = -.28 + spin;
    const breadSize = size * (.925 - .153 * ease(p, .6, .785));
    const steakSize = mix(poster.offsetWidth, Math.min(width * .84, height * 1.25), focus);
    const steakAngle = mix(-.26, -.08, focus);

    copy.style.transform = 'translateY(' + (-height * focus * .7) + 'px)';
    copy.style.opacity = 1 - ease(p, .045, .108);
    story.classList.toggle('descending', p >= .107);
    stage.style.setProperty('--vignette', 1 - focus * .89);
    firelight.style.opacity = .92 - .62 * focus + .16 * ease(p, .8, .99);
    firelight.style.transform = 'translateY(' + (-camera * .065) + 'px) scale(1.18)';
    atmosphere(p);
    trails(p, camera / height, cx);

    if (p < .43) {
      for (let i = 0; i < 3; i++) {
        const released = ease(p, strikes[i], strikes[i] + .04);
        sirloin(i, cx - steakSize * .035 * released * (3 - i),
          grillY + released * steakSize * .022 * (i - 1), steakSize, steakAngle - .04 * released);
      }
      fireEffects.steam(ctx, cx, grillY + size * .04, steakSize, time, .53);
    }

    if (plateY < height + size) {
      draw('plate', cx, plateY, size * 1.08, spin);
    }
    if (breadY < height + size) {
      ctx.save();
      ctx.translate(cx, breadY);
      ctx.rotate(breadAngle);
      const pitch = .45 + .55 * ease(p, .36, .77);
      draw('bread', 0, 0, breadSize, 0, 1, pitch);
      ctx.restore();
    }

    const startX = cx + Math.cos(steakAngle) * .248 * steakSize;
    const startY = grillY + Math.sin(steakAngle) * .248 * steakSize;
    const fall = ease(first, 0, 1);
    const swing = Math.sin(Math.PI * first);
    const meatY = startY + drop * Math.pow(first, 1.39) + (breadY - grillY - drop) * fall
      - Math.sin(steakAngle) * .248 * steakSize * fall - size * swing * .025;
    const meatSize = mix(steakSize, breadSize * 1.12, fall);
    if (first > .8) {
      ctx.save();
      ctx.translate(cx, breadY);
      ctx.rotate(breadAngle);
      ctx.fillStyle = 'rgba(33,10,1,' + .58 * ease(first, .8, 1) + ')';
      ctx.beginPath();
      ctx.ellipse(0, .025 * breadSize, breadSize * .297, breadSize * .21, 0, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
    }
    sirloin(3, mix(startX, cx, fall), meatY, meatSize,
      mix(steakAngle, breadAngle, fall) + swing * 1.16, 1 - .24 * fall);

    for (const [i, impact] of strikes.entries()) {
      const phase = p - impact;
      if (phase < -.025 || phase > .024) continue;
      const [a, b] = seams[i + 1];
      const cutX = (a + b) / 1000 - .5;
      const strike = ease(phase, -.022, .002) - ease(phase, .003, .023);
      ctx.save();
      ctx.translate(cx, grillY);
      ctx.rotate(steakAngle);
      ctx.globalAlpha = ease(phase, -.025, -.012) * (1 - ease(phase, .013, .024));
      fireEffects.knife(ctx, steakSize * cutX, steakSize * (-.32 + strike * .355),
        steakSize * .8, -Math.PI / 2 + (a - b) / 250, range(phase, -.004, .021));
      ctx.restore();
    }

    if (p < .349) return;
    ctx.save();
    ctx.translate(cx, breadY);
    ctx.rotate(breadAngle);
    garnish(p, breadSize, false, breadAngle);
    season(p, breadSize);
    const sauce = range(p, .756, .94);
    fireEffects.pour(ctx, sauce, breadSize * .81, false, breadAngle);
    garnish(p, breadSize, true, breadAngle);
    ctx.restore();
    fireEffects.steam(ctx, cx, breadY, size * 1.15, time, .65 * ease(p, .69, .8));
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
        automatic = false;
        hint.textContent = 'Scroll to explore ↓';
      }
    }
    last = now;
    const p = clamp(-story.getBoundingClientRect().top / distance);
    if (p < .6) plateTurn = 0;
    else if (!paused) plateTurn += .00011 * delta * ease(p, .72, .86);
    const current = [.104, .25, .436, .741].filter(edge => p >= edge).length;
    if (scene !== current) {
      chapter.textContent = '0' + (current + 1) + ' / 05 · ' + labels[current];
      hint.textContent = automatic ? 'Auto · scroll to take over' : 'Scroll to explore ↓';
      scene = current;
    }
    controls.style.setProperty('--progress', .02 + .98 * p);
    ctx.clearRect(0, 0, width, height);
    sequence(p);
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
      poster.style.opacity = '';
      story.classList.remove('descending');
      copy.removeAttribute('style');
      stage.removeAttribute('style');
      firelight.removeAttribute('style');
      canvas.hidden = true;
      return;
    }
    story.classList.add('playing');
    if (!loaded) {
      try {
        await Promise.all([
          fireEffects.load(),
          poster.decode(),
          loadSheet('flatbread', ['bread', 'onion', 'parsley', 'mint']),
          loadSheet('finish', ['plate']),
          loadSheet('atmos', ['fire'])
        ]);
      } catch {
        story.classList.remove('playing');
        return;
      }
      if (reduce.matches) return;
      loaded = true;
    }
    if (scrollY > 0 || location.hash) manual();
    controls.hidden = false;
    canvas.hidden = false;
    poster.style.opacity = '0';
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
    if (!automatic && (paused || playhead < 1)) {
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
