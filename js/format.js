// Uluslararası kısaltmalar: K = bin, M = milyon, B = milyar, T = trilyon.
const SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi"];
const THOUSAND = 1000;

// 1234 -> "1.23K", 2500000 -> "2.50M"
export function formatNumber(value) {
  if (value < THOUSAND) {
    return Number.isInteger(value) || value >= 10 ? Math.floor(value).toString() : value.toFixed(1);
  }
  const tier = Math.min(Math.floor(Math.log10(value) / 3), SUFFIXES.length - 1);
  return (value / THOUSAND ** tier).toFixed(2) + SUFFIXES[tier];
}
