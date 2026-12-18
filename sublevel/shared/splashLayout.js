// Deterministic Don't Splash course generator. Server and every client generate
// the identical course from (seed, round), so only touch timestamps are networked.
import { mulberry32 } from './config.js';

export const RESERVOIR = { x0: -16, x1: 16, z0: -36, z1: 36, waterY: 0, floorY: -3.5, startZ: [-36, -28], goalZ: [28, 36] };

export function splashRoundParams(round) {
  const t = (round - 1) / 6; // 0..1
  return {
    round,
    size: 2.7 - 1.3 * t,
    sinkDelay: 2.4 - 1.8 * t,
    sinkSpeed: 0.22 + 0.45 * t,
    rowStep: 2.7 + 0.9 * t,
    perRow: round <= 2 ? 4 : round <= 4 ? 3 : 2,
    movingChance: round < 3 ? 0 : 0.18 + 0.1 * (round - 3),
    sweepers: Math.max(0, round - 1),
    sweeperSpeed: 0.55 + 0.18 * round,
    walls: round >= 4,
    timeLimit: Math.round(80 - 5 * round),
    drownerAggression: round, // 1..7, drives Drowner ram frequency
  };
}

export function generateSplashCourse(seed, round) {
  const P = splashRoundParams(round);
  const rnd = mulberry32((seed * 977 + round * 7919) >>> 0);
  const platforms = [];
  const sweepers = [];
  const walls = [];
  let id = 0;
  let z = RESERVOIR.startZ[1] + 1.4 + P.size / 2;
  let lastXs = [0];
  let row = 0;
  while (z < RESERVOIR.goalZ[0] - 1.2 - P.size / 2) {
    const xs = [];
    // ensure at least one platform within reach of a previous one
    const anchor = lastXs[Math.floor(rnd() * lastXs.length)] + (rnd() - 0.5) * 4;
    xs.push(clamp(anchor, -12, 12));
    for (let i = 1; i < P.perRow; i++) {
      let x, tries = 0;
      do { x = -12 + rnd() * 24; tries++; } while (xs.some(o => Math.abs(o - x) < P.size + 1.2) && tries < 20);
      xs.push(x);
    }
    for (const x of xs) {
      const w = P.size * (0.85 + rnd() * 0.3), d = P.size * (0.85 + rnd() * 0.3);
      const moving = rnd() < P.movingChance ? { axis: 'x', amp: 1.5 + rnd() * 2.5, period: 6.5 - round * 0.45 + rnd(), phase: rnd() * Math.PI * 2 } : null;
      platforms.push({ id: id++, x, z: z + (rnd() - 0.5) * 0.6, w, d, top: 0.45 + rnd() * 0.25, moving });
    }
    lastXs = xs;
    z += P.rowStep * (0.9 + rnd() * 0.2);
    row++;
  }
  // rotating sweeper pipes placed between rows
  for (let i = 0; i < P.sweepers; i++) {
    const zz = RESERVOIR.startZ[1] + 6 + (i + 0.5) * ((RESERVOIR.goalZ[0] - RESERVOIR.startZ[1] - 10) / Math.max(1, P.sweepers));
    sweepers.push({ id: i, x: (rnd() - 0.5) * 14, z: zz, len: 7 + rnd() * 4, y: 1.05, speed: P.sweeperSpeed * (rnd() < 0.5 ? -1 : 1), phase: rnd() * Math.PI * 2 });
  }
  // narrow passage walls: a broken bulkhead with two gaps
  if (P.walls) {
    const count = round >= 6 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const zz = -8 + i * 16 + (rnd() - 0.5) * 4;
      const gapA = -9 + rnd() * 6, gapB = 3 + rnd() * 6;
      const gw = 3.2 - (round - 4) * 0.35;
      walls.push({ z: zz, segs: [[-16, gapA - gw / 2], [gapA + gw / 2, gapB - gw / 2], [gapB + gw / 2, 16]], h: 6 });
      // guarantee a platform in each gap so the passage is crossable
      for (const g of [gapA, gapB]) platforms.push({ id: id++, x: g, z: zz, w: Math.min(gw - 0.6, P.size), d: P.size, top: 0.5, moving: null });
    }
  }
  return { params: P, platforms, sweepers, walls };
}

// Position of a platform at a given round-relative time (seconds) and touch state.
export function platformState(p, P, roundT, touchedAt) {
  let x = p.x;
  if (p.moving) x = p.x + Math.sin(roundT * (Math.PI * 2 / p.moving.period) + p.moving.phase) * p.moving.amp;
  x = clamp(x, -15 + p.w / 2, 15 - p.w / 2);
  let top = p.top;
  if (touchedAt != null) {
    const sinkT = roundT - touchedAt - P.sinkDelay;
    if (sinkT > 0) top -= sinkT * P.sinkSpeed;
    // shiver warning before sinking
    else if (sinkT > -0.8) top += Math.sin(roundT * 60) * 0.015;
  }
  return { x, z: p.z, top, sunk: top < -1.2 };
}

export function sweeperAngle(s, roundT) { return s.phase + roundT * s.speed; }

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
