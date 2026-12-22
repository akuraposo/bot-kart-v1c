// racers.js — the 8 sled-kart racers: names, colours, skill, grid placement, cup points.
'use strict';
const RACER_DEFS = [
  { name: 'YOU',   color: '#e63946', dark: '#9d1c28', skill: 1.00, player: true },
  { name: 'YUKI',  color: '#00b4d8', dark: '#0077b6', skill: 0.972 },
  { name: 'BJORN', color: '#fb8500', dark: '#b35c00', skill: 0.963 },
  { name: 'FREYA', color: '#8338ec', dark: '#5a189a', skill: 0.956 },
  { name: 'OTTO',  color: '#2a9d4f', dark: '#1b6b34', skill: 0.948 },
  { name: 'INGA',  color: '#ff5d8f', dark: '#c2185b', skill: 0.941 },
  { name: 'LARS',  color: '#4361ee', dark: '#2b3fa0', skill: 0.934 },
  { name: 'MIRA',  color: '#ffb703', dark: '#b57e00', skill: 0.927 },
];
const CUP_POINTS = [10, 8, 6, 5, 4, 3, 2, 1]; // Alpine Cup points for places 1..8
const LAPS = 3;
function makeRacers(track, rng, timeTrial) {
  const defs = timeTrial ? RACER_DEFS.slice(0, 1) : RACER_DEFS;
  // Grid slots: player starts 5th so the race is a comeback fight, not a parade.
  const slots = timeTrial ? [0] : [4, 0, 2, 1, 6, 3, 7, 5];
  return defs.map((d, i) => {
    const slot = slots[i];
    const row = Math.floor(slot / 2), laneOff = (slot % 2 === 0 ? -42 : 42);
    const startIdx = -18 - row * 16;
    const p = trackPoint(track, startIdx, laneOff);
    return {
      ...d, id: i, x: p.x, y: p.y, ang: p.ang, vx: 0, vy: 0, speed: 0,
      prog: startIdx, lastIdx: ((startIdx % TRACK_N) + TRACK_N) % TRACK_N,
      lap: 1, lapStart: 0, bestLap: 0, finished: false, finishTime: 0, place: i + 1,
      item: null, itemTimer: 0, boost: 0, spin: 0, shield: 0, magnet: 0, slow: 0,
      drifting: false, driftDir: 0, driftCharge: 0, bells: 0, offTrack: false,
      lane: laneOff, laneTimer: rng() * 3, wobble: rng() * 6.28, cupPoints: 0,
      hitFlash: 0, shortcut: false,
    };
  });
}
// Places are decided by total progress; finishers lock in by finish time first.
function updatePlaces(racers) {
  const sorted = [...racers].sort((a, b) =>
    (b.finished - a.finished) || (a.finished && b.finished ? a.finishTime - b.finishTime : b.prog - a.prog));
  sorted.forEach((r, i) => { r.place = i + 1; });
  return sorted;
}
function fmtTime(s) {
  if (!s || s <= 0) return '--:--.-';
  const m = Math.floor(s / 60), sec = s - m * 60;
  return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(1);
}
function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }
