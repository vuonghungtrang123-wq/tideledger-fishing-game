import { SPECIES } from "./config.js";
import {
  beginCharge,
  buyItem,
  closeShop,
  createGame,
  hookFish,
  keepCatch,
  openShop,
  releaseCast,
  releaseCatch,
  restartDay,
  selectBait,
  selectSpot,
  sellAll,
  startDay,
  updateGame,
} from "./game.js";
import { drawScene } from "./render.js";
import { baitButtonsHTML, renderUI, spotButtonsHTML } from "./ui.js";
import { SoundBank } from "./audio.js";

const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const shot = params.get("shot");
const game = createGame(seed);
const sounds = new SoundBank();
const particles = [];
const input = { reelHeld: false, lean: 0 };
const keys = new Set();
let lastTime = performance.now();
let renderTime = shot ? 12.5 : 0;

const els = {
  time: document.querySelector("#time"),
  phase: document.querySelector("#phase"),
  coins: document.querySelector("#coins"),
  caught: document.querySelector("#caught"),
  score: document.querySelector("#score"),
  combo: document.querySelector("#combo"),
  message: document.querySelector("#message"),
  spotName: document.querySelector("#spot-name"),
  baitName: document.querySelector("#bait-name"),
  gearLine: document.querySelector("#gear-line"),
  log: document.querySelector("#log"),
  creel: document.querySelector("#creel"),
  powerWrap: document.querySelector("#power-wrap"),
  powerFill: document.querySelector("#power-fill"),
  powerLabel: document.querySelector("#power-label"),
  tensionWrap: document.querySelector("#tension-wrap"),
  tensionFill: document.querySelector("#tension-fill"),
  tensionLabel: document.querySelector("#tension-label"),
  staminaFill: document.querySelector("#stamina-fill"),
  modal: document.querySelector("#modal"),
  status: document.querySelector("#status"),
  mute: document.querySelector("#mute"),
};

document.querySelector("#spot-buttons").innerHTML = spotButtonsHTML();
document.querySelector("#bait-buttons").innerHTML = baitButtonsHTML();
els.spotButtons = [...document.querySelectorAll("[data-spot]")];
els.baitButtons = [...document.querySelectorAll("[data-bait]")];

function speciesById(id) {
  return SPECIES.find((species) => species.id === id);
}

function logEntry(id, weight, value, kept = true, sold = false) {
  return {
    species: speciesById(id),
    weight,
    value,
    score: value * 10,
    perfect: false,
    spot: "Lantern Channel",
    bait: "River Shrimp",
    phase: "Dawn",
    kept,
    sold,
  };
}

function seedScreenshotState() {
  if (!shot) return;
  startDay(game);
  game.coins = 74;
  game.score = 2840;
  game.caught = 3;
  game.casts = 5;
  game.combo = 3;
  game.bestCombo = 3;
  game.timeLeft = 96;
  game.log = [
    logEntry("trout", 1.84, 96),
    logEntry("koi", 2.21, 212),
    logEntry("perch", 0.72, 17, true, true),
  ];
  game.soldValue = 17;

  if (shot === "cover" || shot === "fight") {
    const species = speciesById("trout");
    game.phase = "fighting";
    game.spotId = "channel";
    game.baitId = "shrimp";
    game.cast = { t: 0, duration: 0.72, power: 0.72, distance: 34, zone: "far", toX: 0.73, toY: 0.67 };
    game.hooked = {
      species,
      weight: 2.05,
      value: 107,
      distance: 17.5,
      maxDistance: 34,
      stamina: 58,
      maxStamina: 104,
      tension: 64,
      snapRisk: 0,
      slackTime: 0,
      direction: 1,
      surgeTimer: 2,
      surgeState: "warning",
      surgeT: 0.5,
      x: 0.64,
      y: 0.69,
      fightTime: 7,
    };
    game.message = "Bell Trout turns right — lean left, keep tension in the green.";
  } else if (shot === "cast") {
    game.phase = "aim";
    game.spotId = "bell";
    game.baitId = "grub";
    game.timeLeft = 132;
    game.aim.charging = true;
    game.aim.power = 0.78;
    game.message = "Far water by the bell buoy. Release in the bright band.";
  } else if (shot === "catch") {
    const entry = logEntry("salmon", 4.86, 544);
    entry.perfect = true;
    entry.score = 5980;
    entry.spot = "Deep Bell Buoy";
    entry.phase = "Lantern dusk";
    game.lastCatch = entry;
    game.log = [entry, ...game.log];
    game.caught = 4;
    game.score = 8820;
    game.combo = 4;
    game.timeLeft = 38;
    game.phase = "caught";
    game.message = "Pearl Salmon landed and counted.";
  } else if (shot === "shop") {
    game.phase = "shop";
    game.coins = 86;
    game.gear = { rod: 1, line: 1, reel: 0 };
    game.baitCounts = { dough: 9, shrimp: 6, grub: 3 };
    game.message = "Sell the creel, restock bait, or upgrade gear.";
  } else if (shot === "title") {
    game.phase = "title";
    game.caught = 0;
    game.score = 0;
    game.log = [];
    game.message = "Choose a spot and bait, then hold to cast.";
  }
  for (let i = 0; i < 34; i += 1) {
    particles.push({
      x: 760 + Math.sin(i * 2.7) * 120,
      y: 548 + Math.cos(i * 1.9) * 28,
      vx: Math.sin(i) * 18,
      vy: -24 - (i % 7) * 7,
      size: 2 + (i % 4),
      life: 0.8,
      maxLife: 1,
      color: i % 3 ? "#dff8ff" : "#ffd166",
    });
  }
}

function resizeCanvas() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(800 * scale)}px`;
  canvas.style.left = `${Math.floor((innerWidth - 1280 * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((innerHeight - 800 * scale) / 2)}px`;
  canvas.style.position = "fixed";
}

function spawnParticles(x, y, count, color = "#dff8ff", speed = 90) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.35 + Math.random() * 0.85);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 55,
      size: 1.6 + Math.random() * 3.6,
      life: 0.45 + Math.random() * 0.55,
      maxLife: 1,
      color,
    });
  }
}

function handleEvents() {
  for (const event of game.events.splice(0)) {
    sounds.play(event);
    if (event.type === "splash" && game.cast) spawnParticles(game.cast.toX * 1280, game.cast.toY * 800, 30);
    if (event.type === "bite" && game.cast) spawnParticles(game.cast.toX * 1280, game.cast.toY * 800, 42, "#ffd166", 125);
    if (event.type === "catch") spawnParticles(455, 392, 70, "#ffd166", 150);
    if (event.type === "surge" && game.hooked) spawnParticles(game.hooked.x * 1280, game.hooked.y * 800, 34, "#ffffff", 120);
    if (event.type === "escape") spawnParticles(820, 560, 28, "#bfe9ff", 90);
  }
}

function pressAction() {
  sounds.ensure();
  if (game.phase === "title") startDay(game);
  else if (game.phase === "aim") beginCharge(game);
  else if (game.phase === "bite" || game.phase === "waiting") hookFish(game);
  else if (game.phase === "fighting") input.reelHeld = true;
  else if (game.phase === "caught") keepCatch(game);
  else if (game.phase === "end") restartDay(game, seed + game.casts + 1);
}

function releaseAction() {
  if (game.phase === "aim" && game.aim.charging) releaseCast(game);
  input.reelHeld = false;
}

function updateLean() {
  const left = keys.has("ArrowLeft") || keys.has("KeyA");
  const right = keys.has("ArrowRight") || keys.has("KeyD");
  input.lean = left === right ? 0 : left ? -1 : 1;
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button || button.disabled) return;
  sounds.ensure();
  const action = button.dataset.action;
  if (action === "start") startDay(game);
  if (action === "restart") restartDay(game, seed + game.casts + 11);
  if (action === "spot") selectSpot(game, button.dataset.spot);
  if (action === "bait") selectBait(game, button.dataset.bait);
  if (action === "keep") keepCatch(game);
  if (action === "release") releaseCatch(game);
  if (action === "shop") openShop(game);
  if (action === "close-shop") closeShop(game);
  if (action === "sell") sellAll(game);
  if (action === "buy") buyItem(game, button.dataset.item);
  if (action === "mute") {
    const muted = sounds.toggleMute();
    els.mute.textContent = muted ? "M · Muted" : "M · Sound";
  }
  handleEvents();
  renderUI(game, els);
});

canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
  pressAction();
});
canvas.addEventListener("pointerup", releaseAction);
canvas.addEventListener("pointercancel", releaseAction);
canvas.addEventListener("pointermove", (event) => {
  if (game.phase !== "fighting") return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  input.lean = x < 0.42 ? -1 : x > 0.68 ? 1 : 0;
});

addEventListener("keydown", (event) => {
  if (["Space", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
  keys.add(event.code);
  updateLean();
  if (event.repeat) return;
  if (event.code === "Space" || event.code === "Enter") pressAction();
  if (event.code === "Digit1") selectSpot(game, "reed");
  if (event.code === "Digit2") selectSpot(game, "channel");
  if (event.code === "Digit3") selectSpot(game, "bell");
  if (event.code === "KeyQ") selectBait(game, "dough");
  if (event.code === "KeyW") selectBait(game, "shrimp");
  if (event.code === "KeyE") selectBait(game, "grub");
  if (event.code === "KeyB") {
    if (game.phase === "shop") closeShop(game);
    else openShop(game);
  }
  if (event.code === "KeyM") {
    const muted = sounds.toggleMute();
    els.mute.textContent = muted ? "M · Muted" : "M · Sound";
  }
  handleEvents();
});

addEventListener("keyup", (event) => {
  keys.delete(event.code);
  updateLean();
  if (event.code === "Space") releaseAction();
});

addEventListener("resize", resizeCanvas);

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!shot) {
    renderTime += dt;
    updateGame(game, dt, input);
    handleEvents();
    if (game.phase === "fighting" && input.reelHeld && game.hooked) sounds.reelTick(game.hooked.tension);
    for (const particle of particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 260 * dt;
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      if (particles[i].life <= 0) particles.splice(i, 1);
    }
  }
  drawScene(ctx, game, { time: renderTime, particles });
  renderUI(game, els);
  requestAnimationFrame(frame);
}

seedScreenshotState();
resizeCanvas();
renderUI(game, els);
window.__tideledger = {
  game,
  startDay,
  beginCharge,
  releaseCast,
  hookFish,
  updateGame,
  openShop,
  sellAll,
  buyItem,
};
requestAnimationFrame(frame);
