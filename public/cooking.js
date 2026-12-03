const motion = matchMedia('(prefers-reduced-motion: reduce)');
const track = document.querySelector('.cooking-track');
const panels = Array.from(track.querySelectorAll('[data-cooking]'), canvas => ({
  canvas,
  context: canvas.getContext('2d')
}));
const artwork = new Image();
let loaded = false;
let pendingFrame = null;

const clamp = value => Math.max(0, Math.min(1, value));
const between = (value, start, end) => clamp((value - start) / (end - start));
const ease = value => value * value * (3 - 2 * value);
const lerp = (start, end, amount) => start + (end - start) * amount;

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

  const size = Math.min(width, height * 1.13);
  const x = amount => width * .5 + size * amount;
  const y = position => (position - index) * height;
  const cellWidth = artwork.naturalWidth / 3;
  const cellHeight = artwork.naturalHeight / 2;

  function sprite(cell, left, position, scale, rotation = 0, opacity = 1, side = 0) {
    if (opacity <= 0 || position < index - .7 || position > index + 1.7) return;
    const sourceX = (cell % 3) * cellWidth;
    const sourceY = Math.floor(cell / 3) * cellHeight;
    const ratio = side ? .5 : 1;
    const offset = side > 0 ? cellWidth / 2 : 0;
    const w = size * scale * ratio;
    const h = size * scale * cellHeight / cellWidth;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x(left), y(position));
    ctx.rotate(rotation);
    ctx.drawImage(artwork, sourceX + offset, sourceY, cellWidth * ratio, cellHeight, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // Both canvases draw the same coordinates at a seam, so ingredients cross it intact.
  const pitcherFall = ease(between(cursor, .12, .49));
  const tilt = ease(between(cursor, .49, .82));
  const pitcherAngle = -tilt * 1.12;
  const pitcherY = lerp(-.27, .69, pitcherFall) + tilt * .05;
  const pour = between(cursor, .61, 1.12);
  const pourTail = between(cursor, 1.17, 1.45);
  const yolkDrop = between(cursor, 1.57, 2.14);
  const whiskFall = ease(between(cursor, 2.12, 2.5));
  const stirring = between(cursor, 2.5, 3.66);

  sprite(5, 0, 1.66, .91);
  sprite(5, 0, 2.7, .98);

  if (pour > pourTail) {
    const spoutX = .24 + .68 * (-.34 * Math.cos(pitcherAngle) + .42 * Math.sin(pitcherAngle));
    const spoutY = pitcherY + .68 * size / height *
      (-.34 * Math.sin(pitcherAngle) - .42 * Math.cos(pitcherAngle));
    const streamEnd = 1.64;
    const streamX = t => x(lerp(spoutX, -.09, t) + Math.sin(t * 13 - cursor * 28) * t * .013);
    const streamY = t => y(lerp(spoutY, streamEnd, t));
    const gradient = ctx.createLinearGradient(x(-.14), 0, x(.08), 0);
    gradient.addColorStop(0, '#ebceb0');
    gradient.addColorStop(.55, '#fff9ed');
    gradient.addColorStop(1, '#eddbc5');
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = lerp(pourTail, pour, i / 24);
      if (i === 0) ctx.moveTo(streamX(t), streamY(t));
      else ctx.lineTo(streamX(t), streamY(t));
    }
    ctx.lineWidth = size * .035;
    ctx.lineCap = 'round';
    ctx.strokeStyle = gradient;
    ctx.stroke();
    if (pour === 1 && pourTail < 1) {
      ctx.fillStyle = '#fff9ed';
      for (let index = 0; index < 7; index++) {
        const splash = ((cursor - 1.12) * 5 + index / 7) % 1;
        ctx.beginPath();
        ctx.arc(x(-.09 + (index - 3) * splash * .043),
          y(streamEnd - Math.sin(splash * Math.PI) * .09), size * (.008 - splash * .004), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  sprite(0, .24, pitcherY, .68, pitcherAngle, 1 - ease(between(cursor, 1.05, 1.43)));

  const eggFall = ease(between(cursor, 1.03, 1.46));
  const eggY = lerp(.83, 1.43, eggFall);
  const crack = ease(between(cursor, 1.43, 1.64));
  const shellFade = 1 - ease(between(cursor, 1.86, 2.12));
  if (cursor > .97) {
    sprite(1, 0, eggY, .5, .4 * (1 - eggFall), 1 - crack);
    sprite(2, -.07 - crack * .09, eggY + crack * .07, .56, -crack * .36, crack * shellFade, -1);
    sprite(2, .07 + crack * .09, eggY + crack * .07, .56, crack * .36, crack * shellFade, 1);
  }
  if (yolkDrop > 0) {
    sprite(3, 0, lerp(1.47, 2.66, yolkDrop * yolkDrop), .42, 0,
      1 - ease(between(cursor, 2.16, 2.4)));
  }

  if (cursor > 2.03) {
    const swing = Math.sin(stirring * Math.PI * 5);
    if (stirring > 0) {
      ctx.strokeStyle = '#fff0c89c';
      ctx.lineWidth = Math.max(1.5, size * .004);
      for (let ring = 0; ring < 3; ring++) {
        ctx.beginPath();
        const turn = stirring * Math.PI * 6 + ring;
        ctx.ellipse(x(swing * .037), y(2.653), size * (.075 + ring * .029),
          size * (.018 + ring * .009), 0, turn, turn + Math.PI * 1.3);
        ctx.stroke();
      }
    }
    sprite(4, .13 + swing * .15, lerp(1.87, 2.49, whiskFall), .86,
      -.36 * (1 - whiskFall) + swing * .24);
  }
}

function renderCooking() {
  pendingFrame = null;
  const bounds = track.getBoundingClientRect();
  if (bounds.bottom <= 0 || bounds.top >= innerHeight) return;
  const panelHeight = bounds.height / panels.length;
  const cursor = (innerHeight * .8 - bounds.top) / panelHeight;
  panels.forEach((panel, index) => {
    const top = bounds.top + index * panelHeight;
    if (top < innerHeight && top + panelHeight > 0) drawPanel(panel, index, cursor);
  });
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
    track.classList.remove('is-animated');
    return;
  }
  if (panels.some(panel => !panel.context)) return;
  if (!loaded) {
    artwork.src = '/images/cooking/falling-ingredients.png';
    try {
      await artwork.decode();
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
