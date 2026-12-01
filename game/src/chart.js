// The charted sea: fixed geometry for the Cinder Reaches, the four marks on the chart,
// and the wind that every sail in the game answers to. Pure data and small helpers, no canvas.

export const SEA = { width: 1280, height: 720 };

// Wind blows toward `to` (radians, 0 = east). Speed in knots, drawn in the HUD rose.
export const WIND = { to: -0.62, knots: 7.5 };

// A ship sails best with the wind behind her; this is the multiplier on her hull speed.
export function windFactor(heading) {
  const off = Math.cos(heading - WIND.to);
  return 0.38 + 0.62 * Math.max(0, off);
}

export const PORTS = [
  { name: 'Port Cinder', x: 1002, y: 196, berth: { x: 956, y: 232 } },
  { name: 'Saltmoor', x: 232, y: 158, berth: { x: 272, y: 196 } },
];

// Coastlines, as closed polygons of chart points. The first is the Cinder mainland.
export const LANDS = [
  [
    [-40, 640], [90, 610], [150, 560], [210, 585], [280, 560], [320, 500], [300, 440],
    [240, 420], [210, 360], [150, 350], [110, 300], [40, 300], [-40, 330],
  ],
  [
    [860, 120], [930, 96], [1010, 110], [1075, 96], [1140, 120], [1200, 100], [1320, 120],
    [1320, 60], [860, 60],
  ],
  [
    [520, 120], [580, 100], [640, 118], [700, 96], [760, 112], [760, 60], [520, 60],
  ],
];

// Dotted depth rings: each is a polyline with a sounding printed at its head.
export const SHOALS = [
  { pts: [[330, 470], [390, 500], [470, 512], [560, 504], [640, 520]], depth: '4' },
  { pts: [[700, 300], [760, 330], [830, 338], [900, 360], [960, 372]], depth: '6' },
  { pts: [[150, 470], [210, 492], [270, 480], [330, 496]], depth: '3' },
  { pts: [[1000, 420], [1060, 440], [1120, 432], [1180, 452]], depth: '5' },
];

// Fixed marks that make the sea read as a chart rather than a backdrop.
export const MARKS = [
  { kind: 'rock', x: 690, y: 470, r: 6 },
  { kind: 'rock', x: 742, y: 492, r: 4 },
  { kind: 'rock', x: 1188, y: 610, r: 5 },
  { kind: 'wreck', x: 560, y: 620, rot: -0.4 },
];

// The privateer that hunts the player. One enemy keeps the game one clear mechanic.
export const ENEMY_START = { x: 1120, y: 330, heading: 3.5 };

// A point is inside the chart when it is on screen and not inside a coastline.
export function onChart(x, y) {
  if (x < 16 || x > SEA.width - 16 || y < 16 || y > SEA.height - 16) return false;
  return !LANDS.some((poly) => inside(poly, x, y));
}

function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// Nearest port whose berth is within `r` pixels; null when the ship is at sea.
export function portAt(x, y, r = 62) {
  for (const p of PORTS) {
    const d = Math.hypot(p.berth.x - x, p.berth.y - y);
    if (d <= r) return p;
  }
  return null;
}
