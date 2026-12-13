/* CM_MISS_V2 (build 652): the reasons panel on Plan vs Actual reads EVERY reason on record.
   - a deferral with no end date made long before the plan date still explains the miss (it used to print "No reason recorded");
   - free words that say what a listed reason says are counted under it, spellings of one text are one row;
   - a deferral that has ended (pm date reached, cleared) does not explain a later order.
   Run: node tests/missreason.cjs   (spawns tests/mock.cjs on 8492) */
const { chromium } = require(require('./pw.cjs'));
const fs = require('fs'), http = require('http'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..'), MP = 8492;
let fails = 0; const ok = (n, c, d) => { console.log(`  ${c ? 'PASS' : 'FAIL'}  ${n}${d !== undefined ? '   ' + d : ''}`); if (!c) fails++; };
const mock = spawn(process.execPath, [path.join(__dirname, 'mock.cjs'), String(MP)], { stdio: 'ignore' }); process.on('exit', () => { try { mock.kill(); } catch (e) {} });
const T = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (u.startsWith('/exec')) { const pr = http.request({ host: '127.0.0.1', port: MP, path: q.url, method: q.method, headers: q.headers }, x => { r.writeHead(x.statusCode, x.headers); x.pipe(r); }); pr.on('error', () => { r.writeHead(502); r.end(); }); return q.pipe(pr); }
  let p = path.join(ROOT, u); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
(async () => {
  await new Promise(r => setTimeout(r, 1500)); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const B = `http://127.0.0.1:${srv.address().port}`;
  const b = await chromium.launch();
  for (const file of ['dashboard', 'dashboard-next']) {
    console.log(`\n== ${file}`);
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(u => { localStorage.setItem('cm_drive_url', u); localStorage.setItem('cm_drive_cursor', '0'); localStorage.setItem('cm_swap_off', '1'); localStorage.setItem('cm_dash_window', '0'); localStorage.setItem('cm_dash_lang', 'en'); }, B + '/exec');
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`${B}/${file}/index.html`);
    await p.waitForFunction(() => typeof RECS !== 'undefined' && RECS.length > 20, null, { timeout: 60000 });
    await p.evaluate(() => { const o = document.getElementById('dataOv'); if (o) o.classList.add('hidden'); });

    const R = await p.evaluate(() => {
      showTab('planact', true);
      const t0 = DUE.today(), d0 = new Date(t0 + 'T00:00:00Z'); d0.setUTCDate(d0.getUTCDate() - 30); const from = d0.toISOString().slice(0, 10);
      const miss = paRows().filter(x => x.info && x.info.types && x.info.types.length && !x.heldOff && x.w && x.w.planStart && String(x.w.planStart) >= from && String(x.w.planStart) <= t0 && x.status !== 'ontime' && x.status !== 'early' && x.status !== 'late');
      if (miss.length < 1) return { skip: true };
      const key = r => r.info.types[0] + '|' + String(r.w.equip).toUpperCase();
      const planted = [];
      const plant = (r, d) => { const k = key(r); planted.push(k); deferrals[k] = Object.assign({ u: String(r.w.equip).toUpperCase(), t: r.info.types[0], until: null, pm: null, by: 'test', cleared: 0 }, d); };
      const base = CMFlow.missStats(); const n0 = (base.by.none || { n: 0 }).n;
      const old = new Date(Date.now() - 200 * 864e5).toISOString();
      const r1 = miss[0];
      plant(r1, { why: 'Не подлежит инспекции.', whyKey: '', at: old });
      const a = CMFlow.missStats(), c1 = Object.keys(a.by).filter(k => /^noscope$/.test(k)).length;
      const gone = ((a.by.none || { n: 0 }).n) <= n0;
      /* a different spelling of the same words lands in the same row */
      let two = null;
      if (miss.length > 1 && key(miss[1]) !== key(r1)) {
        plant(miss[1], { why: 'не подлежит к инспекции', whyKey: '', at: old });
        const b = CMFlow.missStats(); two = b.by.noscope && b.by.noscope.n;
      }
      /* an odd free text is its own row, spelled once */
      const rows = miss.filter(r => planted.indexOf(key(r)) < 0);
      let odd = null;
      if (rows.length) { plant(rows[0], { why: 'Wheel  Loader, parked!', whyKey: '', at: old }); if (rows[1] && planted.indexOf(key(rows[1])) < 0) plant(rows[1], { why: 'wheel loader parked', whyKey: '', at: old });
        const c = CMFlow.missStats(); odd = Object.keys(c.by).filter(k => /^txt:wheel/.test(k)).map(k => c.by[k].n); }
      /* an ended deferral explains nothing */
      const endAt = deferrals[key(r1)]; endAt.pm = r1.w.planStart; const e = CMFlow.missStats(); const noneNow = () => { const m = CMFlow.missStats(); return m.by.none ? m.by.none.n : 0; }; const ended = (e.by.none ? e.by.none.n : 0) === n0 - (planted.length - 1);
      endAt.pm = null; endAt.cleared = 1; const e2 = CMFlow.missStats(); const cleared = (e2.by.none ? e2.by.none.n : 0) === n0 - (planted.length - 1);
      planted.forEach(k => delete deferrals[k]);
      return { skip: false, c1, gone, two, odd, ended, cleared, n0 };
    });
    ok('an old open-ended deferral still gives the reason (not "No reason recorded")', R.skip || (R.c1 === 1 && R.gone), JSON.stringify(R));
    ok('  two spellings of one listed reason are one row', R.skip || R.two === null || R.two >= 2, JSON.stringify(R));
    ok('  two spellings of one odd text are one row', R.skip || R.odd === null || (R.odd.length === 1), JSON.stringify(R.odd));
    const W = await p.evaluate(() => { const t = {
      'не актуально': 'obsolete', 'Не актуально.выполнено': 'obsolete', 'Меняется масло': 'oilchg', 'Меняют масло на ТО': 'oilchg',
      'Проинспектирована 15.09.26': 'done', 'Нет в графики': 'notsched', 'Не подлежит инспекции.': 'noscope', 'Выполнили ТО в ночь': 'pmnight' };
      const bad = []; for (const k in t) { const r = CMFlow.whyNorm({ why: k, whyKey: '' }); if (r.k !== t[k]) bad.push(k + ' -> ' + r.k); }
      return { bad, ru: CMFlow.whyNorm({ why: '', whyKey: 'oilchg' }).label }; });
    ok('  the four new reasons are read out of the free words people typed', W.bad.length === 0, JSON.stringify(W.bad));
    ok('  an ended or cleared deferral explains nothing', R.skip || (R.ended && R.cleared), JSON.stringify(R));
    const V = await p.evaluate(() => {
      const U = (typeof ASSETS !== 'undefined' ? ASSETS : []).map(a => String(a.n).toUpperCase()).find(u => typeof cmUnitOK !== 'function' || cmUnitOK(u)) || 'TK146';
      deferrals['MP|' + U] = { at: '2026-12-01T10:00:00Z', why: 'Нет транспорта до места работ', cleared: 0 };
      deferrals['FC|' + U] = { at: '2026-12-02T10:00:00Z', why: 'нет транспорта до места работ.', cleared: 0 };
      const el = document.createElement('div'); document.body.appendChild(el);
      CMFlow.renderMiss(el);
      const rows = [...el.querySelectorAll('#cmAllWhy tbody tr')].map(r => r.innerText);
      const label = (el.querySelector('.hint') || {}).textContent || '';
      const fc = document.getElementById('fClass'); const asset = ASSET_BY[U]; let hid = null;
      if (fc && asset && asset.cls) { fc.value = asset.cls; const o = document.createElement('div'); document.body.appendChild(o); CMFlow.renderMiss(o); const same = /транспорта/i.test(o.textContent); const other = [...fc.options].map(x => x.value).find(v => v && v !== asset.cls); fc.value = other || asset.cls; const o2 = document.createElement('div'); document.body.appendChild(o2); CMFlow.renderMiss(o2); hid = { same, other: !!other, gone: !/транспорта/i.test(o2.textContent) }; fc.value = ''; }
      delete deferrals['MP|' + U]; delete deferrals['FC|' + U]; 
      return { rows: rows.filter(t => /транспорта/i.test(t)), label, hid };
    });
    ok('every reason on record: two spellings are one row of 2 machine rounds', V.rows.length === 1 && /\b2\b/.test(V.rows[0]), JSON.stringify(V.rows));
    ok('the panel says what it shows, and follows the class filter', /Showing|Показано/.test(V.label) && (!V.hid || (V.hid.same && (!V.hid.other || V.hid.gone))), JSON.stringify(V));
    ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | ') || 'none');
    await ctx.close();
  }
  await b.close(); srv.close();
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('FAIL harness:', e.message); process.exit(1); });
