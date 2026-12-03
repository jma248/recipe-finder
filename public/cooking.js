const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const track = document.querySelector('.cooking-track');
const stage = track.querySelector('.hero');
const canvas = stage.querySelector('[data-cooking]');
const context = canvas.getContext('2d');
const intro = stage.querySelector('.hero-copy');
const cue = stage.querySelector('.scroll-cue');
const caption = stage.querySelector('.cooking-caption');
const captionText = caption.querySelector('span');
const captionEmphasis = caption.querySelector('em');

const steps = [
  ['', ''],
  ['A Little', 'Milk'],
  ['A Fresh', 'Egg'],
  ['Mix It', 'Together']
];

const sequence = [
  { at: 0, file: 'milk-rest' },
  { at: .8, file: 'milk-1' },
  { at: 1.2, file: 'milk-2' },
  { at: 1.55, file: 'milk-2' },
  { at: 1.9, file: 'milk-3' },
  { at: 2.18, file: 'egg-1' },
  { at: 2.55, file: 'egg-2' },
  { at: 2.92, file: 'egg-3' },
  { at: 3.22, file: 'mix-1' },
  { at: 3.58, file: 'mix-2' },
  { at: 4, file: 'mix-3' }
];

const images = new Map();
let ready = false;
let loading = false;
let request = null;
let currentStep = -1;

function showStep(index) {
  if (currentStep === index) return;
  currentStep = index;
  intro.hidden = index !== 0;
  cue.hidden = index !== 0;
  caption.hidden = index === 0;
  [captionText.textContent, captionEmphasis.textContent] = steps[index];
}

function renderCooking() {
  request = null;
  const bounds = track.getBoundingClientRect();
  const travel = Math.max(1, bounds.height - stage.offsetHeight);
  const position = 4 * Math.max(0, Math.min(1, -bounds.top / travel));
  showStep(Math.min(3, Math.floor(position)));

  const nextIndex = sequence.findIndex(frame => frame.at >= position);
  const next = sequence[nextIndex];
  const current = sequence[Math.max(0, nextIndex - 1)];
  context.globalAlpha = 1;
  context.drawImage(images.get(current.file), 0, 0, canvas.width, canvas.height);
  if (next.file !== current.file) {
    context.globalAlpha = (position - current.at) / (next.at - current.at);
    context.drawImage(images.get(next.file), 0, 0, canvas.width, canvas.height);
    context.globalAlpha = 1;
  }
}

function requestCookingFrame() {
  if (ready && !motionPreference.matches && request === null) {
    request = requestAnimationFrame(renderCooking);
  }
}

async function synchronizeMotionPreference() {
  if (motionPreference.matches) {
    if (request !== null) cancelAnimationFrame(request);
    request = null;
    track.classList.remove('is-animated');
    showStep(0);
    return;
  }
  if (!context || loading) return;

  if (!ready) {
    loading = true;
    try {
      for (const { file } of sequence) {
        if (images.has(file)) continue;
        const image = new Image();
        image.src = `/images/cooking/${file}.jpg`;
        images.set(file, image);
      }
      await Promise.all(Array.from(images.values(), image => image.decode()));
      const first = images.get(sequence[0].file);
      canvas.width = first.naturalWidth;
      canvas.height = first.naturalHeight;
      ready = true;
    } catch {
      images.clear();
    } finally {
      loading = false;
    }
  }

  if (ready && !motionPreference.matches) {
    track.classList.add('is-animated');
    requestCookingFrame();
  }
}

addEventListener('scroll', requestCookingFrame, { passive: true });
addEventListener('resize', requestCookingFrame);
motionPreference.addEventListener('change', synchronizeMotionPreference);
synchronizeMotionPreference();
