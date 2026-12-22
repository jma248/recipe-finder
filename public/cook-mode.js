// Optional reminders use the first check point in a time range, never a doneness test.
function stepTimers(step) {
  const matches = step.matchAll(/(?:for |about |another |at least |low |off heat )(\d+)(?:[–-]\d+)? (minute|second)s?\b(?! less)/gi);
  return [...new Set(Array.from(matches, ([, value, unit]) =>
    Number(value) * (unit.toLowerCase() === 'minute' ? 60 : 1)))];
}

function attachCookingMode(recipe, detail, dialog) {
  const start = element('button', 'Start Cooking', 'button start-cooking');
  const panel = element('section', '', 'cook-mode');
  const back = element('button', 'Back to recipe', 'return-recipe');
  const heading = element('h3');
  heading.tabIndex = -1;
  const progress = element('progress');
  progress.max = recipe.steps.length;
  progress.setAttribute('aria-label', 'Cooking progress');
  const instruction = element('p', '', 'instruction');
  const timers = element('div', '', 'timer-controls');
  const reminder = element('p');
  reminder.setAttribute('role', 'status');
  const actions = element('div', '', 'step-actions');
  const prev = element('button', 'Previous', 'button outline');
  const next = element('button', 'Next', 'button');
  const steps = detail.querySelector('ol');
  const ingredientsList = detail.querySelector('ul');
  const ingredientsTitle = ingredientsList.previousElementSibling;
  const overview = [...detail.children].filter(node =>
    ![detail.querySelector('h2'), ingredientsTitle, ingredientsList].includes(node) && !node.hidden);
  actions.append(prev, next);
  panel.append(back, heading, progress, instruction, timers, reminder, actions);
  panel.hidden = true;
  detail.querySelector('.servings').before(start, panel);

  let index = 0;
  let interval;
  function stopTimer() {
    clearInterval(interval);
    interval = undefined;
    timers.replaceChildren();
    reminder.textContent = '';
  }

  function offerTimers() {
    const durations = stepTimers(recipe.steps[index]);
    for (const seconds of durations) {
      const label = seconds % 60 ? seconds + ' sec' : seconds / 60 + ' min';
      const button = element('button', 'Start ' + label + ' timer');
      button.addEventListener('click', () => {
        const end = Date.now() + seconds * 1000;
        const clock = element('span');
        clock.setAttribute('role', 'timer');
        const cancel = element('button', 'Cancel timer');
        cancel.onclick = () => {
          stopTimer();
          offerTimers();
          heading.focus();
        };
        timers.replaceChildren(clock, cancel);
        cancel.focus();
        const tick = () => {
          const remaining = Math.ceil((end - Date.now()) / 1000);
          if (remaining <= 0) {
            stopTimer();
            reminder.textContent = 'Time is up. Check your food.';
            offerTimers();
            return;
          }
          clock.textContent = Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0');
        };
        interval = setInterval(tick, 250);
        tick();
      });
      timers.append(button);
    }
    if (durations.length) timers.append(element('small', 'Timers stop when you leave this step.'));
  }

  function showStep() {
    stopTimer();
    const done = index === recipe.steps.length;
    heading.textContent = done ? 'Your meal is ready!' : 'Step ' + (index + 1) + ' of ' + recipe.steps.length;
    progress.value = Math.min(index + 1, recipe.steps.length);
    instruction.textContent = done ? '' : recipe.steps[index];
    prev.disabled = index === 0;
    next.hidden = done;
    next.textContent = index === recipe.steps.length - 1 ? 'Finish' : 'Next';
    ingredientsTitle.hidden = ingredientsList.hidden = done;
    if (!done) offerTimers();
    heading.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }

  start.onclick = () => {
    overview.forEach(node => { node.hidden = true; });
    start.hidden = true;
    panel.hidden = false;
    index = 0;
    showStep();
  };
  prev.onclick = () => { index--; showStep(); };
  next.onclick = () => {
    const checkbox = steps.children[index].querySelector('input');
    if (!checkbox.checked) checkbox.click();
    index++;
    showStep();
  };
  back.onclick = () => {
    stopTimer();
    overview.forEach(node => { node.hidden = false; });
    ingredientsTitle.hidden = ingredientsList.hidden = false;
    panel.hidden = true;
    start.hidden = false;
    start.focus();
  };
  dialog.addEventListener('close', stopTimer, { once: true });
}

if (typeof module !== 'undefined') module.exports = stepTimers;
