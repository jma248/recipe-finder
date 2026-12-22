const express = require('express');
const path = require('node:path');
const recipes = require('./recipes');

const ingredientError = require('./public/validation');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/hello', (request, response) => {
  response.json({ message: 'Hello from the server' });
});

const normalizeIngredient = require('./public/ingredients');

app.get('/api/recipes', (request, response) => {
  const { ingredients, time, meal, cuisine, browse } = request.query;
  const browsing = browse === '1' && ingredients === undefined;
  let pantry;

  if (!browsing) {
    const error = ingredientError(ingredients);
    if (error) return response.status(400).json({ error });
    const terms = ingredients.toLowerCase().split(/[,،]/).map(term => term.trim());
    pantry = new Set(terms.map(normalizeIngredient));
  }

  if ((time !== undefined && (typeof time !== 'string' || !/^\d{1,3}$/.test(time) || Number(time) < 1)) ||
      (meal !== undefined && !recipes.some(recipe => recipe.meal === meal))) {
    return response.status(400).json({ error: 'Choose a valid cooking time and meal type.' });
  }

  if (cuisine !== undefined && !recipes.some(recipe => recipe.cuisine === cuisine)) {
    return response.status(400).json({ error: 'Choose a valid cuisine.' });
  }

  const results = recipes
    .filter(recipe => !cuisine || recipe.cuisine === cuisine)
    .filter(recipe => (!time || recipe.minutes <= Number(time)) && (!meal || recipe.meal === meal))
    .map(({ ingredients, steps, ...recipe }) => {
      if (!pantry) return recipe;
      const names = Object.keys(ingredients);
      const missing = names.filter(name => !pantry.has(name));
      return { ...recipe, missing, match: Math.round(100 * (names.length - missing.length) / names.length) };
    })
    .filter(recipe => !pantry || recipe.match > 0)
    .sort((a, b) => (b.match ?? 0) - (a.match ?? 0) || a.minutes - b.minutes);

  response.json({ recipes: results });
});

app.get('/api/recipes/:id', (request, response) => {
  const recipe = recipes.find(recipe => recipe.id === request.params.id);
  if (!recipe) {
    return response.status(404).json({ error: 'Recipe not found.' });
  }
  response.json(recipe);
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

module.exports = app;
