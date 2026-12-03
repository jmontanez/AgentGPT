// Shared Gus character. Expects a global `ctx` (2D canvas context) to exist when drawGus is called.
const GUS = '#ff8a3d', GUS_DARK = '#d9662a', INK = '#1d1a2b';

// ---------- Gus ----------
// mood: happy | smug | tired | shocked | sleep | zombie
// Other characters reuse this body: o.body / o.dark colours, o.hair ('tuft' | 'curl' | 'none'), o.glasses, o.sweat
function drawGus(x, y, s, o = {}) {
  const t = o.t || 0;
  const BODY = o.body || GUS, DARK = o.dark || GUS_DARK;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const squash = 1 + Math.sin(t * 4) * 0.015 * (o.bob ?? 1);
  ctx.scale(1 / squash, squash);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(0, 175, 150, 22, 0, 0, Math.PI*2); ctx.fill();
  // feet
  ctx.fillStyle = DARK;
  ctx.beginPath(); ctx.ellipse(-60, 165, 42, 22, 0, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(60, 165, 42, 22, 0, 0, Math.PI*2); ctx.fill();
  // arms
  ctx.strokeStyle = DARK; ctx.lineWidth = 26; ctx.lineCap = 'round';
  const wave = o.wave ? Math.sin(t * 10) * 0.5 : 0;
  // left arm
  ctx.beginPath(); ctx.moveTo(-150, 30);
  if (o.finger) { ctx.lineTo(-215, -60); } else ctx.lineTo(-200, 100);
  ctx.stroke();
  if (o.finger) { ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(-215, -60); ctx.lineTo(-215, -110); ctx.stroke(); ctx.lineWidth = 26; }
  // right arm
  ctx.beginPath(); ctx.moveTo(150, 30);
  if (o.wave) { const a = -1.2 + wave; ctx.lineTo(150 + Math.cos(a) * 110, 30 + Math.sin(a) * 110); }
  else if (o.phoneUp) ctx.lineTo(70, -40);
  else ctx.lineTo(200, 100);
  ctx.stroke();
  // body
  const g = ctx.createRadialGradient(-50, -60, 20, 0, 0, 190);
  g.addColorStop(0, o.light || '#ffb070'); g.addColorStop(1, BODY);
  ctx.fillStyle = g; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(0, 0, 165, 180, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
  // hair tuft
  ctx.strokeStyle = INK; ctx.lineWidth = 8;
  if ((o.hair || 'tuft') === 'tuft') {
    ctx.beginPath(); ctx.moveTo(-10, -178); ctx.quadraticCurveTo(-30, -235, 10, -250); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -178); ctx.quadraticCurveTo(25, -225, 50, -228); ctx.stroke();
  } else if (o.hair === 'curl') {
    ctx.beginPath(); ctx.moveTo(0, -180); ctx.bezierCurveTo(0, -240, 60, -240, 50, -205); ctx.bezierCurveTo(42, -180, 15, -195, 25, -212); ctx.stroke();
  }
  // blush
  ctx.fillStyle = 'rgba(255,90,90,.35)';
  ctx.beginPath(); ctx.ellipse(-100, 30, 26, 14, 0, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(100, 30, 26, 14, 0, 0, Math.PI*2); ctx.fill();
  // eyes
  const mood = o.mood || 'happy';
  const blink = (t % 3.1) < 0.12 && mood !== 'sleep';
  const eyeR = mood === 'shocked' ? 58 : 46;
  const px = (o.look || [0, 0])[0], py = (o.look || [0, 0])[1];
  for (const ex of [-58, 58]) {
    ctx.save(); ctx.translate(ex, -40);
    if (mood === 'sleep' || blink) {
      ctx.strokeStyle = INK; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(0, 0, 30, 0.15*Math.PI, 0.85*Math.PI); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(0, 0, eyeR, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      const pr = mood === 'shocked' ? 12 : (mood === 'zombie' ? 10 : 20);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(px * 16, py * 16, pr, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px * 16 + 7, py * 16 - 7, pr * .3, 0, Math.PI*2); ctx.fill();
      // heavy lids
      if (mood === 'tired' || mood === 'zombie' || mood === 'smug') {
        const lid = mood === 'smug' ? 0.45 : (mood === 'zombie' ? 0.6 : 0.5);
        ctx.fillStyle = BODY;
        ctx.beginPath(); ctx.rect(-eyeR - 6, -eyeR - 6, eyeR * 2 + 12, (eyeR * 2 + 6) * lid); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(-eyeR, -eyeR - 6 + (eyeR*2+6)*lid); ctx.lineTo(eyeR, -eyeR - 6 + (eyeR*2+6)*lid); ctx.stroke();
      }
    }
    // eye bags
    if (o.bags) {
      ctx.strokeStyle = 'rgba(90,40,120,' + o.bags + ')'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 18, 44, 0.2*Math.PI, 0.8*Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 30, 40, 0.25*Math.PI, 0.75*Math.PI); ctx.stroke();
    }
    ctx.restore();
  }
  if (o.glasses) {
    ctx.strokeStyle = INK; ctx.lineWidth = 8;
    for (const ex of [-58, 58]) { ctx.beginPath(); ctx.arc(ex, -40, 60, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-2, -45); ctx.lineTo(2, -45); ctx.stroke();
  }
  if (o.sweat) {
    ctx.fillStyle = '#8fd3ff'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(140, -150); ctx.quadraticCurveTo(115, -105, 140, -95); ctx.quadraticCurveTo(165, -105, 140, -150); ctx.fill(); ctx.stroke();
  }
  // mouth
  ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.fillStyle = '#6b1f2a';
  ctx.beginPath();
  if (mood === 'happy') { ctx.arc(0, 45, 48, 0.12*Math.PI, 0.88*Math.PI); ctx.stroke(); }
  else if (mood === 'smug') { ctx.moveTo(-40, 60); ctx.quadraticCurveTo(10, 80, 50, 45); ctx.stroke(); }
  else if (mood === 'shocked') { ctx.ellipse(0, 75, 30, 42, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke(); }
  else if (mood === 'sleep') { ctx.ellipse(0, 70, 14, 10, 0, 0, Math.PI*2); ctx.stroke(); }
  else if (mood === 'zombie') { ctx.moveTo(-40, 75); ctx.lineTo(-15, 65); ctx.lineTo(10, 78); ctx.lineTo(40, 66); ctx.stroke(); }
  else { ctx.moveTo(-35, 70); ctx.lineTo(35, 70); ctx.stroke(); }
  ctx.restore();
}

