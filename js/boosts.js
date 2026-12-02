// Süreli gold çarpanları (altın parıltı ve reklam ödülleri). Kayda yazılmaz.

/** @param {{ id: string, target: "all"|"click", multiplier: number, duration: number }} boost */
export const addBoost = (boosts, boost) => [
  ...boosts.filter((active) => active.id !== boost.id),
  { ...boost, remaining: boost.duration },
];

export const updateBoosts = (boosts, dt) =>
  boosts.map((boost) => ({ ...boost, remaining: boost.remaining - dt })).filter((boost) => boost.remaining > 0);

/** @param {"click"|"auto"} kind */
export const boostMultiplier = (boosts, kind) =>
  boosts
    .filter((boost) => boost.target === "all" || boost.target === kind)
    .reduce((multiplier, boost) => multiplier * boost.multiplier, 1);
