/**
 * Deterministic core simulation for Aegis Pulse: Grid Defense.
 * Separated from DOM/Canvas so all game rules can be unit-tested in Node.js at 1000x real-time.
 */

import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  ENEMIES,
  GRID_COLS,
  GRID_ROWS,
  MAPS,
  META_UPGRADES,
  ROGUELITE_CARDS,
  TILE_SIZE,
  TOWERS,
} from "./catalog.js";
import { generateEndlessLevel } from "./level_gen.js";

export const TOTAL_WAVES = 15;
export const ENDLESS_WAVES_PER_LEVEL = 5;

export function buildPathTiles(waypoints) {
  const pathSet = new Set();
  const orderedTiles = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const [x1, y1] = waypoints[i];
    const [x2, y2] = waypoints[i + 1];
    const dx = Math.sign(x2 - x1);
    const dy = Math.sign(y2 - y1);
    let cx = x1;
    let cy = y1;
    while (true) {
      const key = `${cx},${cy}`;
      if (!pathSet.has(key)) {
        pathSet.add(key);
        orderedTiles.push([cx, cy]);
      }
      if (cx === x2 && cy === y2) break;
      cx += dx;
      cy += dy;
    }
  }
  return { pathSet, orderedTiles };
}

export function waypointsToPixels(waypoints) {
  return waypoints.map(([gx, gy]) => ({
    x: gx * TILE_SIZE + TILE_SIZE / 2,
    y: gy * TILE_SIZE + TILE_SIZE / 2,
  }));
}

export function buildWaveQueue(waveNumber, options = {}) {
  const effectiveWave = Math.max(1, options.effectiveWave ?? waveNumber);
  const mutator = options.mutator ?? null;
  const queue = [];

  const baseScale =
    effectiveWave <= 15
      ? 1 + (effectiveWave - 1) * 0.22
      : 4.08 * Math.pow(1.13, effectiveWave - 15);
  const scale = baseScale * (mutator?.enemyHpMult || 1);
  const speedScale =
    (1 + Math.min(0.45, Math.max(0, effectiveWave - 15) * 0.015)) *
    (mutator?.enemySpeedMult || 1);
  const extraArmor =
    Math.floor(Math.max(0, effectiveWave - 12) / 4) + (mutator?.extraArmor || 0);

  const rawCount = 6 + Math.min(28, effectiveWave * 2);
  const countBase = Math.max(6, Math.round(rawCount * (mutator?.waveCountMult || 1)));
  const spawnDelay = Math.max(0.18, 0.85 - effectiveWave * 0.025);

  for (let i = 0; i < countBase; i++) {
    let type = "drone";
    if (effectiveWave >= 2 && i % 4 === 2) type = "sprinter";
    if (effectiveWave >= 3 && i % 5 === 4) type = "bruiser";
    if (effectiveWave >= 5 && i % 7 === 6) type = "splitter";
    if (effectiveWave >= 8 && i % 9 === 8) type = "vanguard";
    queue.push({
      type,
      hpScale: scale,
      speedScale,
      extraArmor,
      delay: i === 0 ? 0.2 : spawnDelay,
    });
  }

  if (effectiveWave % 5 === 0) {
    const bossCount = effectiveWave >= 40 ? 3 : effectiveWave >= 25 ? 2 : 1;
    for (let b = 0; b < bossCount; b++) {
      queue.push({
        type: "overlord",
        hpScale: scale * (1 + (effectiveWave / 5 - 1) * 0.45),
        speedScale,
        extraArmor,
        delay: b === 0 ? 1.2 : 1.8,
      });
    }
  }
  return queue;
}

export function metaUpgradeCost(upgradeId, currentLevel) {
  const def = META_UPGRADES.find((u) => u.id === upgradeId);
  if (!def || currentLevel >= def.maxLevel) return null;
  return def.baseCost + currentLevel * def.costStep;
}

export class GameSimulation {
  constructor({ mapId = "sector_01", mode = null, endlessSeed = 20261206, meta = null, rng = Math.random } = {}) {
    this.rng = rng;
    this.mode = mode === "endless_levels" || mapId === "endless_protocol" ? "endless_levels" : "campaign";
    this.endlessSeed = (endlessSeed >>> 0) || 20261206;
    this.endlessLevel = this.mode === "endless_levels" ? 1 : 0;
    this.endlessOverdrive = false;
    this.pendingNextLevel = null;

    if (this.mode === "endless_levels") {
      this.map = generateEndlessLevel(this.endlessSeed, 1);
      this.activeMutator = this.map.mutator;
      this.mapTheme = this.map.theme;
    } else {
      this.map = MAPS.find((m) => m.id === mapId) || MAPS[0];
      this.activeMutator = null;
      this.mapTheme = null;
    }

    const { pathSet, orderedTiles } = buildPathTiles(this.map.waypoints);
    this.pathSet = pathSet;
    this.orderedTiles = orderedTiles;
    this.pixelPath = waypointsToPixels(this.map.waypoints);

    this.meta = meta || {
      coreShards: 0,
      upgrades: {
        start_credits: 0,
        core_integrity: 0,
        global_damage: 0,
        global_rate: 0,
        shard_yield: 0,
        early_bonus: 0,
      },
    };

    const up = this.meta.upgrades || {};
    this.maxCoreHp = 20 + (up.core_integrity || 0) * 3;
    this.coreHp = this.maxCoreHp;
    this.credits = 150 + (up.start_credits || 0) * 25 + (this.activeMutator?.bonusStartCredits || 0);

    this.wave = 0;
    this.globalWave = 0;
    this.totalWaves = this.mode === "endless_levels" ? ENDLESS_WAVES_PER_LEVEL : TOTAL_WAVES;
    this.phase = "prep"; // prep | combat | draft | level_transition | victory | defeat
    this.speedMultiplier = 1;
    this.paused = false;

    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.beams = [];
    this.particles = [];
    this.floatingTexts = [];

    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.nextId = 1;

    this.modifiers = {
      fireRateMult: 1 + (up.global_rate || 0) * 0.06,
      damageMult: 1 + (up.global_damage || 0) * 0.08,
      rangeMult: 1,
      creditMult: 1,
      extraArcChains: 0,
      slowedBonusDamage: 0,
      heavyBonusDamage: 0,
      costDiscount: 0,
      shardMult: 1 + (up.shard_yield || 0) * 0.15,
    };

    this.pickedCards = [];
    this.draftChoices = [];
    this.rewardedBoostUsed = false;

    this.stats = {
      kills: 0,
      damageDealt: 0,
      creditsEarned: 0,
      towersBuilt: 0,
      elapsedSec: 0,
      shardsEarned: 0,
      endlessLevelsCleared: 0,
      towerKills: { pulse: 0, arc: 0, cryo: 0, rail: 0 },
    };

    this.events = []; // Transient frame events for audio/analytics hooks
  }

  emit(type, payload = {}) {
    this.events.push({ type, ...payload });
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  getTowerCost(towerType) {
    const def = TOWERS[towerType];
    if (!def) return Infinity;
    return Math.max(15, Math.round(def.cost * (1 - this.modifiers.costDiscount)));
  }

  getUpgradeCost(tower) {
    if (!tower || tower.level >= 3) return null;
    const base = TOWERS[tower.type].cost;
    const mult = tower.level === 1 ? 0.85 : 1.35;
    return Math.max(20, Math.round(base * mult * (1 - this.modifiers.costDiscount)));
  }

  getSellRefund(tower) {
    return Math.round(tower.investedCredits * 0.7);
  }

  canPlaceTower(gx, gy) {
    if (gx < 0 || gx >= GRID_COLS || gy < 0 || gy >= GRID_ROWS) return false;
    if (this.pathSet.has(`${gx},${gy}`)) return false;
    return !this.towers.some((t) => t.gx === gx && t.gy === gy);
  }

  placeTower(towerType, gx, gy) {
    const def = TOWERS[towerType];
    if (!def) return { ok: false, reason: "invalid_type" };
    if (!this.canPlaceTower(gx, gy)) return { ok: false, reason: "blocked_tile" };
    const cost = this.getTowerCost(towerType);
    if (this.credits < cost) return { ok: false, reason: "insufficient_credits" };

    this.credits -= cost;
    const tower = {
      id: `tw_${this.nextId++}`,
      type: towerType,
      gx,
      gy,
      x: gx * TILE_SIZE + TILE_SIZE / 2,
      y: gy * TILE_SIZE + TILE_SIZE / 2,
      level: 1,
      cooldown: 0,
      angle: 0,
      investedCredits: cost,
      totalDamage: 0,
      kills: 0,
    };
    this.towers.push(tower);
    this.stats.towersBuilt += 1;
    this.emit("tower_placed", { towerType, gx, gy, cost });
    return { ok: true, tower };
  }

  upgradeTower(towerId) {
    const tower = this.towers.find((t) => t.id === towerId);
    if (!tower) return { ok: false, reason: "not_found" };
    const cost = this.getUpgradeCost(tower);
    if (cost === null) return { ok: false, reason: "max_level" };
    if (this.credits < cost) return { ok: false, reason: "insufficient_credits" };

    this.credits -= cost;
    tower.level += 1;
    tower.investedCredits += cost;
    this.emit("tower_upgraded", { towerId, type: tower.type, level: tower.level, cost });
    return { ok: true, tower };
  }

  sellTower(towerId) {
    const idx = this.towers.findIndex((t) => t.id === towerId);
    if (idx === -1) return { ok: false, reason: "not_found" };
    const tower = this.towers[idx];
    const refund = this.getSellRefund(tower);
    this.credits += refund;
    this.towers.splice(idx, 1);
    this.emit("tower_sold", { towerId, refund });
    return { ok: true, refund };
  }

  getTowerStats(tower) {
    const base = TOWERS[tower.type];
    const lvlScale = 1 + (tower.level - 1) * 0.48;
    const rateScale = 1 + (tower.level - 1) * 0.14;
    const rangeScale = 1 + (tower.level - 1) * 0.08;
    const mutFire = this.activeMutator?.fireRateMult || 1;
    const mutDamage = this.activeMutator?.damageMult || 1;
    const mutArc = this.activeMutator?.extraArcChains || 0;
    return {
      range: base.range * rangeScale * this.modifiers.rangeMult,
      fireRate: base.fireRate * rateScale * this.modifiers.fireRateMult * mutFire,
      damage: Math.round(base.damage * lvlScale * this.modifiers.damageMult * mutDamage),
      chainCount: (base.chainCount || 0) + (tower.level - 1) + this.modifiers.extraArcChains + mutArc,
      pierceCount: (base.pierceCount || 0) + (tower.level - 1),
      slowFactor: Math.min(0.68, (base.slowFactor || 0) + (tower.level - 1) * 0.08),
      slowDuration: (base.slowDuration || 0) + (tower.level - 1) * 0.4,
    };
  }

  startNextWave() {
    if (this.phase !== "prep") return { ok: false, reason: "not_in_prep" };
    if (this.wave >= this.totalWaves) return { ok: false, reason: "all_waves_done" };

    if (this.wave > 0 || this.endlessLevel > 1) {
      const earlyBonus = 12 + ((this.meta.upgrades?.early_bonus || 0) * 10);
      this.credits += earlyBonus;
      this.stats.creditsEarned += earlyBonus;
    }

    this.wave += 1;
    this.globalWave += 1;
    const effectiveWave = this.mode === "endless_levels" ? this.globalWave : this.wave;
    this.spawnQueue = buildWaveQueue(this.wave, {
      effectiveWave,
      mutator: this.activeMutator,
    });
    this.spawnTimer = 0.05;
    this.phase = "combat";
    this.emit("wave_started", {
      wave: this.wave,
      globalWave: this.globalWave,
      endlessLevel: this.endlessLevel,
    });
    return { ok: true, wave: this.wave, globalWave: this.globalWave };
  }

  continueEndlessOverdrive() {
    if (this.mode !== "campaign" || this.phase !== "victory") {
      return { ok: false, reason: "not_in_victory" };
    }
    this.endlessOverdrive = true;
    this.totalWaves = Infinity;
    this.phase = "draft";
    this._rollDraftChoices();
    this.emit("endless_overdrive_started", { wave: this.wave });
    return { ok: true };
  }

  cashOutEndlessRun() {
    if (this.phase === "victory" || this.phase === "defeat") {
      return { ok: false, reason: "already_ended" };
    }
    if (this.globalWave === 0) {
      return { ok: false, reason: "no_waves_played" };
    }
    const won = this.mode === "campaign" && this.endlessOverdrive;
    this._finishRun(won);
    return { ok: true, shardsEarned: this.stats.shardsEarned };
  }

  applyRewardedBoost() {
    if (this.rewardedBoostUsed || this.phase === "victory" || this.phase === "defeat") {
      return { ok: false, reason: "unavailable" };
    }
    this.rewardedBoostUsed = true;
    this.credits += 75;
    this.stats.creditsEarned += 75;
    this.emit("rewarded_boost_applied", { credits: 75 });
    return { ok: true, credits: 75 };
  }

  pickDraftCard(cardId) {
    if (this.phase !== "draft" && this.phase !== "level_transition") {
      return { ok: false, reason: "not_in_draft" };
    }
    const card = this.draftChoices.find((c) => c.id === cardId);
    if (!card) return { ok: false, reason: "invalid_card" };

    const ef = card.effect;
    if (ef.fireRateMult) this.modifiers.fireRateMult *= ef.fireRateMult;
    if (ef.damageMult) this.modifiers.damageMult *= ef.damageMult;
    if (ef.rangeMult) this.modifiers.rangeMult *= ef.rangeMult;
    if (ef.creditMult) this.modifiers.creditMult *= ef.creditMult;
    if (ef.extraArcChains) this.modifiers.extraArcChains += ef.extraArcChains;
    if (ef.slowedBonusDamage) this.modifiers.slowedBonusDamage += ef.slowedBonusDamage;
    if (ef.heavyBonusDamage) this.modifiers.heavyBonusDamage += ef.heavyBonusDamage;
    if (ef.costDiscount) this.modifiers.costDiscount = Math.min(0.36, this.modifiers.costDiscount + ef.costDiscount);
    if (ef.shardMult) this.modifiers.shardMult *= ef.shardMult;
    if (ef.healCore) this.coreHp = Math.min(this.maxCoreHp, this.coreHp + ef.healCore);
    if (ef.instantCredits) {
      this.credits += ef.instantCredits;
      this.stats.creditsEarned += ef.instantCredits;
    }

    this.pickedCards.push(card.id);
    this.draftChoices = [];

    if (this.phase === "level_transition") {
      this._advanceToNextEndlessLevel();
      this.emit("card_picked", { cardId: card.id, wave: this.globalWave, endlessLevel: this.endlessLevel });
      return { ok: true, card, advancedLevel: this.endlessLevel };
    }

    this.phase = "prep";
    this.emit("card_picked", { cardId: card.id, wave: this.globalWave });
    return { ok: true, card };
  }

  _advanceToNextEndlessLevel() {
    let towerRefund = 0;
    for (const t of this.towers) {
      towerRefund += t.investedCredits;
    }
    const clearBonus = 40 + this.endlessLevel * 12;

    this.endlessLevel += 1;
    const nextMap = this.pendingNextLevel || generateEndlessLevel(this.endlessSeed, this.endlessLevel);
    this.pendingNextLevel = null;

    this.map = nextMap;
    this.activeMutator = nextMap.mutator;
    this.mapTheme = nextMap.theme;
    const { pathSet, orderedTiles } = buildPathTiles(this.map.waypoints);
    this.pathSet = pathSet;
    this.orderedTiles = orderedTiles;
    this.pixelPath = waypointsToPixels(this.map.waypoints);

    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.beams = [];
    this.particles = [];
    this.floatingTexts = [];
    this.spawnQueue = [];

    this.wave = 0;
    this.totalWaves = ENDLESS_WAVES_PER_LEVEL;
    const mutBonus = this.activeMutator?.bonusStartCredits || 0;
    const totalGrant = towerRefund + clearBonus + mutBonus;
    this.credits += totalGrant;
    this.stats.creditsEarned += clearBonus + mutBonus;
    this.coreHp = Math.min(this.maxCoreHp, this.coreHp + 2);
    this.phase = "prep";

    this.emit("level_started", {
      endlessLevel: this.endlessLevel,
      mapName: this.map.name,
      towerRefund,
      clearBonus: clearBonus + mutBonus,
    });
  }

  _rollDraftChoices() {
    const pool = [...ROGUELITE_CARDS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.draftChoices = pool.slice(0, 3);
  }

  _spawnEnemy(type, hpScale, waypointIndex = 0, x = null, y = null, speedScale = 1, extraArmor = 0) {
    const def = ENEMIES[type];
    const start = this.pixelPath[0];
    const maxHp = Math.round(def.hp * hpScale);
    this.enemies.push({
      id: `en_${this.nextId++}`,
      type,
      x: x ?? start.x,
      y: y ?? start.y,
      waypointIndex,
      hp: maxHp,
      maxHp,
      speed: def.speed * speedScale,
      armor: def.armor + extraArmor,
      reward: def.reward,
      coreDamage: def.coreDamage,
      radius: def.radius,
      color: def.color,
      isBoss: Boolean(def.isBoss),
      isElite: Boolean(def.isElite),
      slowTimer: 0,
      slowFactor: 0,
      hitFlash: 0,
      distanceTraveled: 0,
    });
  }

  step(rawDt) {
    if (
      this.paused ||
      this.phase === "victory" ||
      this.phase === "defeat" ||
      this.phase === "draft" ||
      this.phase === "level_transition"
    ) {
      return;
    }
    const clamped = Math.min(0.05, Math.max(0, rawDt));
    const dt = clamped * this.speedMultiplier;
    this.stats.elapsedSec += dt;

    this._updateVisualEffects(dt);

    if (this.phase !== "combat") return;

    // 1. Spawn queue
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      while (this.spawnQueue.length > 0 && this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift();
        this._spawnEnemy(next.type, next.hpScale, 0, null, null, next.speedScale || 1, next.extraArmor || 0);
        if (this.spawnQueue.length > 0) {
          this.spawnTimer += this.spawnQueue[0].delay;
        }
      }
    }

    // 2. Move enemies along path
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.slowTimer > 0) {
        e.slowTimer = Math.max(0, e.slowTimer - dt);
        if (e.slowTimer === 0) e.slowFactor = 0;
      }

      const effectiveSpeed = e.speed * (1 - e.slowFactor);
      let remaining = effectiveSpeed * dt;

      while (remaining > 0 && e.waypointIndex < this.pixelPath.length - 1) {
        const target = this.pixelPath[e.waypointIndex + 1];
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= remaining) {
          e.x = target.x;
          e.y = target.y;
          e.distanceTraveled += dist;
          e.waypointIndex += 1;
          remaining -= dist;
        } else {
          e.x += (dx / dist) * remaining;
          e.y += (dy / dist) * remaining;
          e.distanceTraveled += remaining;
          remaining = 0;
        }
      }

      if (e.waypointIndex >= this.pixelPath.length - 1) {
        this.coreHp = Math.max(0, this.coreHp - e.coreDamage);
        this.enemies.splice(i, 1);
        this.emit("core_hit", { damage: e.coreDamage, coreHp: this.coreHp });
        if (this.coreHp <= 0) {
          this._finishRun(false);
          return;
        }
      }
    }

    // 3. Towers acquire targets & fire
    for (const tower of this.towers) {
      tower.cooldown = Math.max(0, tower.cooldown - dt);
      if (tower.cooldown > 0 || this.enemies.length === 0) continue;

      const tStats = this.getTowerStats(tower);
      const inRange = this.enemies.filter(
        (e) => Math.hypot(e.x - tower.x, e.y - tower.y) <= tStats.range
      );
      if (inRange.length === 0) continue;

      // Target furthest along the track
      inRange.sort((a, b) => b.distanceTraveled - a.distanceTraveled);
      const primary = inRange[0];
      tower.angle = Math.atan2(primary.y - tower.y, primary.x - tower.x);
      tower.cooldown = 1 / tStats.fireRate;

      this._fireTower(tower, tStats, primary, inRange);
    }

    // 4. Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const target = this.enemies.find((e) => e.id === p.targetId);
      if (!target) {
        this.projectiles.splice(i, 1);
        continue;
      }
      const dx = target.x - p.x;
      const dy = target.y - p.y;
      const dist = Math.hypot(dx, dy);
      const stepDist = p.speed * dt;
      if (dist <= stepDist + target.radius) {
        this._damageEnemy(target, p.damage, p.tower, { ignoreArmor: false });
        this.projectiles.splice(i, 1);
      } else {
        p.x += (dx / dist) * stepDist;
        p.y += (dy / dist) * stepDist;
      }
    }

    // 5. Check wave clear
    if (this.spawnQueue.length === 0 && this.enemies.length === 0 && this.phase === "combat") {
      const effectiveWave = this.mode === "endless_levels" ? this.globalWave : this.wave;
      const waveBonus = 20 + effectiveWave * 5;
      this.credits += waveBonus;
      this.stats.creditsEarned += waveBonus;
      this.emit("wave_cleared", {
        wave: this.wave,
        globalWave: this.globalWave,
        endlessLevel: this.endlessLevel,
        bonus: waveBonus,
      });

      if (this.mode === "endless_levels") {
        if (this.wave >= this.totalWaves) {
          this.stats.endlessLevelsCleared += 1;
          this.pendingNextLevel = generateEndlessLevel(this.endlessSeed, this.endlessLevel + 1);
          this.phase = "level_transition";
          this._rollDraftChoices();
          this.emit("level_cleared", {
            endlessLevel: this.endlessLevel,
            nextLevel: this.pendingNextLevel,
          });
        } else {
          this.phase = "draft";
          this._rollDraftChoices();
        }
      } else if (this.wave >= this.totalWaves && !this.endlessOverdrive) {
        this._finishRun(true);
      } else {
        this.phase = "draft";
        this._rollDraftChoices();
      }
    }
  }

  _fireTower(tower, tStats, primary, inRange) {
    if (tower.type === "pulse") {
      this.projectiles.push({
        x: tower.x,
        y: tower.y,
        targetId: primary.id,
        speed: TOWERS.pulse.projectileSpeed,
        damage: tStats.damage,
        color: TOWERS.pulse.color,
        tower,
      });
      this.emit("sfx_shoot", { towerType: "pulse" });
      return;
    }

    if (tower.type === "cryo") {
      for (const e of inRange) {
        e.slowFactor = Math.max(e.slowFactor, tStats.slowFactor);
        e.slowTimer = Math.max(e.slowTimer, tStats.slowDuration);
        this._damageEnemy(e, tStats.damage, tower, { ignoreArmor: true });
      }
      this.beams.push({
        kind: "ring",
        x: tower.x,
        y: tower.y,
        radius: tStats.range,
        color: TOWERS.cryo.color,
        life: 0.25,
        maxLife: 0.25,
      });
      this.emit("sfx_shoot", { towerType: "cryo" });
      return;
    }

    if (tower.type === "arc") {
      const hitIds = new Set([primary.id]);
      const points = [{ x: tower.x, y: tower.y }, { x: primary.x, y: primary.y }];
      this._damageEnemy(primary, tStats.damage, tower, { ignoreArmor: false });

      let current = primary;
      for (let c = 1; c < tStats.chainCount; c++) {
        let bestNext = null;
        let bestDist = TOWERS.arc.chainRange;
        for (const cand of this.enemies) {
          if (hitIds.has(cand.id)) continue;
          const d = Math.hypot(cand.x - current.x, cand.y - current.y);
          if (d <= bestDist) {
            bestDist = d;
            bestNext = cand;
          }
        }
        if (!bestNext) break;
        hitIds.add(bestNext.id);
        points.push({ x: bestNext.x, y: bestNext.y });
        this._damageEnemy(bestNext, Math.round(tStats.damage * 0.85), tower, { ignoreArmor: false });
        current = bestNext;
      }

      this.beams.push({
        kind: "chain",
        points,
        color: TOWERS.arc.color,
        life: 0.18,
        maxLife: 0.18,
      });
      this.emit("sfx_shoot", { towerType: "arc" });
      return;
    }

    if (tower.type === "rail") {
      const angle = Math.atan2(primary.y - tower.y, primary.x - tower.x);
      const endX = tower.x + Math.cos(angle) * Math.max(CANVAS_WIDTH, tStats.range);
      const endY = tower.y + Math.sin(angle) * Math.max(CANVAS_WIDTH, tStats.range);
      const ux = Math.cos(angle);
      const uy = Math.sin(angle);

      // Hit up to pierceCount enemies near ray
      const candidates = [];
      for (const e of this.enemies) {
        const vx = e.x - tower.x;
        const vy = e.y - tower.y;
        const proj = vx * ux + vy * uy;
        if (proj < 0) continue;
        const perp = Math.abs(vx * uy - vy * ux);
        if (perp <= e.radius + 14) {
          candidates.push({ enemy: e, proj });
        }
      }
      candidates.sort((a, b) => a.proj - b.proj);
      for (const c of candidates.slice(0, tStats.pierceCount)) {
        let dmg = tStats.damage;
        if ((c.enemy.isBoss || c.enemy.type === "bruiser") && this.modifiers.heavyBonusDamage > 0) {
          dmg = Math.round(dmg * (1 + this.modifiers.heavyBonusDamage));
        }
        this._damageEnemy(c.enemy, dmg, tower, { ignoreArmor: true });
      }

      this.beams.push({
        kind: "line",
        x1: tower.x,
        y1: tower.y,
        x2: endX,
        y2: endY,
        color: TOWERS.rail.color,
        life: 0.22,
        maxLife: 0.22,
      });
      this.emit("sfx_shoot", { towerType: "rail" });
    }
  }

  _damageEnemy(enemy, rawDamage, tower, { ignoreArmor = false } = {}) {
    if (!this.enemies.includes(enemy)) return;
    let dmg = rawDamage;
    if (enemy.slowTimer > 0 && this.modifiers.slowedBonusDamage > 0) {
      dmg = Math.round(dmg * (1 + this.modifiers.slowedBonusDamage));
    }
    const armor = ignoreArmor ? 0 : enemy.armor;
    const finalDmg = Math.max(2, dmg - armor);
    enemy.hp -= finalDmg;
    enemy.hitFlash = 0.1;

    this.stats.damageDealt += finalDmg;
    if (tower) tower.totalDamage += finalDmg;

    if (enemy.hp <= 0) {
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) this.enemies.splice(idx, 1);

      const mutCredit = this.activeMutator?.creditMult || 1;
      const bounty = Math.round(enemy.reward * this.modifiers.creditMult * mutCredit);
      this.credits += bounty;
      this.stats.creditsEarned += bounty;
      this.stats.kills += 1;
      if (tower) {
        tower.kills += 1;
        this.stats.towerKills[tower.type] = (this.stats.towerKills[tower.type] || 0) + 1;
      }

      const def = ENEMIES[enemy.type];
      if (def.spawnsOnDeath) {
        const effWave = this.mode === "endless_levels" ? this.globalWave : this.wave;
        for (let k = 0; k < def.spawnsOnDeath.count; k++) {
          const offset = (k - 0.5) * 14;
          this._spawnEnemy(
            def.spawnsOnDeath.type,
            1 + effWave * 0.14,
            enemy.waypointIndex,
            enemy.x + offset,
            enemy.y - offset
          );
        }
      }

      if (this.particles.length < 180) {
        for (let p = 0; p < 6; p++) {
          const a = (Math.PI * 2 * p) / 6;
          this.particles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(a) * (40 + this.rng() * 50),
            vy: Math.sin(a) * (40 + this.rng() * 50),
            color: enemy.color,
            life: 0.35,
            maxLife: 0.35,
          });
        }
      }
      if (this.floatingTexts.length < 40) {
        this.floatingTexts.push({
          x: enemy.x,
          y: enemy.y - 10,
          text: `+${bounty}`,
          color: "#fbbf24",
          life: 0.65,
        });
      }
    }
  }

  _updateVisualEffects(dt) {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 24 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  _finishRun(won) {
    this.phase = won ? "victory" : "defeat";
    const waveScore = this.mode === "endless_levels" ? this.globalWave : this.wave;
    const levelBonus = this.stats.endlessLevelsCleared * 10;
    const victoryBonus = won || this.endlessOverdrive ? 25 : 0;
    const baseShards = waveScore * 3 + Math.floor(this.stats.kills / 12) + levelBonus + victoryBonus;
    const totalShards = Math.max(2, Math.round(baseShards * this.modifiers.shardMult));
    this.stats.shardsEarned = totalShards;
    this.emit("run_ended", {
      won,
      mode: this.mode,
      endlessLevel: this.endlessLevel,
      waveReached: waveScore,
      shardsEarned: totalShards,
      kills: this.stats.kills,
      mapId: this.map.id,
    });
  }
}

export { CANVAS_HEIGHT, CANVAS_WIDTH, GRID_COLS, GRID_ROWS, TILE_SIZE };
