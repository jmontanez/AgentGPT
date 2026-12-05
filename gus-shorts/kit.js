// Shared helpers for Gus episodes (episode 5 onward). Load after rig.js and the episode's lip.js.
// Expects globals: ctx (from the page), TL and LIP (from lip.js).
const W = 1080, H = 1920, FONT = '"DejaVu Sans", sans-serif';
const GUS = { skin: SKINS.gus, hair: 'tuft', seed: 0 };
const PIP = { skin: SKINS.pip, hair: 'curl', glasses: true, seed: 1.7 };
const WAI = { skin: SKINS.waiter, hair: 'slick', mustache: true, bowtie: true, apron: true, seed: 3.1, sq: 1.06 };

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = x => { x = clamp(x); return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const pop = x => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const lerp = (a, b, k) => a + (b - a) * k;
const lerp2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const rand = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// time of a word inside a clip: clipAt('n5') + offset
const clipAt = id => TL.clips.find(c => c.id === id).at;
function lip(who, t) { const a = LIP[who]; if (!a) return 0; const i = t * 30, i0 = Math.floor(i); return lerp(a[i0] || 0, a[i0 + 1] || 0, i - i0); }
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function scaled(x, y, k, fn) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); fn(); ctx.restore(); }
function outlined(text, x, y, size, fill = '#fff', rot = 0, k = 1) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.2; ctx.strokeStyle = INK; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = fill; ctx.fillText(text, 0, 0); ctx.restore();
}
function sticker(text, x, y, k, bg = '#ffe14d', fg = INK, rot = -0.05, size = 64) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k);
  ctx.font = `900 ${size}px ${FONT}`; const w = ctx.measureText(text).width + 70, h = size + 44;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(-w / 2 + 10, -h / 2 + 12, w, h, 24); ctx.fill();
  ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 8; rr(-w / 2, -h / 2, w, h, 24); ctx.fill(); ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 4); ctx.restore();
}
function cam(cx, cy, z, rot = 0, shake = 0, t = 0) {
  ctx.translate(W / 2 + Math.sin(t * 93) * shake, H / 2 + Math.cos(t * 71) * shake);
  ctx.scale(z, z); ctx.rotate(rot); ctx.translate(-cx, -cy);
}
function flash(a, c = '255,255,255') { if (a > 0) { ctx.fillStyle = `rgba(${c},${clamp(a)})`; ctx.fillRect(0, 0, W, H); } }
function heart(x, y, s, c = '#ff3d6e') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 30); ctx.bezierCurveTo(-60, -10, -30, -55, 0, -25); ctx.bezierCurveTo(30, -55, 60, -10, 0, 30); ctx.fill(); ctx.stroke(); ctx.restore();
}
function lampGlow(x, y, r, a = .35, c = '255,226,150') {
  const g = ctx.createRadialGradient(x, y, 10, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function phoneGlow(x, y, r = 420) { lampGlow(x, y, r, .45, '160,220,255'); }
function speedLines(t, dir = 1, a = .5) {
  ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) { const y = rand(i) * H, len = 200 + rand(i + 3) * 400, x = ((rand(i + 7) * W * 2 - t * 3000 * dir) % (W + len) + W + len) % (W + len) - len;
    ctx.lineWidth = 4 + rand(i + 1) * 8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke(); }
}
// A phone chat screen. msgs: [{text, me, k}] (k = pop-in amount)
function chat(x, y, s, title, msgs, typing = '') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#222'; ctx.strokeStyle = INK; ctx.lineWidth = 10; rr(-260, -480, 520, 960, 60); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2f4f8'; rr(-235, -450, 470, 900, 40); ctx.fill();
  ctx.fillStyle = '#fff'; rr(-235, -450, 470, 110, [40, 40, 0, 0]); ctx.fill();
  ctx.fillStyle = INK; ctx.font = `bold 40px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(title, 0, -390);
  let yy = -290;
  for (const m of msgs) {
    if (m.k <= 0) continue;
    ctx.save(); ctx.font = `bold 36px ${FONT}`;
    const lines = []; let cur = ''; for (const w of m.text.split(' ')) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > 330) { lines.push(cur); cur = w; } else cur = tt; } lines.push(cur);
    const bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 50, bh = lines.length * 46 + 30;
    const bx = m.me ? 215 - bw : -215;
    ctx.translate(bx + bw / 2, yy + bh / 2); ctx.scale(m.k, m.k);
    ctx.fillStyle = m.me ? '#ff8a3d' : '#3aa883'; rr(-bw / 2, -bh / 2, bw, bh, 28); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; lines.forEach((l, i) => ctx.fillText(l, 0, -bh / 2 + 38 + i * 46));
    ctx.restore(); yy += bh + 24;
  }
  ctx.fillStyle = '#fff'; rr(-215, 330, 430, 80, 40); ctx.fill(); ctx.strokeStyle = '#ccd'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = typing ? INK : '#aab'; ctx.font = `36px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(typing || 'Message', -185, 372);
  ctx.restore();
}
function thought(x, y, k, draw) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  for (const [dx, dy, r] of [[-150, 40, 90], [-60, -30, 110], [70, -40, 115], [160, 30, 90], [40, 80, 110], [-80, 90, 100]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(0, 25, 230, 130, 0, 0, Math.PI * 2); ctx.fill();
  for (const [dx, dy, r] of [[-120, 220, 30], [-160, 290, 18]]) { ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  draw && draw(); ctx.restore();
}
function floorChecks(y0, vy = 640, a = '#f4efe6', b = '#2b2b3a') {
  ctx.fillStyle = a; ctx.fillRect(-600, y0, W + 1200, H + 800 - y0);
  ctx.fillStyle = b;
  const rows = []; for (let j = 0, y = y0; y < H + 900; j++) { rows.push(y); y += 40 * Math.pow(1.32, j); }
  const xAt = (k, y) => 540 + k * 95 * (y - vy) / (y0 - vy);
  for (let j = 0; j < rows.length - 1; j++) for (let k = -30; k < 30; k++) {
    if ((j + k) % 2) continue; const p = rows[j], q = rows[j + 1];
    ctx.beginPath(); ctx.moveTo(xAt(k, p), p); ctx.lineTo(xAt(k + 1, p), p); ctx.lineTo(xAt(k + 1, q), q); ctx.lineTo(xAt(k, q), q); ctx.fill();
  }
}
function woodFloor(y0) {
  ctx.fillStyle = '#c98f5a'; ctx.fillRect(-600, y0, W + 1200, H + 800 - y0);
  ctx.strokeStyle = 'rgba(90,50,20,.35)'; ctx.lineWidth = 4;
  for (let y = y0; y < H + 800; y += 70) { ctx.beginPath(); ctx.moveTo(-600, y); ctx.lineTo(W + 600, y); ctx.stroke();
    for (let x = -600 + ((y / 70) % 2) * 160; x < W + 600; x += 320) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 70); ctx.stroke(); } }
}

// Bedroom. o.day for daytime; o.drawWho draws the character between pillow and blanket.
function bedroom(t, o = {}) {
  const day = !!o.day;
  const pal = o.pal || (day ? { wall: ['#bfe0f5', '#e8f4fb'], blanket: '#ff9f43', blanket2: '#ffc078' } : { wall: ['#1a2147', '#2c3770'], blanket: '#3f72af', blanket2: '#5b8fd1' });
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, pal.wall[0]); g.addColorStop(1, pal.wall[1]); ctx.fillStyle = g; ctx.fillRect(-600, -600, W + 1200, H + 1200);
  ctx.save(); rr(90, 260, 330, 400, 20); ctx.clip();
  if (day) {
    const sg = ctx.createLinearGradient(0, 260, 0, 660); sg.addColorStop(0, '#6ec6ff'); sg.addColorStop(1, '#c9ecff'); ctx.fillStyle = sg; ctx.fillRect(90, 260, 330, 400);
    ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.arc(330, 360, 55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; for (const [cx, cy] of [[170, 420], [300, 520]]) for (const [dx, dy, r] of [[0, 0, 34], [36, -14, 42], [76, 0, 34]]) { ctx.beginPath(); ctx.arc(cx + dx + Math.sin(t * .4) * 10, cy + dy, r, 0, Math.PI * 2); ctx.fill(); }
  } else {
    ctx.fillStyle = '#0d1230'; ctx.fillRect(90, 260, 330, 400);
    for (let i = 0; i < 18; i++) { ctx.fillStyle = `rgba(255,255,255,${.4 + .6 * Math.abs(Math.sin(t * 2 + i))})`; ctx.fillRect(100 + rand(i) * 310, 270 + rand(i + 50) * 380, 5, 5); }
    ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(320, 370, 60, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#0d1230'; ctx.beginPath(); ctx.arc(295, 350, 55, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore(); ctx.strokeStyle = '#8b6b4a'; ctx.lineWidth = 18; rr(90, 260, 330, 400, 20); ctx.stroke(); ctx.fillStyle = '#8b6b4a'; ctx.fillRect(246, 260, 18, 400);
  ctx.fillStyle = day ? 'rgba(255,120,120,.85)' : 'rgba(120,80,160,.85)'; ctx.beginPath(); ctx.moveTo(40, 230); ctx.quadraticCurveTo(140, 450, 70, 720); ctx.lineTo(40, 720); ctx.fill();
  ctx.beginPath(); ctx.moveTo(470, 230); ctx.quadraticCurveTo(370, 450, 440, 720); ctx.lineTo(470, 720); ctx.fill();
  ctx.fillStyle = day ? 'rgba(255,240,180,.18)' : 'rgba(200,220,255,.07)'; ctx.beginPath(); ctx.moveTo(90, 660); ctx.lineTo(420, 660); ctx.lineTo(900, 1500); ctx.lineTo(300, 1500); ctx.fill();
  if (o.poster !== false) { // a poster on the wall
    ctx.save(); ctx.translate(800, 440); ctx.rotate(.04); ctx.fillStyle = '#ffe14d'; ctx.strokeStyle = INK; ctx.lineWidth = 6; rr(-120, -150, 240, 300, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = `900 46px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(o.posterText || 'NAP', 0, -70); ctx.fillText(o.posterText2 || 'CHAMP', 0, -20);
    ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.arc(0, 75, 50, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  ctx.fillStyle = '#8b5a3c'; ctx.strokeStyle = INK; ctx.lineWidth = 8; rr(130, 780, 820, 520, [80, 80, 0, 0]); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#a06c4a'; rr(180, 830, 720, 380, 50); ctx.fill();
  ctx.fillStyle = '#f5f0ff'; ctx.beginPath(); ctx.ellipse(540, 1050, 300, 110, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  o.drawWho && o.drawWho();
  if (o.blanket !== false) {
    const bt = o.blanketY || 1150;
    ctx.fillStyle = pal.blanket; ctx.strokeStyle = INK; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(90, bt); ctx.quadraticCurveTo(540, bt - 60 + Math.sin(t * 2.4) * 6, 990, bt); ctx.lineTo(1010, 1700); ctx.lineTo(70, 1700); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.blanket2; ctx.beginPath(); ctx.moveTo(90, bt); ctx.quadraticCurveTo(540, bt - 60 + Math.sin(t * 2.4) * 6, 990, bt); ctx.lineTo(990, bt + 60); ctx.quadraticCurveTo(540, bt + 10, 90, bt + 60); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle = pal.blanket; ctx.strokeStyle = INK; ctx.lineWidth = 8; rr(110, 1200, 860, 500, 30); ctx.fill(); ctx.stroke();
  }
  if (o.clock !== false) {
    ctx.fillStyle = '#6b4530'; ctx.strokeStyle = INK; ctx.lineWidth = 8; rr(900, 1060, 260, 400, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#111'; rr(905, 960, 160, 100, 18); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.shadowColor = '#ff3030'; ctx.shadowBlur = 20; ctx.fillStyle = '#ff4040'; ctx.font = `bold 52px "DejaVu Sans Mono", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.clockText || '3:00', 985, 1012); ctx.restore();
  }
}

// Captions: the line being spoken, with a coloured name tag for characters
const WHO = { narr: null, gus: ['GUS', '#ff8a3d', '#ffb070'], pip: ['PIP', '#3aa883', '#7ff0c4'], waiter: ['WAITER', '#6f5bd9', '#cbbcff'], dana: ['RECEPTIONIST', '#e0a93a', '#ffe08a'] };
const DANA = { skin: { body: '#ffd166', dark: '#e0a93a', light: '#ffe8a8' }, hair: 'curl', seed: 8 };
// Long lines are shown one sentence at a time, timed by their share of the characters.
function captionChunk(C, t) {
  const parts = C.text.match(/[^.!?]+[.!?]+["']?|[^.!?]+$/g).map(x => x.trim()).filter(Boolean);
  const merged = []; for (const p of parts) { if (merged.length && (merged[merged.length - 1].length + p.length < 34)) merged[merged.length - 1] += ' ' + p; else merged.push(p); }
  const total = merged.reduce((a, p) => a + p.length, 0); let acc = 0;
  for (const p of merged) { const s0 = C.at + C.dur * acc / total; acc += p.length; const s1 = C.at + C.dur * acc / total; if (t < s1 || p === merged[merged.length - 1]) return { text: p, at: s0, dur: s1 - s0 }; }
}
function caption(t, y = 1640) {
  const C0 = [...TL.clips].reverse().find(c => t >= c.at - 0.05 && t < c.at + c.dur + 0.3); if (!C0) return;
  const C = captionChunk(C0, t);
  const k = pop((t - C.at + 0.05) / 0.22);
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(lerp(.75, 1, k), lerp(.75, 1, k));
  ctx.font = `900 64px ${FONT}`; ctx.textBaseline = 'middle';
  const words = C.text.split(' '), lines = []; let cur = '';
  for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (ctx.measureText(tst).width > 900) { lines.push(cur); cur = w; } else cur = tst; }
  lines.push(cur);
  const who = WHO[C0.who];
  if (who) { ctx.save(); ctx.font = `900 38px ${FONT}`; const tw = ctx.measureText(who[0]).width + 40, ty = -(lines.length - 1) * 41 - 78;
    ctx.fillStyle = who[1]; ctx.strokeStyle = INK; ctx.lineWidth = 6; rr(-tw / 2, ty - 26, tw, 52, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(who[0], 0, ty + 2); ctx.restore(); }
  const spokenN = Math.ceil(words.length * clamp((t - C.at) / (C.dur * 0.92)));
  let idx = 0;
  lines.forEach((ln, i) => {
    const yy = (i - (lines.length - 1) / 2) * 82, lw = ln.split(' ');
    let xw = -ctx.measureText(ln).width / 2;
    for (const w of lw) {
      ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.textAlign = 'left';
      ctx.strokeText(w, xw, yy); ctx.fillStyle = idx < spokenN ? (who ? who[2] : '#ffe14d') : '#fff'; ctx.fillText(w, xw, yy);
      xw += ctx.measureText(w + ' ').width; idx++;
    }
  });
  ctx.restore();
}
function vignette(a = .45) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 500, W / 2, H / 2, 1250); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
// Standard end card
function endCard(t, t0, title, sub) {
  const lt = t - t0;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ff8a3d'); g.addColorStop(1, '#3aa883'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = .12; for (let i = 0; i < 12; i++) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(rand(i) * W, (rand(i + 4) * H + t * 40 * (1 + rand(i))) % H, 30 + rand(i + 2) * 60, 0, Math.PI * 2); ctx.fill(); } ctx.restore();
  const k = pop(lt / .5);
  drawChar(330, 1060, .95 * k, { t, ...GUS, mood: 'happy', armR: [230, -120], handR: 'open', look: [.4, 0] });
  drawChar(760, 1060, .9 * k, { t, ...PIP, mood: 'smug', look: [-.4, 0] });
  outlined('GUS & PIP', W / 2, 380, 130, '#ffe14d', -.03, pop((lt - .1) / .4));
  outlined(sub, W / 2, 520, 60, '#fff', 0, pop((lt - .3) / .4));
  sticker('FOLLOW FOR MORE GUS', 540, 1420, pop((lt - 1.6) / .35), '#1d1a2b', '#fff', -.03, 58);
}
