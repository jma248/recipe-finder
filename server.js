const express = require('express');
const path = require('node:path');
const recipes = require('./recipes');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/hello', (request, response) => {
  response.json({ message: 'Hello from the server' });
});

const aliases = { egg: 'eggs', 'all purpose flour': 'flour', 'all-purpose flour': 'flour', spaghetti: 'pasta' };

app.get('/api/recipes', (request, response) => {
  const { ingredients, time, meal } = request.query;

  if (typeof ingredients !== 'string' || ingredients.length > 200) {
    return response.status(400).json({ error: 'Enter up to 200 characters of ingredients.' });
  }

  const terms = ingredients.toLowerCase().split(',').map(term => term.trim());
  if (terms.length > 20 || terms.some(term => !/^\p{L}[\p{L}\p{M} '-]*$/u.test(term))) {
    return response.status(400).json({ error: 'Enter up to 20 ingredient names separated by commas.' });
  }

  if ((time !== undefined && (typeof time !== 'string' || !/^\d{1,3}$/.test(time) || Number(time) < 1)) ||
      (meal !== undefined && !recipes.some(recipe => recipe.meal === meal))) {
    return response.status(400).json({ error: 'Choose a valid cooking time and meal type.' });
  }

  const pantry = new Set(terms.map(term => Object.hasOwn(aliases, term) ? aliases[term] : term));
  const results = recipes
    .filter(recipe => (!time || recipe.minutes <= Number(time)) && (!meal || recipe.meal === meal))
    .map(({ ingredients, steps, ...recipe }) => {
      const names = Object.keys(ingredients);
      const missing = names.filter(name => !pantry.has(name));
      return { ...recipe, missing, match: Math.round(100 * (names.length - missing.length) / names.length) };
    })
    .filter(recipe => recipe.match > 0)
    .sort((a, b) => b.match - a.match || a.minutes - b.minutes);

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
