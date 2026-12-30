// Character rig v2 (episode 4 onward). Expects a global `ctx`.
// drawChar(x, y, s, o): (x, y) is the body centre, feet touch the ground at y + 235*s.
//
// o.t        time in seconds (blinks, idle breathing)
// o.skin     {body, dark, light}            o.hair 'tuft' | 'curl' | 'slick' | 'none'
// o.glasses  o.mustache  o.bowtie  o.apron  o.seed (offsets blinks between characters)
// o.mood     happy | grin | smug | worried | shocked | angry | tired | stare | dead | sleep | love | flat
// o.talk     0..1 mouth opening (lip-sync)          o.look [x, y] pupils, -1..1
// o.face     -1..1 turns the face left/right (3/4 view)
// o.armL / o.armR   hand position [x, y] in body units; o.handL / o.handR 'mitt' | 'point' | 'thumb' | 'open' | 'phone'
// o.walk     walk-cycle phase in radians (undefined = standing); o.legs false hides legs (sitting behind a table)
// o.lean     radians; o.sq vertical stretch (1 = normal); o.blush 0..1; o.sweat 0..3; o.bags 0..1; o.brows {l:[h,a], r:[h,a]} override
const INK = '#1d1a2b';
const SKINS = {
  gus:    { body: '#ff8a3d', dark: '#d9662a', light: '#ffb070', iris: '#6b3e1f' },
  pip:    { body: '#5fd3a8', dark: '#3aa883', light: '#a6f2d4', iris: '#2f6fb0' },
  waiter: { body: '#9d8cff', dark: '#6f5bd9', light: '#cfc6ff' },
};
const MOODS = {
  happy:   { brow: [8, -0.12],  smile: 0.8,  open: 0,    lid: 0 },
  grin:    { brow: [14, -0.15], smile: 1,    open: 0.55, lid: 0, eyes: 'arc' },
  smug:    { brow: [0, 0.1],    smile: 0.55, open: 0,    lid: 0.45, browR: [14, -0.2] },
  worried: { brow: [10, -0.38], smile: -0.45, open: 0.1, lid: 0.05 },
  shocked: { brow: [30, -0.1],  smile: 0,    open: 0.9,  lid: 0, eyeScale: 1.22, pupil: 0.55, oMouth: true },
  angry:   { brow: [-8, 0.42],  smile: -0.55, open: 0,   lid: 0.25 },
  tired:   { brow: [0, -0.1],   smile: -0.15, open: 0,   lid: 0.5 },
  stare:   { brow: [6, 0],      smile: 0,    open: 0,    lid: 0, eyeScale: 1.2, pupil: 0.45 },
  dead:    { brow: [0, 0],      smile: -0.2, open: 0.25, lid: 0, eyes: 'x' },
  sleep:   { brow: [0, 0],      smile: 0.1,  open: 0,    lid: 0, eyes: 'closed' },
  love:    { brow: [16, -0.2],  smile: 1,    open: 0.4,  lid: 0, eyes: 'heart' },
  flat:    { brow: [0, 0],      smile: 0,    open: 0,    lid: 0 },
};

function strokeLimb(pts, w, color, bend = 0) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [lw, c] of [[w + 14, INK], [w, color]]) {
    ctx.lineWidth = lw; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 2) {
      const [a, b] = pts, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      ctx.quadraticCurveTo(mx - dy / L * bend, my + dx / L * bend, b[0], b[1]);
    } else for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
    ctx.stroke();
  }
}
function hand(x, y, type, color, side, ang) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang || 0);
  ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  if (type === 'open') {
    for (const a of [-0.9, -0.3, 0.3, 0.9]) { ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, -36, 11, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); }
  }
  if (type === 'point') { ctx.save(); ctx.rotate(side * 0.2); ctx.beginPath(); ctx.ellipse(0, -44, 11, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); }
  if (type === 'thumb') { ctx.beginPath(); ctx.ellipse(side * 4, -40, 12, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (type === 'phone') {
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.roundRect(-34, -80, 68, 120, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9fe0ff'; ctx.fillRect(-26, -70, 52, 96);
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 18, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawChar(x, y, s, o = {}) {
  const t = o.t || 0, sk = o.skin || SKINS.gus, M = Object.assign({}, MOODS[o.mood || 'happy'] || MOODS.flat);
  const f = o.face || 0;                         // face turn
  const walking = o.walk !== undefined;
  const bob = walking ? -Math.abs(Math.sin(o.walk)) * 16 : Math.sin(t * 2.4 + (o.seed || 0)) * 3;
  const breathe = 1 + Math.sin(t * 2.4 + (o.seed || 0)) * 0.012;
  const sq = (o.sq || 1) * breathe;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // ground shadow (does not bob)
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, 238, 150 - bob, 20, 0, 0, Math.PI * 2); ctx.fill();
  // legs (anchored to the ground, the body bobs above them)
  if (o.legs !== false) {
    for (const side of [-1, 1]) {
      const ph = walking ? o.walk + (side > 0 ? Math.PI : 0) : 0;
      const sw = walking ? Math.sin(ph) * 46 : 0, lift = walking ? Math.max(0, Math.cos(ph)) * 26 : 0;
      const hx = side * 62, hy = 140 + bob, fx = side * 64 + sw + f * 18, fy = 222 - lift;
      strokeLimb([[hx, hy], [fx, fy]], 34, sk.dark, side * (walking ? 10 : 0));
      ctx.fillStyle = sk.dark; ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(fx + side * 10 + f * 10, fy + 10, 46, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  ctx.translate(0, bob + (o.hop || 0));
  ctx.rotate(o.lean || 0);
  ctx.scale(1 / Math.sqrt(sq), sq);
  // body
  const g = ctx.createRadialGradient(-55 + f * 30, -70, 20, 0, 0, 200);
  g.addColorStop(0, sk.light); g.addColorStop(1, sk.body);
  ctx.fillStyle = g; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(0, 0, 165, 180, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // rim shading
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 161, 176, 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,.10)'; ctx.beginPath(); ctx.ellipse(30 - f * 20, 40, 170, 175, 0, 0, Math.PI * 2); ctx.ellipse(-10 - f * 20, 0, 175, 190, 0, 0, Math.PI * 2, true); ctx.fill('evenodd');
  if (typeof window !== 'undefined' && window.DETAIL_FACE) {
    // soft core shadow on the lower right, warm bounce light along the bottom, glossy highlight top-left
    const sh = ctx.createRadialGradient(60 - f * 30, 90, 40, 40 - f * 30, 60, 230); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(60,20,0,.18)');
    ctx.fillStyle = sh; ctx.fillRect(-170, -190, 340, 380);
    ctx.fillStyle = 'rgba(255,240,200,.16)'; ctx.beginPath(); ctx.ellipse(0, 172, 120, 30, 0, 0, Math.PI * 2); ctx.fill();
    const hl = ctx.createRadialGradient(-78 + f * 30, -112, 4, -78 + f * 30, -112, 78); hl.addColorStop(0, 'rgba(255,255,255,.75)'); hl.addColorStop(.45, 'rgba(255,255,255,.25)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl; ctx.beginPath(); ctx.ellipse(-78 + f * 30, -112, 78, 46, -.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(-96 + f * 30, -124, 16, 8, -.55, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (o.apron) { ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 161, 176, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-95 + f * 20, 95, 190, 120, 20); ctx.fill(); ctx.stroke(); ctx.restore(); }
  // hair
  ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round';
  const hair = o.hair || 'tuft', hs = Math.sin(t * 3 + (o.seed || 0)) * 4 + (walking ? Math.sin(o.walk * 2) * 6 : 0);
  if (hair === 'tuft') {
    ctx.beginPath(); ctx.moveTo(-10, -178); ctx.quadraticCurveTo(-30 + hs, -235, 10 + hs, -252); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -178); ctx.quadraticCurveTo(25 + hs, -225, 52 + hs, -228); ctx.stroke();
  } else if (hair === 'curl') {
    ctx.beginPath(); ctx.moveTo(0, -180); ctx.bezierCurveTo(0 + hs, -245, 62 + hs, -242, 52 + hs, -206); ctx.bezierCurveTo(44, -182, 15, -196, 26 + hs * .5, -214); ctx.stroke();
  } else if (hair === 'slick') {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(-5 + f * 20, -165, 100, 26, -0.08, Math.PI, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-95 + f * 20, -168); ctx.quadraticCurveTo(-30, -200, 90 + f * 20, -172); ctx.quadraticCurveTo(50, -222, -95 + f * 20, -168); ctx.fill();
  }
  // face group shifts with the turn
  ctx.save(); ctx.translate(f * 34, 0);
  const blush = o.blush ?? 0.35;
  ctx.fillStyle = `rgba(255,80,90,${blush})`;
  ctx.beginPath(); ctx.ellipse(-102, 34, 28, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(102, 34, 28, 15, 0, 0, Math.PI * 2); ctx.fill();
  // eyes
  const eyeR = 46 * (M.eyeScale || 1) * (o.eyeScale || 1);
  const [px, py] = o.look || [0, 0];
  const blink = (M.eyes === undefined) && !o.noBlink && ((t + (o.seed || 0) * 1.37) % 3.7) < 0.12;
  const lid = Math.max(M.lid, o.lid || 0);
  for (const side of [-1, 1]) {
    const ex = side * 58 * (1 - Math.abs(f) * 0.12) + (side === Math.sign(f) ? f * 4 : 0);
    ctx.save(); ctx.translate(ex, -40);
    const kind = blink ? 'closed' : (M.eyes || 'open');
    ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round';
    if (kind === 'closed') { ctx.beginPath(); ctx.arc(0, -4, 30, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
    else if (kind === 'arc') { ctx.beginPath(); ctx.arc(0, 12, 32, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke(); }
    else if (kind === 'x') { for (const a of [1, -1]) { ctx.beginPath(); ctx.moveTo(-26, -26 * a); ctx.lineTo(26, 26 * a); ctx.stroke(); } }
    else if (kind === 'heart') {
      const hb = 1 + Math.sin(t * 12) * 0.1; ctx.scale(hb, hb); ctx.fillStyle = '#ff3d6e'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 30); ctx.bezierCurveTo(-60, -10, -30, -55, 0, -25); ctx.bezierCurveTo(30, -55, 60, -10, 0, 30); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(0, 0, eyeR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, eyeR - 3, 0, Math.PI * 2); ctx.clip();
      const DET = typeof window !== 'undefined' && window.DETAIL_FACE;
      const pr = 21 * (M.pupil || 1) * (o.pupil || 1), ir = DET ? pr * 1.45 : pr, mx = eyeR - ir - 4;
      const qx = (px + f * 0.4) * mx, qy = py * mx;
      if (DET) {
        const es = ctx.createLinearGradient(0, -eyeR, 0, eyeR * .2); es.addColorStop(0, 'rgba(70,90,130,.28)'); es.addColorStop(1, 'rgba(70,90,130,0)');
        ctx.fillStyle = es; ctx.fillRect(-eyeR, -eyeR, eyeR * 2, eyeR * 1.2);
        const ig = ctx.createRadialGradient(qx, qy + ir * .3, ir * .2, qx, qy, ir); ig.addColorStop(0, '#ffffff22'); ig.addColorStop(.5, sk.iris || '#5b3a1e'); ig.addColorStop(1, INK);
        ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(qx, qy, ir, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(qx, qy, pr * .78, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(qx + ir * .38, qy - ir * .4, Math.max(4, ir * .3), 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(qx - ir * .35, qy + ir * .38, Math.max(2, ir * .13), 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(qx, qy, pr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(qx + pr * .35, qy - pr * .35, Math.max(3, pr * .32), 0, Math.PI * 2); ctx.fill();
      }
      if (lid > 0) {
        const ly = -eyeR + lid * eyeR * 2;
        ctx.fillStyle = sk.body; ctx.fillRect(-eyeR - 4, -eyeR - 4, eyeR * 2 + 8, ly + eyeR + 4);
        ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-eyeR, ly); ctx.lineTo(eyeR, ly); ctx.stroke();
      }
      ctx.restore();
    }
    if (o.bags) {
      ctx.strokeStyle = `rgba(90,40,120,${o.bags})`; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 16, eyeR * .95, 0.22 * Math.PI, 0.78 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 28, eyeR * .85, 0.27 * Math.PI, 0.73 * Math.PI); ctx.stroke();
    }
    // brow: [height, angle]; positive angle pulls the inner end down (angry)
    let [bh, ba] = (side < 0 ? (o.brows && o.brows.l) : (o.brows && o.brows.r)) || (side > 0 && M.browR) || M.brow;
    ctx.save(); ctx.translate(0, -eyeR - 24 - bh); ctx.rotate(-side * ba);
    ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-34, 4); ctx.quadraticCurveTo(0, -8, 34, 4); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }
  if (o.glasses) {
    ctx.strokeStyle = INK; ctx.lineWidth = 8;
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(side * 58 * (1 - Math.abs(f) * .12), -40, 60, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-4, -48); ctx.lineTo(4, -48); ctx.stroke();
  }
  // mouth: base shape from the mood, opened further by lip-sync
  const talk = o.talk || 0;
  let open = Math.max(M.open, talk * 0.95), smile = o.smile ?? M.smile;
  if (talk > 0.05 && smile > 0.5) smile = 0.5;
  const w = 46 + open * 6;
  ctx.save(); ctx.translate(0, 62);
  ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (M.oMouth && talk < 0.05) {
    ctx.fillStyle = '#6b1f2a'; ctx.beginPath(); ctx.ellipse(0, 14, 28, 40 * open, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (open < 0.06) {
    ctx.beginPath(); ctx.moveTo(-w, -smile * 8); ctx.quadraticCurveTo(0, smile * 40, w, -smile * 8); ctx.stroke();
  } else {
    const top = smile * 20 - 6, bot = smile * 30 + open * 130;
    const mp = () => { ctx.beginPath(); ctx.moveTo(-w, -smile * 8); ctx.quadraticCurveTo(0, top, w, -smile * 8); ctx.quadraticCurveTo(0, bot, -w, -smile * 8); ctx.closePath(); };
    mp(); ctx.fillStyle = '#6b1f2a'; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#ff7a8a'; ctx.beginPath(); ctx.ellipse(0, bot * .5, w * .55, 18, 0, 0, Math.PI * 2); ctx.fill();
    if (open > 0.3) { ctx.fillStyle = '#fff'; ctx.fillRect(-w, top * .5 - 8, w * 2, 12); }
    ctx.restore(); mp(); ctx.stroke();
  }
  ctx.restore();
  if (o.mustache) {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(0, 42);
    ctx.bezierCurveTo(-30, 20, -70, 30, -86, 52); ctx.bezierCurveTo(-60, 46, -30, 58, 0, 50);
    ctx.bezierCurveTo(30, 58, 60, 46, 86, 52); ctx.bezierCurveTo(70, 30, 30, 20, 0, 42); ctx.fill();
  }
  ctx.restore(); // face group
  if (o.bowtie) {
    ctx.fillStyle = '#e63946'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(f * 20, 150); ctx.lineTo(-42 + f * 20, 128); ctx.lineTo(-42 + f * 20, 172); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(f * 20, 150); ctx.lineTo(42 + f * 20, 128); ctx.lineTo(42 + f * 20, 172); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(f * 20, 150, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (o.sweat) for (let i = 0; i < o.sweat; i++) {
    const sx = [150, -150, 120][i], sy = [-140, -120, -190][i] + ((t * 60 + i * 30) % 40);
    ctx.fillStyle = '#8fd3ff'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(sx, sy - 30); ctx.quadraticCurveTo(sx - 22, sy + 8, sx, sy + 12); ctx.quadraticCurveTo(sx + 22, sy + 8, sx, sy - 30); ctx.fill(); ctx.stroke();
  }
  // arms (drawn last so gestures can cross the body)
  if (o.arms !== false) for (const side of [-1, 1]) {
    const H = (side < 0 ? o.armL : o.armR) || [side * 205, 115 + (walking ? Math.sin(o.walk + (side > 0 ? 0 : Math.PI)) * 12 : 0)];
    const sx = side * 148, sy = 30;
    strokeLimb([[sx, sy], H], 26, sk.dark, side * 22);
    const type = side < 0 ? o.handL : o.handR;
    hand(H[0], H[1], type || 'mitt', sk.dark, side, (type === 'thumb' || type === 'phone') ? 0 : Math.atan2(H[1] - sy, H[0] - sx) + Math.PI / 2);
  }
  ctx.restore();
}
