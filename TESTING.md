# Recipe Finder test report

**Deployment** [Recipe Finder](https://recipe-finder-7e6w.vercel.app) · [Explore](https://recipe-finder-7e6w.vercel.app/recipes.html)

**35 passed · 0 failed · 2 pending** across 37 cases. The executed checks used the live deployment with 29 recipes.

## Express API

Append each path to the deployment URL. Send a GET request and inspect the HTTP status and JSON response in the browser Network panel. A rejection passes when the response matches the expected validation error.

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| API-01 | Browse API | GET `/api/recipes?browse=1` | 200 29 recipes | 200 29 results | Pass |
| API-02 | Ingredient search | GET `/api/recipes?ingredients=spaghetti` | 200 Only pasta recipes including garlic pasta | 200 4 results garlic-pasta 20 min Dinner 20%, tomato-pasta 25 min Dinner 20%, alfredo 20 min Dinner 17%, macarona-bechamel 75 min Dinner 11% | Pass |
| API-03 | Missing input | GET `/api/recipes` | 400 JSON validation error | 400 Enter up to 200 characters of ingredients. | Pass |
| API-04 | Empty input | GET `/api/recipes?ingredients=` | 400 JSON validation error | 400 Enter up to 20 ingredient names separated by commas. | Pass |
| API-05 | Spaces | GET `/api/recipes?ingredients=%20%20` | 400 JSON validation error | 400 Enter up to 20 ingredient names separated by commas. | Pass |
| API-06 | Malformed list | GET `/api/recipes?ingredients=egg,,milk` | 400 JSON validation error | 400 Enter up to 20 ingredient names separated by commas. | Pass |
| API-07 | Invalid characters | GET `/api/recipes?ingredients=123` | 400 JSON validation error | 400 Enter up to 20 ingredient names separated by commas. | Pass |
| API-08 | Oversized input | GET `/api/recipes?ingredients=` followed by 201 lowercase a characters | 400 JSON validation error | 400 Enter up to 200 characters of ingredients. | Pass |
| API-09 | Too many names | GET `/api/recipes?ingredients=` followed by 21 copies of egg separated by commas | 400 JSON validation error | 400 Enter up to 20 ingredient names separated by commas. | Pass |
| API-10 | Invalid time | GET `/api/recipes?browse=1&time=0` | 400 JSON validation error | 400 Choose a valid cooking time and meal type. | Pass |
| API-11 | Invalid meal | GET `/api/recipes?browse=1&meal=Brunch` | 400 JSON validation error | 400 Choose a valid cooking time and meal type. | Pass |
| API-12 | Combined filters | GET `/api/recipes?ingredients=egg&meal=Breakfast&time=15` | 200 Only breakfasts up to 15 minutes containing eggs | 200 2 results egg-toast 10 min Breakfast 25%, french-toast 15 min Breakfast 20% | Pass |
| API-13 | Recipe detail API | GET `/api/recipes/pancakes` | 200 Fluffy Pancakes with seven ingredients and four steps | 200 Fluffy Pancakes, 7 ingredients, 4 steps | Pass |
| API-14 | Unknown ID | GET `/api/recipes/unknown` | 404 Recipe not found error | 404 Recipe not found. | Pass |

## Forms, navigation and browser storage

Run these cases in order in a fresh browser profile. Use the same tab and keep local storage enabled. The recorded run used Chrome with mobile emulation at 390 × 844 CSS pixels. Home is `/` and Explore is `/recipes.html`. Favorites is a Home section and recipe details open in a dialog. The phone layout checks measure horizontal overflow and navigation visibility.

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| UI-01 | Home on phone | Open Home at 390 × 844. Check page width and navigation. | No horizontal overflow and visible Explore link | 390 px wide with Explore visible | Pass |
| UI-02 | Home validation | Submit an empty field with Find Recipes. | Show an ingredient error | Enter at least one ingredient to find recipes. | Pass |
| UI-03 | Home validation | Submit three spaces with Find Recipes. | Show an ingredient error | Enter at least one ingredient to find recipes. | Pass |
| UI-04 | Home valid search | Choose Eggs and press Find Recipes. | Explore opens with eggs and results | https://recipe-finder-7e6w.vercel.app/recipes.html?ingredients=eggs 5 recipes found | Pass |
| UI-05 | Explore navigation | Click Explore after a search. | All 29 recipes appear | 29 recipes found | Pass |
| UI-06 | Explore on phone | Open Explore at 390 × 844. Check page width and navigation. | No horizontal overflow and visible Explore link | 390 px wide with Explore visible | Pass |
| UI-07 | Explore validation | Submit an empty field with Find Recipes. | Show an ingredient error | Enter at least one ingredient to find recipes. | Pass |
| UI-08 | Explore validation | Submit three spaces with Find Recipes. | Show an ingredient error | Enter at least one ingredient to find recipes. | Pass |
| UI-09 | Explore malformed | Submit `egg,,milk`. | Comma-separated names error | Enter up to 20 ingredient names separated by commas. | Pass |
| UI-10 | Explore valid | Submit banana. | Banana toast appears | 3 recipes found, banana toast visible | Pass |
| UI-11 | Meal filter and edited input | Replace banana with egg without submitting. Select Breakfast. | Four egg breakfasts | 10 min · Breakfast, 15 min · Breakfast, 25 min · Breakfast, 20 min · Breakfast | Pass |
| UI-12 | Time filter | Keep egg and Breakfast. Select 15 minutes or less. | Two breakfasts at or below 15 minutes | 10 min · Breakfast, 15 min · Breakfast | Pass |
| UI-13 | Match and missing items | Reopen Explore. Submit flour, milk, eggs. Inspect Fluffy Pancakes. | 43% match. Missing sugar, baking powder, salt and butter. | Fluffy Pancakes 20 min · Breakfast 43% ingredient match Missing: sugar, baking powder, salt, butter ♡ | Pass |
| UI-14 | Favorite | Tap the heart on Fluffy Pancakes. | Heart pressed | aria-pressed=true | Pass |
| UI-15 | Detail on phone | Open Fluffy Pancakes. Count ingredients and steps and check dialog width. | 7 ingredients, 4 steps, no horizontal overflow | 7 ingredients, 4 steps, scroll/client widths 350/350 | Pass |
| UI-16 | Required rating | Enter Good but leave the rating unset. Press Save Review. | Required rating blocks save | Browser flagged the missing rating. No save confirmation appeared. | Pass |
| UI-17 | Review length | Paste 501 lowercase a characters into Review. | At most 500 accepted | 500 characters | Pass |
| UI-18 | Valid review | Choose 4 out of 5, enter Good and save. | Save confirmation | Review saved on this device. | Pass |
| UI-19 | Favorite persistence | Open Favorites and reload. | Fluffy Pancakes remains saved | Fluffy Pancakes | Pass |
| UI-20 | Review persistence | Reopen saved pancakes after reload. | 4 out of 5 and Good | 4 out of 5 and Good | Pass |
| UI-21 | Remove favorite | Remove pancakes with the heart and reload Home. | No saved recipes | You haven’t saved any recipes yet. | Pass |

## Manual phone checks

These require physical devices. Replace Pending with Pass or Fail after recording the device, browser and observed behavior.

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| PHONE-01 | iPhone with Safari | In portrait, scroll through Home, open Explore, search for eggs and open a recipe. Rotate to landscape and try the review controls. | Text stays readable, content fits and controls respond to touch in both orientations. | Not run on physical hardware. | Pending |
| PHONE-02 | Android phone with Chrome | In portrait, scroll through Home, open Explore, search for eggs and open a recipe. Rotate to landscape and try the review controls. | Text stays readable, content fits and controls respond to touch in both orientations. | Not run on physical hardware. | Pending |

## Failed tests, fixes and retesting

No failures were observed in the executed cases. No fixes or retests were required for this run. Keep the original result if a later run fails. Record the failure below, then repeat the same steps on the updated deployment and document the new outcome.

| Test ID | Failure and reproduction details | Fix and commit | Retest date and environment | Observed retest result | Retest status |
|---|---|---|---|---|---|
| — | — | — | — | — | — |
