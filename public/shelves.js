(() => {
  const groups = [
    ['eggs', 'milk', 'butter', 'cheddar', 'tomato', 'cucumber', 'carrot', 'apple', 'lemon'],
    ['pasta', 'rice', 'flour', 'bread', 'onion', 'garlic', 'oil', 'cinnamon', 'paprika']
  ];
  const switches = document.querySelectorAll('.shelf-switch button');
  const view = document.querySelector('.shelf-view');
  const counter = document.querySelector('.basket-size');
  const terms = () => ingredients.value.split(/[,،]/).map(term => term.trim()).filter(Boolean);

  function sync() {
    const basket = new Set(terms().map(normalizeIngredient));
    for (const button of view.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(basket.has(button.value)));
    }
    counter.textContent = basket.size
      ? basket.size + (basket.size === 1 ? ' ingredient selected' : ' ingredients selected')
      : 'Select ingredients or type them below.';
  }

  function toggle(name) {
    const basket = terms();
    const remaining = basket.filter(term => normalizeIngredient(term) !== name);
    if (remaining.length === basket.length) remaining.push(name);
    const next = remaining.join(', ');
    if (next && ingredientError(next)) {
      searchError.textContent = ingredientError(next);
      ingredients.focus();
      return;
    }
    setPantry(next, false);
  }

  function show(index) {
    switches.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    const shelf = element('div', '', 'shelf');
    const photo = element('img');
    photo.alt = '';
    photo.loading = 'lazy';
    photo.src = index ? '/images/cupboard.webp' : '/images/fridge.webp';
    shelf.append(photo);
    for (const name of groups[index]) {
      const button = element('button');
      button.type = 'button';
      button.value = name;
      button.append(element('span', name));
      button.addEventListener('click', () => toggle(name));
      shelf.append(button);
    }
    view.replaceChildren(shelf);
    sync();
  }

  switches.forEach((button, index) => button.addEventListener('click', () => show(index)));
  ingredients.addEventListener('basketchange', sync);
  show(0);
})();
