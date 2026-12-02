import { COMBO_FULL_INTENSITY, COMBO_TIERS, COMBO_TIMEOUT_SECONDS } from "./config.js";

const DEFAULT_COLOR = "#ffffff";
const TIERS_HIGH_FIRST = [...COMBO_TIERS].reverse();

export const createCombo = () => ({ count: 0, timeLeft: 0, duration: COMBO_TIMEOUT_SECONDS });

/** @param {number} duration kombo süresi (yükseltmelerle uzayabilir), saniye */
export const registerPress = (combo, duration) => ({
  count: combo.timeLeft > 0 ? combo.count + 1 : 1,
  timeLeft: duration,
  duration,
});

export function updateCombo(combo, dt) {
  if (combo.timeLeft <= 0) return combo;
  const timeLeft = combo.timeLeft - dt;
  return timeLeft > 0 ? { ...combo, timeLeft } : createCombo();
}

export const comboTier = (count) => TIERS_HIGH_FIRST.find((tier) => count >= tier.min) ?? null;

export const comboMultiplier = (count) => comboTier(count)?.multiplier ?? 1;

/** Sahnenin çizmesi için kombo özeti. */
export const comboView = (combo) => ({
  count: combo.count,
  timeFraction: combo.timeLeft / combo.duration,
  intensity: Math.min(1, combo.count / COMBO_FULL_INTENSITY),
  multiplier: comboMultiplier(combo.count),
  color: comboTier(combo.count)?.color ?? DEFAULT_COLOR,
});
