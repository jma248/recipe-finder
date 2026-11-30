# Rules

- The server entry point is server.js in the repository root.
- Static files (HTML, CSS, JavaScript, images) are in the public folder.
- The front end uses plain HTML, CSS and JavaScript. No frameworks.
- The server uses Node.js with Express.
- Keys and passwords are read from environment variables and are never written in the code.
- The .env file and the node_modules folder are never committed.
- Each task ends with a commit and a push.
- Never use git reset or force push.

# Project Proposal

## Project Name
Recipe Finder

## Project Description
My project is a recipe finder website that helps people find recipes based on the ingredients they already have at home. Instead of spending time trying to figure out what to cook, users can enter their ingredients and the website will suggest recipes that match.

## Target Audience
College students, busy people, beginners at cooking, and anyone who doesn't know what to make with the ingredients they have.

## How It Works
- Users enter the ingredients they have.
- The server searches through a collection of recipes.
- Users receive matching recipe suggestions.
- Users can filter recipes by cooking time and meal type.
- Users can select a recipe to view its ingredients and cooking instructions.
- Users can review and rate a recipe.

## Advanced Feature
Search and filtering based on ingredients, cooking time, and meal type.

## Frontend Design
The website will have a creative and interactive homepage with scroll-based animations. The idea is to show ingredients such as milk pouring, eggs cracking, and ingredients mixing together into a finished meal as the user scrolls down the website.

The website should be visually appealing, responsive, accessible, and easy to navigate.

## Backend
The backend will use Node.js and Express.

API routes:
- GET /api/recipes: Search and filter recipes.
- GET /api/recipes/:id: Display individual recipe details.

The server must validate empty, invalid, and oversized search inputs.

## Additional Features
If time allows, in priority order:
1. Add 3D-style interactive scrolling animations.
2. Display missing ingredients.
3. Include recipe images.
4. Save favorite recipes using local storage.
5. Show recipe match percentages.

## Technologies
- HTML
- CSS
- JavaScript
- Node.js
- Express
- GitHub
- Vercel

## Minimum Requirements
The website must have a working frontend and backend, ingredient search, recipe filtering, recipe details with cooking instructions, and the ability to review and rate recipes. It must work on phones and laptops and have a public URL deployed on Vercel through GitHub.

## Technical Challenges
Ingredient matching may be inaccurate when users enter different names for the same food. The fallback is a smaller recipe list with simple matching rules.

If the 3D-style scrolling animations take too long, use lightweight CSS animations or static illustrations so that recipe search comes first.

## Project Scope
This is an individual project. Prioritize working functionality before adding complex visual effects. A database is not required.
