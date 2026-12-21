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

const ingredientNames = {
  'sweet potato': ['sweet potatoes', 'sweet potatoe', 'بطاطا'],
  'phyllo dough': ['phyllo', 'filo', 'filo pastry', 'filo dough', 'golash', 'goulash', 'جلاش'],
  'kunafa dough': ['kunafa', 'knafeh', 'konafa', 'kataifi', 'shredded phyllo', 'كنافة'],
  'rose water': ['rosewater', 'ماء ورد'],
  walnuts: ['walnut', 'عين الجمل'],
  pistachios: ['pistachio', 'فستق'],
  semolina: ['fine semolina', 'سميد'],
  yeast: ['instant yeast', 'خميرة'],
  chicken: ['chicken thighs', 'chicken breast', 'halal chicken', 'فراخ', 'دجاج'],
  'chicken drumsticks': ['drumsticks', 'drumstick', 'chicken drumstick', 'chicken legs', 'دبابيس فراخ'],
  'chicken broth': ['chicken stock', 'مرقة فراخ'],
  'ground coriander': ['coriander powder', 'كزبرة ناشفة'],
  molokhia: ['molokheya', 'mulukhiyah', 'jute leaves', 'ملوخية'],
  steak: ['halal steak', 'sirloin', 'beef steak', 'ستيك'],
  'beef shank': ['cow leg', 'beef leg', 'beef shin', 'chunky meat', 'موزة بقري'],
  cream: ['heavy cream', 'whipping cream', 'heavy whipping cream', 'cooking cream'],
  'grape leaves': ['grape leaf', 'vine leaves', 'vine leaf', 'warak enab', 'ورق عنب'],
  eggs: ['egg'],
  flour: ['all purpose flour', 'plain flour'],
  pasta: ['spaghetti', 'penne', 'macaroni', 'fusilli', 'fettuccine', 'fettucine', 'macrona', 'macarona', 'مكرونة', 'معكرونة'],
  'ground beef': ['minced beef', 'beef mince', 'halal ground beef', 'لحمة مفرومة'],
  'bell pepper': ['bell peppers', 'green peppers', 'green bell peppers', 'green bell pepper', 'capsicum', 'فلفل رومي'],
  'vegetable broth': ['vegetable stock', 'veggie broth'],
  cilantro: ['fresh coriander', 'coriander leaves'],
  parmesan: ['parmesan cheese', 'grated parmesan', 'parmesan style cheese'],
  cheddar: ['cheddar cheese', 'cheddar slices'],
  bread: ['toast', 'sliced bread', 'bread slices', 'white bread', 'whole wheat bread'],
  oats: ['oat', 'rolled oats', 'oatmeal', 'old fashioned oats'],
  rice: ['cooked rice', 'white rice', 'brown rice', 'leftover rice', 'short grain rice', 'egyptian rice', 'أرز', 'رز'],
  garlic: ['garlic clove', 'garlic cloves', 'clove of garlic', 'cloves of garlic'],
  oil: ['olive oil', 'vegetable oil', 'canola oil', 'sunflower oil'],
  apple: ['apples'],
  banana: ['bananas', 'ripe bananas', 'ripe banana'],
  tomato: ['tomatoes', 'crushed tomatoes', 'canned tomatoes', 'tinned tomatoes'],
  potato: ['potatoes'],
  onion: ['onions'],
  cucumber: ['cucumbers'],
  carrot: ['carrots'],
  lemon: ['lemons', 'lemon juice'],
  lime: ['limes', 'lime juice'],
  peas: ['pea', 'green peas', 'frozen peas'],
  corn: ['sweetcorn', 'sweet corn', 'frozen corn', 'corn kernels'],
  chickpeas: ['chickpea', 'garbanzo beans', 'garbanzo bean', 'canned chickpeas'],
  'black beans': ['black bean', 'canned black beans'],
  'red lentils': ['red lentil', 'split red lentils', 'masoor dal'],
  yogurt: ['yoghurt', 'plain yogurt', 'plain yoghurt', 'greek yogurt', 'greek yoghurt'],
  tuna: ['canned tuna', 'tinned tuna', 'tuna fish'],
  'popcorn kernels': ['popcorn', 'popcorn kernel', 'popping corn'],
  'cocoa powder': ['cocoa', 'unsweetened cocoa powder'],
  cornstarch: ['corn starch', 'cornflour'],
  cinnamon: ['ground cinnamon'],
  sugar: ['white sugar', 'granulated sugar'],
  butter: ['salted butter', 'unsalted butter'],
  milk: ['whole milk', 'skim milk', 'low fat milk']
};

const aliases = new Map(Object.entries(ingredientNames).flatMap(([name, variants]) =>
  variants.map(variant => [variant, name])
));

function normalizeIngredient(term) {
  const name = term.replace(/[ -]+/g, ' ').trim();
  return aliases.get(name) ?? name;
}

app.get('/api/recipes', (request, response) => {
  const { ingredients, time, meal, browse } = request.query;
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

  const results = recipes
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
