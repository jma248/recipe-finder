const search = document.querySelector('#search');
const ingredients = document.querySelector('#ingredients');
const filters = document.querySelector('#filters');
const resultsSection = document.querySelector('#results');
const dialog = document.querySelector('#recipe');
const detail = document.querySelector('#recipe-detail');
const searchError = document.querySelector('#search-error');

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
let submittedIngredients = '';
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
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function recipeImage(recipe) {
  const image = element('img');
  image.src = recipe.image;
  image.alt = '';
  image.loading = 'lazy';
  return image;
}

function recipeCard(recipe) {
  const card = element('article', '', 'card');
  const open = element('button', '', 'open-recipe');
  open.type = 'button';
  open.append(element('h3', recipe.name), element('p', `${recipe.minutes} min · ${recipe.meal}`));
  if (recipe.match !== undefined) open.append(element('p', `${recipe.match}% ingredient match`));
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
    const collection = card.closest('.collection');
    renderCards();
    const replacement = collection.querySelector(`[data-recipe="${recipe.id}"]`);
    if (replacement) replacement.focus();
    else document.querySelector('#favorites-title').focus();
  });

  if (recipe.image) card.append(recipeImage(recipe));
  card.append(open, favorite);
  return card;
}

function renderCards() {
  document.querySelector('#recipe-cards').replaceChildren(...results.map(recipeCard));
  const saved = Object.values(favorites);
  document.querySelector('#favorite-cards').replaceChildren(...saved.map(recipeCard));
  document.querySelector('#favorite-message').hidden = saved.length > 0;
}

async function runSearch(moveToResults) {
  searchRequest?.abort();
  const controller = new AbortController();
  searchRequest = controller;
  searchError.textContent = '';
  const params = new URLSearchParams({ ingredients: submittedIngredients });
  for (const [key, value] of new FormData(filters)) {
    if (value) params.set(key, value);
  }

  try {
    const data = await getJSON(`/api/recipes?${params}`, controller.signal);
    if (controller.signal.aborted) return;
    results = data.recipes;
    renderCards();
    document.querySelector('#result-count').textContent = results.length
      ? `${results.length} ${results.length === 1 ? 'recipe' : 'recipes'} found`
      : 'No matching recipes. Try more ingredients or adjust the filters.';
    resultsSection.hidden = false;
    if (moveToResults) document.querySelector('#results-title').focus();
  } catch (error) {
    if (controller.signal.aborted) return;
    resultsSection.hidden = true;
    searchError.textContent = error.message === 'Failed to fetch'
      ? 'Could not reach the recipe server. Try again.'
      : error.message;
    ingredients.focus();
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
    const meta = element('p', `${recipe.minutes} min · ${recipe.meal} · ${recipe.servings} servings`);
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

search.addEventListener('submit', event => {
  event.preventDefault();
  submittedIngredients = ingredients.value.trim();
  runSearch(true);
});

filters.addEventListener('change', () => runSearch(false));
dialog.addEventListener('close', () => {
  if (!dialog.open) detailRequest?.abort();
});

for (const button of document.querySelectorAll('[data-ingredient]')) {
  button.addEventListener('click', () => {
    const terms = ingredients.value.split(',').map(term => term.trim()).filter(Boolean);
    if (!terms.some(term => term.toLowerCase() === button.dataset.ingredient)) {
      const nextValue = [...terms, button.dataset.ingredient].join(', ');
      if (nextValue.length <= ingredients.maxLength) ingredients.value = nextValue;
    }
    ingredients.focus();
  });
}

renderCards();
