const motion = matchMedia('(prefers-reduced-motion: reduce)');
const track = document.querySelector('.cooking-track');
const panels = Array.from(track.querySelectorAll('[data-cooking]'), canvas => ({
  canvas,
  context: canvas.getContext('2d')
}));
const artwork = new Image();
const backdrop = new Image();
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

  function sprite(cell, left, position, scale, rotation = 0, opacity = 1, side = 0, sheet = artwork) {
    if (opacity <= 0 || position < index - .7 || position > index + 1.7) return;
    const spriteWidth = sheet.naturalWidth / 3;
    const spriteHeight = sheet.naturalHeight / 2;
    const sourceX = (cell % 3) * spriteWidth;
    const sourceY = Math.floor(cell / 3) * spriteHeight;
    const ratio = side ? .5 : 1;
    const offset = side > 0 ? spriteWidth / 2 : 0;
    const w = size * scale * ratio;
    const h = size * scale * spriteHeight / spriteWidth;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x(left), y(position));
    ctx.rotate(rotation);
    ctx.drawImage(sheet, sourceX + offset, sourceY, spriteWidth * ratio, spriteHeight, -w / 2, -h / 2, w, h);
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

  // Positions count sections from the start of the story, including across canvas boundaries.
  const fall = between(cursor, .1, .49);
  const tip = ease(between(cursor, .47, .82));
  const returnUpright = ease(between(cursor, 1.13, 1.47));
  const exit = between(cursor, 1.27, 1.65);
  const pitcherAngle = .27 * (1 - fall) - 1.14 * tip * (1 - returnUpright);
  const pitcherY = lerp(-.31, .67, fall * fall) + tip * .045 - exit * exit * .14;
  const pitcherX = .24 + exit * exit * .61;
  const milkArrival = 1.28;
  const pour = between(cursor, .62, milkArrival);
  const tail = between(cursor, 1.31, 1.64);

  const serve = (cell, left, position, scale, angle = 0, opacity = 1) =>
    sprite(cell, left, position, scale, angle, opacity, 0, platingArtwork);
  const spring = (time, amplitude) => Math.sin(time * Math.PI * 3) * (1 - time) ** 3 * amplitude;

  if (index <= 1 && cursor > 1.04) {
    const berries = ease(between(cursor, 1.04, 1.54));
    const berryPosition = lerp(.76, 1.72, berries);
    shadow(.34, 1.8, .17, .2 * berries);
    ctx.save();
    ctx.filter = 'blur(1.4px)';
    serve(3, .34, berryPosition, .31, -.17 * (1 - berries), .78);
    ctx.restore();
  }

  const bowlDrop = between(cursor, .82, 1.16);
  const bowlCarry = between(cursor, 1.86, 2.24);
  const bowlLanding = between(cursor, 2.24, 2.46);
  const mixReveal = ease(between(cursor, 2.29, 2.5));
  const bowlY = lerp(.89, 1.66, bowlDrop * bowlDrop)
    + bowlCarry * bowlCarry * 1.04
    - spring(between(cursor, 1.16, 1.35), .036) * (1 - bowlCarry)
    - spring(bowlLanding, .043);
  const bowlX = -.16 * (1 - bowlDrop) + Math.sin(bowlCarry * Math.PI) * .1;
  const bowlAngle = -.23 * (1 - bowlDrop) + Math.sin(bowlCarry * Math.PI) * .15;
  const mixingBowlScale = lerp(.96, 1.06, bowlCarry);
  shadow(0, 1.84, .45, .36 * bowlDrop * (1 - bowlCarry));
  shadow(0, 2.9, .48, .39 * bowlCarry);
  serve(0, bowlX, bowlY, mixingBowlScale, bowlAngle, 1 - mixReveal);
  sprite(5, bowlX, bowlY, mixingBowlScale, bowlAngle, mixReveal);
  const stirring = between(cursor, 2.5, 2.9);
  const phase = stirring * Math.PI * 4;
  if (index === 2 && mixReveal === 1) {
    const bowlWidth = size * mixingBowlScale;
    const bowlHeight = bowlWidth * cellHeight / cellWidth;
    stirBatter(ctx, x(0) + bowlWidth * (batterSurface.left - .5),
      y(bowlY) + bowlHeight * (batterSurface.top - .5),
      bowlWidth * batterSurface.width, bowlHeight * batterSurface.height, phase);
  }

  const milkSurface = 1.646;
  if (pour > tail) {
    const spoutOffsetX = -.4;
    const spoutOffsetY = -.05;
    const spoutX = pitcherX + .68 *
      (spoutOffsetX * Math.cos(pitcherAngle) - spoutOffsetY * Math.sin(pitcherAngle));
    const spoutY = pitcherY + .68 * size / height *
      (spoutOffsetX * Math.sin(pitcherAngle) + spoutOffsetY * Math.cos(pitcherAngle));
    const detached = ease(between(tail, 0, .38));
    const sourceX = lerp(spoutX, -.13, detached);
    const sourceY = lerp(spoutY, .79, detached);
    const front = pour * pour;
    const trailingEdge = Math.min(front, tail * tail);
    const stream = t => ({
      x: x(lerp(sourceX, -.085, t) - Math.sin(t * Math.PI) * .025
        + Math.sin(t * 23 - cursor * 47) * .006 * t),
      y: y(lerp(sourceY, milkSurface, t))
    });
    const widthAt = t => (.047 - t * .028) * (1 - tail * .63) *
      (.96 + .09 * Math.sin(t * 24 - cursor * 42));
    ribbon(stream, widthAt, trailingEdge, front, ['#c7a17e', '#fff8e7', '#fffdf3', '#dbc2a6']);
  }
  const milkImpact = cursor - milkArrival;
  droplets(-.085, milkSurface, milkImpact, ['#fff7e5', '#e9cfac', '#fffcf4']);
  surfaceRipples(-.085, milkSurface, milkImpact, '#fff5df');
  sprite(0, pitcherX, pitcherY, .68, pitcherAngle);

  const eggFall = between(cursor, 1.015, 1.46);
  const eggY = lerp(.765, 1.43, eggFall * eggFall);
  const crack = between(cursor, 1.46, 1.66);
  const burst = 1 - (1 - crack) ** 3;
  const shellFall = between(cursor, 1.48, 2.23);
  if (cursor > .99) {
    const whole = 1 - between(crack, 0, .23);
    const split = between(crack, 0, .23);
    sprite(1, 0, eggY, .5, .26 - .46 * eggFall, whole);
    for (const side of [-1, 1]) {
      sprite(2, side * (.067 + burst * .12 + shellFall * .14),
        eggY - .042 * Math.sin(shellFall * Math.PI) + shellFall * shellFall * .42,
        .52, side * (burst * .41 + shellFall * .69),
        split * (1 - ease(between(shellFall, .55, .94))), side);
    }
  }

  const yolkArrival = 2.29;
  const yolkDrop = between(cursor, 1.55, yolkArrival);
  const yolkImpact = cursor - yolkArrival;
  if (yolkDrop > 0 && yolkImpact < .3) {
    const yolkY = lerp(1.47, 2.665, yolkDrop * yolkDrop);
    const stretch = Math.sin(yolkDrop * Math.PI);
    if (stretch > 0) {
      ribbon(t => ({
        x: x(-.024 * Math.sin(t * Math.PI) * stretch),
        y: y(lerp(1.47 + yolkDrop * .44, yolkY - .019, t))
      }), t => .025 * stretch * (.4 + t * .6), 0, 1,
      ['#ad6c2c38', '#fff3c69e', '#ffedb66b']);
    }
    sprite(3, .022 * Math.sin(yolkDrop * Math.PI), yolkY - .033,
      .36 - ease(between(yolkImpact, 0, .22)) * .11, 0,
      1 - ease(between(yolkImpact, .04, .3)));
  }
  droplets(0, 2.655, yolkImpact, ['#ffcf70', '#f7b844', '#ffe7ac']);
  surfaceRipples(0, 2.66, yolkImpact, '#ffe2a3');

  if (cursor > 2.22) {
    const whiskFall = between(cursor, 2.24, 2.5);
    const lift = ease(between(cursor, 2.9, 3.15));
    const swing = Math.sin(phase);
    const center = .13 + swing * .142 + lift * .1;
    const depth = lerp(1.87, 2.54, whiskFall * whiskFall) - .054 * Math.cos(phase) * whiskFall - lift * .23;
    if (stirring > 0) {
      ctx.save();
      ctx.globalAlpha = 1 - lift * .76;
      ctx.lineWidth = size * .0038;
      for (let ring = 0; ring < 3; ring++) {
        for (const edge of [0, 1]) {
          ctx.strokeStyle = edge ? '#ffe7b465' : '#a9662e3e';
          ctx.beginPath();
          const turn = phase - ring * .55;
          ctx.ellipse(x(swing * .048), y(2.654 - edge * .005), size * (.073 + ring * .034),
            size * (.015 + ring * .011), 0, turn, turn + Math.PI * 1.56);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    if (lift > 0 && lift < .95) {
      const drip = between(lift, .03, .75);
      ribbon(t => ({
        x: x(lerp(center - .13, .05, t) + Math.sin(t * 9) * .017 * t),
        y: y(lerp(depth + .13, 2.653, t))
      }), t => (.029 - t * .015) * (1 - lift * .7), 0, drip,
      ['#ba7b43', '#ffdc93', '#f3b961']);
      surfaceRipples(.05, 2.652, (lift - .73) * 1.4, '#ffdf9d');
    }
    ctx.save();
    ctx.beginPath();
    // The back rim stays behind the whisk while the front of the bowl hides submerged wire.
    ctx.rect(0, 0, width, Math.max(0, y(2.79)));
    ctx.clip();
    sprite(4, center, depth, .86, -.44 * (1 - whiskFall) + swing * .25 + lift * .26);
    ctx.restore();
  }

  if (cursor > 2.97 && index >= 2) {
    const plateFall = between(cursor, 3.01, 3.42);
    const plateLanding = between(cursor, 3.42, 3.56);
    const plateY = lerp(2.91, 3.72, plateFall * plateFall) - spring(plateLanding, .026);
    const plateX = -.12 * (1 - plateFall);
    const syrupFall = between(cursor, 3.06, 3.53);
    const syrupY = lerp(2.96, 3.56, syrupFall * syrupFall);
    shadow(.36, 3.73, .21, syrupFall * .3);
    serve(4, .36, syrupY, .38, .23 * (1 - syrupFall), .92);

    shadow(0, 3.8, .45, .39 * plateFall);
    serve(2, plateX, plateY, 1.02, -.17 * (1 - plateFall));
    const stackLift = size / height * .061;
    const topPancakeY = 3.675 - stackLift * 3;
    for (let layer = 0; layer < 4; layer++) {
      const start = 3.13 + layer * .083;
      if (cursor < start) break;
      const end = 3.45 + layer * .083;
      const drop = between(cursor, start, end);
      const landing = between(cursor, end, end + .13);
      const direction = layer % 2 ? 1 : -1;
      const offset = direction * (.012 + .12 * (1 - drop));
      const deck = lerp(2.91, 3.675 - layer * stackLift, drop * drop) - spring(landing, .014);
      const pancakeWidth = .76 - layer * .027;
      const pitch = direction * (.3 * (1 - drop) + .024);
      if (drop > .88) shadow(offset, deck + stackLift * .55, pancakeWidth * .34, .3 * drop);
      serve(1, offset, deck, pancakeWidth, pitch);
    }

    const garnishStart = 3.53;
    if (cursor >= garnishStart) {
      const garnish = between(cursor, garnishStart, 3.74);
      const berryY = lerp(2.95, topPancakeY - size / height * .072, garnish * garnish);
      serve(3, .018 + .14 * (1 - garnish), berryY, .25, -.24 * (1 - garnish));
      serve(5, -.13 + .09 * (1 - garnish), berryY + .023, .17, .18 * (1 - garnish));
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
    platingArtwork.src = '/images/cooking/plating-ingredients.png';
    try {
      await Promise.all([artwork.decode(), backdrop.decode(), platingArtwork.decode()]);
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
