// Butonun arkasındaki sahne: koyu degrade, nokta deseni, dönen ışık hüzmeleri, uçuşan parçacıklar.

const GRID_SPACING = 26;
const GRID_DOT_RADIUS = 1.2;
const RAY_COUNT = 12;
const RAY_WIDTH = 0.25;
const RAY_SPEED = 0.08;
const RAY_ALPHA = 0.06;
const RAY_FOCUS_ALPHA = 0.12;
const RAY_FOCUS_SPEEDUP = 4;
const MOTE_COUNT = 28;
const MOTE_SWAY = 12;
const MOTE_FOCUS_SPEEDUP = 3;
const DARKEN_INNER = 0.15;
const DARKEN_OUTER = 0.6;

const MOTES = Array.from({ length: MOTE_COUNT }, () => ({
  x: Math.random(),
  y: Math.random(),
  size: 1 + Math.random() * 2.5,
  speed: 8 + Math.random() * 22,
  phase: Math.random() * Math.PI * 2,
}));

let gridPattern = null;

function getGridPattern(ctx) {
  if (gridPattern) return gridPattern;
  const tile = document.createElement("canvas");
  tile.width = GRID_SPACING;
  tile.height = GRID_SPACING;
  const tileCtx = tile.getContext("2d");
  tileCtx.fillStyle = "rgba(255, 255, 255, 0.07)";
  tileCtx.beginPath();
  tileCtx.arc(GRID_SPACING / 2, GRID_SPACING / 2, GRID_DOT_RADIUS, 0, Math.PI * 2);
  tileCtx.fill();
  gridPattern = ctx.createPattern(tile, "repeat");
  return gridPattern;
}

function drawGradient(ctx, { width, height }, x, y) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, Math.max(width, height) * 0.8);
  gradient.addColorStop(0, "#41324a");
  gradient.addColorStop(0.45, "#252430");
  gradient.addColorStop(1, "#111217");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = getGridPattern(ctx);
  ctx.fillRect(0, 0, width, height);
}

function drawRays(ctx, scene, x, y) {
  const length = Math.hypot(scene.width, scene.height);
  const alpha = RAY_ALPHA + RAY_FOCUS_ALPHA * scene.focus;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, length * 0.6);
  gradient.addColorStop(0, `rgba(255, 90, 90, ${alpha})`);
  gradient.addColorStop(1, "rgba(255, 90, 90, 0)");

  const step = (Math.PI * 2) / RAY_COUNT;
  const half = step * RAY_WIDTH;
  const rotation = scene.time * RAY_SPEED * (1 + scene.focus * RAY_FOCUS_SPEEDUP);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  for (let i = 0; i < RAY_COUNT; i += 1) {
    const angle = rotation + i * step;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle - half) * length, y + Math.sin(angle - half) * length);
    ctx.lineTo(x + Math.cos(angle + half) * length, y + Math.sin(angle + half) * length);
    ctx.closePath();
  }
  ctx.fill();
}

function drawMotes(ctx, { width, height, time, focus }) {
  const travel = height + 40;
  MOTES.forEach(({ x, y, size, speed, phase }) => {
    const moteY = height + 20 - ((y * travel + time * speed * (1 + focus * MOTE_FOCUS_SPEEDUP)) % travel);
    const moteX = x * width + Math.sin(time * 0.5 + phase) * MOTE_SWAY;
    const alpha = 0.15 + 0.3 * (0.5 + 0.5 * Math.sin(time * 1.5 + phase));
    ctx.fillStyle = `rgba(255, 200, 170, ${alpha})`;
    ctx.beginPath();
    ctx.arc(moteX, moteY, size, 0, Math.PI * 2);
    ctx.fill();
  });
}

// Kombo arttıkça kenarlardan kararma; arka plan ve makinelerin üstüne çizilir.
export function drawDarken(ctx, scene, { x, y, radius }) {
  if (scene.focus < 0.01) return;
  const vignette = ctx.createRadialGradient(x, y, radius, x, y, Math.max(scene.width, scene.height) * 0.75);
  vignette.addColorStop(0, `rgba(5, 4, 8, ${DARKEN_INNER * scene.focus})`);
  vignette.addColorStop(1, `rgba(5, 4, 8, ${DARKEN_OUTER * scene.focus})`);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, scene.width, scene.height);
}

export function drawBackdrop(ctx, scene, { x, y }) {
  drawGradient(ctx, scene, x, y);
  drawRays(ctx, scene, x, y);
  drawMotes(ctx, scene);
}
