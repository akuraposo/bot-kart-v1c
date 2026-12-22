// physics-drift.js — sled-kart handling: grip, 3-tier drift boost, snow slowdown, progress.
'use strict';
const PHYS = { top: 430, accel: 340, brake: 520, reverse: 130, turn: 2.55, grip: 7.5, driftGrip: 2.1 };
function driftTier(charge) { return charge >= 2.0 ? 3 : charge >= 1.1 ? 2 : charge >= 0.45 ? 1 : 0; }
const TIER_COLORS = ['#ffffff', '#4cc9f0', '#ff9f1c', '#f72585'];
// input: {steer:-1..1, gas:0/1, brake:0/1, drift:bool}
function stepKart(G, r, input, dt) {
  const fwd = { x: Math.cos(r.ang), y: Math.sin(r.ang) };
  const speedF = r.vx * fwd.x + r.vy * fwd.y;
  r.speed = speedF;
  if (r.spin > 0) {
    r.spin -= dt; r.ang += dt * 11;
    r.vx *= Math.pow(0.12, dt); r.vy *= Math.pow(0.12, dt);
  } else {
    const speedFac = Math.min(1, Math.abs(speedF) / 190);
    const wantDrift = input.drift && Math.abs(input.steer) > 0.1 && speedF > 215;
    if (wantDrift && !r.drifting) { r.drifting = true; r.driftDir = Math.sign(input.steer); r.driftCharge = 0; }
    if (r.drifting) {
      if (!input.drift || speedF < 70) {
        const tier = driftTier(r.driftCharge);
        if (tier > 0) { r.boost = Math.max(r.boost, 0.55 + tier * 0.5); if (r.player) { sfx('boost'); G.banner = 'DRIFT BOOST TIER ' + tier + '!'; G.bannerT = 1.1; } }
        r.drifting = false; r.driftCharge = 0;
      } else {
        r.driftCharge += dt * (input.steer * r.driftDir > 0 ? 1.5 : 0.9);
        if (r.player && G.stats) G.stats.maxCharge = Math.max(G.stats.maxCharge || 0, r.driftCharge);
        r.ang += r.driftDir * PHYS.turn * 1.14 * dt * (0.55 + speedFac * 0.45);
        if (G.rng() < 0.75) G.particles.push({ x: r.x - fwd.x * 26, y: r.y - fwd.y * 26,
          vx: -r.vx * 0.15 + (G.rng() - 0.5) * 90, vy: -r.vy * 0.15 + (G.rng() - 0.5) * 90,
          life: 0.4, color: TIER_COLORS[driftTier(r.driftCharge)], r: 3.5 });
      }
    } else {
      r.ang += input.steer * PHYS.turn * dt * (0.35 + speedFac * 0.65) * (speedF < 0 ? -1 : 1);
    }
    const nf = { x: Math.cos(r.ang), y: Math.sin(r.ang) };
    const bellBonus = Math.min(36, r.bells * 1.6);
    let top = (PHYS.top + bellBonus) * (r.player ? 1 : r.skill);
    if (r.boost > 0) top += 235;
    if (r.offTrack && !r.shortcut) top = Math.min(top, 205); // deep snow drag
    if (r.slow > 0) top *= 0.55;
    if (input.gas) {
      const a = PHYS.accel * (r.boost > 0 ? 1.7 : 1) * Math.max(0.12, 1 - speedF / (top * 1.12));
      r.vx += nf.x * a * dt; r.vy += nf.y * a * dt;
    }
    if (input.brake) {
      if (speedF > 24) { r.vx -= nf.x * PHYS.brake * dt; r.vy -= nf.y * PHYS.brake * dt; }
      else if (speedF > -PHYS.reverse) { r.vx -= nf.x * 190 * dt; r.vy -= nf.y * 190 * dt; }
    }
    // Grip: kill lateral velocity; drifting on ice keeps the slide alive.
    const lat = { x: -nf.y, y: nf.x };
    const latV = r.vx * lat.x + r.vy * lat.y;
    const grip = r.drifting ? PHYS.driftGrip : PHYS.grip;
    r.vx -= lat.x * latV * Math.min(1, grip * dt);
    r.vy -= lat.y * latV * Math.min(1, grip * dt);
    const drag = r.offTrack && !r.shortcut ? 0.86 : 0.965;
    r.vx *= Math.pow(drag, dt * 8); r.vy *= Math.pow(drag, dt * 8);
    const sp = Math.hypot(r.vx, r.vy), cap = top + 90;
    if (sp > cap) { r.vx *= cap / sp; r.vy *= cap / sp; }
  }
  r.x += r.vx * dt; r.y += r.vy * dt;
  r.boost = Math.max(0, r.boost - dt); r.shield = Math.max(0, r.shield - dt);
  r.magnet = Math.max(0, r.magnet - dt); r.slow = Math.max(0, r.slow - dt);
  r.hitFlash = Math.max(0, r.hitFlash - dt);
  if (r.boost > 0 && G.rng() < 0.9) G.particles.push({ x: r.x - Math.cos(r.ang) * 34, y: r.y - Math.sin(r.ang) * 34,
    vx: -r.vx * 0.35, vy: -r.vy * 0.35, life: 0.35, color: '#ff9f1c', r: 5 });
  updateProgress(G, r);
}
// Progress along the loop (samples), honouring the shortcut's mapped span.
function updateProgress(G, r) {
  const near = nearestIdx(G.track, r.x, r.y, r.lastIdx);
  const sc = shortcutProgress(G.track, r.x, r.y);
  let idx = near.idx, dist = near.dist;
  r.shortcut = false;
  // On the shortcut ribbon (and between its gates) progress follows the chord.
  const lapBase = Math.floor(Math.max(0, r.prog) / TRACK_N) * TRACK_N;
  const scProg = lapBase + sc.idx;
  if (sc.dist < 78 && scProg > r.prog - 40 && scProg < r.prog + 130 && near.dist > 55) {
    idx = Math.floor(sc.idx); dist = sc.dist; r.shortcut = true;
    if (scProg > r.prog) r.prog = scProg;
  } else {
    let delta = idx - r.lastIdx;
    if (delta > TRACK_N / 2) delta -= TRACK_N;
    if (delta < -TRACK_N / 2) delta += TRACK_N;
    if (Math.abs(delta) < 90) r.prog += delta;
  }
  r.lastIdx = idx;
  r.offTrack = dist > G.track.def.width / 2;
  const lap = Math.min(LAPS, Math.floor(Math.max(0, r.prog) / TRACK_N) + 1);
  if (lap > r.lap && !r.finished) {
    const t = G.raceTime - r.lapStart;
    if (r.lapStart > 0 && t > 5 && (r.bestLap === 0 || t < r.bestLap)) r.bestLap = t;
    r.lapStart = G.raceTime; r.lap = lap;
    if (r.player) { G.banner = lap === LAPS ? 'FINAL LAP!' : 'LAP ' + lap + ' / ' + LAPS; G.bannerT = 1.8; sfx('lap'); }
    for (const b of G.track.bells) b.taken = false; // bells refresh each lap
  }
  if (!r.finished && r.prog >= LAPS * TRACK_N) {
    r.finished = true; r.finishTime = G.raceTime;
    const t = G.raceTime - r.lapStart;
    if (t > 5 && (r.bestLap === 0 || t < r.bestLap)) r.bestLap = t;
    if (r.player) sfx('finish');
  }
}
// Soft kart-vs-kart shoving so the pack feels physical without pinball chaos.
function kartCollisions(racers) {
  for (let i = 0; i < racers.length; i++) for (let j = i + 1; j < racers.length; j++) {
    const a = racers[i], b = racers[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0.1 && d < 52) {
      const push = (52 - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
      if (rel < 0) { a.vx += ux * rel * 0.55; a.vy += uy * rel * 0.55; b.vx -= ux * rel * 0.55; b.vy -= uy * rel * 0.55; }
    }
  }
}
