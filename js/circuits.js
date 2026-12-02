// Yapay Zekâ Çekirdeği: butondan ekran kenarlarına uzanan devre yolları; veri ışıkları kenardan butona akar.
import { machineLevel } from "./tiers.js";

const COLORS = ["#22c55e", "#22d3ee", "#e879f9", "#facc15", "#f8fafc"];
const BASE_TRACES = 4;
const TRACES_PER_STEP = 2;
const TRACES_PER_TIER = 2;
const MAX_TRACES = 16;
// Yolun butona yakın ucu ve kırıldığı nokta, buton yarıçapı cinsinden.
const INNER_DISTANCE = 1.5;
const BEND_DISTANCE = [2.3, 3.1];
const ANGLE_OFFSET = 0.3;
const TRACE_ALPHA = 0.28;
const PULSES_PER_TRACE = 2;
const PULSE_SPEED = 0.35;
const PULSE_SIZE = 2.6;
const PAD_RADIUS = 3;

/**
 * Bir yolun köşe noktaları: butona yakın uç, kırılma noktası, ekran kenarı.
 * Kırıldıktan sonra yatay ya da dikey (hangisi baskınsa) kenara gider.
 */
function tracePoints(index, count, scene, { x, y, radius }) {
  const angle = ANGLE_OFFSET + (index / count) * Math.PI * 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const bend = radius * BEND_DISTANCE[index % BEND_DISTANCE.length];
  const inner = { x: x + cos * radius * INNER_DISTANCE, y: y + sin * radius * INNER_DISTANCE };
  const corner = { x: x + cos * bend, y: y + sin * bend };
  const edge =
    Math.abs(cos) > Math.abs(sin)
      ? { x: cos > 0 ? scene.width : 0, y: corner.y }
      : { x: corner.x, y: sin > 0 ? scene.height : 0 };
  return [edge, corner, inner];
}

/** Çoklu çizgi üzerinde 0..1 arası bir noktanın konumu. */
function pointAlong(points, t) {
  const lengths = points.slice(1).map((point, i) => Math.hypot(point.x - points[i].x, point.y - points[i].y));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let distance = t * total;
  for (let i = 0; i < lengths.length; i += 1) {
    if (distance <= lengths[i]) {
      const ratio = lengths[i] === 0 ? 0 : distance / lengths[i];
      return {
        x: points[i].x + (points[i + 1].x - points[i].x) * ratio,
        y: points[i].y + (points[i + 1].y - points[i].y) * ratio,
      };
    }
    distance -= lengths[i];
  }
  return points[points.length - 1];
}

function drawTrace(ctx, points, color) {
  ctx.globalAlpha = TRACE_ALPHA;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  points.forEach((point, i) => (i === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y)));
  ctx.stroke();
  // Kırılma noktasında ve uçta lehim pedi.
  ctx.globalAlpha = TRACE_ALPHA * 1.6;
  ctx.fillStyle = color;
  points.slice(1).forEach((point) => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, PAD_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawPulses(ctx, points, color, time, index) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  for (let pulse = 0; pulse < PULSES_PER_TRACE; pulse += 1) {
    const t = (time * PULSE_SPEED + pulse / PULSES_PER_TRACE + index * 0.37) % 1;
    const { x, y } = pointAlong(points, t);
    ctx.fillRect(x - PULSE_SIZE, y - PULSE_SIZE, PULSE_SIZE * 2, PULSE_SIZE * 2);
  }
  ctx.restore();
}

/** Arka plan katmanında çizilir. */
export function drawCircuits(ctx, scene, geometry, count) {
  if (count <= 0) return;
  const { tier, step } = machineLevel(count, COLORS.length);
  const color = COLORS[tier];
  const traces = Math.min(MAX_TRACES, BASE_TRACES + step * TRACES_PER_STEP + tier * TRACES_PER_TIER);
  for (let index = 0; index < traces; index += 1) {
    const points = tracePoints(index, traces, scene, geometry);
    drawTrace(ctx, points, color);
    drawPulses(ctx, points, color, scene.time, index);
  }
}
