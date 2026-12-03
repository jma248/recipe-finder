const motion = matchMedia('(prefers-reduced-motion: reduce)');
const track = document.querySelector('.cooking-track');
const panels = Array.from(track.querySelectorAll('[data-cooking]'), canvas => ({
  canvas,
  context: canvas.getContext('2d')
}));
const artwork = new Image();
const backdrop = new Image();
const ingredientStates = new Image();
const panArtwork = new Image();
const platingArtwork = new Image();
let loaded = false;
let pendingFrame = null;
let drawnPosition = null;
let lastFrameTime = null;
let batter = null;

const clamp = value => Math.max(0, Math.min(1, value));
const between = (value, start, end) => clamp((value - start) / (end - start));
const ease = value => value * value * (3 - 2 * value);
const lerp = (start, end, amount) => start + (end - start) * amount;

// This ellipse sits inside the photographed bowl, clear of the front rim.
const batterSurface = { left: .09, top: .21, width: .8, height: .51 };

function prepareBatter() {
  const texture = document.createElement('canvas');
  texture.width = 160;
  texture.height = 100;
  const context = texture.getContext('2d', { willReadFrequently: true });
  if (!context) return null;

  const { width, height } = texture;
  const cellWidth = artwork.naturalWidth / 3;
  const cellHeight = artwork.naturalHeight / 2;
  context.drawImage(artwork,
    cellWidth * (2 + batterSurface.left), cellHeight * (1 + batterSurface.top),
    cellWidth * batterSurface.width, cellHeight * batterSurface.height,
    0, 0, width, height);
  const source = context.getImageData(0, 0, width, height);
  const warped = context.createImageData(width, height);
  const samples = [];
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const u = (column + .5) / width * 2 - 1;
      const v = (row + .5) / height * 2 - 1;
      const radius = Math.hypot(u, v);
      if (radius >= 1) continue;
      samples.push({
        offset: (row * width + column) * 4,
        radius,
        angle: Math.atan2(v, u),
        alpha: Math.round(255 * ease(between(1 - radius, 0, .22)))
      });
    }
  }

  return { texture, context, source, warped, samples };
}

function stirBatter(ctx, left, top, width, height, phase) {
  if (!batter || phase <= 0) return;
  const { texture, context, source, warped, samples } = batter;
  const flow = ease(between(phase, 0, 1.7));
  for (const { offset, radius, angle, alpha } of samples) {
    const pull = (1 - radius) ** 1.6;
    const turn = angle - phase * pull * .54;
    const distance = radius + Math.sin(3 * turn + radius * 12 - phase) * pull * radius * .19 * flow;
    const u = (1 + Math.cos(turn) * distance) * texture.width / 2 - .5;
    const v = (1 + Math.sin(turn) * distance) * texture.height / 2 - .5;
    const column = Math.max(0, Math.min(texture.width - 2, Math.floor(u)));
    const row = Math.max(0, Math.min(texture.height - 2, Math.floor(v)));
    const horizontal = clamp(u - column);
    const vertical = clamp(v - row);
    const above = (row * texture.width + column) * 4;
    const below = above + texture.width * 4;
    for (let channel = 0; channel < 3; channel++) {
      const from = above + channel;
      const to = below + channel;
      warped.data[offset + channel] = lerp(
        lerp(source.data[from], source.data[from + 4], horizontal),
        lerp(source.data[to], source.data[to + 4], horizontal), vertical);
    }
    warped.data[offset + 3] = alpha;
  }
  context.putImageData(warped, 0, 0);
  ctx.drawImage(texture, left, top, width, height);
}

function drawPanel(panel, index, cursor) {
  const { canvas, context: ctx } = panel;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const resolution = Math.min(devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * resolution);
  const pixelHeight = Math.round(height * resolution);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  ctx.setTransform(resolution, 0, 0, resolution, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const size = Math.min(width, height * 1.02);
  const x = amount => width * .5 + size * amount;
  const y = position => (position - index) * height;
  const cellWidth = artwork.naturalWidth / 3;
  const cellHeight = artwork.naturalHeight / 2;

  function sprite(cell, left, position, scale, rotation = 0, opacity = 1, side = 0, sheet = artwork, heightScale = 1) {
    if (opacity <= 0 || position < index - .7 || position > index + 1.7) return;
    const columns = sheet === panArtwork ? 1 : sheet === ingredientStates ? 2 : 3;
    const frameWidth = sheet.naturalWidth / columns;
    const frameHeight = sheet.naturalHeight / (sheet === panArtwork ? 1 : 2);
    const sourceX = (cell % columns) * frameWidth;
    const sourceY = Math.floor(cell / columns) * frameHeight;
    const ratio = side ? .5 : 1;
    const offset = side > 0 ? frameWidth / 2 : 0;
    const w = size * scale * ratio;
    const h = size * scale * frameHeight / frameWidth;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x(left), y(position));
    ctx.rotate(rotation);
    ctx.scale(1, heightScale);
    ctx.drawImage(sheet, sourceX + offset, sourceY, frameWidth * ratio, frameHeight, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  function shadow(left, position, radius, opacity) {
    if (position < index || position > index + 1) return;
    ctx.save();
    ctx.translate(x(left), y(position));
    ctx.scale(1, .21);
    const blur = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * size);
    blur.addColorStop(0, `rgba(81, 41, 20, ${opacity})`);
    blur.addColorStop(1, 'rgba(81, 41, 20, 0)');
    ctx.fillStyle = blur;
    ctx.beginPath();
    ctx.arc(0, 0, radius * size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function ribbon(point, thickness, start, end, colors) {
    if (end <= start) return;
    const slices = Array.from({ length: 33 }, (_, step) => {
      const t = lerp(start, end, step / 32);
      return { ...point(t), radius: size * thickness(t) / 2 };
    });
    const middle = slices[Math.floor(slices.length / 2)];
    const sheen = ctx.createLinearGradient(middle.x - middle.radius, 0, middle.x + middle.radius, 0);
    colors.forEach((color, step) => sheen.addColorStop(step / (colors.length - 1), color));
    ctx.fillStyle = sheen;
    ctx.beginPath();
    slices.forEach(({ x: center, y: level, radius }, step) => {
      if (!step) ctx.moveTo(center - radius, level);
      else ctx.lineTo(center - radius, level);
    });
    for (let step = slices.length - 1; step >= 0; step--) {
      const { x: center, y: level, radius } = slices[step];
      ctx.lineTo(center + radius, level);
    }
    ctx.closePath();
    ctx.fill();
  }

  function droplets(left, level, elapsed, colors) {
    for (let drop = 0; drop < 13; drop++) {
      const age = elapsed - drop * .013;
      if (age <= 0 || age >= .32) continue;
      const t = age / .32;
      const direction = drop % 2 ? 1 : -1;
      const radius = size * (.004 + (drop % 4) * .0012) * (1 - t * .7);
      const center = x(left + direction * t * (.13 + (drop % 5) * .037));
      const heightAtTime = y(level - 4 * t * (1 - t) * (.035 + (drop % 4) * .014));
      ctx.fillStyle = colors[drop % colors.length];
      ctx.beginPath();
      ctx.ellipse(center, heightAtTime, radius, radius * (1.25 + t), direction * t, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function surfaceRipples(left, position, elapsed, color) {
    if (elapsed <= 0 || elapsed >= .42) return;
    ctx.save();
    ctx.strokeStyle = color;
    for (let ring = 0; ring < 3; ring++) {
      const spread = between(elapsed, ring * .055, .42);
      if (!spread) continue;
      ctx.globalAlpha = (1 - spread) * .74;
      ctx.lineWidth = size * .004 * (1 - spread * .6);
      ctx.beginPath();
      ctx.ellipse(x(left), y(position), size * (.014 + spread * .19),
        size * (.006 + spread * .046), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // A whole number marks the top of each slide. The same coordinates continue across seams.
  if (index <= 1) {
    const mixing = index === 1;
    const bowlPosition = mixing ? 1.7 : .69;
    const bowlScale = Math.min(mixing ? 1.06 : .96, height * .64 / size);
    const bowlWidth = size * bowlScale;
    const bowlHeight = bowlWidth * cellHeight / cellWidth;
    const bowlLeft = x(0) - bowlWidth / 2;
    const bowlTop = y(bowlPosition) - bowlHeight / 2;
    const surface = bowlPosition + bowlHeight / height * .17;
    const milkArrival = .42;
    const eggArrival = .81;
    const milkFill = ease(between(cursor, milkArrival, .58));
    const stirring = between(cursor, 1.5, 1.95);
    const batterOpacity = mixing ? ease(between(stirring, 0, .33)) : 0;
    const phase = stirring * Math.PI * 4;

    function paintBowl() {
      if (batterOpacity < 1) {
        sprite(0, 0, bowlPosition, bowlScale, 0, (1 - milkFill) * (1 - batterOpacity), 0, ingredientStates);
        sprite(1, 0, bowlPosition, bowlScale, 0, milkFill * (1 - batterOpacity), 0, ingredientStates);
      }
      sprite(5, 0, bowlPosition, bowlScale, 0, batterOpacity);
    }

    const contact = bowlPosition + bowlHeight / height * lerp(.39, .424, batterOpacity);
    shadow(.023, contact + .012, bowlScale * .43, .28);
    shadow(0, contact, bowlScale * .26, .49);
    paintBowl();

    if (mixing && batterOpacity > 0) {
      ctx.save();
      ctx.globalAlpha = batterOpacity;
      stirBatter(ctx, bowlLeft + bowlWidth * batterSurface.left,
        bowlTop + bowlHeight * batterSurface.top,
        bowlWidth * batterSurface.width, bowlHeight * batterSurface.height, phase);
      ctx.restore();
    }

    if (!mixing) {
      const pitcherDrop = between(cursor, .05, .27);
      const tip = ease(between(cursor, .23, .38));
      const raise = ease(between(cursor, .48, .65));
      const pitcherAngle = .2 * (1 - pitcherDrop) - 1.1 * tip + raise * 1.05;
      const pitcherX = .28 + raise * .53;
      const pitcherY = lerp(-.24, .32, pitcherDrop * pitcherDrop) - raise * .1;
      const pitcherScale = .59;
      const pour = between(cursor, .28, milkArrival);
      const tail = between(cursor, .46, .58);
      if (pour > tail) {
        const spoutX = pitcherX + pitcherScale *
          (-.4 * Math.cos(pitcherAngle) + .05 * Math.sin(pitcherAngle));
        const spoutY = pitcherY + pitcherScale * size / height *
          (-.4 * Math.sin(pitcherAngle) - .05 * Math.cos(pitcherAngle));
        const detached = ease(tail);
        ribbon(t => ({
          x: x(lerp(lerp(spoutX, .065, detached), -.075, t) +
            Math.sin(t * 23 - cursor * 65) * .006 * t),
          y: y(lerp(lerp(spoutY, .4, detached), surface, t))
        }), t => (.045 - t * .026) * (1 - tail * .64), tail * tail, pour * pour,
        ['#d9cab5', '#fff9ed', '#fffefa', '#e1d5c7']);
      }
      const milkImpact = cursor - milkArrival;
      if (milkImpact > 0 && milkImpact < .18) {
        const rise = ease(between(milkImpact, 0, .055));
        const splashScale = .13 + .27 * rise;
        sprite(2, -.075, surface - splashScale * size / height * .26, splashScale, 0,
          rise * (1 - ease(between(milkImpact, .08, .18))), 0, ingredientStates);
      }
      surfaceRipples(-.075, surface, milkImpact, '#fff5df');
      sprite(0, pitcherX, pitcherY, pitcherScale, pitcherAngle);

      const eggFall = between(cursor, .51, .67);
      const eggY = lerp(-.16, .51, eggFall * eggFall);
      const crack = between(cursor, .66, .75);
      if (cursor > .49) {
        const split = between(crack, 0, .24);
        const shellFall = between(cursor, .7, .95);
        sprite(1, 0, eggY, .42, .23 - .44 * eggFall, 1 - split);
        for (const direction of [-1, 1]) {
          sprite(2, direction * (.056 + ease(crack) * .15),
            eggY + shellFall * shellFall * .14, .36,
            direction * (crack * .55 + shellFall * .29),
            split * (1 - ease(between(shellFall, .38, 1))), direction);
        }
      }

      const drop = between(cursor, .7, eggArrival);
      if (drop > 0 && drop < 1) {
        const yolkY = lerp(.55, surface, drop * drop);
        ribbon(t => ({
          x: x(-.014 * Math.sin(t * Math.PI)),
          y: y(lerp(.51 + .14 * drop, yolkY - .025, t))
        }), t => Math.sin(drop * Math.PI) * (.008 + .013 * t), 0, 1,
        ['#ad6c2c38', '#fff3c6a8', '#ffedb66b']);
        sprite(3, 0, yolkY - size / height * .052, .3);
      }
      const eggImpact = cursor - eggArrival;
      droplets(0, surface, eggImpact, ['#ffcf70', '#f7b844', '#ffe7ac']);
      surfaceRipples(0, surface, eggImpact, '#ffe2a3');
    }

    if (cursor >= eggArrival && batterOpacity < 1) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x(0), y(surface), size * .059, size * .036, 0, 0, Math.PI * 2);
      ctx.clip();
      sprite(3, 0, surface - size / height * .052, .29, 0, 1 - batterOpacity);
      ctx.restore();
    }

    if (mixing && cursor > 1.24) {
      const flour = between(cursor, 1.24, 1.46);
      const flourScale = .24 + .13 * flour;
      const flourY = lerp(1.1, surface - flourScale * size / height * .45, flour * flour);
      sprite(3, -.06, flourY, flourScale, .06,
        1 - ease(between(cursor, 1.44, 1.56)), 0, ingredientStates);

      const whiskFall = between(cursor, 1.38, 1.5);
      const lift = ease(between(cursor, 1.89, 2.13));
      if (whiskFall > 0) {
        const swing = Math.sin(phase);
        const whiskX = .13 + swing * .142 + lift * .1;
        const whiskY = lerp(1.05, 1.56, whiskFall * whiskFall) - .05 * Math.cos(phase) * whiskFall - lift * .23;
        if (lift > 0 && lift < .96) {
          ribbon(t => ({
            x: x(lerp(whiskX - .13, .05, t) + Math.sin(t * 9) * .017 * t),
            y: y(lerp(whiskY + .13, 1.65, t))
          }), t => (.029 - t * .015) * (1 - lift * .7), 0, between(lift, .03, .75),
          ['#ba7b43', '#ffdc93', '#f3b961']);
        }
        sprite(4, whiskX, whiskY, .86, -.44 * (1 - whiskFall) + swing * .25 + lift * .26);
      }
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bowlLeft, bowlTop + bowlHeight * .48);
    ctx.bezierCurveTo(
      bowlLeft + bowlWidth * .17, bowlTop + bowlHeight * .84,
      bowlLeft + bowlWidth * .83, bowlTop + bowlHeight * .84,
      bowlLeft + bowlWidth, bowlTop + bowlHeight * .46);
    ctx.lineTo(bowlLeft + bowlWidth, bowlTop + bowlHeight);
    ctx.lineTo(bowlLeft, bowlTop + bowlHeight);
    ctx.closePath();
    ctx.clip();
    paintBowl();
    ctx.restore();
  }

  if (index >= 2) {
    const toss = between(cursor, 2.39, 2.79);
    const arc = 4 * toss * (1 - toss);
    const pancakeFlip = Math.cos(toss * Math.PI);
    const panY = 2.6 - arc * .034;
    const panPitch = -.19 * arc;
    const pancakeWidth = .65;
    const stackSpacing = size / height * .061;

    if (index === 2) {
      shadow(-.025, panY + size / height * .322, .39, .39 - arc * .17);
      sprite(0, .06, panY, .88, panPitch, 1, 0, panArtwork);
      if (cursor < 2.91) {
        const place = between(cursor, 2.08, 2.29);
        const airY = lerp(2.14, 2.66, place * place) - arc * .3;
        const airX = -.055 + Math.sin(toss * Math.PI) * .026;
        shadow(airX, 2.68, .25, .42 * (1 - arc) * place);
        const tilt = Math.sign(pancakeFlip) * Math.max(.13, Math.abs(pancakeFlip));
        sprite(1, airX, airY, pancakeWidth, panPitch * .62, 1, 0, platingArtwork, tilt);
      }
    }

    const plate = between(cursor, 3.08, 3.39);
    const plateY = lerp(2.96, 3.71, plate * plate);
    shadow(0, 3.81, .43, plate * .39);
    if (cursor > 3.06) sprite(2, 0, plateY, 1, .13 * (1 - plate), 1, 0, platingArtwork);

    for (let layer = 0; layer < 3; layer++) {
      const release = 2.91 + layer * .21;
      if (cursor < release) break;
      const land = 3.42 + layer * .106;
      const drop = between(cursor, release, land);
      const settle = between(cursor, land, land + .12);
      const bounce = Math.sin(settle * Math.PI * 2) * (1 - settle) ** 2 * .021;
      const direction = layer % 2 ? 1 : -1;
      const stackY = 3.665 - layer * stackSpacing;
      const pancakeY = lerp(2.66 + layer * .09, stackY, drop * drop) - bounce;
      const pancakeX = lerp(-.055 + layer * .1, direction * .018, ease(drop));
      if (drop > .9) shadow(pancakeX, pancakeY + stackSpacing * .56, .23, .25 * drop);
      sprite(1, pancakeX, pancakeY, pancakeWidth - layer * .02,
        direction * (.24 * Math.sin(drop * Math.PI) + .018 * drop), 1, 0, platingArtwork,
        layer === 0 ? -1 : 1);
    }
  }
}

function renderCooking(time) {
  pendingFrame = null;
  const bounds = track.getBoundingClientRect();
  if (bounds.bottom <= 0 || bounds.top >= innerHeight) {
    drawnPosition = null;
    lastFrameTime = null;
    return;
  }

  const panelHeight = bounds.height / panels.length;
  const position = (innerHeight * .42 - bounds.top) / panelHeight;
  if (drawnPosition === null || Math.abs(position - drawnPosition) > .85) {
    drawnPosition = position;
  } else {
    const elapsed = lastFrameTime === null ? 16 : Math.min(32, time - lastFrameTime);
    drawnPosition = lerp(drawnPosition, position, 1 - Math.exp(-elapsed / 38));
    if (Math.abs(position - drawnPosition) < .001) drawnPosition = position;
  }
  lastFrameTime = time;

  panels.forEach((panel, index) => {
    const top = bounds.top + index * panelHeight;
    if (top < innerHeight && top + panelHeight > 0) drawPanel(panel, index, drawnPosition);
  });

  if (drawnPosition !== position) requestCookingFrame();
}

function requestCookingFrame() {
  if (loaded && !motion.matches && pendingFrame === null) {
    pendingFrame = requestAnimationFrame(renderCooking);
  }
}

async function synchronizeMotion() {
  if (motion.matches) {
    if (pendingFrame !== null) cancelAnimationFrame(pendingFrame);
    pendingFrame = null;
    drawnPosition = null;
    lastFrameTime = null;
    track.classList.remove('is-animated');
    return;
  }
  if (panels.some(panel => !panel.context)) return;
  if (!loaded) {
    artwork.src = '/images/cooking/falling-ingredients.png';
    backdrop.src = '/images/cooking/kitchen-backdrop.jpg';
    ingredientStates.src = '/images/cooking/ingredient-states.png';
    panArtwork.src = '/images/cooking/skillet.png';
    platingArtwork.src = '/images/cooking/plating-ingredients.png';
    try {
      await Promise.all([artwork, backdrop, ingredientStates, panArtwork, platingArtwork].map(image => image.decode()));
      try {
        batter = prepareBatter();
      } catch {
        // The whisk and surface ripples still work if pixel readback is unavailable.
      }
      loaded = true;
    } catch {
      return;
    }
  }
  if (!motion.matches) {
    track.classList.add('is-animated');
    requestCookingFrame();
  }
}

addEventListener('scroll', requestCookingFrame, { passive: true });
addEventListener('resize', requestCookingFrame);
motion.addEventListener('change', synchronizeMotion);
synchronizeMotion();
