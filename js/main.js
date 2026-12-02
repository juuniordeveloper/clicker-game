import {
  AD_BOOST,
  AD_BOOST_COOLDOWN,
  COMBO_TIERS,
  LUCKY_AUTO_SECONDS,
  LUCKY_CLICKS,
  MAX_OFFLINE_SECONDS,
  MILESTONE_COLOR,
  MIN_OFFLINE_REWARD,
  OFFLINE_AD_MIN_SECONDS,
  SAVE_INTERVAL_MS,
  SHIMMER_COLOR,
  UPGRADES,
  VISUAL_UPGRADE_IDS,
} from "./config.js";
import {
  addPlayTime,
  autoRate,
  availableResearch,
  boostTimeBonus,
  buyResearch,
  buyUpgrade,
  clickPower,
  comboDuration,
  createInitialState,
  grantAchievement,
  grantGold,
  luckyMultiplier,
  milestoneMultiplier,
  milestonesReached,
  ownedCount,
  pressButton,
  purchaseQuantity,
  recordCombo,
  recordShimmer,
  shimmerDelayFactor,
  tick,
  unlockAchievements,
} from "./state.js";
import { comboMultiplier, comboTier, comboView, createCombo, registerPress, updateCombo } from "./combo.js";
import { addBoost, boostMultiplier, updateBoosts } from "./boosts.js";
import { collectShimmer, createShimmer, isOnShimmer, updateShimmer } from "./shimmer.js";
import { showRewardedAd } from "./ads.js";
import { loadState, saveState } from "./storage.js";
import { loadSettings, saveSettings } from "./settings.js";
import {
  buttonGeometry,
  createScene,
  drawScene,
  isInsideButton,
  pressDown,
  release,
  resizeScene,
  setHovering,
  setSceneOptions,
  spawnBurst,
  updateScene,
} from "./scene.js";
import { createUi } from "./ui.js";
import { formatNumber } from "./format.js";
import { playAmbient, playSound, setSoundEnabled } from "./sound.js";

const PRESS_KEYS = new Set(["Space", "Enter"]);
const VISUAL_UPGRADES = Object.entries(VISUAL_UPGRADE_IDS).map(([key, id]) => [
  key,
  UPGRADES.find((upgrade) => upgrade.id === id),
]);
const COMBO_BURST_SIZE = 0.6;
const MILESTONE_BURST_SIZE = 0.32;
const REWARD_BURST_SIZE = 0.3;
// Gizli başarım koşulları.
const PATIENCE_SECONDS = 60;
const REFLEX_SECONDS = 1;
const STORM_MIN_BOOSTS = 2;
const NIGHT_END_HOUR = 5;
// Kombo kademesi yükseldikçe ses bu oranda incelir.
const COMBO_SOUND_STEP = 0.25;
// Üreticilerin çalışma sesi: saniyedeki tık sayısı toplam üretici adediyle (logaritmik) artar.
const AUTO_UPGRADES = UPGRADES.filter((upgrade) => upgrade.type === "auto");
const PRODUCER_TICKS_BASE = 1;
const PRODUCER_TICKS_PER_DOUBLING = 0.8;
const PRODUCER_TICKS_MAX = 7;
// Sekme arka plandan dönünce gelen uzun kare süresi bekleme sayılmasın.
const MAX_IDLE_STEP = 0.1;

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const stage = document.getElementById("stage");
const pointsEl = document.getElementById("points");

let state = loadState();
let settings = loadSettings();
setSoundEnabled(settings.sound);
let scene = setSceneOptions(createScene(), settings);
let combo = createCombo();
let boosts = [];
let shimmer = createShimmer();
let adCooldown = 0;
// Son basıştan bu yana geçen süre ("Sabır Taşı" başarımı için).
let idleTime = 0;
let producerTickProgress = 0;
let lastFrame = performance.now();

const ui = createUi(
  { onBuy, onBuyResearch, onBuyAllResearch, onAdBoost, onSettingsChange, onReset },
  settings,
);

// --- Ayarlar ---

function onSettingsChange(next) {
  settings = next;
  saveSettings(settings);
  setSoundEnabled(settings.sound);
  scene = setSceneOptions(scene, settings);
}

function onReset() {
  state = createInitialState();
  save();
  // Yeniden yükleme her şeyi (bonuslar, dükkân, başarım listesi) temiz başlatır.
  location.reload();
}

// --- Yokken kazanılan ---

function applyOfflineEarnings() {
  const elapsed = Math.min((Date.now() - state.lastSaved) / 1000, MAX_OFFLINE_SECONDS);
  const earned = autoRate(state) * elapsed;
  state = tick(state, elapsed);
  if (earned < MIN_OFFLINE_REWARD || elapsed < OFFLINE_AD_MIN_SECONDS) return;
  ui.showOfflineReward(earned, async () => {
    if (!(await showRewardedAd())) return;
    state = grantGold(state, earned);
    playSound("coin");
    scene = spawnBurst(scene, `+${formatNumber(earned)} gold!`, SHIMMER_COLOR, REWARD_BURST_SIZE);
    unlock("supporter");
  });
}

// --- Reklam bonusu ---

async function onAdBoost() {
  if (adCooldown > 0) return;
  adCooldown = AD_BOOST_COOLDOWN;
  if (!(await showRewardedAd())) {
    adCooldown = 0;
    return;
  }
  boosts = addBoost(boosts, AD_BOOST);
  playSound("coin");
  scene = spawnBurst(scene, `${AD_BOOST.name}! ${AD_BOOST.label}`, SHIMMER_COLOR, REWARD_BURST_SIZE);
  unlock("supporter");
}

// --- Altın parıltı ---

function onShimmerCollected() {
  const origin = shimmer.active;
  const result = collectShimmer(shimmerDelayFactor(state));
  shimmer = result.shimmer;
  state = recordShimmer(state);
  playSound("coin");
  if (origin.age <= REFLEX_SECONDS) unlock("reflex");

  const { reward } = result;
  if (reward.boost) {
    const duration = reward.boost.duration + boostTimeBonus(state);
    boosts = addBoost(boosts, { id: reward.id, name: reward.name, ...reward.boost, duration });
    scene = spawnBurst(scene, `${reward.name}! ${reward.label}`, SHIMMER_COLOR, REWARD_BURST_SIZE, origin);
    return;
  }
  const amount =
    Math.max(autoRate(state) * LUCKY_AUTO_SECONDS, clickPower(state) * LUCKY_CLICKS) * luckyMultiplier(state);
  state = grantGold(state, amount);
  scene = spawnBurst(scene, `${reward.name}! +${formatNumber(amount)}`, SHIMMER_COLOR, REWARD_BURST_SIZE, origin);
}

// --- Satın alma ve başarımlar ---

function onBuy(upgrade, card) {
  const before = ownedCount(state, upgrade);
  const next = buyUpgrade(state, upgrade, purchaseQuantity(state, upgrade, ui.getBuyMode()));
  if (next === state) return;
  state = next;
  const after = ownedCount(state, upgrade);
  playSound(milestonesReached(after) > milestonesReached(before) ? "milestone" : "buy");
  celebrateMilestone(upgrade, before, after, card);
}

function onBuyResearch(research) {
  const next = buyResearch(state, research);
  if (next === state) return;
  state = next;
  playSound("research");
  scene = spawnBurst(scene, `${research.name}!`, MILESTONE_COLOR, MILESTONE_BURST_SIZE);
}

/** Paranın yettiği yükseltmeleri ucuzdan pahalıya alır. */
function onBuyAllResearch() {
  const bought = availableResearch(state).reduce((count, research) => {
    const next = buyResearch(state, research);
    if (next === state) return count;
    state = next;
    return count + 1;
  }, 0);
  if (bought === 0) return;
  playSound("research");
  scene = spawnBurst(scene, `${bought} yükseltme alındı!`, MILESTONE_COLOR, MILESTONE_BURST_SIZE);
}

function celebrateMilestone(upgrade, before, after, card) {
  if (milestonesReached(after) === milestonesReached(before)) return;
  const text = `${upgrade.name} ×${milestoneMultiplier(after)}!`;
  scene = spawnBurst(scene, text, MILESTONE_COLOR, MILESTONE_BURST_SIZE);
  ui.pulseCard(card);
}

function applyAchievements(result) {
  if (result.unlocked.length === 0) return;
  state = result.state;
  playSound("achievement");
  result.unlocked.forEach(ui.showAchievement);
}

const checkAchievements = () => applyAchievements(unlockAchievements(state));

/** Oyundaki bir olayla açılan başarımı verir; zaten açıksa bir şey yapmaz. */
const unlock = (id) => applyAchievements(grantAchievement(state, id));

// --- Basış ---

function press(x, y) {
  idleTime = 0;
  if (boosts.length >= STORM_MIN_BOOSTS) unlock("storm");
  const previousTier = comboTier(combo.count);
  combo = registerPress(combo, comboDuration(state));
  const multiplier = comboMultiplier(combo.count) * boostMultiplier(boosts, "click");
  const amount = clickPower(state) * multiplier;
  state = recordCombo(pressButton(state, multiplier), combo.count);
  scene = pressDown(scene, x, y, amount);
  playSound("press", { combo: combo.count });

  const tier = comboTier(combo.count);
  if (!tier || tier === previousTier) return;
  scene = spawnBurst(scene, tier.label, tier.color, COMBO_BURST_SIZE);
  playSound("comboTier", { level: 1 + COMBO_TIERS.indexOf(tier) * COMBO_SOUND_STEP });
}

function resizeCanvas() {
  const { width, height } = stage.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene = resizeScene(scene, width, height);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

const onShimmerAt = (x, y) => isOnShimmer(shimmer, x, y, buttonGeometry(scene).radius);

function onPointerDown(event) {
  const { x, y } = canvasPoint(event);
  if (onShimmerAt(x, y)) {
    onShimmerCollected();
    return;
  }
  if (!isInsideButton(scene, x, y)) return;
  canvas.setPointerCapture(event.pointerId);
  press(x, y);
}

function onPointerMove(event) {
  const { x, y } = canvasPoint(event);
  const hovering = isInsideButton(scene, x, y);
  canvas.style.cursor = hovering || onShimmerAt(x, y) ? "pointer" : "default";
  scene = setHovering(scene, hovering);
}

function onKeyDown(event) {
  if (!PRESS_KEYS.has(event.code) || event.repeat || ui.isBlocking()) return;
  // Odaktaki dükkân butonu Space/Enter ile ayrıca tıklanmasın.
  event.preventDefault();
  press(scene.width / 2, scene.height / 2);
}

function onKeyUp(event) {
  if (PRESS_KEYS.has(event.code)) scene = release(scene);
}

function save() {
  saveState(state);
  state = { ...state, lastSaved: Date.now() };
}

// --- Oyun döngüsü ---

/** Sahip olunan üreticilerden rastgele birinin tıkını, üretici sayısına göre artan sıklıkta çalar. */
function playProducerTicks(dt) {
  const owned = AUTO_UPGRADES.filter((upgrade) => ownedCount(state, upgrade) > 0);
  if (owned.length === 0) return;
  const total = owned.reduce((sum, upgrade) => sum + ownedCount(state, upgrade), 0);
  const rate = Math.min(PRODUCER_TICKS_MAX, PRODUCER_TICKS_BASE + Math.log2(total) * PRODUCER_TICKS_PER_DOUBLING);
  producerTickProgress += dt * rate;
  if (producerTickProgress < 1) return;
  // Sekme arka plandan dönünce biriken tıklar topluca çalmasın.
  producerTickProgress = 0;
  const upgrade = owned[Math.floor(Math.random() * owned.length)];
  playAmbient("producer", { level: AUTO_UPGRADES.indexOf(upgrade) });
}

function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, MAX_OFFLINE_SECONDS);
  lastFrame = now;
  idleTime += Math.min(dt, MAX_IDLE_STEP);
  if (idleTime >= PATIENCE_SECONDS) unlock("patience");
  state = addPlayTime(tick(state, dt * boostMultiplier(boosts, "auto")), dt);
  combo = updateCombo(combo, dt);
  boosts = updateBoosts(boosts, dt);
  adCooldown = Math.max(0, adCooldown - dt);
  const hadShimmer = shimmer.active !== null;
  shimmer = updateShimmer(shimmer, dt, scene, buttonGeometry(scene), shimmerDelayFactor(state));
  if (!hadShimmer && shimmer.active) playAmbient("shimmerAppear");
  playProducerTicks(dt);
  scene = updateScene(scene, dt, comboView(combo), boosts.length > 0);
  checkAchievements();

  const visuals = Object.fromEntries(
    VISUAL_UPGRADES.map(([key, upgrade]) => [key, ownedCount(state, upgrade)]),
  );
  drawScene(ctx, scene, visuals, shimmer);
  const pointsText = formatNumber(state.points);
  if (pointsEl.textContent !== pointsText) pointsEl.textContent = pointsText;
  ui.render(state);
  ui.renderLive(boosts, adCooldown);
  requestAnimationFrame(frame);
}

function init() {
  applyOfflineEarnings();
  if (new Date().getHours() < NIGHT_END_HOUR) unlock("nightOwl");
  resizeCanvas();
  new ResizeObserver(resizeCanvas).observe(stage);

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", () => (scene = release(scene)));
  canvas.addEventListener("pointercancel", () => (scene = release(scene)));
  canvas.addEventListener("pointerleave", () => (scene = setHovering(scene, false)));
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  setInterval(save, SAVE_INTERVAL_MS);
  document.addEventListener("visibilitychange", () => document.hidden && save());
  window.addEventListener("pagehide", save);

  requestAnimationFrame(frame);
}

init();
