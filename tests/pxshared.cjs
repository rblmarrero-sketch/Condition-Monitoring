/* THE SHARED PHOTO EDITOR'S SAVE HAS TO SURVIVE A RELOAD.
   /site/px-tools.js (PX_TOOLS_V1, served by the company site, not by this repo)
   opens the editor and hands onSave a rendered JPEG plus its own recipe. The
   first wiring called pxPut, a function neither dashboard has, behind a
   typeof guard: nothing was stored and every photograph went back to the
   original. A test that defines pxPut itself reports exactly the wrong answer
   (that happened), so this one stands in for the SITE'S editor only - a stub
   that opens, "draws", and calls onSave - and leaves every line of the page's
   own save, upload, store, reload and redisplay real.

   Run: node tests/pxshared.cjs [port] [dashboard|dashboard-next]
        (needs tests/ed-srv.cjs on 8093) */
const { chromium } = require(require("./pw.cjs"));
const BUNDLED = require("./bundled.cjs");
const PORT = Number(process.argv[2] || 8093);
const PAGES = process.argv[3] ? [process.argv[3]] : ["dashboard", "dashboard-next"];
let fail = 0;
const ok = (c, w, d) => { console.log((c ? "  PASS  " : "  FAIL  ") + w + (d !== undefined ? "   " + d : "")); if (!c) fail++; return c; };

/* The site's editor, reduced to its contract: open(cfg) remembers cfg, and the
   test presses "Save" by calling cfg.onSave with a picture the original is not. */
const STUB = `(function(){ if(window.PXTools) return;
  window.__opens=[];
  window.PXTools={version:'PX_TOOLS_V1', use:function(){return localStorage.getItem('px_tools')!=='old'},
    base:'/site/', lang:function(){return 'en'},
    open:function(c){ window.__opens.push({src:c.src,recipe:c.recipe,caption:c.caption}); window.__cfg=c; return Promise.resolve(null); }};
})();`;

(async () => {
  const b = await chromium.launch();
  for (const page of PAGES) {
    console.log("\n=== " + page + " ===");
    await fetch(`http://127.0.0.1:${PORT}/__seed`);        // each page starts from a folder with no edits
    const URL = `http://127.0.0.1:${PORT}/${page}/index.html`;
    /* Writes go to the local /exec (the real Apps Script logic over an in-memory
       Drive); an automated browser is refused any other host, by design. */
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(u => { try { localStorage.setItem("cm_drive_url", u); } catch (e) {} }, `http://127.0.0.1:${PORT}/exec`);
    const p = await ctx.newPage();
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    /* The page asks for the site's editor only under /cm/ or on the Firebase host, so on this server the stub is put in before the page runs, as the site's script would have. */
    await ctx.addInitScript(STUB);
    await p.goto(URL, { waitUntil: "load" }); await p.waitForTimeout(1800);
    await p.evaluate(BUNDLED + "()"); await p.waitForTimeout(600);
    await p.evaluate(() => { try { localStorage.setItem("cm_dash_who", "Test Editor"); localStorage.removeItem("px_tools"); } catch (e) {} });

    const openPhoto = () => p.evaluate(() => {
      for (const r of RECS) for (const i of (r.items || [])) {
        const m = mediaOf(i, r);
        if (m.length && m[0].kind !== "video") { showTab("equipment"); openPos(recKey(r), i.key); return { rk: recKey(r), ik: i.key, name: m[0].name }; }
      }
      return null; });
    const t0 = await openPhoto();
    if (!ok(!!t0, "the fixture has a photograph")) { await ctx.close(); continue; }
    await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector("#drwBody [data-i]").click()); await p.waitForTimeout(500);

    console.log("\n1. THE SHARED EDITOR OPENS ON THE ORIGINAL");
    await p.waitForFunction(() => typeof pxOrigSrc === "string" && pxOrigSrc && lbCtx, null, { timeout: 8000 });
    await p.evaluate(() => pxOpenPanel()); await p.waitForTimeout(300);
    const o1 = await p.evaluate(() => ({ n: window.__opens.length, o: window.__opens[0], panel: !document.getElementById("pxPanel").classList.contains("hidden"), orig: pxOrigSrc }));
    ok(o1.n === 1 && !o1.panel, "PXTools.open ran and the page's own panel stayed shut");
    ok(o1.o && o1.o.src === o1.orig && o1.o.recipe === null, "  it was given the ORIGINAL and no recipe", JSON.stringify({ src: o1.o && o1.o.src && o1.o.src.slice(0, 40), orig: o1.orig && o1.orig.slice(0, 40), recipe: o1.o && o1.o.recipe }));

    console.log("\n2. SAVE UPLOADS THE PICTURE AND STORES THE EDIT");
    const saved = await p.evaluate(async () => {
      const c = document.createElement("canvas"); c.width = 640; c.height = 480;
      const g = c.getContext("2d"); g.fillStyle = "#b71c1c"; g.fillRect(0, 0, 640, 480); g.fillStyle = "#fff"; g.fillRect(200, 150, 240, 180);
      const b64 = c.toDataURL("image/jpeg", 0.9);
      window.__b64len = b64.length;
      try {
        await window.__cfg.onSave({ b64, recipe: { v: 1, rec: { rot: 0, flip: false, marks: [{ t: "ring", x: 10, y: 10, w2: 50, h2: 50 }] } }, caption: { en: "Scored shaft", ru: "" } });; { const bgr = window.__pxBg ? await window.__pxBg : { ok: true }; if (!bgr.ok) throw new Error(bgr.err); }
        return { ok: true };
      } catch (e) { return { ok: false, err: String(e && e.message || e) }; }
    });
    ok(saved.ok, "onSave resolved", saved.err || "");
    const st = await p.evaluate((ctx) => { const r = pxGet(ctx.rk, ctx.name); return { r, has: r && r.px2 && CMDrive.hasName(r.px2.file), rec: r && r.px2 && r.px2.rec, pxPutDefined: typeof pxPut }; }, t0);
    ok(st.r && st.r.px2 && /\.px2-[a-z0-9]+\.jpg$/.test(st.r.px2.file), "  the edit names a stored file", st.r && st.r.px2 && st.r.px2.file);
    ok(st.has, "  and that file is in the folder index");
    ok(st.rec && st.rec.v === 1 && st.rec.rec.marks.length === 1, "  and the editor's own recipe is kept so it can be opened again");
    ok(st.r && st.r.caption === "Scored shaft", "  the caption travels as the page's caption field");
    const files = await (await fetch(`http://127.0.0.1:${PORT}/__files`)).json();
    const onServer = JSON.stringify(files).includes(".px2-");
    ok(onServer, "  the server holds the edited picture");

    console.log("\n3. IT IS STILL THERE AFTER A RELOAD, AND IT IS NOT THE ORIGINAL");
    await p.reload({ waitUntil: "load" }); await p.waitForTimeout(2200);
    await p.evaluate(BUNDLED + "()"); await p.waitForTimeout(800);
    const t1 = await openPhoto(); await p.waitForTimeout(1500);
    const back = await p.evaluate(async (ctx) => {
      const r = pxGet(ctx.rk, ctx.name);
      const rec = RECS.find(x => recKey(x) === ctx.rk), it = rec.items.find(i => i.key === ctx.ik);
      const m = mediaOf(it, rec).find(x => x.name === ctx.name) || {};
      for (let i = 0; i < 20 && m.src === m.orig; i++) { await new Promise(s => setTimeout(s, 250)); const m2 = mediaOf(it, rec).find(x => x.name === ctx.name) || {}; m.src = m2.src; }
      let bytes = 0; try { bytes = (await (await fetch(m.src)).blob()).size; } catch (e) {}
      return { stored: !!(r && r.px2), shownIsOrig: m.src === m.orig, bytes, caption: m.caption };
    }, t0);
    ok(back.stored, "the edit came back from the server");
    ok(!back.shownIsOrig, "the photograph the page shows is the edited one", "bytes " + back.bytes);
    ok(back.bytes > 1000 && back.bytes < 640 * 480 * 3, "  and it is the picture that was saved, not the original");
    ok(back.caption === "Scored shaft", "  with its caption");

    console.log("\n3b. THE REPORT IS TOLD THIS PHOTOGRAPH WAS FRAMED IN THE EDITOR");
    const wiring = await p.evaluate(async ctx => {
      const rec = RECS.find(x => recKey(x) === ctx.rk), it = rec.items.find(i => i.key === ctx.ik);
      await pxDeriveAll([rec]);
      const m = mediaOf(it, rec).find(x => x.name === ctx.name) || {};
      const told = []; const kw = CMR.keepWhole; CMR.keepWhole = u => { told.push(u); return kw && kw(u); };
      let built = true; try { CMReport.sectionsFor("one", ctx.rk, { lang: "en", bi: false, photos: true }); } catch (e) { built = String(e.message || e); }
      CMR.keepWhole = kw;
      return { whole: m.whole, shownIsOrig: m.src === m.orig, told: told.includes(m.src), n: told.length, built };
    }, t0);
    ok(wiring.whole === true && !wiring.shownIsOrig, "the edited photograph is marked whole once its stored picture is showing");
    ok(wiring.built === true, "the report builds", String(wiring.built));
    ok(!wiring.told, "  and the report prints it like every other photograph (fills its tile), not fitted inside with white bars", "told " + wiring.n);

    console.log("\n4. REOPENING GIVES THE EDITOR ITS OWN RECIPE, ON THE ORIGINAL");
    await p.evaluate(() => { window.__opens = []; });
    const t2 = await openPhoto(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector("#drwBody [data-i]").click()); await p.waitForTimeout(700);
    await p.waitForFunction(() => typeof pxOrigSrc === "string" && pxOrigSrc && lbCtx, null, { timeout: 8000 });
    await p.evaluate(() => pxOpenPanel()); await p.waitForTimeout(300);
    const o2 = await p.evaluate(() => ({ o: window.__opens[0], orig: pxOrigSrc }));
    ok(o2.o && o2.o.recipe && o2.o.recipe.v === 1 && o2.o.recipe.rec.marks.length === 1, "the saved recipe was handed back");
    ok(o2.o && o2.o.src === o2.orig, "  on the original, so the edit is not applied twice");
    ok(o2.o && o2.o.caption && o2.o.caption.en === "Scored shaft", "  and its caption");

    console.log("\n5. A SAVE THAT CANNOT BE KEPT SAYS SO AND KEEPS NOTHING");
    const fresh = await p.evaluate(async (ctx) => {
      const before = JSON.stringify(pxGet(ctx.rk, ctx.name));
      CMDrive.putMedia = () => Promise.reject(new Error("Drive is full"));
      let err = ""; try { await window.__cfg.onSave({ b64: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ", recipe: { v: 1 }, caption: { en: "x", ru: "" } });; { const bgr = window.__pxBg ? await window.__pxBg : { ok: true }; if (!bgr.ok) throw new Error(bgr.err); } } catch (e) { err = String(e.message || e); }
      return { err, same: before === JSON.stringify(pxGet(ctx.rk, ctx.name)) };
    }, t0);
    ok(/full/.test(fresh.err), "the editor is told why", fresh.err);
    ok(fresh.same, "  and the stored edit is untouched");

    console.log("\n5b. THE EDITOR CLOSES AT ONCE, THE UPLOAD AND THE SAVE OVERLAP, AND NO QUALITY IS LOST");
    await p.evaluate(() => { window.__opens = []; });
    await p.reload({ waitUntil: "load" }); await p.waitForTimeout(2200);
    await p.evaluate(BUNDLED + "()"); await p.waitForTimeout(800);
    await p.evaluate(() => { try { localStorage.setItem("cm_dash_who", "Test Editor"); } catch (e) {} });
    await openPhoto(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector("#drwBody [data-i]").click()); await p.waitForTimeout(700);
    await p.waitForFunction(() => typeof pxOrigSrc === "string" && pxOrigSrc && lbCtx, null, { timeout: 8000 });
    await p.evaluate(() => pxOpenPanel()); await p.waitForTimeout(300);
    const speed = await p.evaluate(async () => {
      const ev = {}; const now = () => performance.now();
      const mp = CMDrive.putMedia, se = CMDrive.saveEdit;
      CMDrive.putMedia = async (n, f) => { ev.upStart = now(); const bm = await createImageBitmap(f); ev.w = bm.width; ev.h = bm.height; ev.bytes = f.size; await new Promise(r => setTimeout(r, 400)); const r = await mp(n, f); ev.upEnd = now(); return r; };
      CMDrive.saveEdit = async d => { ev.saveStart = now(); const r = await se(d); ev.saveEnd = now(); return r; };
      const c = document.createElement("canvas"); c.width = 3200; c.height = 2400;
      const g = c.getContext("2d"); const id = g.createImageData(3200, 2400);
      for (let i = 0; i < id.data.length; i += 4) { id.data[i] = (i >> 3) & 255; id.data[i + 1] = (i >> 5) & 255; id.data[i + 2] = (i >> 7) & 255; id.data[i + 3] = 255; }
      g.putImageData(id, 0, 0);
      const b64 = c.toDataURL("image/jpeg", 0.95); ev.srcBytes = Math.round(b64.length * 0.75);
      await window.__cfg.onSave({ b64, recipe: { v: 1, again: 1 }, caption: { en: "Big", ru: "" } }); ev.closed = now();; { const bgr = window.__pxBg ? await window.__pxBg : { ok: true }; if (!bgr.ok) throw new Error(bgr.err); }
      CMDrive.putMedia = mp; CMDrive.saveEdit = se; return ev;
    });
    ok(speed.closed < speed.upEnd, "the editor closes before the picture has finished going up", `closed at ${Math.round(speed.closed - speed.upStart)} ms, upload took ${Math.round(speed.upEnd - speed.upStart)} ms`);
    ok(speed.saveStart < speed.upEnd, "the edit is sent while the picture is still going up", `save began ${Math.round(speed.saveStart - speed.upStart)} ms after the upload began, upload took ${Math.round(speed.upEnd - speed.upStart)} ms`);
    ok(Math.max(speed.w, speed.h) === 3200, "a 3200 px picture is stored at its full size (no quality is thrown away)", speed.w + "x" + speed.h);
    ok(Math.abs(speed.bytes - speed.srcBytes) < speed.srcBytes * 0.02, "  and is the very file the editor made", speed.bytes + " vs " + speed.srcBytes);

    console.log("\n5c. A PICTURE THAT FAILS TO LAND TAKES THE EDIT BACK OUT OF THE SERVER TOO");
    const before5 = await p.evaluate(ctx => (pxGet(ctx.rk, ctx.name) || {}).px2 && pxGet(ctx.rk, ctx.name).px2.file, t0);
    await p.evaluate(() => { window.__opens = []; pxOpenPanel(); });
    await p.waitForTimeout(300);
    const failed = await p.evaluate(async () => {
      const mp = CMDrive.putMedia; CMDrive.putMedia = () => Promise.reject(new Error("Drive is full"));
      let err = ""; try { await window.__cfg.onSave({ b64: document.createElement("canvas").toDataURL("image/jpeg"), recipe: { v: 1, third: 1 }, caption: { en: "Lost", ru: "" } });; { const bgr = window.__pxBg ? await window.__pxBg : { ok: true }; if (!bgr.ok) throw new Error(bgr.err); } } catch (e) { err = String(e.message || e); }
      CMDrive.putMedia = mp; return err;
    });
    ok(/full/.test(failed), "the editor is told why", failed);
    await p.waitForTimeout(500);
    await p.reload({ waitUntil: "load" }); await p.waitForTimeout(2200);
    await p.evaluate(BUNDLED + "()"); await p.waitForTimeout(800);
    const after5 = await p.evaluate(ctx => { const r = pxGet(ctx.rk, ctx.name); return r && r.px2 && { file: r.px2.file, cap: r.caption }; }, t0);
    ok(after5 && after5.file === before5 && after5.cap !== "Lost", "after a reload the server still holds the edit from before", JSON.stringify(after5));

    console.log("\n6. AN EDIT MADE IN THE PAGE'S OWN EDITOR IS NOT OVERWRITTEN BY STEALTH");
    await p.evaluate(() => { try { localStorage.setItem("cm_dash_who", "Test Editor"); } catch (e) {} });
    await openPhoto(); await p.waitForTimeout(500);
    await p.evaluate(() => document.querySelector("#drwBody [data-i]").click()); await p.waitForTimeout(700);
    await p.evaluate(({ rk, name }) => {
      edits[rk] = Object.assign({}, edits[rk], { media: { [name]: { rot: 90, straighten: 4, crop: null, caption: "", preferred: 0, marks: null, src: name, by: "x", at: new Date().toISOString(), v: 1, hist: [] } } });
      window.__opens = []; pxRecipe = pxGet(rk, name); pxDraft = pxNorm(pxRecipe);
    }, t0);
    await p.waitForFunction(() => typeof pxOrigSrc === "string" && pxOrigSrc && lbCtx, null, { timeout: 8000 });
    await p.evaluate(() => pxOpenPanel()); await p.waitForTimeout(300);
    const o3 = await p.evaluate(() => ({ n: window.__opens.length, panel: !document.getElementById("pxPanel").classList.contains("hidden") }));
    ok(o3.n === 0 && o3.panel, "a straightened photograph opens the page's own editor, which can carry it");

    console.log("\n6b. A TURN AND A CROP MADE IN THE PAGE'S OWN EDITOR REOPEN IN THE SHARED ONE, EXACTLY");
    await p.evaluate(({ rk, name }) => {
      edits[rk] = Object.assign({}, edits[rk], { media: { [name]: { rot: 90, straighten: 0, crop: { x: 0.1, y: 0.2, w: 0.5, h: 0.4 }, caption: "Old words", preferred: 1, marks: null, src: name, by: "x", at: new Date().toISOString(), v: 1, hist: [] } } });
      window.__opens = []; pxRecipe = pxGet(rk, name); pxDraft = pxNorm(pxRecipe);
    }, t0);
    await p.evaluate(() => { document.getElementById("pxPanel").classList.add("hidden"); });
    await p.evaluate(() => pxOpenPanel()); await p.waitForTimeout(1500);
    const o4 = await p.evaluate(async () => {
      const o = window.__opens[0] || null; if (!o) return { n: 0 };
      const dim = await new Promise(r => { const i = new Image(); i.onload = () => r([i.naturalWidth, i.naturalHeight]); i.src = o.src; });
      return { n: window.__opens.length, rec: o.recipe && o.recipe.rec, dim, panel: !document.getElementById("pxPanel").classList.contains("hidden") };
    });
    ok(o4.n === 1 && !o4.panel, "it opens the shared editor, not the old panel");
    const bw = o4.dim && o4.dim[1], bh = o4.dim && o4.dim[0];       // a quarter turn swaps width and height
    ok(o4.rec && o4.rec.rot === 90 && !o4.rec.flip, "the turn is carried", JSON.stringify(o4.rec && { rot: o4.rec.rot, flip: o4.rec.flip }));
    ok(o4.rec && o4.rec.crop && o4.rec.crop.x === Math.round(bw * 0.1) && o4.rec.crop.y === Math.round(bh * 0.2)
       && o4.rec.crop.w === Math.round(bw * 0.5) && o4.rec.crop.h === Math.round(bh * 0.4), "the crop is the same rectangle, in pixels of the turned frame", JSON.stringify(o4.rec && o4.rec.crop) + " of " + bw + "x" + bh);
    ok(o4.rec && o4.rec.cap && o4.rec.cap.en === "Old words", "the caption is carried");
    await p.evaluate(() => { window.__opens = []; });
    const saved6 = await p.evaluate(async ({ rk, name }) => {
      const c = document.createElement("canvas"); c.width = 40; c.height = 30; c.getContext("2d").fillRect(0, 0, 40, 30);
      await window.__cfg.onSave({ b64: c.toDataURL("image/jpeg"), recipe: { v: 1, rec: { rot: 90 } }, caption: { en: "Old words", ru: "" } });; { const bgr = window.__pxBg ? await window.__pxBg : { ok: true }; if (!bgr.ok) throw new Error(bgr.err); }
      const r = pxGet(rk, name); return { px2: !!(r && r.px2 && r.px2.file), preferred: r && r.preferred, histRot: r && r.hist && r.hist.length && r.hist[r.hist.length - 1].rot };
    }, t0);
    ok(saved6.px2 && saved6.histRot === 90, "saving there keeps the old edit in its history", JSON.stringify(saved6));
    ok(saved6.preferred === 1, "and the photograph stays the preferred one", String(saved6.preferred));

    console.log("\n7. AN EDITED PICTURE THAT CANNOT BE FETCHED IS SAID");
    const lost = await p.evaluate(async ({ rk, name }) => {
      const rec = RECS.find(r => ekOf(r) === rk);
      edits[rk] = Object.assign({}, edits[rk], { media: { [name]: Object.assign({}, PX_BLANK, { px2: { file: "gone.px2-zzz.jpg", rec: null, cap: { en: "", ru: "" }, v: 1 }, src: name, by: "x", at: new Date().toISOString(), v: 1, hist: [] }) } });
      PXD.delete(pxKey(name)); PXLOST.clear(); const fl = document.getElementById("syncFlash"); if (fl) fl.classList.remove("on");
      const n = await pxDeriveAll([rec]);
      return { n, flash: fl && fl.classList.contains("on") && fl.textContent };
    }, t0);
    ok(lost.n >= 1, "a report is told how many it could not load", String(lost.n));
    ok(/could not be loaded/.test(lost.flash || ""), "the screen says so", String(lost.flash));

    ok(errs.length === 0, "no script errors", errs.join(" | "));
    await ctx.close();
  }
  await b.close();
  console.log(fail ? `\n${fail} FAILED` : "\nall passed");
  process.exit(fail ? 1 : 0);
})();
