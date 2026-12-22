const search = document.querySelector('#search');
const ingredients = document.querySelector('#ingredients');
const resultsSection = document.querySelector('#results');
const dialog = document.querySelector('#recipe');
const detail = document.querySelector('#recipe-detail');
const searchError = document.querySelector('#search-error');
const resultCards = document.querySelector('#recipe-cards');
const favoriteCards = document.querySelector('#favorite-cards');
const resultCount = document.querySelector('#result-count');
const resultsTitle = document.querySelector('#results-title');

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}

const favorites = readStorage('recipe-favorites');
// Ignore retired cards saved by earlier releases without clearing users' other data.
for (const id of [
  "chickpea-salad",
  "tomato-soup",
  "bean-rice",
  "lentil-soup",
  "chickpea-curry",
  "fried-rice",
  "apple-dip",
  "roasted-chickpeas",
  "baked-apples",
  "oat-cookies",
  "chocolate-pudding"
]) delete favorites[id];
const reviews = readStorage('recipe-reviews');
let results = [];
let submittedIngredients = null;
let searchRequest;
let detailRequest;

function element(tag, text, className) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (className) item.className = className;
  return item;
}

async function getJSON(url, signal) {
  const response = await fetch(url, { signal });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new Error(data?.error || 'Could not load recipes. Try again.');
  }
  return data;
}

function recipeImage(recipe) {
  const image = element('img');
  image.src = recipe.image || `/images/${encodeURIComponent(recipe.id)}.jpg`;
  image.alt = '';
  image.loading = 'lazy';
  return image;
}

function recipeCard(recipe) {
  const card = element('article', '', 'card');
  const open = element('button', '', 'open-recipe');
  open.type = 'button';
  const body = element('span', '', 'card-body');
  body.append(element('span', recipe.name, 'recipe-name'),
    element('span', `${recipe.minutes} min · ${recipe.meal}`, 'recipe-meta'));
  if (recipe.match !== undefined) {
    body.append(element('span', `${recipe.match}% ingredient match`, 'recipe-match'));
    const missing = recipe.missing.length
      ? `Missing: ${recipe.missing.join(', ')}`
      : 'You have all the ingredients.';
    body.append(element('span', missing, 'recipe-missing'));
  }
  if (favoriteCards && reviews[recipe.id]?.rating) {
    body.append(element('span', '★ Your rating · ' + reviews[recipe.id].rating + '/5', 'recipe-match'));
  }
  open.append(recipeImage(recipe), body);
  open.addEventListener('click', () => openRecipe(recipe));

  const saved = Object.hasOwn(favorites, recipe.id);
  const favorite = element('button', saved ? '♥' : '♡', 'favorite');
  favorite.type = 'button';
  favorite.dataset.recipe = recipe.id;
  favorite.setAttribute('aria-label', `Save ${recipe.name} to favorites`);
  favorite.setAttribute('aria-pressed', String(saved));
  favorite.addEventListener('click', () => {
    if (saved) {
      delete favorites[recipe.id];
    } else {
      const { match, missing, ...summary } = recipe;
      favorites[recipe.id] = summary;
    }
    try {
      localStorage.setItem('recipe-favorites', JSON.stringify(favorites));
    } catch {
      const notice = document.querySelector('#storage-notice') || element('p');
      notice.id = 'storage-notice';
      notice.setAttribute('role', 'alert');
      notice.textContent = 'Storage unavailable. Favorites will last only until you leave this page.';
      card.parentElement.before(notice);
    }
    const list = card.parentElement;
    renderCards();
    const replacement = [...list.querySelectorAll('[data-recipe]')]
      .find(button => button.dataset.recipe === recipe.id);
    (replacement || list.querySelector('.favorite') || document.querySelector('#favorites-title'))?.focus();
  });

  card.append(open, favorite);
  return card;
}

function groupedCards(collection, prefix) {
  const groups = new Map([['Food', []], ['Desserts', []], ['Drinks', []]]);
  for (const recipe of collection) {
    const category = groups.has(recipe.meal) ? recipe.meal : 'Food';
    groups.get(category).push(recipe);
  }
  const content = document.createDocumentFragment();
  const links = element('nav', '', 'group-links');
  links.setAttribute('aria-label', 'Jump to a recipe group');
  for (const [name, items] of groups) {
    if (!items.length) continue;
    const heading = element('h3', name, 'group-title');
    heading.id = prefix + '-' + name.toLowerCase();
    heading.tabIndex = -1;
    const link = element('a', name + ' (' + items.length + ')');
    link.href = '#' + heading.id;
    links.append(link);
    content.append(heading, ...items.map(recipeCard));
  }
  if (links.childElementCount > 1) content.prepend(links);
  return content;
}

function renderCards() {
  if (resultCards) resultCards.replaceChildren(groupedCards(results, 'results'));
  if (favoriteCards) {
    const saved = Object.values(favorites);
    favoriteCards.replaceChildren(groupedCards(saved, 'saved'));
    document.querySelector('#favorite-message').hidden = saved.length > 0;
  }
}

async function runSearch({ focusResults = false, updateUrl = false } = {}) {
  searchRequest?.abort();
  const controller = new AbortController();
  searchRequest = controller;
  searchError.textContent = '';
  resultCount.textContent = 'Loading recipes…';
  document.querySelector('#no-matches').hidden = true;
  const params = new URLSearchParams();
  if (submittedIngredients !== null) params.set('ingredients', submittedIngredients);
  for (const filter of search.querySelectorAll('select')) {
    if (filter.value) params.set(filter.name, filter.value);
  }
  if (updateUrl) history.replaceState(null, '', params.size ? `?${params}` : location.pathname);
  const sort = params.get('sort');
  params.delete('sort');
  if (submittedIngredients === null) params.set('browse', '1');

  try {
    const data = await getJSON(`/api/recipes?${params}`, controller.signal);
    if (controller.signal.aborted) return;
    results = data.recipes;
    if (sort === 'fastest') results.sort((a, b) => a.minutes - b.minutes);
    if (sort === 'name') results.sort((a, b) => a.name.localeCompare(b.name, 'en'));
    document.querySelector('#no-matches').hidden = results.length > 0;
    renderCards();
    resultsTitle.textContent = params.get('cuisine') ? params.get('cuisine') + ' Recipes'
      : submittedIngredients === null ? 'All Recipes' : 'Recipes for You';
    resultCount.textContent = results.length
      ? `${results.length} ${results.length === 1 ? 'recipe' : 'recipes'} found`
      : submittedIngredients === null
        ? 'No recipes fit these filters. Try a different cooking time or meal type.'
        : 'No matching recipes. Try other ingredients or adjust the filters.';
    resultsSection.hidden = false;
    if (focusResults) resultsTitle.focus();
  } catch (error) {
    if (controller.signal.aborted) return;
    resultsSection.hidden = true;
    searchError.textContent = error instanceof TypeError
      ? 'Could not reach the recipe server. Try again.'
      : error.message;
  }
}

function reviewForm(id) {
  const form = element('form');
  form.id = 'review';
  const saved = reviews[id];
  const rating = element('select');
  rating.required = true;
  rating.add(new Option('Choose a rating', ''));
  for (let stars = 5; stars >= 1; stars--) {
    rating.add(new Option(`${stars} out of 5`, String(stars)));
  }

  const comment = element('textarea');
  comment.maxLength = 500;
  comment.rows = 3;
  if (saved) {
    rating.value = saved.rating;
    comment.value = saved.comment;
  }
  const ratingLabel = element('label', 'Rating');
  const commentLabel = element('label', 'Review');
  ratingLabel.append(rating);
  commentLabel.append(comment);
  const status = element('p');
  status.setAttribute('role', 'status');
  form.append(ratingLabel, commentLabel, element('button', 'Save Review', 'button'), status);
  form.addEventListener('submit', event => {
    event.preventDefault();
    reviews[id] = { rating: rating.value, comment: comment.value.trim() };
    try {
      localStorage.setItem('recipe-reviews', JSON.stringify(reviews));
      status.textContent = 'Review saved on this device.';
    } catch {
      status.textContent = 'Storage unavailable. Your review will last only until you leave this page.';
    }
  });
  return form;
}

async function openRecipe(summary) {
  detailRequest?.abort();
  const controller = new AbortController();
  detailRequest = controller;
  detail.replaceChildren(element('p', 'Loading recipe…'));
  dialog.showModal();
  dialog.scrollTop = 0;
  try {
    const recipe = await getJSON(`/api/recipes/${encodeURIComponent(summary.id)}`, controller.signal);
    if (controller.signal.aborted) return;
    const title = element('h2', recipe.name);
    const meta = element('p', `${recipe.minutes} min · ${recipe.meal} · ${recipe.cuisine}`);
    detail.replaceChildren(title, meta);
    const photo = recipeImage(recipe);
    if (['pancakes', 'halal-steak'].includes(recipe.id) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const movie = element('div', '', 'recipe-movie');
      movie.append(photo);
      detail.append(movie);
      const player = recipe.id === 'pancakes'
        ? import('./pancakes.js').then(module => module.playPancakes)
        : import('./steak.js').then(module => module.playSteak);
      player.then(play => play(movie, controller.signal))
        .catch(() => movie.replaceChildren(photo));
    } else if (recipe.image) {
      detail.append(photo);
    }
    detail.append(...cookingGuide(recipe, summary.missing),
      element('h3', 'Your Review'), reviewForm(recipe.id));
    attachCookingMode(recipe, detail, dialog);
  } catch (error) {
    if (!controller.signal.aborted) detail.replaceChildren(element('p', error.message));
  }
}

const tags = document.querySelector('#tags');
const pantry = document.querySelector('.pantry');

function renderTags() {
  ingredients.dispatchEvent(new Event("basketchange"));
  const terms = ingredients.value.split(/[,،]/).map(term => term.trim());
  pantry.hidden = !ingredients.value;
  tags.replaceChildren();
  if (terms.length > 20 || ingredients.value.length > 200) return;
  terms.forEach((term, index) => {
    if (!term) return;
    const remove = element('button', term + ' ×');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove ' + term);
    remove.addEventListener('click', () => {
      terms.splice(index, 1);
      setPantry(terms.filter(Boolean).join(','));
    });
    tags.append(remove);
  });
}

function setPantry(value, focusInput = true) {
  ingredients.value = value;
  renderTags();
  if (focusInput) ingredients.focus();
  if (resultsSection) applySearch(false);
  else searchError.textContent = value ? ingredientError(value) : '';
}

function applySearch(explicit) {
  const value = ingredients.value;
  const error = explicit || value ? ingredientError(value) : '';
  if (error) {
    searchRequest?.abort();
    searchError.textContent = error;
    if (resultsSection) resultsSection.hidden = true;
    ingredients.focus();
    return;
  }
  if (!resultsSection) {
    location.assign('/recipes.html?' + new URLSearchParams({ ingredients: value.trim() }));
    return;
  }
  submittedIngredients = value.trim() || null;
  runSearch({ focusResults: explicit, updateUrl: true });
}

search.noValidate = true;
search.addEventListener('submit', event => {
  event.preventDefault();
  applySearch(true);
});
document.querySelector('#clear-all').addEventListener('click', () => setPantry(''));
ingredients.addEventListener('input', () => {
  searchError.textContent = '';
  renderTags();
  if (!ingredients.value && resultsSection) applySearch(false);
});

if (resultsSection) {
  const pageParams = new URLSearchParams(location.search);
  ingredients.value = pageParams.get('ingredients') ?? '';
  renderTags();
  for (const filter of search.querySelectorAll('select')) {
    const selected = pageParams.get(filter.name);
    if ([...filter.options].some(option => option.value === selected)) filter.value = selected;
    filter.addEventListener('change', () => applySearch(false));
  }
  if (pageParams.has('ingredients') && ingredientError(ingredients.value)) {
    searchError.textContent = ingredientError(ingredients.value);
    resultsSection.hidden = true;
  } else {
    submittedIngredients = pageParams.get('ingredients');
    runSearch();
  }
}
dialog.addEventListener('close', () => {
  if (!dialog.open) {
    detailRequest?.abort();
    if (favoriteCards) {
      const active = document.activeElement;
      const id = active.closest('.card')?.querySelector('.favorite').dataset.recipe;
      renderCards();
      const saved = [...favoriteCards.querySelectorAll('.favorite')].find(button => button.dataset.recipe === id);
      saved?.parentElement.querySelector('.open-recipe').focus({ preventScroll: true });
    }
  }
});

for (const button of document.querySelectorAll('[data-ingredient]')) {
  button.addEventListener('click', () => {
    const terms = ingredients.value.split(/[,،]/).map(term => term.trim()).filter(Boolean);
    if (!terms.some(term => term.toLowerCase() === button.dataset.ingredient)) {
      const nextValue = [...terms, button.dataset.ingredient].join(', ');
      const error = ingredientError(nextValue);
      if (error) searchError.textContent = error;
      else setPantry(nextValue);
    }
    ingredients.focus();
  });
}

if (favoriteCards) renderCards();

function checklistItem(text, checked, onChange) {
  const item = element('li');
  const label = element('label');
  const box = element('input');
  box.type = 'checkbox';
  box.checked = checked;
  box.addEventListener('change', () => onChange(box.checked));
  label.append(box, element('span', text));
  item.append(label);
  return item;
}

// Keep progress while switching recipes in the current page.
const cookingProgress = new Map();

function cookingGuide(recipe, missing) {
  if (!cookingProgress.has(recipe.id)) {
    cookingProgress.set(recipe.id, { servings: recipe.servings, ingredients: {}, steps: [] });
  }
  const progress = cookingProgress.get(recipe.id);
  const controls = element('div', '', 'servings');
  const select = element('select');
  select.id = 'servings';
  for (let i = 1; i <= 12; i++) select.add(new Option(i, i));
  select.value = progress.servings;
  const label = element('label', 'Servings');
  label.htmlFor = select.id;
  controls.append(label, select);
  const note = element('p', 'Amounts are scaled. The steps describe the original ' + recipe.servings + '-serving batch.', 'portion-note');
  const list = element('ul', '', 'checklist');
  const steps = element('ol', '', 'checklist');
  const entries = Object.entries(recipe.ingredients);
  const alternatives = recipeSwaps(recipe, missing);
  const swapsPanel = element('details', '', 'swaps');
  const suggestions = element('div');
  swapsPanel.hidden = !alternatives.length;
  swapsPanel.append(element('summary', 'What Can I Use Instead?'), suggestions,
    element('small', 'Check labels for allergens and dietary needs. Substitutions are not guaranteed allergy-safe.'));
  for (const [name] of entries) {
    list.append(checklistItem('', progress.ingredients[name], checked => {
      progress.ingredients[name] = checked;
    }));
  }
  function updateAmounts() {
    progress.servings = Number(select.value);
    note.hidden = progress.servings === recipe.servings;
    entries.forEach(([name, amount], index) => {
      const quantity = scaleAmount(amount, recipe.servings, progress.servings);
      list.children[index].querySelector('span').textContent =
        name + ' · ' + quantity + (missing?.includes(name) ? ' (missing)' : '');
    });
    suggestions.replaceChildren(...alternatives.map(([key, replacement, tip]) => {
      const amount = scaleAmount(recipe.ingredients[key], recipe.servings, progress.servings)
        .replace(/,.*$/, '').replace(/ (?:plain|food-grade|halal-certified|hot|frozen|chopped|finely chopped)$/, '');
      const row = element('p');
      row.append(element('strong', key + ' → ' + replacement), ' · ' + amount + '. ' + tip);
      return row;
    }));
  }
  select.addEventListener('change', updateAmounts);
  updateAmounts();
  recipe.steps.forEach((step, index) => {
    steps.append(checklistItem(step, progress.steps[index], checked => {
      progress.steps[index] = checked;
    }));
  });
  return [controls, note, element('h3', 'Ingredients'), list, swapsPanel, element('h3', 'Instructions'), steps];
}

const surprise = document.querySelector('#surprise');
surprise.addEventListener('click', async () => {
  const value = ingredients.value;
  const error = value ? ingredientError(value) : '';
  searchError.textContent = error;
  if (error) {
    ingredients.focus();
    return;
  }

  const params = new URLSearchParams(value ? { ingredients: value } : { browse: 1 });
  if (value) {
    for (const filter of search.querySelectorAll('select:not([name="sort"])')) {
      if (filter.value) params.set(filter.name, filter.value);
    }
  }
  if (surprise.getAttribute('aria-busy') === 'true') return;
  surprise.setAttribute('aria-busy', 'true');
  try {
    const { recipes } = await getJSON('/api/recipes?' + params);
    if (ingredients.value !== value || dialog.open) return;
    if (!recipes.length) {
      searchError.textContent = 'No matches yet. Try another ingredient or clear your filters.';
      return;
    }
    dialog.classList.add('reveal');
    await openRecipe(recipes[Math.floor(Math.random() * recipes.length)]);
  } catch (error) {
    searchError.textContent = error.message;
  } finally {
    surprise.removeAttribute('aria-busy');
  }
});
dialog.addEventListener('close', () => dialog.classList.remove('reveal'));
