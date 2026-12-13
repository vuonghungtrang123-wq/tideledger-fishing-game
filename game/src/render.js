import { dayPhase } from "./game.js";
import { clamp, lerp } from "./rng.js";

const W = 1280;
const H = 800;
const WATER_Y = 472;

function pseudo(index, salt = 0) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function phasePalette(game) {
  const phase = dayPhase(game);
  if (phase === "dawn") {
    return {
      skyTop: "#355c7d", skyMid: "#f2a65a", skyLow: "#ffe3b3",
      waterTop: "#2d7f8f", waterDeep: "#123c4c", hill: "#31566b", sun: "#ffd98e", sunY: 292,
    };
  }
  if (phase === "noon") {
    return {
      skyTop: "#4aa3df", skyMid: "#9fd8ef", skyLow: "#e8fbff",
      waterTop: "#1b93a6", waterDeep: "#0d4d66", hill: "#4d7f7a", sun: "#fff3a6", sunY: 118,
    };
  }
  return {
    skyTop: "#25264f", skyMid: "#7b4b7a", skyLow: "#ff9e64",
    waterTop: "#27647d", waterDeep: "#0b2438", hill: "#2d3552", sun: "#ffb36b", sunY: 350,
  };
}

function drawSky(ctx, game, palette, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  gradient.addColorStop(0, palette.skyTop);
  gradient.addColorStop(0.58, palette.skyMid);
  gradient.addColorStop(1, palette.skyLow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, WATER_Y);

  const sunX = dayPhase(game) === "dusk" ? 1020 : 930;
  const glow = ctx.createRadialGradient(sunX, palette.sunY, 8, sunX, palette.sunY, 190);
  glow.addColorStop(0, "rgba(255,226,150,0.85)");
  glow.addColorStop(1, "rgba(255,226,150,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 210, palette.sunY - 210, 420, 420);
  ctx.fillStyle = palette.sun;
  ctx.beginPath();
  ctx.arc(sunX, palette.sunY, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  for (let i = 0; i < 9; i += 1) {
    const x = ((pseudo(i, 2) * 1450 + time * (4 + i)) % 1450) - 90;
    const y = 58 + pseudo(i, 5) * 190;
    const scale = 0.65 + pseudo(i, 8) * 0.9;
    ctx.beginPath();
    ctx.ellipse(x, y, 58 * scale, 17 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 42 * scale, y + 4, 44 * scale, 14 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 45 * scale, y + 7, 38 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "rgba(30,45,65,0.65)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const x = 180 + i * 128 + Math.sin(time * 0.7 + i) * 12;
    const y = 92 + pseudo(i, 11) * 105;
    const flap = Math.sin(time * 5 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 13, y + flap);
    ctx.quadraticCurveTo(x - 4, y - 7, x, y);
    ctx.quadraticCurveTo(x + 5, y - 7, x + 14, y + flap);
    ctx.stroke();
  }

  ctx.fillStyle = palette.hill;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 382);
  ctx.quadraticCurveTo(210, 292, 430, 378);
  ctx.quadraticCurveTo(650, 300, 875, 390);
  ctx.quadraticCurveTo(1080, 318, 1280, 398);
  ctx.lineTo(1280, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(360, 392, 720, WATER_Y);
  ctx.quadraticCurveTo(1020, 408, 1280, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, game, palette, time) {
  const gradient = ctx.createLinearGradient(0, WATER_Y, 0, H);
  gradient.addColorStop(0, palette.waterTop);
  gradient.addColorStop(0.38, "#17667d");
  gradient.addColorStop(1, palette.waterDeep);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  const sunX = dayPhase(game) === "dusk" ? 1020 : 930;
  const reflection = ctx.createLinearGradient(sunX - 90, WATER_Y, sunX + 90, WATER_Y);
  reflection.addColorStop(0, "rgba(255,210,120,0)");
  reflection.addColorStop(0.5, "rgba(255,210,120,0.34)");
  reflection.addColorStop(1, "rgba(255,210,120,0)");
  ctx.fillStyle = reflection;
  ctx.fillRect(sunX - 110, WATER_Y, 220, H - WATER_Y);

  for (let row = 0; row < 15; row += 1) {
    const y = WATER_Y + 14 + row * 21;
    ctx.strokeStyle = `rgba(220,250,255,${0.24 - row * 0.01})`;
    ctx.lineWidth = row < 3 ? 2.4 : 1.5;
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 28) {
      const waveY = y + Math.sin(x * 0.018 + time * 1.7 + row * 0.8) * (2.2 + row * 0.12);
      if (x === -20) ctx.moveTo(x, waveY);
      else ctx.lineTo(x, waveY);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 42; i += 1) {
    const x = pseudo(i, 21) * W;
    const y = WATER_Y + 28 + pseudo(i, 22) * 285;
    const length = 18 + pseudo(i, 23) * 54;
    ctx.strokeStyle = `rgba(255,255,255,${0.1 + pseudo(i, 24) * 0.18})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(time + i) * 5, y);
    ctx.lineTo(x + length, y);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(4,35,48,0.28)";
  for (let i = 0; i < 18; i += 1) {
    const x = 420 + pseudo(i, 31) * 820;
    const y = 610 + pseudo(i, 32) * 155;
    ctx.beginPath();
    ctx.ellipse(x, y, 28 + pseudo(i, 33) * 45, 8 + pseudo(i, 34) * 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawFish(ctx, species, x, y, size, direction = 1, alpha = 1, wiggle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(direction * size, size);
  ctx.globalAlpha = alpha;
  ctx.rotate(Math.sin(wiggle) * 0.08);

  const tailSwing = Math.sin(wiggle * 2.2) * 0.16;
  ctx.fillStyle = species.color;
  ctx.beginPath();
  ctx.moveTo(-0.72, 0);
  ctx.quadraticCurveTo(-1.18, -0.48 + tailSwing, -1.28, -0.72 + tailSwing);
  ctx.quadraticCurveTo(-1.08, 0, -1.28, 0.72 + tailSwing);
  ctx.quadraticCurveTo(-1.12, 0.42 + tailSwing, -0.72, 0);
  ctx.fill();

  const body = ctx.createLinearGradient(0, -0.55, 0, 0.55);
  body.addColorStop(0, species.color);
  body.addColorStop(0.58, species.color);
  body.addColorStop(1, species.belly);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-0.86, 0);
  ctx.quadraticCurveTo(-0.35, -0.58, 0.38, -0.42);
  ctx.quadraticCurveTo(0.92, -0.24, 1.05, 0);
  ctx.quadraticCurveTo(0.9, 0.28, 0.34, 0.46);
  ctx.quadraticCurveTo(-0.38, 0.58, -0.86, 0);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.moveTo(-0.18, -0.42);
  ctx.quadraticCurveTo(0.12, -0.78, 0.42, -0.4);
  ctx.quadraticCurveTo(0.08, -0.3, -0.18, -0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-0.05, 0.28);
  ctx.quadraticCurveTo(0.24, 0.66, 0.48, 0.3);
  ctx.quadraticCurveTo(0.18, 0.22, -0.05, 0.28);
  ctx.fill();

  ctx.strokeStyle = "rgba(20,35,45,0.34)";
  ctx.lineWidth = 0.045;
  if (species.pattern === "bars") {
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-0.45 + i * 0.28, -0.42);
      ctx.quadraticCurveTo(-0.34 + i * 0.28, 0, -0.45 + i * 0.28, 0.42);
      ctx.stroke();
    }
  } else if (species.pattern === "spots" || species.pattern === "pearl") {
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = 0; i < 12; i += 1) {
      ctx.beginPath();
      ctx.arc(-0.55 + pseudo(i, species.id.length) * 1.25, -0.3 + pseudo(i, 9) * 0.6, 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "patch") {
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.beginPath();
    ctx.ellipse(-0.22, -0.16, 0.3, 0.18, -0.4, 0, Math.PI * 2);
    ctx.ellipse(0.38, 0.18, 0.24, 0.15, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (species.pattern === "armor") {
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(-0.55 + i * 0.24, -0.08, 0.1, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
  } else if (species.pattern === "glow") {
    ctx.fillStyle = "rgba(255,224,138,0.95)";
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.arc(-0.62 + i * 0.24, 0.12, 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "crown") {
    ctx.fillStyle = "#fff0a6";
    ctx.beginPath();
    ctx.moveTo(0.42, -0.42);
    ctx.lineTo(0.52, -0.72);
    ctx.lineTo(0.66, -0.44);
    ctx.lineTo(0.8, -0.7);
    ctx.lineTo(0.86, -0.36);
    ctx.closePath();
    ctx.fill();
  }

  if (species.pattern === "whiskers") {
    ctx.strokeStyle = "rgba(240,245,255,0.8)";
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.moveTo(0.92, 0.08);
    ctx.quadraticCurveTo(1.25, 0.2, 1.42, 0.38);
    ctx.moveTo(0.92, -0.02);
    ctx.quadraticCurveTo(1.28, -0.05, 1.45, -0.2);
    ctx.stroke();
  }

  ctx.fillStyle = "#10222e";
  ctx.beginPath();
  ctx.arc(0.72, -0.13, 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(0.745, -0.155, 0.025, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(16,34,46,0.55)";
  ctx.lineWidth = 0.04;
  ctx.beginPath();
  ctx.arc(0.88, 0.08, 0.13, -0.5, 1.15);
  ctx.stroke();
  ctx.restore();
}

function drawSpotMarkers(ctx, game, time) {
  ctx.save();
  ctx.strokeStyle = "rgba(74,124,72,0.9)";
  ctx.lineWidth = 5;
  for (let i = 0; i < 22; i += 1) {
    const x = 438 + i * 13 + pseudo(i, 41) * 8;
    const height = 58 + pseudo(i, 42) * 62;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 34);
    ctx.quadraticCurveTo(x + Math.sin(time * 1.4 + i) * 7, WATER_Y - height * 0.45, x + Math.sin(time + i) * 10, WATER_Y - height);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,209,102,0.95)";
  for (let i = 0; i < 5; i += 1) {
    const x = 690 + i * 92;
    const y = WATER_Y - 54 - Math.sin(time * 1.3 + i) * 3;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(70,45,30,0.75)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + 9);
    ctx.lineTo(x, WATER_Y + 18);
    ctx.stroke();
  }
  const buoyX = 1118;
  const buoyY = WATER_Y + 18 + Math.sin(time * 1.8) * 5;
  ctx.fillStyle = "#d94f4f";
  ctx.beginPath();
  ctx.moveTo(buoyX - 34, buoyY + 24);
  ctx.lineTo(buoyX - 18, buoyY - 28);
  ctx.lineTo(buoyX + 18, buoyY - 28);
  ctx.lineTo(buoyX + 34, buoyY + 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff4d6";
  ctx.fillRect(buoyX - 24, buoyY - 4, 48, 12);
  ctx.fillStyle = "#f7c948";
  ctx.beginPath();
  ctx.arc(buoyX, buoyY - 42, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5b3a29";
  ctx.fillRect(buoyX - 3, buoyY - 31, 6, 18);

  const labels = [
    ["reed", 470, "REED SHALLOWS"],
    ["channel", 620, "LANTERN CHANNEL"],
    ["bell", 1118, "DEEP BELL BUOY"],
  ];
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const [id, x, label] of labels) {
    const active = game.spotId === id;
    ctx.fillStyle = active ? "rgba(255,209,102,0.94)" : "rgba(8,35,48,0.58)";
    rounded(ctx, x - 78, WATER_Y + 42, 156, 25, 12);
    ctx.fill();
    ctx.fillStyle = active ? "#173042" : "rgba(255,255,255,0.86)";
    ctx.fillText(label, x, WATER_Y + 59);
  }
  ctx.restore();
}

function rodTip(game, time) {
  if (game.phase === "fighting" && game.hooked) {
    return { x: 438, y: 318 + game.hooked.tension * 0.45 };
  }
  if (game.aim.charging) return { x: 398 - game.aim.power * 70, y: 300 - game.aim.power * 55 };
  if (["waiting", "bite"].includes(game.phase)) return { x: 453, y: 342 + Math.sin(time * 2) * 3 };
  return { x: 446, y: 326 + Math.sin(time * 1.4) * 4 };
}

function drawPierAndAngler(ctx, game, time) {
  ctx.save();
  ctx.fillStyle = "rgba(20,45,55,0.32)";
  ctx.beginPath();
  ctx.ellipse(205, WATER_Y + 58, 235, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 6; i += 1) {
    const x = 42 + i * 62;
    ctx.fillStyle = i % 2 ? "#5d4032" : "#6d4c3a";
    ctx.fillRect(x, WATER_Y + 4, 18, 132 - i * 5);
  }
  ctx.fillStyle = "#7a5540";
  rounded(ctx, -12, WATER_Y - 18, 430, 34, 8);
  ctx.fill();
  ctx.fillStyle = "#966b4e";
  for (let i = 0; i < 7; i += 1) ctx.fillRect(8 + i * 54, WATER_Y - 14, 44, 8);
  ctx.fillStyle = "#4d3428";
  ctx.fillRect(382, WATER_Y - 86, 12, 76);
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(388, WATER_Y - 96, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#4d3428";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#8a5a3b";
  rounded(ctx, 210, WATER_Y - 58, 72, 42, 7);
  ctx.fill();
  ctx.strokeStyle = "#5d3a28";
  ctx.lineWidth = 4;
  ctx.strokeRect(218, WATER_Y - 50, 56, 26);
  ctx.fillStyle = "#d9eef2";
  ctx.beginPath();
  ctx.ellipse(246, WATER_Y - 58, 35, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const baseX = 300;
  const baseY = WATER_Y - 18;
  ctx.strokeStyle = "#243447";
  ctx.lineWidth = 17;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(baseX - 8, baseY - 76);
  ctx.lineTo(baseX - 28, baseY - 8);
  ctx.moveTo(baseX + 10, baseY - 76);
  ctx.lineTo(baseX + 34, baseY - 8);
  ctx.stroke();
  ctx.fillStyle = "#1d3557";
  rounded(ctx, baseX - 34, baseY - 158, 72, 94, 24);
  ctx.fill();
  ctx.fillStyle = "#e76f51";
  rounded(ctx, baseX - 34, baseY - 158, 72, 30, 18);
  ctx.fill();
  ctx.fillStyle = "#f2c29b";
  ctx.beginPath();
  ctx.arc(baseX + 3, baseY - 184, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a9d8f";
  ctx.beginPath();
  ctx.ellipse(baseX + 3, baseY - 204, 48, 13, -0.08, 0, Math.PI * 2);
  ctx.fill();
  rounded(ctx, baseX - 24, baseY - 232, 54, 34, 15);
  ctx.fill();
  ctx.fillStyle = "#173042";
  ctx.beginPath();
  ctx.arc(baseX + 16, baseY - 186, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#173042";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(baseX + 13, baseY - 174, 9, 0.15, 1.25);
  ctx.stroke();

  const tip = rodTip(game, time);
  const hand = { x: baseX + 48, y: baseY - 112 };
  ctx.strokeStyle = "#f2c29b";
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(baseX + 24, baseY - 132);
  ctx.quadraticCurveTo(baseX + 58, baseY - 126, hand.x, hand.y);
  ctx.stroke();
  ctx.strokeStyle = "#243447";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(baseX + 18, baseY - 92);
  ctx.quadraticCurveTo(baseX + 62, baseY - 86, hand.x + 18, hand.y + 8);
  ctx.stroke();

  ctx.strokeStyle = "#3b2d25";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hand.x - 28, hand.y + 18);
  ctx.quadraticCurveTo(lerp(hand.x, tip.x, 0.55), lerp(hand.y, tip.y, 0.42) - 24, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.38)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hand.x - 20, hand.y + 12);
  ctx.quadraticCurveTo(lerp(hand.x, tip.x, 0.55), lerp(hand.y, tip.y, 0.42) - 27, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = "#c7d0d8";
  ctx.beginPath();
  ctx.arc(hand.x + 8, hand.y + 17, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#52616f";
  ctx.beginPath();
  ctx.arc(hand.x + 8, hand.y + 17, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return tip;
}

function drawLine(ctx, tip, target, tension = 35, sag = 55) {
  const color = tension > 86 ? "#ff5a5a" : tension > 68 ? "#ffd166" : "rgba(245,252,255,0.92)";
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = tension > 86 ? 3.4 : 2.4;
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 3;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag - tension * 0.38, target.x, target.y);
  ctx.stroke();
  ctx.restore();
}

function drawBobber(ctx, x, y, time, bite = false) {
  const bob = Math.sin(time * (bite ? 13 : 3.2)) * (bite ? 7 : 3);
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.72)";
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 3; i += 1) {
    const radius = 18 + i * 17 + ((time * 24 + i * 13) % 17);
    ctx.globalAlpha = 0.62 - i * 0.16;
    ctx.beginPath();
    ctx.ellipse(x, y + 8, radius, radius * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x, y + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e63946";
  ctx.beginPath();
  ctx.arc(x, y + bob, 13, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#173042";
  ctx.fillRect(x - 2, y + bob - 25, 4, 14);
  ctx.restore();
  return { x, y: y + bob - 18 };
}

function drawAimGuide(ctx, game, tip, time) {
  if (game.phase !== "aim") return;
  const power = game.aim.charging ? game.aim.power : 0.45;
  const targetX = (0.38 + power * 0.48) * W;
  const targetY = (0.61 + power * 0.08) * H;
  ctx.save();
  ctx.setLineDash([8, 10]);
  ctx.strokeStyle = "rgba(255,255,255,0.72)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + targetX) / 2, 190 - power * 55, targetX, targetY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = power > 0.68 && power < 0.9 ? "#7ee0a3" : "#ffd166";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(targetX, targetY + 8, 42 + Math.sin(time * 5) * 5, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(8,35,48,0.72)";
  rounded(ctx, targetX - 58, targetY - 48, 116, 28, 14);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.font = "800 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${Math.round((10 + power * 34) * [1, 1.18, 1.42][game.gear.rod])} m`, targetX, targetY - 29);
  ctx.restore();
}

function drawAmbientFish(ctx, game, time) {
  const speciesIds = ["minnow", "perch", "dace", "carp", "trout"];
  for (let i = 0; i < 7; i += 1) {
    const speed = 18 + i * 4;
    const x = ((pseudo(i, 51) * 1500 + time * speed) % 1500) - 110;
    const y = 590 + pseudo(i, 52) * 150 + Math.sin(time * 1.7 + i) * 8;
    const species = { color: "#0d3448", belly: "#0d3448", pattern: "none", id: speciesIds[i % speciesIds.length] };
    drawFish(ctx, species, x, y, 34 + pseudo(i, 53) * 28, 1, 0.2, time * 3 + i);
  }
}

function drawWaitingFish(ctx, game, time) {
  if (!game.waiting || !game.cast) return;
  const bobberX = game.cast.toX * W;
  const bobberY = game.cast.toY * H;
  const progress = clamp(game.waiting.t / Math.max(0.1, game.waiting.biteAt), 0, 1);
  const shadowX = lerp(game.waiting.shadowX * W, bobberX - 54, progress * progress);
  const shadowY = lerp(game.waiting.shadowY * H, bobberY + 58, progress);
  const direction = bobberX >= shadowX ? 1 : -1;
  drawFish(ctx, game.waiting.species, shadowX, shadowY, 58, direction, 0.42 + progress * 0.3, time * 4);
  if (game.phase === "bite") {
    ctx.save();
    ctx.fillStyle = "#ffd166";
    ctx.strokeStyle = "#173042";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(bobberX + 48, bobberY - 72, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#173042";
    ctx.font = "1000 38px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", bobberX + 48, bobberY - 59);
    ctx.restore();
  }
}

function drawParticles(ctx, particles) {
  ctx.save();
  for (const particle of particles) {
    ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawScene(ctx, game, view) {
  const time = view.time;
  const palette = phasePalette(game);
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, game, palette, time);
  drawWater(ctx, game, palette, time);
  drawAmbientFish(ctx, game, time);
  drawSpotMarkers(ctx, game, time);
  const tip = drawPierAndAngler(ctx, game, time);
  drawAimGuide(ctx, game, tip, time);

  if (game.phase === "casting" && game.cast) {
    const t = clamp(game.cast.t / game.cast.duration, 0, 1);
    const x = lerp(tip.x, game.cast.toX * W, t);
    const y = lerp(tip.y, game.cast.toY * H, t) - Math.sin(t * Math.PI) * 150;
    drawLine(ctx, tip, { x, y }, 24, 18);
    drawBobber(ctx, x, y, time, false);
  }

  if (["waiting", "bite"].includes(game.phase) && game.cast) {
    drawWaitingFish(ctx, game, time);
    const bobber = drawBobber(ctx, game.cast.toX * W, game.cast.toY * H, time, game.phase === "bite");
    drawLine(ctx, tip, bobber, game.phase === "bite" ? 72 : 34, 62);
  }

  if (game.phase === "fighting" && game.hooked) {
    const fish = game.hooked;
    const x = fish.x * W;
    const y = fish.y * H;
    const direction = fish.direction;
    drawFish(ctx, fish.species, x, y, 76 + Math.min(42, fish.weight * 5), direction, 1, time * 7);
    const mouth = { x: x + direction * 78, y: y - 4 };
    drawLine(ctx, tip, mouth, fish.tension, 42);
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x, y + 34, 54 + i * 28 + Math.sin(time * 6 + i) * 5, 13 + i * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (fish.surgeState !== "calm") {
      ctx.fillStyle = fish.surgeState === "warning" ? "#ffd166" : "#ff5a5a";
      rounded(ctx, x - 92, y - 112, 184, 34, 17);
      ctx.fill();
      ctx.fillStyle = "#173042";
      ctx.font = "1000 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(fish.surgeState === "warning" ? `SURGE ${direction < 0 ? "◀ LEFT" : "RIGHT ▶"}` : "SURGE! EASE OFF", x, y - 90);
    }
    ctx.restore();
  }

  if (game.phase === "caught" && game.lastCatch) {
    const fish = game.lastCatch.species;
    drawFish(ctx, fish, 405, 392, 86, 1, 1, time * 5);
    drawLine(ctx, tip, { x: 479, y: 386 }, 48, 24);
    ctx.save();
    ctx.fillStyle = "rgba(255,209,102,0.95)";
    rounded(ctx, 306, 286, 198, 38, 19);
    ctx.fill();
    ctx.fillStyle = "#173042";
    ctx.font = "1000 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CATCH COUNTED ✓", 405, 311);
    ctx.restore();
  }

  drawParticles(ctx, view.particles || []);
  const vignette = ctx.createRadialGradient(W / 2, H / 2, 280, W / 2, H / 2, 820);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,20,32,0.28)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

export const SCENE = { width: W, height: H, waterY: WATER_Y };
