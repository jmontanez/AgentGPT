// Usage: node render.js <episode-dir> <seconds> [fps]
// Renders <dir>/scene.html frame by frame and muxes <dir>/mix.mp3 (or voiceover.mp3) into <dir>/final.mp4
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
(async () => {
  const dir = path.resolve(process.argv[2]); const secs = +process.argv[3]; const fps = +(process.argv[4] || 30);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + dir + '/scene.html');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-i', fs.existsSync(dir + '/mix.mp3') ? dir + '/mix.mp3' : dir + '/voiceover.mp3', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '20',
    '-c:a', 'aac', '-b:a', '192k', '-t', String(secs), '-movflags', '+faststart', dir + '/final.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(secs * fps);
  for (let i = 0; i < n; i++) {
    const b64 = await page.evaluate(t => { window.draw(t); return document.getElementById('c').toDataURL('image/jpeg', 0.92).split(',')[1]; }, i / fps);
    if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await browser.close();
  console.log('done', n, 'frames');
})();
