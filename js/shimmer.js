// Altın parıltı: belli aralıklarla ekranın rastgele bir yerinde dönen altın para belirir.
import {
  SHIMMER_DELAY,
  SHIMMER_FIRST_DELAY,
  SHIMMER_LIFETIME,
  SHIMMER_REWARDS,
} from "./config.js";

const SIZE = 0.38;
const HIT_PADDING = 1.3;
// Butona bu kadar (yarıçap cinsinden) yakın yerlerde çıkmaz.
const SAFE_DISTANCE = 2.4;
const POSITION_TRIES = 12;
const AREA = { left: 0.12, right: 0.88, top: 0.2, bottom: 0.72 };
const FADE_IN = 0.6;
const FADE_OUT = 1.5;
// Kaybolmasına bu kadar kala yanıp sönmeye başlar.
const WARN_TIME = 3;
const BOB_AMOUNT = 6;
const RAY_COUNT = 8;
const SPARKLE_COUNT = 4;

const randomBetween = ([min, max]) => min + Math.random() * (max - min);

export const createShimmer = () => ({ wait: randomBetween(SHIMMER_FIRST_DELAY), active: null });

/** @param {number} delayFactor yükseltmelerden gelen bekleme çarpanı, 1'den küçükse daha sık */
const nextShimmer = (delayFactor) => ({ wait: randomBetween(SHIMMER_DELAY) * delayFactor, active: null });

function pickPosition(scene, geometry) {
  for (let i = 0; i < POSITION_TRIES; i += 1) {
    const x = scene.width * (AREA.left + Math.random() * (AREA.right - AREA.left));
    const y = scene.height * (AREA.top + Math.random() * (AREA.bottom - AREA.top));
    if (Math.hypot(x - geometry.x, y - geometry.y) > geometry.radius * SAFE_DISTANCE) return { x, y };
  }
  return { x: scene.width * AREA.left, y: scene.height * AREA.top };
}

export function updateShimmer(shimmer, dt, scene, geometry, delayFactor) {
  if (shimmer.active) {
    const age = shimmer.active.age + dt;
    return age >= SHIMMER_LIFETIME ? nextShimmer(delayFactor) : { ...shimmer, active: { ...shimmer.active, age } };
  }
  const wait = shimmer.wait - dt;
  if (wait > 0) return { ...shimmer, wait };
  return { wait: 0, active: { ...pickPosition(scene, geometry), age: 0 } };
}

export const shimmerSize = (radius) => radius * SIZE;

export const isOnShimmer = (shimmer, x, y, radius) =>
  shimmer.active !== null &&
  Math.hypot(x - shimmer.active.x, y - shimmer.active.y) <= shimmerSize(radius) * HIT_PADDING;

/** Parıltıyı toplar; ağırlıklara göre rastgele bir ödül seçer. */
export function collectShimmer(delayFactor) {
  const total = SHIMMER_REWARDS.reduce((sum, reward) => sum + reward.weight, 0);
  let roll = Math.random() * total;
  const reward = SHIMMER_REWARDS.find((candidate) => (roll -= candidate.weight) < 0) ?? SHIMMER_REWARDS[0];
  return { shimmer: nextShimmer(delayFactor), reward };
}

// --- Çizim ---

function shimmerAlpha(age, time) {
  const fadeIn = Math.min(1, age / FADE_IN);
  const fadeOut = Math.min(1, (SHIMMER_LIFETIME - age) / FADE_OUT);
  const warning = SHIMMER_LIFETIME - age < WARN_TIME ? 0.6 + 0.4 * Math.sin(time * 20) : 1;
  return fadeIn * fadeOut * warning;
}

function drawRays(ctx, size, time) {
  const length = size * 2.2;
  const glow = ctx.createRadialGradient(0, 0, size * 0.5, 0, 0, length);
  glow.addColorStop(0, "rgba(255, 220, 90, 0.45)");
  glow.addColorStop(1, "rgba(255, 220, 90, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  const step = (Math.PI * 2) / RAY_COUNT;
  for (let i = 0; i < RAY_COUNT; i += 1) {
    const angle = time * 0.8 + i * step;
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, length, angle - step * 0.18, angle + step * 0.18);
    ctx.closePath();
  }
  ctx.fill();
}

function starPath(ctx, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outer : inner;
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
}

// Kendi ekseninde dönen altın para; yatay ölçek cos ile daralıp genişler.
function drawCoin(ctx, size, time) {
  const spin = Math.max(0.2, Math.abs(Math.cos(time * 2)));
  ctx.save();
  ctx.scale(spin, 1);
  ctx.shadowColor = "#facc15";
  ctx.shadowBlur = 24;
  const face = ctx.createRadialGradient(-size * 0.3, -size * 0.35, 0, 0, 0, size);
  face.addColorStop(0, "#fff7c9");
  face.addColorStop(0.45, "#f5b82e");
  face.addColorStop(1, "#a86a12");
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.lineWidth = size * 0.1;
  ctx.strokeStyle = "#ffe48a";
  ctx.stroke();

  starPath(ctx, size * 0.55, size * 0.24);
  ctx.fillStyle = "#c98a18";
  ctx.fill();
  ctx.lineWidth = size * 0.05;
  ctx.strokeStyle = "#fff1b3";
  ctx.stroke();
  ctx.restore();
}

function drawSparkles(ctx, size, time) {
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < SPARKLE_COUNT; i += 1) {
    const angle = time * 0.6 + (i * Math.PI * 2) / SPARKLE_COUNT;
    const twinkle = Math.max(0, Math.sin(time * 4 + i * 1.9));
    const distance = size * 1.5;
    ctx.save();
    ctx.translate(Math.cos(angle) * distance, Math.sin(angle) * distance);
    ctx.rotate(Math.PI / 4);
    starPath(ctx, size * 0.22 * twinkle, size * 0.05 * twinkle);
    ctx.fill();
    ctx.restore();
  }
}

export function drawShimmer(ctx, shimmer, time, radius) {
  if (!shimmer.active) return;
  const { x, y, age } = shimmer.active;
  const size = shimmerSize(radius) * (1 + 0.08 * Math.sin(time * 4));
  ctx.save();
  ctx.globalAlpha = shimmerAlpha(age, time);
  ctx.translate(x, y + Math.sin(time * 2) * BOB_AMOUNT);
  drawRays(ctx, size, time);
  drawCoin(ctx, size, time);
  drawSparkles(ctx, size, time);
  ctx.restore();
}
