/* A CLIP THE UPLOAD CANNOT CARRY IS REFUSED AT THE MACHINE (build 650, TK146).
   Two clips of 41.7 and 47.0 MB sat in a LUBE round for 17 days: Apps Script takes
   about 50 MB a request and base64 adds a third. Run: node tests/videobig.cjs */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(require('./pw.cjs'));
const ROOT = path.join(__dirname, '..'), PORT = Number(process.argv[2] || 8498);
const fails = [];
const ok = (n, c, d) => { console.log((c ? '  PASS  ' : '  FAIL  ') + n + (d !== undefined ? '   ' + d : '')); if (!c) fails.push(n); };
const srv = http.createServer((q, s) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end('x'); }
  s.end(fs.readFileSync(p));
});
(async () => {
  await new Promise(r => srv.listen(PORT, r));
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('up_dests', '[]'));
  await p.goto(`http://127.0.0.1:${PORT}/mobile/index.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof acceptVideo === 'function', null, { timeout: 30000 });
  await p.evaluate(() => { const s = document.getElementById('typeSel'); s.value = 'MP'; s.dispatchEvent(new Event('change')); });
  await p.waitForTimeout(200);
  await p.evaluate(() => selectEquip('TK151'));
  await p.waitForTimeout(400);
  const key = await p.evaluate(() => document.querySelector('#posnav [data-pos]').dataset.pos);
  const r = await p.evaluate(async (key) => {
    pickComponent(key);
    delete (draft.positions[key] || {}).video;
    const big = new File([new Uint8Array(VIDEO_MAX_BYTES + 1)], 'big.mp4', { type: 'video/mp4' });
    const took = await acceptVideo(big, key);
    const out = { took, has: !!(draft.positions[key] || {}).video, title: document.getElementById('dlgTitle').textContent, msg: document.getElementById('dlgMsg').textContent, open: document.getElementById('dlg').open };
    document.getElementById('dlg').close && document.getElementById('dlg').close();
    const small = new File([new Uint8Array(64)], 'ok.mp4', { type: 'video/mp4' });
    out.smallTook = await acceptVideo(small, key); out.smallHas = !!draft.positions[key].video;
    return out;
  }, key);
  ok('an over-size clip is refused', r.took === false && !r.has, JSON.stringify(r));
  ok('  and said aloud with its size', r.open && /3[0-9] MB/.test(r.msg), r.msg);
  ok('an ordinary clip is still taken', r.smallTook === true && r.smallHas);
  ok('no page errors', errs.length === 0, errs.join('|'));
  await b.close(); srv.close();
  console.log(fails.length ? '\nFAILED: ' + fails.length : '\nall passed');
  process.exit(fails.length ? 1 : 0);
})();
