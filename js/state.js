import {
  ACHIEVEMENTS,
  ACHIEVEMENT_BONUS,
  COMBO_TIMEOUT_SECONDS,
  MILESTONES,
  MILESTONE_MULTIPLIER,
  RESEARCH,
  STARTER_UNLOCK_POINTS,
  UNLOCK_RATIO,
  UPGRADES,
  VISUAL_UPGRADE_IDS,
} from "./config.js";

export const createInitialState = () => ({
  points: 0,
  totalPoints: 0,
  clicks: 0,
  bestCombo: 0,
  shimmers: 0,
  // Sekme açıkken geçen oyun süresi, saniye.
  playTime: 0,
  owned: {},
  achievements: [],
  // Alınan tek seferlik yükseltmelerin id'leri.
  research: [],
  lastSaved: Date.now(),
});

export const ownedCount = (state, upgrade) => state.owned[upgrade.id] ?? 0;

/** Üreticinin dükkânda görünmesi için gereken toplam kazanç. */
export const unlockThreshold = (upgrade) => upgrade.baseCost * UNLOCK_RATIO;

export const isUnlocked = (state, upgrade) =>
  ownedCount(state, upgrade) > 0 || Math.max(state.totalPoints, STARTER_UNLOCK_POINTS) >= unlockThreshold(upgrade);

// --- Kilometre taşları ---

export const milestonesReached = (count) => MILESTONES.filter((milestone) => count >= milestone).length;

export const nextMilestone = (count) => MILESTONES.find((milestone) => count < milestone) ?? null;

export const milestoneMultiplier = (count) => MILESTONE_MULTIPLIER ** milestonesReached(count);

/** Bir sonraki kilometre taşına ne kadar yaklaşıldığı, 0..1 */
export function milestoneProgress(count) {
  const next = nextMilestone(count);
  if (next === null) return 1;
  const previous = MILESTONES[milestonesReached(count) - 1] ?? 0;
  return (count - previous) / (next - previous);
}

// --- Yükseltme etkileri ---

export const hasResearch = (state, research) => state.research.includes(research.id);

/** Alınmış yükseltmelerden verilen türdeki etkiler. */
const ownedEffects = (state, type) =>
  RESEARCH.filter((research) => research.effect.type === type && hasResearch(state, research)).map(
    (research) => research.effect,
  );

const effectProduct = (effects) => effects.reduce((product, effect) => product * effect.value, 1);
const effectSum = (effects) => effects.reduce((sum, effect) => sum + effect.value, 0);

const producerResearchMultiplier = (state, upgrade) =>
  effectProduct(ownedEffects(state, "producer").filter((effect) => effect.upgradeId === upgrade.id));

export const comboDuration = (state) => COMBO_TIMEOUT_SECONDS + effectSum(ownedEffects(state, "comboTime"));

export const shimmerDelayFactor = (state) => effectProduct(ownedEffects(state, "shimmerDelay"));

export const boostTimeBonus = (state) => effectSum(ownedEffects(state, "boostTime"));

export const luckyMultiplier = (state) => effectProduct(ownedEffects(state, "lucky"));

/** Kilometre taşı ve yükseltme bonusları dahil, bir adet geliştirmenin ürettiği miktar. */
export const unitAmount = (state, upgrade) =>
  upgrade.amount * milestoneMultiplier(ownedCount(state, upgrade)) * producerResearchMultiplier(state, upgrade);

// --- Üretim ---

export const achievementMultiplier = (state) => 1 + state.achievements.length * ACHIEVEMENT_BONUS;

const globalMultiplier = (state) => achievementMultiplier(state) * effectProduct(ownedEffects(state, "global"));

const sumByType = (state, type) =>
  UPGRADES.filter((upgrade) => upgrade.type === type).reduce(
    (sum, upgrade) => sum + unitAmount(state, upgrade) * ownedCount(state, upgrade),
    0,
  );

export const autoRate = (state) => sumByType(state, "auto") * globalMultiplier(state);

export const clickPower = (state) =>
  (1 + sumByType(state, "click")) * effectProduct(ownedEffects(state, "click")) * globalMultiplier(state) +
  autoRate(state) * effectSum(ownedEffects(state, "clickFromAuto"));

const addPoints = (state, amount) => ({
  ...state,
  points: state.points + amount,
  totalPoints: state.totalPoints + amount,
});

/** @param {number} multiplier kombo ve süreli bonus çarpanı, yoksa 1 */
export const pressButton = (state, multiplier) => ({
  ...addPoints(state, clickPower(state) * multiplier),
  clicks: state.clicks + 1,
});

export const grantGold = addPoints;

export const recordShimmer = (state) => ({ ...state, shimmers: state.shimmers + 1 });

export const addPlayTime = (state, seconds) => ({ ...state, playTime: state.playTime + seconds });

export const totalUpgrades = (state) => Object.values(state.owned).reduce((sum, count) => sum + count, 0);

export const recordCombo = (state, combo) =>
  combo > state.bestCombo ? { ...state, bestCombo: combo } : state;

export const tick = (state, seconds) => addPoints(state, autoRate(state) * seconds);

// --- Satın alma ---

const nextUnitCost = (state, upgrade) => upgrade.baseCost * upgrade.growth ** ownedCount(state, upgrade);

/** Geometrik seri toplamı: art arda `quantity` adet almanın toplam fiyatı. */
export const bulkCost = (state, upgrade, quantity) =>
  Math.ceil((nextUnitCost(state, upgrade) * (upgrade.growth ** quantity - 1)) / (upgrade.growth - 1));

export function maxAffordable(state, upgrade) {
  const ratio = (state.points * (upgrade.growth - 1)) / nextUnitCost(state, upgrade) + 1;
  const estimate = Math.max(0, Math.floor(Math.log(ratio) / Math.log(upgrade.growth)));
  // Yuvarlama yüzünden tahmin bir fazla çıkabilir.
  return estimate > 0 && bulkCost(state, upgrade, estimate) > state.points ? estimate - 1 : estimate;
}

/** @param {number|"max"} mode */
export const purchaseQuantity = (state, upgrade, mode) =>
  mode === "max" ? Math.max(1, maxAffordable(state, upgrade)) : mode;

export function buyUpgrade(state, upgrade, quantity) {
  const cost = bulkCost(state, upgrade, quantity);
  if (state.points < cost) return state;
  return {
    ...state,
    points: state.points - cost,
    owned: { ...state.owned, [upgrade.id]: ownedCount(state, upgrade) + quantity },
  };
}

// --- Tek seferlik yükseltme satın alma ---

export function isResearchAvailable(state, research) {
  if (hasResearch(state, research)) return false;
  const { upgradeId, count, stat, goal } = research.requires;
  return upgradeId ? (state.owned[upgradeId] ?? 0) >= count : statValue(state, stat) >= goal;
}

/** Açılmış ve henüz alınmamış yükseltmeler, ucuzdan pahalıya. */
export const availableResearch = (state) =>
  RESEARCH.filter((research) => isResearchAvailable(state, research)).sort((a, b) => a.cost - b.cost);

export function buyResearch(state, research) {
  if (!isResearchAvailable(state, research) || state.points < research.cost) return state;
  return { ...state, points: state.points - research.cost, research: [...state.research, research.id] };
}

// --- Başarımlar ---

const STAT_READERS = {
  clicks: (state) => state.clicks,
  totalPoints: (state) => state.totalPoints,
  bestCombo: (state) => state.bestCombo,
  shimmers: (state) => state.shimmers,
  playTime: (state) => state.playTime,
  rate: autoRate,
  cursors: (state) => state.owned[VISUAL_UPGRADE_IDS.hands] ?? 0,
  upgrades: totalUpgrades,
  research: (state) => state.research.length,
  // Hiç geliştirme alınmadıysa mevcut gold, alındıysa 0 ("Cimri" başarımı).
  miser: (state) => (totalUpgrades(state) === 0 ? state.points : 0),
};

const OWNED_STAT_PREFIX = "owned:";

/** stat adı ya STAT_READERS anahtarı ya da "owned:<geliştirme id>" olur. */
function statValue(state, stat) {
  if (stat.startsWith(OWNED_STAT_PREFIX)) return state.owned[stat.slice(OWNED_STAT_PREFIX.length)] ?? 0;
  return STAT_READERS[stat](state);
}

export const hasAchievement = (state, achievement) => state.achievements.includes(achievement.id);

/** Olayla açılan (stat'ı olmayan) başarımlarda ilerleme yalnızca 0 ya da 1'dir. */
export function achievementProgress(state, achievement) {
  if (!achievement.stat) return hasAchievement(state, achievement) ? 1 : 0;
  return Math.min(1, statValue(state, achievement.stat) / achievement.goal);
}

/** @returns {{ state: object, unlocked: object[] }} yeni açılan başarımlar */
export function unlockAchievements(state) {
  const unlocked = ACHIEVEMENTS.filter(
    (achievement) =>
      achievement.stat && !hasAchievement(state, achievement) && achievementProgress(state, achievement) >= 1,
  );
  if (unlocked.length === 0) return { state, unlocked };
  return {
    state: { ...state, achievements: [...state.achievements, ...unlocked.map((a) => a.id)] },
    unlocked,
  };
}

/**
 * Oyundaki bir olayla açılan başarımı verir (ör. "Refleks").
 * @returns {{ state: object, unlocked: object[] }} zaten açıksa unlocked boş
 */
export function grantAchievement(state, id) {
  const achievement = ACHIEVEMENTS.find((candidate) => candidate.id === id);
  if (!achievement || hasAchievement(state, achievement)) return { state, unlocked: [] };
  return { state: { ...state, achievements: [...state.achievements, id] }, unlocked: [achievement] };
}
