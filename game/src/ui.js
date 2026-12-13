import { BAITS, GEAR, SHOP_ITEMS, SPOTS } from "./config.js";
import { creelValue, currentBait, currentSpot, dayPhaseLabel, daySummary, shopPrice } from "./game.js";

function formatTime(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

function rarityClass(rarity) {
  return rarity.toLowerCase();
}

function logRows(game) {
  if (!game.log.length) {
    return `<div class="empty-log">No fish yet.<br>The first shadow is waiting.</div>`;
  }
  return game.log.slice(0, 5).map((entry) => `
    <div class="log-row">
      <span class="fish-dot" style="background:${entry.species.color}"></span>
      <span class="log-name">${entry.species.name}</span>
      <span>${entry.weight.toFixed(2)} kg</span>
      <strong>${entry.sold ? "sold" : entry.kept ? `${entry.value}c` : "released"}</strong>
    </div>`).join("");
}

function titleModal(game) {
  return `
    <div class="modal-card title-card">
      <div class="eyebrow">ONE DAY · THREE WATERS · EVERY CATCH COUNTED</div>
      <h1>TIDELEDGER</h1>
      <p class="subtitle">Read the shadows. Choose the bait. Keep the line alive.</p>
      <div class="how-grid">
        <div><strong>1 · Choose</strong><span>Spot, bait and time change the fish.</span></div>
        <div><strong>2 · Cast</strong><span>Hold and release for near, mid or far water.</span></div>
        <div><strong>3 · Strike</strong><span>Wait for the plunge, not the nibble.</span></div>
        <div><strong>4 · Fight</strong><span>Reel in the green. Lean against surges.</span></div>
      </div>
      <button class="primary" data-action="start">Start the fishing day</button>
      <p class="keys">SPACE / mouse: cast, strike, reel · ← → or A/D: lean · 1–3: spot · Q/W/E: bait · B: shop · M: mute</p>
    </div>`;
}

function catchModal(game) {
  const entry = game.lastCatch;
  if (!entry) return "";
  return `
    <div class="modal-card catch-card">
      <div class="eyebrow">${entry.perfect ? "PERFECT LANDING" : "CATCH COUNTED"}</div>
      <h2>${entry.species.name}</h2>
      <div class="rarity ${rarityClass(entry.species.rarity)}">${entry.species.rarity}</div>
      <div class="catch-stats">
        <div><span>Weight</span><strong>${entry.weight.toFixed(2)} kg</strong></div>
        <div><span>Value</span><strong>${entry.value} coins</strong></div>
        <div><span>Score</span><strong>+${entry.score}</strong></div>
      </div>
      <p>${entry.spot} · ${entry.bait} · ${entry.phase}. Combo ×${game.combo}.</p>
      <div class="button-row">
        <button class="primary" data-action="keep">Keep in creel</button>
        <button data-action="release">Release for luck</button>
        <button data-action="shop">Open shop</button>
      </div>
    </div>`;
}

function shopModal(game) {
  const items = SHOP_ITEMS.map((item) => {
    const price = shopPrice(game, item);
    const owned = item.kind === "gear" ? GEAR[item.gearId][game.gear[item.gearId]].name : `${game.baitCounts[item.baitId]} in pouch`;
    const next = item.kind === "gear" && price !== null ? GEAR[item.gearId][game.gear[item.gearId] + 1].name : "";
    return `
      <div class="shop-row">
        <div>
          <strong>${item.kind === "gear" && next ? next : item.name}</strong>
          <span>${item.note}</span>
          <small>${owned}</small>
        </div>
        <button data-action="buy" data-item="${item.id}" ${price === null || game.coins < price ? "disabled" : ""}>
          ${price === null ? "Finest" : `${price}c`}
        </button>
      </div>`;
  }).join("");
  return `
    <div class="modal-card shop-card">
      <div class="eyebrow">DOCKSIDE LEDGER & SHOP</div>
      <h2>What the day is worth</h2>
      <div class="ledger-summary">
        <div><span>Coins in purse</span><strong>${game.coins}c</strong></div>
        <div><span>Creel value</span><strong>${creelValue(game)}c</strong></div>
        <div><span>Already sold</span><strong>${game.soldValue}c</strong></div>
      </div>
      <button class="primary wide" data-action="sell" ${creelValue(game) <= 0 ? "disabled" : ""}>Sell whole creel for ${creelValue(game)}c</button>
      <div class="shop-list">${items}</div>
      <button class="wide" data-action="close-shop">Back to the water</button>
    </div>`;
}

function endModal(game) {
  const summary = daySummary(game);
  return `
    <div class="modal-card end-card">
      <div class="eyebrow">THE LEDGER CLOSES</div>
      <h2>${summary.caught ? "A day written in scales" : "The water keeps its secrets"}</h2>
      <div class="catch-stats">
        <div><span>Caught</span><strong>${summary.caught}</strong></div>
        <div><span>Score</span><strong>${summary.score}</strong></div>
        <div><span>Coins</span><strong>${summary.coins}c</strong></div>
      </div>
      <p>${summary.casts} casts · ${summary.escaped} escaped · ${summary.released} released · creel worth ${summary.creelValue}c · sold ${summary.soldValue}c.</p>
      <p>${summary.best ? `Best catch: ${summary.best.species.name}, ${summary.best.weight.toFixed(2)} kg, ${summary.best.value} coins.` : "No catch today. Change spot, bait or cast distance and try again."}</p>
      <div class="button-row">
        <button class="primary" data-action="restart">Fish another day</button>
        <button data-action="shop">Final shop visit</button>
      </div>
    </div>`;
}

export function renderUI(game, els) {
  els.time.textContent = formatTime(game.timeLeft);
  els.phase.textContent = dayPhaseLabel(game);
  els.coins.textContent = `${game.coins}c`;
  els.caught.textContent = String(game.caught);
  els.score.textContent = String(game.score);
  els.combo.textContent = game.combo > 1 ? `Combo ×${game.combo}` : "";
  els.message.textContent = game.message;
  els.spotName.textContent = currentSpot(game).name;
  els.baitName.textContent = `${currentBait(game).name} ×${game.baitCounts[game.baitId]}`;
  els.gearLine.textContent = `${GEAR.rod[game.gear.rod].name} · ${GEAR.line[game.gear.line].name} · ${GEAR.reel[game.gear.reel].name}`;
  els.log.innerHTML = logRows(game);
  els.creel.textContent = `${creelValue(game)}c in creel`;

  for (const button of els.spotButtons) {
    button.classList.toggle("active", button.dataset.spot === game.spotId);
    button.disabled = !["aim", "title"].includes(game.phase);
  }
  for (const button of els.baitButtons) {
    const bait = BAITS.find((candidate) => candidate.id === button.dataset.bait);
    button.classList.toggle("active", button.dataset.bait === game.baitId);
    button.disabled = !["aim", "title"].includes(game.phase) || game.baitCounts[bait.id] <= 0;
    button.querySelector("small").textContent = `×${game.baitCounts[bait.id]}`;
  }

  const showPower = game.phase === "aim";
  els.powerWrap.classList.toggle("hidden", !showPower);
  if (showPower) {
    els.powerFill.style.width = `${Math.round(game.aim.power * 100)}%`;
    els.powerLabel.textContent = game.aim.charging ? `Cast power ${Math.round(game.aim.power * 100)}%` : "Hold to charge cast";
  }

  const showTension = game.phase === "fighting" && game.hooked;
  els.tensionWrap.classList.toggle("hidden", !showTension);
  if (showTension) {
    const fish = game.hooked;
    els.tensionFill.style.width = `${Math.min(100, fish.tension)}%`;
    els.tensionFill.className = fish.tension > 86 ? "danger" : fish.tension >= 42 && fish.tension <= 80 ? "sweet" : "slack";
    els.tensionLabel.textContent = `${fish.species.name} · ${fish.distance.toFixed(1)} m · tension ${Math.round(fish.tension)}%`;
    els.staminaFill.style.width = `${Math.max(0, fish.stamina / fish.maxStamina * 100)}%`;
  }

  let modal = "";
  if (game.phase === "title") modal = titleModal(game);
  if (game.phase === "caught") modal = catchModal(game);
  if (game.phase === "shop") modal = shopModal(game);
  if (game.phase === "end") modal = endModal(game);
  if (els.modal.dataset.phase !== game.phase || ["shop", "caught", "end"].includes(game.phase)) {
    els.modal.innerHTML = modal;
    els.modal.dataset.phase = game.phase;
  }
  els.modal.classList.toggle("hidden", !modal);
  els.status.textContent = `${game.message} Caught ${game.caught}. Coins ${game.coins}.`;
}

export function spotButtonsHTML() {
  return SPOTS.map((spot, index) => `
    <button data-action="spot" data-spot="${spot.id}">
      <span>${index + 1} · ${spot.short}</span><small>${spot.depth}</small>
    </button>`).join("");
}

export function baitButtonsHTML() {
  return BAITS.map((bait, index) => `
    <button data-action="bait" data-bait="${bait.id}">
      <span>${["Q", "W", "E"][index]} · ${bait.short}</span><small>×0</small>
    </button>`).join("");
}
