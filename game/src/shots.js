// shots.js — deterministic screenshot states: ?shot=cover|grid|item|finish
'use strict';
function placeAt(G, r, prog, lane, speed) {
  const p = trackPoint(G.track, prog, lane || 0);
  r.x = p.x; r.y = p.y; r.ang = p.ang;
  r.vx = Math.cos(p.ang) * (speed || 380); r.vy = Math.sin(p.ang) * (speed || 380);
  r.speed = speed || 380; r.prog = prog;
  r.lastIdx = ((Math.floor(prog) % TRACK_N) + TRACK_N) % TRACK_N;
}
function simulate(G, seconds) {
  const h = 1 / 60;
  for (let t = 0; t < seconds; t += h) step(h);
}
function setupShot(G, name) {
  G.rng = mulberry32(4242);
  if (name === 'grid') {
    G.cupTotals = { YOU: 8, YUKI: 10, BJORN: 6, FREYA: 5, OTTO: 4, INGA: 3, LARS: 2, MIRA: 1 };
    G.cupRace = 1;
    startRace(1, 'cup');
    G.state = 'countdown'; G.countdown = 2.4; G.raceTime = 0;
    // Camera pulled back so the whole 8-kart grid + gantry fits the frame.
    const cx = G.racers.reduce((a, r) => a + r.x, 0) / G.racers.length;
    const cy = G.racers.reduce((a, r) => a + r.y, 0) / G.racers.length;
    G.cam.x = cx + 70; G.cam.y = cy - 55; G.cam.z = 0.88;
    G.racers[0].item = null;
    return;
  }
  if (name === 'finish') {
    G.cupTotals = { YOU: 18, YUKI: 18, BJORN: 11, FREYA: 11, OTTO: 7, INGA: 7, LARS: 3, MIRA: 3 };
    G.cupRace = 1;
    startRace(1, 'cup');
    G.state = 'race'; G.countdown = 0; G.raceTime = 148.6;
    const order = [0, 1, 3, 2, 5, 4, 7, 6]; // player wins race 1
    order.forEach((ri, k) => {
      const r = G.racers[ri];
      placeAt(G, r, LAPS * TRACK_N - 6 - k * 22, (k % 2 ? 44 : -44), 300);
      r.lap = LAPS; r.bestLap = 46.2 + k * 1.7; r.bells = 9 - k;
      if (k < 3) { r.finished = true; r.finishTime = 148.6 + k * 2.3; r.prog = LAPS * TRACK_N + (3 - k) * 8; }
    });
    G.racers[0].finished = true; G.racers[0].finishTime = 148.6; G.racers[0].bestLap = 46.2;
    updatePlaces(G.racers); awardPoints();
    G.state = 'finish'; G.banner = ''; G.bannerT = 0;
    snapCamera();
    return;
  }
  if (name === 'item') {
    startRace(0, 'cup');
    G.state = 'race'; G.countdown = 0; G.autopilot = true;
    // Ride the frozen-lake shortcut: player mid-chord, drift-boosting, rival spun.
    const mid = G.track.scPts[1];
    const p = G.racers[0];
    p.x = mid.x - 60; p.y = mid.y + 40;
    p.ang = Math.atan2(G.track.scPts[2].y - p.y, G.track.scPts[2].x - p.x);
    p.vx = Math.cos(p.ang) * 512; p.vy = Math.sin(p.ang) * 512; p.speed = 512;
    p.prog = TRACK_N + G.track.ai + 34; p.lap = 2; p.lapStart = 38; p.bestLap = 47.8;
    p.lastIdx = Math.floor(G.track.ai + 34) % TRACK_N;
    p.boost = 1.6; p.drifting = true; p.driftDir = 1; p.driftCharge = 2.55; p.bells = 7;
    p.item = 'snowball'; p.shield = 6;
    const progs = [p.prog + 30, p.prog + 12, p.prog - 16, p.prog - 34, p.prog - 58, p.prog - 84, p.prog - 118];
    G.racers.slice(1).forEach((r, i) => { placeAt(G, r, progs[i], (i % 2 ? 48 : -48), 390); r.lap = 2; r.bestLap = 48 + i; });
    // Physically cluster the fight on the chord so the shot reads: leader ahead,
    // snowball victim spinning alongside, chasers behind on the ice.
    const chord = G.track.scPts, dir = Math.atan2(chord[2].y - chord[1].y, chord[2].x - chord[1].x);
    const put = (r, along, side) => {
      r.x = p.x + Math.cos(dir) * along - Math.sin(dir) * side;
      r.y = p.y + Math.sin(dir) * along + Math.cos(dir) * side;
      r.ang = dir;
    };
    put(G.racers[1], 230, -52); put(G.racers[2], 128, 86); put(G.racers[3], -168, 64);
    put(G.racers[4], -262, -58); put(G.racers[5], -238, 178);
    G.racers[6].x = p.x - 980; G.racers[6].y = p.y + 420;
    G.racers[7].x = p.x - 1120; G.racers[7].y = p.y + 540;
    G.racers[2].spin = 1.1; G.racers[2].ang += 1.9; // homing snowball just landed
    G.racers[1].item = 'cocoa'; G.racers[3].item = 'shield';
    G.slicks.push({ x: p.x - Math.cos(p.ang) * 150, y: p.y - Math.sin(p.ang) * 150, life: 20, owner: 4, arm: 0 });
    G.raceTime = 96.4; G.stats = { driftBoosts: 2, itemsUsed: 2, shortcut: true };
    G.banner = 'DRIFT BOOST TIER 3 — SHORTCUT!'; G.bannerT = 2;
    burst(G, G.racers[2].x, G.racers[2].y, '#ffffff', 22);
    updatePlaces(G.racers);
    G.cam.x = p.x + Math.cos(p.ang) * 60; G.cam.y = p.y + Math.sin(p.ang) * 60; G.cam.z = 0.98;
    return;
  }
  // cover: dense mid-race pack on lap 2, item boxes + rivals in frame.
  startRace(0, 'cup');
  G.state = 'race'; G.countdown = 0; G.autopilot = true;
  simulate(G, 52); // let the pack form naturally
  const p = G.racers[0];
  // Re-stage tightly around the player so cover reads at 510px: rivals fore/aft,
  // item-box row ahead, player holding cocoa, boosting, lap 2, 3rd place.
  const base = Math.floor(p.prog / TRACK_N) * TRACK_N + Math.floor(0.10 * TRACK_N);
  placeAt(G, G.racers[1], base + 34, -46, 430);
  placeAt(G, G.racers[3], base + 20, 48, 425);
  placeAt(G, p, base, -8, 438);
  placeAt(G, G.racers[2], base - 20, 46, 420);
  placeAt(G, G.racers[4], base - 42, -48, 415);
  placeAt(G, G.racers[5], base - 66, 30, 410);
  placeAt(G, G.racers[6], base - 92, -30, 405);
  placeAt(G, G.racers[7], base - 120, 44, 400);
  for (const r of G.racers) { r.lap = 2; r.bestLap = 47.5 + r.id * 0.8; r.finished = false; }
  p.item = 'cocoa'; p.boost = 1.8; p.bells = 6; p.shield = 0;
  p.drifting = true; p.driftDir = 1; p.driftCharge = 1.42; // T1+T2 lit, T3 charging
  G.racers[1].item = 'shield'; G.racers[2].item = 'snowball';
  G.raceTime = 95.8; G.stats = { driftBoosts: 1, itemsUsed: 1, shortcut: false };
  G.banner = 'LAP 2/3 — COCOA BOOST READY!'; G.bannerT = 2;
  updatePlaces(G.racers);
  G.cam.x = p.x + Math.cos(p.ang) * 110; G.cam.y = p.y + Math.sin(p.ang) * 110; G.cam.z = 1.0;
}
