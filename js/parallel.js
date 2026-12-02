// Paralel Evren: butonun çaprazlarında süzülen yarı saydam kopya butonlar; onlar da kendi başlarına basılır.
import { machineLevel } from "./tiers.js";

const TIERS = ["#a855f7", "#22d3ee", "#f472b6", "#4ade80", "#facc15"];
// Kopyaların butona göre konumu (buton yarıçapı cinsinden); kademe arttıkça sırayla eklenir.
const SLOTS = [
  { dx: -2.1, dy: 1.55 },
  { dx: 2.1, dy: 1.55 },
  { dx: -2.2, dy: -1.7 },
  { dx: 2.2, dy: -1.7 },
];
const BASE_SIZE = 0.42;
const STEP_GROWTH = 0.03;
const COPY_ALPHA = 0.72;
const BOB_SPEED = 1.4;
const BOB_AMOUNT = 0.08;
const PRESS_SPEED = 2.6;
const PRESS_SHARPNESS = 4;
const PRESS_DEPTH = 0.12;
const PORTAL_SPEED = 0.8;
const EDGE_MARGIN = 8;

function drawPortal(ctx, x, y, size, time, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * PORTAL_SPEED);
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([size * 0.25, size * 0.15]);
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 1.55, size * 1.45, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawLink(ctx, from, to, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 6]);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

function drawCopy(ctx, x, y, size, press, color) {
  ctx.save();
  ctx.globalAlpha = COPY_ALPHA;
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  // Çerçeve.
  ctx.fillStyle = "#1c1e26";
  ctx.beginPath();
  ctx.arc(x, y, size * 1.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Basılınca aşağı inen yüzey.
  const topY = y - size * PRESS_DEPTH * (1 - press);
  const face = ctx.createRadialGradient(x - size * 0.3, topY - size * 0.4, size * 0.05, x, topY, size);
  face.addColorStop(0, "#ffffff");
  face.addColorStop(0.35, color);
  face.addColorStop(1, color);
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(x, topY, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.beginPath();
  ctx.ellipse(x, topY - size * 0.45, size * 0.55, size * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Ekran katmanında, ana butonun arkasında çizilir; kopyalar ekran dışına taşmaz. */
export function drawParallel(ctx, scene, { x, y, radius }, count) {
  if (count <= 0) return;
  const { tier, step } = machineLevel(count, TIERS.length);
  const color = TIERS[tier];
  const size = radius * (BASE_SIZE + STEP_GROWTH * step);
  const limit = size * 1.6 + EDGE_MARGIN;

  SLOTS.slice(0, Math.min(SLOTS.length, tier + 1)).forEach(({ dx, dy }, index) => {
    const copyX = Math.min(Math.max(x + dx * radius, limit), scene.width - limit);
    const copyY = y + dy * radius + Math.sin(scene.time * BOB_SPEED + index) * radius * BOB_AMOUNT;
    const press = Math.max(0, Math.sin(scene.time * PRESS_SPEED + index * 1.3)) ** PRESS_SHARPNESS;
    drawLink(ctx, { x, y }, { x: copyX, y: copyY }, color);
    drawPortal(ctx, copyX, copyY, size, scene.time + index, color);
    drawCopy(ctx, copyX, copyY, size, press, color);
  });
}
