// Buton Robotu: ekranın iki yanında süzülen uçan robotlar; sırayla butona lazer atıp basar.
// 5 robot birleşip bir üst kademede tek robot olur (renk, anten sayısı ve boyut değişir).
import { mergeTiers } from "./tiers.js";

const ROBOT_TIERS = [
  { body: "#9aa3b2", eye: "#ff4d4d" },
  { body: "#4f7cc9", eye: "#7fe3ff" },
  { body: "#3f9a6a", eye: "#b7ff8a" },
  { body: "#c9a23a", eye: "#fff2a0" },
  { body: "#8a5cc7", eye: "#ffb3ff" },
  { body: "#e07b39", eye: "#ffffff" },
];
const MAX_VISIBLE = 8;
// Çizimler "birim" cinsinden; 1 birim = buton yarıçapı × UNIT_SCALE piksel.
const UNIT_SCALE = 0.022;
const TIER_GROWTH = 0.08;
const SIDE_MARGIN = 0.1;
const MIN_SIDE_MARGIN = 0.6;
const TOP_RATIO = 0.27;
const ROW_GAP = 0.8;
const BOB_SPEED = 2;
const BOB_AMOUNT = 4;
const EYE_OFFSET = 3;
const EYE_Y = -0.5;
const BLINK_PERIOD = 3.2;
const BLINK_DURATION = 0.12;
const FIRE_PERIOD = 2.4;
const FIRE_DURATION = 0.25;
// Lazerin butonun yüzeyinde çarptığı nokta, merkezden yana ve yukarı kayık.
const AIM_SIDE = 0.4;
const AIM_UP = 0.25;
const OUTLINE_COLOR = "#101217";

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
}

function robotPosition(index, scene, radius, scale) {
  const side = index % 2 === 0 ? -1 : 1;
  const row = Math.floor(index / 2);
  const margin = Math.max(scene.width * SIDE_MARGIN, radius * MIN_SIDE_MARGIN);
  return {
    side,
    x: side < 0 ? margin : scene.width - margin,
    y: scene.height * TOP_RATIO + row * radius * ROW_GAP + Math.sin(scene.time * BOB_SPEED + index) * BOB_AMOUNT * scale,
  };
}

function drawLaser(ctx, from, to, color, strength, width) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = strength;
  ctx.lineCap = "round";
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = width * 0.35;
  ctx.stroke();

  const flash = ctx.createRadialGradient(to.x, to.y, 0, to.x, to.y, width * 4);
  flash.addColorStop(0, "#ffffff");
  flash.addColorStop(0.4, color);
  flash.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = flash;
  circle(ctx, to.x, to.y, width * 4);
  ctx.fill();
  ctx.restore();
}

function drawThruster(ctx, time, seed) {
  const flicker = 0.5 + 0.5 * Math.sin(time * 30 + seed * 7);
  const flame = ctx.createLinearGradient(0, 12, 0, 22);
  flame.addColorStop(0, "#fff3b0");
  flame.addColorStop(0.5, "#ff9a3c");
  flame.addColorStop(1, "rgba(255, 80, 40, 0)");
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(-3.5, 12);
  ctx.lineTo(3.5, 12);
  ctx.lineTo(0, 19 + flicker * 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#3a3f4b";
  ctx.beginPath();
  ctx.roundRect(-5, 9, 10, 4, 1.5);
  ctx.fill();
}

function drawEyes(ctx, time, side, seed, colors, firing) {
  const blinking = (time + seed * 0.9) % BLINK_PERIOD < BLINK_DURATION;
  ctx.save();
  ctx.fillStyle = colors.eye;
  ctx.strokeStyle = colors.eye;
  ctx.shadowColor = colors.eye;
  ctx.shadowBlur = firing ? 14 : 6;
  [-3.5, 3.5].forEach((offset) => {
    const eyeX = side * -EYE_OFFSET + offset;
    if (blinking) {
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(eyeX - 1.8, EYE_Y);
      ctx.lineTo(eyeX + 1.8, EYE_Y);
      ctx.stroke();
      return;
    }
    circle(ctx, eyeX, EYE_Y, firing ? 2.3 : 1.8);
    ctx.fill();
  });
  ctx.restore();
}

/** Robot gövdesi; side -1 solda (sağa, butona bakar), 1 sağda. */
function drawRobotBody(ctx, time, tier, side, seed, firing) {
  const colors = ROBOT_TIERS[tier];
  const antennas = tier === 0 ? [0] : [-6, 6];

  drawThruster(ctx, time, seed);

  ctx.lineCap = "round";
  antennas.forEach((antennaX) => {
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(antennaX, -10);
    ctx.lineTo(antennaX, -16);
    ctx.stroke();
    ctx.fillStyle = colors.eye;
    circle(ctx, antennaX, -17.5, 2.2);
    ctx.fill();
  });

  // Yan kollar.
  ctx.fillStyle = colors.body;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 1.4;
  [-1, 1].forEach((armSide) => {
    ctx.beginPath();
    ctx.roundRect(armSide * 13 - 2.5, -2, 5, 9, 2.5);
    ctx.fill();
    ctx.stroke();
  });

  const shell = ctx.createLinearGradient(0, -10, 0, 12);
  shell.addColorStop(0, "#ffffff");
  shell.addColorStop(0.35, colors.body);
  shell.addColorStop(1, colors.body);
  ctx.fillStyle = shell;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-12, -10, 24, 21, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#0d0f14";
  ctx.beginPath();
  ctx.roundRect(-9, -5, 18, 9, 4);
  ctx.fill();
  drawEyes(ctx, time, side, seed, colors, firing);
}

/**
 * @param {{ x: number, y: number, radius: number }} geometry butonun konumu
 * @param {number} zoom kamera yakınlığı; lazer butonla birlikte kayan noktaya çarpar
 */
export function drawRobots(ctx, scene, geometry, zoom, count) {
  const { x, y, radius } = geometry;
  const tiers = mergeTiers(count, ROBOT_TIERS.length).slice(0, MAX_VISIBLE);

  tiers.forEach((tier, index) => {
    const scale = radius * UNIT_SCALE * (1 + TIER_GROWTH * tier);
    const position = robotPosition(index, scene, radius, scale);
    // Robotlar sırayla ateş etsin diye her birinin zamanı kaydırılır.
    const phase = (scene.time + (index / tiers.length) * FIRE_PERIOD) % FIRE_PERIOD;
    const firing = phase < FIRE_DURATION;

    if (firing) {
      const eye = { x: position.x - position.side * EYE_OFFSET * scale, y: position.y + EYE_Y * scale };
      const target = { x: x + position.side * radius * AIM_SIDE * zoom, y: y - radius * AIM_UP * zoom };
      drawLaser(ctx, eye, target, ROBOT_TIERS[tier].eye, 1 - phase / FIRE_DURATION, scale * 2.2);
    }
    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.scale(scale, scale);
    drawRobotBody(ctx, scene.time, tier, position.side, index, firing);
    ctx.restore();
  });
}
