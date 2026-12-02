// Buton Fabrikası (sağ alt, borularla) ve Kuantum Basıcı (sol alt, kablolarla) görselleri.
// Her 5 alımda bir üst kademeye geçip şekil ve renk değiştirir; aradaki alımlarda yavaşça büyür.
import { machineLevel } from "./tiers.js";

const GROWTH_STEP = 0.05;
const TIER_GROWTH = 0.04;
// Çizimler "birim" cinsinden; 1 birim = buton yarıçapı × UNIT_SCALE piksel.
const UNIT_SCALE = 0.018;
const EDGE_MARGIN = 16;
// Boru/kablonun butona bağlandığı nokta: butonun altı, merkezden biraz yana.
const LINK_OFFSET = 0.35;
const LINK_DEPTH = 1.15;

const FACTORY_HALF_WIDTH = 30;
const FACTORY_HEIGHT = 34;
const FACTORY_OUTLET_Y = -8;
const PIPE_WIDTH = 7;
const PIPE_CORNER = 18;
const PIPE_FLOW_SPEED = 40;
const CHIMNEYS = [
  { x: 18, height: 20 },
  { x: 4, height: 15 },
  { x: -14, height: 24 },
];
const SMOKE_PUFFS = 5;
const SMOKE_SPEED = 0.35;
const SMOKE_RISE = 36;

const QUANTUM_HALF_WIDTH = 26;
const QUANTUM_OUTLET = { x: 20, y: -4 };
const ORB_Y = -50;
const ORB_RADIUS = 9;
const CABLE_WIDTH = 3;
const CABLE_SAG = 10;
const CABLE_PULSE_SPEED = 0.6;
const CABLE_SPREAD = 0.08;

const FACTORY_TIERS = [
  { wall: "#8b4a3c", trim: "#5e2e25", roof: "#3a2420", pipe: "#9aa0ab", flow: "#ffb347" },
  { wall: "#3d6b8f", trim: "#284a66", roof: "#1f3042", pipe: "#5fa8d3", flow: "#7fd4ff" },
  { wall: "#3f7d5a", trim: "#2a5940", roof: "#1d3a2a", pipe: "#56c48d", flow: "#9dffb0" },
  { wall: "#9a7a24", trim: "#6b5416", roof: "#3f310c", pipe: "#e0b43c", flow: "#fff0a0" },
  { wall: "#6a3d8f", trim: "#4a2866", roof: "#2c1840", pipe: "#a86ee0", flow: "#f0c0ff" },
];

const QUANTUM_TIERS = [
  { core: "#22d3ee", accent: "#0e7490" },
  { core: "#a78bfa", accent: "#5b21b6" },
  { core: "#f472b6", accent: "#9d174d" },
  { core: "#facc15", accent: "#a16207" },
  { core: "#f8fafc", accent: "#64748b" },
];

const unitScale = (radius, { tier, step }) =>
  radius * UNIT_SCALE * (1 + GROWTH_STEP * step) * (1 + TIER_GROWTH * tier);

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
}

// --- Fabrika ---

/** Önce yatay ilerleyip köşede yumuşakça yukarı kıvrılan boru yolu. */
function pipePath(ctx, start, end) {
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  const corner = Math.min(PIPE_CORNER * 2, Math.abs(start.x - end.x), start.y - end.y);
  if (corner <= 0) {
    ctx.lineTo(end.x, end.y);
    return;
  }
  const direction = Math.sign(end.x - start.x);
  ctx.lineTo(end.x - direction * corner, start.y);
  ctx.quadraticCurveTo(end.x, start.y, end.x, start.y - corner);
  ctx.lineTo(end.x, end.y);
}

function drawPipe(ctx, time, start, end, width, colors) {
  const stroke = (lineWidth, style, dash = []) => {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = style;
    ctx.setLineDash(dash);
    pipePath(ctx, start, end);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineJoin = "round";
  stroke(width + 4, "#0b0c10");
  stroke(width, colors.pipe);
  stroke(width * 0.22, "rgba(255, 255, 255, 0.35)");
  // Borunun içinden butona akan enerji.
  ctx.lineDashOffset = -time * PIPE_FLOW_SPEED;
  ctx.shadowColor = colors.flow;
  ctx.shadowBlur = 10;
  stroke(width * 0.4, colors.flow, [width * 0.8, width * 2.2]);
  ctx.restore();
}

function drawSmoke(ctx, time, x, y, seed) {
  for (let puff = 0; puff < SMOKE_PUFFS; puff += 1) {
    const progress = (time * SMOKE_SPEED + puff / SMOKE_PUFFS + seed * 0.37) % 1;
    ctx.fillStyle = `rgba(205, 205, 215, ${0.28 * (1 - progress)})`;
    circle(
      ctx,
      x + Math.sin(progress * 4 + seed) * 3 + progress * 8,
      y - progress * SMOKE_RISE,
      2 + progress * 5,
    );
    ctx.fill();
  }
}

function drawRoof(ctx, tier, colors) {
  const top = -FACTORY_HEIGHT;
  if (tier === 0) {
    ctx.fillStyle = colors.roof;
    ctx.fillRect(-FACTORY_HALF_WIDTH - 3, top - 4, FACTORY_HALF_WIDTH * 2 + 6, 5);
    return;
  }
  // Üst kademelerde camlı testere dişi çatı.
  const teeth = 3;
  const toothWidth = (FACTORY_HALF_WIDTH * 2) / teeth;
  for (let i = 0; i < teeth; i += 1) {
    const left = -FACTORY_HALF_WIDTH + i * toothWidth;
    ctx.fillStyle = colors.roof;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, top - 12);
    ctx.lineTo(left + toothWidth, top);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors.flow;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(left + 1.5, top - 1);
    ctx.lineTo(left + 1.5, top - 9);
    ctx.lineTo(left + 9, top - 1);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawFactoryBody(ctx, time, { tier }) {
  const colors = FACTORY_TIERS[tier];
  const chimneys = CHIMNEYS.slice(0, Math.min(CHIMNEYS.length, tier + 1));

  chimneys.forEach(({ x, height }) => {
    ctx.fillStyle = colors.trim;
    ctx.fillRect(x - 3, -FACTORY_HEIGHT - height, 6, height);
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(x - 3.5, -FACTORY_HEIGHT - height, 7, 2.5);
  });

  const wall = ctx.createLinearGradient(0, -FACTORY_HEIGHT, 0, 0);
  wall.addColorStop(0, colors.wall);
  wall.addColorStop(1, colors.trim);
  ctx.fillStyle = wall;
  ctx.fillRect(-FACTORY_HALF_WIDTH, -FACTORY_HEIGHT, FACTORY_HALF_WIDTH * 2, FACTORY_HEIGHT);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
  ctx.strokeRect(-FACTORY_HALF_WIDTH, -FACTORY_HEIGHT, FACTORY_HALF_WIDTH * 2, FACTORY_HEIGHT);
  drawRoof(ctx, tier, colors);

  // Pencerelerde titreşen ışık.
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 3 + col * 1.3 + row * 2.1);
      ctx.fillStyle = colors.flow;
      ctx.fillRect(-25 + col * 13, -29 + row * 10, 8, 6);
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#14151a";
  ctx.fillRect(-5, -12, 10, 12);

  chimneys.forEach(({ x, height }, index) => drawSmoke(ctx, time, x, -FACTORY_HEIGHT - height, index));
}

function drawFactory(ctx, time, scene, radius, link, count) {
  const level = machineLevel(count, FACTORY_TIERS.length);
  const scale = unitScale(radius, level);
  const baseX = scene.width - FACTORY_HALF_WIDTH * scale - EDGE_MARGIN;
  const baseY = scene.height - EDGE_MARGIN;
  const outlet = { x: baseX - FACTORY_HALF_WIDTH * scale, y: baseY + FACTORY_OUTLET_Y * scale };

  drawPipe(ctx, time, outlet, link, PIPE_WIDTH * scale, FACTORY_TIERS[level.tier]);
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(scale, scale);
  drawFactoryBody(ctx, time, level);
  ctx.restore();
}

// --- Kuantum Basıcı ---

function bezierPoint(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y };
}

function drawCable(ctx, time, start, end, scale, colors, index) {
  const control1 = { x: start.x + (end.x - start.x) * 0.5, y: start.y + CABLE_SAG * scale };
  const control2 = { x: end.x, y: end.y + (start.y - end.y) * 0.6 };
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.bezierCurveTo(control1.x, control1.y, control2.x, control2.y, end.x, end.y);
  };

  ctx.lineCap = "round";
  ctx.lineWidth = CABLE_WIDTH * scale;
  ctx.strokeStyle = "#16181e";
  path();
  ctx.stroke();
  ctx.lineWidth = CABLE_WIDTH * scale * 0.35;
  ctx.strokeStyle = colors.accent;
  path();
  ctx.stroke();

  // Kablo boyunca butona koşan enerji topları.
  ctx.save();
  ctx.shadowColor = colors.core;
  ctx.shadowBlur = 12;
  ctx.fillStyle = colors.core;
  [0, 0.5].forEach((offset) => {
    const t = (time * CABLE_PULSE_SPEED + offset + index * 0.21) % 1;
    const point = bezierPoint(start, control1, control2, end, t);
    circle(ctx, point.x, point.y, CABLE_WIDTH * scale * 0.7);
    ctx.fill();
  });
  ctx.restore();
}

function drawArc(ctx, from, to, color) {
  const segments = 6;
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  for (let i = 1; i < segments; i += 1) {
    const t = i / segments;
    ctx.lineTo(
      from.x + (to.x - from.x) * t + (Math.random() - 0.5) * 4,
      from.y + (to.y - from.y) * t + (Math.random() - 0.5) * 4,
    );
  }
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

function drawOrb(ctx, x, y, radius, colors, pulse) {
  ctx.save();
  ctx.shadowColor = colors.core;
  ctx.shadowBlur = 18 + 10 * pulse;
  const orb = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
  orb.addColorStop(0, "#ffffff");
  orb.addColorStop(0.4, colors.core);
  orb.addColorStop(1, colors.accent);
  ctx.fillStyle = orb;
  circle(ctx, x, y, radius * (1 + 0.06 * pulse));
  ctx.fill();
  ctx.restore();
}

function drawTower(ctx, x, baseY, topY, halfBottom, halfTop, colors) {
  ctx.fillStyle = "#2b2f3a";
  ctx.beginPath();
  ctx.moveTo(x - halfBottom, baseY);
  ctx.lineTo(x - halfTop, topY);
  ctx.lineTo(x + halfTop, topY);
  ctx.lineTo(x + halfBottom, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.core;
  ctx.globalAlpha = 0.7;
  ctx.fillRect(x - 1, topY + 2, 2, baseY - topY - 4);
  ctx.globalAlpha = 1;
}

function drawQuantumBody(ctx, time, { tier }) {
  const colors = QUANTUM_TIERS[tier];
  const pulse = 0.5 + 0.5 * Math.sin(time * 3);
  const orbRadius = ORB_RADIUS + tier;
  const orb = { x: 0, y: ORB_Y };

  // 3. kademeden sonra iki yan kule ve ana küreye atlayan elektrik.
  if (tier >= 2) {
    [-1, 1].forEach((side) => {
      const pylon = { x: side * 21, y: -30 };
      drawTower(ctx, pylon.x, -6, pylon.y, 4, 2.5, colors);
      drawOrb(ctx, pylon.x, pylon.y - 3, 3.5, colors, pulse);
      if (Math.random() < 0.6) drawArc(ctx, { x: pylon.x, y: pylon.y - 3 }, orb, colors.core);
    });
  }

  ctx.fillStyle = "#1e2129";
  ctx.beginPath();
  ctx.moveTo(-QUANTUM_HALF_WIDTH, 0);
  ctx.lineTo(-QUANTUM_HALF_WIDTH + 6, -8);
  ctx.lineTo(QUANTUM_HALF_WIDTH - 6, -8);
  ctx.lineTo(QUANTUM_HALF_WIDTH, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.core;
  ctx.globalAlpha = 0.5 + 0.5 * pulse;
  ctx.fillRect(-QUANTUM_HALF_WIDTH + 8, -5, QUANTUM_HALF_WIDTH * 2 - 16, 1.5);
  ctx.globalAlpha = 1;

  drawTower(ctx, 0, -8, ORB_Y + orbRadius, 7, 4, colors);

  // Kürenin etrafında dönen halkalar; kademe arttıkça çoğalır.
  const rings = 1 + Math.min(2, tier);
  for (let i = 0; i < rings; i += 1) {
    ctx.strokeStyle = colors.core;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, ORB_Y, orbRadius + 7 + i * 4, 3.5 + i, time * (0.8 + i * 0.5) * (i % 2 ? -1 : 1), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  drawOrb(ctx, orb.x, orb.y, orbRadius, colors, pulse);
}

function drawQuantum(ctx, time, scene, radius, link, count) {
  const level = machineLevel(count, QUANTUM_TIERS.length);
  const scale = unitScale(radius, level);
  const colors = QUANTUM_TIERS[level.tier];
  const baseX = QUANTUM_HALF_WIDTH * scale + EDGE_MARGIN;
  const baseY = scene.height - EDGE_MARGIN;
  const cables = 1 + Math.min(2, level.tier);

  for (let i = 0; i < cables; i += 1) {
    const start = { x: baseX + QUANTUM_OUTLET.x * scale, y: baseY + (QUANTUM_OUTLET.y - i * 2) * scale };
    const end = { x: link.x + (i - (cables - 1) / 2) * radius * CABLE_SPREAD, y: link.y };
    drawCable(ctx, time, start, end, scale, colors, i);
  }
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(scale, scale);
  drawQuantumBody(ctx, time, level);
  ctx.restore();
}

/**
 * @param {{ x: number, y: number, radius: number }} geometry butonun konumu
 * @param {number} zoom kamera yakınlığı; bağlantı noktası butonla birlikte kayar
 * @param {{ factories: number, quantum: number }} counts
 */
export function drawMachines(ctx, scene, geometry, zoom, counts) {
  const { x, y, radius } = geometry;
  const linkY = y + radius * LINK_DEPTH * zoom;
  if (counts.factories > 0) {
    drawFactory(ctx, scene.time, scene, radius, { x: x + radius * LINK_OFFSET * zoom, y: linkY }, counts.factories);
  }
  if (counts.quantum > 0) {
    drawQuantum(ctx, scene.time, scene, radius, { x: x - radius * LINK_OFFSET * zoom, y: linkY }, counts.quantum);
  }
}
