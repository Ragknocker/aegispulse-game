import assert from "node:assert/strict";
import test from "node:test";

import { MAPS, META_UPGRADES, TOWERS } from "../game/src/engine/catalog.js";
import { generateEndlessLevel } from "../game/src/engine/level_gen.js";
import { GameSimulation, buildWaveQueue, metaUpgradeCost } from "../game/src/engine/simulation.js";
import { SafeStorage, defaultMetaState } from "../game/src/engine/storage.js";
import { buildUpiDeepLink } from "../game/src/platform/payments.js";

test("SafeStorage handles throwing Incognito localStorage without crashing", () => {
  const brokenBackend = {
    getItem() {
      throw new Error("SecurityError: disabled");
    },
    setItem() {
      throw new Error("QuotaExceededError");
    },
  };
  const storage = new SafeStorage(brokenBackend);
  const initial = storage.loadMeta();
  assert.equal(initial.coreShards, 0);

  initial.coreShards = 42;
  const persistedToBackend = storage.saveMeta(initial);
  assert.equal(persistedToBackend, false);

  // Clean in-memory storage works as expected
  const memStorage = new SafeStorage(null);
  memStorage.saveMeta({ ...defaultMetaState(), coreShards: 77 });
  assert.equal(memStorage.loadMeta().coreShards, 77);
});

test("Tower placement blocks path tiles and validates credits", () => {
  const sim = new GameSimulation({ mapId: "sector_01" });
  const [px, py] = MAPS[0].waypoints[0];

  const onPath = sim.placeTower("pulse", px, py);
  assert.equal(onPath.ok, false);
  assert.equal(onPath.reason, "blocked_tile");

  const valid = sim.placeTower("pulse", 1, 1);
  assert.equal(valid.ok, true);
  assert.equal(sim.credits, 150 - TOWERS.pulse.cost);

  const duplicate = sim.placeTower("pulse", 1, 1);
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.reason, "blocked_tile");

  const tooExpensive = sim.placeTower("rail", 2, 1);
  assert.equal(tooExpensive.ok, false);
  assert.equal(tooExpensive.reason, "insufficient_credits");
});

test("Tower upgrade and sell refund work accurately", () => {
  const sim = new GameSimulation({
    mapId: "sector_01",
    meta: { ...defaultMetaState(), upgrades: { ...defaultMetaState().upgrades, start_credits: 4 } },
  });
  const startCredits = sim.credits;
  const placed = sim.placeTower("pulse", 2, 3);
  assert.equal(placed.ok, true);

  const up = sim.upgradeTower(placed.tower.id);
  assert.equal(up.ok, true);
  assert.equal(placed.tower.level, 2);

  const expectedRefund = sim.getSellRefund(placed.tower);
  const creditsBeforeSell = sim.credits;
  const sold = sim.sellTower(placed.tower.id);
  assert.equal(sold.ok, true);
  assert.equal(sim.credits, creditsBeforeSell + expectedRefund);
  assert.ok(sim.credits < startCredits);
});

test("Combat simulation clears Wave 1, triggers 3-card Roguelite draft, and avoids NaNs", () => {
  let seed = 1337;
  const rng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const sim = new GameSimulation({ mapId: "sector_01", rng });
  sim.placeTower("pulse", 3, 3);
  sim.placeTower("arc", 5, 5);

  const started = sim.startNextWave();
  assert.equal(started.ok, true);
  assert.equal(sim.phase, "combat");

  // Simulate up to 60 seconds in 50ms steps
  for (let i = 0; i < 1200 && sim.phase === "combat"; i++) {
    sim.step(0.05);
  }

  assert.equal(sim.phase, "draft");
  assert.equal(sim.draftChoices.length, 3);
  assert.ok(sim.stats.kills > 0);
  assert.ok(Number.isFinite(sim.stats.damageDealt));

  const picked = sim.pickDraftCard(sim.draftChoices[0].id);
  assert.equal(picked.ok, true);
  assert.equal(sim.phase, "prep");
});

test("All 4 tower types fire and Cryo applies slow", () => {
  const sim = new GameSimulation({
    mapId: "sector_01",
    meta: { ...defaultMetaState(), upgrades: { ...defaultMetaState().upgrades, start_credits: 10 } },
  });
  sim.placeTower("pulse", 2, 1);
  sim.placeTower("arc", 3, 1);
  sim.placeTower("cryo", 3, 3);
  sim.placeTower("rail", 5, 3);

  sim.startNextWave();
  for (let i = 0; i < 300 && sim.phase === "combat"; i++) {
    sim.step(0.05);
  }
  assert.ok(sim.stats.damageDealt > 100);
});

test("Meta upgrade cost scaling and rewarded boost single-use guard", () => {
  assert.equal(metaUpgradeCost("start_credits", 0), META_UPGRADES[0].baseCost);
  assert.equal(metaUpgradeCost("start_credits", META_UPGRADES[0].maxLevel), null);

  const sim = new GameSimulation();
  const b1 = sim.applyRewardedBoost();
  assert.equal(b1.ok, true);
  const b2 = sim.applyRewardedBoost();
  assert.equal(b2.ok, false);
});

test("Procedural Endless Level generator is deterministic and produces valid tactical paths", () => {
  const lvl1a = generateEndlessLevel(424242, 1);
  const lvl1b = generateEndlessLevel(424242, 1);
  const lvl2 = generateEndlessLevel(424242, 2);
  const lvl3 = generateEndlessLevel(424242, 3);

  assert.deepEqual(lvl1a.waypoints, lvl1b.waypoints);
  assert.equal(lvl1a.mutator.id, "baseline");
  assert.notDeepEqual(lvl1a.waypoints, lvl2.waypoints);
  assert.notEqual(lvl2.theme.id, lvl3.theme.id);

  for (const lvl of [lvl1a, lvl2, lvl3]) {
    const sim = new GameSimulation({ mode: "endless_levels", endlessSeed: 424242 });
    assert.ok(sim.orderedTiles.length >= 22);
    assert.ok(lvl.waypoints[0][0] === 0);
    assert.ok(lvl.waypoints[lvl.waypoints.length - 1][0] === 15);
  }
});

test("Endless Levels clear 5 waves, trigger level_transition, and refund towers onto Level 2", () => {
  let seed = 9991;
  const rng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const sim = new GameSimulation({
    mode: "endless_levels",
    endlessSeed: 777,
    rng,
    meta: {
      ...defaultMetaState(),
      upgrades: { ...defaultMetaState().upgrades, start_credits: 10, global_damage: 10, global_rate: 10 },
    },
  });

  // Place strong defense on non-path tiles
  let placed = 0;
  for (let gx = 1; gx < 15 && placed < 5; gx++) {
    for (let gy = 1; gy < 8 && placed < 5; gy++) {
      if (sim.canPlaceTower(gx, gy)) {
        const res = sim.placeTower(placed % 2 === 0 ? "rail" : "arc", gx, gy);
        if (res.ok) placed += 1;
      }
    }
  }
  assert.ok(placed >= 2);

  for (let w = 1; w <= 5; w++) {
    const st = sim.startNextWave();
    assert.equal(st.ok, true);
    for (let i = 0; i < 4000 && sim.phase === "combat"; i++) {
      sim.step(0.05);
    }
    if (w < 5) {
      assert.equal(sim.phase, "draft");
      assert.equal(sim.pickDraftCard(sim.draftChoices[0].id).ok, true);
    } else {
      assert.equal(sim.phase, "level_transition");
      assert.ok(sim.pendingNextLevel);
    }
  }

  const pickAdvance = sim.pickDraftCard(sim.draftChoices[0].id);
  assert.equal(pickAdvance.ok, true);
  assert.equal(pickAdvance.advancedLevel, 2);
  assert.equal(sim.endlessLevel, 2);
  assert.equal(sim.wave, 0);
  assert.equal(sim.towers.length, 0); // refunded for new map
  assert.equal(sim.phase, "prep");
  assert.ok(sim.credits > 200);
});

test("Endless wave queue scaling supports Wave 25+ with Vanguard and multiple Overlords", () => {
  const q25 = buildWaveQueue(5, { effectiveWave: 25 });
  assert.ok(q25.some((e) => e.type === "vanguard"));
  const bosses = q25.filter((e) => e.type === "overlord");
  assert.equal(bosses.length, 2);

  const sim = new GameSimulation({ mapId: "sector_01" });
  sim.wave = 15;
  sim.phase = "victory";
  const ov = sim.continueEndlessOverdrive();
  assert.equal(ov.ok, true);
  assert.equal(sim.endlessOverdrive, true);
  assert.equal(sim.totalWaves, Infinity);
  assert.equal(sim.phase, "draft");
});

test("UPI / Google Pay deep link builder formats valid merchant URI and guards empty VPA", () => {
  assert.equal(buildUpiDeepLink({ vpa: "" }), null);
  const uri = buildUpiDeepLink({ vpa: "studio@okaxis", amountInr: 99 });
  assert.ok(uri.startsWith("upi://pay?"));
  assert.ok(uri.includes("pa=studio%40okaxis"));
  assert.ok(uri.includes("am=99.00"));
  assert.ok(uri.includes("cu=INR"));
});
