const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const recipes = require('../recipes');

let server, base;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await require('node:events').once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
});
after(() => server.close());

test('homepage, Explore and browser assets load from the public root', async () => {
  for (const [path, type] of [
    ['/', 'text/html'], ['/recipes.html', 'text/html'], ['/style.css', 'text/css'],
    ['/app.js', 'javascript'], ['/cooking.js', 'javascript'],
    ['/spit.js', 'javascript'], ['/fire-effects.js', 'javascript'],
    ['/pancakes.js', 'javascript'], ['/movie-player.js', 'javascript'], ['/steak.js', 'javascript'],
    ['/images/cooking/kitchen-backdrop.jpg', 'image/jpeg'],
    ...['falling-ingredients', 'ingredient-states', 'empty-pitcher']
      .map(name => ['/images/cooking/' + name + '.webp', 'image/webp']),
    ...['sirloin', 'grill', 'feast', 'feast-small', 'whole-steak', 'flatbread', 'flatbread-small', 'carving', 'fire', 'roast', 'roast-small', 'rolled', 'rolled-small', 'drenched', 'drenched-small', 'pita', 'pita-small', 'ceramic', 'ceramic-small', 'rings', 'rings-small', 'steel', 'steel-small', 'spoon', 'spoon-small', 'garlic-wrap', 'garlic-wrap-small', 'garlic-drizzle', 'garlic-drizzle-small', 'herbs', 'herbs-small', 'parts', 'finish', 'atmos', 'parts-small', 'finish-small', 'atmos-small']
      .map(name => ['/images/cooking/' + name + '.webp', 'image/webp'])
  ]) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    assert.ok(response.headers.get('content-type').includes(type), path);
    assert.ok((await response.arrayBuffer()).byteLength > 0, path);
  }
});

async function search(params) {
  const response = await fetch(base + '/api/recipes?' + new URLSearchParams(params));
  assert.equal(response.status, 200);
  return (await response.json()).recipes;
}

test('51 distinct recipes across six categories', async () => {
  const all = await search({ browse: 1 });
  assert.equal(all.length, 51);
  assert.equal(new Set(all.map(r => r.id)).size, 51);
  const counts = { Breakfast: 7, Lunch: 6, Dinner: 19, Snacks: 6, Desserts: 11, Drinks: 2 };
  for (const [meal, count] of Object.entries(counts)) {
    const group = await search({ browse: 1, meal });
    assert.equal(group.length, count);
    assert.ok(group.every(r => r.meal === meal));
  }
});

test('details, photos, full and partial matches for every recipe', async () => {
  for (const recipe of recipes) {
    const { id, ingredients, steps, minutes, servings, image } = recipe;
    assert.deepEqual(await (await fetch(base + '/api/recipes/' + id)).json(), recipe);
    assert.ok(minutes > 0 && servings > 0 && steps.length >= 2);
    assert.ok(Object.values(ingredients).every(Boolean));
    const photo = await fetch(base + image);
    assert.equal(photo.headers.get('content-type'), 'image/jpeg');
    assert.ok((await photo.arrayBuffer()).byteLength > 1000);
    const names = Object.keys(ingredients);
    for (const count of [1, names.length]) {
      const results = await search({ ingredients: names.slice(0, count).join(',') });
      const match = results.find(r => r.id === id);
      assert.equal(match.match, Math.round(100 * count / names.length), id);
      assert.deepEqual(match.missing, names.slice(count), id);
    }
  }
});

test('aliases, duplicates and combined filters', async () => {
  const results = await search({ ingredients: 'onions, onion, cucumbers, tomatoes, lemons, olive oil, salt', meal: 'Lunch', time: 10 });
  assert.equal(results[0].id, 'salad');
  assert.equal(results[0].match, 100);
  assert.ok(results.every(r => r.minutes <= 10 && r.meal === 'Lunch'));
  const pasta = await search({ ingredients: 'spaghetti, garlic cloves, butter, Parmesan cheese, salt' });
  assert.equal(pasta[0].match, 100);
  assert.equal(pasta[0].id, 'garlic-pasta');
});

test('invalid inputs and missing details', async () => {
  for (const query of ['', 'ingredients=', 'ingredients=egg,,milk', 'ingredients=123',
    'ingredients=' + 'a'.repeat(201), 'ingredients=' + 'a,'.repeat(20) + 'a',
    'browse=1&time=0', 'browse=1&meal=Unknown']) {
    assert.equal((await fetch(base + '/api/recipes?' + query)).status, 400);
  }
  assert.equal((await fetch(base + '/api/recipes/unknown')).status, 404);
});

test('Egyptian dinner ingredients match English and Arabic variants', async () => {
  for (const [id, terms] of [
    ['mahshi', ['green bell peppers, Egyptian rice', 'فلفل رومي، رز']],
    ['macarona-bechamel', ['macrona, minced beef', 'مكرونة، لحمة مفرومة']]
  ]) {
    for (const ingredients of terms) {
      const results = await search({ ingredients, meal: 'Dinner' });
      assert.equal(results[0].id, id);
      assert.equal(results[0].missing.length, Object.keys(recipes.find(r => r.id === id).ingredients).length - 2);
    }
  }
});

test('ingredient validation accepts boundaries and rejects incomplete names', async () => {
  const validate = require('../public/validation');
  for (const good of ['a'.repeat(200), Array(20).fill('egg').join(','), 'all-purpose flour, رز، milk']) {
    assert.equal(validate(good), '');
  }
  for (const bad of ['  ', 'egg-', 'milk,,egg', 'rice،', 'egg--milk', 'a'.repeat(201)]) {
    assert.ok(validate(bad));
    assert.equal((await fetch(base + '/api/recipes?' + new URLSearchParams({ ingredients: bad }))).status, 400);
  }
});

test('servings preserve units, mixed numbers, package sizes and free text', () => {
  const scale = require('../public/portions');
  assert.equal(scale('¾ cup', 2, 1), '3/8 cup');
  assert.equal(scale('1½ cups', 3, 4), '2 cups');
  assert.equal(scale('1 can (15 oz)', 2, 4), '2 cans (15 oz)');
  assert.equal(scale('¼ teaspoon', 3, 1), '1/12 teaspoon');
  assert.equal(scale('1 pinch', 2, 4), '2 pinches');
  assert.equal(scale('to taste', 2, 4), 'to taste');
  for (const recipe of recipes) {
    for (const amount of Object.values(recipe.ingredients)) {
      assert.equal(scale(amount, recipe.servings, recipe.servings), amount);
      if (amount !== 'to taste') assert.notEqual(scale(amount, recipe.servings, 12), amount);
    }
  }
});

test('new dinner and dessert aliases match the expected dishes', async () => {
  for (const [ingredients, id] of [
    ['cow leg', 'beef-shank'], ['ملوخية', 'molokhia'], ['drumsticks', 'drumsticks-potatoes'],
    ['sweet potatoe', 'sweet-potato-mahalabia'], ['كنافة', 'kunafa'], ['filo', 'golash']
  ]) {
    assert.ok((await search({ ingredients })).some(recipe => recipe.id === id), ingredients);
  }
});

test('curated substitutions are scoped to recipe ingredients and missing items', () => {
  const options = require('../public/substitutions');
  for (const recipe of recipes) {
    assert.ok(options(recipe).length, recipe.id);
    assert.deepEqual(options(recipe, []), []);
    for (const [key] of options(recipe)) {
      assert.ok(Object.hasOwn(recipe.ingredients, key));
      assert.equal(options(recipe, [key]).length, 1);
    }
  }
});

test('cuisines apply to browsing and combined searches', async () => {
  for (const cuisine of new Set(recipes.map(recipe => recipe.cuisine))) {
    assert.ok(cuisine);
    const items = await search({ browse: 1, cuisine });
    assert.equal(items.length, recipes.filter(r => r.cuisine === cuisine).length);
    assert.ok(items.every(r => r.cuisine === cuisine));
  }
  const matches = await search({ ingredients: 'garlic', meal: 'Dinner', time: 25, cuisine: 'Egyptian' });
  assert.deepEqual(matches.map(r => r.id), ['molokhia']);
  assert.equal((await fetch(base + '/api/recipes?browse=1&cuisine=unknown')).status, 400);
});

test('cooking reminders recognize durations and skip pasta time offsets', () => {
  const timers = require('../public/cook-mode');
  assert.deepEqual(timers('Simmer for 5–8 minutes and stir for 30 seconds.'), [300, 30]);
  assert.deepEqual(timers('Boil for 2 minutes less than directed.'), []);
  assert.deepEqual(timers('Cook to 165°F.'), []);
});

test('new ingredients, drinks and retired dishes', async () => {
  for (const [ingredients, ids] of [
    ['aubergines', ['baba-ghanoush', 'eggplant-mahshi', 'fried-eggplant', 'msa3a', 'pickled-eggplant']],
    ['n3n3', ['mint-lemonade']], ['SH3REYA', ['vermicelli-milk']],
    ['fool beans', ['falafel', 'foul']], ['crabs', ['crabs']], ['prawns', ['shrimp']]
  ]) {
    assert.deepEqual((await search({ ingredients })).map(r => r.id).sort(), ids);
  }
  assert.deepEqual((await search({ meal: 'Drinks', ingredients: 'milk' })).map(r => r.id), ['sahlab']);
  for (const id of ['chickpea-salad', 'tomato-soup', 'bean-rice', 'lentil-soup', 'chickpea-curry',
    'fried-rice', 'apple-dip', 'roasted-chickpeas', 'baked-apples', 'oat-cookies', 'chocolate-pudding']) {
    assert.equal((await fetch(base + '/api/recipes/' + id)).status, 404);
  }
});
