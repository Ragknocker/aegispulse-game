/**
 * Frontend Canvas 2D renderer, input controller, and UI binding for Aegis Pulse: Grid Defense.
 */

import { SynthAudio } from "./audio/synth.js";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  ENDLESS_SECTOR_INFO,
  GRID_COLS,
  GRID_ROWS,
  MAPS,
  META_UPGRADES,
  TILE_SIZE,
  TOWERS,
} from "./engine/catalog.js";
import { GameSimulation, metaUpgradeCost } from "./engine/simulation.js";
import { SafeStorage } from "./engine/storage.js";
import { AnalyticsClient } from "./platform/analytics_client.js";
import { PAYMENT_CONFIG, buildUpiDeepLink } from "./platform/payments.js";
import { PlatformSDKAdapter } from "./platform/sdk_adapter.js";

const storage = new SafeStorage();
const sdk = new PlatformSDKAdapter();
const analytics = new AnalyticsClient();
let metaState = storage.loadMeta();
const audio = new SynthAudio(metaState.muted);

let selectedMapId = metaState.unlockedMaps[0] || "sector_01";
let endlessSeed = 20261206;
let sim = new GameSimulation({ mapId: selectedMapId, meta: metaState, endlessSeed });
let buildType = "pulse";
let selectedTowerId = null;
let hoverTile = null;
let lastFrameTime = performance.now();
let gameplayNotified = false;
let committedShardsInRun = 0;
let victoryRecordedInRun = false;
let runCountedInMeta = false;

// DOM elements
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const hudCore = document.getElementById("hud-core");
const hudCredits = document.getElementById("hud-credits");
const hudWave = document.getElementById("hud-wave");
const hudShards = document.getElementById("hud-shards");
const hudMutatorPill = document.getElementById("hud-mutator-pill");
const hudMutator = document.getElementById("hud-mutator");

const btnWave = document.getElementById("btn-wave");
const btnBoost = document.getElementById("btn-boost");
const btnSpeed = document.getElementById("btn-speed");
const btnPause = document.getElementById("btn-pause");
const btnMute = document.getElementById("btn-mute");
const btnCashout = document.getElementById("btn-cashout");
const btnLab = document.getElementById("btn-lab");

const towerBar = document.getElementById("tower-bar");
const inspectorText = document.getElementById("inspector-text");
const inspectorActions = document.getElementById("inspector-actions");
const btnUpgrade = document.getElementById("btn-upgrade");
const btnSell = document.getElementById("btn-sell");
const btnDeselect = document.getElementById("btn-deselect");

const overlayMenu = document.getElementById("overlay-menu");
const overlayDraft = document.getElementById("overlay-draft");
const overlayEnd = document.getElementById("overlay-end");
const overlaySupporter = document.getElementById("overlay-supporter");

const sectorList = document.getElementById("sector-list");
const endlessSeedBar = document.getElementById("endless-seed-bar");
const inputSeed = document.getElementById("input-seed");
const btnRerollSeed = document.getElementById("btn-reroll-seed");
const labList = document.getElementById("lab-list");
const menuShards = document.getElementById("menu-shards");
const menuStats = document.getElementById("menu-stats");
const btnDeploy = document.getElementById("btn-deploy");
const btnSupporter = document.getElementById("btn-supporter");
const btnSupporterClose = document.getElementById("btn-supporter-close");
const supporterPaymentBox = document.getElementById("supporter-payment-box");
const supporterPaymentNote = document.getElementById("supporter-payment-note");

const draftTitle = document.getElementById("draft-title");
const draftSubtitle = document.getElementById("draft-subtitle");
const draftNextLevel = document.getElementById("draft-next-level");
const draftCards = document.getElementById("draft-cards");
const endTitle = document.getElementById("end-title");
const endSubtitle = document.getElementById("end-subtitle");
const endSummary = document.getElementById("end-summary");
const btnEndMenu = document.getElementById("btn-end-menu");
const btnEndless = document.getElementById("btn-endless");
const btnEndRetry = document.getElementById("btn-end-retry");

if (sdk.isPortalRestricted()) {
  btnSupporter.classList.add("hidden");
}

function updateMuteButton() {
  btnMute.textContent = audio.muted ? "SFX: OFF" : "SFX: ON";
}
updateMuteButton();

function buildTowerButtons() {
  towerBar.innerHTML = "";
  for (const def of Object.values(TOWERS)) {
    const cost = sim.getTowerCost(def.id);
    const btn = document.createElement("button");
    btn.className = `tower-btn${buildType === def.id && !selectedTowerId ? " active" : ""}`;
    btn.title = def.description;
    btn.innerHTML = `
      <span class="tower-swatch" style="background:${def.color}"></span>
      <span>[${def.hotkey}] ${def.name}</span>
      <strong>${cost}</strong>
    `;
    btn.addEventListener("click", () => {
      audio.unlock();
      selectedTowerId = null;
      buildType = def.id;
      syncUI();
    });
    towerBar.appendChild(btn);
  }
}

function renderMenu() {
  menuShards.textContent = String(metaState.coreShards);
  menuStats.textContent =
    `Runs: ${metaState.totalRuns} • Campaign Best: ${metaState.bestWave}/15 (${metaState.victories} Wins) • ` +
    `Endless Best: Lv.${metaState.bestEndlessLevel || 0} (W${metaState.bestEndlessWave || 0})`;

  // Sectors + Endless Protocol
  sectorList.innerHTML = "";
  for (const map of MAPS) {
    const unlocked = metaState.unlockedMaps.includes(map.id);
    const card = document.createElement("div");
    card.className = `choice-card${selectedMapId === map.id ? " selected" : ""}`;
    card.innerHTML = `
      <div>
        <span class="badge">${map.difficulty}</span>
        <h3 style="margin-top:6px;font-size:14px">${map.name}</h3>
        <p class="muted-text" style="margin-top:4px">${map.description}</p>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
        <span class="muted-text">${unlocked ? (selectedMapId === map.id ? "Selected" : "Unlocked") : `Unlock: ${map.unlockCost} Shards`}</span>
        <button class="btn btn-sm ${unlocked ? "btn-primary" : "btn-accent"}">${unlocked ? "Select" : `Unlock (${map.unlockCost})`}</button>
      </div>
    `;
    card.addEventListener("click", () => {
      audio.unlock();
      if (unlocked) {
        selectedMapId = map.id;
      } else if (metaState.coreShards >= map.unlockCost) {
        metaState.coreShards -= map.unlockCost;
        metaState.unlockedMaps.push(map.id);
        selectedMapId = map.id;
        storage.saveMeta(metaState);
        analytics.track("sector_unlocked", { map_id: map.id });
      }
      renderMenu();
    });
    sectorList.appendChild(card);
  }

  // Endless Protocol Card
  const endlessCard = document.createElement("div");
  endlessCard.className = `choice-card${selectedMapId === ENDLESS_SECTOR_INFO.id ? " selected" : ""}`;
  endlessCard.innerHTML = `
    <div>
      <span class="badge endless">${ENDLESS_SECTOR_INFO.difficulty}</span>
      <h3 style="margin-top:6px;font-size:14px">${ENDLESS_SECTOR_INFO.name}</h3>
      <p class="muted-text" style="margin-top:4px">${ENDLESS_SECTOR_INFO.description}</p>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
      <span class="muted-text">${selectedMapId === ENDLESS_SECTOR_INFO.id ? "Selected" : `Best: Lv.${metaState.bestEndlessLevel || 0}`}</span>
      <button class="btn btn-sm btn-primary">Select</button>
    </div>
  `;
  endlessCard.addEventListener("click", () => {
    audio.unlock();
    selectedMapId = ENDLESS_SECTOR_INFO.id;
    renderMenu();
  });
  sectorList.appendChild(endlessCard);

  endlessSeedBar.classList.toggle("hidden", selectedMapId !== ENDLESS_SECTOR_INFO.id);

  // Core Lab Upgrades
  labList.innerHTML = "";
  for (const up of META_UPGRADES) {
    const lvl = metaState.upgrades[up.id] || 0;
    const cost = metaUpgradeCost(up.id, lvl);
    const canBuy = cost !== null && metaState.coreShards >= cost;
    const card = document.createElement("div");
    card.className = "choice-card";
    card.innerHTML = `
      <div>
        <span class="badge">Lvl ${lvl}/${up.maxLevel}</span>
        <h3 style="margin-top:6px;font-size:14px">${up.name}</h3>
        <p class="muted-text" style="margin-top:4px">${up.description}</p>
      </div>
      <button class="btn btn-sm ${canBuy ? "btn-primary" : "btn-ghost"}" ${canBuy ? "" : "disabled"}>
        ${cost === null ? "MAXED" : `Upgrade (${cost} Shards)`}
      </button>
    `;
    const btn = card.querySelector("button");
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      audio.unlock();
      if (cost !== null && metaState.coreShards >= cost) {
        metaState.coreShards -= cost;
        metaState.upgrades[up.id] = lvl + 1;
        storage.saveMeta(metaState);
        audio.playCardPick();
        analytics.track("meta_upgrade_bought", { upgrade_id: up.id, new_level: lvl + 1 });
        renderMenu();
        hudShards.textContent = String(metaState.coreShards);
      }
    });
    labList.appendChild(card);
  }
}

function startNewRun() {
  endlessSeed = Math.max(1, Number(inputSeed.value) || 20261206);
  const mode = selectedMapId === ENDLESS_SECTOR_INFO.id ? "endless_levels" : "campaign";
  sim = new GameSimulation({ mapId: selectedMapId, mode, endlessSeed, meta: metaState });
  selectedTowerId = null;
  committedShardsInRun = 0;
  victoryRecordedInRun = false;
  runCountedInMeta = false;
  overlayMenu.classList.add("hidden");
  overlayEnd.classList.add("hidden");
  overlayDraft.classList.add("hidden");
  if (!gameplayNotified) {
    sdk.gameplayStart();
    gameplayNotified = true;
  }
  analytics.track("run_started", { map_id: selectedMapId, mode, endless_seed: endlessSeed });
  syncUI();
}

function renderDraftOverlay() {
  const isTransition = sim.phase === "level_transition" && sim.pendingNextLevel;
  if (isTransition) {
    const next = sim.pendingNextLevel;
    draftTitle.textContent = `ENDLESS LEVEL ${sim.endlessLevel} CLEARED — ADVANCE TO LEVEL ${sim.endlessLevel + 1}`;
    draftSubtitle.textContent = "Install 1 Overclock Module to deploy onto the next procedural sector:";
    draftNextLevel.innerHTML =
      `<strong>Next Sector:</strong> ${next.name} &bull; ` +
      `<strong>Mutator:</strong> ${next.mutator.name} (${next.mutator.description})<br>` +
      `<span class="muted-text">Transition Bonus: +2 Core Integrity restored, 100% Tower Credits refunded, +${40 + sim.endlessLevel * 12} Clear Credits.</span>`;
    draftNextLevel.classList.remove("hidden");
  } else {
    draftTitle.textContent = sim.endlessOverdrive
      ? `OVERDRIVE WAVE ${sim.wave} CLEARED — SELECT OVERCLOCK MODULE`
      : "WAVE CLEARED — SELECT OVERCLOCK MODULE";
    draftSubtitle.textContent = "Choose 1 permanent tactical modifier for the remainder of this run:";
    draftNextLevel.classList.add("hidden");
  }

  draftCards.innerHTML = "";
  for (const card of sim.draftChoices) {
    const el = document.createElement("div");
    el.className = "choice-card";
    const rarityClass = card.rarity === "Rare" ? "rare" : card.rarity === "Uncommon" ? "uncommon" : "";
    el.innerHTML = `
      <div>
        <span class="badge ${rarityClass}">${card.rarity}</span>
        <h3 style="margin-top:8px;font-size:15px">${card.name}</h3>
        <p class="muted-text" style="margin-top:6px;line-height:1.45">${card.description}</p>
      </div>
      <button class="btn btn-primary btn-sm">${isTransition ? `Install & Deploy Lv.${sim.endlessLevel + 1}` : "Install Module"}</button>
    `;
    el.addEventListener("click", () => {
      audio.unlock();
      const res = sim.pickDraftCard(card.id);
      if (res.ok) {
        audio.playCardPick();
        if (res.advancedLevel) {
          selectedTowerId = null;
        }
        overlayDraft.classList.add("hidden");
        analytics.track("card_picked", {
          card_id: card.id,
          wave: sim.mode === "endless_levels" ? sim.globalWave : sim.wave,
          endless_level: sim.endlessLevel,
        });
        syncUI();
      }
    });
    draftCards.appendChild(el);
  }
  overlayDraft.classList.remove("hidden");
}

function renderEndOverlay(won) {
  if (gameplayNotified) {
    sdk.gameplayStop();
    gameplayNotified = false;
  }
  if (!runCountedInMeta) {
    metaState.totalRuns += 1;
    runCountedInMeta = true;
  }
  if (sim.mode === "endless_levels") {
    metaState.bestEndlessLevel = Math.max(metaState.bestEndlessLevel || 0, sim.endlessLevel);
    metaState.bestEndlessWave = Math.max(metaState.bestEndlessWave || 0, sim.globalWave);
  } else {
    metaState.bestWave = Math.max(metaState.bestWave, Math.min(15, sim.wave));
    if (sim.endlessOverdrive) {
      metaState.bestEndlessWave = Math.max(metaState.bestEndlessWave || 0, sim.wave);
    }
    if (won && !victoryRecordedInRun) {
      metaState.victories += 1;
      victoryRecordedInRun = true;
    }
  }
  const shardDelta = Math.max(0, sim.stats.shardsEarned - committedShardsInRun);
  metaState.coreShards += shardDelta;
  committedShardsInRun = sim.stats.shardsEarned;
  storage.saveMeta(metaState);

  audio.playEnd(won);
  analytics.track("run_ended", {
    won,
    mode: sim.mode,
    endless_level: sim.endlessLevel,
    map_id: sim.map.id,
    wave_reached: sim.mode === "endless_levels" ? sim.globalWave : sim.wave,
    kills: sim.stats.kills,
    damage_dealt: sim.stats.damageDealt,
    shards_earned: shardDelta,
    towers_built: sim.stats.towersBuilt,
    tower_kills: sim.stats.towerKills,
    cards_picked: sim.pickedCards,
    rewarded_boost_used: sim.rewardedBoostUsed,
    elapsed_sec: Math.round(sim.stats.elapsedSec),
  });

  const canEnterOverdrive = sim.mode === "campaign" && won && !sim.endlessOverdrive;
  btnEndless.classList.toggle("hidden", !canEnterOverdrive);

  if (sim.mode === "endless_levels") {
    endTitle.textContent = "ENDLESS PROTOCOL COMPLETE";
    endSubtitle.textContent = `Reached Endless Level ${sim.endlessLevel} (Total Wave ${sim.globalWave}) with ${sim.stats.endlessLevelsCleared} sectors cleared.`;
  } else if (sim.endlessOverdrive) {
    endTitle.textContent = "ENDLESS OVERDRIVE COMPLETE";
    endSubtitle.textContent = `Survived through Overdrive Wave ${sim.wave} in ${sim.map.name}!`;
  } else {
    endTitle.textContent = won ? "VICTORY — SECTOR SECURED" : "CORE BREACHED — RUN COMPLETE";
    endSubtitle.textContent = won
      ? `All ${sim.totalWaves} waves neutralized in ${sim.map.name}! Push into Endless Overdrive (Wave 16+) or bank your Core Shards.`
      : `Defended through Wave ${sim.wave} of ${sim.totalWaves}. Spend Core Shards to grow stronger.`;
  }

  const waveLabel =
    sim.mode === "endless_levels"
      ? `Lv.${sim.endlessLevel} (Wave ${sim.globalWave})`
      : sim.endlessOverdrive
      ? `Wave ${sim.wave} (∞)`
      : `${sim.wave} / ${sim.totalWaves}`;

  endSummary.innerHTML = `
    <div class="summary-cell"><span class="stat-label">${sim.mode === "endless_levels" ? "ENDLESS REACHED" : "WAVE REACHED"}</span><br><strong>${waveLabel}</strong></div>
    <div class="summary-cell"><span class="stat-label">SHARDS EARNED</span><br><strong style="color:#c084fc">+${sim.stats.shardsEarned} Shards</strong></div>
    <div class="summary-cell"><span class="stat-label">HOSTILES CLEARED</span><br><strong>${sim.stats.kills}</strong></div>
    <div class="summary-cell"><span class="stat-label">TOTAL DAMAGE</span><br><strong>${sim.stats.damageDealt.toLocaleString()}</strong></div>
  `;
  overlayEnd.classList.remove("hidden");
  syncUI();
}

function syncUI() {
  hudCore.textContent = `${sim.coreHp}/${sim.maxCoreHp}`;
  hudCredits.textContent = String(sim.credits);
  if (sim.mode === "endless_levels") {
    hudWave.textContent = `LV ${sim.endlessLevel} • ${sim.wave}/${sim.totalWaves}`;
  } else if (sim.endlessOverdrive) {
    hudWave.textContent = `W ${sim.wave} • ∞`;
  } else {
    hudWave.textContent = `${sim.wave}/${sim.totalWaves}`;
  }
  hudShards.textContent = String(metaState.coreShards);

  if (sim.mode === "endless_levels" && sim.activeMutator) {
    hudMutatorPill.classList.remove("hidden");
    hudMutator.textContent = sim.activeMutator.name;
    hudMutatorPill.title = sim.activeMutator.description;
  } else {
    hudMutatorPill.classList.add("hidden");
  }

  const canCashout =
    sim.phase === "prep" && ((sim.mode === "endless_levels" && sim.globalWave > 0) || sim.endlessOverdrive);
  btnCashout.classList.toggle("hidden", !canCashout);

  btnWave.disabled = sim.phase !== "prep";
  btnWave.textContent =
    sim.phase === "prep"
      ? `Launch Wave ${sim.mode === "endless_levels" ? sim.globalWave + 1 : sim.wave + 1}`
      : `Wave ${sim.mode === "endless_levels" ? sim.globalWave : sim.wave} Active`;

  btnBoost.disabled = sim.rewardedBoostUsed || sim.phase === "victory" || sim.phase === "defeat";
  btnBoost.textContent = sim.rewardedBoostUsed ? "Boost Used" : "+75 Overclock";

  btnSpeed.textContent = `${sim.speedMultiplier}x`;
  btnPause.textContent = sim.paused ? "Resume" : "Pause";

  buildTowerButtons();

  const sel = sim.towers.find((t) => t.id === selectedTowerId);
  if (sel) {
    const def = TOWERS[sel.type];
    const st = sim.getTowerStats(sel);
    const upCost = sim.getUpgradeCost(sel);
    const sellVal = sim.getSellRefund(sel);
    inspectorText.textContent = `${def.name} Lv.${sel.level} • DMG ${st.damage} • RNG ${Math.round(st.range)} • Kills ${sel.kills}`;
    inspectorActions.classList.remove("hidden");
    btnUpgrade.disabled = upCost === null || sim.credits < upCost;
    btnUpgrade.textContent = upCost === null ? "Max Level" : `Upgrade (${upCost})`;
    btnSell.textContent = `Sell (+${sellVal})`;
  } else {
    const def = TOWERS[buildType];
    inspectorText.textContent = `Build Mode: ${def.name} (${sim.getTowerCost(buildType)} cr) — ${def.description}`;
    inspectorActions.classList.add("hidden");
  }
}

function canvasPointToTile(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_WIDTH / rect.width;
  const scaleY = CANVAS_HEIGHT / rect.height;
  const x = (clientX - rect.left) * scaleX;
  const y = (clientY - rect.top) * scaleY;
  return {
    gx: Math.floor(x / TILE_SIZE),
    gy: Math.floor(y / TILE_SIZE),
  };
}

canvas.addEventListener("mousemove", (e) => {
  hoverTile = canvasPointToTile(e.clientX, e.clientY);
});

canvas.addEventListener("mouseleave", () => {
  hoverTile = null;
});

canvas.addEventListener("click", (e) => {
  audio.unlock();
  if (sim.phase === "victory" || sim.phase === "defeat" || sim.phase === "draft") return;
  const { gx, gy } = canvasPointToTile(e.clientX, e.clientY);
  const existing = sim.towers.find((t) => t.gx === gx && t.gy === gy);
  if (existing) {
    selectedTowerId = existing.id;
    syncUI();
    return;
  }
  const res = sim.placeTower(buildType, gx, gy);
  if (res.ok) {
    audio.playBuild();
    selectedTowerId = res.tower.id;
    syncUI();
  }
});

btnWave.addEventListener("click", () => {
  audio.unlock();
  const res = sim.startNextWave();
  if (res.ok) {
    audio.playWaveStart();
    analytics.track("wave_started", { wave: res.wave, map_id: sim.map.id });
    syncUI();
  }
});

btnBoost.addEventListener("click", async () => {
  audio.unlock();
  const res = await sdk.showRewardedBoost({
    onPauseAudio: () => { sim.paused = true; },
    onResumeAudio: () => { sim.paused = false; },
  });
  if (res.granted) {
    const applied = sim.applyRewardedBoost();
    if (applied.ok) {
      audio.playCardPick();
      analytics.track("rewarded_boost_used", { source: res.source, wave: sim.wave });
      syncUI();
    }
  }
});

btnSpeed.addEventListener("click", () => {
  sim.speedMultiplier = sim.speedMultiplier === 1 ? 2 : 1;
  syncUI();
});

btnPause.addEventListener("click", () => {
  sim.paused = !sim.paused;
  syncUI();
});

btnMute.addEventListener("click", () => {
  audio.setMuted(!audio.muted);
  metaState.muted = audio.muted;
  storage.saveMeta(metaState);
  updateMuteButton();
});

btnLab.addEventListener("click", () => {
  renderMenu();
  overlayMenu.classList.remove("hidden");
});

btnCashout.addEventListener("click", () => {
  audio.unlock();
  sim.cashOutEndlessRun();
});

btnEndless.addEventListener("click", () => {
  audio.unlock();
  const res = sim.continueEndlessOverdrive();
  if (res.ok) {
    overlayEnd.classList.add("hidden");
    if (!gameplayNotified) {
      sdk.gameplayStart();
      gameplayNotified = true;
    }
    renderDraftOverlay();
    syncUI();
  }
});

btnRerollSeed.addEventListener("click", () => {
  inputSeed.value = String(Math.floor(100000 + Math.random() * 900000));
});

btnUpgrade.addEventListener("click", () => {
  audio.unlock();
  if (!selectedTowerId) return;
  const res = sim.upgradeTower(selectedTowerId);
  if (res.ok) {
    audio.playBuild();
    syncUI();
  }
});

btnSell.addEventListener("click", () => {
  if (!selectedTowerId) return;
  const res = sim.sellTower(selectedTowerId);
  if (res.ok) {
    selectedTowerId = null;
    syncUI();
  }
});

btnDeselect.addEventListener("click", () => {
  selectedTowerId = null;
  syncUI();
});

btnDeploy.addEventListener("click", () => {
  audio.unlock();
  startNewRun();
});

btnEndRetry.addEventListener("click", () => {
  audio.unlock();
  startNewRun();
});

btnEndMenu.addEventListener("click", () => {
  overlayEnd.classList.add("hidden");
  renderMenu();
  overlayMenu.classList.remove("hidden");
});

function renderSupporterModal() {
  supporterPaymentBox.innerHTML = "";
  const upiLink = buildUpiDeepLink();
  const gatewayUrl = String(PAYMENT_CONFIG.razorpayOrCashfreeUrl || "").trim();

  if (gatewayUrl) {
    const a = document.createElement("a");
    a.href = gatewayUrl;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.className = "btn btn-primary btn-sm";
    a.textContent = `Pay ₹${PAYMENT_CONFIG.suggestedAmountInr} via Google Pay / UPI`;
    supporterPaymentBox.appendChild(a);
  }

  if (upiLink) {
    const upiBtn = document.createElement("a");
    upiBtn.href = upiLink;
    upiBtn.className = "btn btn-accent btn-sm";
    upiBtn.textContent = `Open Google Pay / UPI App (₹${PAYMENT_CONFIG.suggestedAmountInr})`;
    supporterPaymentBox.appendChild(upiBtn);

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn btn-ghost btn-sm";
    copyBtn.textContent = `Copy UPI ID (${PAYMENT_CONFIG.upiVpa})`;
    copyBtn.addEventListener("click", () => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(PAYMENT_CONFIG.upiVpa).catch(() => {});
        copyBtn.textContent = "Copied UPI ID!";
      }
    });
    supporterPaymentBox.appendChild(copyBtn);
  }

  if (!gatewayUrl && !upiLink) {
    supporterPaymentNote.textContent =
      "Setup required: add your Razorpay/Cashfree Google Pay URL or Merchant UPI ID in game/src/platform/payments.js before publishing to enable live ₹ payments.";
  } else {
    supporterPaymentNote.textContent =
      "Payments go directly to the creator's verified Indian bank / Google Pay-linked merchant account. Zero pay-to-win perks.";
  }
}

btnSupporter.addEventListener("click", () => {
  renderSupporterModal();
  overlaySupporter.classList.remove("hidden");
});
btnSupporterClose.addEventListener("click", () => overlaySupporter.classList.add("hidden"));

for (const tabBtn of document.querySelectorAll(".tab-btn")) {
  tabBtn.addEventListener("click", () => {
    for (const b of document.querySelectorAll(".tab-btn")) b.classList.remove("active");
    for (const p of document.querySelectorAll(".tab-panel")) p.classList.remove("active");
    tabBtn.classList.add("active");
    document.getElementById(`tab-${tabBtn.dataset.tab}`).classList.add("active");
  });
}

window.addEventListener("keydown", (e) => {
  if (!overlayMenu.classList.contains("hidden")) return;
  if (e.key === "1") { selectedTowerId = null; buildType = "pulse"; syncUI(); }
  else if (e.key === "2") { selectedTowerId = null; buildType = "arc"; syncUI(); }
  else if (e.key === "3") { selectedTowerId = null; buildType = "cryo"; syncUI(); }
  else if (e.key === "4") { selectedTowerId = null; buildType = "rail"; syncUI(); }
  else if (e.key === " ") { e.preventDefault(); btnWave.click(); }
  else if (e.key.toLowerCase() === "f") { btnSpeed.click(); }
  else if (e.key.toLowerCase() === "p") { btnPause.click(); }
  else if (e.key.toLowerCase() === "m") { btnMute.click(); }
  else if (e.key === "Escape") { selectedTowerId = null; syncUI(); }
});

function dispatchEvents(events) {
  let uiDirty = false;
  for (const ev of events) {
    if (ev.type === "sfx_shoot") {
      audio.playShot(ev.towerType);
    } else if (ev.type === "core_hit") {
      audio.playCoreHit();
      uiDirty = true;
    } else if (ev.type === "wave_cleared") {
      uiDirty = true;
      if (sim.phase === "draft" || sim.phase === "level_transition") renderDraftOverlay();
    } else if (ev.type === "run_ended") {
      renderEndOverlay(ev.won);
    }
  }
  if (uiDirty) syncUI();
}

function drawFrame(now) {
  const dt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;

  const prevKills = sim.stats.kills;
  sim.step(dt);
  const events = sim.drainEvents();
  dispatchEvents(events);
  if (sim.stats.kills !== prevKills) {
    hudCredits.textContent = String(sim.credits);
  }

  renderCanvas(now / 1000);
  requestAnimationFrame(drawFrame);
}

function renderCanvas(timeSec) {
  ctx.fillStyle = "#060b16";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle tactical grid
  ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= GRID_COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * TILE_SIZE, 0);
    ctx.lineTo(x * TILE_SIZE, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= GRID_ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * TILE_SIZE);
    ctx.lineTo(CANVAS_WIDTH, y * TILE_SIZE);
    ctx.stroke();
  }

  // Path tiles
  const tileBg = sim.mapTheme?.tileBg || "rgba(30, 41, 59, 0.85)";
  const pathGlow = sim.mapTheme?.pathGlow || "rgba(56, 189, 248, 0.35)";
  const coreColor = sim.mapTheme?.coreColor || "#38bdf8";

  for (const [gx, gy] of sim.orderedTiles) {
    ctx.fillStyle = tileBg;
    ctx.fillRect(gx * TILE_SIZE + 2, gy * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
  }

  // Center energy line along path
  ctx.strokeStyle = pathGlow;
  ctx.lineWidth = 4;
  ctx.beginPath();
  sim.pixelPath.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();

  // Spawn & Core markers
  const start = sim.pixelPath[0];
  const end = sim.pixelPath[sim.pixelPath.length - 1];
  ctx.fillStyle = "#f43f5e";
  ctx.beginPath();
  ctx.arc(start.x, start.y, 14, 0, Math.PI * 2);
  ctx.fill();

  const pulse = 16 + Math.sin(timeSec * 4) * 3;
  ctx.fillStyle = pathGlow;
  ctx.beginPath();
  ctx.arc(end.x, end.y, pulse + 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.arc(end.x, end.y, 15, 0, Math.PI * 2);
  ctx.fill();

  // Subtle sector watermark in top-left corner
  ctx.save();
  ctx.font = "700 11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(226, 232, 240, 0.45)";
  const sectorLabel =
    sim.mode === "endless_levels"
      ? `${sim.map.name.toUpperCase()} • ${sim.activeMutator?.name.toUpperCase() || ""}`
      : sim.endlessOverdrive
      ? `${sim.map.name.toUpperCase()} • ENDLESS OVERDRIVE`
      : sim.map.name.toUpperCase();
  ctx.fillText(sectorLabel, 12, 18);
  ctx.restore();

  // Hover build preview
  if (hoverTile && !selectedTowerId && sim.phase !== "draft" && sim.phase !== "victory" && sim.phase !== "defeat") {
    const { gx, gy } = hoverTile;
    if (gx >= 0 && gx < GRID_COLS && gy >= 0 && gy < GRID_ROWS) {
      const valid = sim.canPlaceTower(gx, gy) && sim.credits >= sim.getTowerCost(buildType);
      const cx = gx * TILE_SIZE + TILE_SIZE / 2;
      const cy = gy * TILE_SIZE + TILE_SIZE / 2;
      const def = TOWERS[buildType];
      ctx.fillStyle = valid ? "rgba(16, 185, 129, 0.22)" : "rgba(244, 63, 94, 0.22)";
      ctx.fillRect(gx * TILE_SIZE + 2, gy * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.strokeStyle = valid ? "rgba(56, 189, 248, 0.35)" : "rgba(244, 63, 94, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, def.range * sim.modifiers.rangeMult, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Towers
  for (const tower of sim.towers) {
    const def = TOWERS[tower.type];
    if (tower.id === selectedTowerId) {
      const st = sim.getTowerStats(tower);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(tower.x, tower.y, st.range, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Base pad
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tower.x - 19, tower.y - 19, 38, 38, 8);
    ctx.fill();
    ctx.stroke();

    // Turret barrel / emitter
    ctx.save();
    ctx.translate(tower.x, tower.y);
    ctx.rotate(tower.angle);
    ctx.fillStyle = def.color;
    if (tower.type === "pulse") {
      ctx.fillRect(0, -4, 19, 8);
    } else if (tower.type === "rail") {
      ctx.fillRect(-4, -3, 24, 6);
    } else if (tower.type === "arc") {
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, 10);
      ctx.lineTo(-8, -10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Level pips
    for (let l = 0; l < tower.level; l++) {
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.arc(tower.x - 10 + l * 10, tower.y + 14, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Beams / Chains / Rings
  for (const b of sim.beams) {
    const alpha = Math.max(0, b.life / b.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = b.color;
    if (b.kind === "ring") {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * (1 - alpha * 0.4), 0, Math.PI * 2);
      ctx.stroke();
    } else if (b.kind === "chain") {
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      b.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    } else if (b.kind === "line") {
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Projectiles
  for (const p of sim.projectiles) {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Enemies
  for (const e of sim.enemies) {
    ctx.fillStyle = e.hitFlash > 0 ? "#ffffff" : e.color;
    ctx.beginPath();
    if (e.isBoss) {
      for (let k = 0; k < 8; k++) {
        const a = (Math.PI * 2 * k) / 8 + timeSec * 0.6;
        const px = e.x + Math.cos(a) * e.radius;
        const py = e.y + Math.sin(a) * e.radius;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (e.isElite) {
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * 2 * k) / 6;
        const px = e.x + Math.cos(a) * e.radius;
        const py = e.y + Math.sin(a) * e.radius;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    }
    ctx.fill();

    if (e.isElite && e.hitFlash === 0) {
      ctx.strokeStyle = "#99f6e4";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    if (e.slowTimer > 0) {
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius + 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // HP Bar
    const bw = e.radius * 2.2;
    const bh = 4;
    const bx = e.x - bw / 2;
    const by = e.y - e.radius - 9;
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = e.isBoss ? "#f59e0b" : "#10b981";
    ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
  }

  // Particles
  for (const pt of sim.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;

  // Floating Texts
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const ft of sim.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / 0.65);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
}

renderMenu();
syncUI();
requestAnimationFrame(drawFrame);
