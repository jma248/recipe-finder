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
    localStorage.setItem('recipe-favorites', JSON.stringify(favorites));
    const list = card.parentElement;
    renderCards();
    const replacement = [...list.querySelectorAll('[data-recipe]')]
      .find(button => button.dataset.recipe === recipe.id);
    (replacement || list.querySelector('.favorite') || document.querySelector('#favorites-title'))?.focus();
  });

  card.append(open, favorite);
  return card;
}

function renderCards() {
  if (resultCards) resultCards.replaceChildren(...results.map(recipeCard));
  if (favoriteCards) {
    const saved = Object.values(favorites);
    favoriteCards.replaceChildren(...saved.map(recipeCard));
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
    resultsTitle.textContent = submittedIngredients === null ? 'All Recipes' : 'Recipes for You';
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
    localStorage.setItem('recipe-reviews', JSON.stringify(reviews));
    status.textContent = 'Review saved on this device.';
  });
  return form;
}

async function openRecipe(summary) {
  detailRequest?.abort();
  const controller = new AbortController();
  detailRequest = controller;
  detail.replaceChildren(element('p', 'Loading recipe…'));
  dialog.showModal();
  try {
    const recipe = await getJSON(`/api/recipes/${encodeURIComponent(summary.id)}`, controller.signal);
    if (controller.signal.aborted) return;
    const title = element('h2', recipe.name);
    const meta = element('p', `${recipe.minutes} min · ${recipe.meal} · Serves ${recipe.servings}`);
    const list = element('ul');
    const steps = element('ol');
    for (const [name, amount] of Object.entries(recipe.ingredients)) {
      const missing = summary.missing?.includes(name);
      list.append(element('li', `${name} · ${amount}${missing ? ' (missing)' : ''}`));
    }
    steps.append(...recipe.steps.map(step => element('li', step)));
    detail.replaceChildren(title, meta);
    if (recipe.image) detail.append(recipeImage(recipe));
    detail.append(element('h3', 'Ingredients'), list, element('h3', 'Instructions'), steps,
      element('h3', 'Your Review'), reviewForm(recipe.id));
  } catch (error) {
    if (!controller.signal.aborted) detail.replaceChildren(element('p', error.message));
  }
}

const tags = document.querySelector('#tags');
const pantry = document.querySelector('.pantry');

function renderTags() {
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

function setPantry(value) {
  ingredients.value = value;
  renderTags();
  ingredients.focus();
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
  if (!dialog.open) detailRequest?.abort();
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
