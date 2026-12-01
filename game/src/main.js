// The voyage itself: the loop, the helm, the broadsides and the little story of a prize taken.
// A `?scene=` query sets a fixed scene for the game's screenshots; without it the sea is live.

import { drawWorld } from './render.js';
import { createShip, steer, hunt, broadside, fire, CANNON_RANGE, clamp, wrap } from './ships.js';
import { portAt, WIND, PORTS } from './chart.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const ui = {
  crew: document.getElementById('hudCrew'),
  gold: document.getElementById('hudGold'),
  cargo: document.getElementById('hudCargo'),
  hull: document.getElementById('hudHull'),
  bar: document.getElementById('hullBar'),
  wind: document.getElementById('windText'),
  arrow: document.getElementById('windArrow'),
  trade: document.getElementById('trade'),
  banner: document.getElementById('banner'),
  bannerBig: document.getElementById('bannerBig'),
  bannerSub: document.getElementById('bannerSub'),
};

const SCENE = new URLSearchParams(location.search).get('scene');
const state = {
  player: createShip(420, 470, -0.9, 'player', 'Cinder'),
  enemy: createShip(700, 380, 2.6, 'enemy', 'Sea Warden'),
  smoke: [],
  docked: null,
  chart: false,
  over: null,
  t: 0,
};

function reset() {
  state.player = createShip(360, 470, -0.85, 'player', 'Cinder');
  state.enemy = createShip(1120, 330, 3.5, 'enemy', 'Sea Warden');
  state.smoke = [];
  state.docked = null;
  state.over = null;
}

function setupScene(name) {
  reset();
  if (name === 'cover') {
    state.player.x = 430; state.player.y = 460; state.player.heading = 1.18;
    state.player.speed = 74; state.player.throttle = 0.85;
    state.enemy.x = 655; state.enemy.y = 392; state.enemy.heading = 2.7; state.enemy.speed = 38;
    seedWake(state.player, 14);
  } else if (name === 'battle') {
    state.player.x = 520; state.player.y = 430; state.player.heading = -0.55;
    state.player.speed = 62; state.player.throttle = 0.7; state.player.hull = 64;
    state.enemy.x = 748; state.enemy.y = 392; state.enemy.heading = 2.2; state.enemy.speed = 44; state.enemy.hull = 38;
    state.smoke.push(...puff(700, 400, 7), ...puff(560, 446, 5));
    seedWake(state.player, 10);
  } else if (name === 'harbour') {
    state.player.x = 936; state.player.y = 244; state.player.heading = 1.35;
    state.player.speed = 0; state.player.throttle = 0;
    state.docked = PORTS[0];
    state.player.cargo = { rum: 3, silk: 2, spice: 1 };
    state.player.gold = 236;
  } else if (name === 'victory') {
    state.player.x = 520; state.player.y = 430; state.player.heading = -0.5;
    state.enemy.x = 720; state.enemy.y = 400; state.enemy.heading = 2.3; state.enemy.hull = 0;
    state.smoke.push(...puff(720, 400, 9));
    state.over = 'win';
  }
  applyOver();
}

function seedWake(ship, n) {
  for (let i = 0; i < n; i++) {
    ship.wake.push({
      x: ship.x - Math.cos(ship.heading) * (10 + i * 7),
      y: ship.y - Math.sin(ship.heading) * (10 + i * 7),
      life: Math.max(0.1, 1 - i / n),
    });
  }
}

function puff(x, y, n) {
  return Array.from({ length: n }, (_, i) => ({
    x: x + Math.cos(i * 1.7) * (4 + i * 3),
    y: y + Math.sin(i * 1.3) * (3 + i * 2),
    r: 7 + (i % 3) * 4,
    life: 0.5 + (i % 5) * 0.09,
  }));
}

const keys = new Set();
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === 'r') { reset(); applyOver(); }
  if (k === 'm') state.chart = !state.chart;
  if (k === 'f') {
    const p = portAt(state.player.x, state.player.y);
    if (p) { state.docked = state.docked ? null : p; if (state.docked) state.player.speed = 0; }
  }
  if (k === 'q') shoot('port');
  if (k === 'e') shoot('starboard');
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function input() {
  return {
    up: keys.has('w') || keys.has('arrowup'),
    down: keys.has('s') || keys.has('arrowdown'),
    left: keys.has('a') || keys.has('arrowleft'),
    right: keys.has('d') || keys.has('arrowright'),
  };
}

function shoot(side) {
  if (state.over || state.docked) return;
  const shot = fire(state.player, state.enemy, side);
  if (shot) {
    const beam = state.player.heading + (side === 'port' ? -Math.PI / 2 : Math.PI / 2);
    const mx = state.player.x + Math.cos(beam) * 18;
    const my = state.player.y + Math.sin(beam) * 18;
    state.smoke.push(...puff(mx, my, 8));
    if (state.enemy.hull <= 0) { state.over = 'win'; applyOver(); }
  }
}

function enemyTurn(dt) {
  if (state.over || state.enemy.hull <= 0) return;
  hunt(state.enemy, state.player, dt);
  const side = broadside(state.enemy, state.player);
  if (side && state.enemy.fireCd <= 0) {
    const shot = fire(state.enemy, state.player, side.name);
    if (shot) {
      state.smoke.push(...puff(state.enemy.x, state.enemy.y, 5));
      if (state.player.hull <= 0) { state.over = 'loss'; applyOver(); }
    }
  }
}

function applyOver() {
  if (!state.over) {
    ui.banner.style.display = 'none';
    return;
  }
  ui.banner.style.display = 'block';
  ui.bannerBig.textContent = state.over === 'win' ? 'Prize taken' : 'She is going down';
  ui.bannerSub.textContent = state.over === 'win'
    ? 'the Sea Warden strikes her colours — R for a new voyage'
    : 'the Sea Warden has your range — R to try again';
}

function updateHud() {
  const p = state.player;
  ui.crew.textContent = `${p.crew} / 30`;
  ui.gold.textContent = String(p.gold);
  ui.cargo.textContent = `rum ${p.cargo.rum} · silk ${p.cargo.silk} · spice ${p.cargo.spice}`;
  ui.hull.textContent = String(Math.round(p.hull));
  ui.bar.style.width = `${Math.round((p.hull / p.hullMax) * 100)}%`;
  const deg = Math.round((((WIND.to * 180) / Math.PI) + 360) % 360);
  ui.wind.textContent = `wind ${deg}° · ${WIND.knots} kt`;
  ui.arrow.setAttribute('transform', `rotate(${deg + 90} 23 23)`);
  ui.trade.style.display = state.docked ? 'block' : 'none';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.t += dt;
  if (!SCENE) {
    if (!state.docked) steer(state.player, input(), dt);
    else if (keys.has('w')) state.docked = null;
    enemyTurn(dt);
    for (const s of state.smoke) s.life -= dt * 0.5;
    state.smoke = state.smoke.filter((s) => s.life > 0);
    state.player.hitFlash = Math.max(0, state.player.hitFlash - dt);
    state.enemy.hitFlash = Math.max(0, state.enemy.hitFlash - dt);
  }
  drawWorld(ctx, state);
  if (state.chart) chartOverlay();
  updateHud();
  requestAnimationFrame(frame);
}

// The chart view: a parchment wash that dims the sea without hiding it.
function chartOverlay() {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 34, 30, 0.35)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = 'rgba(233, 181, 91, 0.35)';
  ctx.setLineDash([2, 8]);
  ctx.strokeRect(40, 60, 1200, 600);
  ctx.restore();
}

if (SCENE) setupScene(SCENE);
applyOver();
requestAnimationFrame(frame);
