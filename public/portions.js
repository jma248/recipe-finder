// The catalog uses whole numbers and quarter increments, including mixed numbers.
function scaleAmount(amount, original, servings) {
  const match = /^(\d+)?([¼½¾])?(?= |$)/.exec(amount);
  if (!match || original === servings) return amount;
  const quarters = Number(match[1] || 0) * 4 + ('¼½¾'.indexOf(match[2]) + 1);
  const numerator = quarters * servings;
  const denominator = 4 * original;
  const whole = Math.floor(numerator / denominator);
  const remainder = numerator % denominator;
  let quantity = String(whole);
  if (remainder) {
    let divisor = remainder;
    while (denominator % divisor || remainder % divisor) divisor--;
    const fraction = (remainder / divisor) + '/' + (denominator / divisor);
    quantity = whole ? whole + ' ' + fraction : fraction;
  }

  const units = ['cup', 'teaspoon', 'tablespoon', 'ounce', 'pound', 'slice', 'clove', 'can', 'pinch', 'pocket'];
  const suffix = amount.slice(match[0].length).replace(/\b[a-z]+\b/g, word => {
    const unit = units.find(name => word === name || word === plural(name));
    return unit ? (numerator > denominator ? plural(unit) : unit) : word;
  });
  return quantity + suffix;

  function plural(unit) {
    return unit === 'pinch' ? 'pinches' : unit + 's';
  }
}

if (typeof module !== 'undefined') module.exports = scaleAmount;
