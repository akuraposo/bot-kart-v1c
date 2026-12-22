// render-track.js — world rendering: snowfield, ice ribbon, shortcut, props, sled-karts.
'use strict';
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawWorld(ctx, G) {
  const def = G.track.def, cam = G.cam;
  ctx.fillStyle = def.snow; ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.translate(640 - cam.x * cam.z, 360 - cam.y * cam.z); ctx.scale(cam.z, cam.z);
  const vx = cam.x - 700 / cam.z, vy = cam.y - 410 / cam.z, vw = 1400 / cam.z, vh = 820 / cam.z;
  // Snow drifts: deterministic dotted texture in world space.
  ctx.fillStyle = def.snow2;
  const step = 150, x0 = Math.floor(vx / step) * step, y0 = Math.floor(vy / step) * step;
  for (let x = x0; x < vx + vw; x += step) for (let y = y0; y < vy + vh; y += step) {
    const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, f = h - Math.floor(h);
    ctx.beginPath(); ctx.ellipse(x + f * 90, y + f * 60, 46 + f * 40, 15 + f * 12, f, 0, 6.29); ctx.fill();
  }
  if (def.id === 'aurora') drawAurora(ctx, vx, vy, vw);
  drawShortcut(ctx, G);
  drawRibbon(ctx, G, vx, vy, vw, vh);
  drawStartLine(ctx, G);
  drawPadsAndPickups(ctx, G, vx, vy, vw, vh);
  for (const t of G.track.trees) if (t.x > vx - 60 && t.x < vx + vw + 60 && t.y > vy - 60 && t.y < vy + vh + 60) drawPine(ctx, t, def);
  for (const s of G.slicks) {
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(160,225,250,0.9)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 34, 22, 0.4, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#075985'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center'; ctx.fillText('ICE', 0, 6);
    ctx.restore();
  }
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const order = [...G.racers].sort((a, b) => a.y - b.y);
  for (const r of order) drawKart(ctx, G, r);
  for (const b of G.snowballs) {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(b.x, b.y, 17, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0369a1'; ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'center'; ctx.fillText('❄', b.x, b.y + 7);
  }
  ctx.restore();
  if (G.flash > 0) { ctx.fillStyle = 'rgba(180,120,255,' + (G.flash * 0.55) + ')'; ctx.fillRect(0, 0, 1280, 720); }
}
function drawAurora(ctx, vx, vy, vw) {
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = ['rgba(0,255,170,0.20)', 'rgba(120,80,255,0.18)', 'rgba(0,200,255,0.16)'][i];
    ctx.lineWidth = 46 - i * 10; ctx.beginPath();
    for (let x = 0; x <= vw; x += 90) {
      const y = vy + 70 + i * 54 + Math.sin((vx + x) / 260 + i * 2) * 42;
      x === 0 ? ctx.moveTo(vx + x, y) : ctx.lineTo(vx + x, y);
    }
    ctx.stroke();
  }
}
function ribbonPath(ctx, pts, closed) {
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  if (closed) ctx.closePath();
}
function drawRibbon(ctx, G, vx, vy, vw, vh) {
  const { line, def } = G.track;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // Red/white edge, ice road, centre dashes — drawn segment-wise with culling.
  const passes = [
    { w: def.width + 26, style: def.edge },
    { w: def.width + 10, style: '#ffffff' },
    { w: def.width, style: def.road },
  ];
  for (const pass of passes) {
    ctx.strokeStyle = pass.style; ctx.lineWidth = pass.w;
    for (let i = 0; i < TRACK_N; i += 2) {
      const a = line[i], b = line[(i + 2) % TRACK_N];
      if (a.x < vx - 240 && b.x < vx - 240 || a.x > vx + vw + 240 && b.x > vx + vw + 240 ||
          a.y < vy - 240 && b.y < vy - 240 || a.y > vy + vh + 240 && b.y > vy + vh + 240) continue;
      if (pass.style === def.road && (i / 2) % 2 === 0) ctx.strokeStyle = def.road2; else ctx.strokeStyle = pass.style;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 6; ctx.setLineDash([34, 30]);
  ribbonPath(ctx, line.filter((_, i) => i % 3 === 0), true); ctx.stroke(); ctx.setLineDash([]);
}
function drawShortcut(ctx, G) {
  const pts = G.track.scPts, def = G.track.def;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = def.accent; ctx.lineWidth = 124; ribbonPath(ctx, pts, false); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 112; ribbonPath(ctx, pts, false); ctx.stroke();
  ctx.strokeStyle = def.id === 'glacier' ? '#b08968' : '#8fd8f2'; ctx.lineWidth = 98; ribbonPath(ctx, pts, false); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6; ctx.setLineDash([30, 26]);
  ribbonPath(ctx, pts, false); ctx.stroke(); ctx.setLineDash([]);
  if (def.id === 'glacier') { // bridge planks
    ctx.strokeStyle = 'rgba(90,55,25,0.55)'; ctx.lineWidth = 5;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      for (let t = 0.08; t < 1; t += 0.11) {
        const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
        const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * 50, y - Math.sin(ang) * 50);
        ctx.lineTo(x + Math.cos(ang) * 50, y + Math.sin(ang) * 50); ctx.stroke();
      }
    }
  }
  const mid = pts[1];
  ctx.save(); ctx.translate(mid.x, mid.y - 86);
  ctx.fillStyle = 'rgba(8,32,54,0.88)'; rr(ctx, -168, -24, 336, 48, 12); ctx.fill();
  ctx.strokeStyle = def.accent; ctx.lineWidth = 3; rr(ctx, -168, -24, 336, 48, 12); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 23px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('⇢ ' + def.shortcut.label, 0, 8); ctx.restore();
}
function drawStartLine(ctx, G) {
  const p = G.track.line[0], def = G.track.def;
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang);
  const half = def.width / 2, cell = 19;
  for (let row = 0; row < 2; row++) for (let y = -half, k = 0; y < half; y += cell, k++) {
    ctx.fillStyle = (row + k) % 2 ? '#111827' : '#ffffff';
    ctx.fillRect(-cell + row * cell, y, cell, Math.min(cell, half - y));
  }
  // Gantry posts only — no banner slab over the grid (it hid the back rows).
  ctx.fillStyle = '#7c4a21'; ctx.fillRect(-8, -half - 58, 16, 58); ctx.fillRect(-8, half, 16, 58);
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.arc(0, -half - 66, 13, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(0, half + 66, 13, 0, 6.29); ctx.fill();
  ctx.restore();
}
function drawPadsAndPickups(ctx, G, vx, vy, vw, vh) {
  const t = G.time;
  for (const pad of G.track.boostPads) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.ang);
    ctx.fillStyle = '#ff7b00'; rr(ctx, -44, -58, 88, 116, 14); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; rr(ctx, -44, -58, 88, 116, 14); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 44px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('»»', 0, 16); ctx.restore();
  }
  for (const bell of G.track.bells) {
    if (bell.taken || bell.x < vx - 40 || bell.x > vx + vw + 40 || bell.y < vy - 40 || bell.y > vy + vh + 40) continue;
    const bob = Math.sin(t * 4 + bell.x * 0.02) * 4;
    ctx.fillStyle = '#ffd60a'; ctx.strokeStyle = '#b57e00'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bell.x, bell.y + bob, 16, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7c4a00'; ctx.font = '900 19px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('♪', bell.x, bell.y + bob + 7);
  }
  for (const box of G.track.itemBoxes) {
    if (box.taken > 0) continue;
    const bob = Math.sin(t * 3.4 + box.x * 0.03) * 5, s = 30 + Math.sin(t * 5 + box.y) * 2.5;
    ctx.save(); ctx.translate(box.x, box.y + bob); ctx.rotate(Math.sin(t * 2 + box.x) * 0.16);
    ctx.fillStyle = 'rgba(255,214,10,0.35)'; ctx.beginPath(); ctx.arc(0, 0, s + 15, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ff006e'; rr(ctx, -s, -s, s * 2, s * 2, 10); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; rr(ctx, -s, -s, s * 2, s * 2, 10); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 42px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('?', 0, 15); ctx.restore();
  }
}
function drawPine(ctx, t, def) {
  ctx.save(); ctx.translate(t.x, t.y); ctx.scale(t.s, t.s);
  ctx.fillStyle = 'rgba(30,60,90,0.20)'; ctx.beginPath(); ctx.ellipse(7, 12, 30, 11, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#6b4423'; ctx.fillRect(-4, 8, 8, 16);
  for (let i = 0; i < 3; i++) {
    const w = 34 - i * 8, y = 14 - i * 20;
    ctx.fillStyle = def.tree; ctx.beginPath();
    ctx.moveTo(-w, y); ctx.lineTo(w, y); ctx.lineTo(0, y - 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath();
    ctx.moveTo(-w * 0.42, y - 20); ctx.lineTo(w * 0.42, y - 20); ctx.lineTo(0, y - 34); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawKart(ctx, G, r, hideLabel) {
  ctx.save(); ctx.translate(r.x, r.y);
  ctx.fillStyle = 'rgba(20,45,75,0.28)'; ctx.beginPath(); ctx.ellipse(4, 16, 40, 15, 0, 0, 6.29); ctx.fill();
  ctx.rotate(r.ang);
  if (r.boost > 0) { // cocoa-steam boost flame
    const fl = 34 + Math.sin(G.time * 34 + r.id) * 10;
    ctx.fillStyle = '#ff9f1c'; ctx.beginPath();
    ctx.moveTo(-34, -13); ctx.lineTo(-34 - fl, 0); ctx.lineTo(-34, 13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe66d'; ctx.beginPath();
    ctx.moveTo(-34, -7); ctx.lineTo(-34 - fl * 0.62, 0); ctx.lineTo(-34, 7); ctx.closePath(); ctx.fill();
  }
  // Sled runners + struts.
  ctx.strokeStyle = '#475569'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const sy of [-20, 20]) { ctx.beginPath(); ctx.moveTo(-36, sy); ctx.lineTo(30, sy); ctx.quadraticCurveTo(46, sy, 44, sy * 0.55); ctx.stroke(); }
  ctx.lineWidth = 4;
  for (const sx of [-24, 14]) { ctx.beginPath(); ctx.moveTo(sx, -20); ctx.lineTo(sx, 20); ctx.stroke(); }
  // Kart body: nose, cockpit, rear wing, stripes.
  const grad = ctx.createLinearGradient(-36, 0, 44, 0);
  grad.addColorStop(0, r.dark); grad.addColorStop(0.55, r.color); grad.addColorStop(1, r.color);
  ctx.fillStyle = grad; ctx.strokeStyle = 'rgba(10,25,47,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 0); ctx.quadraticCurveTo(40, -17, 18, -19); ctx.lineTo(-22, -21);
  ctx.quadraticCurveTo(-38, -20, -38, 0); ctx.quadraticCurveTo(-38, 20, -22, 21);
  ctx.lineTo(18, 19); ctx.quadraticCurveTo(40, 17, 46, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(8, -19, 9, 38);
  ctx.fillStyle = r.dark; rr(ctx, -42, -27, 13, 54, 5); ctx.fill(); ctx.strokeRect(-42, -27, 13, 54);
  ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.ellipse(-8, 0, 17, 14, 0, 0, 6.29); ctx.fill();
  // Driver: suit, helmet, visor, flying scarf.
  const scarf = Math.sin(G.time * 9 + r.id * 2) * 6;
  ctx.strokeStyle = r.color; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-16, 0); ctx.quadraticCurveTo(-34, scarf, -50, scarf * 1.7); ctx.stroke();
  ctx.fillStyle = r.dark; ctx.beginPath(); ctx.arc(-8, 0, 12, 0, 6.29); ctx.fill();
  ctx.fillStyle = r.color; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-4, 0, 13, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0b2a4a'; ctx.beginPath(); ctx.ellipse(3, 0, 7, 9, 0, -1.2, 1.2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-14, -3, 12, 6);
  if (r.hitFlash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.arc(0, 0, 40, 0, 6.29); ctx.fill(); }
  ctx.restore();
  // Shield igloo bubble + magnet ring + spin stars (screen-aligned).
  if (r.shield > 0) {
    ctx.strokeStyle = 'rgba(128,255,219,0.95)'; ctx.lineWidth = 5;
    ctx.fillStyle = 'rgba(128,255,219,0.16)';
    ctx.beginPath(); ctx.arc(r.x, r.y, 52, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#065f46'; ctx.font = '900 17px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('IGLOO', r.x, r.y - 58);
  }
  if (r.magnet > 0) {
    ctx.strokeStyle = 'rgba(255,214,10,0.8)'; ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
    ctx.beginPath(); ctx.arc(r.x, r.y, 78 + Math.sin(G.time * 6) * 6, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
  }
  if (r.spin > 0) {
    ctx.fillStyle = '#ffd60a'; ctx.font = '900 26px system-ui'; ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const a = G.time * 7 + i * 2.09;
      ctx.fillText('★', r.x + Math.cos(a) * 34, r.y - 34 + Math.sin(a) * 10);
    }
  }
  // Name plate (readable at contact-sheet size). On the countdown grid the
  // plates stagger sideways by lane and up by row so all 8 read one by one.
  if (hideLabel || G.state === 'finish' || G.state === 'menu') return;
  const label = r.player ? '▼ YOU' : r.name;
  ctx.font = '900 20px system-ui';
  const w = ctx.measureText(label).width + 18;
  let lx = r.x, ly = r.y - 78;
  if (G.state === 'countdown') {
    // Hand-tuned per-racer offsets (YOU,YUKI,BJORN,FREYA,OTTO,INGA,LARS,MIRA)
    // so the packed grid plates never sit on top of each other.
    const off = [[-58, 28], [-62, -30], [42, 18], [173, -6], [-6, 34], [72, -32], [-8, -36], [0, -26]][r.id] || [0, 0];
    lx += off[0]; ly += off[1];
    ctx.strokeStyle = 'rgba(8,32,54,0.65)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(r.x, r.y - 34); ctx.lineTo(lx, ly + 27); ctx.stroke();
  }
  ctx.fillStyle = r.player ? '#e63946' : 'rgba(8,32,54,0.88)';
  rr(ctx, lx - w / 2, ly, w, 27, 8); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; rr(ctx, lx - w / 2, ly, w, 27, 8); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.fillText(label, lx, ly + 20);
}
