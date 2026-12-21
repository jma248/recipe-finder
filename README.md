# Recipe Finder

SDET 103 Final Project · Developed by **Jana Abo Shoueeb**

- **Live application:** [https://recipe-finder-7e6w.vercel.app](https://recipe-finder-7e6w.vercel.app)
- **GitHub repository:** [https://github.com/jma248/recipe-finder](https://github.com/jma248/recipe-finder)
- **Testing documentation:** [TESTING.md](TESTING.md)

Recipe Finder helps people decide what to cook with ingredients they already have. It is designed for college students, busy people and beginners who want simple recipes with clear instructions.

## Application features

- Choose a photo under **Browse by Meal** on the homepage or browse 29 recipes across Breakfast, Lunch, Dinner, Snacks and Desserts.
- Enter ingredients or choose ingredient suggestions on the homepage.
- See which ingredients are missing and how closely each recipe matches.
- Open a recipe to view its photo, cooking time, serving size, ingredient quantities and step-by-step instructions.
- Adjust servings from 1 to 12. Ingredient amounts scale with the serving count, including fractions. The written steps keep the original batch quantities.
- Check off ingredients and instructions. Serving choices and checkmarks last while you switch recipes on the same page and reset on reload.
- Save favorites, rate recipes from 1 to 5 and write or edit personal reviews.
- Use the site on phones and laptops. The homepage includes scroll-based cooking animations and supports reduced motion.

## Advanced features

### Search and Filter

Enter ingredients separated by commas, such as `eggs, milk, flour`, and select **Find Recipes**. The server recognizes common alternatives such as `egg` and `eggs`. It returns recipes that match at least one ingredient and ranks them by the percentage of required ingredients available. Faster recipes appear first when percentages are equal.

Select a tag to remove that ingredient or **Clear All** to empty the ingredient field. On Explore, these controls refresh the results and keep the selected filters. An explicit empty search shows an error. Both pages and the API check the 20-name and 200-character limits.

On the Explore page, filter by meal type and a maximum cooking time of 15, 25 or 35 minutes. Choose **Best Match**, **Fastest Cooking Time** or **Alphabetical Order**. Sorting runs in the browser after filtering. If there are no matches, try a suggested ingredient or follow the link to reset the search. Select **Explore** to browse all recipes without entering ingredients.

### Browser Storage

The browser saves favorites in `recipe-favorites` and ratings and reviews in `recipe-reviews` using `localStorage`. Favorite cards show your rating when available. Saved items remain after a page reload in the same browser profile on the same site. They do not sync across devices. Clearing site data removes them.

## Technologies

- **Frontend:** HTML, CSS, plain JavaScript, HTML Canvas and the Web Storage API
- **Backend:** Node.js and Express 5
- **Recipe data:** A JavaScript array in `recipes.js`
- **Testing:** Node.js built-in test runner
- **Version control and hosting:** Git, GitHub and Vercel

## Install and run locally

Install Git and a current Node.js LTS release with npm. No database, API key or environment file is required.

1. Clone the repository and enter the project folder.

   ```sh
   git clone https://github.com/jma248/recipe-finder.git
   cd recipe-finder
   ```

2. Install the dependencies listed in the lockfile.

   ```sh
   npm ci
   ```

3. Start the Express server.

   ```sh
   npm start
   ```

4. Open [http://localhost:3000](http://localhost:3000). If you set the optional `PORT` environment variable, use that port instead.
5. Press **Ctrl+C** in the terminal to stop the server.

## Express API routes

All routes below use GET and return JSON. With the local server running, open any example link in a browser.

| Route | Purpose | Example request |
| --- | --- | --- |
| `/api/recipes` | Browse all recipes | [GET /api/recipes?browse=1](http://localhost:3000/api/recipes?browse=1) |
| `/api/recipes` | Search by ingredient and filter by time and meal | [GET /api/recipes?ingredients=eggs,milk&time=15&meal=Breakfast](http://localhost:3000/api/recipes?ingredients=eggs,milk&time=15&meal=Breakfast) |
| `/api/recipes/:id` | Get one recipe with quantities and instructions | [GET /api/recipes/pancakes](http://localhost:3000/api/recipes/pancakes) |
| `/api/hello` | Check that the server responds | [GET /api/hello](http://localhost:3000/api/hello) |

Use `browse=1` without `ingredients` to browse. For a search, supply up to 20 comma-separated ingredient names within 200 characters. The optional `time` filter accepts 1–999 minutes. The optional `meal` filter uses the exact category names listed above.

Invalid searches or filters return HTTP 400. A valid search with no matches returns HTTP 200 with an empty `recipes` array. An unknown recipe ID returns HTTP 404.

## Project folder structure

```text
recipe-finder/
├── server.js             Express entry point and API routes
├── recipes.js            Recipe collection
├── package.json          Dependencies and npm scripts
├── package-lock.json     Locked dependency versions
├── public/
│   ├── index.html        Homepage and favorites
│   ├── recipes.html      Explore page and search filters
│   ├── style.css         Layout and responsive styles
│   ├── app.js            Search, recipe details and browser storage
│   ├── mark.svg          Logo and favicon
│   ├── validation.js     Shared browser and Express ingredient checks
│   ├── portions.js       Serving and fraction calculations
│   ├── cooking.js        Homepage animations
│   └── images/           Recipe photos and animation assets
├── test/
│   └── recipes.test.js   Automated tests
├── .gitignore            Files excluded from Git
├── AGENTS.md             Project proposal and development rules
├── README.md             Project overview and setup
└── TESTING.md            Test cases and results
```

## Testing

After installing dependencies, run the following command from the project folder.

```sh
npm test
```

The tests start a temporary server and check the API, input validation, recipe data, serving calculations and public assets. See [TESTING.md](TESTING.md) for browser checks, expected and actual results, pending device tests and the retesting log.
