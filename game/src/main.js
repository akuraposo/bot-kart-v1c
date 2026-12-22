// main.js — game state, race flow (menu/cup/single/time-trial), fixed-step loop, autotest.
'use strict';
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const params = new URLSearchParams(location.search);
const G = {
  state: 'menu', mode: 'cup', modeLabel: 'ALPINE CUP', cupRace: 0, menuTrack: 0,
  track: null, racers: [], slicks: [], snowballs: [], particles: [],
  cam: { x: 1280, y: 820, z: 0.92 }, time: 0, raceTime: 0, countdown: 0,
  banner: '', bannerT: 0, flash: 0, paused: false, shotPanel: '',
  rng: mulberry32(parseInt(params.get('seed') || '7', 10)),
  stats: { driftBoosts: 0, itemsUsed: 0, shortcut: false },
  cupTotals: {}, pointsAwarded: false, lastCount: 4,
};
function startRace(trackIdx, mode) {
  G.mode = mode;
  G.modeLabel = mode === 'cup' ? 'ALPINE CUP ' + (G.cupRace + 1) + '/3'
    : mode === 'trial' ? 'TIME TRIAL' : 'SINGLE RACE';
  G.track = buildTrack(TRACKS[trackIdx], mulberry32(1000 + trackIdx * 77));
  G.racers = makeRacers(G.track, G.rng, mode === 'trial');
  if (mode === 'cup') for (const r of G.racers) r.cupPoints = G.cupTotals[r.name] || 0;
  G.slicks = []; G.snowballs = []; G.particles = [];
  G.raceTime = 0; G.countdown = 3.4; G.lastCount = 4;
  G.banner = ''; G.bannerT = 0; G.flash = 0; G.pointsAwarded = false; G.shotPanel = '';
  G.stats = { driftBoosts: 0, itemsUsed: 0, shortcut: false };
  G.state = 'countdown';
  updatePlaces(G.racers);
  snapCamera();
}
function snapCamera() {
  const p = G.racers[0]; if (!p) return;
  G.cam.x = p.x + Math.cos(p.ang) * 90; G.cam.y = p.y + Math.sin(p.ang) * 90; G.cam.z = 0.92;
}
function awardPoints() {
  if (G.pointsAwarded || G.mode === 'trial') return;
  G.pointsAwarded = true;
  updatePlaces(G.racers).forEach((r, i) => {
    r.cupPoints += CUP_POINTS[i] || 0;
    G.cupTotals[r.name] = r.cupPoints;
  });
}
function step(dt) {
  G.time += dt;
  G.bannerT = Math.max(0, G.bannerT - dt);
  G.flash = Math.max(0, G.flash - dt);
  for (const p of G.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; }
  G.particles = G.particles.filter(p => p.life > 0);
  if (G.state === 'menu' || G.paused) return;
  if (G.state === 'countdown') {
    G.countdown -= dt;
    const n = Math.ceil(G.countdown);
    if (n !== G.lastCount && n >= 1 && n <= 3) { G.lastCount = n; sfx('count'); }
    if (G.countdown <= 0) { G.state = 'race'; G.banner = 'GO!'; G.bannerT = 0.9; sfx('go'); }
    return;
  }
  if (G.state === 'finish') { // pack keeps rolling behind the podium
    for (const r of G.racers) if (!r.finished) stepKart(G, r, aiInput(G, r, dt), dt);
    updatePlaces(G.racers);
    return;
  }
  G.raceTime += dt;
  const player = G.racers[0];
  for (const r of G.racers) {
    if (r.finished) { r.vx *= 0.98; r.vy *= 0.98; r.x += r.vx * dt; r.y += r.vy * dt; continue; }
    const wasDrifting = r.drifting, charge = r.driftCharge;
    const input = r.player
      ? (G.autopilot ? autopilotInput(G, r, dt) : playerInput())
      : aiInput(G, r, dt);
    stepKart(G, r, input, dt);
    if (r.player && wasDrifting && !r.drifting && driftTier(charge) > 0) G.stats.driftBoosts++;
    if (r.player && r.shortcut) G.stats.shortcut = true;
  }
  kartCollisions(G.racers);
  updateProjectiles(G, dt);
  updatePickups(G, dt);
  updatePlaces(G.racers);
  // Camera: lead the player, ease zoom out at boost speed.
  const lead = 110 + Math.abs(player.speed) * 0.16;
  const tx = player.x + Math.cos(player.ang) * lead, ty = player.y + Math.sin(player.ang) * lead;
  const k = Math.min(1, dt * 4.2);
  G.cam.x += (tx - G.cam.x) * k; G.cam.y += (ty - G.cam.y) * k;
  G.cam.z += ((player.boost > 0 ? 0.82 : 0.92) - G.cam.z) * Math.min(1, dt * 2);
  if (player.finished) { awardPoints(); G.state = 'finish'; }
}
function usePlayerItem() {
  const p = G.racers[0];
  if (G.state === 'race' && p && p.item) {
    const msg = useItem(G, p);
    G.stats.itemsUsed++;
    if (msg) { G.banner = msg; G.bannerT = 1.4; }
  }
}
function advanceFromFinish() {
  if (G.mode === 'cup' && G.cupRace < 2) { G.cupRace++; startRace(G.cupRace, 'cup'); }
  else { G.state = 'menu'; G.cupRace = 0; G.cupTotals = {}; startRaceBackdrop(); }
}
function startRaceBackdrop() { // menu sits over a live grid scene
  const keep = G.state;
  G.cupRace = 0;
  startRace(G.menuTrack, 'cup');
  G.state = keep === 'menu' ? 'menu' : G.state;
  G.countdown = 3.4;
}
function onKey(code) {
  if (code === 'KeyM') { muted = !muted; return; }
  if (code === 'KeyP' && (G.state === 'race' || G.state === 'countdown')) { G.paused = !G.paused; return; }
  if (G.state === 'menu') {
    if (code === 'ArrowLeft' || code === 'KeyA') { G.menuTrack = (G.menuTrack + 2) % 3; startRaceBackdrop(); }
    if (code === 'ArrowRight' || code === 'KeyD') { G.menuTrack = (G.menuTrack + 1) % 3; startRaceBackdrop(); }
    if (code === 'Digit1') { G.cupRace = 0; G.cupTotals = {}; startRace(0, 'cup'); }
    if (code === 'Digit2') startRace(G.menuTrack, 'single');
    if (code === 'Digit3') startRace(G.menuTrack, 'trial');
    return;
  }
  if (code === 'Space' || code === 'Enter') {
    if (G.state === 'finish') advanceFromFinish(); else usePlayerItem();
  }
  if (code === 'Escape') { G.state = 'menu'; G.cupTotals = {}; startRaceBackdrop(); }
}
function onClick(c) {
  if (!c) return;
  if (G.state === 'menu') {
    if (c.y > 205 && c.y < 373) {
      if (c.x > 150 && c.x < 470) { G.cupRace = 0; G.cupTotals = {}; startRace(0, 'cup'); }
      else if (c.x > 495 && c.x < 815) startRace(G.menuTrack, 'single');
      else if (c.x > 840 && c.x < 1160) startRace(G.menuTrack, 'trial');
    }
    return;
  }
  if (G.state === 'finish') { advanceFromFinish(); return; }
  if (G.state === 'race' && c.x > 1014 && c.y > 220 && c.y < 338) usePlayerItem();
}
// Headless proof: autopilot the player through a whole 3-lap race, fast-forwarded.
function runAutotest() {
  G.autopilot = true;
  startRace(0, 'cup');
  G.state = 'race'; G.countdown = 0;
  const dt = 1 / 30;
  let steps = 0, placesSeen = new Set(), itemsSeen = new Set();
  while (steps < 30 * 420 && !G.racers[0].finished) {
    step(dt); steps++;
    placesSeen.add(G.racers[0].place);
    for (const r of G.racers) if (r.item) itemsSeen.add(r.item);
    if (G.state === 'finish') break;
  }
  const p = G.racers[0];
  const result = {
    finished: p.finished, place: p.place, raceTime: +G.raceTime.toFixed(1),
    laps: p.lap, bestLap: +p.bestLap.toFixed(1), bells: p.bells,
    placesSeen: [...placesSeen].sort(), itemsSeen: [...itemsSeen],
    finishers: G.racers.filter(r => r.finished).length, state: G.state,
    driftBoosts: G.stats.driftBoosts, itemsUsed: G.stats.itemsUsed, shortcut: G.stats.shortcut, maxCharge: +(G.stats.maxCharge||0).toFixed(2),
  };
  window.__autotest = result;
  document.title = 'AUTOTEST ' + JSON.stringify(result);
  const el = document.getElementById('autotest');
  if (el) el.textContent = 'AUTOTEST ' + JSON.stringify(result);
}
function boot() {
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  initInput(onKey);
  startRace(0, 'cup');
  G.state = 'menu';
  const shot = params.get('shot');
  if (shot) setupShot(G, shot);
  if (params.get('autotest')) runAutotest();
  let last = performance.now(), acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (shot) dt = 0; // frozen deterministic frame for screenshots
    onClick(takeClick());
    acc += dt;
    const h = 1 / 60;
    while (acc >= h) { step(h); acc -= h; }
    drawWorld(ctx, G);
    drawHUD(ctx, G);
    if (G.paused) { panel(ctx, 490, 320, 300, 80, 0.95); text(ctx, '⏸ PAUSED', 640, 372, 40, '#ffffff', 'center'); }
  }
  requestAnimationFrame(frame);
}
addEventListener('DOMContentLoaded', boot);
