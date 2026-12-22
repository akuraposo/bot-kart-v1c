// input.js — keyboard (arrows/WASD, Shift drift, Space/Enter item) + mouse menus.
'use strict';
const keys = {};
let mouseClick = null;
function initInput(onKey) {
  addEventListener('keydown', e => {
    audioInit();
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) onKey(e.code);
    keys[e.code] = true;
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  const cv = document.getElementById('cv');
  cv.addEventListener('mousedown', e => {
    audioInit();
    const r = cv.getBoundingClientRect();
    mouseClick = { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 720 / r.height };
  });
}
function playerInput() {
  const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
  return {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    gas: (keys.ArrowUp || keys.KeyW) ? 1 : 0,
    brake: (keys.ArrowDown || keys.KeyS) ? 1 : 0,
    drift: !!(keys.ShiftLeft || keys.ShiftRight),
  };
}
function takeClick() { const c = mouseClick; mouseClick = null; return c; }
