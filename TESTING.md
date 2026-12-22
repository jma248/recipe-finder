# Recipe Finder test report

**Deployment** [Recipe Finder](https://recipe-finder-7e6w.vercel.app) · [Explore](https://recipe-finder-7e6w.vercel.app/recipes.html)

The current catalog has 51 recipes. See [current menu checks](#current-menu-checks) for the latest results. Older tables preserve their original results.

Previous deployment report before the interface updates — **35 passed · 0 failed · 2 pending** across 37 cases. The executed checks used the live deployment with 29 recipes. See [local results and release checks](#local-results-and-release-checks) for the current version.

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

The original deployment run recorded no failures. The table also tracks later local regressions. Keep the original result if a later run fails. Record the failure below, then repeat the same steps on the updated deployment and document the new outcome.

| Test ID | Failure and reproduction details | Fix and commit | Retest date and environment | Observed retest result | Retest status |
|---|---|---|---|---|---|
| COOK-03 | A relative timing instruction offered an incorrect two-minute timer. | Added a word boundary before checking for “less” in b1dc99a. | 2026-12-21, local Node.js | The relative offset returned no timer and all 12 tests passed. | Pass |

## Local results and release checks

The earlier API and browser tables describe the previous deployment. The following checks used a local Express server, Node.js and isolated Chrome sessions. Browser automation used viewport sizes in CSS pixels. These results do not confirm the new production build.

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| LOCAL-01 | Regression suite | Run `npm test` in the project root. | All route, recipe, validation, asset and quantity tests pass. | 8 of 8 passed. | Pass |
| LOCAL-02 | Layout and images | Open Home and Explore at 320, 390, 768 and 1366 px. Compare document and viewport widths. Decode the images, including lazy images. | No horizontal overflow or broken images. | Widths matched at all four sizes. Images decoded without errors. | Pass |
| LOCAL-03 | Meal links | Open each homepage category in menu order. | Each opens the matching meal on Explore. | Breakfast 5, Lunch 5, Dinner 9, Snacks 5, Desserts 5. | Pass |
| LOCAL-04 | Invalid searches | On both pages press Enter with blank input, spaces, egg,,milk, egg-, 201 letters and 21 names. | An inline error appears for each invalid search. | Both forms showed an error for every case. | Pass |
| LOCAL-05 | Keyboard tags | On both pages enter eggs,milk. Press Enter on Remove milk, then click Clear All. | Only eggs remain, then the field empties. | Both fields followed this sequence. Explore returned to 29 cards. | Pass |
| LOCAL-06 | Sorting and filters | Search banana, edit to egg, select Breakfast and 15 minutes, then alphabetical order. Reload and switch to fastest. | Two recipes remain. The saved sort and the updated ingredients apply. | French Toast led alphabetically. Sort survived reload. Scrambled Egg Toast led by time. | Pass |
| LOCAL-07 | Empty results and match | Search dragonfruit, follow the recovery link and search egg,milk,flour. | Recovery restores browsing and best match ranks the results. | 0 results, then 29 cards, then a leading 60% match. | Pass |
| LOCAL-08 | Serving controls and checklists | Search flour. Open pancakes with Enter. Set servings to 1, check an ingredient and a step with Space, change to 4, close with Escape and reopen. | Milk scales, stays marked missing and progress is retained. | Milk changed from 3/8 cup to 1 1/2 cups. Two checks and four servings remained. | Pass |
| LOCAL-09 | Favorites and reviews | Save each recipe and submit a rating and review. Open Favorites and verify each saved review, then remove all favorites. | All 29 recipes retain their values and can be removed. | All 29 ratings and reviews matched. No cards remained after removal. | Pass |
| LOCAL-10 | Scrolling and reduced motion | Scroll through three scenes at 390 and 1366 px. Observe canvas sizes and layout shifts. Enable reduced motion. | Canvases render without unexpected shifts and reduced motion disables animation. | All canvases initialized. Chrome reported no unexpected shifts in these runs. The animated class was removed. | Pass |
| LOCAL-11 | Contrast samples | Calculate relative luminance ratios for ink on paper, wine on card, button text on wine and muted text on paper. | Each pair reaches at least 4.5 to 1. | Ratios were 15.13, 8.32, 9.95 and 6.44 to 1. | Pass |

The first image check waited on offscreen lazy images. The repeat check explicitly loaded those images before decoding them. No application change was needed for that test.

### Production checks after the GitHub deployment

Open the [live application](https://recipe-finder-7e6w.vercel.app) in a fresh browser profile once Vercel shows the latest main commit as Ready. Record the commit and browser when updating results.

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| LIVE-01 | Branding and assets | Hard refresh both pages. Check the favicon, header, footer links, category photos and all three cooking scenes with DevTools open. | Correct branding, working links and no failed requests or console errors. | Awaiting deployment verification. | Pending |
| LIVE-02 | Search and API | Repeat LOCAL-03 through LOCAL-07 and the API table on the live URL. | Same counts, ordering, validation and HTTP statuses as local checks. | Awaiting deployment verification. | Pending |
| LIVE-03 | Cooking and storage | Repeat LOCAL-08. Save pancakes, rate and review them, reload Home and open the saved card. | Scaled amounts and checkboxes work. Rating and review persist after reload. Cooking progress resets. | Awaiting deployment verification. | Pending |
| LIVE-04 | Phone and keyboard access | Repeat PHONE-01 and PHONE-02. Tab through tags, filters, dialog and footer. Test reduced motion. | Visible focus, readable content, no overflow and static scenes with reduced motion. | Awaiting deployment verification. | Pending |

## Catalog expansion

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| CAT-01 | Local API and scaling | Run `npm test` and inspect category and ingredient checks. | 41 unique recipes, 15 dinners and 11 desserts. All recipe images and serving calculations pass. | 9 tests passed, including new English and Arabic aliases. | Pass |
| CAT-02 | Local Chrome | Open all 41 dishes on Explore, save favorites and submit ratings and reviews. Reopen each from Favorites and remove it. | Photos decode, steps match and saved values persist. | 41 dishes passed on Explore and Favorites. No saved cards remained after removal. | Pass |
| CAT-03 | Vercel catalog | Open Explore and filter by Dinner and Desserts. Check each new photo and recipe. | 41 total, 15 dinners and 11 desserts, including all 12 additions. | Not verified on Vercel. | Pending |

## Interactive kitchen release

The following results cover the local 41-recipe application. Node.js ran the automated suite. Chrome used a temporary browser profile. The browser cases can also be repeated manually. Earlier deployment results refer to earlier versions.

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| PICK-01 | Surprise Me | On each page, press Enter on Surprise Me with no ingredients. Repeat with molokhia, dragonfruit and egg,,milk. | Open a recipe for an empty basket, select the matching dish for molokhia and show errors for the other two inputs. | Both pages opened a catalog recipe, then Egyptian Molokhia. The last two requests showed errors without opening a dialog. | Pass |
| SHELF-01 | Kitchen basket | At 320, 390 and 1366 px, type egg. Toggle Eggs off using Space. Select Milk, switch to Pantry and select Rice. Remove Milk using its tag. Submit, open shelves on Explore, add Milk and clear all. | Controls stay synchronized and Explore updates the search. | Egg alias selected Eggs. Basket showed milk and rice, then rice alone. Rice pudding appeared, adding milk changed the URL and Clear All restored 41 cards. | Pass |
| SWAP-01 | Missing ingredients | Search flour, eggs, butter. Open pancakes, expand substitutions and change servings to one. | Offer a milk substitute and omit butter. Halve the replacement amount. | Oat milk changed from ¾ cup to 3/8 cup. No butter alternative was offered. | Pass |
| WORLD-01 | Cuisine filters | At 320 and 1366 px open the Egyptian feature. Enter garlic and select Dinner and 25 minutes. Switch to Italian and press Surprise Me. | Filters apply together and the selection respects cuisine. | Nine Egyptian dishes narrowed to Molokhia. Two Italian matches appeared and the selected detail showed Italian. | Pass |
| COOK-01 | Cooking mode | At 320 px open each of 41 recipes. Start Cooking, compare every instruction to its source, advance and finish. | Correct step order, no horizontal dialog overflow and a completion message. | Each step matched and fit. All 41 reached “Your meal is ready!” | Pass |
| COOK-02 | Timer and return | On banana oatmeal type a review draft, start cooking, check one ingredient, advance, start and cancel the timer. Restart, wait for expiry, go back one step, finish and return to the recipe. | Timer can be canceled, expiry gives a reminder and input survives. | Timer showed 5:00. Cancel removed it. Advancing the test clock by 301 seconds triggered the reminder. Three steps, one ingredient and the draft were retained. | Pass |
| COOK-03 | Duration detection | Run the Node test for a time range, seconds, temperature and “2 minutes less than directed”. | Detect only actual durations. | After the fix, 300 and 30 seconds were recognized. The offset and temperature produced no timer. | Pass |
| REG-01 | Integrated regression | Run the Node suite. Open both pages at 320, 390, 768 and 1366 px, check image decoding, animation and reduced motion, then save and reopen all favorites and reviews. | No broken assets, console errors or horizontal overflow. Saved data remains available. | 12 Node tests passed. Chrome checks passed at all four widths. All 41 reviews and ratings matched. | Pass |
| LIVE-05 | Updated Vercel build | Confirm the latest main commit is Ready and repeat PICK-01, SHELF-01, SWAP-01, WORLD-01 and COOK-01 on the deployed URL. | Live assets, routes, filters and controls behave as in local tests. | Not run on this deployment. | Pending |
| LIVE-06 | Physical phones | On iPhone and Android repeat the shelf and cooking checks in both orientations. Let a timer run in real time with the page open. | Touch targets line up, controls remain readable and the reminder appears. | Not run on physical phones. | Pending |

## Current menu checks

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| MENU-01 | Local catalog | Run the Node test suite. Check removed IDs, ingredient aliases, scaling, substitutions, photos and filters. | 50 distinct recipes, 11 retired IDs return 404 and four eggplant recipes match aubergines. | All 13 tests passed, including n3n3, sh3reya and fool beans. | Pass |
| MENU-02 | Browse by Meal | Open all category links and search Drinks for n3n3 in Chrome. | 7 breakfasts, 6 lunches, 18 dinners, 6 snacks, 11 desserts and 2 drinks. | Counts matched and only lemon mint remained after searching. | Pass |
| MENU-03 | Local browser regression | Save and reopen each recipe with ratings and reviews. Walk through every cooking step at 320 px. Load a saved list containing a retired dish and pancakes. | All 50 open, saved values persist and retired cards stay hidden. | All 50 passed. Only the active favorite appeared. | Pass |
| MENU-04 | Production | On the live site repeat MENU-02 and open the new recipes. | Updated categories, photos and details load. | Not verified on Vercel. | Pending |
| MENU-05 | Separate recipe groups | At 320 and 1366 px open Explore, jump to Desserts, search milk, sort alphabetically and filter to Desserts. Save Salad, Kahk and Sahlab, then remove Kahk in Favorites. | Groups stay separate and empty sections disappear. | Local Chrome showed 37 Food, 11 Desserts and 2 Drinks. Jump focus, group sorting, filtering and favorite removal passed. | Pass |
| MENU-06 | Deployed grouping | Repeat MENU-05 on Vercel. | Explore and Favorites keep the three groups separate. | Not verified on Vercel. | Pending |
| MENU-07 | Msa3a | Search for eggplant, potatoes and tomatoes under Egyptian Dinner. Save the dish, double servings, finish cooking and check Favorites. | Photo loads, potatoes double and the recipe stays saved. | Local Chrome showed 6 potatoes, completed five steps and retained the favorite. All 13 Node tests passed for 51 recipes. | Pass |

## Shawarma opening and dark theme

The following local Chrome checks replace the earlier milk, egg and whisk animation checks. The viewport sizes below were simulated. Physical devices and the production build have separate pending checks.

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| FIRE-01 | Scene order and layout | At 320 × 568, 390 × 844, 844 × 390 and 1280 × 800, move from the grill through all five chapters and back to the start. | The chapter follows scroll in either direction without horizontal overflow. | All four sizes passed. No unexpected layout shifts were reported on the final runs. Desktop screenshots also showed the knife, falling fillings, folding bread and sauce. | Pass |
| FIRE-02 | Keyboard and reduced motion | Press Enter on the pause button. Activate Find My Recipe from the keyboard. Enable reduced motion and reload. | Search receives focus directly. A still hero replaces the animation. | Focus moved to the kitchen. The photo remained visible and the ingredient sprite sheet was not requested on reduced-motion reload. | Pass |
| FIRE-03 | Frame scheduling | At 1280 × 800, count Canvas clears over 1.6 seconds. Pause, resume, then jump to the kitchen. | Rendering stops when paused and offscreen. | About 30 updates per second in this local run. Both stop checks passed after the visibility fix. | Pass |
| FIRE-04 | Mobile and desktop resources | Check hero resource sizes on a fresh mobile load and run the Node suite. | Mobile uses smaller sheets. Desktop and mobile assets return valid responses. | Mobile hero images totaled 844,740 encoded bytes at 320 px. All 13 tests passed. | Pass |
| FIRE-05 | Text contrast | Calculate contrast for cream on charcoal, amber on panel, dark button text on amber, and muted text on inputs. | Each sampled pair is at least 4.5 to 1. | Ratios were 17.05, 8.17, 9.46 and 8.18 to 1. | Pass |
| FIRE-06 | Recipe regression | Check both pages at 320, 390, 768 and 1366 px. Test search errors, tags, shelf selection, sort, filters, Surprise Me, substitutions, favorites and reviews. Run every step in cooking mode at 320 px. | All 51 dishes work with the new theme. | No horizontal overflow or observed console errors. All 51 saved values and step walkthroughs passed. | Pass |
| FIRE-07 | Production and devices | On the updated Vercel site, repeat the sequence, skip, pantry and cooking checks in mobile Safari and Android Chrome. | Smooth transitions, legible controls and working fallbacks. | Physical phone checks have not been run. | Pending |

### Fixes and retesting

- FIRE-01 initially recorded a layout shift of 0.016 on a short phone. Using the same viewport height before and after initialization removed the shift in the repeat run.
- FIRE-02 originally depended on a JavaScript class change when motion preferences changed. The class did not always clear immediately in Chrome. CSS now enforces the static fallback directly. The retest checked the rendered controls and photo.
- FIRE-03 observed 15 extra paints over half a second when the story touched the top viewport edge. Checking the visible area stopped the work. No paints were counted over the same interval on retest.
- FIRE-06 initially waited for three banana dishes from a previous catalog. The current data has two. The corrected browser check passed without changing any recipes.

### Production desktop verification

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| FIRE-08 | Live build a7da0ce | In desktop Chrome at 1280 × 800, open the Vercel homepage, scroll to the end, jump to the kitchen, select Eggs, submit, start cooking the first match and check the browse API. | The new reveal loads, search opens working results and the catalog contains 51 recipes. | Chapter 05 displayed The Final Reveal. Eggs returned five matches. The first recipe opened at step 1 of 3. Browse returned 51. | Pass |

The first automated run looked for a button as the first child of the search row. The input comes first. The corrected button locator completed the test without a code change.

## Pancake recipe animation

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| PAN-01 | Fluffy Pancakes | Open at 320 and 1280 px. Pause, seek through pouring, cracking and whisking, then replay. Enter cooking mode and return. | Animation fits the dialog, finishes on pancakes and hides during cooking mode. | Local Chrome passed at both widths. After adjusting the camera, the milk pour showed both pitcher and bowl. | Pass |
| PAN-02 | Scope and motion | Open French Toast and then pancakes with reduced motion enabled. Check Home. | French Toast and reduced-motion pancakes use stills. Home keeps shawarma. | Local Chrome showed no pancake player for these two cases and the homepage spit remained visible. | Pass |

## Automatic scroll and steak animation

These checks cover the automatic homepage sequence and the shared recipe player. Earlier checks for a manual-only homepage describe the previous version.

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| AUTO-01 | Automatic descent | Open Home at the top in a fresh Chrome session at 390 × 844. Wait without scrolling. Replay, then load with reduced motion. | All five chapters play in order and stop at the plate. Reduced motion stays at the top. | All five appeared, replay returned to the beginning and reduced motion stayed at scroll position zero. | Pass |
| AUTO-02 | Manual takeover | At 1180 × 720 pause, scroll through the cuts and sauce, replay, use the mouse wheel and skip to search. Tap pause and resume in a 390 × 844 touch simulation. | Scroll stops on pause and manual takeover. Resume advances. Skip reaches the kitchen. | Local Chrome passed the mouse and simulated touch checks. | Pass |
| AUTO-03 | Steak and pancakes | In both recipes at 320 and 1280 px pause, seek to several positions, replay, enter cooking mode and return. Repeat with reduced motion. | Both players fit, hide during cooking and keep still photos when motion is reduced. | Both passed. Screenshots showed gold knife trails, separated steak slices, the plated garlic butter finish and the original pancake sequence. | Pass |
| AUTO-04 | Device check | On a physical phone open the live site and check autoplay, touch interruption, replay and cooking mode. | Touch input takes control and the page stays responsive. | Not run on a physical phone. | Pending |
| STEAK-01 | Homepage scroll | Pause and scroll through the five stages in local Chrome at 1200 × 780 and 390 × 844. Use the phone skip link. | Cuts separate, steak lands on bread, toppings fall and sauce appears on the plate. Skip reaches search. | Screenshots showed each stage. Phone skip reached the kitchen without horizontal overflow. | Pass |
| STEAK-02 | Automatic playback | Load at 390 × 844, wait for the plate, replay and reload with reduced motion. | Five chapters advance automatically, replay returns to the start and reduced motion stays still. | Local Chrome reached the plate, restarted and stayed at the top with reduced motion. | Pass |

### Current scroll-only lamb homepage

The autoplay and steak homepage checks above describe previous releases.

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| LAMB-01 | Scroll control | In Chrome at 1200 × 780 and 390 × 844, wait at the top, scroll to the plate and reverse to the spit. | No automatic scrolling or player bar. Scrolling moves through the recipe in either direction. | Both viewports stayed at the top, showed the lamb sequence and returned to the spit without controls or horizontal overflow. | Pass |
| LAMB-02 | Skip and reduced motion | Click Find My Recipe at both widths. Reload at phone width with reduced motion. | The kitchen opens directly. Reduced motion shows the still spit. | Both jumps reached the kitchen. The still image was visible and the animation canvas hidden. | Pass |
| LAMB-03 | Physical phone | Swipe slowly up and down on the deployed homepage. | Each gesture moves the scene smoothly, including when browser controls collapse. | Awaiting physical device check. | Pending |
| LAMB-04 | Grill, assembly and plated wrap | In local Chrome at 1200 × 780 and 390 × 844 scroll through the cut, falling herbs, sauce, fold and plate. Return to the opening. | Food layers load, the wrap reaches the plate and the grill returns on reverse scroll. | Both viewport checks passed without browser errors. Desktop screenshots showed the garlic drizzle, folding bread and plated wrap. | Pass |
| LAMB-05 | Single cut and landing | Scroll through the cut, fall, landing and sauce at 1200 × 780 and 390 × 844 in Chrome. Return to the top and skip to search. | Gold trails follow the knife. One intact slice lands before the pour. Reversing and skipping still work. | Local screenshots showed one slice above the bread and then on it, followed by sauce and herbs. Chrome checks passed at both sizes without console errors. | Pass |
| SOF-01 | SOFRAH opening | In Chrome at 1200 × 780, 320 × 568 and 390 × 844, scroll through the cut, rings, sauce, fold and rotating plate. Return to the start. | One intact slice lands. Sauce coils and the bread rolls around the filling. Reverse scrolling restores the grill without overflow. | Local checks passed at all three widths. Replaced overlapping translucent images during the fold and inspected the revised transition at three intermediate positions. | Pass |
| SOF-02 | Search after animation | Click Find My Recipe, enter eggs, milk, flour and press Enter. Open the first result. Reload Home with reduced motion. | Recipe details open. Reduced motion keeps the still roast visible. | Both checks passed in local Chrome at 390 × 844 without console errors. | Pass |
| SOF-03 | Carving, fold, landing and sauce | In local Chrome at 1200 × 780, 390 × 844 and 320 × 568 scroll through the cut, rings, fold, landing and serving. Reverse to the fold and return to the start. | The sandwich remains in view and the sauce moves with it. No page errors or horizontal overflow. | After correcting a syntax error and an obsolete opacity reference in the fold code, all three widths passed. Inspected intermediate frames and verified search, details and reduced motion again. | Pass |
| SOF-04 | Knife contact, toppings and roll | In local Chrome at 1200 × 780, 320 × 568 and 390 × 844 scroll to the cut, toppings, middle of the roll and finished dish. Reverse to the roll and return to the grill. | The spit stops for carving, toppings fall separately and the near edge curls around the filling. | Fixed a gap beneath the filling in the initial preview. Inspected revised intermediate frames. All three viewport checks passed without console errors or horizontal overflow. Search, recipe details and reduced motion passed again. | Pass |
| SOF-05 | Gold streak | Scroll through carving, landing on bread, rolling and plating in Chrome at 1200 × 780, 390 × 844 and 320 × 568. Reverse to the cut. Reload with reduced motion. | The streak circles the food, retraces with scrolling and clears the final drizzle. Reduced motion hides the animation. | Local screenshots showed the knife highlight and curved trail on desktop and mobile, with the final drizzle clear. Reverse scroll, reduced motion, search and recipe details checks passed. | Pass |

### Optional cinematic audio

| ID | Item under test | Steps | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| AUD-01 | Muted start and toggle | Load Home in Chrome, inspect network requests and press Enter on the sound button. | Audio loads only after activation. | No audio requests before activation. All 11 MP3s decoded locally. Checked the navigation at widths of 320, 390, 480 and 1200 px. | Pass |
| AUD-02 | Cues and levels | Scroll in small steps through the story. Cross the first cut repeatedly within a narrow range. Inspect Web Audio source starts and gain values. | One hit per cue and softer music under effects. | Observed 11 one-shot starts including the finale. No repeated first cut. Music gain dropped from 0.146 to 0.075. | Pass |
| AUD-03 | Suspension | Mute, unmute, simulate a hidden document and restore visibility. Skip to search. | The audio context suspends when muted, hidden or outside the story. | Local Chrome context state changed as expected in each check. | Pass |
| AUD-04 | Fallback | Disable Web Audio in local Chrome, load the homepage, search for eggs, milk and flour and open a result. | The toggle stays hidden and search still works. | The animation loaded and recipe details opened. Reduced motion also hid the toggle in a separate check. | Pass |
| AUD-05 | Listening on devices | On the live site, enable sound on a phone and laptop. Scroll slowly and quickly, switch tabs, then mute. | Effects feel synchronized, music stays balanced and playback stops when hidden or muted. | Physical device listening and real tab switching have not been verified. | Pending |
| SOF-06 | Carve, bounce, sprinkle and flip | At 320 × 568, 390 × 844 and 1200 × 780 in Chrome, scroll from the first cut through landing, seasoning, side folds, full turn and sauce. Reverse and open search. | One slice lands on the bread, the sides tuck in, the wrap turns and the sauce covers it. Search and optional audio remain available. | Inspected local screenshots of the cuts, impact, ingredients, folds, turn and finish. All three viewport checks passed. The sound check recorded all 11 cues. Search, details and reduced motion passed. | Pass |
| SOF-07 | Knife pitch, rear lighting and garlic drizzle | At 320 × 568, 390 × 844 and 1200 × 780, scroll through carving, assembly and the completed pour. Reverse to the knife. | The blade angles into the meat, the grill occludes the rear arc and the sauce follows the stream while the wrap turns. | Local Chrome captures showed the pitched blade, partially obscured gold arc and progressive sauce. Reverse scrolling, search, recipe details and reduced motion passed. | Pass |
| SOF-08 | Spoon drizzle | In Chrome at 1200 × 780, 390 × 844 and 320 × 568 scroll through both pours and back to the first. | Sauce flows from the spoon, separates into drops and stays on the food. | Inspected local frames during the pour, release and finish. Corrected the gap at the spoon lip. All three widths passed without browser errors or horizontal overflow. Search, details and reduced motion passed. | Pass |
| SOF-09 | Fine garlic drizzle | At 320 × 568, 390 × 844 and 1200 × 780 in Chrome, scroll through both spoon pours, the completed wrap and back to assembly. | The thinner stream leaves a continuous tapering ribbon without round clumps. | Inspected desktop and mobile previews. All three viewport checks passed with no console errors or overflow. Search, details and reduced motion also passed. | Pass |
| SOF-10 | Generous garlic drizzle | Scroll through both spoon pours and back to assembly in local Chrome at 320 × 568, 390 × 844 and 1200 × 780. | Wide ribbons cover the filling and follow the wrap as it turns. | Inspected both pours and the finish at desktop and phone widths. All three browser checks passed, including search, details, reverse scroll and reduced motion. | Pass |
| SOF-11 | Full-length drizzle | Scroll through the pour and back in local Chrome at 320 × 568, 390 × 844 and 1200 × 780. | Fine ribbons spread progressively from the closed end across the filling. | Inspected intermediate and finished frames at all three sizes. Both pours, reverse scrolling, search, details and reduced motion passed. | Pass |
| SOF-12 | Sauce spacing | Scroll through both spoon pours, then reverse to assembly in local Chrome at 320 × 568, 390 × 844 and 1200 × 780. | The open bread has one layer of sauce and the wrap has spaced ribbons with visible toast between them. | Inspected the desktop pour and desktop and narrow phone finishes. All three viewport checks passed, including search, recipe details and reduced motion. | Pass |
| SOF-13 | Curved garlic drizzle | Scroll through the final pour and reverse at 320 × 568, 390 × 844 and 1200 × 780 in local Chrome. | The sauce curves down the bread and stays attached as the plate turns. | Inspected desktop and phone frames. The three viewport checks passed including reverse scrolling, recipe search, details and reduced motion. | Pass |
| SOF-14 | Carving, rolling and landing | Scroll from the cut through both pours and back in local Chrome at 1200 × 780, 390 × 844 and 320 × 568. | The slice follows the blade, the sauce stays on the bread and the wrap descends without spinning. | Sampled desktop frames showed blade contact, contained drizzle and a level descent. Checked the fold and finish at phone widths. All three browser checks passed. | Pass |
| SOF-15 | Filled bread roll | Scroll through assembly, roll and landing, then reverse in Chrome at widths of 320, 390 and 1200 pixels. | Filling travels with the bread as the ends tuck and the near edge rolls up. | Inspected desktop and 390 px frames. No detached filling in sampled frames. All three viewport checks passed. | Pass |
| SOF-16 | Right-to-left roll and automatic landing | Scroll past the sauce to 69% of the story, wait 1.45 seconds, then reverse in Chrome at 320, 390 and 1200 px widths. | The right edge rolls left and the sandwich lands without another scroll. | Desktop and 390 px frames showed the roll and automatic landing. All three viewport checks passed. | Pass |
| SOF-17 | Continuous curl through release | Scroll past the sauce and stop at 69% of the story, then reverse in local Chrome. | The near edge rolls up starting at the right. The wrap stays level through the automatic drop. | Inspected intermediate and plated frames at 1200 and 390 px. Browser checks passed at 320, 390 and 1200 px. | Pass |
| SOF-18 | Blade contact and timed roll | Scroll through the three cuts, stop at 55.1% of the story for four seconds and reverse. | Blade remains in front of the cut, bread rolls first and the wrapped sandwich lands automatically. | Inspected cut, partial roll, closed wrap and landing in Chrome at 390 and 1200 px. Browser checks passed at 320, 390 and 1200 px. | Pass |
| SOF-19 | Pita continuity (historical, superseded by SOF-20) | Stop after the pour, inspect rolling, landing and final sauce, then reverse. Check Chrome resource loads for rolled and garlic-wrap WebP files. | The original pita and dressed filling remain in use through plating. | Neither finished-wrap image loaded in the checks at 320, 390 and 1200 px. Inspected desktop and 390 px frames through the final drizzle. | Pass |
| SOF-20 | Restored toasted wrap | Stop after the first pour, wait for landing, then scroll to the final drizzle. | The toasted wrap and drizzle from 5627131 return. | Confirmed the animation script matches 5627131 and inspected the restored wrap in Chrome at 1200 and 390 px. | Pass |




## Final Production Testing — SOFRAH by Jana

**Date:** December 21, 2026  
**Environment:** macOS, Google Chrome, Node.js and Vercel  
**Live website:** https://recipe-finder-7e6w.vercel.app

### Automated Regression Testing

Ran `npm test` after the final website updates.

- Total tests: 14
- Passed: 14
- Failed: 0
- Skipped: 0
- Success rate: 100%

### Live API Testing

| Test | Observed result | Status |
|---|---|---|
| Valid ingredient search | Searching for chicken returned Chicken Over Rice and Chicken Shawarma with recipe information, match percentages and missing ingredients. | Pass |
| Empty ingredient input | Enter at least one ingredient to find recipes. | Pass |
| Invalid ingredient input | Server rejected numerical input and displayed ingredient formatting instructions. | Pass |
| Nonexistent recipe | Recipe not found. | Pass |

### Lighthouse Testing

Lighthouse was used to evaluate the live Vercel deployment.

| Category | Desktop | Mobile |
|---|---:|---:|
| Performance | 99 | 93 |
| Accessibility | 100 | Not recorded |
| Best Practices | 100 | Not recorded |
| SEO | 91 | Not recorded |

All recorded Lighthouse scores were within the green range.

### Deployment Verification

- GitHub push completed successfully.
- Public Vercel website loaded successfully.
- Express API returned recipe data from the live deployment.
- Server validation returned appropriate error messages.

### Conclusion

The final version of SOFRAH by Jana passed all 14 automated tests and all four live API response checks. The website also achieved strong Lighthouse scores despite including interactive animations, visual effects and audio features.

Physical device testing and any remaining manual checks are tracked separately in the previous sections of this report.