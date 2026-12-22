// items.js — 6 pickup items with comeback-weighted roulette, effects, slicks & snowballs.
'use strict';
const ITEMS = [
  { id: 'cocoa',     name: 'HOT COCOA BOOST', short: 'COCOA',  icon: '☕', color: '#ff9f1c' },
  { id: 'slick',     name: 'ICE SLICK',       short: 'SLICK',  icon: '🧊', color: '#90e0ef' },
  { id: 'snowball',  name: 'HOMING SNOWBALL', short: 'SNOWBALL', icon: '❄', color: '#caf0f8' },
  { id: 'shield',    name: 'SHIELD IGLOO',    short: 'SHIELD', icon: '🛡', color: '#80ffdb' },
  { id: 'lightning', name: 'AURORA LIGHTNING', short: 'LIGHTNING', icon: '⚡', color: '#f72585' },
  { id: 'magnet',    name: 'MAGNET BELLS',    short: 'MAGNET', icon: '🔔', color: '#ffd60a' },
];
const itemById = id => ITEMS.find(i => i.id === id);
// Comeback roulette: leaders mostly get defence, tail-enders get the big plays.
function rollItem(place, total, rng) {
  const back = total <= 1 ? 0 : (place - 1) / (total - 1); // 0 = leading, 1 = last
  const weights = [
    3 + back * 4,            // cocoa boost: always useful
    4 - back * 2,            // slick: leader's defence
    2 + back * 4,            // homing snowball
    4 - back * 2.5,          // shield igloo
    back > 0.45 ? back * 3 : 0, // aurora lightning: back half only
    1.5 + back * 3,          // magnet bells
  ];
  let sum = weights.reduce((a, b) => a + b, 0), roll = rng() * sum;
  for (let i = 0; i < ITEMS.length; i++) { roll -= weights[i]; if (roll <= 0) return ITEMS[i].id; }
  return 'cocoa';
}
// Fire the held item. Returns a banner string for the player, '' otherwise.
function useItem(G, r) {
  if (!r.item || r.spin > 0 || r.finished) return '';
  const id = r.item; r.item = null;
  if (id === 'cocoa') { r.boost = Math.max(r.boost, 2.2); burst(G, r.x, r.y, '#ff9f1c', 16); }
  if (id === 'slick') {
    G.slicks.push({ x: r.x - Math.cos(r.ang) * 44, y: r.y - Math.sin(r.ang) * 44, life: 22, owner: r.id, arm: 1.2 });
  }
  if (id === 'snowball') {
    const ahead = G.racers.filter(o => o !== r && !o.finished && o.prog > r.prog)
      .sort((a, b) => a.prog - b.prog)[0];
    G.snowballs.push({ x: r.x + Math.cos(r.ang) * 40, y: r.y + Math.sin(r.ang) * 40,
      ang: r.ang, speed: 620, target: ahead ? ahead.id : -1, owner: r.id, life: 6 });
  }
  if (id === 'shield') { r.shield = 9; }
  if (id === 'lightning') {
    for (const o of G.racers) if (o !== r && !o.finished && o.place < r.place) hitRacer(G, o, 'lightning');
    G.flash = 0.35;
  }
  if (id === 'magnet') { r.magnet = 8; r.boost = Math.max(r.boost, 1.0); }
  if (r.player) { sfx('item'); return itemById(id).name + '!'; }
  return '';
}
// One clean hit = one spin (shield igloo eats it). No chain-stuns.
function hitRacer(G, r, cause) {
  if (r.finished || r.spin > 0) return false;
  if (r.shield > 0) { r.shield = 0; burst(G, r.x, r.y, '#80ffdb', 18); if (r.player) sfx('shield'); return false; }
  r.spin = cause === 'lightning' ? 0.9 : 1.25;
  r.boost = 0; r.driftCharge = 0; r.drifting = false; r.hitFlash = 0.4;
  burst(G, r.x, r.y, '#ffffff', 20);
  if (r.player) sfx('hit');
  return true;
}
function updateProjectiles(G, dt) {
  for (const s of G.slicks) { s.life -= dt; s.arm -= dt; }
  G.slicks = G.slicks.filter(s => s.life > 0);
  for (const b of G.snowballs) {
    b.life -= dt;
    const t = G.racers[b.target];
    if (t && !t.finished) {
      const want = Math.atan2(t.y - b.y, t.x - b.x);
      let d = want - b.ang; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      b.ang += Math.max(-3.4 * dt, Math.min(3.4 * dt, d));
    }
    b.x += Math.cos(b.ang) * b.speed * dt; b.y += Math.sin(b.ang) * b.speed * dt;
    for (const r of G.racers) {
      if (r.id === b.owner || r.finished) continue;
      if (Math.hypot(r.x - b.x, r.y - b.y) < 34) { hitRacer(G, r, 'snowball'); b.life = 0; break; }
    }
  }
  G.snowballs = G.snowballs.filter(b => b.life > 0);
  // Slicks spin whoever rides over them (owner is safe while it arms).
  for (const s of G.slicks) for (const r of G.racers) {
    if (r.finished || (r.id === s.owner && s.arm > 0)) continue;
    if (Math.hypot(r.x - s.x, r.y - s.y) < 30 && hitRacer(G, r, 'slick')) s.life = Math.min(s.life, 0.01);
  }
}
// Item boxes respawn; bell coins feed a small top-speed bonus and the magnet.
function updatePickups(G, dt) {
  for (const box of G.track.itemBoxes) {
    if (box.taken > 0) { box.taken -= dt; continue; }
    for (const r of G.racers) {
      if (r.finished || r.item || Math.hypot(r.x - box.x, r.y - box.y) > 40) continue;
      r.item = rollItem(r.place, G.racers.length, G.rng); box.taken = 6;
      burst(G, box.x, box.y, '#ffd60a', 12);
      if (r.player) { G.banner = 'GOT ' + itemById(r.item).name + ' — SPACE TO USE'; G.bannerT = 1.6; sfx('pickup'); }
      break;
    }
  }
  for (const bell of G.track.bells) {
    if (bell.taken) continue;
    for (const r of G.racers) {
      const d = Math.hypot(r.x - bell.x, r.y - bell.y);
      if (r.magnet > 0 && d < 190 && d > 1) { bell.x += (r.x - bell.x) * dt * 6; bell.y += (r.y - bell.y) * dt * 6; }
      if (d < 36 && !r.finished) { bell.taken = true; r.bells++; if (r.player) sfx('bell'); break; }
    }
  }
  for (const pad of G.track.boostPads) for (const r of G.racers) {
    if (!r.finished && Math.hypot(r.x - pad.x, r.y - pad.y) < 52 && r.boost < 0.9) {
      r.boost = 0.9; if (r.player) sfx('boost');
    }
  }
}
function burst(G, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = G.rng() * 6.28, sp = 60 + G.rng() * 220;
    G.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + G.rng() * 0.5, color, r: 2 + G.rng() * 4 });
  }
}
