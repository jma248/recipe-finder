// Scroll alone advances the recipe. Fire, smoke and spit rotation stay ambient.
(() => {
  const story = document.querySelector('.story');
  const stage = story.querySelector('.stage');
  const canvas = document.querySelector('#shawarma');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const roast = story.querySelector('.roast');
  const poster = roast.querySelector('img');
  const firelight = story.querySelector('.firelight');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const light = matchMedia('(max-width: 740px), (pointer: coarse)');
  const clamp = n => Math.min(1, Math.max(0, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const range = (n, a, b) => clamp((n - a) / (b - a));
  const ease = (n, a, b) => {
    const t = range(n, a, b);
    return t * t * (3 - 2 * t);
  };
  const frames = {
    bread: [0, 314, 500, 142], knife: [0, 0, 500, 44], lamb: [0, 165, 500, 147],
    ring0: [0, 0, 163, 163], ring1: [165, 0, 164, 163], ring2: [331, 0, 169, 163],
    mint: [22, 16, 137, 136], parsley: [172, 7, 145, 150], curly: [330, 12, 160, 148],
    wrap: [0, 39, 500, 239], plate: [0, 295, 500, 201],
    fire: [0, 260, 500, 240], smoke: [0, 0, 500, 216]
  };
  const sources = {};
  let width, height, size, x, y, roastHeight, distance, rotation;
  let visible = true, loaded = false, last = 0, time = 0, frame = 0;
  let progress = null;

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
    const intensity = 1 - .93 * ease(p, .2, .46);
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

  // A short wind-up accelerates into the cut and slows at release.
  function stroke(p) {
    const t = range(p, .088, .23);
    return ease(t ** 1.45, 0, 1);
  }

  // One downward draw. The exposed length of the slice follows the edge.
  function carve(p) {
    if (p < .035 || p > .294) return;
    const cut = stroke(p);
    const approach = 1 - ease(p, .035, .091);
    const exit = ease(p, .23, .294);
    const w = Math.min(size * .77, width * .71);
    const contact = x + roastHeight * (.098 - .066 * cut);
    const level = y + roastHeight * (-.32 + .47 * cut);
    const lift = Math.sin(Math.PI * approach);
    const angle = -.32 - .13 * lift + .49 * cut - .24 * exit;
    ctx.save();
    ctx.translate(contact + w * (.4 * approach + .43 * exit), level + size * (.075 * exit - .11 * lift));
    ctx.rotate(angle);
    ctx.globalAlpha = (1 - approach) * (1 - exit);
    const pull = .17 - .23 * cut + .034 * Math.sin(cut * Math.PI * 2);
    ctx.shadowColor = '#150a01b0';
    ctx.shadowBlur = w * .014;
    ctx.shadowOffsetY = w * .015;
    draw('knife', w * pull, -w * .031, w);
    ctx.shadowColor = 'transparent';
    const glow = Math.sin(Math.PI * cut);
    ctx.globalCompositeOperation = 'lighter';
    const gold = ctx.createLinearGradient(-w * .52, 0, w * .42, 0);
    gold.addColorStop(0, '#ff760000');
    gold.addColorStop(.47, '#ffb42c');
    gold.addColorStop(.56, '#fff6be');
    gold.addColorStop(1, '#ff830000');
    ctx.strokeStyle = gold;
    for (let i = 0; i < 7; i++) {
      const trail = w * i * .021 * glow;
      ctx.globalAlpha = glow * (i === 0 ? 1 : .87 / Math.sqrt(i));
      ctx.lineWidth = w * (i === 0 ? .008 : .003);
      ctx.beginPath();
      ctx.moveTo(-w * .64, -trail * 1.65);
      ctx.quadraticCurveTo(-w * .09, trail * .12, w * .46, -trail * .58);
      ctx.stroke();
    }
    // A pair of longer arcs linger behind the moving blade.
    for (const offset of [.18, .215]) {
      ctx.globalAlpha = glow * .88;
      ctx.lineWidth = w * .0038;
      ctx.beginPath();
      ctx.moveTo(-w * .56, -w * offset);
      ctx.bezierCurveTo(-w * .22, -w * offset, -w * .18, w * .08, w * .43, -w * .035);
      ctx.stroke();
    }
    const flare = ctx.createRadialGradient(0, 0, 0, 0, 0, .115 * w);
    flare.addColorStop(0, '#fffbd6');
    flare.addColorStop(.2, '#ffb22b9c');
    flare.addColorStop(1, '#ff760000');
    ctx.globalAlpha = glow;
    ctx.fillStyle = flare;
    ctx.fillRect(-w * .12, -w * .12, w * .24, w * .24);
    for (let i = 0; i < 24; i++) {
      const t = (cut * 2 + i * .618) % 1;
      const dx = Math.cos(i * 4) * w * .34;
      const dy = -w * (.22 + .14 * Math.sin(i * 7));
      ctx.globalAlpha = glow * (1 - t);
      ctx.lineWidth = w * .003;
      ctx.beginPath();
      ctx.moveTo(dx * t, dy * t + w * .17 * t * t);
      ctx.lineTo(dx * (t + .055), dy * (t + .055) + w * .17 * t * t);
      ctx.stroke();
    }
    ctx.restore();
  }

  function slice(p, top, fade) {
    const cut = stroke(p);
    if (!cut) return;
    const fall = range(p, .23, .43);
    const turn = ease(fall, 0, 1);
    const length = mix(roastHeight * .47, size * .58, turn);
    const angle = mix(-1.43 + .27 * cut, -.045, turn);
    const contact = x + roastHeight * (.098 - .066 * cut);
    const edge = y + roastHeight * (-.32 + .47 * cut);
    const left = mix(contact + Math.cos(angle) * length * cut / 2, x, turn);
    const start = edge + Math.sin(-1.43 + .27 * cut) * length * cut / 2;
    const bounce = Math.sin(Math.PI * range(p, .43, .464));
    const level = mix(start, y - size * .043, fall * fall)
      + size * (-.095 * Math.sin(Math.PI * fall) - .028 * bounce);
    ctx.save();
    ctx.globalAlpha = fade * ease(fall, .78, 1);
    ctx.fillStyle = '#351504b0';
    ctx.beginPath();
    ctx.ellipse(x, top + size * .005, size * .29, size * .042, -.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(left, level);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.rect(-length * cut / 2, -length / 2, length * cut, length);
    ctx.clip();
    draw('lamb', length * (1 - cut) / 2, 0, length, 0, fade, 1 - turn * .15);
    ctx.restore();
  }

  // Lay down a continuous coil. The tip and the stream share the same path.
  function garlic(t, span, tilt = 0) {
    if (!t) return;
    const end = ease(t, 0, .93);
    const point = u => {
      const a = u * Math.PI * 7.6;
      return [.86 * (u - .5) + .096 * Math.sin(a), -.068 * Math.cos(a) + .013 * Math.sin(9 * u)];
    };
    ctx.save();
    ctx.scale(span, span);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const ribbon = new Path2D();
    for (let i = 0; i <= Math.ceil(end * 125); i++) {
      ribbon.lineTo(...point(Math.min(end, i / 125)));
    }
    function coat(path, thickness) {
      for (const [color, width, dy] of [
        ['#41230da6', 1.17, .011], ['#bd935c', 1, .004], ['#efdbac', .94, 0],
        ['#fff4d6', .71, -.005], ['#fffffa', .22, -.012]
      ]) {
        ctx.save();
        ctx.translate(0, dy);
        ctx.lineWidth = width * thickness;
        ctx.strokeStyle = color;
        ctx.stroke(path);
        ctx.restore();
      }
    }
    for (const u of [.13, .395, .66]) {
      const drip = ease(end, u, u + .32);
      if (!drip) continue;
      const [dx, dy] = point(u);
      const bottom = dy + drip * (u === .395 ? .16 : .112);
      const tail = new Path2D();
      tail.moveTo(dx, dy);
      tail.quadraticCurveTo(dx + .024, dy + .04 * drip, dx + .014, bottom);
      coat(tail, .033);
      ctx.beginPath();
      ctx.arc(dx + .014, bottom, .024 * drip, 0, Math.PI * 2);
      ctx.fillStyle = '#fff3d1';
      ctx.fill();
    }
    coat(ribbon, .051);
    if (t < .95) {
      ctx.translate(...point(end));
      ctx.rotate(-tilt);
      ctx.globalAlpha *= ease(t, 0, .05) * (1 - ease(t, .9, .95));
      const stream = new Path2D();
      const reach = height / span;
      for (let i = 0; i <= 60; i++) {
        const rise = reach * i / 60;
        const phase = end * 24 + rise * 10;
        const sway = (.093 * Math.sin(phase) + .022 * Math.sin(phase * 2)) * Math.min(1, rise * 6);
        stream.lineTo(sway, -rise);
      }
      coat(stream, .035);
    }
    ctx.restore();
  }

  function assemble(p, top) {
    if (p < .1 || p >= .704) return;
    const fold = ease(p, .665, .704);
    const fade = 1;
    // The far rim travels toward the viewer, hiding the filling as it rolls.
    ctx.save();
    ctx.translate(x, top);
    ctx.scale(1 - .08 * fold, 1 - .16 * fold);
    ctx.translate(-x, -top);
    if (fold) {
      ctx.beginPath();
      ctx.rect(x - size / 2, top + size * (.48 * fold - .24), size, size);
      ctx.clip();
    }
    const lower = ease(p, .55, .64);
    const upper = ease(p, .617, .705);
    const depth = 1.18 + .34 * ease(p, .5, .685);
    const hinge = size * .081 * depth;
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
      draw('bread', 0, -side * hinge, size * .91, 0, fade * ease(p, .21, .36), depth);
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - size / 2, top - hinge - 1, size, hinge * 2 + 2);
    ctx.clip();
    draw('bread', x, top, size * .91, 0, fade * ease(p, .21, .36), depth);
    ctx.restore();
    // Draw each flap behind the filling until it passes vertical.
    if (lower < .5) flap(1, lower);
    if (upper < .5) flap(-1, upper);
    slice(p, top, fade);
    for (let i = 0; i < 8; i++) {
      const t = range(p, .368 + i * .01, .484 + i * .01);
      const spin = (1 - t) * 8 + i * 2.4;
      const drift = .2 * (1 - t) * Math.cos(spin);
      const depth = .68 + .31 * Math.sin(spin);
      draw('ring' + i % 3, x + size * ((i - 3.5) * .068 + drift),
        top - size * (.09 + .96 * (1 - t * t) + .02 * Math.sin(i * 3)),
        size * (.108 + .019 * (i % 3)), spin * (1 - t) + .23 * Math.sin(i),
        fade * clamp(t * 5), mix(depth, .58, ease(t, .86, 1)));
    }
    // Follow the falling onions with a ribbon of garlic sauce.
    ctx.save();
    ctx.translate(x, top - size * .079);
    ctx.globalAlpha = fade;
    garlic(range(p, .455, .582), size * .52);
    ctx.restore();
    // Sweep herbs down the same spiral as the onions before the bread closes.
    for (let i = 0; i < 11; i++) {
      const t = range(p, .33 + i * .012, .47 + i * .011);
      if (!t) continue;
      const turn = i * 2.4 + (1 - t) * 7;
      const left = x + size * (.24 * Math.sin(turn) + .075 * (1 - t));
      const level = top - size * (.093 + .94 * (1 - t * t) + .04 * Math.cos(turn));
      draw(['parsley', 'mint', 'curly'][i % 3], left, level, size * (.05 + i % 4 * .012),
        turn, fade * clamp(t * 6), .8 + .18 * Math.sin(turn));
    }
    if (lower >= .5) flap(1, lower);
    if (upper >= .5) flap(-1, upper);
    ctx.restore();
  }

  function serve(p, top) {
    if (p < .55) return;
    const roll = ease(p, .665, .704);
    if (!roll) return;
    const land = ease(p, .73, .87);
    // Project the circular turntable into the camera's low viewing angle.
    const turn = (ease(p, .71, 1) - .5) * 1.14 + .09 * Math.sin(time * .42);
    const tilt = Math.atan2(.39 * Math.sin(turn), Math.cos(turn)) * land;
    const center = top + size * (.125 * land - .09 * Math.sin(land * Math.PI));
    const plateY = y + size * (.087 + .76 * (1 - ease(p, .71, .85)));
    draw('plate', x, plateY, size * 1.08, 0, ease(p, .71, .82));
    ctx.save();
    ctx.translate(x, plateY - size * .029);
    ctx.scale(1, .32);
    ctx.rotate(turn);
    ctx.beginPath();
    ctx.arc(0, 0, size * .436, 0, 2 * Math.PI);
    ctx.clip();
    draw('plate', 0, size * .029 / .32, size * 1.08, 0, ease(p, .71, .82), 1 / .32);
    ctx.restore();
    ctx.save();
    ctx.translate(x, center);
    ctx.rotate(tilt);
    if (roll < 1) {
      ctx.beginPath();
      ctx.rect(-size / 2, -size, size, size * (.78 + .51 * roll));
      ctx.clip();
    }
    const span = size * (.88 - .115 * land) * (1 - .28 * land * (1 - Math.cos(turn)));
    ctx.fillStyle = 'rgba(0,0,0,' + .8 * land + ')';
    ctx.beginPath();
    ctx.ellipse(0, span * .145, span * .49, span * .073, .08, 0, Math.PI * 2);
    ctx.fill();
    // Tuck the near edge under the filling as the roll closes.
    ctx.save();
    ctx.translate(0, -size * .015 * (1 - roll));
    ctx.rotate(-.14 * (1 - roll));
    draw('wrap', 0, 0, span, 0, 1, .85 + .15 * roll);
    ctx.restore();
    ctx.translate(-span * .055, -span * .103);
    garlic(range(p, .854, .988), span * .62, tilt);
    for (let i = 0; i < 9; i++) {
      const t = range(p, .81 + i * .012, .9 + i * .012);
      const turn = i * 3 + 6 * (1 - t);
      draw('parsley', span * ((i - 4) * .061 + .15 * Math.sin(turn) * (1 - t)),
        span * (.044 * Math.cos(turn) - (1 - t * t)), span * .044, turn, clamp(t * 5));
    }
    ctx.restore();
    fireEffects.steam(ctx, x, center, size, time, .83 * ease(p, .82, .93));
  }

  function paint(now) {
    frame = 0;
    if (!visible || document.hidden || !loaded || reduce.matches) return;
    const target = clamp(-story.getBoundingClientRect().top / distance);
    // Limit ambient redraws while keeping every scroll frame responsive.
    if (progress === target && now - last < 32) return request();
    const elapsed = Math.min(48, now - last);
    last = now;
    time += elapsed / 1000;
    // Match the original pancake scroll easing, including immediate large jumps.
    if (progress === null || Math.abs(target - progress) > .6) {
      progress = target;
    } else {
      progress = mix(progress, target, 1 - Math.exp(-elapsed / 38));
      if (Math.abs(target - progress) < .0002) progress = target;
    }
    const p = progress;
    const lift = roastHeight * 1.28 * ease(p, .23, .395);
    const top = y + size * (1.05 * (1 - ease(p, .22, .43)) - .14 * ease(p, .665, .735));
    roast.style.transform = 'translate(-50%, calc(-50% - ' + lift + 'px))';
    roast.style.opacity = 1 - ease(p, .315, .39);
    if (rotation && p < .39) rotation(time * .14 + p * .91);
    else if (!rotation && p < .39) {
      // A quiet parallax shift keeps the lightweight spit centered on its rod.
      poster.style.transform = 'perspective(650px) rotateY(' + 12 * Math.sin(time * .68 + p * 11) + 'deg)';
    }
    firelight.style.opacity = .79 - .77 * ease(p, .21, .47);
    ctx.clearRect(0, 0, width, height);
    atmosphere(p);
    assemble(p, top);
    carve(p);
    serve(p, top);
    request();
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
      progress = null;
      story.classList.remove('playing');
      poster.hidden = false;
      poster.style.transform = '';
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
          loadSheet('blade', ['knife']),
          loadSheet('shawarma', ['bread', 'lamb', 'ring0', 'ring1', 'ring2']),
          loadSheet('herbs', ['parsley', 'mint', 'curly']),
          loadSheet('feast', ['wrap', 'plate']),
          loadSheet('atmos', ['smoke', 'fire'])
        ]);
      } catch {
        story.classList.remove('playing');
        return;
      }
      if (reduce.matches) return;
      if (navigator.hardwareConcurrency !== 1) {
        try { rotation = createRotisserie(roast.querySelector('canvas'), poster, light.matches); }
        catch { rotation = null; }
      }
      loaded = true;
    }
    canvas.hidden = false;
    roast.querySelector('canvas').hidden = !rotation;
    poster.hidden = Boolean(rotation);
    measure();
  }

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
