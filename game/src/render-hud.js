// render-hud.js — dense, big-type HUD: leaderboard, minimap, item, gauges, menus, podium.
'use strict';
function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(7,28,50,' + (alpha == null ? 0.88 : alpha) + ')';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5; rr(ctx, x, y, w, h, 16); ctx.stroke();
}
function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color || '#ffffff';
  ctx.font = (weight || 900) + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function drawHUD(ctx, G) {
  const p = G.racers[0], def = G.track.def;
  if (G.state === 'menu') { drawMenu(ctx, G); return; }
  if (G.state === 'finish') { drawFinish(ctx, G); return; }
  if (G.state === 'countdown') {
    drawTopBanner(ctx, G); drawMinimap(ctx, G);
    drawCupStandings(ctx, G, 14, 330);
    drawCountdown(ctx, G);
    return;
  }
  drawTopBanner(ctx, G);
  drawLeaderboard(ctx, G);
  drawRightStack(ctx, G);
  drawBottomBar(ctx, G);
  if (G.bannerT > 0 && G.banner) {
    ctx.font = '900 40px system-ui';
    const w = Math.min(980, ctx.measureText(G.banner).width + 56);
    panel(ctx, 640 - w / 2, 112, w, 62, 0.92);
    text(ctx, G.banner, 640, 155, 38, '#ffd60a', 'center');
  }
}
function drawTopBanner(ctx, G) {
  const p = G.racers[0], def = G.track.def;
  panel(ctx, 348, 12, 584, 86);
  text(ctx, '🏔 ' + def.name.toUpperCase() + '  ·  ' + G.modeLabel, 640, 48, 27, '#ffd60a', 'center');
  const lapTxt = G.state === 'countdown' ? 'GET READY' : 'LAP ' + Math.min(LAPS, p.lap) + '/' + LAPS;
  text(ctx, ordinal(p.place) + ' / ' + G.racers.length, 452, 88, 34, '#ffffff', 'center');
  text(ctx, lapTxt, 640, 88, 34, '#80ffdb', 'center');
  text(ctx, G.state === 'countdown' ? '3 LAPS' : fmtTime(G.raceTime), 828, 88, 32, '#ffffff', 'center');
}
function drawLeaderboard(ctx, G) {
  const sorted = updatePlaces(G.racers);
  panel(ctx, 14, 12, 252, 92 + sorted.length * 37);
  text(ctx, '🏁 LEADERBOARD', 30, 46, 23, '#ffd60a');
  sorted.forEach((r, i) => {
    const y = 84 + i * 37;
    if (r.player) { ctx.fillStyle = 'rgba(230,57,70,0.85)'; rr(ctx, 22, y - 26, 236, 34, 9); ctx.fill(); }
    ctx.fillStyle = r.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(48, y - 8, 13, 0, 6.29); ctx.fill(); ctx.stroke();
    text(ctx, (i + 1) + '.', 72, y, 24, '#ffffff');
    text(ctx, r.name, 108, y, 24, '#ffffff');
    const gap = r.finished ? fmtTime(r.finishTime)
      : i === 0 ? 'LEADER' : '+' + Math.max(0, (sorted[0].prog - r.prog) / 16).toFixed(1) + 's';
    text(ctx, gap, 252, y, 20, r.player ? '#ffffff' : '#a8dadc', 'right', 800);
  });
  const p = G.racers[0];
  text(ctx, 'BEST LAP ' + fmtTime(p.bestLap), 30, 84 + sorted.length * 37 + 6, 21, '#80ffdb');
}
function drawRightStack(ctx, G) {
  const p = G.racers[0];
  drawMinimap(ctx, G);
  drawItemPanel(ctx, G);
}
function drawMinimap(ctx, G) {
  panel(ctx, 1014, 12, 252, 196);
  text(ctx, '🗺 TRACK MAP', 1030, 44, 22, '#ffd60a');
  const line = G.track.line;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const q of line) { minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x); minY = Math.min(minY, q.y); maxY = Math.max(maxY, q.y); }
  const sc = Math.min(216 / (maxX - minX), 132 / (maxY - minY));
  const ox = 1140 - (minX + maxX) / 2 * sc, oy = 128 - (minY + maxY) / 2 * sc;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.beginPath();
  line.forEach((q, i) => i % 4 === 0 && (i === 0 ? ctx.moveTo(ox + q.x * sc, oy + q.y * sc) : ctx.lineTo(ox + q.x * sc, oy + q.y * sc)));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 4; ctx.beginPath();
  G.track.scPts.forEach((q, i) => i === 0 ? ctx.moveTo(ox + q.x * sc, oy + q.y * sc) : ctx.lineTo(ox + q.x * sc, oy + q.y * sc));
  ctx.stroke();
  for (const r of G.racers) {
    ctx.fillStyle = r.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = r.player ? 3.5 : 2;
    ctx.beginPath(); ctx.arc(ox + r.x * sc, oy + r.y * sc, r.player ? 9 : 6.5, 0, 6.29); ctx.fill(); ctx.stroke();
  }
  text(ctx, '— shortcut', 1252, 200, 19, '#ffd60a', 'right', 800);
}
function drawItemPanel(ctx, G) {
  const p = G.racers[0];
  // Held item, big.
  panel(ctx, 1014, 220, 252, 118);
  text(ctx, 'ITEM  [SPACE]', 1030, 252, 22, '#ffd60a');
  if (p.item) {
    const it = itemById(p.item);
    ctx.fillStyle = it.color; rr(ctx, 1030, 264, 62, 62, 12); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; rr(ctx, 1030, 264, 62, 62, 12); ctx.stroke();
    text(ctx, it.icon, 1061, 308, 38, '#0b2a4a', 'center');
    text(ctx, it.short, 1106, 292, 27, '#ffffff');
    text(ctx, 'READY!', 1106, 322, 22, '#80ffdb');
  } else {
    text(ctx, '— empty —', 1030, 298, 26, '#a8dadc');
    text(ctx, 'hit a ? box', 1030, 326, 21, '#ffffff', 'left', 800);
  }
  // Speed + drift/boost gauge.
  panel(ctx, 1014, 350, 252, 128);
  const kmh = Math.round(Math.abs(p.speed) * 0.36);
  text(ctx, kmh + ' km/h', 1030, 412, 40, '#ffffff');
  text(ctx, '🔔×' + p.bells, 1252, 382, 26, '#ffd60a', 'right');
  const tier = driftTier(p.driftCharge);
  text(ctx, p.boost > 0 ? 'BOOST!' : p.drifting ? 'DRIFT TIER ' + tier : 'DRIFT [SHIFT]', 1030, 440, 22,
    p.boost > 0 ? '#ff9f1c' : TIER_COLORS[tier]);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; rr(ctx, 1030, 450, 220, 16, 8); ctx.fill();
  const frac = p.boost > 0 ? Math.min(1, p.boost / 2.2) : Math.min(1, p.driftCharge / 2.4);
  ctx.fillStyle = p.boost > 0 ? '#ff9f1c' : TIER_COLORS[Math.max(1, tier)];
  if (frac > 0.02) { rr(ctx, 1030, 450, 220 * frac, 16, 8); ctx.fill(); }
  if (p.shield > 0) text(ctx, '🛡 IGLOO ' + p.shield.toFixed(0) + 's', 1252, 440, 21, '#80ffdb', 'right');
  if (p.magnet > 0) text(ctx, '🔔 MAGNET ' + p.magnet.toFixed(0) + 's', 1252, 440, 21, '#ffd60a', 'right');
}
function drawBottomBar(ctx, G) {
  const p = G.racers[0];
  panel(ctx, 14, 612, 1252, 94);
  const goals = [
    ['Finish 1st', p.place === 1], ['Drift boost', G.stats.driftBoosts >= 1],
    ['Use 2 items', G.stats.itemsUsed >= 2], ['Shortcut', G.stats.shortcut],
    ['6 bells', p.bells >= 6],
  ];
  text(ctx, '🎯 RACE GOALS', 30, 646, 23, '#ffd60a');
  let x = 30;
  for (const [label, done] of goals) {
    const s = (done ? '☑ ' : '☐ ') + label;
    ctx.font = '800 22px system-ui';
    const w = ctx.measureText(s).width + 26;
    ctx.fillStyle = done ? 'rgba(42,157,79,0.9)' : 'rgba(255,255,255,0.14)';
    rr(ctx, x, 656, w, 36, 10); ctx.fill();
    text(ctx, s, x + 13, 682, 22, '#ffffff', 'left', 800);
    x += w + 12;
  }
  text(ctx, '↑ gas · ↓ brake · ←→ steer · SHIFT drift · SPACE item · P pause · M mute',
    1250, 646, 21, '#a8dadc', 'right', 800);
  text(ctx, '3 tracks · 8 racers · 6 items', 1250, 682, 22, '#ffffff', 'right');
}
function drawCountdown(ctx, G) {
  const n = Math.ceil(G.countdown);
  const label = G.countdown <= 0.15 ? 'GO!' : String(Math.min(3, n));
  panel(ctx, 356, 110, 568, 66, 0.92);
  text(ctx, G.track.def.name.toUpperCase(), 640, 157, 44, '#ffffff', 'center');
  panel(ctx, 356, 186, 568, 46, 0.9);
  text(ctx, G.track.def.tag, 640, 218, 25, '#a8dadc', 'center', 800);
  ctx.fillStyle = label === 'GO!' ? '#2a9d4f' : '#e63946';
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(1090, 520, 84, 0, 6.29); ctx.fill(); ctx.stroke();
  text(ctx, label, 1090, 560, label === 'GO!' ? 64 : 100, '#ffffff', 'center');
  panel(ctx, 356, 648, 568, 52, 0.92);
  text(ctx, 'Hold ↑ launch · SHIFT drift · SPACE item', 640, 683, 26, '#ffd60a', 'center');
}
function drawMenu(ctx, G) {
  ctx.fillStyle = 'rgba(7,28,50,0.72)'; ctx.fillRect(0, 0, 1280, 720);
  text(ctx, '🏔 SUMMIT SLED KARTS', 640, 118, 72, '#ffffff', 'center');
  text(ctx, 'ALPINE CUP — 3 tracks · 8 racers · 3 laps · 6 items · drift boost · shortcuts', 640, 162, 27, '#ffd60a', 'center');
  const cards = [
    ['1', '🏆 ALPINE CUP', '3 races, points 10→1', '#e63946'],
    ['2', '🏁 SINGLE RACE', 'Pick 1 of 3 tracks', '#4361ee'],
    ['3', '⏱ TIME TRIAL', 'Solo vs the clock', '#2a9d4f'],
  ];
  cards.forEach((c, i) => {
    const x = 150 + i * 345;
    panel(ctx, x, 205, 320, 168, 0.95);
    ctx.fillStyle = c[3]; rr(ctx, x, 205, 320, 64, 16); ctx.fill();
    text(ctx, c[1], x + 160, 250, 31, '#ffffff', 'center');
    text(ctx, c[2], x + 160, 312, 24, '#ffffff', 'center', 800);
    text(ctx, 'press ' + c[0] + ' / click', x + 160, 350, 22, '#ffd60a', 'center', 800);
  });
  TRACKS.forEach((t, i) => {
    const x = 150 + i * 345;
    text(ctx, (i + 1) + '. ' + t.name, x + 160, 428, 26, '#80ffdb', 'center');
    text(ctx, t.tag, x + 160, 460, 20, '#ffffff', 'center', 800);
  });
  text(ctx, 'Items: ☕ cocoa boost · 🧊 ice slick · ❄ homing snowball · 🛡 shield igloo · ⚡ aurora lightning · 🔔 magnet bells',
    640, 522, 24, '#ffffff', 'center', 800);
  text(ctx, '↑↓←→ / WASD drive · SHIFT drift (3 boost tiers) · SPACE item · collect 🔔 bells for top speed',
    640, 562, 24, '#a8dadc', 'center', 800);
  text(ctx, 'Single race track: ←/→ to choose, then press 2', 640, 606, 23, '#ffd60a', 'center', 800);
}
function drawCupStandings(ctx, G, x, y) {
  const rows = [...G.racers].sort((a, b) => b.cupPoints - a.cupPoints || a.place - b.place);
  panel(ctx, x, y, 320, 52 + rows.length * 30, 0.94);
  text(ctx, '🏆 CUP STANDINGS', x + 22, y + 36, 25, '#ffd60a');
  rows.forEach((r, i) => {
    const yy = y + 68 + i * 30;
    ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(x + 40, yy - 8, 11, 0, 6.29); ctx.fill();
    text(ctx, (i + 1) + '. ' + r.name, x + 62, yy, 23, r.player ? '#ffd60a' : '#ffffff');
    text(ctx, r.cupPoints + ' pts', x + 298, yy, 23, '#ffffff', 'right');
  });
}
function drawFinish(ctx, G) {
  const sorted = updatePlaces(G.racers), p = G.racers[0];
  ctx.fillStyle = 'rgba(7,28,50,0.66)'; ctx.fillRect(0, 0, 1280, 720);
  text(ctx, p.place === 1 ? '🏆 YOU WIN!' : '🏁 FINISH — ' + ordinal(p.place), 640, 104, 64, '#ffd60a', 'center');
  text(ctx, G.track.def.name + ' · time ' + fmtTime(p.finishTime || G.raceTime) + ' · best lap ' + fmtTime(p.bestLap) + ' · 🔔 ' + p.bells + ' bells',
    640, 148, 27, '#ffffff', 'center', 800);
  // Podium blocks for the top 3.
  const heights = [150, 108, 82], xs = [520, 330, 710], medals = ['🥇', '🥈', '🥉'];
  [0, 1, 2].forEach(k => {
    const r = sorted[k]; if (!r) return;
    const x = xs[k], h = heights[k], y = 470 - h;
    ctx.fillStyle = r.color; rr(ctx, x, y, 170, h, 12); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; rr(ctx, x, y, 170, h, 12); ctx.stroke();
    text(ctx, medals[k], x + 85, y - 52, 52, '#ffffff', 'center');
    text(ctx, r.name, x + 85, y - 14, 30, '#ffffff', 'center');
    text(ctx, ordinal(k + 1), x + 85, y + 46, 36, '#ffffff', 'center');
    text(ctx, '+' + CUP_POINTS[k] + ' pts', x + 85, y + 82, 24, '#ffffff', 'center', 800);
  });
  // Full results list on the right.
  panel(ctx, 930, 190, 320, 52 + sorted.length * 36, 0.94);
  text(ctx, 'RESULTS', 952, 226, 25, '#ffd60a');
  sorted.forEach((r, i) => {
    const y = 262 + i * 36;
    ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(972, y - 8, 12, 0, 6.29); ctx.fill();
    text(ctx, (i + 1) + '. ' + r.name, 994, y, 24, r.player ? '#ffd60a' : '#ffffff');
    text(ctx, '+' + (CUP_POINTS[i] || 0), 1228, y, 23, '#a8dadc', 'right');
  });
  drawCupStandings(ctx, G, 14, 330);
  const next = G.mode === 'cup' && G.cupRace < 2
    ? 'ENTER — next cup race ' + (G.cupRace + 2) + '/3: ' + TRACKS[G.cupRace + 1].name
    : G.mode === 'cup' ? 'ENTER — final cup standings' : 'ENTER — back to menu';
  panel(ctx, 368, 520, 556, 58, 0.95);
  text(ctx, next, 646, 558, 24, '#80ffdb', 'center');
}
