# 02. Game Design Document (GDD) — *Aegis Pulse: Grid Defense*

## 1. High Concept
*Aegis Pulse: Grid Defense* is a tactical **Incremental Roguelite Tower Defense** game where players defend a Quantum Core across 15 escalating waves by placing 4 synergistic tower archetypes, drafting 1-of-3 randomized **Overclock Modules** after every wave, and investing earned **Core Shards** into permanent **Core Lab** upgrades between runs.

---

## 2. Core Gameplay Loop
1. **Deploy Sector:** Choose an unlocked map (`Sector 01: Relay Corridor`, `Sector 02: Twin Switchback`, or `Sector 03: Spiral Crucible`).
2. **Build & Position (`Prep` Phase):** Spend Credits (`150` base + meta bonuses) to place towers on non-path `16x9` grid tiles (`960x540` logical resolution).
3. **Defend (`Combat` Phase):** Launch Wave (`Space`). Enemies spawn and traverse waypoints toward the Quantum Core. Towers auto-target the enemy furthest along the track.
4. **Upgrade & Pivot:** Upgrade existing towers up to Level 3 (`+48%` damage, `+14%` fire rate, `+8%` range per level) or sell for `70%` invested refund.
5. **Roguelite Draft (`Draft` Phase):** Clearing Waves `1–14` opens a 3-card Overclock Module draft (10 distinct modifiers across Common, Uncommon, and Rare tiers).
6. **Meta-Progression (`Core Lab`):** Winning (Wave 15) or falling awards **Core Shards**, persisted safely via `SafeStorage` to unlock Sectors 02/03 and 6 permanent upgrades.

---

## 3. Towers & Synergies

| Hotkey | Tower | Cost | Role | Mechanics |
| :--- | :--- | :---: | :--- | :--- |
| `1` | **Pulse Turret** | 50 | Rapid Kinetic | High fire rate (`2.3/s`), reliable single-target projectile DPS. |
| `2` | **Arc Pylon** | 85 | Chain AoE | Lightning chains across `3` enemies (`+1/level`, `+2` via *Tesla Forking*). |
| `3` | **Cryo Emitter** | 75 | Crowd Control | Frost ring slows enemies by `42%+` for `2.2s`, ignores armor, combos with *Thermal Shock* (`+30%` damage to slowed enemies). |
| `4` | **Rail Cannon** | 130 | Armor Pierce | Long-range (`245px`) piercing beam hitting up to `4+` enemies in a line and ignoring armor. |

---

## 4. Enemy Roster & Bosses
- **Scout Drone (`drone`):** Fast baseline swarmer (`42 HP`, `78 px/s`, `0` armor).
- **Phase Sprinter (`sprinter`):** High-speed rusher (`30 HP`, `128 px/s`, Wave 2+).
- **Iron Bruiser (`bruiser`):** Heavy armored tank (`135 HP`, `6` armor, `2` core damage, Wave 3+).
- **Swarm Carrier (`splitter`):** Splits into `2` Scout Drones upon elimination (Wave 5+).
- **Grid Overlord (`overlord`):** Boss appearing every 5 waves (`Waves 5, 10, 15`) with `620+ HP`, `10` armor, and `5` core damage.

---

## 5. Roguelite Overclock Cards & Meta-Progression
- **10 Draft Modules:** *Capacitor Overdrive*, *Tungsten Munitions*, *Long-Range Telemetry*, *Salvage Protocol*, *Tesla Forking*, *Thermal Shock*, *Hyper-Rail Capacitor*, *Nanite Core Patch*, *Supply Chain Optimization*, *Quantum Shard Extractor*.
- **6 Permanent Core Lab Upgrades:** *Seed Capital* (`+25` start credits/lvl), *Reinforced Core* (`+3` max HP/lvl), *Weapon Calibration* (`+8%` dmg/lvl), *Cooling Manifolds* (`+6%` rate/lvl), *Shard Harvester* (`+15%` shards/lvl), *Tactical Tempo* (`+10` early wave bonus/lvl).

---

## 6. UI/UX & Accessibility Design
- **Single-Screen Clarity:** Top HUD (`Core`, `Credits`, `Wave`, `Shards`, `Launch Wave`, `+75 Overclock`, `1x/2x`, `Pause`, `SFX: ON/OFF`, `Menu`), centered `16:9` canvas, bottom Build Bar & Tower Inspector.
- **Zero-Friction Start:** 1 click (`Deploy Sector`) enters active gameplay immediately.
- **Visual Feedback:** Green/red placement tile validity preview, live range circle, hit-flash, cyan cryo rings, floating `+credits` popups.
