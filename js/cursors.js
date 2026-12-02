// Butonun etrafında dönen ve sırayla butona vuran imleçler:
// - Mekanik Kol: iç yörüngede işaret parmağıyla uzanan eldivenli eller.
// - Yardımcı Parmak: dış yörüngede ters yönde dönen klasik ok imleçleri.
import { mergeTiers } from "./tiers.js";

const CURSOR_COLORS = ["#ffffff", "#3b82f6", "#22c55e", "#facc15", "#a855f7", "#f97316"];
const MAX_VISIBLE_PER_ORBIT = 24;
const TRACK_GAP = 0.14;
const TRACK_DASH_SPEED = 20;
const TAP_SPEED = 3;
// Yüksek üs, vuruşu kısa ve sert yapar.
const TAP_SHARPNESS = 6;
const SPARK_THRESHOLD = 0.6;
const GLOW_BASE = 6;
const GLOW_PER_TIER = 4;
const OUTLINE_WIDTH = 1.6;
const OUTLINE_COLOR = "#101217";

// El çizimi; parmak ucu (0, 0), parmak -y yönünü gösterir, toplam yükseklik HAND_HEIGHT birim.
const HAND_HEIGHT = 31;
const KNUCKLES = [
  { x: 4.8, y: 11.5 },
  { x: 8.6, y: 11.5 },
  { x: 12, y: 12.5 },
];

// Klasik ok imleci; uç noktası (0, 0).
const ARROW_SHAPE = [[0, 0], [0, 17], [4, 13], [7, 20], [10, 19], [7, 12], [12, 12]];
const ARROW_HEIGHT = 20;
const ARROW_AXIS_ANGLE = Math.atan2(-14, -6);

function drawTrack(ctx, time, x, y, radius) {
  ctx.save();
  ctx.setLineDash([4, 9]);
  ctx.lineDashOffset = -time * TRACK_DASH_SPEED;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSpark(ctx, x, y, radius, color, tap) {
  const strength = (tap - SPARK_THRESHOLD) / (1 - SPARK_THRESHOLD);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = strength;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.07 * (0.5 + strength), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- El ---

/** Eldivenin parçaları: işaret parmağı, avuç, bükülü parmak boğumları, başparmak. */
function glovePath(ctx) {
  ctx.beginPath();
  ctx.roundRect(-3, 0, 6, 16, 3);
  ctx.roundRect(-4, 10, 18, 16, 5);
  KNUCKLES.forEach(({ x, y }) => {
    ctx.moveTo(x + 2.6, y);
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
  });
  ctx.ellipse(-4.5, 17, 3, 5.5, -0.4, 0, Math.PI * 2);
}

function drawHand(ctx, tipX, tipY, pointAngle, size, color, tier) {
  const scale = size / HAND_HEIGHT;
  ctx.save();
  ctx.translate(tipX, tipY);
  // Elin "yukarı" yönü (0, -1) butonun merkezine dönsün.
  ctx.rotate(pointAngle + Math.PI / 2);
  ctx.scale(scale, scale);
  ctx.lineJoin = "round";

  // Önce kalın kontur, sonra dolgu: parçalar birleşik tek el gibi görünür.
  glovePath(ctx);
  ctx.shadowColor = color;
  ctx.shadowBlur = GLOW_BASE + tier * GLOW_PER_TIER;
  ctx.lineWidth = OUTLINE_WIDTH * 2;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.stroke();
  ctx.shadowColor = "transparent";

  const fill = ctx.createLinearGradient(-4, 0, 14, 26);
  fill.addColorStop(0, "#ffffff");
  fill.addColorStop(0.5, tier === 0 ? "#f1f3f7" : color);
  fill.addColorStop(1, tier === 0 ? "#c9ced8" : color);
  ctx.fillStyle = fill;
  glovePath(ctx);
  ctx.fill();

  // Parmak boğumları arasındaki çizgiler ve tırnak parıltısı.
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = "rgba(16, 18, 23, 0.55)";
  ctx.beginPath();
  ctx.moveTo(6.7, 10);
  ctx.lineTo(6.7, 15);
  ctx.moveTo(10.4, 10.5);
  ctx.lineTo(10.4, 15.5);
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.beginPath();
  ctx.ellipse(-0.8, 3.5, 1, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bilekteki manşet; kademe rengini taşır.
  ctx.fillStyle = color;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = OUTLINE_WIDTH;
  ctx.beginPath();
  ctx.roundRect(-3, 25, 16, 6, 1.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// --- Ok ---

function drawArrow(ctx, tipX, tipY, pointAngle, size, color, tier) {
  const scale = size / ARROW_HEIGHT;
  ctx.save();
  ctx.translate(tipX, tipY);
  ctx.rotate(pointAngle - ARROW_AXIS_ANGLE);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ARROW_SHAPE.forEach(([px, py], index) => (index === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();

  const fill = ctx.createLinearGradient(0, 0, 0, ARROW_HEIGHT);
  fill.addColorStop(0, "#ffffff");
  fill.addColorStop(0.55, color);
  fill.addColorStop(1, color);
  // shadowBlur dönüşümden etkilenmez, piksel cinsindendir.
  ctx.shadowColor = color;
  ctx.shadowBlur = GLOW_BASE + tier * GLOW_PER_TIER;
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.lineJoin = "round";
  ctx.lineWidth = OUTLINE_WIDTH;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.stroke();
  ctx.restore();
}

// --- Yörüngeler ---

// distance/size/tapDepth buton yarıçapına oranla; speed negatifse ters yönde döner.
const ORBITS = {
  hands: { distance: 1.36, speed: 0.35, tapDepth: 0.16, size: 0.4, tierGrowth: 0.1, draw: drawHand, track: true },
  arrows: { distance: 2.0, speed: -0.22, tapDepth: 0.12, size: 0.3, tierGrowth: 0.12, draw: drawArrow, track: false },
};

function drawOrbit(ctx, time, x, y, radius, count, orbit) {
  const tiers = mergeTiers(count, CURSOR_COLORS.length).slice(0, MAX_VISIBLE_PER_ORBIT);
  if (tiers.length === 0) return;
  if (orbit.track) drawTrack(ctx, time, x, y, radius * (orbit.distance + TRACK_GAP));
  tiers.forEach((tier, index) => {
    const color = CURSOR_COLORS[tier];
    const angle = time * orbit.speed + (index / tiers.length) * Math.PI * 2;
    const tap = Math.max(0, Math.sin(time * TAP_SPEED + index * 1.7)) ** TAP_SHARPNESS;
    const distance = radius * (orbit.distance - orbit.tapDepth * tap);
    const size = radius * orbit.size * (1 + tier * orbit.tierGrowth);
    const tipX = x + Math.cos(angle) * distance;
    const tipY = y + Math.sin(angle) * distance;
    orbit.draw(ctx, tipX, tipY, angle + Math.PI, size, color, tier);
    if (tap > SPARK_THRESHOLD) drawSpark(ctx, tipX, tipY, radius, color, tap);
  });
}

/** @param {{ hands: number, arrows: number }} counts */
export function drawCursors(ctx, time, x, y, radius, counts) {
  drawOrbit(ctx, time, x, y, radius, counts.arrows, ORBITS.arrows);
  drawOrbit(ctx, time, x, y, radius, counts.hands, ORBITS.hands);
}
