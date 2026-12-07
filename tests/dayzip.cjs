/* CM_DAYZIP_V1 (Rickie 07.12.2026 "a button to mass download what marked checked, so it's ready to attach").
   Reports -> Day summary -> "Download reports (PDF)": one PDF per ticked round, made by the same engine as the
   PDF report, saved as ONE ZIP (default) or as separate files. Both office pages, English and Russian.
   Checks: the button is there and says its words; a ZIP downloads, is a valid archive (stored entries, CRC
   matches), holds one real PDF per ticked round and none for an unticked one; unticking "One ZIP file" gives
   separate PDFs; a round that cannot be made is named and the rest still come.
   Run: node tests/dayzip.cjs [port]   (needs tests/ed-srv.cjs on the port) */
const { chromium } = require(require('./pw.cjs'));
const BUNDLED = require('./bundled.cjs');
const zlib = require('zlib');
const PORT = Number(process.argv[2] || 8093);
const fails = [];
const ok = (c, n, d) => { console.log((c ? '  PASS  ' : '  FAIL  ') + n + (d !== undefined ? '   ' + d : '')); if (!c) fails.push(n); };
const SEED = `(function(){ window.CMDash.importRecords([
  { equip:"TK150", date:"2026-11-02", type:"MP", cls:"HT", by:"Rayanov", items:[
    { key:"4E", label:"Left Rear Final Drive", grade:4, defect:"Metal particles", comment:"Heavy flakes on plug" },
    { key:"4F", label:"Right Rear Final Drive", grade:1 } ] },
  { equip:"EX016", date:"2026-11-02", type:"INSP", cls:"EXC", by:"Ospanov", items:[
    { key:"DRS.ENG", label:"Engine", grade:3, comment:"Oil leak at the head gasket" } ] },
  { equip:"DZ011", date:"2026-11-02", type:"FC", cls:"DOZ", by:"Rayanov", items:[
    { key:"ENG", label:"Engine oil filter", grade:2, comment:"Watch" } ] } ]); return {}; })()`;
function readZip(buf) {
  const out = []; let end = -1;
  for (let i = buf.length - 22; i >= 0; i--) if (buf.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  if (end < 0) return null;
  const n = buf.readUInt16LE(end + 10); let p = buf.readUInt32LE(end + 16);
  for (let k = 0; k < n; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) return null;
    const method = buf.readUInt16LE(p + 10), crc = buf.readUInt32LE(p + 16), csz = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nl).toString('utf8');
    const ln = buf.readUInt16LE(lo + 26), le = buf.readUInt16LE(lo + 28), ds = lo + 30 + ln + le;
    const data = buf.slice(ds, ds + csz);
    out.push({ name, method, data, crcOk: (zlib.crc32 ? zlib.crc32(data) : crc) === crc });
    p += 46 + nl + el + cl;
  }
  return out;
}
async function run(b, path, lng) {
  const tag = path.split('/')[0] + ' ' + lng; console.log('\n' + tag);
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(l => { localStorage.setItem('cm_dash_lang', l); localStorage.setItem('askpi_lang', l); localStorage.removeItem('cm_daymail_zip'); }, lng);
  await p.goto(`http://127.0.0.1:${PORT}/${path}`, { waitUntil: 'load' }); await p.waitForTimeout(1600);
  await p.evaluate(BUNDLED + '()'); await p.evaluate(SEED); await p.waitForTimeout(200);
  await p.evaluate(() => showTab('reports')); await p.waitForTimeout(400);
  await p.evaluate(() => { CMDaySum.state.from = CMDaySum.state.to = '2026-11-02'; CMDaySum.state.pinned = 1; CMDaySum.state.off = {}; CMDaySum.draw(); });
  await p.waitForTimeout(300);
  const btn = await p.evaluate(() => { const b = document.getElementById('dsZip'); return b ? { t: b.textContent.trim(), dis: b.disabled, one: document.getElementById('dsZipOne').checked } : null; });
  ok(!!btn && !btn.dis, 'the button is there and live', JSON.stringify(btn));
  ok(btn && (lng === 'ru' ? /Скачать отчёты/.test(btn.t) : /Download reports/.test(btn.t)), 'it says its words in the page language', btn && btn.t);
  ok(btn && btn.one, 'One ZIP file is on by default');
  await p.evaluate(() => { const s = document.getElementById('rPhotos'); if (s) s.value = '0'; });
  /* untick one round: the DZ011 report must not be made */
  await p.evaluate(() => { const c = [...document.querySelectorAll('[data-dsk]')].find(x => /DZ011/.test(x.dataset.dsk)); c.click(); });
  await p.waitForTimeout(200);
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 240000 }), p.click('#dsZip')]);
  const sf = await dl.path(); const buf = require('fs').readFileSync(sf);
  ok(/^CM_reports_2026-11-02\.zip$/.test(dl.suggestedFilename()), 'the ZIP is named by the day', dl.suggestedFilename());
  const z = readZip(buf);
  ok(!!z, 'a valid ZIP archive');
  ok(z && z.length === 2, 'one PDF per ticked round, none for the unticked one', z && z.map(x => x.name).join(' '));
  ok(z && z.every(x => x.method === 0 && x.crcOk), 'stored entries, CRC matches');
  ok(z && z.every(x => x.data.slice(0, 5).toString() === '%PDF-'), 'every entry is a real PDF', z && z.map(x => x.data.length).join(','));
  ok(z && z.some(x => /TK150_2026-11-02_MP/.test(x.name)) && z.some(x => /EX016_2026-11-02_INSP/.test(x.name)) && !z.some(x => /DZ011/.test(x.name)), 'named by machine, day and round');
  const msg = await p.evaluate(() => document.getElementById('dsMsg').textContent);
  ok(/2/.test(msg) && /\.zip/.test(msg), 'it says how many came and the file name', msg);
  const live = await p.evaluate(() => !document.getElementById('dsZip').disabled);
  ok(live, 'the button is live again afterwards');
  /* separate files */
  await p.click('#dsZipOne'); await p.waitForTimeout(100);
  const got = []; p.on('download', d => got.push(d.suggestedFilename()));
  await p.click('#dsZip');
  await p.waitForFunction(() => /\\d/.test(document.getElementById('dsMsg').textContent) && !document.getElementById('dsZip').disabled, null, { timeout: 240000 }).catch(() => {});
  await p.waitForTimeout(1500);
  ok(got.length === 2 && got.every(n => /\.pdf$/.test(n)), 'without the ZIP: separate PDFs', got.join(' '));
  /* a round that cannot be made is named, the rest still come */
  await p.click('#dsZipOne'); await p.waitForTimeout(100);
  await p.evaluate(() => { const g = window.CMReport.generate; window.CMReport.generate = function (s, t, o, f) { if (/EX016/.test(t)) throw new Error('boom'); return g.apply(this, arguments); }; });
  const [dl2] = await Promise.all([p.waitForEvent('download', { timeout: 240000 }), p.click('#dsZip')]);
  const z2 = readZip(require('fs').readFileSync(await dl2.path()));
  ok(z2 && z2.length === 1 && /TK150/.test(z2[0].name), 'one failure does not stop the rest', z2 && z2.map(x => x.name).join(' '));
  const msg2 = await p.evaluate(() => document.getElementById('dsMsg').textContent);
  ok(/EX016/.test(msg2), 'the failed round is named', msg2);
  ok(!errs.length, 'no page errors', errs.join(' | '));
  await p.close();
}
(async () => {
  const b = await chromium.launch();
  for (const path of (process.env.P||'dashboard/index.html,dashboard-next/index.html').split(',')) for (const l of (process.env.L||'en,ru').split(',')) await run(b, path, l);
  await b.close();
  console.log(fails.length ? '\nFAILED ' + fails.length + ': ' + fails.join(' | ') : '\nall passed'); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('FAIL harness: ' + e.message); process.exit(1); });
