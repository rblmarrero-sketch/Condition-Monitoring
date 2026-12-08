/* "STOP WAITING" ON AN ATTACHMENT GAP (build 651). A phone claimed photographs
   that will never arrive (TK146 LUBE 19.11: clips the upload could not carry).
   The office can withdraw the claim from Data & Sync: the correction lowers the
   claimed count to what is there, so the row leaves the gap table. A failed
   save puts it back. Run: node tests/gapwaive.cjs  (needs tests/ed-srv.cjs on 8093) */
const { chromium } = require(require("./pw.cjs"));
const BUNDLED = require("./bundled.cjs");
let fail = 0;
const ok = (c, w, d) => { if (!c) { fail++; console.log("  FAIL  " + w + (d !== undefined ? "   " + d : "")); } else console.log("  PASS  " + w + (d !== undefined ? "   " + d : "")); return c; };
(async () => {
  const b = await chromium.launch();
  for (const page of ["dashboard", "dashboard-next"]) {
    console.log("── " + page);
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    p.on("dialog", d => d.accept());
    await p.goto(`http://127.0.0.1:8093/${page}/index.html`, { waitUntil: "load" });
    await p.waitForTimeout(1800);
    await p.evaluate(BUNDLED + "()");
    await p.waitForTimeout(600);
    const t = await p.evaluate(() => {
      const rec = RECS.find(r => r.type === "MP" && (r.items || []).some(i => !i.general && i.key));
      const it = rec.items.find(i => !i.general && i.key);
      rec.items.forEach(x => { if (x !== it) { ['photos','photo','video','attachments','media'].forEach(f => delete x[f]); x.att = []; } });
      ['photo','video','attachments','media'].forEach(f => delete it[f]); it.photos = 3; it.att = [];
      rec.src = "folder";
      window.__folder = new Set(["_other.jpg"]);
      CMDrive.hasName = n => window.__folder.has(n);
      CMDrive.names = () => [...window.__folder];
      CMDrive.configured = () => true;
      window.__saved = [];
      window.__failNext = false;
      CMDrive.saveEdit = d => { window.__saved.push(d); return window.__failNext ? Promise.reject(new Error("boom")) : Promise.resolve({ ok: true }); };
      try { localStorage.setItem("cm_dash_who", "R. Marrero"); } catch (e) {}
      assignEpoch++; rebuild();
      return { rk: ekOf(rec), ik: it.key, equip: rec.equip, date: rec.date };
    });
    const rows = () => p.evaluate(({ equip, date }) => { showTab("sync", true); renderSync();
      return [...document.querySelectorAll("#syGapTbl tbody tr")].filter(tr => tr.innerText.indexOf(equip) >= 0 && tr.innerText.indexOf(date) >= 0).length; }, t);
    ok(await rows() === 1, "the gap table lists the round with three missing photographs");
    // failure first: rolled back
    await p.evaluate(() => { window.__failNext = true; });
    await p.evaluate(({ rk }) => document.querySelector(`[data-gapwv="${rk}"]`).click(), t);
    await p.waitForTimeout(500);
    ok(await rows() === 1, "a refused save puts the row back");
    await p.evaluate(() => { window.__failNext = false; });
    await p.evaluate(({ rk }) => document.querySelector(`[data-gapwv="${rk}"]`).click(), t);
    await p.waitForTimeout(500);
    ok(await rows() === 0, "Stop waiting removes the row");
    const d = await p.evaluate(() => window.__saved[window.__saved.length - 1]);
    ok(d && d.by === "R. Marrero" && d.items[t.ik] && d.items[t.ik].photos === 0, "the correction names who and lowers the claim to 0", JSON.stringify(d && d.items));
    ok(errs.length === 0, "no page errors", errs.join(" | ") || "none");
    await p.close();
  }
  console.log(fail ? `\nFAILED ${fail}` : "\nall passed");
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL harness: " + (e && e.stack || e)); process.exit(1); });
