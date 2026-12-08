/* PHOTOGRAPHS GO BEFORE VIDEO (build 649). TK146, 19.11.2026: two clips of
   47 MB and 41.7 MB (over what an Apps Script request carries) were refused,
   the refusal ended the record's turn, and three small photographs queued
   behind them never went for 17 days. putAll() now sends every photograph
   before any clip, so a clip that cannot go costs only itself.
   Run: node tests/videolast.cjs   (needs tests/ed-srv.cjs on 8093) */
const { chromium } = require(require('./pw.cjs'));
const URL = `http://127.0.0.1:${Number(process.argv[2] || 8093)}/mobile/index.html`;
const fails = [];
const ok = (c, n, d) => { console.log((c ? '  PASS  ' : '  FAIL  ') + n + (d !== undefined ? '   ' + d : '')); if (!c) fails.push(n); };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'load' });
  await p.waitForFunction(() => typeof putAll === 'function', null, { timeout: 20000 });
  const r = await p.evaluate(async (url) => {
    setBatchCap(url, false);               // one file per request, no probe
    const tried = [];
    window.putOne = async (d, name) => {
      tried.push(name);
      if (/\.mp4$/.test(name)) throw new Error('request too large');
    };
    const mk = (n, t, sz) => ({ name: n, blob: { size: sz, type: t }, type: t, aid: n });
    const files = [mk('a.mp4', 'video/mp4', 47e6), mk('b_1.jpg', 'image/jpeg', 3e5), mk('c.mov', '', 4e7), mk('b_2.jpg', 'image/jpeg', 3e5), mk('b_3.jpg', 'image/jpeg', 3e5)];
    const sent = { 'sidecar.json': 1 };
    let threw = null;
    try { await putAll({ id: 'gas', url, folder: '' }, files, { equip: 'TK146', date: '2026-11-19', type: 'LUBE', dev: 'DRTR86' }, sent); }
    catch (e) { threw = e.message; }
    return { tried, threw, sent: Object.keys(sent).sort() };
  }, URL);
  console.log(JSON.stringify(r));
  ok(r.tried.slice(0, 3).every(n => /\.jpg$/.test(n)), 'every photograph is tried before a clip', r.tried.join(','));
  ok(['b_1.jpg', 'b_2.jpg', 'b_3.jpg'].every(n => r.sent.includes(n)), 'the photographs landed although the clip failed');
  ok(!!r.threw, 'the clip still fails the turn (it is not marked sent)', r.threw);
  ok(!r.sent.includes('a.mp4'), 'a refused clip is never marked sent');
  ok(!errs.length, 'no page errors', errs.join('|'));
  await b.close();
  if (fails.length) { console.log('FAILED', fails.length); process.exit(1); }
  console.log('all passed');
})().catch(e => { console.error(e); process.exit(1); });
