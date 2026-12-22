// tracks.js — the 3 alpine circuits: control points, shortcuts, pickups, spline sampling.
// World units are pixels; every circuit is a closed Catmull-Rom loop sampled to N points.
'use strict';
const TRACK_N = 480;
const TRACKS = [
  {
    id: 'pinewood', name: 'Pinewood Descent', tag: 'Pine forest · frozen lake shortcut',
    width: 190, sky: '#bfe3f2', snow: '#eef6fb', snow2: '#dceef8', edge: '#d64541',
    road: '#9fc6dd', road2: '#8ab8d4', tree: '#1e6b4f', accent: '#ffb703',
    points: [[420,820],[420,420],[760,240],[1180,300],[1420,140],[1880,220],[2140,520],[1960,820],[2200,1120],[1880,1400],[1400,1280],[1080,1500],[640,1400],[360,1120]],
    shortcut: { a: 0.30, b: 0.42, label: 'FROZEN LAKE SHORTCUT', pts: [[1560,300],[1780,520],[1900,760]] },
    items: [0.08, 0.22, 0.38, 0.55, 0.70, 0.86], boosts: [0.16, 0.48, 0.78],
    bells: [0.05,0.12,0.28,0.44,0.60,0.74,0.90,0.96],
  },
  {
    id: 'glacier', name: 'Glacier Hairpins', tag: 'Ice hairpins · crevasse bridge shortcut',
    width: 175, sky: '#a8d8ea', snow: '#e8f4fb', snow2: '#d2e9f6', edge: '#4361ee',
    road: '#a9d6e5', road2: '#8fc7dc', tree: '#155e63', accent: '#ff7b54',
    points: [[500,1300],[380,800],[700,560],[520,260],[980,180],[1240,460],[1620,300],[1960,520],[1760,860],[2100,1120],[1760,1420],[1240,1240],[900,1480],[560,1420]],
    shortcut: { a: 0.52, b: 0.64, label: 'CREVASSE BRIDGE SHORTCUT', pts: [[1850,700],[1980,920],[1980,1080]] },
    items: [0.06, 0.20, 0.36, 0.50, 0.68, 0.84], boosts: [0.14, 0.44, 0.76],
    bells: [0.04,0.18,0.30,0.46,0.58,0.72,0.88,0.95],
  },
  {
    id: 'aurora', name: 'Aurora Summit', tag: 'Night summit · aurora ridge shortcut',
    width: 185, sky: '#14213d', snow: '#cfdef2', snow2: '#b9cde8', edge: '#f72585',
    road: '#7fa8c9', road2: '#6b96ba', tree: '#123332', accent: '#80ffdb',
    points: [[460,900],[560,380],[1020,220],[1420,420],[1860,240],[2180,620],[1900,980],[2160,1300],[1620,1460],[1180,1240],[760,1480],[420,1240]],
    shortcut: { a: 0.24, b: 0.37, label: 'AURORA RIDGE SHORTCUT', pts: [[1400,470],[1720,520],[1920,760]] },
    items: [0.07, 0.21, 0.40, 0.56, 0.71, 0.87], boosts: [0.15, 0.49, 0.79],
    bells: [0.05,0.13,0.29,0.45,0.61,0.75,0.89,0.97],
  },
];
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}
// Sample a circuit once: centreline, heading, curvature and decorative pines (seeded).
function buildTrack(def, rng) {
  const pts = def.points, m = pts.length, line = [];
  for (let i = 0; i < TRACK_N; i++) {
    const f = (i / TRACK_N) * m, k = Math.floor(f), t = f - k;
    const p = catmull(pts[(k + m - 1) % m], pts[k % m], pts[(k + 1) % m], pts[(k + 2) % m], t);
    line.push({ x: p[0], y: p[1] });
  }
  for (let i = 0; i < TRACK_N; i++) {
    const a = line[(i + TRACK_N - 2) % TRACK_N], b = line[(i + 2) % TRACK_N];
    line[i].ang = Math.atan2(b.y - a.y, b.x - a.x);
    const c = line[(i + 14) % TRACK_N];
    let d = Math.atan2(c.y - line[i].y, c.x - line[i].x) - line[i].ang;
    while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    line[i].curve = Math.abs(d);
  }
  // Shortcut polyline: from centreline[a] through its waypoints to centreline[b].
  const sc = def.shortcut;
  const ai = Math.floor(sc.a * TRACK_N), bi = Math.floor(sc.b * TRACK_N);
  const scPts = [{ x: line[ai].x, y: line[ai].y }, ...sc.pts.map(p => ({ x: p[0], y: p[1] })), { x: line[bi].x, y: line[bi].y }];
  const trees = [];
  for (let i = 0; i < 260; i++) {
    const x = 60 + rng() * 2440, y = 60 + rng() * 1540;
    let near = 1e9;
    for (let j = 0; j < TRACK_N; j += 6) { const dx = x - line[j].x, dy = y - line[j].y; near = Math.min(near, dx * dx + dy * dy); }
    for (const q of scPts) { const dx = x - q.x, dy = y - q.y; near = Math.min(near, (dx * dx + dy * dy) * 0.55); }
    if (near > (def.width * 0.72) ** 2) trees.push({ x, y, s: 0.7 + rng() * 0.9, r: rng() * 6.28 });
  }
  const lane = (frac, off) => { const i = Math.floor(frac * TRACK_N) % TRACK_N, p = line[i];
    return { x: p.x + Math.cos(p.ang + Math.PI / 2) * off, y: p.y + Math.sin(p.ang + Math.PI / 2) * off, ang: p.ang, idx: i }; };
  return {
    def, line, trees, ai, bi, scPts,
    itemBoxes: def.items.flatMap(f => [-46, 0, 46].map(o => ({ ...lane(f, o), taken: 0 }))),
    boostPads: def.boosts.map(f => lane(f, 0)),
    bells: def.bells.flatMap(f => [-38, 0, 38].map(o => ({ ...lane(f, o), taken: false }))),
  };
}
function trackPoint(track, idxFloat, laneOff) {
  const i = ((Math.floor(idxFloat) % TRACK_N) + TRACK_N) % TRACK_N, p = track.line[i];
  const o = laneOff || 0;
  return { x: p.x + Math.cos(p.ang + Math.PI / 2) * o, y: p.y + Math.sin(p.ang + Math.PI / 2) * o, ang: p.ang, curve: p.curve };
}
// Nearest centreline sample near a racer's known progress (window search, wrap-safe).
function nearestIdx(track, x, y, hint) {
  let best = hint, bd = 1e18;
  for (let d = -70; d <= 70; d++) {
    const i = (((hint + d) % TRACK_N) + TRACK_N) % TRACK_N, p = track.line[i];
    const dd = (x - p.x) ** 2 + (y - p.y) ** 2;
    if (dd < bd) { bd = dd; best = i; }
  }
  return { idx: best, dist: Math.sqrt(bd) };
}
// Distance to the shortcut polyline + mapped progress if the racer is riding it.
function shortcutProgress(track, x, y) {
  const pts = track.scPts; let best = 1e18, bt = 0, acc = 0, total = 0;
  const lens = [];
  for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y); lens.push(l); total += l; }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], vx = b.x - a.x, vy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1)));
    const px = a.x + vx * t, py = a.y + vy * t, dd = (x - px) ** 2 + (y - py) ** 2;
    if (dd < best) { best = dd; bt = (acc + lens[i] * t) / total; }
    acc += lens[i];
  }
  const span = track.bi - track.ai;
  return { dist: Math.sqrt(best), idx: track.ai + bt * span };
}
