// Zaman Makinesi: butonun arkasında dönen dişliler ve butondan dışa açılan saat kadranlı "geçmişten basış" halkaları.
import { machineLevel } from "./tiers.js";

const TIERS = [
  { metal: ["#e2b07a", "#8a5a2b"], echo: "120, 220, 255" },
  { metal: ["#e5e7eb", "#6b7280"], echo: "160, 140, 255" },
  { metal: ["#fde68a", "#b7791f"], echo: "255, 210, 90" },
  { metal: ["#a7f3d0", "#047857"], echo: "110, 255, 190" },
  { metal: ["#f5d0fe", "#86198f"], echo: "255, 150, 240" },
];
// Dişlilerin butona göre konumu ve boyutu (buton yarıçapı cinsinden), dönüş hızı.
const GEARS = [
  { dx: -1.05, dy: -0.75, size: 0.62, teeth: 12, speed: 0.4 },
  { dx: 1.1, dy: -0.55, size: 0.5, teeth: 10, speed: -0.5 },
  { dx: -0.95, dy: 0.95, size: 0.45, teeth: 9, speed: -0.55 },
  { dx: 1.0, dy: 0.9, size: 0.55, teeth: 11, speed: 0.45 },
];
const BASE_GEARS = 2;
const STEP_GROWTH = 0.06;
const GEAR_ALPHA = 0.85;
const TOOTH_DEPTH = 0.18;
const ECHO_PERIOD = 1.8;
const ECHO_PERIOD_PER_TIER = 0.2;
const MIN_ECHO_PERIOD = 0.8;
const ECHO_START = 1.26;
const ECHO_GROWTH = 0.9;
const CLOCK_TICKS = 12;

function gearPath(ctx, radius, teeth) {
  const inner = radius * (1 - TOOTH_DEPTH);
  const step = (Math.PI * 2) / (teeth * 2);
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i += 1) {
    const r = i % 2 === 0 ? radius : inner;
    ctx.lineTo(Math.cos(i * step - step / 2) * r, Math.sin(i * step - step / 2) * r);
    ctx.lineTo(Math.cos(i * step + step / 2) * r, Math.sin(i * step + step / 2) * r);
  }
  ctx.closePath();
}

function drawGear(ctx, x, y, radius, teeth, angle, [light, dark]) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = GEAR_ALPHA;
  const metal = ctx.createLinearGradient(-radius, -radius, radius, radius);
  metal.addColorStop(0, light);
  metal.addColorStop(1, dark);
  gearPath(ctx, radius, teeth);
  // Kollar arasındaki dört boşluk; evenodd dolgu bunları delik olarak bırakır.
  for (let i = 0; i < 4; i += 1) {
    const holeX = Math.cos((i * Math.PI) / 2) * radius * 0.45;
    const holeY = Math.sin((i * Math.PI) / 2) * radius * 0.45;
    ctx.moveTo(holeX + radius * 0.17, holeY);
    ctx.arc(holeX, holeY, radius * 0.17, 0, Math.PI * 2);
  }
  ctx.fillStyle = metal;
  ctx.fill("evenodd");
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
  ctx.stroke();

  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Butonun arkasında, dünya katmanında (kamerayla yakınlaşır) çizilir. */
export function drawGears(ctx, time, { x, y, radius }, count) {
  if (count <= 0) return;
  const { tier, step } = machineLevel(count, TIERS.length);
  const scale = 1 + STEP_GROWTH * step;
  GEARS.slice(0, Math.min(GEARS.length, BASE_GEARS + tier)).forEach(({ dx, dy, size, teeth, speed }) => {
    drawGear(ctx, x + dx * radius, y + dy * radius, size * radius * scale, teeth, time * speed, TIERS[tier].metal);
  });
}

/** Butonun önünde, butondan dışa açılıp kaybolan saat kadranı halkası. */
export function drawTimeEchoes(ctx, time, { x, y, radius }, count) {
  if (count <= 0) return;
  const { tier } = machineLevel(count, TIERS.length);
  const period = Math.max(MIN_ECHO_PERIOD, ECHO_PERIOD - tier * ECHO_PERIOD_PER_TIER);
  const t = (time % period) / period;
  const ringRadius = radius * (ECHO_START + ECHO_GROWTH * t);
  const alpha = 0.55 * (1 - t);
  const color = TIERS[tier].echo;

  ctx.save();
  ctx.strokeStyle = `rgba(${color}, ${alpha})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([radius * 0.12, radius * 0.06]);
  ctx.beginPath();
  ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Saat kadranındaki 12 çizgi.
  for (let i = 0; i < CLOCK_TICKS; i += 1) {
    const angle = (i / CLOCK_TICKS) * Math.PI * 2;
    const inner = ringRadius - radius * (i % 3 === 0 ? 0.12 : 0.06);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
    ctx.lineTo(x + Math.cos(angle) * ringRadius, y + Math.sin(angle) * ringRadius);
    ctx.stroke();
  }
  ctx.restore();
}
