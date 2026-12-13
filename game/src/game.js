import { BAITS, DAY_SECONDS, GEAR, SHOP_ITEMS, SPECIES, SPOTS } from "./config.js";
import { clamp, nextRandom, pickWeighted, randomRange, seedState } from "./rng.js";

export function createGame(seed = 7) {
  return {
    rngState: seedState(seed),
    phase: "title",
    previousPhase: "aim",
    timeLeft: DAY_SECONDS,
    elapsed: 0,
    coins: 35,
    score: 0,
    casts: 0,
    caught: 0,
    escaped: 0,
    combo: 0,
    bestCombo: 0,
    spotId: "channel",
    baitId: "shrimp",
    baitCounts: { dough: 8, shrimp: 5, grub: 2 },
    gear: { rod: 0, line: 0, reel: 0 },
    aim: { angle: -0.42, power: 0.45, charging: false, direction: 1 },
    cast: null,
    waiting: null,
    hooked: null,
    lastCatch: null,
    log: [],
    soldValue: 0,
    released: 0,
    message: "Choose a spot and bait, then hold to cast.",
    messageTimer: 0,
    events: [],
  };
}

export function currentSpot(game) {
  return SPOTS.find((spot) => spot.id === game.spotId) || SPOTS[0];
}

export function currentBait(game) {
  return BAITS.find((bait) => bait.id === game.baitId) || BAITS[0];
}

export function dayPhase(game) {
  const progress = 1 - game.timeLeft / DAY_SECONDS;
  if (progress < 0.34) return "dawn";
  if (progress < 0.72) return "noon";
  return "dusk";
}

export function dayPhaseLabel(game) {
  return { dawn: "Dawn", noon: "Bright noon", dusk: "Lantern dusk" }[dayPhase(game)];
}

export function startDay(game) {
  game.phase = "aim";
  game.message = "Hold SPACE or mouse to charge. Release to cast.";
  game.events.push({ type: "start" });
  return game;
}

export function restartDay(game, seed = 7) {
  const fresh = createGame(seed);
  Object.assign(game, fresh);
  return startDay(game);
}

export function selectSpot(game, spotId) {
  if (!["aim", "title"].includes(game.phase)) return false;
  if (!SPOTS.some((spot) => spot.id === spotId)) return false;
  game.spotId = spotId;
  game.message = `${currentSpot(game).name}: ${currentSpot(game).description}`;
  game.events.push({ type: "select" });
  return true;
}

export function selectBait(game, baitId) {
  if (!["aim", "title"].includes(game.phase)) return false;
  if (!BAITS.some((bait) => bait.id === baitId)) return false;
  if ((game.baitCounts[baitId] || 0) <= 0) {
    game.message = `No ${BAITS.find((bait) => bait.id === baitId).name} left. Visit the shop.`;
    return false;
  }
  game.baitId = baitId;
  game.message = `${currentBait(game).name} tied on. Watch which shadows gather.`;
  game.events.push({ type: "select" });
  return true;
}

export function beginCharge(game) {
  if (game.phase !== "aim") return false;
  if ((game.baitCounts[game.baitId] || 0) <= 0) {
    game.message = "That bait pouch is empty. Press B for the shop.";
    game.events.push({ type: "denied" });
    return false;
  }
  game.aim.charging = true;
  game.aim.power = 0.08;
  game.aim.direction = 1;
  game.message = "Charging the cast… release in the bright band.";
  return true;
}

export function castZone(power) {
  if (power < 0.34) return "near";
  if (power < 0.72) return "mid";
  return "far";
}

export function releaseCast(game) {
  if (game.phase !== "aim" || !game.aim.charging) return false;
  const power = clamp(game.aim.power, 0.08, 1);
  const rodPower = GEAR.rod[game.gear.rod].power;
  const distance = Math.round((10 + power * 34) * rodPower);
  game.aim.charging = false;
  game.casts += 1;
  game.baitCounts[game.baitId] -= 1;
  game.cast = {
    t: 0,
    duration: 0.72,
    power,
    distance,
    zone: castZone(power),
    fromX: 0.24,
    fromY: 0.42,
    toX: 0.38 + power * 0.48,
    toY: 0.61 + power * 0.08,
  };
  game.phase = "casting";
  game.message = `Cast ${distance} m into the ${game.cast.zone} water.`;
  game.events.push({ type: "cast", power });
  return true;
}

function speciesWeight(game, species, zone) {
  let weight = species.spots[game.spotId] || 0;
  if (weight <= 0) return 0;
  if (species.bait === game.baitId) weight *= 1.9;
  if (species.phase === dayPhase(game)) weight *= 1.65;
  if (zone === "far" && species.maxKg > 2) weight *= 1.55;
  if (zone === "near" && species.maxKg < 1) weight *= 1.45;
  if (zone === "mid") weight *= 1.12;
  if (species.rarity === "Legendary") weight *= 0.32;
  if (species.rarity === "Epic") weight *= 0.55;
  return weight;
}

export function chooseSpecies(game, zone = "mid") {
  return pickWeighted(game, SPECIES.map((species) => ({
    value: species,
    weight: speciesWeight(game, species, zone),
  })));
}

function beginWaiting(game) {
  const spot = currentSpot(game);
  const bait = currentBait(game);
  const baseDelay = randomRange(game, 2.2, 5.2);
  const delay = baseDelay / (spot.biteRate * bait.attraction);
  const species = chooseSpecies(game, game.cast.zone);
  game.waiting = {
    t: 0,
    biteAt: delay,
    biteWindow: 0.95,
    species,
    shadowX: clamp(game.cast.toX + randomRange(game, -0.18, 0.18), 0.36, 0.94),
    shadowY: clamp(game.cast.toY + randomRange(game, 0.08, 0.2), 0.66, 0.9),
    nibbles: 0,
    nextNibble: randomRange(game, 0.7, 1.4),
  };
  game.phase = "waiting";
  game.message = "The bobber settles. Small rings mean interest; a plunge means strike.";
}

export function hookFish(game) {
  if (game.phase === "waiting") {
    game.phase = "aim";
    game.cast = null;
    game.waiting = null;
    game.combo = 0;
    game.message = "Too soon — the shadow bolts. Cast again.";
    game.events.push({ type: "miss" });
    return false;
  }
  if (game.phase !== "bite" || !game.waiting) return false;
  const species = game.waiting.species;
  const weight = randomRange(game, species.minKg, species.maxKg);
  const value = Math.max(2, Math.round(weight * species.valuePerKg * randomRange(game, 0.9, 1.18)));
  game.hooked = {
    species,
    weight,
    value,
    distance: game.cast.distance,
    maxDistance: game.cast.distance,
    stamina: 42 + species.strength * 34 + weight * 5,
    maxStamina: 42 + species.strength * 34 + weight * 5,
    tension: 38,
    snapRisk: 0,
    slackTime: 0,
    direction: nextRandom(game) < 0.5 ? -1 : 1,
    surgeTimer: randomRange(game, 1.4, 2.4),
    surgeState: "calm",
    surgeT: 0,
    x: game.cast.toX,
    y: game.cast.toY + 0.13,
    fightTime: 0,
  };
  game.phase = "fighting";
  game.message = `Hooked a ${species.name}! Reel in the green, ease off on surges.`;
  game.events.push({ type: "hook", species: species.id });
  return true;
}

function finishCatch(game) {
  const fish = game.hooked;
  const perfect = fish.snapRisk < 8 && fish.fightTime < 18;
  const comboBonus = game.combo * 12;
  const score = fish.value * 10 + Math.round(fish.weight * 35) + comboBonus + (perfect ? 90 : 0);
  game.combo += 1;
  game.bestCombo = Math.max(game.bestCombo, game.combo);
  game.caught += 1;
  game.score += score;
  game.lastCatch = {
    species: fish.species,
    weight: fish.weight,
    value: fish.value,
    score,
    perfect,
    spot: currentSpot(game).name,
    bait: currentBait(game).name,
    phase: dayPhaseLabel(game),
    kept: true,
  };
  game.log.unshift({ ...game.lastCatch });
  game.hooked = null;
  game.cast = null;
  game.waiting = null;
  game.phase = "caught";
  game.message = `${fish.species.name} landed and counted.`;
  game.events.push({ type: "catch", species: fish.species.id, perfect });
}

function loseFish(game, reason) {
  game.escaped += 1;
  game.combo = 0;
  game.hooked = null;
  game.cast = null;
  game.waiting = null;
  game.phase = "aim";
  game.message = reason;
  game.events.push({ type: "escape" });
}

export function keepCatch(game) {
  if (game.phase !== "caught") return false;
  game.phase = game.timeLeft <= 0 ? "end" : "aim";
  game.message = "Kept in the creel. Sell it at the shop or cast again.";
  game.events.push({ type: "keep" });
  return true;
}

export function releaseCatch(game) {
  if (game.phase !== "caught" || !game.lastCatch) return false;
  const bonus = Math.round(game.lastCatch.value * 0.35);
  game.coins += bonus;
  game.score += bonus * 4;
  game.released += 1;
  game.lastCatch.kept = false;
  if (game.log[0]) game.log[0].kept = false;
  game.phase = game.timeLeft <= 0 ? "end" : "aim";
  game.message = `Released gently. The river pays ${bonus} coins in luck.`;
  game.events.push({ type: "release", bonus });
  return true;
}

export function creelValue(game) {
  return game.log.filter((entry) => entry.kept && !entry.sold).reduce((sum, entry) => sum + entry.value, 0);
}

export function openShop(game) {
  if (!["aim", "caught", "title"].includes(game.phase)) return false;
  game.previousPhase = game.phase === "caught" ? "aim" : game.phase;
  game.phase = "shop";
  game.message = "Sell the creel, restock bait, or upgrade gear.";
  game.events.push({ type: "shop" });
  return true;
}

export function closeShop(game) {
  if (game.phase !== "shop") return false;
  game.phase = game.timeLeft <= 0 ? "end" : "aim";
  game.message = "Back to the water. The shadows are moving.";
  return true;
}

export function sellAll(game) {
  const value = creelValue(game);
  if (value <= 0) {
    game.message = "The creel is empty; there is nothing to sell.";
    return 0;
  }
  for (const entry of game.log) if (entry.kept && !entry.sold) entry.sold = true;
  game.coins += value;
  game.soldValue += value;
  game.score += value * 3;
  game.message = `Sold the creel for ${value} coins.`;
  game.events.push({ type: "sell", value });
  return value;
}

export function shopPrice(game, item) {
  if (item.kind === "bait") return item.price;
  const tier = game.gear[item.gearId];
  const next = GEAR[item.gearId][tier + 1];
  return next ? next.price : null;
}

export function buyItem(game, itemId) {
  const item = SHOP_ITEMS.find((candidate) => candidate.id === itemId);
  if (!item || game.phase !== "shop") return false;
  const price = shopPrice(game, item);
  if (price === null) {
    game.message = "That gear is already the finest on the pier.";
    return false;
  }
  if (game.coins < price) {
    game.message = `Need ${price} coins; you have ${game.coins}. Sell fish first.`;
    game.events.push({ type: "denied" });
    return false;
  }
  game.coins -= price;
  if (item.kind === "bait") {
    const bait = BAITS.find((candidate) => candidate.id === item.baitId);
    game.baitCounts[item.baitId] += bait.pack;
    game.message = `Bought ${item.name}.`;
  } else {
    game.gear[item.gearId] += 1;
    game.message = `Upgraded to ${GEAR[item.gearId][game.gear[item.gearId]].name}.`;
  }
  game.events.push({ type: "buy", item: item.id });
  return true;
}

function updateFight(game, dt, input) {
  const fish = game.hooked;
  if (!fish) return;
  fish.fightTime += dt;
  fish.surgeTimer -= dt;
  if (fish.surgeState === "calm" && fish.surgeTimer <= 0) {
    fish.surgeState = "warning";
    fish.surgeT = 0.72;
    fish.direction = nextRandom(game) < 0.5 ? -1 : 1;
    game.message = `It turns ${fish.direction < 0 ? "left" : "right"} — lean ${fish.direction < 0 ? "right" : "left"} and ease the reel.`;
    game.events.push({ type: "warning" });
  } else if (fish.surgeState === "warning") {
    fish.surgeT -= dt;
    if (fish.surgeT <= 0) {
      fish.surgeState = "surging";
      fish.surgeT = randomRange(game, 0.75, 1.25);
      game.events.push({ type: "surge" });
    }
  } else if (fish.surgeState === "surging") {
    fish.surgeT -= dt;
    if (fish.surgeT <= 0) {
      fish.surgeState = "calm";
      fish.surgeTimer = randomRange(game, 1.5, 2.8) / fish.species.speed;
    }
  }

  const lineStrength = GEAR.line[game.gear.line].strength;
  const reelSpeed = GEAR.reel[game.gear.reel].speed;
  const correctLean = input.lean === -fish.direction;
  const wrongLean = input.lean === fish.direction;
  let tensionDelta = input.reelHeld ? 34 : -30;
  if (fish.surgeState === "surging") tensionDelta += input.reelHeld ? 42 : 13;
  if (correctLean) tensionDelta -= 13;
  if (wrongLean) tensionDelta += 10;
  fish.tension = clamp(fish.tension + tensionDelta * dt / lineStrength, 0, 112);

  const sweet = fish.tension >= 42 && fish.tension <= 80;
  if (input.reelHeld && sweet) {
    const pull = (2.1 + reelSpeed * 1.55) * (correctLean ? 1.22 : 1);
    fish.distance -= pull * dt;
    fish.stamina -= (7.5 + reelSpeed * 3.2) * dt;
    fish.slackTime = 0;
  } else if (input.reelHeld && fish.tension > 80) {
    fish.distance -= 0.65 * dt;
    fish.stamina -= 2.2 * dt;
  } else {
    fish.distance += (fish.surgeState === "surging" ? 2.4 : 0.45) * dt;
    fish.stamina = Math.min(fish.maxStamina, fish.stamina + 1.1 * dt);
  }

  if (fish.tension > 92) fish.snapRisk += (fish.tension - 92) * dt * 2.4 / lineStrength;
  else fish.snapRisk = Math.max(0, fish.snapRisk - dt * 5);
  if (fish.tension < 16) fish.slackTime += dt;
  else fish.slackTime = Math.max(0, fish.slackTime - dt * 2);

  fish.x = clamp(0.3 + (fish.distance / Math.max(1, fish.maxDistance)) * 0.58, 0.3, 0.92);
  fish.y = 0.68 + Math.sin(game.elapsed * 2.4) * 0.025 + (fish.surgeState === "surging" ? -0.035 : 0);

  if (fish.snapRisk >= 100) {
    loseFish(game, "The line sings, then snaps. Ease off before the red.");
  } else if (fish.slackTime > 2.4) {
    loseFish(game, "Too much slack — the hook slips free.");
  } else if (fish.distance <= 0.4 || fish.stamina <= 0) {
    finishCatch(game);
  }
}

export function updateGame(game, dt, input = {}) {
  const step = clamp(dt, 0, 0.05);
  game.elapsed += step;
  if (game.messageTimer > 0) game.messageTimer -= step;

  if (!["title", "shop", "caught", "end"].includes(game.phase)) {
    game.timeLeft = Math.max(0, game.timeLeft - step);
    if (game.timeLeft <= 0 && ["aim", "waiting", "bite"].includes(game.phase)) {
      game.phase = "end";
      game.cast = null;
      game.waiting = null;
      game.message = "The lanterns take over. The day is written in the ledger.";
      game.events.push({ type: "end" });
      return game;
    }
  }

  if (game.phase === "aim" && game.aim.charging) {
    game.aim.power += game.aim.direction * step * 0.82;
    if (game.aim.power >= 1) {
      game.aim.power = 1;
      game.aim.direction = -1;
    }
    if (game.aim.power <= 0.08) {
      game.aim.power = 0.08;
      game.aim.direction = 1;
    }
  }

  if (game.phase === "casting" && game.cast) {
    game.cast.t += step;
    if (game.cast.t >= game.cast.duration) {
      game.events.push({ type: "splash" });
      beginWaiting(game);
    }
  } else if (game.phase === "waiting" && game.waiting) {
    game.waiting.t += step;
    if (game.waiting.t >= game.waiting.nextNibble && game.waiting.t < game.waiting.biteAt) {
      game.waiting.nibbles += 1;
      game.waiting.nextNibble += randomRange(game, 0.65, 1.25);
      game.events.push({ type: "nibble" });
    }
    if (game.waiting.t >= game.waiting.biteAt) {
      game.phase = "bite";
      game.waiting.biteT = 0;
      game.message = "STRIKE! Press SPACE or click before the rings fade.";
      game.events.push({ type: "bite" });
    }
  } else if (game.phase === "bite" && game.waiting) {
    game.waiting.biteT += step;
    if (game.waiting.biteT > game.waiting.biteWindow) {
      game.escaped += 1;
      game.combo = 0;
      game.cast = null;
      game.waiting = null;
      game.phase = "aim";
      game.message = "The bobber rises empty. That one read you first.";
      game.events.push({ type: "miss" });
    }
  } else if (game.phase === "fighting") {
    updateFight(game, step, { reelHeld: Boolean(input.reelHeld), lean: input.lean || 0 });
  }
  return game;
}

export function daySummary(game) {
  const kept = game.log.filter((entry) => entry.kept && !entry.sold);
  const best = [...game.log].sort((a, b) => b.value - a.value)[0] || null;
  return {
    caught: game.caught,
    escaped: game.escaped,
    casts: game.casts,
    coins: game.coins,
    creelValue: creelValue(game),
    soldValue: game.soldValue,
    released: game.released,
    score: game.score,
    best,
    keptCount: kept.length,
  };
}
