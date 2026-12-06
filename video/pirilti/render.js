// Headless renderer for this film (Node + Playwright), used instead of scripts/capture.py, whose Python driver never
// saw the page become ready in this container. Same contract: restart(), then step the fixed clock at FPS and grab
// the canvas right after each render.
//   node render.js stills 1080x1920 out/ 5 12.5 20          one PNG per film time
//   node render.js video  1080x1920 out/ FPS FROM TO         JPEG frames f_00000.jpg ... for ffmpeg
//   node render.js audio  1080x1920 out/ SECONDS             paper.wav + music.wav (the harness's offline stems)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const [mode, size, out, ...rest] = process.argv.slice(2);
const root = __dirname;
fs.mkdirSync(out, { recursive: true });
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0])), f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p;
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port, [W, Hh] = size.split('x').map(Number);
  const b = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: W, height: Hh } });
  pg.on('console', (m) => { const s = m.text(); if (m.type() !== 'log' && !/GPU stall|willReadFrequently|fromDrawing/.test(s)) console.log('page:', s.slice(0, 300)); });
  pg.on('pageerror', (e) => { console.log('PAGE ERROR', e.message); process.exitCode = 1; });
  await pg.goto(`http://localhost:${port}/index.html?capture&size=${size}`);
  await pg.waitForFunction(() => window.__papercraft && window.__papercraft.ready, null, { timeout: 600000, polling: 500 });
  const t0 = Date.now();
  const grab = (fps, type) => pg.evaluate(([fps, type]) => { __papercraft.step(1 / fps, 1); return document.querySelector('canvas').toDataURL(type, 0.95); }, [fps, type]);
  const save = (file, url) => fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
  if (mode === 'stills') {
    for (const T of rest.map(Number)) {
      await pg.evaluate(() => __papercraft.restart());
      const fps = 30, n = Math.round(T * fps);
      if (n > 1) await pg.evaluate(([n, fps]) => __papercraft.step((n - 1) / fps, fps), [n, fps]);
      save(path.join(out, `t${T.toFixed(1).padStart(5, '0')}.png`), await grab(fps, 'image/png'));
      console.log('still', T, ((Date.now() - t0) / 1000).toFixed(1) + 's');
    }
  } else if (mode === 'video') {
    const [fps, from, to] = rest.map(Number);
    await pg.evaluate(() => __papercraft.restart());
    const skip = Math.round(from * fps);
    if (skip) await pg.evaluate(([n, fps]) => __papercraft.step(n / fps, fps), [skip, fps]);
    const N = Math.round((to - from) * fps);
    for (let i = 0; i < N; i++) {
      save(path.join(out, `f_${String(skip + i).padStart(5, '0')}.jpg`), await grab(fps, 'image/jpeg'));
      if (i % 30 === 0) console.log('frame', skip + i, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
  } else if (mode === 'audio') {
    const sec = Number(rest[0]);
    await pg.evaluate(() => __papercraft.restart());
    await pg.evaluate((sec) => __papercraft.step(sec, 30), sec);
    const a = await pg.evaluate((sec) => __papercraft.renderAudio(sec), sec);
    if (a.paperWavB64) fs.writeFileSync(path.join(out, 'paper.wav'), Buffer.from(a.paperWavB64, 'base64'));
    if (a.musicWavB64) fs.writeFileSync(path.join(out, 'music.wav'), Buffer.from(a.musicWavB64, 'base64'));
    console.log('audio', a.flapCount, 'flaps');
  }
  await b.close(); srv.close();
})();
