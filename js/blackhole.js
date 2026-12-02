// Kara Delik: butonun arkasında yavaşça dönen girdap; altın parçacıklar spiral çizerek butona çekilir.
import { machineLevel } from "./tiers.js";

// Kol rengi (rgb) ve kademeye göre kol sayısı.
const TIERS = [
  { arm: "130, 90, 255", arms: 3 },
  { arm: "255, 80, 170", arms: 4 },
  { arm: "255, 160, 60", arms: 4 },
  { arm: "70, 210, 255", arms: 5 },
  { arm: "255, 255, 255", arms: 6 },
];
const PARTICLE_COLOR = "255, 210, 90";
const BASE_SIZE = 3;
const STEP_GROWTH = 0.25;
const TIER_GROWTH = 0.3;
const ROTATION_SPEED = 0.15;
const ARM_TWIST = 4;
const ARM_POINTS = 40;
// Kollar birkaç geçişte, dıştan içe kalınlaşan ve parlayan çizgilerle çizilir.
const ARM_PASSES = [
  { width: 0.3, alpha: 0.05 },
  { width: 0.14, alpha: 0.09 },
  { width: 0.05, alpha: 0.16 },
];
const PARTICLE_BASE = 18;
const PARTICLE_PER_TIER = 6;
const PARTICLE_SPEED = 0.15;
const GOLDEN_ANGLE = 2.39996;

function drawArms(ctx, x, y, size, rotation, tier) {
  const { arm, arms } = TIERS[tier];
  ctx.lineCap = "round";
  for (let index = 0; index < arms; index += 1) {
    const offset = rotation + (index / arms) * Math.PI * 2;
    ARM_PASSES.forEach(({ width, alpha }) => {
      ctx.strokeStyle = `rgba(${arm}, ${alpha})`;
      ctx.lineWidth = size * width * 0.35;
      ctx.beginPath();
      for (let point = 0; point <= ARM_POINTS; point += 1) {
        const t = point / ARM_POINTS;
        const r = size * (1 - t * 0.85);
        const angle = offset + t * ARM_TWIST;
        const px = x + Math.cos(angle) * r;
        const py = y + Math.sin(angle) * r;
        if (point === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
  }
}

function drawCore(ctx, x, y, size, tier) {
  const core = ctx.createRadialGradient(x, y, 0, x, y, size * 0.6);
  core.addColorStop(0, `rgba(${TIERS[tier].arm}, 0.25)`);
  core.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, x, y, size, time, tier) {
  const count = PARTICLE_BASE + tier * PARTICLE_PER_TIER;
  for (let index = 0; index < count; index += 1) {
    // progress 0'da dışta doğar, 1'de butona ulaşır.
    const progress = (time * PARTICLE_SPEED + index / count) % 1;
    const r = size * (1 - progress);
    const angle = time * ROTATION_SPEED * 2 + index * GOLDEN_ANGLE + progress * 5;
    ctx.fillStyle = `rgba(${PARTICLE_COLOR}, ${0.2 + 0.7 * progress})`;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * r, y + Math.sin(angle) * r, 1.2 + progress * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Arka plan katmanında, butonun merkezinde çizilir. */
export function drawBlackHole(ctx, time, { x, y, radius }, count) {
  if (count <= 0) return;
  const { tier, step } = machineLevel(count, TIERS.length);
  const size = radius * (BASE_SIZE + STEP_GROWTH * step + TIER_GROWTH * tier);
  drawCore(ctx, x, y, size, tier);
  drawArms(ctx, x, y, size, time * ROTATION_SPEED, tier);
  drawParticles(ctx, x, y, size, time, tier);
}
