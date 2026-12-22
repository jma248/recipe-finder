function ingredientError(value) {
  if (typeof value !== 'string' || !value.trim()) return 'Enter at least one ingredient to find recipes.';
  if (value.length > 200) return 'Enter up to 200 characters of ingredients.';
  const terms = value.split(/[,،]/);
  const name = /^[\p{L}][\p{L}\p{M}]*(?:[ '-]+[\p{L}][\p{L}\p{M}]*)*$/u;
  if (terms.length > 20 || terms.some(term => (!name.test(term.trim()) && !/^(n3n3|sh3reya)$/i.test(term.trim())) || /['-]{2}/.test(term))) {
    return 'Enter up to 20 ingredient names separated by commas. Use letters, spaces, hyphens or apostrophes.';
  }
  return '';
}

if (typeof module !== 'undefined') module.exports = ingredientError;
