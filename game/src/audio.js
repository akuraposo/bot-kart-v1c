// audio.js — tiny WebAudio bleeps (no assets). Starts on first input; M mutes.
'use strict';
let AC = null, muted = false;
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
}
function tone(freq, dur, type, vol, slideTo) {
  if (!AC || muted) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol || 0.05, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur);
}
function sfx(name) {
  if (!AC || muted) return;
  if (name === 'pickup') { tone(880, 0.09, 'square', 0.05); setTimeout(() => tone(1320, 0.12, 'square', 0.05), 70); }
  else if (name === 'bell') tone(1568, 0.14, 'sine', 0.06, 2093);
  else if (name === 'boost') tone(220, 0.32, 'sawtooth', 0.045, 880);
  else if (name === 'hit') tone(320, 0.3, 'sawtooth', 0.06, 70);
  else if (name === 'shield') tone(660, 0.18, 'triangle', 0.06, 990);
  else if (name === 'item') tone(523, 0.16, 'square', 0.05, 1046);
  else if (name === 'lap') { tone(784, 0.12, 'square', 0.05); setTimeout(() => tone(1046, 0.16, 'square', 0.05), 110); }
  else if (name === 'count') tone(440, 0.16, 'square', 0.06);
  else if (name === 'go') tone(880, 0.4, 'square', 0.07);
  else if (name === 'finish') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'square', 0.055), i * 140));
}
