import { COMBO_MIN_DISPLAY } from "./config.js";
import { formatNumber } from "./format.js";
import { drawBackdrop, drawDarken } from "./background.js";
import { drawCursors } from "./cursors.js";
import { drawMachines } from "./machines.js";
import { drawRobots } from "./robots.js";
import { drawShimmer } from "./shimmer.js";
import { drawBlackHole } from "./blackhole.js";
import { drawCircuits } from "./circuits.js";
import { drawGears, drawTimeEchoes } from "./timemachine.js";
import { drawParallel } from "./parallel.js";
import { drawSatellites } from "./satellites.js";

const BUTTON_SCALE = 0.15;
const MIN_RADIUS = 55;
const MAX_RADIUS = 115;
const DEPTH_RATIO = 0.1;
const PRESS_TRAVEL = 0.8;
const PRESS_SPEED = 22;
const RELEASE_SPEED = 9;
const HOVER_SPEED = 10;
const BREATH_SPEED = 2;
const BREATH_AMOUNT = 0.012;
const PARTICLE_LIFE = 0.9;
const PARTICLE_RISE = 0.7;
const PARTICLE_SPREAD = 40;
const RIPPLE_LIFE = 0.5;
const RIPPLE_GROWTH = 0.6;
const MAX_FRAME_SECONDS = 0.1;

// Kombo arttıkça kamera butona yaklaşır.
const CAMERA_ZOOM = 0.3;
const FOCUS_SPEED = 4;
// Butonun arkasındaki kırmızı ışık: boşta hafifçe nabız gibi atar, komboyla güçlenir.
const GLOW_IDLE = 0.22;
const GLOW_PULSE = 0.08;
const GLOW_FOCUS = 0.4;
// Süreli bonus varken ekran kenarlarında nabız gibi atan altın ışık.
const BOOST_GLOW_SPEED = 3;
const BOOST_GLOW_ALPHA = 0.22;
const COMBO_FADE_SPEED = 6;
const COMBO_POP_DECAY = 7;
const COMBO_POP_SCALE = 0.35;

// Kombo kademesi ve kilometre taşı patlamaları.
const BURST_LIFE = 1.3;
const BURST_POP_END = 0.2;
const BURST_FADE_START = 0.75;
const BURST_MAX_WIDTH = 0.9;
const SHARD_COUNT = 26;
const SHARD_LIFE = 0.9;
const SHARD_SPEED = 420;
const SHARD_LIFT = 150;
const SHARD_GRAVITY = 700;
const SHAKE_STRENGTH = 10;
const SHAKE_DECAY = 8;

// Metal çerçevenin fırçalanmış görünümü için açıya göre değişen gri tonlar.
const METAL_STOPS = ["#a3a9b4", "#4b505a", "#d4d9e0", "#4b505a", "#8d939e", "#3f444d", "#d4d9e0", "#4b505a", "#a3a9b4"];

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const approach = (current, target, speed, dt) =>
  current + (target - current) * Math.min(1, speed * dt);
const easeOutBack = (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;

const EMPTY_COMBO = { count: 0, timeFraction: 0, intensity: 0, multiplier: 1, color: "#ffffff" };

export const createScene = () => ({
  width: 0,
  height: 0,
  press: 0,
  hover: 0,
  pressed: false,
  hovering: false,
  time: 0,
  // Oyuncu ayarları: ekran sarsıntısı ve kombo kamera yakınlaşması.
  options: { shake: true, zoom: true },
  focus: 0,
  boostGlow: 0,
  shake: 0,
  combo: EMPTY_COMBO,
  comboAlpha: 0,
  comboPop: 0,
  particles: [],
  ripples: [],
  bursts: [],
  shards: [],
});

export const resizeScene = (scene, width, height) => ({ ...scene, width, height });

export function buttonGeometry(scene) {
  const radius = clamp(Math.min(scene.width, scene.height) * BUTTON_SCALE, MIN_RADIUS, MAX_RADIUS);
  return { x: scene.width / 2, y: scene.height / 2 + radius * 0.15, radius };
}

export const setSceneOptions = (scene, { shake, zoom }) => ({ ...scene, options: { shake, zoom } });

const cameraZoom = (scene) => (scene.options.zoom ? 1 + scene.focus * CAMERA_ZOOM : 1);

export function isInsideButton(scene, x, y) {
  const { x: cx, y: cy, radius } = buttonGeometry(scene);
  return Math.hypot(x - cx, y - cy) <= radius * cameraZoom(scene);
}

export const setHovering = (scene, hovering) => ({ ...scene, hovering });

export const pressDown = (scene, x, y, amount) => ({
  ...scene,
  pressed: true,
  comboPop: 1,
  particles: [
    ...scene.particles,
    { x, y, text: `+${formatNumber(amount)}`, age: 0, drift: (Math.random() - 0.5) * PARTICLE_SPREAD },
  ],
  ripples: [...scene.ripples, { age: 0 }],
});

export const release = (scene) => ({ ...scene, pressed: false });

function createShards(x, y, color) {
  return Array.from({ length: SHARD_COUNT }, (_, index) => {
    const angle = (index / SHARD_COUNT) * Math.PI * 2 + Math.random() * 0.3;
    const speed = SHARD_SPEED * (0.5 + Math.random() * 0.7);
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - SHARD_LIFT,
      size: 3 + Math.random() * 4,
      color: index % 3 === 0 ? "#ffffff" : color,
      age: 0,
    };
  });
}

/**
 * Ekranın ortasında patlayan yazı, etrafa saçılan parçalar ve hafif sarsıntı.
 * @param {number} size yazı boyutu, buton yarıçapına oranla
 * @param {{ x: number, y: number }} [origin] parçaların saçıldığı nokta; verilmezse buton
 */
export function spawnBurst(scene, text, color, size, origin = buttonGeometry(scene)) {
  return {
    ...scene,
    shake: scene.options.shake ? scene.shake + SHAKE_STRENGTH : 0,
    bursts: [...scene.bursts, { text, color, size, age: 0, tilt: (Math.random() - 0.5) * 0.16 }],
    shards: [...scene.shards, ...createShards(origin.x, origin.y, color)],
  };
}

function moveShard(shard, dt) {
  return {
    ...shard,
    x: shard.x + shard.vx * dt,
    y: shard.y + shard.vy * dt,
    vy: shard.vy + SHARD_GRAVITY * dt,
    age: shard.age + dt,
  };
}

/**
 * @param {ReturnType<import("./combo.js").comboView>} combo
 * @param {boolean} boosting süreli bonus etkin mi
 */
export function updateScene(scene, rawDt, combo, boosting) {
  const dt = Math.min(rawDt, MAX_FRAME_SECONDS);
  const age = (item) => ({ ...item, age: item.age + dt });
  const comboVisible = combo.count >= COMBO_MIN_DISPLAY;
  return {
    ...scene,
    time: scene.time + dt,
    press: approach(scene.press, scene.pressed ? 1 : 0, scene.pressed ? PRESS_SPEED : RELEASE_SPEED, dt),
    hover: approach(scene.hover, scene.hovering ? 1 : 0, HOVER_SPEED, dt),
    focus: approach(scene.focus, combo.intensity, FOCUS_SPEED, dt),
    boostGlow: approach(scene.boostGlow, boosting ? 1 : 0, BOOST_GLOW_SPEED, dt),
    shake: scene.shake * Math.exp(-SHAKE_DECAY * dt),
    // Kombo bitince son değer ekranda kalır ve yavaşça kaybolur.
    combo: comboVisible ? combo : scene.combo,
    comboAlpha: approach(scene.comboAlpha, comboVisible ? 1 : 0, COMBO_FADE_SPEED, dt),
    comboPop: scene.comboPop * Math.exp(-COMBO_POP_DECAY * dt),
    particles: scene.particles.map(age).filter((p) => p.age < PARTICLE_LIFE),
    ripples: scene.ripples.map(age).filter((r) => r.age < RIPPLE_LIFE),
    bursts: scene.bursts.map(age).filter((b) => b.age < BURST_LIFE),
    shards: scene.shards.map((s) => moveShard(s, dt)).filter((s) => s.age < SHARD_LIFE),
  };
}

// --- Çizim ---

function circlePath(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
}

function drawGlow(ctx, scene, x, y, radius) {
  const pulse = 0.5 + 0.5 * Math.sin(scene.time * BREATH_SPEED);
  const alpha = GLOW_IDLE + GLOW_PULSE * pulse + GLOW_FOCUS * scene.focus;
  const glow = ctx.createRadialGradient(x, y, radius, x, y, radius * 2.6);
  glow.addColorStop(0, `rgba(255, 45, 45, ${alpha})`);
  glow.addColorStop(1, "rgba(255, 45, 45, 0)");
  ctx.fillStyle = glow;
  circlePath(ctx, x, y, radius * 2.6);
  ctx.fill();
}

function drawFloorShadow(ctx, x, y, radius) {
  ctx.save();
  ctx.translate(x, y + radius * 1.22);
  ctx.scale(1, 0.22);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.4);
  shadow.addColorStop(0, "rgba(0, 0, 0, 0.55)");
  shadow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = shadow;
  circlePath(ctx, 0, 0, radius * 1.4);
  ctx.fill();
  ctx.restore();
}

function metalGradient(ctx, x, y, radius) {
  if (!ctx.createConicGradient) {
    const linear = ctx.createLinearGradient(x, y - radius, x, y + radius);
    linear.addColorStop(0, "#c9ced6");
    linear.addColorStop(1, "#3f444d");
    return linear;
  }
  const conic = ctx.createConicGradient(-Math.PI / 4, x, y);
  METAL_STOPS.forEach((color, index) => conic.addColorStop(index / (METAL_STOPS.length - 1), color));
  return conic;
}

function drawHousing(ctx, x, y, radius) {
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
  ctx.shadowBlur = radius * 0.3;
  ctx.shadowOffsetY = radius * 0.1;
  ctx.fillStyle = metalGradient(ctx, x, y, radius);
  circlePath(ctx, x, y, radius * 1.26);
  ctx.fill();
  ctx.restore();

  // Üst kenara vuran ışık.
  ctx.lineCap = "round";
  ctx.lineWidth = radius * 0.025;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.245, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // İçe gömük eğim: üst koyu, alt açık.
  const bevel = ctx.createLinearGradient(x, y - radius * 1.14, x, y + radius * 1.14);
  bevel.addColorStop(0, "#14161b");
  bevel.addColorStop(1, "#6a707b");
  ctx.fillStyle = bevel;
  circlePath(ctx, x, y, radius * 1.14);
  ctx.fill();

  const well = ctx.createRadialGradient(x, y + radius * 0.1, radius * 0.6, x, y, radius * 1.1);
  well.addColorStop(0, "#2a0404");
  well.addColorStop(1, "#050506");
  ctx.fillStyle = well;
  circlePath(ctx, x, y, radius * 1.08);
  ctx.fill();
}

function drawButtonSide(ctx, x, topY, bottomY, radius) {
  const side = ctx.createLinearGradient(x - radius, 0, x + radius, 0);
  side.addColorStop(0, "#6a0606");
  side.addColorStop(0.5, "#b51313");
  side.addColorStop(1, "#5a0505");
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.arc(x, bottomY, radius, 0, Math.PI);
  ctx.lineTo(x - radius, topY);
  ctx.arc(x, topY, radius, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
}

function drawButtonTop(ctx, x, y, radius, hover, press) {
  const face = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.4, radius * 0.05, x, y, radius * 1.05);
  face.addColorStop(0, "#ff9e8f");
  face.addColorStop(0.35, "#ff3b30");
  face.addColorStop(0.8, "#c8110e");
  face.addColorStop(1, "#8e0909");
  ctx.fillStyle = face;
  circlePath(ctx, x, y, radius);
  ctx.fill();

  ctx.save();
  circlePath(ctx, x, y, radius);
  ctx.clip();
  // Basınca yüzey biraz kararır, üstüne gelince aydınlanır.
  ctx.fillStyle = `rgba(50, 0, 0, ${0.25 * press})`;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.fillStyle = `rgba(255, 255, 255, ${0.1 * hover})`;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  // Alt kenarda iç gölge.
  const inner = ctx.createRadialGradient(x, y - radius * 0.25, radius * 0.85, x, y - radius * 0.25, radius * 1.3);
  inner.addColorStop(0, "rgba(60, 0, 0, 0)");
  inner.addColorStop(1, "rgba(60, 0, 0, 0.55)");
  ctx.fillStyle = inner;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();

  // Alt kenardan yansıyan ışık.
  ctx.lineCap = "round";
  ctx.lineWidth = radius * 0.035;
  ctx.strokeStyle = "rgba(255, 170, 160, 0.18)";
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.9, Math.PI * 0.32, Math.PI * 0.68);
  ctx.stroke();

  ctx.lineWidth = Math.max(1, radius * 0.02);
  ctx.strokeStyle = "rgba(60, 0, 0, 0.5)";
  circlePath(ctx, x, y, radius);
  ctx.stroke();

  const shine = ctx.createLinearGradient(x, y - radius * 0.88, x, y - radius * 0.1);
  shine.addColorStop(0, "rgba(255, 255, 255, 0.7)");
  shine.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = shine;
  ctx.beginPath();
  ctx.ellipse(x, y - radius * 0.46, radius * 0.6, radius * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  const spotX = x - radius * 0.32;
  const spotY = y - radius * 0.55;
  const spot = ctx.createRadialGradient(spotX, spotY, 0, spotX, spotY, radius * 0.14);
  spot.addColorStop(0, "rgba(255, 255, 255, 0.9)");
  spot.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = spot;
  circlePath(ctx, spotX, spotY, radius * 0.14);
  ctx.fill();
}

function drawRipples(ctx, ripples, x, y, radius) {
  ripples.forEach(({ age }) => {
    const t = age / RIPPLE_LIFE;
    ctx.strokeStyle = `rgba(255, 90, 80, ${0.6 * (1 - t)})`;
    ctx.lineWidth = radius * 0.05 * (1 - t);
    circlePath(ctx, x, y, radius * (1.26 + RIPPLE_GROWTH * t));
    ctx.stroke();
  });
}

function strokedText(ctx, text, x, y, fontSize, color) {
  ctx.font = `900 ${Math.round(fontSize)}px system-ui, sans-serif`;
  ctx.lineJoin = "round";
  ctx.lineWidth = fontSize * 0.16;
  ctx.strokeStyle = "rgba(20, 10, 20, 0.85)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawParticles(ctx, particles, radius) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  particles.forEach(({ x, y, text, age, drift }) => {
    const t = age / PARTICLE_LIFE;
    const eased = 1 - (1 - t) ** 2;
    ctx.globalAlpha = 1 - t;
    strokedText(ctx, text, x + drift * eased, y - radius * PARTICLE_RISE * eased, radius * 0.2, "#ffe08a");
  });
  ctx.globalAlpha = 1;
}

function drawShards(ctx, shards) {
  shards.forEach(({ x, y, size, color, age }) => {
    ctx.globalAlpha = 1 - age / SHARD_LIFE;
    ctx.fillStyle = color;
    circlePath(ctx, x, y, size);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawCombo(ctx, scene, { x, y, radius }) {
  if (scene.comboAlpha < 0.01) return;
  const { count, timeFraction, multiplier, color } = scene.combo;
  const top = Math.max(y - radius * cameraZoom(scene) * 1.26 - radius * 0.75, radius * 0.9 + 70);
  const scale = 1 + scene.comboPop * COMBO_POP_SCALE;

  ctx.save();
  ctx.globalAlpha = scene.comboAlpha;
  ctx.translate(x, top);
  ctx.scale(scale, scale);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  strokedText(ctx, String(count), 0, 0, radius * 0.5, color);
  const label = multiplier > 1 ? `KOMBO ×${multiplier} gold` : "KOMBO";
  strokedText(ctx, label, 0, radius * 0.38, radius * 0.17, "#ffffff");

  const barWidth = radius * 1.1;
  const barHeight = radius * 0.05;
  ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
  ctx.fillRect(-barWidth / 2, radius * 0.55, barWidth, barHeight);
  ctx.fillStyle = color;
  ctx.fillRect(-barWidth / 2, radius * 0.55, barWidth * timeFraction, barHeight);
  ctx.restore();
}

function burstTransform(t) {
  if (t < BURST_POP_END) return { scale: easeOutBack(t / BURST_POP_END), alpha: 1 };
  if (t < BURST_FADE_START) return { scale: 1, alpha: 1 };
  const fade = (t - BURST_FADE_START) / (1 - BURST_FADE_START);
  return { scale: 1 + fade * 0.5, alpha: 1 - fade };
}

function drawBursts(ctx, scene, { x, y, radius }) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  scene.bursts.forEach(({ text, color, size, age, tilt }) => {
    const t = age / BURST_LIFE;
    const { scale, alpha } = burstTransform(t);
    const fontSize = radius * size;
    ctx.font = `900 ${Math.round(fontSize)}px system-ui, sans-serif`;
    // Uzun yazılar ekrana sığsın.
    const fit = Math.min(1, (scene.width * BURST_MAX_WIDTH) / ctx.measureText(text).width);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y - radius * 0.2 - t * radius * 0.4);
    ctx.rotate(tilt);
    ctx.scale(scale * fit, scale * fit);
    strokedText(ctx, text, 0, 0, fontSize, color);
    ctx.restore();
  });
}

function drawBoostAura(ctx, scene, { x, y }) {
  if (scene.boostGlow < 0.01) return;
  const pulse = 0.7 + 0.3 * Math.sin(scene.time * 4);
  const aura = ctx.createRadialGradient(x, y, Math.min(scene.width, scene.height) * 0.35, x, y, Math.max(scene.width, scene.height) * 0.75);
  aura.addColorStop(0, "rgba(245, 184, 46, 0)");
  aura.addColorStop(1, `rgba(245, 184, 46, ${BOOST_GLOW_ALPHA * scene.boostGlow * pulse})`);
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, scene.width, scene.height);
}

// Butonun çevresindeki her şey kamerayla birlikte yakınlaşır ve sarsılır.
function drawWorld(ctx, scene, geometry, visuals) {
  const { x, y, radius: baseRadius } = geometry;
  const breath = 1 + Math.sin(scene.time * BREATH_SPEED) * BREATH_AMOUNT * (1 - scene.press);
  const radius = baseRadius * breath;
  const depth = baseRadius * DEPTH_RATIO;
  const topY = y - depth * (1 - scene.press * PRESS_TRAVEL);
  const zoom = cameraZoom(scene);
  const shakeX = (Math.random() - 0.5) * scene.shake;
  const shakeY = (Math.random() - 0.5) * scene.shake;

  ctx.save();
  ctx.translate(x + shakeX, y + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-x, -y);
  drawGlow(ctx, scene, x, y, baseRadius);
  drawGears(ctx, scene.time, geometry, visuals.gears);
  drawFloorShadow(ctx, x, y, baseRadius);
  drawRipples(ctx, scene.ripples, x, y, baseRadius);
  drawSatellites(ctx, scene.time, geometry, visuals.satellites, "back");
  drawHousing(ctx, x, y, baseRadius);
  drawButtonSide(ctx, x, topY, y, radius);
  drawButtonTop(ctx, x, topY, radius, scene.hover, scene.press);
  drawTimeEchoes(ctx, scene.time, geometry, visuals.gears);
  drawCursors(ctx, scene.time, x, y, baseRadius, visuals);
  drawSatellites(ctx, scene.time, geometry, visuals.satellites, "front");
  ctx.restore();
}

/**
 * @param {Record<keyof import("./config.js").VISUAL_UPGRADE_IDS, number>} visuals
 *   görselleştirilen geliştirme adetleri
 * @param {ReturnType<import("./shimmer.js").createShimmer>} shimmer
 */
export function drawScene(ctx, scene, visuals, shimmer) {
  const geometry = buttonGeometry(scene);
  const zoom = cameraZoom(scene);
  drawBackdrop(ctx, scene, geometry);
  drawBlackHole(ctx, scene.time, geometry, visuals.blackHole);
  drawCircuits(ctx, scene, geometry, visuals.circuits);
  drawMachines(ctx, scene, geometry, zoom, visuals);
  drawParallel(ctx, scene, geometry, visuals.parallel);
  drawDarken(ctx, scene, geometry);
  drawBoostAura(ctx, scene, geometry);
  drawWorld(ctx, scene, geometry, visuals);
  drawRobots(ctx, scene, geometry, zoom, visuals.robots);
  drawShimmer(ctx, shimmer, scene.time, geometry.radius);
  drawShards(ctx, scene.shards);
  drawParticles(ctx, scene.particles, geometry.radius);
  drawCombo(ctx, scene, geometry);
  drawBursts(ctx, scene, geometry);
}
