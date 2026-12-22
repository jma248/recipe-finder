import { attachPlayer } from './movie-player.js';

// The paired coordinates follow the cut faces along the top and bottom
// of the sirloin. Every cut gets its own trajectory and landing time.
const cuts = [[0, 0], [93, 60], [148, 123], [195, 181], [248, 248],
  [298, 309], [351, 372], [407, 435], [500, 500]];
const clamp = v => Math.min(1, Math.max(0, v));
const ease = (v, start, end) => {
  const t = clamp((v - start) / (end - start));
  return t * t * (3 - 2 * t);
};

export async function playSteak(movie, signal) {
  const meat = new Image();
  const plate = new Image();
  meat.src = '/images/cooking/sirloin.webp';
  plate.src = '/images/cooking/finish-small.webp';
  await Promise.all([meat.decode(), plate.decode(), fireEffects.load()]);
  if (signal.aborted) return;

  const stage = document.createElement('div');
  stage.className = 'movie-stage steak-stage';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  stage.append(canvas);

  function drawSlice(i, p, span, camera) {
    const [a, b] = cuts[i];
    const [c, d] = cuts[i + 1];
    const center = (a + b + c + d) / 4;
    const impact = .16 + Math.min(i, 6) * .064;
    const split = ease(p, impact, impact + .063);
    const t = clamp((p - .495 - i * .015) / .227);
    const fall = t * t;
    const landing = p - .722 - i * .015;
    const bounce = landing > 0 ? .026 * Math.sin(Math.min(Math.PI, landing * 90)) : 0;
    const gap = split * ((i - 3.5) * 3.8 - 7 * (1 - t));
    const swing = Math.sin(t * Math.PI) * (i % 2 ? 1 : -1);
    ctx.save();
    ctx.translate(span * ((center + gap - 250) / 500 + swing * .033),
      span * (.87 * (fall - camera) - bounce + split * .018 * Math.cos(i * 3)));
    ctx.rotate(swing * .48 - split * .07);
    ctx.scale(span / 500, span / 500);
    ctx.translate(-center, -125);
    ctx.beginPath();
    ctx.moveTo(a - 1, 0);
    ctx.lineTo(c + 1, 0);
    ctx.lineTo(d + 1, 250);
    ctx.lineTo(b - 1, 250);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(meat, 0, 0, 500, 250);
    ctx.restore();
  }

  attachPlayer(movie, stage, signal, 'Steak', p => {
    const w = stage.clientWidth, h = stage.clientHeight;
    const pixelRatio = Math.min(devicePixelRatio, 1.6);
    if (canvas.width !== Math.round(w * pixelRatio) || canvas.height !== Math.round(h * pixelRatio)) {
      canvas.width = Math.round(w * pixelRatio);
      canvas.height = Math.round(h * pixelRatio);
    }
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const camera = ease(p, .571, .807);
    const span = Math.min(w * .78, h * 1.61) * (1 - .09 * camera);
    const x = w * .5, y = h * .52;
    const u = plate.naturalWidth / 500;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-.11 * camera);
    ctx.drawImage(plate, 14 * u, 244 * u, 466 * u, 468 * u,
      -span * .78, span * (.87 * (1 - camera) - .58), span * 1.56, span * 1.16);
    for (let i = 0; i < cuts.length - 1; i++) drawSlice(i, p, span, camera);

    if (p > .08 && p < .608) {
      const at = clamp((p - .128) / .448) * 7;
      const i = Math.min(6, Math.floor(at));
      const t = at - i;
      const strike = ease(t, 0, .53) - ease(t, .56, 1);
      const [left, right] = cuts[i + 1];
      const slide = ease(t, .65, 1);
      const next = cuts[i + 2];
      const bladeX = (left + right + slide * (next[0] + next[1] - left - right)) / 1000 - .5;
      ctx.globalAlpha = ease(p, .08, .13) * (1 - ease(p, .56, .605));
      fireEffects.knife(ctx, bladeX * span, span * (-.24 + .29 * strike),
        span * .85, -Math.PI / 2 + (left - right) / 250, clamp((t - .4) / .57));
      ctx.globalAlpha = 1;
    }

    if (p > .76) {
      const drop = ease(p, .76, .85);
      ctx.save();
      ctx.translate(-.15 * span, -span * (.73 - drop * .69));
      ctx.rotate((1 - drop) * 1.7);
      fireEffects.photo(ctx, [18, 146, 142, 96], span * .19);
      ctx.restore();
      for (let i = 0; i < 3; i++) {
        ctx.save();
        const t = clamp((p - .76 - .014 * i) / .09);
        ctx.translate((.19 + .1 * i) * span, span * (.83 * t * t - .6 + i * .016));
        ctx.rotate(t * 5 + i);
        fireEffects.photo(ctx, [190, 157, 96, 81], span * .103);
        ctx.restore();
      }
      fireEffects.pour(ctx, clamp((p - .851) / .132), span, true);
    }
    ctx.restore();
    fireEffects.steam(ctx, x, y + span * .08, span, p * 12, .52);
    return p < .12 ? 'Sear' : p < .566 ? 'Slice' : p < .85 ? 'Plate' : 'Garlic butter';
  });
}
