// Shared by the homepage and steak recipe. Coordinates use the width
// of the original photographic sheet as 500 units.
const fireEffects = (() => {
  const tools = new Image();
  const mist = new Image();

  async function load() {
    if (!tools.src) tools.src = '/images/cooking/carving.webp';
    if (!mist.src) mist.src = '/images/cooking/atmos-small.webp';
    await Promise.all([tools.decode(), mist.decode()]);
  }

  function photo(ctx, rect, width) {
    const unit = tools.naturalWidth / 500;
    const h = width * rect[3] / rect[2];
    ctx.drawImage(tools, ...rect.map(v => v * unit), -width / 2, -h / 2, width, h);
  }

  function knife(ctx, x, y, width, angle, strike) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(width, width);
    // The origin is the contact point on the edge, not the handle.
    ctx.translate(.17, -.059);
    photo(ctx, [0, 36, 500, 81], 1);
    ctx.translate(-.17, .059);
    if (strike > 0 && strike < 1) {
      ctx.globalCompositeOperation = 'lighter';
      const exposure = ctx.globalAlpha * Math.sin(Math.PI * strike);
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const y = .18 * strike * i / 6;
        const beam = ctx.createLinearGradient(-.4, 0, .36, 0);
        beam.addColorStop(0, '#f5740900');
        beam.addColorStop(.34, '#ff9d19');
        beam.addColorStop(.53, '#fff3ae');
        beam.addColorStop(1, '#fb8e0000');
        ctx.strokeStyle = beam;
        ctx.globalAlpha = exposure * (i ? .33 : .94);
        ctx.lineWidth = i ? .003 : .007;
        ctx.beginPath();
        ctx.moveTo(-.4, y - .067);
        ctx.quadraticCurveTo(-.18, y + .01, .36, y + .004);
        ctx.stroke();
      }
      for (let i = 0; i < 29; i++) {
        const t = Math.max(0, strike - .12 * (i % 4));
        const vx = Math.sin(i * 12.21) * .46, vy = -.32 * Math.cos(2.7 * i);
        const px = vx * t, py = vy * t + .17 * t * t;
        ctx.strokeStyle = i % 3 ? '#ffac26' : '#fff6a2';
        ctx.lineWidth = .002 + .0009 * (i % 3);
        ctx.globalAlpha = exposure * .86;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - vx * .23, py - (vy + .34 * t) * .23);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Advect thin bands at different speeds so the smoke curls as it rises.
  function steam(ctx, x, y, width, time, strength) {
    if (!strength) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    // Align the joins to actual device pixels so adjacent bands never
    // brighten each other under screen blending.
    const scale = ctx.getTransform().a;
    const n = width < 460 ? 52 : 88;
    const u = mist.naturalWidth;
    for (let j = 0; j < 3; j++) {
      const age = (time * .19 + j / 3) % 1;
      const span = width * (.54 + age * .52);
      const base = y - age * width * .44;
      const center = x + width * ((j - 1) * .13 + .032 * Math.sin(6 * age + j));
      for (let i = 0; i < n; i++) {
        const a = i / n;
        const row = k => Math.round((base - span * .49 * (1 - k / n)) * scale) / scale;
        const curl = .027 * Math.sin(9 * a + time * 1.9 + j) + .014 * Math.sin(17 * a + time * 2.4);
        ctx.globalAlpha = strength * Math.sin(age * Math.PI) * Math.sin(a * Math.PI);
        ctx.drawImage(mist, 0, u * .416 * a, u, u * .416 / n,
          center - span / 2 + span * curl, row(i), span, row(i + 1) - row(i));
      }
    }
    ctx.restore();
  }

  // The falling ribbon lags the pour point. Its footprint stays attached
  // to the turning plate. Pool more sauce as the hand changes direction.
  function pour(ctx, progress, width, golden = false, angle = 0) {
    if (progress <= 0) return;
    ctx.save();
    ctx.scale(width, width);
    const cream = golden ? ['#833104', '#b66612', '#ffa92c', '#ffeda5'] :
      ['#32180199', '#c3a071', '#f4e4bf', '#fffbea'];
    const point = t => {
      const phase = (golden ? 22 : 30) * t + .44 * Math.sin(11 * t);
      return {
        x: -.398 + (golden ? .79 : .675) * t + .042 * Math.sin(phase + .4),
        y: .01 + (golden ? .126 : .083) * Math.sin(phase) + .01 * Math.sin(19 * t),
        r: (.007 + .006 * Math.pow(Math.sin(phase), 6) + .0018 * Math.sin(70 * t)) * (golden ? 1.06 + .31 * Math.sin(34 * t) : 1)
      };
    };
    const end = Math.min(1, progress / .94);
    const tip = point(end);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const path = Array.from({ length: Math.ceil(end * 176) + 1 }, (_, i) => point(Math.min(i / 176, end)));
    for (let k = 0; k < 4; k++) {
      ctx.strokeStyle = cream[k];
      const offset = [.007, .003, 0, -.0025][k];
      if (golden) {
        ctx.globalCompositeOperation = k ? 'screen' : 'multiply';
        ctx.globalAlpha = [.45, .33, .36, .55][k];
      }
      for (let i = 1; i < path.length; i++) {
        const prev = path[i - 1], curr = path[i];
        if (golden && k === 3) ctx.globalAlpha = .12 + .67 * Math.pow(Math.cos(i * .19), 6);
        ctx.lineWidth = curr.r * (golden ? [3, 2.8, 1.8, .32] : [2.7, 2.25, 2, .76])[k];
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y + offset);
        ctx.lineTo(curr.x, curr.y + offset);
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    for (let i = 0; i < 25 * end; i++) {
      const p = point(i / 25);
      ctx.fillStyle = i % 2 ? '#8a612d88' : '#526121a6';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + p.r * .43, .002, .0009, i, 0, 2 * Math.PI);
      ctx.fill();
    }
    const tail = Math.max(0, (progress - .94) / .06);
    if (tail < 1) {
      const stream = new Path2D();
      stream.moveTo(tip.x, tip.y);
      for (let i = 1; i <= 32; i++) {
        const t = i / 32 * (1 - tail);
        const above = point(Math.min(1, end + .078 * t));
        const swirl = golden ? t * .17 : .098 * Math.sin(12 * t + end * 17) * Math.sin(t * Math.PI);
        const rise = t * (golden ? 1.65 : 2.5);
        stream.lineTo(above.x + swirl * Math.cos(angle) - rise * Math.sin(angle),
          tip.y - rise * Math.cos(angle) - swirl * Math.sin(angle));
      }
      for (let i = 1; i <= 3; i++) {
        ctx.strokeStyle = cream[i];
        ctx.lineWidth = [.0, .017, .014, .006][i] * (1 - tail);
        ctx.stroke(stream);
      }
      ctx.fillStyle = golden ? "#fca92799" : cream[2];
      ctx.beginPath();
      ctx.ellipse(tip.x, tip.y, .019, .012, 0, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }

  return { load, knife, steam, pour, photo };
})();

// Ambient sparks follow the viewport across the kitchen and recipe pages.
(() => {
  const field = document.createElement('div');
  field.className = 'sparks';
  field.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 54; i++) {
    const spark = document.createElement('i');
    const duration = 7 + Math.random() * 12;
    spark.style.left = ((i * 37) % 100) + '%';
    spark.style.animationDuration = duration + 's';
    spark.style.animationDelay = -Math.random() * duration + 's';
    spark.style.setProperty('--drift', (Math.random() * 14 - 7) + 'vw');
    field.append(spark);
  }
  document.body.append(field);
})();
