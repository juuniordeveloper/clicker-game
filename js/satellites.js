// Uydu Basıcı: butonun etrafında eğik bir yörüngede dönen uydular.
// Yörüngenin arka yarısında butonun arkasında kalır, ön yarısında butona ışın atar.
// 5 uydu birleşip bir üst kademede tek uydu olur (panel rengi değişir).
import { mergeTiers } from "./tiers.js";

const PANEL_COLORS = ["#3b82f6", "#14b8a6", "#8b5cf6", "#eab308", "#e2e8f0"];
const BODY_COLOR = "#d4a017";
const MAX_VISIBLE = 6;
// Yörünge, buton yarıçapı cinsinden; ry küçük olduğu için yandan bakılan bir halka gibi görünür.
const ORBIT_RX = 2.2;
const ORBIT_RY = 0.5;
const ORBIT_LIFT = 0.3;
const ORBIT_SPEED = 0.4;
// Çizimler "birim" cinsinden; 1 birim = buton yarıçapı × UNIT_SCALE piksel.
const UNIT_SCALE = 0.026;
const TIER_GROWTH = 0.1;
const DEPTH_SCALE = 0.15;
const BEAM_PERIOD = 3;
const BEAM_DURATION = 0.3;
const BEAM_COLOR = "120, 230, 255";
const BLINK_SPEED = 4;

function satellitePosition(index, total, time, { x, y, radius }) {
  const angle = time * ORBIT_SPEED + (index / total) * Math.PI * 2;
  // depth > 0: yörüngenin ön yarısı (izleyiciye yakın).
  const depth = Math.sin(angle);
  return {
    x: x + Math.cos(angle) * radius * ORBIT_RX,
    y: y - radius * ORBIT_LIFT + depth * radius * ORBIT_RY,
    depth,
  };
}

function drawBeam(ctx, from, to, strength) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = strength;
  ctx.lineCap = "round";
  ctx.shadowColor = `rgb(${BEAM_COLOR})`;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = `rgba(${BEAM_COLOR}, 0.8)`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

function drawPanel(ctx, left, color) {
  const panel = ctx.createLinearGradient(left, -3.5, left + 10, 3.5);
  panel.addColorStop(0, "#ffffff");
  panel.addColorStop(0.3, color);
  panel.addColorStop(1, color);
  ctx.fillStyle = panel;
  ctx.fillRect(left, -3.5, 10, 7);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
  ctx.lineWidth = 0.6;
  ctx.strokeRect(left, -3.5, 10, 7);
  // Güneş paneli hücreleri.
  ctx.beginPath();
  for (let i = 1; i < 4; i += 1) {
    ctx.moveTo(left + i * 2.5, -3.5);
    ctx.lineTo(left + i * 2.5, 3.5);
  }
  ctx.moveTo(left, 0);
  ctx.lineTo(left + 10, 0);
  ctx.stroke();
}

function drawSatellite(ctx, time, index, tier) {
  const color = PANEL_COLORS[tier];
  // Paneller gövdeye kollarla bağlı.
  ctx.strokeStyle = "#9aa0ab";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.lineTo(7, 0);
  ctx.stroke();
  drawPanel(ctx, -17, color);
  drawPanel(ctx, 7, color);

  const body = ctx.createLinearGradient(0, -5, 0, 5);
  body.addColorStop(0, "#fff1b3");
  body.addColorStop(1, BODY_COLOR);
  ctx.fillStyle = body;
  ctx.strokeStyle = "#101217";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-5, -4.5, 10, 9, 1.5);
  ctx.fill();
  ctx.stroke();

  // Alt tarafta butona bakan çanak anten.
  ctx.fillStyle = "#e5e7eb";
  ctx.beginPath();
  ctx.ellipse(0, 6.5, 3.5, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const blink = 0.5 + 0.5 * Math.sin(time * BLINK_SPEED + index * 2);
  ctx.fillStyle = `rgba(255, 80, 80, ${0.4 + 0.6 * blink})`;
  ctx.beginPath();
  ctx.arc(0, -6, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Dünya katmanında iki kez çağrılır: layer "back" butondan önce, "front" butondan sonra.
 * @param {"back"|"front"} layer
 */
export function drawSatellites(ctx, time, geometry, count, layer) {
  const tiers = mergeTiers(count, PANEL_COLORS.length).slice(0, MAX_VISIBLE);
  const { x, y, radius } = geometry;

  tiers.forEach((tier, index) => {
    const position = satellitePosition(index, tiers.length, time, geometry);
    const isFront = position.depth >= 0;
    if (isFront !== (layer === "front")) return;

    const scale = radius * UNIT_SCALE * (1 + TIER_GROWTH * tier) * (1 + DEPTH_SCALE * position.depth);
    const phase = (time + (index / tiers.length) * BEAM_PERIOD) % BEAM_PERIOD;
    if (isFront && phase < BEAM_DURATION) {
      drawBeam(ctx, { x: position.x, y: position.y + 6.5 * scale }, { x, y: y - radius * 0.2 }, 1 - phase / BEAM_DURATION);
    }
    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.scale(scale, scale);
    // Arkada kalanlar biraz soluk.
    ctx.globalAlpha = isFront ? 1 : 0.7;
    drawSatellite(ctx, time, index, tier);
    ctx.restore();
  });
}
