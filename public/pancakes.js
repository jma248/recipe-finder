const mixingFinish = 2.98;
const mixingSweep = Math.PI * 4;
const artwork = new Image();
const backdrop = new Image();
const ingredientStates = new Image();
const pitcherGlass = new Image();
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

function stirBatter(ctx, left, top, width, height, progress) {
  if (!batter || progress <= 0) return;
  const phase = progress * mixingSweep;
  const { texture, context, source, warped, samples } = batter;
  const flow = ease(between(phase, 0, 1.7));
  for (const { offset, radius, angle, alpha } of samples) {
    const pull = (1 - radius) ** 1.6;
    const wake = Math.sin(angle - phase) * pull * flow;
    const turn = angle - phase * pull * .54 + wake * .23;
    const distance = radius + (Math.sin(3 * turn + radius * 12 - phase) * pull * .17
      + wake * .08) * radius * flow;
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
    // The whisk mixes the middle first, then folds in the batter near the sides.
    const revealStart = radius * .28;
    const blend = ease(between(progress, revealStart, revealStart + .7));
    warped.data[offset + 3] = alpha * blend;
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
    const columns = sheet === ingredientStates ? 2 : 3;
    const frameWidth = sheet.naturalWidth / columns;
    const frameHeight = sheet.naturalHeight / 2;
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

  // Positions count sections from the start of the story, including across canvas boundaries.
  const milkArrival = .9;
  const pourStop = 1.32;
  const pourEnd = 1.5;
  const milkHead = between(cursor, .675, milkArrival);
  const milkTail = between(cursor, pourStop, pourEnd);
  const pitcherScale = .68;

  function pitcherPose(position) {
    const fall = between(position, .1, .49);
    const tip = ease(between(position, .44, .86));
    const straighten = ease(between(position, pourStop, 1.58));
    const exit = between(position, pourStop, 1.71);
    return {
      angle: .27 * (1 - fall) - 1.53 * tip * (1 - straighten),
      left: .24 + exit * exit * .61,
      level: lerp(-.31, .67, fall * fall) + tip * .045 - exit * exit * .14
    };
  }

  const spoutOffsetX = -.4;
  const spoutOffsetY = -.05;

  function spoutAt(pose) {
    const cosine = Math.cos(pose.angle);
    const sine = Math.sin(pose.angle);
    return {
      left: spoutOffsetX * cosine - spoutOffsetY * sine,
      level: spoutOffsetX * sine + spoutOffsetY * cosine
    };
  }

  function paintPitcher(pose) {
    if (pose.level < index - .6 || pose.level > index + 1.6) return;
    const span = size * pitcherScale;
    const spout = spoutAt(pose);
    const lean = ease(between(-pose.angle, .24, 1.22));
    const drained = ease(between(cursor, .675, pourStop));
    const liquidLevel = lerp(.085 + drained * .38, spout.level - .12 + drained * .087, lean);

    ctx.save();
    ctx.translate(x(pose.left), y(pose.level));
    ctx.rotate(pose.angle);
    ctx.save();
    ctx.scale(span, span);
    ctx.beginPath();
    ctx.moveTo(-.398, -.05);
    ctx.bezierCurveTo(-.28, -.12, -.03, -.16, .074, -.267);
    ctx.bezierCurveTo(.17, -.212, .32, -.111, .361, .015);
    ctx.bezierCurveTo(.418, .204, .343, .379, .184, .432);
    ctx.bezierCurveTo(.098, .466, -.111, .46, -.203, .39);
    ctx.bezierCurveTo(-.329, .297, -.347, .19, -.318, .056);
    ctx.quadraticCurveTo(-.29, -.057, -.398, -.05);
    ctx.closePath();
    ctx.clip();

    // Fill in screen coordinates so the milk surface stays level as the glass tips.
    ctx.rotate(-pose.angle);
    const milkShade = ctx.createLinearGradient(-.25, liquidLevel, .18, .53);
    milkShade.addColorStop(0, '#fff8e9');
    milkShade.addColorStop(.47, '#f4e5cd');
    milkShade.addColorStop(1, '#cda983');
    ctx.fillStyle = milkShade;
    ctx.fillRect(-.62, liquidLevel, 1.24, 1 - liquidLevel);
    ctx.fillStyle = '#fff9ed';
    ctx.beginPath();
    ctx.ellipse(0, liquidLevel, .54, .014, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.drawImage(pitcherGlass, -span / 2, -span / 2, span, span);
    ctx.restore();
  }

  const pitcher = pitcherPose(cursor);

  const milkBowlScale = Math.min(.96, height * .64 / size);
  const mixingBowlScale = Math.min(1.06, height * .64 / size);
  const bowlPosition = index === 1 ? 1.66 : 2.7;
  const bowlScale = index === 1 ? milkBowlScale : mixingBowlScale;
  const bowlWidth = size * bowlScale;
  const bowlHeight = bowlWidth * cellHeight / cellWidth;
  const bowlLeft = x(0) - bowlWidth / 2;
  const bowlTop = y(bowlPosition) - bowlHeight / 2;
  const stirring = between(cursor, 2.57, mixingFinish);
  const batterOpacity = index === 2 ? ease(between(stirring, .12, 1)) : 0;
  const yolkOpacity = index === 2 ? 1 - ease(between(stirring, .06, .7)) : 1;
  const milkFill = ease(between(cursor, milkArrival, pourEnd));

  function paintBowl() {
    if (batterOpacity < 1) {
      sprite(0, 0, bowlPosition, bowlScale, 0, 1 - milkFill, 0, ingredientStates);
      sprite(1, 0, bowlPosition, bowlScale, 0, milkFill, 0, ingredientStates);
    }
    sprite(5, 0, bowlPosition, bowlScale, 0, batterOpacity);
  }

  if (index === 1 || index === 2) {
    const contact = bowlPosition + bowlHeight / height * lerp(.39, .424, batterOpacity);
    shadow(.023, contact + .012, bowlScale * .43, .28);
    shadow(0, contact, bowlScale * .26, .49);
    paintBowl();
  }
  const phase = stirring * mixingSweep;
  if (index === 2 && batterOpacity > 0) {
    stirBatter(ctx, bowlLeft + bowlWidth * batterSurface.left,
      bowlTop + bowlHeight * batterSurface.top,
      bowlWidth * batterSurface.width, bowlHeight * batterSurface.height, stirring);
  }

  const milkSurface = 1.66 + milkBowlScale * size / height * .18;
  const eggSurface = 2.7 + mixingBowlScale * size / height * .18;
  const mixingSurface = lerp(eggSurface, 2.7 - bowlHeight / height * .025, batterOpacity);
  const whiskContactX = Math.sin(phase) * .162 * bowlWidth / size;
  const whiskContactY = mixingSurface - Math.cos(phase) * .047 * bowlHeight / height;
  if (milkHead > milkTail) {
    // After shutoff, the last milk already in the air follows the same path.
    const origin = cursor <= pourStop ? pitcher : pitcherPose(pourStop);
    const spout = spoutAt(origin);
    const spoutX = origin.left + pitcherScale * spout.left;
    const spoutY = origin.level + pitcherScale * size / height * spout.level;
    const stream = t => ({
      x: x(lerp(spoutX, -.085, t) - Math.sin(t * Math.PI) * .055
        + Math.sin(t * 27 - cursor * 59) * .007 * t),
      y: y(lerp(spoutY, milkSurface, t * (.23 + .77 * t)))
    });
    const widthAt = t => (.046 - t * .023) * (1 - milkTail * .5) *
      (1 + .1 * Math.sin(t * 27 - cursor * 57) * t);
    ribbon(stream, widthAt, milkTail, milkHead, ['#d9cab5', '#fff9ed', '#fffefa', '#e1d5c7']);
  }

  if (index === 1 && cursor >= milkArrival && cursor < pourEnd + .14) {
    const splash = cursor - 1.21;
    const rise = ease(between(splash, 0, .08));
    const fade = 1 - ease(between(splash, .08, .31));
    const splashScale = .12 + .27 * rise;
    sprite(2, -.085, milkSurface - splashScale * size / height * .25,
      splashScale, 0, rise * fade, 0, ingredientStates);
    droplets(-.085, milkSurface, splash, ['#fff7e5', '#e9cfac', '#fffcf4']);
    surfaceRipples(-.085, milkSurface, splash, '#fff5df');
  }
  paintPitcher(pitcher);

  const rimX = milkBowlScale * .37;
  const rimY = 1.66 - milkBowlScale * size / height * .015;
  const eggTap = 1.53;
  const eggFall = between(cursor, 1.17, eggTap);
  const lift = ease(between(cursor, 1.55, 1.66));
  const tapY = rimY - size / height * .157;
  const raisedX = .1;
  const raisedY = tapY - .12;
  const eggX = lerp(lerp(.12, rimX, ease(eggFall)), raisedX, lift);
  const eggY = lerp(lerp(.78, tapY, eggFall * eggFall), raisedY, lift);
  const crack = ease(between(cursor, 1.66, 1.77));
  const burst = 1 - (1 - crack) ** 2;
  const shellFall = between(cursor, 1.68, 2.1);
  if (cursor > 1.17) {
    const split = ease(between(crack, .05, .42));
    const whole = 1 - split;
    const eggAngle = -.23 + .55 * eggFall - .28 * lift;
    sprite(1, eggX, eggY, .46, eggAngle, whole);
    const hairline = between(cursor, eggTap, 1.557);
    if (hairline > 0 && whole > 0) {
      ctx.save();
      ctx.translate(x(eggX), y(eggY));
      ctx.rotate(eggAngle);
      ctx.globalAlpha = hairline * whole * .75;
      ctx.strokeStyle = '#603728';
      ctx.lineWidth = Math.max(.65, size * .0018);
      ctx.beginPath();
      ctx.moveTo(size * .04, size * .124);
      for (const [left, drop] of [[.017, .089], [.033, .064], [.004, .039], [.014, .012]]) {
        ctx.lineTo(size * left, size * drop);
      }
      ctx.stroke();
      ctx.restore();
    }
    for (const side of [-1, 1]) {
      const shellX = eggX + side * (.048 + burst * .075) + shellFall * .22;
      sprite(2, shellX,
        eggY - .065 * Math.sin(shellFall * Math.PI) + shellFall * shellFall * .24,
        .39, side * (burst * .41 + shellFall * .69),
        split * (1 - ease(between(shellFall, .55, .94))), side);
    }
  }

  const yolkArrival = 1.86;
  const yolkDrop = between(cursor, 1.704, yolkArrival);
  const yolkImpact = cursor - yolkArrival;
  if (yolkDrop > 0 && yolkImpact < 0) {
    const yolkX = lerp(raisedX, 0, ease(yolkDrop));
    const releaseY = raisedY + size / height * .093;
    const yolkY = lerp(releaseY, milkSurface, yolkDrop * yolkDrop);
    const stretch = Math.sin(yolkDrop * Math.PI);
    if (stretch > 0) {
      ribbon(t => ({
        x: x(lerp(raisedX, yolkX, t) - .025 * Math.sin(t * Math.PI) * stretch),
        y: y(lerp(releaseY - .018 + yolkDrop * .055, yolkY - .019, t))
      }), t => .025 * stretch * (.4 + t * .6), 0, 1,
      ['#ad6c2c38', '#fff3c69e', '#ffedb66b']);
    }
    sprite(3, yolkX, yolkY - size / height * .052, .32);
  }
  if ((index === 1 || index === 2) && yolkImpact >= 0 && yolkOpacity > 0) {
    const landingSurface = index === 1 ? milkSurface : eggSurface;
    const flatten = ease(between(yolkImpact, 0, .055));
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x(0), y(landingSurface), size * (.047 + flatten * .023),
      size * (.039 - flatten * .011), 0, 0, Math.PI * 2);
    ctx.clip();
    sprite(3, 0, landingSurface - size / height * .052, .29, 0, yolkOpacity);
    ctx.restore();
  }

  if (index === 1 && yolkImpact >= 0 && yolkImpact < .2) {
    const rise = ease(between(yolkImpact, 0, .065));
    const fade = 1 - ease(between(yolkImpact, .085, .2));
    const splashScale = .19 + rise * .42;
    ctx.save();
    ctx.filter = 'sepia(25%) saturate(125%)';
    sprite(2, 0, milkSurface - splashScale * size / height * .27,
      splashScale, -.05 + rise * .07, rise * fade, 0, ingredientStates);
    ctx.restore();
    droplets(0, milkSurface, yolkImpact, ['#ffcf70', '#f7b844', '#ffe7ac']);
    surfaceRipples(0, milkSurface, yolkImpact, '#ffe2a3');
  }

  if (index === 2) {
    const flourSurface = mixingSurface;
    for (const { left, start, arrival, scale } of [
      { left: -.125, start: 2.36, arrival: 2.55, scale: .41 },
      { left: .055, start: 2.44, arrival: 2.63, scale: .38 }
    ]) {
      if (cursor <= start) continue;
      const fall = between(cursor, start, arrival);
      const dust = 1 - ease(between(cursor, arrival - .025, arrival + .095));
      const flourY = lerp(2.26, flourSurface - scale * size / height * .45, fall * fall);
      sprite(3, left + .05 * (1 - fall), flourY, scale, .07, dust, 0, ingredientStates);

      // Keep each flour deposit on the surface until the whisk sweeps it inward.
      const mixed = ease(between(stirring, left < 0 ? .28 : .43, left < 0 ? .93 : 1));
      const deposited = ease(between(cursor, arrival - .035, arrival + .07));
      const opacity = deposited * (1 - mixed);
      if (opacity <= 0) continue;
      const center = left * (1 - mixed * .83) + whiskContactX * mixed * .46;
      const patch = scale * (.92 - .38 * mixed);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x(center), y(flourSurface), size * patch * .35,
        size * patch * .119, -.14 + mixed * .5, 0, Math.PI * 2);
      ctx.clip();
      sprite(3, center, flourSurface - patch * size / height * .34,
        patch, .07, opacity, 0, ingredientStates);
      ctx.restore();
    }
  }

  if (index === 2 && cursor > 2.32) {
    const whiskFall = between(cursor, 2.32, 2.57);
    const whiskEntrance = ease(between(whiskFall, 0, .15));
    const lift = ease(between(cursor, mixingFinish, 3.15));
    const descent = whiskFall * (.7 + .3 * whiskFall);
    const tipX = lerp(.24, whiskContactX, ease(whiskFall)) + lift * .045;
    const tipY = lerp(2.135, whiskContactY, descent) - lift * .24;
    const angle = -.24 - .2 * (1 - whiskFall) + Math.sin(phase) * .23 + lift * .16;
    const whiskWidth = Math.min(size * .78, bowlWidth * .94);
    const whiskHeight = whiskWidth * cellHeight / cellWidth;
    const tipOffsetX = -.31 * whiskWidth;
    const tipOffsetY = .427 * whiskHeight;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const centerX = x(tipX) - (tipOffsetX * cosine - tipOffsetY * sine);
    const centerY = y(tipY) - (tipOffsetX * sine + tipOffsetY * cosine);

    if (stirring > 0) {
      ctx.save();
      ctx.globalAlpha = ease(between(stirring, 0, .14)) * (1 - lift * .9);
      ctx.lineWidth = Math.max(1, bowlWidth * .004);
      for (let ring = 0; ring < 3; ring++) {
        const trail = phase - .38 - ring * .27;
        const wakeX = Math.sin(trail) * bowlWidth * .12;
        const wakeY = Math.cos(trail) * bowlHeight * .036;
        for (const edge of [0, 1]) {
          ctx.strokeStyle = edge ? '#ffe7b48a' : '#a9662e62';
          ctx.beginPath();
          ctx.ellipse(x(0) + wakeX, y(mixingSurface) - wakeY - edge * 2,
            bowlWidth * (.075 + ring * .039), bowlHeight * (.02 + ring * .013),
            0, trail, trail + Math.PI * 1.51);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    if (lift > 0 && lift < .95) {
      const drip = between(lift, .03, .75);
      ribbon(t => ({
        x: x(lerp(tipX, whiskContactX, t) + Math.sin(t * 9) * .017 * t),
        y: y(lerp(tipY, mixingSurface, t))
      }), t => (.029 - t * .015) * (1 - lift * .7), 0, drip,
      ['#ba7b43', '#ffdc93', '#f3b961']);
      surfaceRipples(whiskContactX, mixingSurface, (lift - .73) * 1.4, '#ffdf9d');
    }

    // The handle can swing freely above the bowl, but the wires stay inside its sides.
    const rimHeight = bowlTop + bowlHeight * .43;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, rimHeight);
    ctx.lineTo(bowlLeft + bowlWidth * .95, rimHeight);
    ctx.bezierCurveTo(
      bowlLeft + bowlWidth * .86, bowlTop + bowlHeight * .75,
      bowlLeft + bowlWidth * .7, bowlTop + bowlHeight * .8,
      bowlLeft + bowlWidth * .5, bowlTop + bowlHeight * .8);
    ctx.bezierCurveTo(
      bowlLeft + bowlWidth * .3, bowlTop + bowlHeight * .8,
      bowlLeft + bowlWidth * .14, bowlTop + bowlHeight * .75,
      bowlLeft + bowlWidth * .05, rimHeight);
    ctx.lineTo(0, rimHeight);
    ctx.closePath();
    ctx.clip();

    ctx.globalAlpha = whiskEntrance;
    ctx.translate(centerX, centerY);
    ctx.rotate(angle);
    // Crop the far-right transparent margin so the atlas's next image cannot bleed in.
    ctx.drawImage(artwork, cellWidth, cellHeight, cellWidth * .96, cellHeight,
      -whiskWidth / 2, -whiskHeight / 2, whiskWidth * .96, whiskHeight);
    ctx.restore();
  }

  if (index === 1 || index === 2) {
    // Composite the photographed glass front over the liquids and whisk.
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
}

// Reuse the original three stacked scenes, moving the camera inside the
// recipe photo instead of tying the whole page to the animation.
export async function playPancakes(movie, signal) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (signal.aborted || motion.matches) return;
  artwork.src = '/images/cooking/falling-ingredients.webp';
  backdrop.src = '/images/cooking/kitchen-backdrop.jpg';
  ingredientStates.src = '/images/cooking/ingredient-states.webp';
  pitcherGlass.src = '/images/cooking/empty-pitcher.webp';
  await Promise.all([artwork, backdrop, ingredientStates, pitcherGlass].map(img => img.decode()));
  if (signal.aborted || motion.matches) return;
  batter ??= prepareBatter();

  const stage = document.createElement('div');
  stage.className = 'pancake-stage';
  stage.setAttribute('aria-hidden', 'true');
  const panels = Array.from({ length: 3 }, () => {
    const canvas = document.createElement('canvas');
    stage.append(canvas);
    return { canvas, context: canvas.getContext('2d') };
  });
  if (panels.some(panel => !panel.context)) return;
  const controls = document.createElement('div');
  controls.className = 'pancake-controls';
  const play = document.createElement('button');
  play.type = 'button';
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = 0;
  slider.max = 12000;
  slider.step = 100;
  slider.setAttribute('aria-label', 'Pancake animation position');
  const caption = document.createElement('span');
  controls.append(play, slider, caption);
  movie.append(stage, controls);

  let elapsed = 0;
  let frame = 0;
  let last = 0;
  let playing = true;
  let visible = false;
  const duration = Number(slider.max);

  function render() {
    const cursor = .38 + elapsed / duration * 3;
    // Pull back during the pour so both the spout and the bowl fit.
    const zoomOut = ease(between(cursor, .44, .89)) * (1 - ease(between(cursor, 1.2, 1.55)));
    const scale = 1 - .39 * zoomOut;
    const camera = ease(between(cursor, .45, 1.42)) + ease(between(cursor, 1.82, 2.52));
    const origin = lerp(camera, .37, zoomOut);
    panels.forEach((panel, index) => {
      const offset = (index - origin) * scale;
      panel.canvas.style.transformOrigin = 'top center';
      panel.canvas.style.transform = 'translateY(' + (offset * 100) + '%) scale(' + scale + ')';
      if (offset < 1 && offset + scale > 0) drawPanel(panel, index, cursor);
    });
    stage.style.opacity = 1 - ease(between(cursor, 3.1, 3.35));
    slider.value = elapsed;
    const text = cursor < 1.46 ? 'Pour milk' : cursor < 2.34 ? 'Crack the egg'
      : cursor < 2.59 ? 'Add flour' : cursor < 3.2 ? 'Whisk' : 'Pancakes';
    if (caption.textContent !== text) caption.textContent = text;
    slider.setAttribute('aria-valuetext', text + ', ' + Math.round(elapsed / duration * 100) + '%');
    const label = elapsed >= duration ? 'Replay' : playing ? 'Pause' : 'Play';
    if (play.textContent !== label) play.textContent = label;
  }

  function tick(now) {
    frame = 0;
    if (!visible || !playing || signal.aborted || motion.matches) return;
    if (!last || now - last >= 32) {
      if (last) elapsed = Math.min(duration, elapsed + Math.min(now - last, 100));
      last = now;
      if (elapsed >= duration) playing = false;
      render();
    }
    if (playing) frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    last = 0;
    stage.hidden = controls.hidden = motion.matches;
    if (visible && !motion.matches && !signal.aborted) {
      render();
      if (playing) frame = requestAnimationFrame(tick);
    }
  }

  play.onclick = () => {
    if (elapsed === duration) elapsed = 0;
    playing = !playing;
    update();
  };
  slider.oninput = () => {
    elapsed = Number(slider.value);
    playing = false;
    update();
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio > 0;
    update();
  }, { threshold: .01 });
  signal.addEventListener('abort', () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  }, { once: true });
  motion.addEventListener('change', update, { signal });
  window.addEventListener('resize', update, { signal });
  observer.observe(movie);
}
