import { CATEGORIES } from './rules.js';

// A guilloche is the woven line pattern printed on banknotes. Each spending
// category drives one wave, and its share of spending sets how strong that wave
// is, so every spending mix weaves a different pattern.
const PETALS = { Food: 5, Travel: 8, Bills: 12, Other: 3 };
const TURN = Math.PI * 2;

/** Returns SVG path data for `lines` closed curves centred on 0,0. */
export function guillochePaths(shares, { lines = 30, points = 220, radius = 100 } = {}) {
  const total = CATEGORIES.reduce((sum, category) => sum + (shares[category] ?? 0), 0);
  const weight = (category) => (total ? (shares[category] ?? 0) / total : 0.25);

  return Array.from({ length: lines }, (_, line) => {
    const shift = (line / lines) * TURN;
    let path = '';
    for (let point = 0; point < points; point += 1) {
      const angle = (point / points) * TURN;
      let wave = 0;
      CATEGORIES.forEach((category, index) => {
        const direction = index % 2 ? -1 : 1;
        wave += weight(category) * Math.cos(PETALS[category] * angle + direction * shift);
      });
      const r = radius * (0.66 + 0.34 * wave);
      path += `${point ? 'L' : 'M'}${(r * Math.cos(angle)).toFixed(1)} ${(r * Math.sin(angle)).toFixed(1)}`;
    }
    return `${path}Z`;
  });
}
