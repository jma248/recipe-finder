const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const cookingScenes = Array.from(document.querySelectorAll('[data-cooking]'), canvas => ({
  canvas,
  section: canvas.closest('.scene'),
  stage: canvas.closest('.cooking-stage'),
  context: canvas.getContext('2d')
})).filter(scene => scene.context);

const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

function shape(ctx, color, path, strokeWidth = 0) {
  ctx.beginPath();
  path(ctx);
  if (strokeWidth) {
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = color;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function oval(ctx, x, y, width, height, color, strokeWidth = 0) {
  shape(ctx, color, path => path.ellipse(x, y, width, height, 0, 0, Math.PI * 2), strokeWidth);
}

function gradient(ctx, x, y, endX, endY, colors) {
  const paint = ctx.createLinearGradient(x, y, endX, endY);
  colors.forEach((color, index) => paint.addColorStop(index / (colors.length - 1), color));
  return paint;
}

function glassBowl(ctx, amount, batter, ripple, intoBowl) {
  const glass = gradient(ctx, 120, 340, 630, 455,
    ['#fff8ea99', '#f6ddc31a', '#fff8eaaa', '#9a624234']);
  const liquid = batter ? '#d6984e' : '#f8e5ca';
  const surface = batter ? '#f7c87f' : '#fff3e0';
  oval(ctx, 369, 449, 245, 24, '#76412926');
  oval(ctx, 365, 321, 235, 48, '#fff9ef55', 3);

  shape(ctx, glass, path => {
    path.moveTo(130, 321);
    path.bezierCurveTo(145, 412, 226, 457, 365, 457);
    path.bezierCurveTo(504, 457, 585, 412, 600, 321);
    path.quadraticCurveTo(365, 403, 130, 321);
  });

  if (amount > 0) {
    const level = 419 - amount * 65;
    const radius = 115 + amount * 80;
    shape(ctx, liquid, path => {
      path.moveTo(365 - radius, level);
      path.quadraticCurveTo(365 - radius * .8, 447, 365, 447);
      path.quadraticCurveTo(365 + radius * .8, 447, 365 + radius, level);
      path.closePath();
    });
    oval(ctx, 365, level, radius, 26 + amount * 11, surface);
    if (ripple > 0) oval(ctx, 370, level, 25 + ripple * 86, 4 + ripple * 15, '#fffaf4b8', 2);
  }

  intoBowl();

  shape(ctx, '#fff8ead0', path => {
    path.moveTo(130, 321);
    path.bezierCurveTo(149, 404, 218, 457, 365, 457);
    path.bezierCurveTo(512, 457, 581, 404, 600, 321);
  }, 4);
  shape(ctx, '#fff9eedb', path => {
    path.moveTo(130, 321);
    path.bezierCurveTo(130, 386, 600, 386, 600, 321);
  }, 5);
  shape(ctx, '#fffaf0a0', path => {
    path.moveTo(151, 356);
    path.quadraticCurveTo(207, 433, 304, 436);
  }, 3);
}

function milk(ctx, progress) {
  const tilt = ease(progress / .24) * (1 - ease((progress - .84) / .16));
  const flow = clamp((progress - .13) / .19);
  const end = ease((progress - .79) / .14);
  const fill = ease((progress - .27) / .59);
  const angle = tilt * 1.02;
  const mouthX = 571 - 79 * Math.cos(angle) - 23 * Math.sin(angle);
  const mouthY = 139 + 79 * Math.sin(angle) - 23 * Math.cos(angle);
  const landing = 419 - fill * 58;
  glassBowl(ctx, fill, false, flow === 1 && end < 1 ? (progress * 12) % 1 : 0, () => {
    if (flow <= end) return;
    const streamX = t => mouthX + (366 - mouthX) * t + Math.sin(t * 10 - progress * 65) * t * 6;
    const streamY = t => mouthY + (landing - mouthY) * t * t;
    const stream = path => {
      path.moveTo(streamX(end), streamY(end));
      for (let segment = 1; segment <= 24; segment++) {
        const t = end + (flow - end) * segment / 24;
        path.lineTo(streamX(t), streamY(t));
      }
    };
    ctx.lineCap = 'round';
    shape(ctx, '#e9cfad', stream, 15);
    shape(ctx, '#fff5df', stream, 10);
    if (flow === 1 && end < .95) {
      for (let index = 0; index < 7; index++) {
        const phase = (progress * 15 + index / 7) % 1;
        const x = streamX(1) + (index - 3) * phase * 19;
        const y = landing - Math.sin(phase * Math.PI) * (23 + index * 4);
        oval(ctx, x, y, 4 * (1 - phase) + 1, 2.5, '#fff9ed');
      }
    }
  });

  ctx.save();
  ctx.translate(571, 139);
  ctx.rotate(-angle);
  const pitcher = path => {
    path.moveTo(-56, -4);
    path.lineTo(-79, -23);
    path.quadraticCurveTo(-99, -42, -62, -53);
    path.bezierCurveTo(-1, -78, 94, -59, 98, -34);
    path.bezierCurveTo(112, 3, 106, 89, 65, 101);
    path.quadraticCurveTo(11, 116, -41, 94);
    path.quadraticCurveTo(-65, 80, -56, -4);
    path.closePath();
  };
  shape(ctx, '#fff9ed77', path => {
    path.moveTo(90, -29);
    path.bezierCurveTo(183, -67, 181, 66, 98, 67);
  }, 10);
  shape(ctx, '#fffaf278', pitcher);
  ctx.save();
  ctx.clip();
  ctx.rotate(angle);
  ctx.fillStyle = gradient(ctx, 0, -45, 0, 120, ['#fff1d9', '#e5c498']);
  ctx.fillRect(-153, -26 + fill * 78, 305, 194);
  ctx.restore();
  shape(ctx, '#fffaf3dd', pitcher, 3);
  oval(ctx, 14, -41, 77, 20, '#fff6e68c', 2);
  ctx.restore();
}

function egg(ctx, progress) {
  const crack = ease((progress - .12) / .16);
  const split = ease((progress - .27) / .39);
  const drop = clamp((progress - .39) / .48);
  const yolkY = 153 + 222 * drop * drop;
  glassBowl(ctx, .72, false, drop > .84 ? (drop - .84) * 5 : 0, () => {
    if (drop <= 0) return;
    if (drop < .78) {
      const t = clamp((drop - .53) / .25);
      shape(ctx, '#fff2c789', path => {
        path.moveTo(365, 143 + (yolkY - 143) * t);
        path.quadraticCurveTo(375 - split * 13, yolkY - 21, 365, yolkY);
      }, 15 - drop * 9);
    }
    const yolk = gradient(ctx, 344, yolkY - 20, 388, yolkY + 25, ['#ffdb70', '#f5a82c', '#ba5e10']);
    oval(ctx, 365, yolkY, 26 + ease((drop - .83) / .17) * 11, 24 - ease((drop - .83) / .17) * 12, yolk);
    oval(ctx, 358, yolkY - 7, 9, 4, '#fff5bd96');
  });

  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(365 + side * split * 85, 114 - split * 19);
    ctx.rotate(side * split * .46);
    ctx.scale(side, 1);
    const shell = path => {
      path.moveTo(0, -76);
      path.bezierCurveTo(86, -68, 121, 74, 0, 76);
      path.lineTo(crack * 10, 54);
      path.lineTo(-crack * 12, 37);
      path.lineTo(crack * 9, 18);
      path.lineTo(-crack * 8, -4);
      path.lineTo(crack * 13, -24);
      path.lineTo(-crack * 9, -46);
      path.closePath();
    };
    shape(ctx, gradient(ctx, 70, 49, 1, -66, ['#a85a2c', '#e9a664', '#ffdb9f']), shell);
    if (crack) shape(ctx, '#ffe5b2', shell, 2 * crack);
    oval(ctx, 33, -29, 17, 10, '#fff1c34d');
    ctx.restore();
  }
}

function mix(ctx, progress) {
  const phase = progress * Math.PI * 8;
  const swing = Math.sin(phase);
  const dip = ease(progress / .17);
  const x = 365 + swing * 91;
  const y = 342 + Math.cos(phase) * 14 - (1 - dip) * 101;
  glassBowl(ctx, .92, true, 0, () => {
    for (let ring = 0; ring < 3; ring++) {
      shape(ctx, ['#bc70343b', '#fff2bfaa', '#df9d56'][ring], path => {
        path.ellipse(x * .37 + 365 * .63, 356, 50 + ring * 33, 8 + ring * 6,
          0, phase + ring, phase + ring + Math.PI * 1.35);
      }, 3);
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(.5 + swing * .34);
    ctx.lineCap = 'round';
    for (const width of [16, 30, 48]) {
      const wire = path => {
        path.moveTo(0, -101);
        path.bezierCurveTo(-width, -57, -width, 0, 0, 14);
        path.bezierCurveTo(width, 0, width, -57, 0, -101);
      };
      shape(ctx, '#714e3b', wire, 4);
      shape(ctx, '#fff1d9', wire, 1.5);
    }
    shape(ctx, '#a97445', path => {
      path.moveTo(0, -110);
      path.lineTo(0, -254);
    }, 21);
    shape(ctx, '#d6a879', path => {
      path.moveTo(-4, -117);
      path.lineTo(-4, -252);
    }, 5);
    shape(ctx, '#f6e7d2', path => {
      path.moveTo(0, -103);
      path.lineTo(0, -126);
    }, 11);
    ctx.restore();
  });
}

const drawings = { milk, egg, mix };
let frame = null;

function renderCooking() {
  frame = null;
  for (const { canvas, section, stage, context } of cookingScenes) {
    const bounds = section.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) continue;
    const travel = Math.max(1, bounds.height - stage.offsetHeight);
    const leadIn = Math.min(100, innerHeight * .16);
    const progress = clamp((leadIn - bounds.top) / (travel + leadIn));
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawings[canvas.dataset.cooking](context, progress);
  }
}

function requestCookingFrame() {
  if (!motionPreference.matches && frame === null) {
    frame = requestAnimationFrame(renderCooking);
  }
}

function synchronizeMotionPreference() {
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null;
  for (const { section } of cookingScenes) {
    section.classList.toggle('is-animated', !motionPreference.matches);
  }
  requestCookingFrame();
}

addEventListener('scroll', requestCookingFrame, { passive: true });
addEventListener('resize', requestCookingFrame);
motionPreference.addEventListener('change', synchronizeMotionPreference);
synchronizeMotionPreference();
