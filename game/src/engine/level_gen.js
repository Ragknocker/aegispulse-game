/**
 * Deterministic procedural Endless Level generator for Aegis Pulse: Grid Defense.
 * Generates clean, non-overlapping 16x9 tactical paths, visual themes, and mutators.
 */

import { GRID_COLS, GRID_ROWS } from "./catalog.js";

export const ENDLESS_THEMES = [
  { id: "relay", name: "Relay Grid", pathGlow: "rgba(56, 189, 248, 0.42)", coreColor: "#38bdf8", tileBg: "rgba(30, 41, 59, 0.85)" },
  { id: "cryo", name: "Cryo Conduit", pathGlow: "rgba(34, 211, 238, 0.45)", coreColor: "#22d3ee", tileBg: "rgba(22, 46, 61, 0.85)" },
  { id: "foundry", name: "Plasma Foundry", pathGlow: "rgba(245, 158, 11, 0.42)", coreColor: "#f59e0b", tileBg: "rgba(48, 34, 22, 0.85)" },
  { id: "void", name: "Void Nexus", pathGlow: "rgba(168, 85, 247, 0.45)", coreColor: "#a855f7", tileBg: "rgba(38, 25, 58, 0.85)" },
  { id: "breach", name: "Crimson Breach", pathGlow: "rgba(244, 63, 94, 0.45)", coreColor: "#f43f5e", tileBg: "rgba(52, 22, 34, 0.85)" },
];

export const ENDLESS_MUTATORS = [
  {
    id: "baseline",
    name: "Baseline Protocol",
    badge: "Standard",
    description: "Clean tactical grid. Standard enemy speed, armor, and economy.",
    enemyHpMult: 1,
    enemySpeedMult: 1,
    extraArmor: 0,
    extraArcChains: 0,
    fireRateMult: 1,
    damageMult: 1,
    creditMult: 1,
    bonusStartCredits: 0,
  },
  {
    id: "reinforced",
    name: "Reinforced Plating",
    badge: "Armored",
    description: "Hostiles gain +15% HP & +2 Armor. Eliminations yield +15% Credits.",
    enemyHpMult: 1.15,
    enemySpeedMult: 1,
    extraArmor: 2,
    extraArcChains: 0,
    fireRateMult: 1,
    damageMult: 1,
    creditMult: 1.15,
    bonusStartCredits: 0,
  },
  {
    id: "hyper_thrust",
    name: "Hyper-Thrusters",
    badge: "Velocity",
    description: "Hostiles move 14% faster. All towers gain +12% Fire Rate.",
    enemyHpMult: 1,
    enemySpeedMult: 1.14,
    extraArmor: 0,
    extraArcChains: 0,
    fireRateMult: 1.12,
    damageMult: 1,
    creditMult: 1,
    bonusStartCredits: 0,
  },
  {
    id: "swarm_hive",
    name: "Swarm Hive",
    badge: "Swarm",
    description: "Dense hostile waves (+25% count). Arc Pylons gain +1 Chain target.",
    enemyHpMult: 0.94,
    enemySpeedMult: 1.04,
    extraArmor: 0,
    extraArcChains: 1,
    fireRateMult: 1,
    damageMult: 1,
    creditMult: 1,
    waveCountMult: 1.25,
    bonusStartCredits: 0,
  },
  {
    id: "overclock_surge",
    name: "Overclock Surge",
    badge: "Surge",
    description: "+60 Bonus Credits & +15% Tower Damage. Hostiles gain +18% HP.",
    enemyHpMult: 1.18,
    enemySpeedMult: 1.05,
    extraArmor: 1,
    extraArcChains: 0,
    fireRateMult: 1,
    damageMult: 1.15,
    creditMult: 1,
    bonusStartCredits: 60,
  },
];

/** Fast deterministic 32-bit PRNG (Mulberry32). */
export function createSeededRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function countPathTiles(waypoints) {
  let total = 1;
  for (let i = 0; i < waypoints.length - 1; i++) {
    total += Math.abs(waypoints[i + 1][0] - waypoints[i][0]) + Math.abs(waypoints[i + 1][1] - waypoints[i][1]);
  }
  return total;
}

/**
 * Generate a clean, monotonic-X serpentine tactical path across the 16x9 grid.
 * Columns advance strictly left-to-right with >= 2-column gaps between vertical bends,
 * guaranteeing zero self-intersection, >= 22 path tiles, and plenty of adjacent tower slots.
 */
function generateWaypoints(rng) {
  const startY = 1 + Math.floor(rng() * (GRID_ROWS - 2)); // 1..7
  const waypoints = [[0, startY]];

  // Choose 3 or 4 vertical bend columns well-spaced across x = 2..13
  const candidates = [];
  let cx = 2 + Math.floor(rng() * 2); // 2 or 3
  while (cx <= GRID_COLS - 3) {
    candidates.push(cx);
    cx += 2 + Math.floor(rng() * 2); // step by 2 or 3 columns -> guarantees clear buildable islands
  }
  if (candidates.length < 2) {
    candidates.length = 0;
    candidates.push(4, 9, 13);
  }

  let curY = startY;
  for (const col of candidates) {
    waypoints.push([col, curY]);
    // Pick a new Y at least 2 rows away from curY inside 1..7
    const options = [];
    for (let y = 1; y <= GRID_ROWS - 2; y++) {
      if (Math.abs(y - curY) >= 2) options.push(y);
    }
    const nextY = options[Math.floor(rng() * options.length)];
    waypoints.push([col, nextY]);
    curY = nextY;
  }

  waypoints.push([GRID_COLS - 1, curY]);

  // Fallback if path is unusually short
  if (countPathTiles(waypoints) < 22) {
    return [[0, 2], [3, 2], [3, 7], [8, 7], [8, 1], [12, 1], [12, 6], [15, 6]];
  }
  return waypoints;
}

export function generateEndlessLevel(seed, levelNumber) {
  const level = Math.max(1, Math.floor(levelNumber));
  const mixedSeed = ((seed >>> 0) ^ Math.imul(level, 0x9e3779b1)) >>> 0;
  const rng = createSeededRng(mixedSeed);

  const waypoints = generateWaypoints(rng);
  const theme = ENDLESS_THEMES[(level - 1) % ENDLESS_THEMES.length];
  const mutator =
    level === 1
      ? ENDLESS_MUTATORS[0]
      : ENDLESS_MUTATORS[1 + ((level - 2 + Math.floor(rng() * 2)) % (ENDLESS_MUTATORS.length - 1))];

  return {
    id: `endless_lvl_${level}`,
    level,
    name: `Endless Lv.${level}: ${theme.name}`,
    difficulty: `Tier ${level}`,
    description: `${mutator.name} — ${mutator.description}`,
    unlockCost: 0,
    waypoints,
    theme,
    mutator,
  };
}
