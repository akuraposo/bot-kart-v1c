// ai-drivers.js — 7 rival drivers: racing lines, drift use, items, mild rubber-banding.
'use strict';
function aiInput(G, r, dt) {
  r.laneTimer -= dt;
  if (r.laneTimer <= 0) { r.laneTimer = 1.6 + G.rng() * 2.6; r.lane = (G.rng() - 0.5) * (G.track.def.width - 86); }
  // Aim at a point ahead on the centreline; look further at speed. Some rivals
  // take the shortcut when it opens (skill-gated), so the chord is contested.
  const look = 26 + Math.abs(r.speed) * 0.055;
  let target;
  const idxNow = ((Math.floor(r.prog) % TRACK_N) + TRACK_N) % TRACK_N;
  const nearShortcut = idxNow > G.track.ai - 46 && idxNow < G.track.ai + 6;
  if (nearShortcut && r.skill > 0.955 && !r.shortcut) {
    const p = G.track.scPts[1]; target = { x: p.x, y: p.y, curve: 0.2 };
  } else if (r.shortcut) {
    const p = G.track.scPts[G.track.scPts.length - 2]; target = { x: p.x, y: p.y, curve: 0.2 };
  } else {
    target = trackPoint(G.track, r.prog + look, r.lane);
  }
  const want = Math.atan2(target.y - r.y, target.x - r.x);
  let d = want - r.ang;
  while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, d * 2.1));
  // Brake for hairpins by reading curvature ahead; rubber-band gently to the player.
  const ahead = trackPoint(G.track, r.prog + 46, 0);
  let desired = PHYS.top * r.skill * (1 - Math.min(0.42, ahead.curve * 0.55));
  const player = G.racers[0];
  if (player && !r.player) {
    const gap = (player.prog - r.prog) / TRACK_N; // laps behind the player
    desired *= 1 + Math.max(-0.045, Math.min(0.075, gap * 0.16));
  }
  if (r.boost > 0) desired += 220;
  const gas = r.speed < desired ? 1 : 0;
  const brake = r.speed > desired + 95 && Math.abs(d) > 0.35 ? 1 : 0;
  // Drift latch: commit to the slide for ~1s so charge tiers actually build.
  r.driftLatch = Math.max(0, (r.driftLatch || 0) - dt);
  if (Math.abs(d) > 0.42 && r.speed > 250 && r.driftLatch <= 0) r.driftLatch = 0.95;
  const drift = r.driftLatch > 0 && r.speed > 210 && Math.sign(d || steer) === Math.sign(steer || d);
  // Item brain: fire boosts on straights, defence when chased, offence when close.
  r.itemTimer -= dt;
  if (r.item && r.itemTimer <= 0 && G.state === 'race') {
    const chaser = G.racers.some(o => o !== r && r.prog - o.prog > 0 && r.prog - o.prog < 26);
    const prey = G.racers.some(o => o !== r && o.prog - r.prog > 0 && o.prog - r.prog < 60);
    const id = r.item;
    const fire =
      (id === 'cocoa' && ahead.curve < 0.34) || (id === 'slick' && chaser) ||
      (id === 'snowball' && prey) || (id === 'shield' && chaser) ||
      id === 'lightning' || id === 'magnet';
    if (fire) { useItem(G, r); if (r.player) G.stats.itemsUsed++; r.itemTimer = 1.2; }
    else r.itemTimer = 0.45;
  }
  return { steer, gas, brake, drift };
}
// Player autopilot used only by ?autotest=1 to prove a full race can finish.
function autopilotInput(G, r, dt) {
  const save = r.skill; r.skill = 1.0;
  const input = aiInput(G, r, dt);
  r.skill = save;
  if (r.item && useItem(G, r)) G.stats.itemsUsed++;
  return input;
}
