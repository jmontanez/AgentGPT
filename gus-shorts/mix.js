// Usage: node mix.js <episode-dir>
// Reads <dir>/timeline.json and builds:
//   <dir>/mix.mp3   voices + sound effects + ambience + music (ducked under speech)
//   <dir>/lip.js    window.TL (the timeline) and window.LIP (mouth-open values per speaker, 30 per second)
// Voice clips are <dir>/audio/<id>.wav (silence already trimmed). Sound effects are synthesized with ffmpeg.
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const SR = 44100, FPS = 30;
const dir = path.resolve(process.argv[2]);
const TL = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
const N = Math.ceil(TL.duration * SR);

function decode(file) {
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
}

// ---------- sound effects: [seconds, aevalsrc expression, extra filter] ----------
const SFX = {
  tick:    [0.06, '0.5*(2*random(0)-1)*exp(-200*t)', 'highpass=f=2000'],
  harp:    [1.0,  '0.35*sin(2*PI*mod(t,1/12)*330*pow(2,floor(t*12)/6))*exp(-20*mod(t,1/12))*(1-t)'],
  bell:    [0.9,  '0.13*(sin(2*PI*2400*t)+0.6*sin(2*PI*3100*t)+0.4*sin(2*PI*4200*t))*exp(-6*t)*(1+0.6*sin(2*PI*18*t))'],
  ding:    [1.3,  '0.3*sin(2*PI*1760*t)*exp(-4*t)+0.15*sin(2*PI*3520*t)*exp(-6*t)'],
  clunk:   [0.25, '0.55*sin(2*PI*170*t)*exp(-28*t)+0.3*(2*random(0)-1)*exp(-60*t)'],
  scratch: [0.55, '0.35*(2*random(0)-1)*abs(sin(2*PI*t*(30-30*t)))+0.35*sin(2*PI*(1100*t-1300*t*t))', 'bandpass=f=1400:w=2500'],
  whoosh:  [0.45, '0.8*(2*random(0)-1)*sin(PI*t/0.45)', 'lowpass=f=1100'],
  gulp:    [0.3,  '0.5*sin(2*PI*(520*t-520*t*t))*sin(PI*t/0.3)'],
  boing:   [0.8,  '0.4*sin(2*PI*280*t+7*sin(2*PI*11*t))*exp(-3*t)'],
  splash:  [0.7,  '0.8*(2*random(0)-1)*exp(-6*t)', 'lowpass=f=2600'],
  ghost:   [1.7,  '0.22*sin(2*PI*(330*t+140*t*t)+3*sin(2*PI*6*t))*sin(PI*t/1.7)'],
  bonk:    [0.4,  '0.7*sin(2*PI*520*(1-exp(-12*t))/12)*exp(-9*t)+0.25*(2*random(0)-1)*exp(-80*t)'],
  gasp:    [1.3,  '0.12*(sin(2*PI*196*t)+sin(2*PI*247*t)+sin(2*PI*294*t)+0.5*(2*random(0)-1))*sin(PI*t/1.3)*(1+0.3*sin(2*PI*5*t))', 'lowpass=f=900'],
  slap:    [0.15, '0.9*(2*random(0)-1)*exp(-40*t)', 'lowpass=f=3000'],
  rewind:  [0.8,  '0.3*sin(2*PI*(2200*t-1200*t*t))*(0.5+0.5*sin(2*PI*28*t))'],
  buzz:    [1.2,  '0.45*sin(2*PI*150*t)*gt(sin(2*PI*1.7*t),-0.3)*(0.7+0.3*sin(2*PI*40*t))'],
  ring:    [1.6,  '0.18*(sin(2*PI*440*t)+sin(2*PI*480*t))*lt(mod(t,0.8),0.4)*lt(t,1.2)'],
  click:   [0.08, '0.8*(2*random(0)-1)*exp(-90*t)', 'highpass=f=800'],
  pop:     [0.12, '0.5*sin(2*PI*(400*t+3000*t*t))*exp(-25*t)'],
  kaching: [0.9,  '0.5*(2*random(0)-1)*exp(-50*t)*lt(t,0.08)+0.2*(sin(2*PI*2093*t)+sin(2*PI*2637*t)+0.6*sin(2*PI*3136*t))*exp(-4*(t-0.08))*gt(t,0.08)'],
};
const AMB = {
  crickets: ['0.05*sin(2*PI*4400*t)*gt(sin(2*PI*35*t),0)*lt(mod(t,1.3),0.3)+0.04*sin(2*PI*4900*t)*gt(sin(2*PI*40*t),0)*lt(mod(t+0.6,1.7),0.25)'],
  crowd:    ['0.5*(2*random(0)-1)*(0.6+0.4*sin(2*PI*0.7*t)*sin(2*PI*1.9*t))', 'lowpass=f=450,lowpass=f=450,volume=0.35'],
  shower:   ['0.5*(2*random(0)-1)', 'highpass=f=1200,lowpass=f=6000,volume=0.18'],
  street:   ['0.5*(2*random(0)-1)*(0.7+0.3*sin(2*PI*0.3*t))', 'lowpass=f=700,volume=0.3'],
};
const sfxDir = path.join(dir, 'audio', 'sfx'); fs.mkdirSync(sfxDir, { recursive: true });
function synth(name, secs, expr, filt) {
  const f = path.join(sfxDir, name + '.wav');
  if (!fs.existsSync(f)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `aevalsrc='${expr}':s=${SR}:d=${secs}`,
    ...(filt ? ['-af', filt] : []), '-ac', '1', f]);
  return decode(f);
}

const voice = new Float32Array(N), fx = new Float32Array(N), amb = new Float32Array(N), music = new Float32Array(N);
function place(dst, src, at, gain = 1, len = src.length, fade = 0) {
  const o = Math.round(at * SR), fl = Math.round(fade * SR);
  for (let i = 0; i < len && o + i < N; i++) {
    let g = gain; if (fl && i > len - fl) g *= (len - i) / fl;
    if (o + i >= 0) dst[o + i] += src[i] * g;
  }
}

// voices, and the mouth envelope for each speaker
const frames = Math.ceil(TL.duration * FPS), LIP = {};
for (const c of TL.clips) {
  const a = decode(path.join(dir, 'audio', c.id + '.wav'));
  const len = c.cut ? Math.min(a.length, Math.round(c.cut * SR)) : a.length;
  place(voice, a, c.at, c.gain || 1, len, c.cut ? 0.06 : 0);
  c.dur = len / SR;
  // per-frame RMS, normalized to this clip's loud parts
  const hop = SR / FPS, rms = [];
  for (let f = 0; f * hop < len; f++) { let s = 0; const i0 = Math.round(f * hop); for (let i = i0; i < i0 + hop && i < len; i++) s += a[i] * a[i]; rms.push(Math.sqrt(s / hop)); }
  const ref = [...rms].sort((x, y) => x - y)[Math.floor(rms.length * 0.9)] || 1;
  const arr = LIP[c.who] || (LIP[c.who] = new Array(frames).fill(0));
  const f0 = Math.round(c.at * FPS);
  rms.forEach((v, k) => { const m = Math.max(0, Math.min(1, (v / ref - 0.15) / 0.85)); if (f0 + k < frames) arr[f0 + k] = Math.max(arr[f0 + k], +m.toFixed(2)); });
}

for (const s of TL.sfx) { const d = SFX[s.type]; place(fx, synth(s.type, d[0], d[1], d[2]), s.at, s.gain || 1); }
for (const a of TL.ambience || []) {
  const d = AMB[a.type], secs = a.to - a.from;
  const src = synth(`${a.type}_${secs.toFixed(2)}`, secs, d[0], d[1]);
  const fl = 0.3 * SR;
  for (let i = 0; i < src.length; i++) { const g = Math.min(1, i / fl, (src.length - i) / fl) * (a.vol ?? 1); const j = Math.round(a.from * SR) + i; if (j < N) amb[j] += src[i] * g; }
}

// music, ducked under speech and muted inside the "mute" windows
if (TL.music) {
  const m = decode(path.join(dir, TL.music.file));
  let env = 0, g = 1;
  const att = Math.exp(-1 / (0.02 * SR)), rel = Math.exp(-1 / (0.35 * SR)), gs = Math.exp(-1 / (0.06 * SR));
  for (let i = 0; i < N; i++) {
    const v = Math.abs(voice[i]); env = v > env ? att * env + (1 - att) * v : rel * env + (1 - rel) * v;
    const t = i / SR; const muted = (TL.music.mute || []).some(([a, b]) => t >= a && t < b);
    const target = muted ? 0 : 1 - Math.min(0.6, env * 6);
    g = gs * g + (1 - gs) * target;
    music[i] = (m[i % m.length] || 0) * TL.music.vol * g;
  }
  const fo = 1.5 * SR; for (let i = 0; i < fo; i++) music[N - 1 - i] *= i / fo;
}

const out = new Float32Array(N);
for (let i = 0; i < N; i++) { const x = voice[i] + fx[i] * 0.8 + amb[i] + music[i]; out[i] = Math.tanh(x * 1.1) / 1.1; }
const raw = path.join(dir, 'audio', 'mix.f32');
fs.writeFileSync(raw, Buffer.from(out.buffer));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', raw,
  '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', String(SR), '-c:a', 'libmp3lame', '-b:a', '192k', path.join(dir, 'mix.mp3')]);
fs.unlinkSync(raw);
fs.writeFileSync(path.join(dir, 'lip.js'), `window.TL=${JSON.stringify(TL)};\nwindow.LIP=${JSON.stringify(LIP)};\n`);
console.log('mix.mp3 + lip.js written,', TL.duration, 's');
