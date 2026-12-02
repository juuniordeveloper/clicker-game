import { ACHIEVEMENTS, RESEARCH, SAVE_KEY, UPGRADES } from "./config.js";
import { createInitialState } from "./state.js";

const isValidAmount = (value) => Number.isFinite(value) && value >= 0;

function parseOwned(owned) {
  if (typeof owned !== "object" || owned === null) return {};
  return Object.fromEntries(
    UPGRADES.map((upgrade) => [upgrade.id, owned[upgrade.id]]).filter(
      ([, count]) => Number.isInteger(count) && count > 0,
    ),
  );
}

/** Kayıttaki id listesinden yalnızca tanımlı olanları, tanım sırasıyla alır. */
function parseIds(ids, definitions) {
  if (!Array.isArray(ids)) return [];
  return definitions.map((definition) => definition.id).filter((id) => ids.includes(id));
}

function parseSave(data) {
  const fresh = createInitialState();
  const numberOr = (value, fallback) => (isValidAmount(value) ? value : fallback);
  return {
    points: numberOr(data.points, fresh.points),
    totalPoints: numberOr(data.totalPoints, fresh.totalPoints),
    clicks: numberOr(data.clicks, fresh.clicks),
    bestCombo: numberOr(data.bestCombo, fresh.bestCombo),
    shimmers: numberOr(data.shimmers, fresh.shimmers),
    playTime: numberOr(data.playTime, fresh.playTime),
    owned: parseOwned(data.owned),
    achievements: parseIds(data.achievements, ACHIEVEMENTS),
    research: parseIds(data.research, RESEARCH),
    lastSaved: numberOr(data.lastSaved, fresh.lastSaved),
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? parseSave(JSON.parse(raw)) : createInitialState();
  } catch (error) {
    console.error("Kayıt okunamadı, yeni oyun başlıyor:", error);
    return createInitialState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, lastSaved: Date.now() }));
  } catch (error) {
    console.error("Kayıt yazılamadı:", error);
  }
}
