const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const cookingScenes = Array.from(document.querySelectorAll('[data-cooking]'), canvas => ({
  canvas,
  section: canvas.closest('.scene'),
  stage: canvas.closest('.cooking-stage'),
  context: canvas.getContext('2d'),
  frames: []
})).filter(scene => scene.context);

let frameRequest = null;

function renderCooking() {
  frameRequest = null;
  for (const { canvas, section, stage, context, frames } of cookingScenes) {
    if (!frames.length) continue;
    const bounds = section.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) continue;

    const travel = Math.max(1, bounds.height - stage.offsetHeight);
    const leadIn = Math.min(100, innerHeight * .16);
    const progress = Math.max(0, Math.min(1, (leadIn - bounds.top) / (travel + leadIn)));
    const position = progress * (frames.length - 1);
    const current = Math.floor(position);
    const next = Math.min(current + 1, frames.length - 1);
    const blend = position - current;

    context.globalAlpha = 1;
    context.drawImage(frames[current], 0, 0, canvas.width, canvas.height);
    if (blend > 0) {
      context.globalAlpha = blend;
      context.drawImage(frames[next], 0, 0, canvas.width, canvas.height);
      context.globalAlpha = 1;
    }
  }
}

function requestCookingFrame() {
  if (!motionPreference.matches && frameRequest === null) {
    frameRequest = requestAnimationFrame(renderCooking);
  }
}

async function prepareScene(scene) {
  if (!scene.loading && !scene.frames.length) {
    scene.loading = true;
    const images = Array.from({ length: 3 }, (_, index) => {
      const image = new Image();
      image.src = `/images/cooking/${scene.canvas.dataset.cooking}-${index + 1}.jpg`;
      return image;
    });

    try {
      await Promise.all(images.map(image => image.decode()));
      scene.frames = images;
      scene.canvas.width = images[0].naturalWidth;
      scene.canvas.height = images[0].naturalHeight;
    } catch {
      // The original cooking photo remains visible if frames cannot load.
    } finally {
      scene.loading = false;
    }
  }

  scene.section.classList.toggle('is-animated', !motionPreference.matches && scene.frames.length > 0);
  requestCookingFrame();
}

function synchronizeMotionPreference() {
  if (frameRequest !== null) cancelAnimationFrame(frameRequest);
  frameRequest = null;
  for (const scene of cookingScenes) {
    if (motionPreference.matches) {
      scene.section.classList.remove('is-animated');
    } else {
      prepareScene(scene);
    }
  }
}

addEventListener('scroll', requestCookingFrame, { passive: true });
addEventListener('resize', requestCookingFrame);
motionPreference.addEventListener('change', synchronizeMotionPreference);
synchronizeMotionPreference();
