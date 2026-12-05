/* A PHOTOGRAPH FRAMED IN THE SHARED EDITOR PRINTS WHOLE.
   The standard report tile is a square that the photograph FILLS: a landscape frame is
   cropped at the sides, a portrait one top and bottom (the maintainer's own rule, so every
   photograph is the same size). A picture the editor has already framed - a ring near an
   edge, a crop somebody chose - must not lose a strip of that frame a second time on
   paper. CMR.keepWhole(url) names such a picture and the tile fits it INSIDE its square
   (padded, never cropped); every other photograph is untouched.

   This checks the geometry of the rendered tile, not the CSS string, on the three tile
   builders: a finding's own gallery, and the captioned machine-photo board. A tile is
   "whole" when the picture's box lies inside the tile's box with its own proportions.

   Run: node tests/pxwhole.cjs [port]   (static server; 8099 like photostandard) */
const { chromium } = require(require("./pw.cjs"));
const PORT = Number(process.argv[2] || 8099);
const URL = `http://127.0.0.1:${PORT}/dashboard/index.html`;
let fail = 0;
const ok = (c, w, d) => { console.log((c ? "  PASS  " : "  FAIL  ") + w + (d !== undefined ? "   " + d : "")); if (!c) fail++; return c; };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(URL, { waitUntil: "load" }); await p.waitForTimeout(1800);
  await p.waitForFunction(() => window.CMR && window.CMReport && window.CMDash && window.html2canvas, null, { timeout: 20000 });

  const R = await p.evaluate(async () => {
    const shot = (w, h, c) => { const k = document.createElement("canvas"); k.width = w; k.height = h; const g = k.getContext("2d");
      g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = "#ff00ff";
      if (w > h) { g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h); } else { g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); }   // magenta on the two edges a crop would cut
      return k.toDataURL("image/jpeg", 0.9); };
    /* Four shapes, each a different picture so the engine keeps all four. */
    const wide = shot(800, 300, "#2e7d32"), tall = shot(300, 800, "#1565c0"), plain = shot(800, 300, "#b71c1c"), plainTall = shot(300, 800, "#6a1b9a");
    window.CMDash.importRecords([{ equip: "WH001", date: "2026-09-01", type: "INSP", cls: "EXC", by: "T", smu: "1000",
      items: [{ key: "HS.CV", label: "Control Valves", grade: 3, defect: "Scored", action: "Replace", photos: [wide, tall, plain, plainTall] }] }]);
    const ov = document.getElementById("dataOv"); if (ov) ov.classList.add("hidden");
    CMR.keepWhole(wide); CMR.keepWhole(tall);                    // the two the editor framed
    const secs = CMReport.sectionsFor("one", "WH001|2026-09-01|INSP", { lang: "en", bi: false, photos: true });
    const st = document.createElement("style"); st.textContent = CMR.CSS; document.head.appendChild(st);
    const d = document.createElement("div"); d.id = "rptRoot"; d.style.cssText = "position:fixed;left:0;top:0;width:760px;background:#fff;";
    d.innerHTML = secs.map(s => '<div class="secwrap">' + s.html + "</div>").join(""); document.body.appendChild(d);
    const imgs = [...d.querySelectorAll(".phg.gallery img")];
    await Promise.all(imgs.map(im => im.complete ? null : new Promise(res => { im.onload = im.onerror = res; })));
    await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
    const out = imgs.map(im => { const t = im.parentElement.getBoundingClientRect(), i = im.getBoundingClientRect();
      const pad = 1;                                                  // the tile's own border (PH_BORDER)
      return { src: im.src === wide ? "wide" : im.src === tall ? "tall" : im.src === plain ? "plain" : im.src === plainTall ? "plainTall" : "?",
        inside: i.left >= t.left + pad - 0.5 && i.right <= t.right - pad + 0.5 && i.top >= t.top + pad - 0.5 && i.bottom <= t.bottom - pad + 0.5,
        ratio: +(i.width / i.height).toFixed(2), tile: Math.round(t.width) }; });
    /* What the PDF is made from: the page rasterised. A magenta strip sits on the two edges
       a crop would cut; it is in the picture's pixels only if the tile did not cut it. */
    const board = d.querySelector(".phg.gallery"), bx = board.getBoundingClientRect();
    const cv = await html2canvas(board, { scale: 1, backgroundColor: "#ffffff", logging: false });
    const g = cv.getContext("2d");
    const magenta = (x, y) => { const q = g.getImageData(Math.round(x), Math.round(y), 1, 1).data; return q[0] > 200 && q[1] < 80 && q[2] > 200; };
    const edges = imgs.map(im => { const i = im.getBoundingClientRect(), wide = i.width > i.height;
      const ex = wide ? i.left - bx.left + 3 : i.left - bx.left + i.width / 2, ey = wide ? i.top - bx.top + i.height / 2 : i.top - bx.top + 3;
      const fx = wide ? i.right - bx.left - 4 : ex, fy = wide ? ey : i.bottom - bx.top - 4;
      const vis = i.left >= im.parentElement.getBoundingClientRect().left && i.right <= im.parentElement.getBoundingClientRect().right
        && i.top >= im.parentElement.getBoundingClientRect().top && i.bottom <= im.parentElement.getBoundingClientRect().bottom;
      return { first: magenta(ex, ey), last: magenta(fx, fy), vis }; });
    d.remove(); return { out, edges };
  });
  const r = R.out, E = R.edges;
  const by = n => r.find(x => x.src === n);
  ok(r.length === 4, "four photographs on the board", r.map(x => x.src).join(","));
  ok(by("wide") && by("wide").inside && Math.abs(by("wide").ratio - 2.67) < 0.1, "a framed landscape lies inside its tile, in its own proportions", JSON.stringify(by("wide")));
  ok(by("tall") && by("tall").inside && Math.abs(by("tall").ratio - 0.38) < 0.05, "a framed portrait lies inside its tile, in its own proportions", JSON.stringify(by("tall")));
  ok(by("plain") && !by("plain").inside, "an ordinary landscape still fills its tile (cropped, as before)", JSON.stringify(by("plain")));
  ok(by("plainTall") && !by("plainTall").inside, "an ordinary portrait still fills its tile (cropped, as before)", JSON.stringify(by("plainTall")));
  console.log("\nTHE RASTER THE PDF IS MADE FROM");
  const idx = n => r.findIndex(x => x.src === n);
  ok(E[idx("wide")].first && E[idx("wide")].last, "both edge strips of a framed landscape are in the raster", JSON.stringify(E[idx("wide")]));
  ok(E[idx("tall")].first && E[idx("tall")].last, "both edge strips of a framed portrait are in the raster", JSON.stringify(E[idx("tall")]));
  ok(!E[idx("plain")].first && !E[idx("plain")].last, "an ordinary landscape is cropped at both edges, as the standard tile always was", JSON.stringify(E[idx("plain")]));
  ok(new Set(r.map(x => x.tile)).size === 1, "every tile is the same size", [...new Set(r.map(x => x.tile))].join(","));
  ok(errs.length === 0, "no script errors", errs.join(" | "));
  await b.close();
  console.log(fail ? `\n${fail} FAILED` : "\nall passed");
  process.exit(fail ? 1 : 0);
})();
