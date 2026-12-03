/* Accessibility tools: contrast, color vision, palette audit, accessible generator. */
import { StudioUI, icon, toast } from "../shell.mjs";
import { S, D, $, colorField, sliderField, selectField, resultBox, paletteEditor, fileDrop, saveColors } from "./common.mjs";

const CM = window.ColorMath;
const P = window.Palette;

/* ---------- 31. contrast checker ---------- */
function mountContrast(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-fg></div>
        <div class="inline" style="justify-content:center"><button class="icon-btn" data-swap aria-label="Swap text and background" title="Swap colors">${icon("repeat")}</button></div>
        <div data-bg></div>
        <div class="inline">
          <button class="btn btn-sm" data-fix>${icon("wand")} Fix text to AA</button>
          <button class="btn btn-sm" data-copy>${icon("copy")} Copy pair</button>
          <button class="btn btn-sm" data-save-pair>${icon("save")} Save pair</button>
          <span data-export></span>
        </div>
        <p class="note">Ratios use the WCAG 2.2 relative-luminance formula. Normal text needs 4.5:1 (AA) or 7:1 (AAA); large text needs 3:1 or 4.5:1; UI graphics need 3:1.</p>
      </div>
      <div class="tool-stack">
        <div class="contrast-hero" data-hero>
          <div class="big-ratio" data-ratio>—</div>
          <div class="big-label" data-verdict>Enter two colors</div>
          <div class="pass-grid" data-passes></div>
        </div>
        <div class="panel">
          <div class="panel-head"><h2>Preview</h2><span class="note">Real text at real sizes</span></div>
          <div class="contrast-hero" data-preview style="padding:20px">
            <p style="font-size:1.6rem;font-weight:750;letter-spacing:-0.03em;margin-bottom:6px">Large heading sample</p>
            <p style="font-size:1.05rem;font-weight:600;margin-bottom:6px">Large text at 18.66px bold</p>
            <p style="font-size:0.9rem;line-height:1.6">Normal body text — the quick brown fox jumps over the lazy dog. Good contrast keeps long reading comfortable for everyone.</p>
          </div>
        </div>
      </div>
    </div>`;
  let fg = "#111827", bg = "#FFFFFF";
  const fgField = colorField("Text color", fg, (v) => { fg = v; render(); });
  const bgField = colorField("Background color", bg, (v) => { bg = v; render(); });
  $("[data-fg]", root).append(fgField.el);
  $("[data-bg]", root).append(bgField.el);
  function render() {
    const r = S.wcag(fg, bg);
    const hero = $("[data-hero]", root);
    hero.style.background = bg; hero.style.color = fg;
    $("[data-ratio]", root).textContent = r.ratio.toFixed(2) + ":1";
    $("[data-verdict]", root).textContent = r.aaa ? "AAA — excellent for all text" : r.aa ? "AA — passes normal text" : r.aaLarge ? "AA large text only" : "Fails WCAG contrast";
    const passes = [
      ["AA normal text", r.aa, "≥ 4.5:1"],
      ["AAA normal text", r.aaa, "≥ 7:1"],
      ["AA large text", r.aaLarge, "≥ 3:1"],
      ["AAA large text", r.aaaLarge, "≥ 4.5:1"],
      ["UI components", r.ratio >= 3, "≥ 3:1"],
    ];
    $("[data-passes]", root).innerHTML = passes.map(([label, pass, need]) => `
      <div class="pass-item"><span>${label} <small>${need}</small></span><span class="${pass ? "ok" : "no"}">${pass ? "Pass ✓" : "Fail ✕"}</span></div>`).join("");
    $("[data-preview]", root).style.background = bg;
    $("[data-preview]", root).style.color = fg;
  }
  $("[data-swap]", root).addEventListener("click", () => { const t = fg; fg = bg; bg = t; fgField.set(fg, true); bgField.set(bg, true); render(); });
  $("[data-fix]", root).addEventListener("click", () => {
    const fixed = CM.adjustForContrast(fg, bg, 4.5);
    fg = fixed; fgField.set(fg, true); render();
    toast(S.contrast(fg, bg) >= 4.5 ? "Adjusted to pass AA" : "Could not reach AA — try a darker or lighter background");
  });
  $("[data-copy]", root).addEventListener("click", () => StudioUI.copy(`/* Text ${fg.toUpperCase()} on ${bg.toUpperCase()} — ${S.contrast(fg, bg).toFixed(2)}:1 */\ncolor: ${fg.toUpperCase()};\nbackground-color: ${bg.toUpperCase()};`));
  $("[data-save-pair]", root).addEventListener("click", () => saveColors([fg, bg], `Contrast pair ${fg.toUpperCase()} on ${bg.toUpperCase()}`));
  $("[data-export]", root).append(StudioUI.exportMenu(() => [fg, bg], () => ({ name: "Contrast pair" })));
  render();
}

/* ---------- 32. color blindness simulator ---------- */
const CVD_TYPES = [["deuteranopia", "Deuteranopia"], ["protanopia", "Protanopia"], ["tritanopia", "Tritanopia"], ["achromatopsia", "Achromatopsia"]];
function cvdMatrix(type) {
  return {
    protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
    tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
  }[type];
}
function mountColorBlind(root) {
  root.innerHTML = `
    <div class="tool-stack">
      <div class="tabs" role="tablist">
        <button role="tab" aria-selected="true" data-tab="palette">Palette</button>
        <button role="tab" aria-selected="false" data-tab="image">Image</button>
      </div>
      <div class="tab-panel" data-panel="palette">
        <div class="split">
          <div class="panel tool-stack">
            <div data-input></div>
            <div class="quick-colors" data-quick></div>
            <p class="note">Simulation uses the Machado et al. matrices for protanopia, deuteranopia and tritanopia, plus a luminance-based achromatopsia.</p>
            <a class="btn btn-sm" href="/tools/palette-accessibility/">Audit a whole palette ${icon("arrow-up-right")}</a>
          </div>
          <div class="tool-stack" data-results></div>
        </div>
      </div>
      <div class="tab-panel" data-panel="image" hidden>
        <div class="split split-wide">
          <div class="tool-stack">
            <div data-drop></div>
            <p class="note">Images are sampled and transformed locally. Large photos are scaled down for speed; the preview keeps the same layout.</p>
          </div>
          <div class="panel"><div class="panel-head"><h2>Simulated images</h2><span class="note" data-meta>No image</span></div><div class="tool-stack" data-images><p class="note">Upload an image to simulate four vision types.</p></div></div>
        </div>
      </div>
    </div>`;
  let hex = "#4F46E5";
  const input = colorField("Test color", hex, (v) => { hex = v; renderPalette(); });
  $("[data-input]", root).append(input.el);
  $("[data-quick]", root).innerHTML = ["#E11D48", "#16A34A", "#2563EB", "#CA8A04", "#9333EA", "#0D9488"].map((c) => `<button type="button" data-use-color="${c}" style="background:${c}" aria-label="Use ${c}"></button>`).join("");
  $("[data-quick]", root).addEventListener("click", (e) => { const b = e.target.closest("button[data-use-color]"); if (b) { hex = b.dataset.useColor; input.set(hex, true); renderPalette(); } });
  function renderPalette() {
    const wrap = $("[data-results]", root);
    wrap.innerHTML = `<div class="panel"><div class="panel-head"><h2>Original</h2><span class="note">${hex.toUpperCase()}</span></div>${bars([hex])}</div>` +
      CVD_TYPES.map(([type, label]) => {
        const sim = CM.simulate(hex, type);
        return `<div class="panel"><div class="panel-head"><h3>${label}</h3><span class="note">${sim.toUpperCase()}</span></div>${bars([sim])}</div>`;
      }).join("");
  }
  function bars(colors) {
    return `<div class="swatch-strip">${colors.map((c) => `<button type="button" class="swatch-chip" data-copy="${c.toUpperCase()}" title="Copy ${c.toUpperCase()}" style="background:${c};color:${S.textOn(c)};min-height:54px"><span class="sw-hex">${c.toUpperCase()}</span></button>`).join("")}</div>`;
  }
  // tabs
  $$("[data-tab]", root).forEach((btn) => btn.addEventListener("click", () => {
    $$("[data-tab]", root).forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
    $$("[data-panel]", root).forEach((p) => { p.hidden = p.dataset.panel !== btn.dataset.tab; });
  }));
  // image
  const drop = fileDrop({ title: "Drop an image to simulate", onFile: async (file) => {
    try {
      const { loadImageFile } = await import("./common.mjs");
      const img = await loadImageFile(file);
      const scale = Math.min(1, 640 / img.width, 420 / img.height);
      const base = document.createElement("canvas");
      base.width = Math.round(img.width * scale); base.height = Math.round(img.height * scale);
      base.getContext("2d").drawImage(img, 0, 0, base.width, base.height);
      $("[data-meta]", root).textContent = `${img.width} × ${img.height} → ${base.width} × ${base.height}`;
      const images = $("[data-images]", root);
      images.innerHTML = "";
      images.append(imgPanel("Original", base));
      CVD_TYPES.forEach(([type, label]) => images.append(imgPanel(label, simulateCanvas(base, type))));
      toast("Simulation ready");
    } catch (e) { toast(e.message); }
  } });
  $("[data-drop]", root).append(drop.el);
  function imgPanel(label, canvas) {
    const wrap = document.createElement("div");
    wrap.className = "panel panel-soft";
    wrap.innerHTML = `<div class="panel-head"><h3>${label}</h3></div>`;
    canvas.style.maxWidth = "100%";
    canvas.style.height = "auto";
    canvas.style.borderRadius = "8px";
    wrap.append(canvas);
    return wrap;
  }
  function simulateCanvas(source, type) {
    const c = document.createElement("canvas");
    c.width = source.width; c.height = source.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(source, 0, 0);
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    const d = imgData.data;
    if (type === "achromatopsia") {
      for (let i = 0; i < d.length; i += 4) {
        const y = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        d[i] = d[i + 1] = d[i + 2] = y;
      }
    } else {
      const m = cvdMatrix(type);
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        d[i] = S.clamp(m[0][0] * r + m[0][1] * g + m[0][2] * b, 0, 255);
        d[i + 1] = S.clamp(m[1][0] * r + m[1][1] * g + m[1][2] * b, 0, 255);
        d[i + 2] = S.clamp(m[2][0] * r + m[2][1] * g + m[2][2] * b, 0, 255);
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return c;
  }
  renderPalette();
}
function $$(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

/* ---------- 33. palette audit ---------- */
function mountPaletteAudit(root) {
  root.innerHTML = `
    <div class="tool-stack">
      <div class="panel">
        <div class="inline-between">
          <div class="inline">
            <button class="btn btn-sm" data-load>${icon("palette")} Load last palette</button>
            <button class="btn btn-sm" data-preset>${icon("compass")} Use a preset</button>
          </div>
          <span class="note" data-summary></span>
        </div>
        <div style="margin-top:14px" data-editor></div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Pairwise contrast matrix</h2><span class="note">Row = text, column = background</span></div>
        <div class="matrix-wrap"><table class="matrix" data-matrix></table></div>
        <p class="note" style="margin-top:8px">Green ≥ 4.5:1 (AA body text), amber ≥ 3:1 (large text/UI), red below 3:1.</p>
      </div>
      <div class="split-even">
        <div class="panel">
          <div class="panel-head"><h2>Against white &amp; black</h2></div>
          <div data-surfaces class="form-grid"></div>
        </div>
        <div class="panel">
          <div class="panel-head"><h2>Color-vision separation</h2></div>
          <div data-cvd class="form-grid"></div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Suggested fixes</h2><button class="btn btn-sm" data-fix>${icon("wand")} Generate accessible variant</button></div>
        <div data-fixes><p class="note">Run the audit fixes to see adjusted colors for text and surfaces.</p></div>
      </div>
    </div>`;
  const last = S.readJSON(S.KEY.last, {});
  const initial = last.colors && last.colors.length ? last.colors : ["#0B3C5D", "#328CC1", "#D9B310", "#F6F7EB", "#1D2731"];
  const editor = paletteEditor(initial, { onChange: render });
  $("[data-editor]", root).append(editor.el);
  let palette = editor.get();

  function pairClass(r) { return r >= 4.5 ? "ok" : r >= 3 ? "warn" : "bad"; }
  function render() {
    palette = editor.get();
    $("[data-summary]", root).textContent = palette.length + " colors";
    const m = $("[data-matrix]", root);
    m.innerHTML = `<thead><tr><th></th>${palette.map((c) => `<th><span class="swatch-dot" style="background:${c}"></span><br>${c.replace("#", "")}</th>`).join("")}</tr></thead><tbody>` +
      palette.map((fg) => `<tr><th><span class="swatch-dot" style="background:${fg}"></span> ${fg.replace("#", "")}</th>${palette.map((bg) => {
        const r = S.contrast(fg, bg);
        const cls = pairClass(r);
        return `<td data-fg="${fg}" data-bg="${bg}" title="${fg} on ${bg}: ${r.toFixed(2)}:1" style="background:var(--${cls}-soft);color:var(--${cls})">${r.toFixed(1)}</td>`;
      }).join("")}</tr>`).join("") + "</tbody>";
    const surfaces = $("[data-surfaces]", root);
    surfaces.innerHTML = palette.map((c) => {
      const w = S.contrast(c, "#FFFFFF"), b = S.contrast(c, "#0B0D10");
      return `<div class="inline-between" style="padding:6px 0;border-bottom:1px solid var(--line-soft)">
        <span class="inline"><span class="swatch-dot" style="background:${c}"></span><code>${c.toUpperCase()}</code></span>
        <span class="inline"><span class="badge">${w.toFixed(1)} on white</span><span class="badge">${b.toFixed(1)} on black</span></span>
      </div>`;
    }).join("");
    const cvd = $("[data-cvd]", root);
    const sims = palette.map((c) => ({ original: c, deuter: CM.simulate(c, "deuteranopia"), protan: CM.simulate(c, "protanopia") }));
    let collisions = 0;
    for (let i = 0; i < sims.length; i++) for (let j = i + 1; j < sims.length; j++) {
      if (S.distance(sims[i].deuter, sims[j].deuter) < 0.04) collisions++;
    }
    cvd.innerHTML = sims.map((s) => `<div class="inline-between" style="padding:5px 0;border-bottom:1px solid var(--line-soft)">
      <span class="inline"><span class="swatch-dot" style="background:${s.original}"></span><span class="swatch-dot" style="background:${s.deuter}"></span><span class="swatch-dot" style="background:${s.protan}"></span></span>
      <span class="note">${s.original.toUpperCase()}</span>
    </div>`).join("") + `<p class="note" style="margin-top:8px">${collisions ? `${collisions} pair(s) may become hard to distinguish under deuteranopia.` : "No near-identical pairs under deuteranopia."}</p>`;
  }
  $("[data-matrix]", root).addEventListener("click", (e) => {
    const td = e.target.closest("td[data-fg]");
    if (td) StudioUI.copy(`Text ${td.dataset.fg} on ${td.dataset.bg} — ${S.contrast(td.dataset.fg, td.dataset.bg).toFixed(2)}:1`);
  });
  $("[data-load]", root).addEventListener("click", () => {
    const lastP = S.readJSON(S.KEY.last, {});
    if (lastP.colors && lastP.colors.length) { editor.set(lastP.colors); toast("Loaded the last generated palette"); }
    else toast("Generate a palette first");
  });
  $("[data-preset]", root).addEventListener("click", () => {
    const p = D.PALETTES[Math.floor(Math.random() * D.PALETTES.length)];
    editor.set(p.colors); toast("Loaded " + p.name);
  });
  $("[data-fix]", root).addEventListener("click", () => {
    const bg = palette.slice().sort((a, b) => CM.luminance(b) - CM.luminance(a))[0] || "#FFFFFF";
    const fixes = palette.map((c) => CM.adjustForContrast(c, bg, 4.5));
    $("[data-fixes]", root).innerHTML = `<div class="inline"><span class="note">Text colors adjusted against ${bg.toUpperCase()}:</span></div>
      <div class="swatch-strip" style="margin-top:8px">${fixes.map((c) => `<button class="swatch-chip" data-copy="${c}" style="background:${c};color:${S.textOn(c)}"><span class="sw-hex">${c.toUpperCase()}</span></button>`).join("")}</div>
      <div class="inline" style="margin-top:10px"><button class="btn btn-sm" data-apply-fixes>${icon("check")} Apply to palette</button><span class="note">Some colors may collapse to the same near-black or near-white.</span></div>`;
    $("[data-apply-fixes]", root).addEventListener("click", () => editor.set(fixes));
  });
  render();
}

/* ---------- 34. accessible generator ---------- */
function mountAccessibleGenerator(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-brand></div>
        <div data-target></div>
        <div data-mode></div>
        <button class="btn btn-primary" data-run>${icon("shield")} Generate accessible palette</button>
        <p class="note">Surfaces and text are generated from the brand hue. Every text/surface pair is measured against the target you choose — the result is verified, not assumed.</p>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Verified palette</h2><span class="badge" data-score></span></div>
          <div data-preview style="border-radius:12px;padding:22px;margin-bottom:12px">
            <div style="font-size:1.25rem;font-weight:800;letter-spacing:-0.03em" data-pv-h>Headline on surface</div>
            <p style="font-size:0.82rem;margin-top:6px;opacity:0.85" data-pv-p>Body copy uses the text role. Accents are reserved for interactive elements.</p>
            <div class="inline" style="margin-top:12px"><span style="padding:7px 12px;border-radius:999px;font-size:0.7rem;font-weight:700" data-pv-btn>Primary action</span><span style="padding:7px 12px;border-radius:999px;font-size:0.7rem;font-weight:700;border:1px solid currentColor" data-pv-out>Secondary</span></div>
          </div>
          <div data-roles class="form-grid"></div>
        </div>
        <div class="panel"><div class="panel-head"><h3>Contrast checks</h3></div><div data-checks class="form-grid"></div></div>
      </div>
    </div>`;
  let brand = "#4F46E5", target = 4.5, dark = false;
  $("[data-brand]", root).append(colorField("Brand color", brand, (v) => { brand = v; }).el);
  $("[data-target]", root).append(selectField("Contrast target", [["3", "3:1 — large text & UI"], ["4.5", "4.5:1 — WCAG AA body"], ["7", "7:1 — WCAG AAA body"]], "4.5", (v) => { target = Number(v); }).el);
  $("[data-mode]", root).append(selectField("Surface mode", [["light", "Light interface"], ["dark", "Dark interface"]], "light", (v) => { dark = v === "dark"; }).el);
  const box = resultBox({ name: "Accessible palette" });
  function make() {
    const o = CM.hexToOklch(brand) || { L: 0.5, C: 0.15, H: 250 };
    const bg = dark ? CM.oklchToHex(0.14, Math.min(o.C, 0.06), o.H) : CM.oklchToHex(0.985, Math.min(o.C, 0.03), o.H);
    const surface = dark ? CM.oklchToHex(0.2, Math.min(o.C, 0.05), o.H) : CM.oklchToHex(0.96, Math.min(o.C, 0.04), o.H);
    let text = dark ? CM.oklchToHex(0.95, Math.min(o.C, 0.04), o.H) : CM.oklchToHex(0.2, Math.min(o.C, 0.05), o.H);
    if (S.contrast(text, bg) < target) text = CM.adjustForContrast(text, bg, target);
    let primary = CM.oklchToHex(dark ? 0.72 : 0.52, Math.min(0.26, Math.max(0.1, o.C)), o.H);
    primary = CM.adjustForContrast(primary, bg, target);
    let accent = CM.oklchToHex(dark ? 0.74 : 0.55, Math.min(0.25, Math.max(0.12, o.C)), o.H + 150);
    accent = CM.adjustForContrast(accent, bg, target);
    let muted = dark ? CM.oklchToHex(0.42, Math.min(o.C, 0.05), o.H) : CM.oklchToHex(0.58, Math.min(o.C, 0.05), o.H);
    if (S.contrast(muted, bg) < Math.max(3, target - 1)) muted = CM.adjustForContrast(muted, bg, Math.max(3, target - 1));
    const colors = [primary, accent, surface, bg, text, muted];
    box._set(colors, "Accessible " + (dark ? "dark" : "light") + " palette");
    const roles = [
      ["Primary", primary], ["Accent", accent], ["Surface", surface], ["Background", bg], ["Text", text], ["Muted", muted],
    ];
    $("[data-roles]", root).innerHTML = roles.map(([n, c]) => `<div class="inline-between" style="padding:6px 0;border-bottom:1px solid var(--line-soft)">
      <span class="inline"><span class="swatch-dot" style="background:${c}"></span><span>${n}</span></span>
      <button class="pill mono" data-copy="${c}">${c.toUpperCase()}</button></div>`).join("");
    const checks = [
      ["Text on background", text, bg], ["Text on surface", text, surface],
      ["Primary on background", primary, bg], ["Accent on background", accent, bg],
      ["Muted on background", muted, bg],
    ];
    let passCount = 0;
    $("[data-checks]", root).innerHTML = checks.map(([label, a, b]) => {
      const r = S.contrast(a, b);
      const pass = r >= (label.startsWith("Muted") ? 3 : target);
      if (pass) passCount++;
      return `<div class="pass-item" style="background:var(--surface-2)"><span>${label}</span><span class="${pass ? "ok" : "no"}">${r.toFixed(2)}:1 ${pass ? "✓" : "✕"}</span></div>`;
    }).join("");
    $("[data-score]", root).textContent = passCount + "/" + checks.length + " pairs pass";
    const pv = $("[data-preview]", root);
    pv.style.background = bg; pv.style.color = text;
    $("[data-pv-h]", root).style.color = text;
    $("[data-pv-p]", root).style.color = muted;
    $("[data-pv-btn]", root).style.background = primary; $("[data-pv-btn]", root).style.color = S.textOn(primary);
    $("[data-pv-out]", root).style.color = accent; $("[data-pv-out]", root).style.borderColor = accent;
  }
  $("[data-run]", root).addEventListener("click", make);
  const wrap = document.createElement("div");
  wrap.className = "panel";
  wrap.innerHTML = '<div class="panel-head"><h3>Palette</h3></div>';
  wrap.append(box);
  root.append(wrap);
  make();
}

export const tools = {
  "contrast-checker": { mount: mountContrast },
  "color-blindness-simulator": { mount: mountColorBlind },
  "palette-accessibility": { mount: mountPaletteAudit },
  "accessible-color-generator": { mount: mountAccessibleGenerator },
};
