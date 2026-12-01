// Everything that floats and fights: the ship model, the wind-driven sailing, the privateer's
// simple pursuit, and the broadside arithmetic. The renderer only reads what lives here.

import { WIND, windFactor, onChart, SEA } from './chart.js';

export const CANNON_RANGE = 260;
export const BROADSIDE_ARC = 1.02; // radians off the beam, each side

export function createShip(x, y, heading, faction, name) {
  return {
    x, y, heading, faction, name,
    speed: 0,
    throttle: 0.55,
    hull: 100,
    hullMax: 100,
    crew: 24,
    gold: 180,
    cargo: { rum: 6, silk: 4, spice: 2 },
    fireCd: 0,
    hitFlash: 0,
    wake: [],
  };
}

// The player's helm: W/S set the sail, A/D put the helm over. A ship answers her helm in
// proportion to the water flowing past it, so a wallowing ship turns like a barge.
export function steer(ship, input, dt) {
  const turn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const trim = (input.up ? 1 : 0) - (input.down ? 1 : 0);
  ship.throttle = clamp(ship.throttle + trim * 0.55 * dt, 0, 1);
  const authority = 0.18 + 0.82 * Math.min(1, ship.speed / 90);
  ship.heading = wrap(ship.heading + turn * 1.15 * authority * dt);
  const target = 132 * windFactor(ship.heading) * ship.throttle;
  ship.speed += (target - ship.speed) * Math.min(1, 0.9 * dt);
  drift(ship, dt);
}

export function drift(ship, dt) {
  const nx = ship.x + Math.cos(ship.heading) * ship.speed * dt;
  const ny = ship.y + Math.sin(ship.heading) * ship.speed * dt;
  if (onChart(nx, ship.y)) ship.x = nx;
  else ship.speed *= 0.35;
  if (onChart(ship.x, ny)) ship.y = ny;
  else ship.speed *= 0.35;
  ship.x = clamp(ship.x, 20, SEA.width - 20);
  ship.y = clamp(ship.y, 20, SEA.height - 20);
  if (ship.speed > 18) {
    ship.wake.push({ x: ship.x - Math.cos(ship.heading) * 14, y: ship.y - Math.sin(ship.heading) * 14, life: 1 });
  }
  for (const w of ship.wake) w.life -= dt * 0.45;
  ship.wake = ship.wake.filter((w) => w.life > 0).slice(-40);
}

// The privateer closes to broadside range, then tries to keep her beam to the player.
export function hunt(enemy, player, dt) {
  const d = Math.hypot(player.x - enemy.x, player.y - enemy.y);
  const bearing = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  const want = d > 210 ? bearing : bearing + Math.PI / 2;
  const off = wrap(want - enemy.heading);
  enemy.heading = wrap(enemy.heading + clamp(off, -1, 1) * 0.9 * dt);
  const target = d > 210 ? 118 : 55;
  enemy.speed += (target - enemy.speed) * Math.min(1, 0.8 * dt);
  drift(enemy, dt);
  enemy.fireCd = Math.max(0, enemy.fireCd - dt);
}

// Which side of `ship` the target lies on, if it lies within that side's arc.
export function broadside(ship, target) {
  const bearing = Math.atan2(target.y - ship.y, target.x - ship.x);
  const rel = wrap(bearing - ship.heading);
  if (Math.abs(rel) > Math.PI - BROADSIDE_ARC) return null;
  if (rel > 0) return side(ship, target, rel - Math.PI / 2, 'starboard');
  return side(ship, target, rel + Math.PI / 2, 'port');
}

function side(ship, target, rel, name) {
  if (Math.abs(rel) <= BROADSIDE_ARC && Math.hypot(target.x - ship.x, target.y - ship.y) <= CANNON_RANGE) {
    return { name, bearing: Math.atan2(target.y - ship.y, target.x - ship.x), rel };
  }
  return null;
}

// A broadside is aimed, not sprayed: the closer the target to the beam, the more iron lands.
export function fire(ship, target, sideName) {
  if (ship.fireCd > 0) return null;
  const bearing = Math.atan2(target.y - ship.y, target.x - ship.x);
  const beam = sideName === 'port' ? ship.heading - Math.PI / 2 : ship.heading + Math.PI / 2;
  const aim = Math.abs(wrap(bearing - beam));
  if (aim > BROADSIDE_ARC) return null;
  if (Math.hypot(target.x - ship.x, target.y - ship.y) > CANNON_RANGE) return null;
  const accuracy = 1 - aim / BROADSIDE_ARC;
  const damage = Math.round(6 + 22 * accuracy * accuracy);
  ship.fireCd = 2.6;
  target.hull = Math.max(0, target.hull - damage);
  target.hitFlash = 0.35;
  return { damage, side: sideName, accuracy };
}

export function wrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
