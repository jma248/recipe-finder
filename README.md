# SOFRAH by Jana · Recipe Finder

SDET 103 Final Project · Developed by **Jana Abo Shoueeb**

- **Live application:** [https://recipe-finder-7e6w.vercel.app](https://recipe-finder-7e6w.vercel.app)
- **GitHub repository:** [https://github.com/jma248/recipe-finder](https://github.com/jma248/recipe-finder)
- **Testing documentation:** [TESTING.md](TESTING.md)

SOFRAH by Jana helps people decide what to cook with ingredients they already have. It is designed for college students, busy people and beginners who want simple recipes with clear instructions.

## Application features

- Choose a photo under **Browse by Meal** on the homepage or browse 51 recipes across Breakfast, Lunch, Dinner, Snacks, Desserts and Drinks.
- Explore and Favorites keep Food, Desserts and Drinks in separate sections. Use the count links to jump between groups. Sorting applies within each section.
- Enter ingredients or choose ingredient suggestions on the homepage.
- See which ingredients are missing and how closely each recipe matches.
- Open a recipe to view its photo, cooking time, serving size, ingredient quantities and step-by-step instructions.
- Adjust servings from 1 to 12. Ingredient amounts scale with the serving count, including fractions. The written steps keep the original batch quantities.
- Check off ingredients and instructions. Serving choices and checkmarks last while you switch recipes on the same page and reset on reload.
- Save favorites, rate recipes from 1 to 5 and write or edit personal reviews.
- Use the site on phones and laptops. The homepage includes scroll-based cooking animations and supports reduced motion.

## Advanced features

### Shawarma opening

Scroll to carve from alternating angles and guide one slice of lamb onto spinning flatbread. Onion rings, herbs and seasoning tumble onto the bread. The bread rebounds on impact. A wooden spoon drizzles pepper-flecked garlic sauce over the lamb and bread before the near rim curls over the filling, starting on the right. The roll plays automatically for about 2.35 seconds after the pour finishes. The animation uses the original pita texture and the assembled filling throughout the roll and landing. A final drizzle coats the bread on the bronze-rimmed plate. Scroll up to reverse the sequence. A gold streak circles the cut, roll and landing as you scroll. The page stays in place until you scroll. **Find My Recipe** jumps directly to the kitchen.

The opening combines generated photographic layers, Canvas and a rotating WebGL surface. Small screens and coarse pointers use smaller images and a lower-resolution rotating spit. Browsers without WebGL use a lighter photo effect. Reduced motion skips the sequence and loads a static hero.

### Optional sound

Use the speaker button in the homepage navigation to enable or mute sound. No audio loads until you enable it. The original synthesized oud score softens for carving, tossing, wrapping and pouring. The final serving triggers a musical crescendo. Leaving the story or hiding the tab pauses playback. Reduced motion keeps the still opening silent. See [audio credits and license](public/audio/README.md).

### Virtual pantry and Surprise Me

Open **Choose from my kitchen** on Home or Explore. Switch between **Fridge** and **Pantry**. Select a photographed ingredient to add it, then select it again to remove it. The 18 shelf items, search field and removable tags share one basket. Keyboard users can move between buttons with Tab and toggle them with Space or Enter.

**Surprise Me** opens a random recipe. An empty basket uses the full collection. With ingredients, it uses matching recipes and any selected time, meal and cuisine filters. A match can still need additional ingredients.

### Search and Filter

Enter ingredients separated by commas, such as `eggs, milk, flour`, and select **Find Recipes**. The server recognizes common alternatives such as `egg` and `eggs`. It returns recipes that match at least one ingredient and ranks them by the percentage of required ingredients available. Faster recipes appear first when percentages are equal.

Select a tag to remove that ingredient or **Clear All** to empty the ingredient field. On Explore, these controls refresh the results and keep the selected filters. An explicit empty search shows an error. Both pages and the API check the 20-name and 200-character limits.

On the Explore page, filter by cuisine, meal type and a maximum cooking time of 15, 25 or 35 minutes. Choose **Best Match**, **Fastest Cooking Time** or **Alphabetical Order**. Sorting runs in the browser after filtering. If there are no matches, try a suggested ingredient or follow the link to reset the search. Select **Explore** to browse all recipes without entering ingredients.

### Cuisines of the World

Start with the featured Egyptian collection on Home or choose another cuisine on Explore. Each dish has one browsing category. The categories reflect culinary inspiration, including regional variations.

### Substitutions and cooking mode

Open **Halal Garlic Butter Steak** to watch the steak separate into slices and land on a plate with garlic butter. **Fluffy Pancakes** keeps the original milk, egg and whisk animation. Pause, drag the slider or replay it. Reduced motion keeps the recipe photos instead.

**What Can I Use Instead?** shows curated alternatives with quantities and flavor or texture notes. In search results, it appears only when a missing ingredient has an alternative for that dish. When browsing without ingredients, it shows all available alternatives for that recipe. Changing servings updates quantities. Check ingredient labels and allergy information independently.

Use **Start Cooking** to see one instruction at a time. **Next** marks a step complete. **Previous** revisits an earlier step. Optional timers show an on-page reminder and stop when you leave the step or close the dialog. For a time range, the reminder uses the earliest suggested check. **Finish** opens the completion screen. **Back to recipe** restores the original instructions, checklist and review form.

Try `eggplant` to find Msa3a with fries alongside fried, pickled, mashed and stuffed versions. You can also search for `n3n3` (mint), `sh3reya` (vermicelli) or `fool beans` (fava beans).

### Browser Storage

The browser saves favorites in `recipe-favorites` and ratings and reviews in `recipe-reviews` using `localStorage`. Favorite cards show your rating when available. Saved items remain after a page reload in the same browser profile on the same site. They do not sync across devices. Clearing site data removes them.

## Technologies

- **Frontend:** HTML, CSS, plain JavaScript, HTML Canvas, WebGL and the Web Storage API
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
| `/api/recipes` | Browse by cuisine | [GET /api/recipes?browse=1&cuisine=Egyptian](http://localhost:3000/api/recipes?browse=1&cuisine=Egyptian) |
| `/api/recipes/:id` | Get one recipe with quantities and instructions | [GET /api/recipes/pancakes](http://localhost:3000/api/recipes/pancakes) |
| `/api/hello` | Check that the server responds | [GET /api/hello](http://localhost:3000/api/hello) |

Use `browse=1` without `ingredients` to browse. For a search, supply up to 20 comma-separated ingredient names within 200 characters. The optional `time` filter accepts 1–999 minutes. The optional `meal` filter uses the exact category names listed above.

The optional `cuisine` parameter accepts Egyptian, Italian, American, Middle Eastern, French, Mediterranean or International. Use the spelling shown in the Explore menu.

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
│   ├── ingredients.js   Ingredient aliases shared with Express
│   ├── shelves.js       Fridge, pantry and basket controls
│   ├── substitutions.js Recipe-specific ingredient alternatives
│   ├── cook-mode.js     Step navigation and optional timers
│   ├── portions.js       Serving and fraction calculations
│   ├── sound.js          Scroll cues, fades and sound controls
│   ├── audio/            Original MP3s and license
│   ├── cooking.js        Scroll sequence and Canvas effects
│   ├── fire-effects.js   Knife, gold streaks, steam and sauce
│   ├── movie-player.js   Recipe playback controls
│   ├── steak.js          On-demand steak animation
│   ├── pancakes.js       On-demand Fluffy Pancakes animation
│   ├── spit.js           Optional WebGL rotisserie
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
