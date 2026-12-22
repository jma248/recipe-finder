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
    bread: [0, 149, 500, 142], knife: [0, 0, 500, 44], lamb: [0, 0, 500, 147],
    ring0: [0, 0, 163, 163], ring1: [165, 0, 164, 163], ring2: [331, 0, 169, 163],
    mint: [22, 16, 137, 136], parsley: [172, 7, 145, 150], curly: [330, 12, 160, 148],
    wrap: [0, 0, 500, 250], dressed: [0, 0, 500, 250], plate: [0, 0, 500, 201],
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

  // Three pulls on the same cut. Downward travel slows as the hand
  // changes direction, keeping the knife and exposed meat synchronized.
  function saw(p) {
    const t = range(p, .088, .23);
    return Math.sin(6 * Math.PI * t) * Math.sin(Math.PI * t);
  }

  function stroke(p) {
    const t = range(p, .088, .23);
    return ease(t - .88 * Math.sin(12 * Math.PI * t) / (12 * Math.PI), 0, 1);
  }

  // Keep the edge against the spit through each pull.
  function carve(p) {
    if (p < .035 || p > .294) return;
    const cut = stroke(p);
    const approach = 1 - ease(p, .035, .091);
    const exit = ease(p, .23, .294);
    const w = Math.min(size * .77, width * .71);
    const contact = x + roastHeight * (.098 - .066 * cut);
    const level = y + roastHeight * (-.32 + .47 * cut);
    const lift = Math.sin(Math.PI * approach);
    const angle = -.29 - .13 * lift + .45 * cut - .24 * exit + .085 * saw(p);
    ctx.save();
    ctx.translate(contact + w * (.4 * approach + .43 * exit), level + size * (.075 * exit - .11 * lift));
    ctx.rotate(angle);
    ctx.globalAlpha = (1 - approach) * (1 - exit);
    const pull = .17 - .155 * cut + .118 * saw(p);
    ctx.shadowColor = '#150a01b0';
    ctx.shadowBlur = w * .014;
    ctx.shadowOffsetY = w * .015;
    draw('knife', w * pull, -w * .031, w);
    ctx.shadowColor = 'transparent';
    const glow = Math.sin(Math.PI * cut) * (1 - .52 * Math.abs(saw(p)));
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

  function slice(p, top) {
    const cut = stroke(p);
    if (!cut) return;
    const fall = range(p, .23, .43);
    const turn = ease(fall, 0, 1);
    const length = mix(roastHeight * .47, size * .58, turn);
    const angle = mix(-1.43 + .27 * cut + .065 * saw(p), -.045, turn);
    const contact = x + roastHeight * (.098 - .066 * cut);
    const edge = y + roastHeight * (-.32 + .47 * cut);
    const left = mix(contact + Math.cos(angle) * length * cut / 2, x, turn);
    const start = edge + Math.sin(-1.43 + .27 * cut) * length * cut / 2;
    const bounce = Math.sin(Math.PI * range(p, .43, .464));
    const level = mix(start, y - size * .043, fall * fall)
      + size * (-.095 * Math.sin(Math.PI * fall) - .028 * bounce);
    ctx.save();
    ctx.globalAlpha = ease(fall, .78, 1);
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
    draw('lamb', length * (1 - cut) / 2, 0, length, 0, 1, 1 - turn * .15);
    ctx.restore();
  }

  // Lay down a continuous coil. The tip and the stream share the same path.
  function garlic(t, span, tilt = 0) {
    if (!t) return;
    const end = ease(t, .16, .93);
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
    if (end) coat(ribbon, .051);
    ctx.translate(...point(end));
    pour(t, 1, tilt, height / span);
    ctx.restore();
  }

  // The spout winds around a vertical axis. Each section follows the
  // one above it, with the lower end pinned to the food.
  function pour(t, span, tilt, reach = height / span) {
    if (t <= 0 || t >= 1) return;
    ctx.save();
    ctx.rotate(-tilt);
    ctx.scale(span, span);
    const opacity = ctx.globalAlpha * (1 - ease(t, .92, 1));

    const start = reach * (1 - ease(t, 0, .16));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const coil = new Path2D();
    const steps = light.matches ? 70 : 116;
    for (let i = 0; i <= steps; i++) {
      const h = start + (reach - start) * i / steps;
      const phase = t * 19 + h * 13;
      const radius = .118 * ease(h, 0, .26);
      coil.lineTo(radius * Math.sin(phase), -h + radius * .5 * Math.cos(phase));
    }
    for (const [color, weight, shift] of [
      ['#a97547', .031, .002], ['#edd4a3', .028, 0],
      ['#fff6dc', .021, -.003], ['#fffefa', .006, -.007]
    ]) {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(shift, 0);
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.stroke(coil);
      ctx.restore();
    }
    ctx.restore();
  }

  // The two matching textures share the wrap's local coordinates. Sauce
  // spreads downward behind the stream and stays on the turning sandwich.
  function dressWrap(t, span, tilt) {
    const u = ease(t, .16, .94);
    const tip = -.36 + .64 * u;
    if (u < 1) draw('wrap', 0, 0, span);
    if (u > 0) {
      ctx.save();
      if (u < 1) {
        const edge = tip + .32 * ease(u, .87, 1);
        ctx.beginPath();
        ctx.moveTo(-span, -span);
        ctx.lineTo(span * (edge + .13), -span);
        ctx.quadraticCurveTo(span * edge, -span * .18, span * (edge - .14), span * .32);
        ctx.lineTo(-span, span * .32);
        ctx.clip();
      }
      draw('dressed', 0, 0, span);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(span * tip, span * (-.175 + .048 * u + .025 * Math.sin(u * 24)));
    pour(t, span, tilt);
    ctx.restore();
  }

  // Use one curved contact line for both sides of the fold, even in reverse.
  function foldEdge(t, side) {
    const edge = size * (.54 * t - .27) - side;
    ctx.beginPath();
    ctx.moveTo(-size, edge - .14 * size);
    ctx.quadraticCurveTo(0, edge + .14 * size, size, edge + .14 * size);
    ctx.lineTo(size, side * size);
    ctx.lineTo(-size, side * size);
    ctx.closePath();
    ctx.clip();
  }

  function assemble(p, top) {
    if (p < .1 || p >= .729) return;
    const fold = ease(p, .645, .729);
    // The far rim travels toward the viewer, hiding the filling as it rolls.
    ctx.save();
    ctx.translate(x, top);
    if (fold) foldEdge(fold, 1);
    ctx.scale(1 - .26 * fold, 1 - .42 * fold);
    ctx.translate(-x, -top);
    const lower = ease(p, .565, .67);
    const upper = ease(p, .61, .725);
    const depth = 1.18 + .34 * ease(p, .5, .685);
    // Rotate the bread in its own plane, then project it at the same
    // foreshortening as the plate. Stop the spin as the flaps lift.
    function pita(cx, cy) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, depth * 142 / 500);
      ctx.rotate(-Math.PI * 2 * (1 - ease(p, .22, .565)));
      draw('bread', 0, 0, size * .91, 0, ease(p, .21, .36), 500 / 142);
      ctx.restore();
    }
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
      pita(0, -side * hinge);
      ctx.restore();
    }
    if (!lower && !upper) {
      pita(x, top);
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - size / 2, top - hinge - 1, size, hinge * 2 + 2);
      ctx.clip();
      pita(x, top);
      ctx.restore();
      if (lower < .5) flap(1, lower);
      if (upper < .5) flap(-1, upper);
    }
    slice(p, top);
    for (let i = 0; i < 8; i++) {
      const t = range(p, .368 + i * .01, .484 + i * .01);
      const spin = (1 - t) * 8 + i * 2.4;
      const drift = .2 * (1 - t) * Math.cos(spin);
      const depth = .85 + .145 * Math.sin(spin);
      draw('ring' + i % 3, x + size * ((i - 3.5) * .068 + drift),
        top - size * (.09 + .96 * (1 - t * t) + .02 * Math.sin(i * 3)),
        size * (.108 + .019 * (i % 3)), spin * (1 - t) + .23 * Math.sin(i),
        clamp(t * 5), mix(depth, .73, ease(t, .86, 1)));
    }
    // Follow the falling onions with a ribbon of garlic sauce.
    ctx.save();
    ctx.translate(x, top - size * .079);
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
        turn, clamp(t * 6), .8 + .18 * Math.sin(turn));
    }
    if (lower >= .5) flap(1, lower);
    if (upper >= .5) flap(-1, upper);
    ctx.restore();
  }

  function serve(p, top) {
    if (p < .55) return;
    const roll = ease(p, .645, .729);
    if (!roll) return;
    // Both objects share a camera. It leads the accelerating wrap down
    // to the plate and settles at contact, with a small damped rebound.
    const drop = range(p, .729, .864);
    const land = ease(drop, 0, 1);
    const travel = Math.min(height * .82, size * 1.38);
    const lead = width < height ? .58 : .85;
    const camera = travel * mix(drop * drop, ease(drop, 0, .94), lead);
    const rebound = Math.sin(Math.PI * range(p, .864, .893));
    // Project the circular turntable into the camera's low viewing angle.
    const turn = (ease(p, .71, 1) - .5) * 1.14 + .09 * Math.sin(time * .42);
    const tilt = Math.atan2(.39 * Math.sin(turn), Math.cos(turn)) * land;
    const center = top + travel * drop * drop - camera - size * (.018 * land + .025 * rebound);
    const plateY = y + size * .092 + travel - camera;
    draw('plate', x, plateY, size * 1.08, 0, ease(p, .729, .79));
    ctx.save();
    ctx.translate(x, plateY - size * .029);
    ctx.scale(1, .32);
    ctx.rotate(turn);
    ctx.beginPath();
    ctx.arc(0, 0, size * .436, 0, 2 * Math.PI);
    ctx.clip();
    draw('plate', 0, size * .029 / .32, size * 1.08, 0, ease(p, .729, .79), 1 / .32);
    ctx.restore();
    ctx.save();
    ctx.translate(x, center);
    ctx.rotate(tilt + .16 * Math.sin(Math.PI * drop));
    if (roll < 1) foldEdge(roll, -1);
    const span = size * (.88 - .115 * land) * (1 - .28 * land * (1 - Math.cos(turn)));
    ctx.fillStyle = 'rgba(0,0,0,' + .8 * ease(drop, .77, 1) + ')';
    ctx.beginPath();
    ctx.ellipse(0, span * .145, span * .49, span * .073, .08, 0, Math.PI * 2);
    ctx.fill();
    // Tuck the near edge under the filling as the roll closes.
    ctx.save();
    ctx.translate(0, -size * .015 * (1 - roll));
    ctx.rotate(-.14 * (1 - roll));
    ctx.scale(1, .79 + .21 * roll);
    dressWrap(range(p, .862, .994), span, tilt);
    ctx.restore();
    ctx.translate(-span * .055, -span * .103);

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
      progress = mix(progress, target, 1 - Math.exp(-elapsed / 58));
      if (Math.abs(target - progress) < .0002) progress = target;
    }
    const p = progress;
    const lift = roastHeight * 1.28 * ease(p, .23, .395);
    const top = y + size * 1.05 * (1 - ease(p, .22, .43));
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
          loadSheet('pita', ['bread', 'lamb']),
          loadSheet('rings', ['ring0', 'ring1', 'ring2']),
          loadSheet('herbs', ['parsley', 'mint', 'curly']),
          loadSheet('rolled', ['wrap']),
          loadSheet('toum', ['dressed']),
          loadSheet('ceramic', ['plate']),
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
