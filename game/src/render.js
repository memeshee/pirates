// The lookout's view: sea, chart ink, coastlines, the two ships, the broadside arcs and the smoke.
// Nothing here changes the game; every function takes the state and paints it.

import { SEA, LANDS, SHOALS, MARKS, PORTS, WIND } from './chart.js';
import { CANNON_RANGE, BROADSIDE_ARC } from './ships.js';

const INK = '#7fa39b';
const ACCENT = '#e9b55b';

// Deterministic wave strokes, so two frames of the same scene are the same picture.
const WAVES = Array.from({ length: 140 }, (_, i) => ({
  x: (i * 197) % SEA.width,
  y: (i * 89) % SEA.height,
  len: 10 + ((i * 13) % 22),
  a: 0.05 + ((i * 7) % 10) / 160,
}));

export function drawWorld(ctx, state) {
  paintSea(ctx);
  paintChart(ctx);
  paintCoasts(ctx);
  paintShoals(ctx);
  paintMarks(ctx);
  paintPorts(ctx);
  if (state.player && state.enemy && state.player.hull > 0) paintArcs(ctx, state.player, state.enemy);
  if (state.enemy) paintShip(ctx, state.enemy);
  if (state.player) paintShip(ctx, state.player);
  paintSmoke(ctx, state.smoke ?? []);
  paintLabels(ctx);
}

function paintSea(ctx) {
  const g = ctx.createLinearGradient(0, 0, SEA.width, SEA.height);
  g.addColorStop(0, '#08171c');
  g.addColorStop(0.55, '#0a2026');
  g.addColorStop(1, '#071317');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SEA.width, SEA.height);
  ctx.lineCap = 'round';
  for (const w of WAVES) {
    ctx.strokeStyle = `rgba(150, 205, 198, ${w.a})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w.x, w.y);
    ctx.quadraticCurveTo(w.x + w.len / 2, w.y - 2, w.x + w.len, w.y);
    ctx.stroke();
  }
}

function paintChart(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(127, 163, 155, 0.10)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= SEA.width; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, SEA.height); ctx.stroke();
  }
  for (let y = 0; y <= SEA.height; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(SEA.width, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(127, 163, 155, 0.18)';
  for (let x = 0; x <= SEA.width; x += 256) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, SEA.height); ctx.stroke();
  }
  for (let y = 0; y <= SEA.height; y += 256) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(SEA.width, y); ctx.stroke();
  }
  ctx.restore();
}

function paintCoasts(ctx) {
  for (const poly of LANDS) {
    ctx.beginPath();
    poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = '#13211c';
    ctx.fill();
    ctx.strokeStyle = '#4d6f60';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // The cartographer's hatch, just inside the coast.
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(96, 132, 114, 0.35)';
    ctx.lineWidth = 1;
    for (let x = 0; x < SEA.width; x += 9) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 26, 26); ctx.stroke();
    }
    ctx.restore();
  }
}

function paintShoals(ctx) {
  ctx.save();
  ctx.setLineDash([3, 7]);
  ctx.strokeStyle = 'rgba(127, 163, 155, 0.45)';
  ctx.fillStyle = 'rgba(127, 163, 155, 0.55)';
  ctx.font = '11px Georgia, serif';
  for (const s of SHOALS) {
    ctx.beginPath();
    s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    const [hx, hy] = s.pts[0];
    ctx.fillText(`${s.depth} fm`, hx + 4, hy - 8);
  }
  ctx.restore();
}

function paintMarks(ctx) {
  for (const m of MARKS) {
    if (m.kind === 'rock') {
      ctx.fillStyle = '#1d3029';
      ctx.strokeStyle = '#426052';
      ctx.beginPath();
      ctx.moveTo(m.x - m.r, m.y + m.r * 0.6);
      ctx.lineTo(m.x, m.y - m.r);
      ctx.lineTo(m.x + m.r, m.y + m.r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (m.kind === 'wreck') {
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.strokeStyle = '#5b5a4a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-18, 0); ctx.lineTo(10, 0);
      ctx.moveTo(-2, 0); ctx.lineTo(-2, -16);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function paintPorts(ctx) {
  ctx.save();
  ctx.font = '12px Georgia, serif';
  for (const p of PORTS) {
    // Harbour: two short moles and a light.
    ctx.strokeStyle = '#8d7a52';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.berth.x - 16, p.berth.y - 6);
    ctx.lineTo(p.berth.x + 4, p.berth.y - 6);
    ctx.moveTo(p.berth.x - 10, p.berth.y + 6);
    ctx.lineTo(p.berth.x + 10, p.berth.y + 6);
    ctx.stroke();
    ctx.fillStyle = ACCENT;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 16, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfc7b4';
    ctx.textAlign = 'center';
    ctx.fillText(p.name.toUpperCase(), p.x, p.y + 40);
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = 'rgba(207, 199, 180, 0.55)';
    ctx.fillText('harbour · F to dock', p.x, p.y + 56);
    ctx.font = '12px Georgia, serif';
  }
  ctx.restore();
}

function paintShip(ctx, ship) {
  const enemy = ship.faction === 'enemy';
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);

  // Wake first, under the hull.
  for (const w of ship.wake) {
    ctx.fillStyle = `rgba(180, 220, 212, ${0.14 * w.life})`;
    ctx.beginPath();
    ctx.arc(w.x - ship.x, w.y - ship.y, 10 * (1.4 - w.life), 0, Math.PI * 2);
    ctx.fill();
  }

  // Hull: a low, long sheer with a raised stern.
  ctx.save();
  ctx.scale(1.28, 1.28);
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(10, -8);
  ctx.lineTo(-16, -9);
  ctx.lineTo(-22, -4);
  ctx.lineTo(-22, 4);
  ctx.lineTo(-16, 9);
  ctx.lineTo(10, 8);
  ctx.closePath();
  ctx.fillStyle = enemy ? '#3a1d19' : '#2a2018';
  ctx.fill();
  ctx.strokeStyle = enemy ? '#b05a46' : '#c9a46a';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Deck line and mast.
  ctx.strokeStyle = enemy ? 'rgba(216, 154, 132, 0.5)' : 'rgba(233, 181, 91, 0.55)';
  ctx.beginPath();
  ctx.moveTo(-14, 0); ctx.lineTo(12, 0);
  ctx.moveTo(0, -1); ctx.lineTo(0, -3);
  ctx.stroke();

  // Two sails, filling toward the wind.
  ctx.fillStyle = enemy ? '#d8cbb4' : '#e7ddc6';
  ctx.beginPath();
  ctx.moveTo(2, -2);
  ctx.quadraticCurveTo(12, -14, 6, -26);
  ctx.quadraticCurveTo(-2, -18, 0, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = enemy ? '#c4b39a' : '#d9cdb2';
  ctx.beginPath();
  ctx.moveTo(-2, -2);
  ctx.quadraticCurveTo(6, -10, 2, -18);
  ctx.quadraticCurveTo(-6, -12, -4, -4);
  ctx.closePath();
  ctx.fill();

  // The mast and the colours at the taffrail.
  ctx.strokeStyle = '#8d7a52';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -2); ctx.lineTo(1, -30);
  ctx.stroke();
  ctx.fillStyle = enemy ? '#d0604f' : ACCENT;
  ctx.beginPath();
  ctx.moveTo(-20, -2);
  ctx.lineTo(-28, -6);
  ctx.lineTo(-28, 2);
  ctx.closePath();
  ctx.fill();

  if (ship.hitFlash > 0) {
    ctx.fillStyle = `rgba(255, 180, 120, ${ship.hitFlash})`;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Name and hull bar, upright over the ship.
  ctx.save();
  ctx.font = '10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = enemy ? 'rgba(216, 120, 100, 0.9)' : 'rgba(220, 210, 190, 0.85)';
  ctx.fillText(ship.name, ship.x, ship.y - 46);
  if (ship.hull < ship.hullMax) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(ship.x - 22, ship.y - 40, 44, 3);
    ctx.fillStyle = enemy ? '#d0604f' : '#e9b55b';
    ctx.fillRect(ship.x - 22, ship.y - 40, (44 * ship.hull) / ship.hullMax, 3);
  }
  ctx.restore();
}

// The dashed broadside arc, drawn over the water for whichever side bears on the enemy.
function paintArcs(ctx, ship, target) {
  const bearing = Math.atan2(target.y - ship.y, target.x - ship.x);
  const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
  const rel = Math.atan2(Math.sin(bearing - ship.heading), Math.cos(bearing - ship.heading));
  const sideName = rel > 0 ? 'starboard' : 'port';
  const beam = ship.heading + (sideName === 'starboard' ? Math.PI / 2 : -Math.PI / 2);
  const inArc = Math.abs(rel - (sideName === 'starboard' ? Math.PI / 2 : -Math.PI / 2)) <= BROADSIDE_ARC;
  const inRange = dist <= CANNON_RANGE;
  ctx.save();
  // A translucent wedge of water under the arc, so the broadside reads at a glance.
  ctx.fillStyle = inArc && inRange ? 'rgba(233, 181, 91, 0.16)' : 'rgba(233, 181, 91, 0.04)';
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.arc(ship.x, ship.y, CANNON_RANGE, beam - BROADSIDE_ARC, beam + BROADSIDE_ARC);
  ctx.closePath();
  ctx.fill();
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = inArc && inRange ? 3 : 1.2;
  ctx.strokeStyle = inArc && inRange ? 'rgba(233, 181, 91, 1)' : 'rgba(233, 181, 91, 0.32)';
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, CANNON_RANGE, beam - BROADSIDE_ARC, beam + BROADSIDE_ARC);
  ctx.stroke();
  // Range ticks along the arc.
  ctx.setLineDash([]);
  for (let k = -2; k <= 2; k++) {
    const a = beam + (k * BROADSIDE_ARC) / 2;
    const x = ship.x + Math.cos(a) * CANNON_RANGE;
    const y = ship.y + Math.sin(a) * CANNON_RANGE;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6);
    ctx.stroke();
  }
  ctx.restore();
}

function paintSmoke(ctx, smoke) {
  for (const p of smoke) {
    ctx.fillStyle = `rgba(200, 190, 170, ${0.22 * p.life})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (1.6 - p.life), 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintLabels(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(207, 199, 180, 0.06)';
  ctx.font = 'italic 34px Georgia, serif';
  ctx.fillText('THE CINDER REACHES', 610, 596);
  ctx.font = '11px Georgia, serif';
  ctx.fillStyle = 'rgba(127, 163, 155, 0.5)';
  ctx.fillText('surveyed for the Admiralty, 1768', 610, 616);
  // A small compass rose bottom right, clear of the HUD panels.
  const cx = 1210, cy = 640, r = 26;
  ctx.strokeStyle = 'rgba(127, 163, 155, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy - r - 6); ctx.lineTo(cx, cy - r + 8); ctx.stroke();
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r - 4); ctx.lineTo(cx + 4, cy - r + 6); ctx.lineTo(cx - 4, cy - r + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(207, 199, 180, 0.7)';
  ctx.font = '10px ui-monospace, monospace';
  ctx.fillText('N', cx, cy - r - 10);
  ctx.fillStyle = 'rgba(127, 163, 155, 0.6)';
  const deg = (WIND.to * 180) / Math.PI;
  ctx.fillText(`wind ${Math.round((deg + 360) % 360)}° ${WIND.knots} kt`, cx, cy + r + 16);
  ctx.restore();
}
