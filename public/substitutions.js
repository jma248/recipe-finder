// Each replacement uses the original amount. Limit it to dishes where that ratio works.
const swaps = [
  ['milk', 'unsweetened oat milk', 'The result may be slightly sweeter and less rich.', 'pancakes french-toast crepes banana-oats mug-cake rice-pudding sponge-cake kahk mashed-potatoes vermicelli-milk om-ali sahlab'],
  ['milk', 'unsweetened soy milk', 'Expect a mild bean flavor. Keep stirring as the pudding thickens.', 'mahalabia sweet-potato-mahalabia'],
  ['butter', 'neutral cooking oil', 'The flavor will be lighter. Use the oil in place of melted butter.', 'pancakes crepes french-toast egg-toast garlic-pasta grilled-cheese molokhia'],
  ['sugar', 'light brown sugar', 'Expect a darker color and a caramel note.', 'pancakes mug-cake rice-pudding'],
  ['cinnamon', 'ground cardamom', 'The flavor will be more floral and pronounced.', 'banana-oats banana-toast mahalabia'],
  ['lemon', 'lime', 'Use its juice for a sharper citrus flavor.', 'salad cucumber-dip tuna-sandwich chicken-rice warak-enab crabs shrimp fried-eggplant pickled-eggplant baba-ghanoush foul fried-fish mint-lemonade shawarma'],
  ['yogurt', 'sour cream', 'The mixture will be thicker and richer.', 'cucumber-dip tuna-sandwich chicken-rice'],
  ['peanut butter', 'almond butter', 'The spread will have a milder roasted flavor.', 'banana-toast'],
  ['water', 'unsalted vegetable broth', 'The broth adds a deeper savory flavor.', 'beef-shank chicken-rice'],
  ['vegetable broth', 'hot water', 'The rice will taste milder. Check seasoning after cooking.', 'mahshi warak-enab eggplant-mahshi'],
  ['chicken broth', 'vegetable broth', 'The soup will taste lighter and more herbal.', 'molokhia'],
  ['oil', 'sunflower oil', 'A neutral flavor lets the seasoning stand out.', 'kofta popcorn drumsticks-potatoes halal-steak tomato-pasta pizza koshari falafel hawawshi msa3a'],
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
