// Each replacement uses the original amount. Limit it to dishes where that ratio works.
const swaps = [
  ['milk', 'unsweetened oat milk', 'The result may be slightly sweeter and less rich.', 'pancakes french-toast crepes banana-oats mug-cake rice-pudding sponge-cake'],
  ['milk', 'unsweetened soy milk', 'Expect a mild bean flavor. Keep stirring as the pudding thickens.', 'mahalabia sweet-potato-mahalabia chocolate-pudding'],
  ['butter', 'neutral cooking oil', 'The flavor will be lighter. Use the oil in place of melted butter.', 'pancakes crepes french-toast egg-toast garlic-pasta grilled-cheese molokhia'],
  ['sugar', 'light brown sugar', 'Expect a darker color and a caramel note.', 'pancakes baked-apples mug-cake rice-pudding chocolate-pudding'],
  ['cinnamon', 'ground cardamom', 'The flavor will be more floral and pronounced.', 'banana-oats oat-cookies banana-toast apple-dip mahalabia'],
  ['lemon', 'lime', 'Use its juice for a sharper citrus flavor.', 'chickpea-salad cucumber-dip tuna-sandwich chicken-rice warak-enab'],
  ['yogurt', 'sour cream', 'The mixture will be thicker and richer.', 'cucumber-dip tuna-sandwich chicken-rice'],
  ['peanut butter', 'almond butter', 'The spread will have a milder roasted flavor.', 'apple-dip banana-toast'],
  ['water', 'unsalted vegetable broth', 'The broth adds a deeper savory flavor.', 'tomato-soup lentil-soup chickpea-curry beef-shank chicken-rice'],
  ['vegetable broth', 'hot water', 'The rice will taste milder. Check seasoning after cooking.', 'mahshi warak-enab'],
  ['chicken broth', 'vegetable broth', 'The soup will taste lighter and more herbal.', 'molokhia'],
  ['oil', 'sunflower oil', 'A neutral flavor lets the seasoning stand out.', 'kofta popcorn fried-rice drumsticks-potatoes halal-steak roasted-chickpeas tomato-pasta'],
  ['peas', 'sweet corn', 'The rice will be sweeter with a firmer bite.', 'fried-rice'],
  ['corn', 'frozen peas', 'The bowl will be less sweet. Cook the peas through.', 'bean-rice'],
  ['black pepper', 'white pepper', 'The sauce will have a more earthy pepper flavor.', 'alfredo macarona-bechamel'],
  ['walnuts', 'chopped almonds', 'The filling will be firmer and crunchier.', 'golash qatayef'],
  ['pistachios', 'chopped walnuts', 'The topping will be darker and slightly bitter.', 'kunafa'],
  ['rose water', 'food-grade orange blossom water', 'The pudding will have a citrus aroma.', 'mahalabia']
];

function recipeSwaps(recipe, missing) {
  return swaps.filter(([ingredient, , , ids]) =>
    ids.split(' ').includes(recipe.id) && (!missing || missing.includes(ingredient)));
}

if (typeof module !== 'undefined') module.exports = recipeSwaps;
