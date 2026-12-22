// Scroll alone advances the recipe. Fire, smoke and spit rotation stay ambient.
(() => {
  const audio = typeof storySound === 'undefined' ? null : storySound;
  const story = document.querySelector('.story');
  const stage = story.querySelector('.stage');
  const canvas = document.querySelector('#shawarma');
  let ctx = canvas.getContext('2d');
  if (!ctx) return;
  const roast = story.querySelector('.roast');
  const rear = document.createElement('canvas');
  rear.setAttribute('aria-hidden', 'true');
  rear.className = 'rear-light';
  roast.before(rear);
  const rearLight = rear.getContext('2d');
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
    spoon: [0, 0, 500, 250],
    bread: [0, 149, 500, 142], knife: [0, 14, 500, 95], lamb: [0, 0, 500, 147],
    salt: [29, 128, 110, 114], pepper: [195, 130, 115, 108], chili: [358, 132, 112, 112],
    ring0: [0, 0, 163, 163], ring1: [165, 0, 164, 163], ring2: [331, 0, 169, 163],
    mint: [22, 16, 137, 136], parsley: [172, 7, 145, 150], curly: [330, 12, 160, 148],
    wrap: [0, 0, 500, 250], plate: [0, 0, 500, 201],
    fire: [0, 260, 500, 240], smoke: [0, 0, 500, 216]
  };
  const sources = {};
  let width, height, size, x, y, roastHeight, distance, rotation;
  let visible = true, loaded = false, last = 0, time = 0, frame = 0;
  let progress = null, spitAngle = 0;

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
    rear.width = width;
    rear.height = height;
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

  // Each stroke cuts deeper. The last draw lifts the blade clear.
  function stroke(p) {
    return .31 * ease(p, .088, .128) + .38 * ease(p, .131, .178)
      + .31 * ease(p, .181, .23);
  }

  function pull(p) {
    return ease(p, .081, .123) - ease(p, .128, .172) + ease(p, .177, .224);
  }

  // The cut face stays on the skewer as the carved portion peels away.
  function cutFace(p, lift) {
    const cut = stroke(p);
    if (!cut || p > .39) return;
    const {left, level} = bladeContact(0);
    const length = roastHeight * .469;
    ctx.save();
    ctx.translate(left, level - lift);
    ctx.rotate(1.69);
    ctx.globalAlpha = .87 * (1 - ease(p, .315, .39));
    ctx.beginPath();
    ctx.rect(0, -length * .16, length * cut, length * .32);
    ctx.clip();
    draw('lamb', length / 2, 0, length, 0, 1, .79);
    ctx.restore();
  }

  function bladeContact(cut) {
    return {
      left: x + roastHeight * (.085 - .055 * cut),
      level: y + roastHeight * (-.309 + .466 * cut)
    };
  }

  // The return stroke approaches from the other side. Pivot through
  // vertical about the contact point instead of teleporting the handle.
  const releaseAt = .249;
  function knifePose(p) {
    const cut = stroke(p);
    const edge = bladeContact(cut);
    const sweep = pull(p);
    const pivot = ease(p, .118, .15) - ease(p, .168, .204);
    const guide = ease(p, .212, releaseAt);
    const angle = -.66 + .21 * sweep - 1.65 * pivot + .27 * guide;
    const widthPx = Math.min(size * .75, width * .72);
    return {
      angle, sweep, pivot, guide, widthPx,
      left: edge.left + size * .087 * guide,
      level: edge.level + size * .036 * guide
    };
  }

  function carve(p) {
    if (p < .035 || p > .303) return;
    const approach = 1 - ease(p, .035, .088);
    const exit = ease(p, releaseAt, .303);
    const { left, level, widthPx: w, sweep, angle, pivot } = knifePose(p);
    ctx.save();
    ctx.translate(left + w * (.4 * approach + .52 * exit), level - size * (.25 * exit + .11 * approach));
    ctx.rotate(angle - .27 * exit);
    ctx.globalAlpha = (1 - approach) * (1 - exit);
    const handle = .14 - .146 * sweep;
    // Contact shadow is strongest at the heel of the cut.
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, w * .21);
    shade.addColorStop(0, '#1e0900ca');
    shade.addColorStop(1, '#1e090000');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(0, 0, w * .20, w * .022, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.shadowColor = '#150a01b0';
    ctx.shadowBlur = w * .014;
    ctx.shadowOffsetY = w * .015;
    // Pitch the broad face into the meat without moving the cutting edge.
    const pitch = .71 - .45 * Math.sin(Math.PI * pivot) + .12 * exit;
    draw('knife', w * handle, -w * .074 * pitch, w, 0, 1, pitch);
    ctx.shadowColor = 'transparent';
    const glow = .84 * Math.sin(Math.PI * sweep) * (1 - exit);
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
      const t = (stroke(p) * 2 + i * .618) % 1;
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
    const fall = range(p, releaseAt, .43);
    const turn = ease(fall, 0, 1);
    const length = mix(roastHeight * .47, size * .58, turn);
    // Anchor the exposed end to the moving blade until the last pull.
    // After release the slice keeps its outward momentum and drops.
    const blade = knifePose(Math.min(p, releaseAt));
    const peel = -1.54 + .46 * cut + .14 * blade.guide - .09 * blade.pivot;
    const angle = mix(peel, -.045, turn);
    const half = roastHeight * .235 * cut;
    const left = mix(blade.left + Math.cos(peel) * half, x, turn)
      + size * .045 * Math.sin(Math.PI * fall) * (1 - fall);
    const start = blade.level + Math.sin(peel) * half;
    const bounce = Math.sin(Math.PI * range(p, .441, .466));
    const level = mix(start, (fall < 1 ? y : top) - size * .043, fall * fall) - size * .028 * bounce;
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
    ctx.shadowColor = '#260c00c4';
    ctx.shadowBlur = length * .035;
    ctx.shadowOffsetX = -length * .025;
    ctx.beginPath();
    ctx.rect(-length * cut / 2, -length / 2, length * cut, length);
    ctx.clip();
    draw('lamb', length * (1 - cut) / 2, 0, length, 0, 1, 1 - turn * .15);
    ctx.restore();
  }

  // Work in the food's coordinates so the sauce stays on the turning wrap.
  // The spoon leads the pour. The lower edge catches up as the sauce runs.
  const coating = document.createElement('canvas');
  const paintSauce = coating.getContext('2d');
  const layerWidth = light.matches ? 420 : 800;
  coating.width = layerWidth;
  coating.height = layerWidth / 2;
  let lastPour = '';

  // Cubic paths in the texture's 500-unit coordinate system. The first
  // point is at the crown, the last curls under the shaded side.
  const ribbons = [
    [95, 6, 57, 4, -17, 86, 15, 122],
    [141, 11, 94, 6, 4, 106, 49, 142],
    [181, 15, 121, 20, 51, 125, 91, 160],
    [232, 19, 172, 23, 88, 124, 139, 178],
    [277, 23, 224, 24, 119, 143, 191, 194],
    [330, 26, 275, 25, 157, 160, 243, 209],
    [389, 32, 325, 15, 219, 160, 302, 228]
  ];

  function curvePoint(path, t, axis) {
    const s = 1 - t;
    return s ** 3 * path[axis] + 3 * s * s * t * path[axis + 2]
      + 3 * s * t * t * path[axis + 4] + t ** 3 * path[axis + 6];
  }

  const runoff = document.createElement('canvas');
  runoff.width = layerWidth;
  runoff.height = layerWidth / 2;
  const wet = runoff.getContext('2d');

  function coatWrap(travel, t) {
    const c = paintSauce;
    c.drawImage(sources.coated, -.5, -.25, 1, .5);

    // Overlapping soft strokes expose only the areas reached by the liquid.
    // Compute from absolute progress so the flow also works in reverse.
    wet.save();
    wet.clearRect(0, 0, runoff.width, runoff.height);
    wet.scale(layerWidth / 500, layerWidth / 500);
    wet.lineCap = 'round';
    wet.strokeStyle = '#fff';
    wet.shadowColor = '#fff';
    wet.shadowBlur = layerWidth * .009;
    const head = travel * (ribbons.length - 1);
    for (const [i, path] of ribbons.entries()) {
      const age = head - i + .08 + 2.1 * ease(t, .905, .996);
      if (age <= 0) break;
      // Accelerate over the crest, then taper off at the underside.
      const length = ease(age, 0, 1.32 + .11 * i);
      wet.globalAlpha = ease(age, 0, .21);
      wet.lineWidth = 17 + 14 * ease(age, 0, 1);
      wet.beginPath();
      wet.moveTo(path[0], path[1]);
      for (let j = 1; j <= 28; j++) {
        const v = length * j / 28;
        wet.lineTo(curvePoint(path, v, 0), curvePoint(path, v, 1));
      }
      wet.stroke();
    }
    wet.restore();
    c.globalCompositeOperation = 'destination-in';
    c.drawImage(runoff, -.5, -.25, 1, .5);
    // Only the original bread silhouette can receive the finishing pour.
    c.drawImage(sources.wrap, -.5, -.25, 1, .5);
  }

  function garlic(t, span, tilt = 0, wrapped = false) {
    if (t <= 0) return;
    const travel = range(t, .21, .905);
    const u = mix(travel, ease(travel, 0, 1), .32);
    const key = wrapped + '/' + t;
    const head = u * (ribbons.length - 1);
    const i = Math.min(Math.floor(head), ribbons.length - 2);
    const lip = axis => mix(ribbons[i][axis], ribbons[i + 1][axis], head - i) / 500;
    const across = wrapped ? lip(0) - .528 : -.387 + .774 * u;
    const along = wrapped ? lip(1) - .227 + .005 * Math.sin(23 * u)
      : -.015 + .063 * Math.sin(19 * u + .5);

    if (u > 0 && lastPour !== key) {
      lastPour = key;
      const c = paintSauce;
      c.save();
      c.setTransform(layerWidth, 0, 0, layerWidth, layerWidth / 2, layerWidth / 4);
      c.clearRect(-.5, -.25, 1, .5);
      if (wrapped) {
        coatWrap(u, t);
      } else {
        c.beginPath();
        c.ellipse(0, .025, .447, .144, 0, 0, 2 * Math.PI);
        c.clip();
        c.drawImage(sources.drizzle, -.415, -.101, .83, .236);
        const edge = across + .57 * along + .013 + ease(t, .82, .99) * .38;
        const mask = c.createLinearGradient(edge - .047, 0, edge, .027);
        mask.addColorStop(0, '#000');
        mask.addColorStop(1, '#0000');
        c.globalCompositeOperation = 'destination-in';
        c.fillStyle = mask;
        c.fillRect(-.5, -.25, 1, .5);
      }
      c.restore();
    }
    if (u > 0) {
      ctx.save();
      if (!wrapped) {
        ctx.shadowBlur = span * .008;
        ctx.shadowOffsetY = span * .005;
        ctx.shadowColor = '#35140085';
      }
      ctx.drawImage(coating, -span / 2, -span / 4, span, span / 2);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(across * span, along * span);
    pour(t, span, tilt, along - (wrapped ? -.13 : 0));
    ctx.restore();
  }

  // Anchor the stream to the spoon lip. A short delay between release
  // and contact lets the last drops separate under gravity.
  function pour(t, span, tilt, offset) {
    if (t <= 0 || t >= 1) return;
    const enter = ease(t, 0, .14);
    const leave = ease(t, .895, 1);
    const reach = .266 + .024 * Math.sin(11 * t) + .78 * offset;
    const drift = .052 * Math.sin(Math.PI * range(t, .1, .905)) + .24 * offset;
    ctx.save();
    ctx.rotate(-tilt);
    ctx.scale(span, span);
    const fall = range(t, .1, .21);
    const release = range(t, .805, .905);
    const edge = (fraction, side) => {
      const h = mix(1 - fall * fall, 1 - release * release, fraction);
      const sway = drift * h * h + .009 * Math.sin(h * 6 + t * 16) * h * (1 - h);
      const neck = .008 + .006 * h ** 6 + .005 * (1 - h) ** 5;
      const r = neck * (1 + .07 * Math.sin(12 * h + t * 27)) * (1 - .7 * release);
      return [sway + side * r, -h * reach];
    };
    if (fall && release < 1) {
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) ctx.lineTo(...edge(i / 32, 1));
      for (let i = 32; i >= 0; i--) ctx.lineTo(...edge(i / 32, -1));
      ctx.closePath();
      const cream = ctx.createLinearGradient(0, 0, drift, -reach);
      cream.addColorStop(0, '#fff5dd');
      cream.addColorStop(.72, '#f6e7cf');
      cream.addColorStop(1, '#e2c599');
      ctx.fillStyle = cream;
      ctx.fill();
      ctx.beginPath();
      for (let i = 0; i <= 32; i++) ctx.lineTo(...edge(i / 32, -.48));
      ctx.strokeStyle = '#fffaf0';
      ctx.lineWidth = .0028;
      ctx.stroke();
    }
    for (const age of [fall, range(t, .838, .93)]) {
      if (!age || age === 1) continue;
      ctx.beginPath();
      ctx.ellipse(drift * (1 - age * age) ** 2, -reach * (1 - age * age), .007, .011, .12, 0, 2 * Math.PI);
      ctx.fillStyle = '#fff0da';
      ctx.fill();
    }
    ctx.translate(drift + .3 * (1 - enter + leave), -reach + .017 - .12 * (1 - enter + leave));
    ctx.rotate(.08 + .31 * (1 - enter + leave) - .06 * Math.sin(8 * t));
    ctx.scale(-1, 1);
    ctx.globalAlpha *= enter * (1 - leave);
    const width = .79;
    draw('spoon', -.352 * width, -.243 * width, width);
    ctx.restore();
  }

  // Project the toasted underside around the filling. Each band moves
  // up the near face and over the crown as the contact angle increases.
  function rollBread(roll, span) {
    const img = sources.wrap;
    const bands = light.matches ? 48 : 80;
    const radius = span * .25;
    const arc = Math.PI * (.65 * roll + .35 * ease(roll, 0, 1));
    const curl = Math.sin(Math.PI * roll) ** 2;
    const base = radius * (.37 + .63 * ease(roll, .39, .9));
    const depth = radius * (.82 + .18 * ease(roll, .38, .88));
    // Tight inner turn expands to the full radius as the seam closes.
    const project = a => base - depth * (1 - Math.cos(a)) * (1 - .24 * curl * (1 - a / arc));
    const texture = a => (1 + Math.cos(Math.PI - arc + a)) * .5;
    for (let i = 0; i < bands; i++) {
      const a = arc * i / bands;
      const b = arc * (i + 1) / bands;
      const src = texture(b) * img.height;
      const rows = texture(a) * img.height - src;
      const y0 = project(b);
      const dy = project(a) - y0;
      if (rows < .005 || dy < .005) continue;
      const width = span * (.63 + .37 * ease(roll, .42, .87) - .04 * (1 - roll) * Math.cos(a));
      ctx.drawImage(img, 0, src, img.width, rows,
        -width / 2, y0, width, dy + .55);
    }
  }

  // Stagger the release and vary lateral speed, tumble and rebound.
  // Each ingredient follows the same path in reverse when scrolling up.
  function toss(i, p, release, duration) {
    const seed = Math.sin(i * 17.17);
    const age = (p - release - seed * .009) / (duration + .014 * Math.cos(i * 5));
    const t = clamp(age);
    const bounce = Math.sin(Math.PI * range(age, 1, 1.14));
    const flight = 1 - t;
    const drift = (.19 * seed + .08 * Math.sin(i * 8)) * flight;
    const rise = (.74 + .19 * Math.cos(i * 4)) * flight * (1 + .85 * t)
      + (.016 + .009 * seed) * bounce;
    const angle = (flight * (3.7 + 3 * seed) + .14 * bounce) * (i % 2 ? 1 : -1);
    return { drift, rise, angle, opacity: ease(t, 0, .18) };
  }

  function seasoning(p, top) {
    if (p < .336) return;
    ctx.save();
    for (let i = 0; i < 72; i++) {
      const grain = toss(i, p, .346 + .084 * (i % 13) / 13, .139);
      if (!grain.opacity) continue;
      const dx = .253 * Math.sin(i * 39) + grain.drift;
      const dy = .038 + .053 * Math.sin(i * 7) + grain.rise;
      const radius = size * (.009 + .003 * (i % 4)) * (1 + grain.rise);
      draw(['salt', 'pepper', 'salt', 'chili', 'pepper'][i % 5],
        x + dx * size, top - dy * size, radius, grain.angle + i, grain.opacity);
    }
    ctx.restore();
  }

  // Capture the dressed bread once, in local coordinates. Every ingredient
  // then travels through exactly the same bend as its patch of bread.
  const dressed = document.createElement('canvas');
  const tucked = document.createElement('canvas');
  for (const sheet of [dressed, tucked]) {
    sheet.width = layerWidth;
    sheet.height = layerWidth / 2;
  }
  let capturedSize = 0;

  function bundle(p, top) {
    if (capturedSize !== size) {
      const screen = ctx;
      ctx = dressed.getContext('2d');
      try {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, layerWidth, layerWidth / 2);
        ctx.translate(layerWidth / 2, layerWidth / 4);
        ctx.scale(layerWidth / size, layerWidth / size);
        ctx.translate(-x, -top);
        fillBread(.584, top);
        capturedSize = size;
      } finally {
        ctx = screen;
      }
    }
    const c = tucked.getContext('2d');
    const w = layerWidth;
    const h = w / 2;
    const crease = .324 * w;
    c.clearRect(0, 0, w, h);
    c.drawImage(dressed, w / 2 - crease, 0, 2 * crease, h,
      w / 2 - crease, 0, 2 * crease, h);
    // Curl the ends inward around the meat, one slightly ahead of the other.
    for (const side of [-1, 1]) {
      const bend = ease(p, side < 0 ? .584 : .595, side < 0 ? .636 : .647);
      let edge = crease;
      const strip = (w / 2 - crease) / 28;
      c.save();
      c.translate(w / 2, 0);
      c.scale(side, 1);
      for (let i = 0; i < 28; i++) {
        const angle = Math.PI * (bend + .27 * Math.sin(Math.PI * bend) * (i / 28 - .5));
        const dx = strip * Math.cos(angle);
        const lift = .39 * (crease + i * strip - edge) + .045 * w * Math.sin(angle) * i / 28;
        c.save();
        c.translate(edge, -lift);
        c.scale(side * Math.sign(dx || 1), 1);
        const from = w / 2 + side * (crease + i * strip) - (side < 0 ? strip : 0);
        c.drawImage(dressed, from, 0, strip, h, side < 0 ? -Math.abs(dx) : 0,
          0, Math.abs(dx) + .65, h);
        c.restore();
        edge += dx;
      }
      c.restore();
    }
    // The near rim carries the filling up and away over the cylinder.
    // Rows at the crest foreshorten before disappearing behind it.
    const roll = ease(p, .631, .717);
    const bands = light.matches ? 54 : 96;
    ctx.save();
    ctx.translate(x, top);
    ctx.rotate(.09 * Math.sin(Math.PI * roll));
    const span = size * (1 - .25 * roll);
    const rounding = .16 * ease(p, .584, .636);
    const project = v => size * mix(v, .09 * Math.sin(Math.PI * (v - .16) * 2) - .016, roll);
    for (let i = 0; i < bands; i++) {
      const v = i / bands * .5 - .25;
      const start = project(v);
      const dy = project(v + .5 / bands) - start;
      if (dy <= 0) continue;
      const rowWidth = span * (1 - rounding * (v * 4) ** 4);
      ctx.drawImage(tucked, 0, i * h / bands, w, h / bands,
        -rowWidth / 2, start, rowWidth, dy + .65);
    }
    ctx.restore();
  }

  function assemble(p, top) {
    if (p < .1 || p >= .729) return;
    if (p >= .584) bundle(p, top);
    else fillBread(p, top);
  }

  function fillBread(p, top) {
    const depth = 1.22 + .4 * ease(p, .32, .55);
    const spin = -Math.PI * 2 * (1 - ease(p, .22, .43));
    // Offset the underside in camera space, so the lit rim has thickness
    // even while the top turns in the plane of the bread.
    ctx.save();
    ctx.translate(x, top);
    ctx.globalAlpha = ease(p, .21, .36);
    const shade = ctx.createLinearGradient(0, size * .09, 0, size * .205);
    shade.addColorStop(0, '#260d0000');
    shade.addColorStop(1, '#220700b8');
    for (let i = 4; i >= 0; i--) {
      ctx.save();
      ctx.translate(0, size * i * .005);
      ctx.scale(1, depth * 142 / 500);
      ctx.rotate(spin);
      draw('bread', 0, 0, size * .91, 0, 1, 500 / 142);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.ellipse(0, size * .018, size * .394, size * depth * .116, 0, 0, Math.PI * 2);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.restore();
    slice(p, top);
    for (let i = 0; i < 8; i++) {
      const ring = toss(i, p, .311 + i * .012, .154);
      const dx = .216 * Math.sin(i * 2.42) + ring.drift;
      const dy = .043 + .055 * Math.cos(i * 2.42) + ring.rise;
      ctx.save();
      ctx.shadowColor = 'rgba(35,10,0,' + .68 * (1 - ease(ring.rise, 0, .14)) + ')';
      ctx.shadowBlur = size * .008;
      ctx.shadowOffsetY = size * .006;
      draw('ring' + i % 3, x + size * dx, top - size * dy,
        size * (.102 + .02 * (i % 3)), ring.angle + .25 * Math.sin(i),
        ring.opacity, mix(.51 + .06 * Math.cos(i), .71 + .28 * Math.sin(2 * ring.angle + i), ease(ring.rise, 0, .18)));
      ctx.restore();
    }
    seasoning(p, top);
    // Drizzle the filling before tucking in the near edge.
    ctx.save();
    const sauceWidth = size * .695;
    ctx.translate(x, top - size * .022);
    garlic(range(p, .455, .582), sauceWidth);
    ctx.restore();
    for (let i = 0; i < 11; i++) {
      const leaf = toss(i + 9, p, .338 + i * .009, .142);
      const flutter = .04 * Math.sin(leaf.angle * 3) * leaf.rise;
      const left = x + size * (.222 * Math.cos(i * 11) + leaf.drift + flutter);
      const level = top - size * (.043 + leaf.rise + .067 * Math.cos(i * 7));
      draw(['parsley', 'mint', 'curly'][i % 3], left, level, size * (.043 + i % 4 * .012),
        leaf.angle + i * 2.3, leaf.opacity, mix(.62, .78 + .21 * Math.cos(leaf.angle * 2 + i), ease(leaf.rise, 0, .12)));
    }
  }

  // Parameterize the trail by scroll distance, so reversing retraces the
  // same arc. The far half is drawn before the food and the near half after.
  function goldTrail(p, center, front, ctx) {
    const carving = ease(p, .077, .13) * (1 - ease(p, .23, .32));
    const toss = ease(p, .23, .32) * (1 - ease(p, .424, .51));
    const fold = ease(p, .555, .635) * (1 - ease(p, .704, .79));
    const landing = ease(p, .71, .8) * (1 - ease(p, .86, .917));
    const strength = Math.min(1, carving + toss + fold + landing);
    if (!strength) return;
    const radius = Math.min(width - x - size * .037, size * (.53 - .122 * carving));
    const angle = Math.PI * (.5 + 9 * (p - .16) + .64 * (stroke(p) - .5));
    const level = mix(center, knifePose(p).level, carving);
    const pitch = .19 + .16 * Math.sin(14 * p);
    const count = light.matches ? 30 : 48;
    ctx.save();
    ctx.translate(x, level);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    let lastX, lastY;
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const phase = angle - (1 - u) * 4.3;
      const z = Math.sin(phase);
      const dx = radius * Math.cos(phase) * (.93 + .07 * u);
      const dy = radius * (.49 * z + .16 * (1 - u)) + pitch * dx;
      if (i && (z > .68) === front) {
        const intensity = strength * u * (front ? .74 : 1);
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(dx, dy);
        for (const [weight, alpha, color] of trailLayers) {
          ctx.lineWidth = Math.max(.6, size * weight * (.35 + .65 * u));
          ctx.strokeStyle = color;
          ctx.globalAlpha = intensity * alpha;
          ctx.stroke();
        }
        if (i === count) {
          const r = size * .087;
          const glow = ctx.createRadialGradient(dx, dy, 0, dx, dy, r);
          glow.addColorStop(0, '#fffcec');
          glow.addColorStop(.12, '#ffcb56');
          glow.addColorStop(.4, '#ff8a1840');
          glow.addColorStop(1, '#ff790000');
          ctx.globalAlpha = intensity;
          ctx.fillStyle = glow;
          ctx.fillRect(dx - r, dy - r, 2 * r, 2 * r);
        }
      }
      lastX = dx;
      lastY = dy;
    }
    ctx.restore();
  }

  const trailLayers = [
    [.054, .125, '#ff6707'], [.023, .29, '#ff8a10'],
    [.009, .8, '#ffb731'], [.004, 1, '#fff2b1']
  ];

  function descent(p, top) {
    // Hold the sandwich level and let the plate enter below it.
    const drop = range(p, .729, .864);
    const land = ease(drop, 0, 1);
    const travel = Math.min(height * .76, size * 1.05);
    const camera = travel * ease(drop, 0, .94);
    const settle = Math.sin(Math.PI * range(p, .864, .893));
    const center = top - size * (.018 * land - .012 * settle);
    const plateY = y + size * .092 + travel - camera;
    return { center, plateY, drop, land };
  }

  function serve(p, { center, plateY, drop, land }) {
    if (p < .55) return;
    const roll = range(p, .612, .729);
    if (!roll) return;
    // Project the circular turntable into the camera's low viewing angle.
    const turn = ease(p, .864, 1) * (.4 + .09 * Math.sin(time * .42));
    const tilt = Math.atan2(.39 * Math.sin(turn), Math.cos(turn)) * land;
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
    ctx.rotate(tilt);

    const span = size * (.88 - .115 * land) * (1 - .28 * land * (1 - Math.cos(turn)));
    ctx.fillStyle = 'rgba(0,0,0,' + .8 * ease(drop, .77, 1) + ')';
    ctx.beginPath();
    ctx.ellipse(0, span * .145, span * .49, span * .073, .08, 0, Math.PI * 2);
    ctx.fill();
    if (roll < 1) {
      ctx.rotate(.09 * Math.sin(Math.PI * ease(p, .631, .717)));
      rollBread(roll, span);
    } else {
      draw('wrap', 0, 0, span);
      garlic(range(p, .862, .994), span, tilt, true);
    }
    ctx.translate(-span * .055, -span * .103);

    for (let i = 0; i < 9; i++) {
      const leaf = toss(i + 27, p, .865 + i * .006, .064);
      const dx = (i - 4) * .061 + leaf.drift;
      const dy = .041 * Math.cos(i * 2.6) - leaf.rise;
      draw('parsley', span * dx, span * dy, span * .044, leaf.angle + i, leaf.opacity);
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
    // Reserve more scroll distance for the unhurried drop. The sound
    // cues and the rendered motion share this same timeline.
    const p = progress < .686 ? progress * .729 / .686
      : progress < .882 ? mix(.729, .864, range(progress, .686, .882))
      : mix(.864, 1, range(progress, .882, 1));
    const lift = roastHeight * 1.28 * ease(p, releaseAt, .395);
    const impact = range(p, .43, .507);
    const spring = Math.sin(impact * 3 * Math.PI) * (1 - impact) ** 2;
    const top = y + size * (1.05 * (1 - ease(p, .22, .43)) + .082 * spring
      - .235 * ease(p, .59, .729) * (1 - ease(p, .729, .864)));
    roast.style.transform = 'translate(-50%, calc(-50% - ' + lift + 'px))';
    roast.style.opacity = 1 - ease(p, .315, .39);
    // Stop the skewer before the blade bites, then let it turn again.
    spitAngle += elapsed * .00014 * (1 - ease(p, .035, .084) + ease(p, .26, .32));
    if (rotation && p < .39) rotation(spitAngle);
    else if (!rotation && p < .39) {
      // A quiet parallax shift keeps the lightweight spit centered on its rod.
      poster.style.transform = 'perspective(650px) rotateY(' + 12 * Math.sin(spitAngle * 4) + 'deg)';
    }
    firelight.style.opacity = .79 - .77 * ease(p, .21, .47);
    ctx.clearRect(0, 0, width, height);
    atmosphere(p);
    const motion = descent(p, top);
    const focus = mix(y, motion.center, ease(p, .34, .44));
    rearLight.clearRect(0, 0, width, height);
    goldTrail(p, focus, false, rearLight);
    cutFace(p, lift);
    carve(p);
    assemble(p, top);
    serve(p, motion);
    goldTrail(p, focus, true, ctx);
    audio?.mix(p);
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
      rearLight.clearRect(0, 0, width, height);
      audio?.show(false);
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
          loadSheet('spoon', ['spoon']),
          loadSheet('steel', ['knife', 'salt', 'pepper', 'chili']),
          loadSheet('pita', ['bread', 'lamb']),
          loadSheet('rings', ['ring0', 'ring1', 'ring2']),
          loadSheet('herbs', ['parsley', 'mint', 'curly']),
          loadSheet('garlic-wrap', ['coated']),
          loadSheet('garlic-drizzle', ['drizzle']),
          loadSheet('rolled', ['wrap']),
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
    audio?.show(visible);
    canvas.hidden = false;
    roast.querySelector('canvas').hidden = !rotation;
    poster.hidden = Boolean(rotation);
    measure();
  }

  new IntersectionObserver(([entry]) => {
    // An anchor jump can leave the bottom edge touching the viewport.
    visible = entry.intersectionRatio > 0;
    audio?.show(visible && loaded && !reduce.matches);
    request();
  }, { threshold: [0, .0001] }).observe(story);
  addEventListener('resize', measure);
  addEventListener('scroll', request, { passive: true });
  document.addEventListener('visibilitychange', request);
  reduce.addEventListener('change', syncMotion);
  syncMotion();
})();
