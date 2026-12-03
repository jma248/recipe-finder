module.exports = [
  {
    id: 'pancakes',
    name: 'Fluffy Pancakes',
    meal: 'Breakfast',
    minutes: 20,
    servings: 2,
    image: '/images/pancakes.jpg',
    ingredients: { flour: '1 cup', milk: '¾ cup', eggs: '1 large', sugar: '1 tablespoon', 'baking powder': '2 teaspoons', salt: '¼ teaspoon', butter: '2 tablespoons' },
    steps: [
      'Whisk the flour, sugar, baking powder, and salt together.',
      'Whisk the milk, egg, and melted butter in another bowl. Stir into the dry ingredients just until combined.',
      'Heat a lightly greased skillet over medium heat. Pour in ¼ cup of batter per pancake.',
      'Flip when bubbles form and the edges look set. Cook the other side until golden.'
    ]
  },
  {
    id: 'french-toast',
    image: '/images/french-toast.jpg',
    name: 'French Toast',
    meal: 'Breakfast',
    minutes: 15,
    servings: 2,
    ingredients: { bread: '4 slices', eggs: '2 large', milk: '¼ cup', cinnamon: '½ teaspoon', butter: '1 tablespoon' },
    steps: [
      'Whisk the eggs, milk, and cinnamon in a shallow bowl.',
      'Dip both sides of each slice of bread into the mixture.',
      'Melt butter in a skillet over medium heat. Cook the slices for 2–3 minutes per side until golden and set.'
    ]
  },
  {
    id: 'crepes',
    image: '/images/crepes.jpg',
    name: 'Classic Crepes',
    meal: 'Breakfast',
    minutes: 25,
    servings: 2,
    ingredients: { flour: '½ cup', milk: '¾ cup', eggs: '1 large', butter: '1 tablespoon', salt: '1 pinch' },
    steps: [
      'Whisk together the flour, milk, egg, melted butter, and salt until smooth.',
      'Heat a lightly greased nonstick skillet over medium heat. Swirl about ¼ cup of batter across the bottom.',
      'Flip when the edges lift easily. Cook the second side briefly and repeat with the remaining batter.'
    ]
  },
  {
    id: 'garlic-pasta',
    image: '/images/garlic-pasta.jpg',
    name: 'Garlic Butter Pasta',
    meal: 'Dinner',
    minutes: 20,
    servings: 2,
    ingredients: { pasta: '8 ounces', garlic: '3 cloves', butter: '3 tablespoons', parmesan: '¼ cup', salt: 'to taste' },
    steps: [
      'Cook the pasta according to the package directions. Save ½ cup of pasta water before draining.',
      'Melt the butter in a skillet over medium-low heat. Stir in minced garlic and cook until fragrant.',
      'Toss in the pasta and Parmesan. Add reserved pasta water a spoonful at a time until the sauce coats the pasta.'
    ]
  }
];
