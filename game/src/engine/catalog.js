/**
 * Balanced game data tables for Aegis Pulse: Grid Defense.
 * Pure ES module with zero external dependencies.
 */

export const GAME_VERSION = "1.1.0";

export const ENDLESS_SECTOR_INFO = {
  id: "endless_protocol",
  name: "Sector ∞: Endless Protocol",
  difficulty: "Endless",
  description: "Infinite procedural sectors (5 waves/level), rotating tactical mutators, and escalating Overlord bosses.",
  unlockCost: 0,
};

export const GRID_COLS = 16;
export const GRID_ROWS = 9;
export const TILE_SIZE = 60; // Logical 960x540 playfield (scales cleanly to 1280x720 / 1920x1080)
export const CANVAS_WIDTH = GRID_COLS * TILE_SIZE; // 960
export const CANVAS_HEIGHT = GRID_ROWS * TILE_SIZE; // 540

export const MAPS = [
  {
    id: "sector_01",
    name: "Sector 01: Relay Corridor",
    difficulty: "Standard",
    description: "Long winding relay corridor ideal for learning kill-box placement.",
    unlockCost: 0,
    waypoints: [
      [0, 2], [4, 2], [4, 6], [9, 6], [9, 1], [13, 1], [13, 7], [15, 7],
    ],
  },
  {
    id: "sector_02",
    name: "Sector 02: Twin Switchback",
    difficulty: "Tactical",
    description: "Tight central switchbacks reward Arc Pylons and piercing Rail lines.",
    unlockCost: 40,
    waypoints: [
      [0, 1], [12, 1], [12, 4], [3, 4], [3, 7], [15, 7],
    ],
  },
  {
    id: "sector_03",
    name: "Sector 03: Spiral Crucible",
    difficulty: "Expert",
    description: "Inward spiral funneling enemies toward the exposed central Core.",
    unlockCost: 90,
    waypoints: [
      [0, 0], [14, 0], [14, 8], [1, 8], [1, 2], [11, 2], [11, 6], [5, 6], [5, 4], [8, 4],
    ],
  },
];

export const TOWERS = {
  pulse: {
    id: "pulse",
    hotkey: "1",
    name: "Pulse Turret",
    role: "Rapid Kinetic",
    cost: 50,
    range: 145,
    fireRate: 2.3, // shots per second
    damage: 18,
    projectileSpeed: 540,
    color: "#38bdf8",
    accent: "#bae6fd",
    description: "Reliable rapid-fire turret. High single-target DPS.",
  },
  arc: {
    id: "arc",
    hotkey: "2",
    name: "Arc Pylon",
    role: "Chain AoE",
    cost: 85,
    range: 135,
    fireRate: 1.05,
    damage: 24,
    chainCount: 3,
    chainRange: 110,
    color: "#a855f7",
    accent: "#e9d5ff",
    description: "Discharges lightning chaining across up to 3 nearby targets.",
  },
  cryo: {
    id: "cryo",
    hotkey: "3",
    name: "Cryo Emitter",
    role: "Crowd Control",
    cost: 75,
    range: 125,
    fireRate: 1.25,
    damage: 10,
    slowFactor: 0.42, // 42% speed reduction
    slowDuration: 2.2,
    color: "#22d3ee",
    accent: "#cffafe",
    description: "Emits frost rings slowing all enemies in radius for 2.2s.",
  },
  rail: {
    id: "rail",
    hotkey: "4",
    name: "Rail Cannon",
    role: "Armor Pierce",
    cost: 130,
    range: 245,
    fireRate: 0.55,
    damage: 88,
    pierceCount: 4,
    color: "#f59e0b",
    accent: "#fef3c7",
    description: "Long-range hyper-velocity beam piercing 4 enemies and ignoring armor.",
  },
};

export const ENEMIES = {
  drone: {
    id: "drone",
    name: "Scout Drone",
    hp: 42,
    speed: 78,
    armor: 0,
    reward: 8,
    coreDamage: 1,
    radius: 10,
    color: "#f43f5e",
  },
  sprinter: {
    id: "sprinter",
    name: "Phase Sprinter",
    hp: 30,
    speed: 128,
    armor: 0,
    reward: 9,
    coreDamage: 1,
    radius: 8,
    color: "#fb923c",
  },
  bruiser: {
    id: "bruiser",
    name: "Iron Bruiser",
    hp: 135,
    speed: 48,
    armor: 6,
    reward: 16,
    coreDamage: 2,
    radius: 14,
    color: "#94a3b8",
  },
  splitter: {
    id: "splitter",
    name: "Swarm Carrier",
    hp: 95,
    speed: 60,
    armor: 2,
    reward: 14,
    coreDamage: 2,
    radius: 13,
    spawnsOnDeath: { type: "drone", count: 2 },
    color: "#c084fc",
  },
  vanguard: {
    id: "vanguard",
    name: "Shield Vanguard",
    hp: 165,
    speed: 74,
    armor: 5,
    reward: 20,
    coreDamage: 2,
    radius: 13,
    isElite: true,
    color: "#2dd4bf",
  },
  overlord: {
    id: "overlord",
    name: "Grid Overlord",
    hp: 620,
    speed: 36,
    armor: 10,
    reward: 65,
    coreDamage: 5,
    radius: 19,
    isBoss: true,
    color: "#ef4444",
  },
};

export const ROGUELITE_CARDS = [
  {
    id: "overclock_rate",
    name: "Capacitor Overdrive",
    rarity: "Common",
    description: "All towers fire 16% faster for this run.",
    effect: { fireRateMult: 1.16 },
  },
  {
    id: "tungsten_cores",
    name: "Tungsten Munitions",
    rarity: "Common",
    description: "All tower damage increased by +18%.",
    effect: { damageMult: 1.18 },
  },
  {
    id: "sensor_array",
    name: "Long-Range Telemetry",
    rarity: "Common",
    description: "All tower targeting range increased by +15%.",
    effect: { rangeMult: 1.15 },
  },
  {
    id: "salvage_protocol",
    name: "Salvage Protocol",
    rarity: "Uncommon",
    description: "Earn +25% bonus Credits from enemy eliminations.",
    effect: { creditMult: 1.25 },
  },
  {
    id: "arc_fork",
    name: "Tesla Forking",
    rarity: "Rare",
    description: "Arc Pylons jump to +2 additional targets.",
    effect: { extraArcChains: 2 },
  },
  {
    id: "cryo_brittle",
    name: "Thermal Shock",
    rarity: "Rare",
    description: "Slowed enemies take +30% damage from all sources.",
    effect: { slowedBonusDamage: 0.30 },
  },
  {
    id: "rail_overload",
    name: "Hyper-Rail Capacitor",
    rarity: "Rare",
    description: "Rail Cannons deal +40% damage to Bosses & Bruisers.",
    effect: { heavyBonusDamage: 0.40 },
  },
  {
    id: "core_repair",
    name: "Nanite Core Patch",
    rarity: "Uncommon",
    description: "Restore +5 Core Integrity and gain +45 Credits immediately.",
    effect: { healCore: 5, instantCredits: 45 },
  },
  {
    id: "discount_grid",
    name: "Supply Chain Optimization",
    rarity: "Uncommon",
    description: "Tower build & upgrade costs reduced by 12%.",
    effect: { costDiscount: 0.12 },
  },
  {
    id: "shard_extractor",
    name: "Quantum Shard Extractor",
    rarity: "Rare",
    description: "Earn +35% bonus Core Shards at the end of this run.",
    effect: { shardMult: 1.35 },
  },
];

export const META_UPGRADES = [
  {
    id: "start_credits",
    name: "Seed Capital",
    maxLevel: 5,
    baseCost: 15,
    costStep: 12,
    description: "+25 Starting Credits per level.",
  },
  {
    id: "core_integrity",
    name: "Reinforced Core",
    maxLevel: 5,
    baseCost: 18,
    costStep: 14,
    description: "+3 Max Core Integrity per level.",
  },
  {
    id: "global_damage",
    name: "Weapon Calibration",
    maxLevel: 5,
    baseCost: 22,
    costStep: 18,
    description: "+8% Base Tower Damage per level.",
  },
  {
    id: "global_rate",
    name: "Cooling Manifolds",
    maxLevel: 5,
    baseCost: 22,
    costStep: 18,
    description: "+6% Base Fire Rate per level.",
  },
  {
    id: "shard_yield",
    name: "Shard Harvester",
    maxLevel: 5,
    baseCost: 25,
    costStep: 20,
    description: "+15% Core Shards earned per level.",
  },
  {
    id: "early_bonus",
    name: "Tactical Tempo",
    maxLevel: 4,
    baseCost: 16,
    costStep: 14,
    description: "+10 Bonus Credits when calling waves early.",
  },
];
