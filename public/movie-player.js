export function attachPlayer(movie, stage, signal, name, draw) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = document.createElement('div');
  controls.className = 'movie-controls';
  const play = document.createElement('button');
  play.type = 'button';
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = 0;
  slider.max = 12000;
  slider.step = 100;
  slider.setAttribute('aria-label', name + ' animation position');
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
    const text = draw(elapsed / duration);
    slider.value = elapsed;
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
