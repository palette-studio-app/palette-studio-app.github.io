/* Palette tools: generator, explore, AI, harmony, variations, random, text, image palette. */
import { StudioUI, icon, toast } from "../shell.mjs";
import {
  S, D, $, colorField, sliderField, selectField, resultBox, paletteEditor,
  fileDrop, loadImageFile, historyList, debounce, saveColors,
} from "./common.mjs";

const P = window.Palette;
const CM = window.ColorMath;

function regenerate(seed, n, mode, mood, locks, previous) {
  let colors = P.generate({ n, mode, mood, hue: seed.hue, chroma: seed.chroma });
  colors = colors.map((c, i) => (locks && locks[i] && previous[i] ? previous[i] : c));
  return colors;
}

function baseFromHex(hex) {
  const o = CM.hexToOklch(hex) || { L: 0.6, C: 0.14, H: 250 };
  return { hue: o.H, chroma: o.C };
}

/* ---------- 1. generator ---------- */
function mountGenerator(root) {
  root.innerHTML = `
    <div class="split split-wide">
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Controls</h2><span class="workspace-note">${icon("zap")} Space to generate</span></div>
          <div class="form-grid" data-controls></div>
          <hr class="hr" />
          <div class="inline">
            <button class="btn btn-primary grow" data-generate>${icon("shuffle")} Generate palette</button>
          </div>
          <div class="inline" style="margin-top:8px">
            <button class="btn btn-sm grow" data-undo>${icon("rotate")} Undo</button>
            <button class="btn btn-sm grow" data-redo>Redo</button>
          </div>
        </div>
        <div class="panel panel-soft">
          <div class="panel-head"><h3>About this palette</h3></div>
          <p class="note" data-summary>Pick a base color, harmony and mood. Lock any swatch to keep it while you generate.</p>
        </div>
      </div>
      <div class="tool-stack">
        <div class="panel" data-palette-panel>
          <div class="panel-head"><h2>Your palette</h2><span class="note" data-count></span></div>
          <div data-editor></div>
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Saved palettes</h3><a class="btn btn-sm" href="/library/">Open library ${icon("arrow-up-right")}</a></div>
          <div data-saved class="saved-grid"></div>
        </div>
      </div>
    </div>`;

  const controls = $("[data-controls]", root);
  let seedHex = S.readShareHash()[0] || S.readJSON(S.KEY.last, {}).hex || "#4F46E5";
  let size = S.readJSON(S.KEY.last, {}).n || 5;
  let mode = "analogous";
  let mood = "balanced";

  const base = colorField("Base color", seedHex, () => refresh());
  const sizeCtrl = sliderField("Colors", 2, 10, size, (v) => { size = v; refresh(); });
  const harmony = selectField("Harmony", Object.keys(P.HARMONIES).map((k) => [k, k.replace(/-/g, " ")]), mode, (v) => { mode = v; refresh(); });
  const moodCtrl = selectField("Mood", Object.keys(P.MOODS).map((k) => [k, k]), mood, (v) => { mood = v; refresh(); });
  controls.append(base.el, sizeCtrl.el, harmony.el, moodCtrl.el);

  const editor = paletteEditor([], {
    max: 10,
    onShuffle: () => generate(),
    newColor: () => P.generate({ n: 1, mode, mood, hue: Math.random() * 360, chroma: 0.16 })[0],
  });
  $("[data-editor]", root).append(editor.el);

  let history = [];
  let future = [];
  let current = [];

  function generate(jitter = true) {
    const b = baseFromHex(base.get());
    if (jitter) {
      b.hue = (b.hue + (Math.random() * 62 - 31) + 360) % 360;
      b.chroma = Math.min(0.3, Math.max(0.04, b.chroma * (0.82 + Math.random() * 0.36)));
    }
    const colors = regenerate(b, size, mode, mood, editor.getLocks(), current);
    if (current.length) { history.push(current); future = []; }
    current = colors;
    editor.set(colors);
    const locked = editor.getLocks().map((l, i) => l ? i + 1 : null).filter(Boolean);
    if (locked.length) {
      const next = regenerate(b, size, mode, mood, editor.getLocks(), colors);
      next.forEach((c, i) => { if (editor.getLocks()[i]) next[i] = colors[i]; });
      current = next;
      editor.set(next);
    }
    saveLast();
    updateSummary();
  }

  function saveLast() {
    S.writeJSON(S.KEY.last, { hex: base.get(), n: size, colors: editor.get(), created: Date.now() });
    renderSaved();
  }
  function updateSummary() {
    $("[data-summary]", root).textContent = `${size} colors · ${mode.replace(/-/g, " ")} harmony · ${mood} mood. Click a hex code to copy it, drag swatches to reorder, or lock a color before generating again.`;
    $("[data-count]", root).textContent = `${editor.get().length} colors`;
  }
  function refresh() { sizeCtrl.set(size); generate(false); }

  $("[data-generate]", root).addEventListener("click", generate);
  $("[data-undo]", root).addEventListener("click", () => {
    if (!history.length) { toast("Nothing to undo"); return; }
    future.push(editor.get());
    editor.set(history.pop());
    current = editor.get();
    saveLast();
  });
  $("[data-redo]", root).addEventListener("click", () => {
    if (!future.length) { toast("Nothing to redo"); return; }
    history.push(editor.get());
    editor.set(future.pop());
    current = editor.get();
    saveLast();
  });

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !/input|textarea|select|button/i.test(document.activeElement.tagName)) {
      e.preventDefault(); generate();
    }
  });

  const shared = S.readShareHash();
  if (shared.length) editor.set(shared);
  else generate();

  function renderSaved() {
    const wrap = $("[data-saved]", root);
    if (!wrap) return;
    const list = S.getSaved().slice(0, 6);
    if (!list.length) {
      wrap.innerHTML = `<p class="note">Nothing saved yet. Hit <strong>Save</strong> under your palette to keep it here.</p>`;
      return;
    }
    wrap.innerHTML = list.map((p) => `
      <div class="saved-card">
        <div class="sbars">${p.colors.map((c) => `<i style="background:${c}"></i>`).join("")}</div>
        <div class="sinfo"><span><strong>${S.esc(p.name)}</strong><span>${p.colors.length} colors</span></span>
          <button class="mini-icon" data-open="${p.id}" aria-label="Open ${S.esc(p.name)}">${icon("arrow-right")}</button>
        </div>
      </div>`).join("");
    wrap.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => {
      const item = S.getSaved().find((x) => x.id === b.dataset.open);
      if (item) { editor.set(item.colors); current = item.colors; updateSummary(); toast("Loaded " + item.name); }
    }));
  }
  renderSaved();
  updateSummary();
}

/* ---------- 2. explore ---------- */
function mountExplore(root) {
  root.innerHTML = `
    <div class="tool-stack">
      <div class="panel">
        <div class="inline-between">
          <div class="segmented" data-moods role="group" aria-label="Filter by mood"></div>
          <div class="inline grow" style="justify-content:flex-end">
            <input class="input" style="max-width:240px" type="search" placeholder="Search name, tag or hex…" data-search aria-label="Search palettes" />
          </div>
        </div>
      </div>
      <div class="gallery" data-gallery></div>
      <div class="empty-state" data-empty hidden>No palettes match that filter. Try “warm”, “pastel” or a hex code.</div>
    </div>`;
  const moods = ["all"].concat(Array.from(new Set(D.PALETTES.map((p) => p.mood))));
  const moodWrap = $("[data-moods]", root);
  let activeMood = "all";
  let query = "";
  moods.forEach((m) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = m === "all" ? "All palettes" : m;
    b.setAttribute("aria-pressed", String(m === activeMood));
    b.addEventListener("click", () => { activeMood = m; render(); });
    moodWrap.append(b);
  });
  $("[data-search]", root).addEventListener("input", debounce((e) => { query = e.target.value.toLowerCase(); render(); }, 140));

  function render() {
    const gallery = $("[data-gallery]", root);
    const list = D.PALETTES.filter((p) => {
      if (activeMood !== "all" && p.mood !== activeMood) return false;
      if (!query) return true;
      return (p.name + " " + p.tags.join(" ") + " " + p.colors.join(" ")).toLowerCase().includes(query);
    });
    gallery.innerHTML = list.map((p, i) => `
      <div class="pal-card-wrap">
        <a class="pal-card" href="/tools/color-palette-generator/#palette=${p.colors.map((c) => c.slice(1)).join("-")}" aria-label="Open ${S.esc(p.name)} in the generator">
          <div class="bars">${p.colors.map((c) => `<i style="background:${c}"></i>`).join("")}</div>
          <div class="meta"><strong>${S.esc(p.name)}</strong><span>${S.esc(p.mood)}</span></div>
        </a>
        <button class="mini-icon pal-save" type="button" data-save-colors="${p.colors.join(",")}" data-save-name="${S.esc(p.name)}" aria-label="Save ${S.esc(p.name)} to your library" title="Save palette">${icon("save")}</button>
      </div>`).join("");
    $("[data-empty]", root).hidden = list.length > 0;
    moodWrap.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String((b.textContent === "All palettes" ? "all" : b.textContent) === activeMood)));
  }
  $("[data-gallery]", root).addEventListener("click", (e) => {
    const save = e.target.closest("[data-save-colors]");
    if (!save) return;
    saveColors(save.dataset.saveColors.split(","), save.dataset.saveName);
  });
  render();
}

/* ---------- 3. AI (offline rule-based) ---------- */
const AI_HUES = [
  [/ocean|sea|coast|marine|aqua|water|beach/i, 205, "coastal blue"],
  [/forest|nature|leaf|plant|eco|organic|garden|moss/i, 145, "forest green"],
  [/sunset|sunrise|dusk|horizon|autumn|fall/i, 28, "sunset amber"],
  [/sun|sunny|golden|warm|honey|summer/i, 48, "golden yellow"],
  [/rose|pink|blush|romance|wedding|feminine|beauty/i, 345, "rose pink"],
  [/lavender|violet|purple|dream|magic|cosmic/i, 290, "lavender violet"],
  [/fire|red|energy|bold|sport|power|passion/i, 12, "vivid red"],
  [/mint|fresh|clean|health|medical|spa|wellness/i, 165, "mint green"],
  [/tech|cyber|future|digital|software|saas|startup/i, 240, "electric blue"],
  [/coffee|espresso|craft|wood|earth|clay|terracotta/i, 35, "warm clay"],
  [/night|dark|space|noir|midnight|luxury|premium/i, 265, "deep violet"],
  [/candy|playful|kids|fun|pop|sweet|birthday/i, 320, "candy magenta"],
  [/minimal|clean|neutral|calm|quiet|studio/i, 220, "muted slate"],
  [/retro|vintage|70s|80s|arcade|neon/i, 310, "retro magenta"],
  [/finance|trust|corporate|bank|insurance/i, 215, "trust blue"],
  [/food|restaurant|appetite|bakery|kitchen/i, 18, "appetite orange"],
];
const AI_MOODS = [
  [/pastel|soft|light|gentle|airy/i, "pastel"],
  [/dark|deep|night|moody|noir/i, "deep"],
  [/vivid|bold|neon|bright|electric|vibrant/i, "vivid"],
  [/muted|subtle|quiet|minimal|earth/i, "muted"],
  [/fresh|airy|clean|bright|light/i, "airy"],
];
function aiParse(text) {
  const t = text || "";
  let hue = 235, label = "balanced blue";
  for (const [re, h, name] of AI_HUES) if (re.test(t)) { hue = h; label = name; break; }
  let mood = "balanced";
  for (const [re, m] of AI_MOODS) if (re.test(t)) { mood = m; break; }
  const want = t.match(/(\d+)\s*(?:colou?rs?|swatches?|tones?)/i);
  const n = want ? Math.max(2, Math.min(10, Number(want[1]))) : 5;
  let mode = "analogous";
  if (/complement|contrast|opposite/i.test(t)) mode = "complementary";
  if (/triad/i.test(t)) mode = "triadic";
  if (/tetra|square/i.test(t)) mode = "tetradic";
  if (/mono|single hue|one hue/i.test(t)) mode = "monochromatic";
  if (/split/i.test(t)) mode = "split-complement";
  return { hue, label, mood, n, mode };
}
function mountAI(root) {
  root.innerHTML = `
    <div class="split">
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Describe your palette</h2></div>
          <div class="field"><label for="aiPrompt">Brand, mood or scene</label>
            <textarea class="textarea" id="aiPrompt" rows="4" placeholder="e.g. calm coastal spa with soft sand tones">calm coastal spa with soft sand tones</textarea>
          </div>
          <div class="pill-group" data-examples style="margin-top:10px"></div>
          <button class="btn btn-primary btn-block" data-run style="margin-top:12px">${icon("sparkles")} Suggest a palette</button>
          <p class="note" style="margin-top:10px">${icon("info")} Offline rule-based engine. Your words map to hue families, mood and harmony — not a hosted generative model. Nothing is uploaded.</p>
        </div>
        <div class="panel panel-soft">
          <div class="panel-head"><h3>Interpretation</h3></div>
          <div data-explain class="note">Type a description to see how it is interpreted.</div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Suggested palette</h2><span class="badge">${icon("zap")} Rule-based</span></div>
        <div data-result></div>
      </div>
    </div>`;
  const examples = ["calm coastal spa", "bold retro arcade", "luxury midnight brand", "fresh mint health app", "warm coffee shop", "playful candy packaging"];
  $("[data-examples]", root).innerHTML = examples.map((e) => `<button class="pill" type="button" data-example="${e}">${e}</button>`).join("");
  const box = resultBox({ name: "AI palette" });
  $("[data-result]", root).append(box);
  function run(text) {
    const parsed = aiParse(text);
    const colors = P.generate({ n: parsed.n, mode: parsed.mode, mood: parsed.mood, hue: parsed.hue, chroma: 0.15 });
    box._set(colors, "AI palette — " + (text || "suggestion").slice(0, 40));
    $("[data-explain]", root).innerHTML = `
      <dl class="form-grid" style="gap:8px">
        <div class="inline-between"><span>Hue family</span><strong>${S.esc(parsed.label)} (${Math.round(parsed.hue)}°)</strong></div>
        <div class="inline-between"><span>Mood</span><strong>${S.esc(parsed.mood)}</strong></div>
        <div class="inline-between"><span>Harmony</span><strong>${parsed.mode.replace("-", " ")}</strong></div>
        <div class="inline-between"><span>Colors</span><strong>${parsed.n}</strong></div>
      </dl>`;
    historyList("palette-studio:ai-history:v1", colors[0]);
  }
  $("[data-run]", root).addEventListener("click", () => run($("#aiPrompt", root).value));
  $("[data-examples]", root).addEventListener("click", (e) => {
    const b = e.target.closest("[data-example]");
    if (!b) return;
    $("#aiPrompt", root).value = b.dataset.example;
    run(b.dataset.example);
  });
  $("#aiPrompt", root).addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") run(e.target.value);
  });
  run("calm coastal spa with soft sand tones");
}

/* ---------- 4. harmony ---------- */
function mountHarmony(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-base></div>
        <div data-size></div>
        <p class="note">Every harmony is generated in OKLCH so hues are perceptually evenly spaced. Click any swatch to copy it, or open a row in the generator.</p>
        <div class="form-grid" data-extra></div>
      </div>
      <div class="panel"><div class="tool-stack" data-rows></div></div>
    </div>`;
  let hex = "#4F46E5";
  let n = 5;
  $("[data-base]", root).append(colorField("Base color", hex, (v) => { hex = v; render(); }).el);
  $("[data-size]", root).append(sliderField("Colors per harmony", 3, 7, n, (v) => { n = v; render(); }).el);
  const names = { analogous: "Analogous", monochromatic: "Monochromatic", complementary: "Complementary", "split-complement": "Split complementary", triadic: "Triadic", tetradic: "Tetradic", square: "Square" };
  function render() {
    const o = CM.hexToOklch(hex);
    const rows = $("[data-rows]", root);
    rows.innerHTML = Object.keys(names).map((mode) => {
      const colors = P.generate({ n, mode, mood: "balanced", hue: o.H, chroma: Math.min(o.C, 0.2) });
      return `<div class="panel panel-soft" style="padding:12px">
        <div class="inline-between" style="margin-bottom:8px">
          <strong style="font-size:0.8rem">${names[mode]}</strong>
          <div class="inline">
            <button class="mini-icon" data-copy="${colors.join(", ")}" aria-label="Copy ${names[mode]}">${icon("copy")}</button>
            <button class="mini-icon" data-save-colors="${colors.join(",")}" data-save-name="${names[mode]} harmony" aria-label="Save ${names[mode]} to library">${icon("save")}</button>
            <a class="mini-icon" href="/tools/color-palette-generator/#palette=${colors.map((c) => c.slice(1)).join("-")}" aria-label="Open ${names[mode]} in generator">${icon("arrow-up-right")}</a>
          </div>
        </div>
        <div class="swatch-strip">${colors.map((c) => `<button class="swatch-chip" data-copy="${c.toUpperCase()}" style="background:${c};color:${S.textOn(c)}"><span class="sw-hex">${c.toUpperCase()}</span></button>`).join("")}</div>
      </div>`;
    }).join("");
  }
  $("[data-rows]", root).addEventListener("click", (e) => {
    const save = e.target.closest("[data-save-colors]");
    if (!save) return;
    saveColors(save.dataset.saveColors.split(","), save.dataset.saveName);
  });
  render();
}

/* ---------- 5. variations ---------- */
function mountVariations(root) {
  root.innerHTML = `
    <div class="tool-stack">
      <div class="panel">
        <div class="split-even">
          <div data-base></div>
          <div class="form-grid" data-sliders></div>
        </div>
      </div>
      <div class="tool-stack" data-variants></div>
    </div>`;
  let hex = "#4F46E5";
  const state = { light: 0, chroma: 0, hue: 0, contrast: 0 };
  $("[data-base]", root).append(colorField("Base color", hex, (v) => { hex = v; render(); }).el);
  const sliders = $("[data-sliders]", root);
  sliders.append(
    sliderField("Lightness shift", -40, 40, 0, (v) => { state.light = v; render(); }, 1, "%").el,
    sliderField("Chroma shift", -60, 60, 0, (v) => { state.chroma = v; render(); }, 1, "%").el,
    sliderField("Hue rotation", -60, 60, 0, (v) => { state.hue = v; render(); }, 1, "°").el,
    sliderField("Contrast spread", 0, 60, 0, (v) => { state.contrast = v; render(); }, 1, "%").el
  );
  const recipes = [
    ["Original", () => 0, () => 0, () => 0],
    ["Lighter", () => 0.14, () => -0.1, () => 0],
    ["Darker", () => -0.16, () => -0.05, () => 0],
    ["Warmer", () => 0, () => 0, () => 18],
    ["Cooler", () => 0, () => 0, () => -18],
    ["Muted", () => 0, () => -0.55, () => 0],
    ["Vivid", () => 0, () => 0.45, () => 0],
    ["High contrast", () => 0, () => 0, () => 0, () => 0.4],
  ];
  function shift(hex2, dl, dc, dh, spread, offset) {
    const o = CM.hexToOklch(hex2);
    if (!o) return hex2;
    const L = S.clamp(o.L + dl + (state.light / 100) + (offset || 0), 0.05, 0.98);
    const C = S.clamp(o.C * (1 + dc + state.chroma / 100), 0, 0.4);
    const H = o.H + dh + state.hue;
    return CM.oklchToHex(L, C, H);
  }
  function render() {
    const o = CM.hexToOklch(hex);
    const base = P.generate({ n: 5, mode: "analogous", mood: "balanced", hue: o.H, chroma: Math.min(o.C, 0.2) });
    const mid = (base.length - 1) / 2;
    const wrap = $("[data-variants]", root);
    wrap.innerHTML = recipes.map(([name, dl, dc, dh, spread]) => {
      const spreadAmount = spread ? spread() : 0;
      const colors = base.map((c, i) => {
        const offset = spreadAmount && mid ? ((i - mid) / mid) * spreadAmount * 0.5 : 0;
        return shift(c, dl(), dc(), dh(), spreadAmount, offset);
      });
      return `<div class="panel">
        <div class="inline-between" style="margin-bottom:8px"><strong style="font-size:0.82rem">${name}</strong>
          <div class="inline"><button class="mini-icon" data-copy="${colors.join(", ")}" aria-label="Copy ${name}">${icon("copy")}</button>
          <button class="mini-icon" data-save-colors="${colors.join(",")}" data-save-name="${name} variation" aria-label="Save ${name} to library">${icon("save")}</button>
          <a class="mini-icon" href="/tools/color-palette-generator/#palette=${colors.map((c) => c.slice(1)).join("-")}" aria-label="Open ${name} in generator">${icon("arrow-up-right")}</a></div>
        </div>
        <div class="palette-bars" style="min-height:74px">${colors.map((c) => `<div class="pbar" style="background:${c};color:${S.textOn(c)}" data-copy="${c.toUpperCase()}"><button class="hex" type="button">${c.toUpperCase()}</button></div>`).join("")}</div>
      </div>`;
    }).join("");
  }
  $("[data-variants]", root).addEventListener("click", (e) => {
    const save = e.target.closest("[data-save-colors]");
    if (!save) return;
    saveColors(save.dataset.saveColors.split(","), save.dataset.saveName);
  });
  render();
}

/* ---------- 6. random color ---------- */
const RANDOM_FORMATS = ["hex", "hexa", "rgb", "hsl", "hsv", "cmyk", "lab", "lch", "oklab", "oklch", "xyz", "hwb"];
function randomHex() {
  const a = new Uint8Array(3);
  (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.set([Math.random() * 256, Math.random() * 256, Math.random() * 256]);
  return S.rgb255ToHex(a[0], a[1], a[2]);
}
function mountRandom(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-swatch style="border-radius:14px;min-height:240px;display:flex;flex-direction:column;justify-content:flex-end;padding:20px">
          <strong style="font-size:clamp(1.6rem,4vw,2.6rem);font-family:var(--font-mono);letter-spacing:-0.03em" data-hex>#000000</strong>
          <span data-name style="font-size:0.8rem;opacity:0.75;margin-top:4px"></span>
        </div>
        <div class="inline">
          <button class="btn btn-primary grow" data-gen>${icon("shuffle")} New random color</button>
          <button class="btn" data-use>${icon("palette")} Build palette</button>
        </div>
        <div class="inline">
          <button class="btn btn-sm" data-copy-hex>${icon("copy")} Copy hex</button>
          <button class="btn btn-sm" data-save>${icon("heart")} Favourite</button>
        </div>
        <p class="note">Press <kbd>Space</kbd> for a new color. Randomness comes from <code>crypto.getRandomValues</code> when available.</p>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>All formats</h2><span class="note">Click to copy</span></div>
          <div data-formats class="form-grid"></div>
        </div>
        <div class="panel panel-soft">
          <div class="panel-head"><h3>Recent colors</h3></div>
          <div class="history-strip" data-history></div>
        </div>
      </div>
    </div>`;
  let hex = randomHex();
  const historyKey = "palette-studio:random-history:v1";
  function render() {
    const sw = $("[data-swatch]", root);
    sw.style.background = hex;
    sw.style.color = S.textOn(hex);
    $("[data-hex]", root).textContent = hex.toUpperCase();
    $("[data-name]", root).textContent = CM.nameColor(hex);
    $("[data-formats]", root).innerHTML = RANDOM_FORMATS.map((f) => `
      <div class="fmt-row">
        <span class="fmt-label">${f}</span>
        <button class="pill fmt-pill mono" type="button" data-copy="${S.esc(S.formatColor(hex, f))}" title="Copy ${f} value" aria-label="Copy ${f} value ${S.esc(S.formatColor(hex, f))}"><span class="fmt-value">${S.esc(S.formatColor(hex, f))}</span>${icon("copy")}</button>
      </div>`).join("");
    const hist = S.readJSON(historyKey, []);
    $("[data-history]", root).innerHTML = hist.map((c) => `<button class="hchip" data-copy="${c}" style="background:${c}" aria-label="Copy ${c}" title="${c}"></button>`).join("") || '<span class="note">No history yet.</span>';
  }
  function next() {
    hex = randomHex();
    historyList(historyKey, hex);
    render();
    const url = new URL(location.href);
    // keep shareable state without adding history entries
    history.replaceState(null, "", location.pathname + "#color=" + hex.slice(1));
  }
  $("[data-gen]", root).addEventListener("click", next);
  $("[data-use]", root).addEventListener("click", () => { location.href = "/tools/color-palette-generator/#palette=" + hex.slice(1); });
  $("[data-copy-hex]", root).addEventListener("click", () => StudioUI.copy(hex.toUpperCase()));
  $("[data-save]", root).addEventListener("click", () => {
    const list = S.readJSON("palette-studio:favourites:v1", []);
    const nextList = [hex].concat(list.filter((c) => c !== hex)).slice(0, 60);
    S.writeJSON("palette-studio:favourites:v1", nextList);
    toast("Added to favourites");
  });
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !/input|textarea|select|button/i.test(document.activeElement.tagName)) { e.preventDefault(); next(); }
  });
  const m = (location.hash || "").match(/color=([0-9a-f]{6})/i);
  if (m) hex = "#" + m[1];
  else historyList(historyKey, hex);
  render();
}

/* ---------- 7. text palette ---------- */
function hashText(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}
function mountTextPalette(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div class="field"><label for="tpText">Your text</label>
          <textarea class="textarea" id="tpText" rows="4" maxlength="180" placeholder="Brand name, sentence or tagline">Palette Studio</textarea>
        </div>
        <div data-count></div>
        <button class="btn btn-primary" data-run>${icon("wand")} Generate from text</button>
        <p class="note">The same text always produces the same palette. The generator hashes the characters, then maps the hash to a hue, chroma and lightness spread.</p>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Deterministic palette</h2><span class="badge mono" data-hash></span></div>
        <div data-result></div>
      </div>
    </div>`;
  let n = 5;
  $("[data-count]", root).append(sliderField("Colors", 2, 8, n, (v) => { n = v; run(); }).el);
  const box = resultBox({ name: "Text palette" });
  $("[data-result]", root).append(box);
  function run() {
    const text = $("#tpText", root).value.trim() || "Palette Studio";
    const h = hashText(text);
    const hue = h % 360;
    const chroma = 0.08 + ((h >> 8) % 14) / 100;
    const mode = ["analogous", "triadic", "complementary", "split-complement"][h % 4];
    const mood = ["balanced", "pastel", "muted", "vivid", "deep"][(h >> 4) % 5];
    const colors = P.generate({ n, mode, mood, hue, chroma });
    box._set(colors, text.slice(0, 40));
    $("[data-hash]", root).textContent = "hash " + h.toString(36).slice(0, 6);
  }
  $("#tpText", root).addEventListener("input", debounce(run, 220));
  $("[data-run]", root).addEventListener("click", run);
  run();
}

/* ---------- 8. image palette ---------- */
function mountImagePalette(root) {
  root.innerHTML = `
    <div class="split split-wide">
      <div class="tool-stack">
        <div data-drop></div>
        <div class="panel" data-controls hidden>
          <div class="form-grid" data-sliders></div>
          <button class="btn btn-primary btn-block" data-extract style="margin-top:10px">${icon("palette")} Extract palette</button>
        </div>
        <p class="note">${icon("eye-off")} Images are decoded and sampled locally with the File API and canvas. Nothing is uploaded.</p>
      </div>
      <div class="tool-stack">
        <div class="panel" data-preview-panel hidden>
          <div class="panel-head"><h2>Source image</h2><span class="note" data-dim></span></div>
          <div class="canvas-wrap"><canvas data-canvas></canvas></div>
        </div>
        <div class="panel">
          <div class="panel-head"><h2>Extracted palette</h2><span class="note">Click a swatch to copy</span></div>
          <div data-result><p class="note">Upload an image to extract its dominant colors.</p></div>
        </div>
      </div>
    </div>`;
  let count = 6;
  let img = null;
  const drop = fileDrop({ title: "Drop a photo or click to upload", onFile: handle });
  $("[data-drop]", root).append(drop.el);
  const sliders = $("[data-sliders]", root);
  const countCtrl = sliderField("Colors to extract", 2, 12, count, (v) => { count = v; if (img) extract(); });
  sliders.append(countCtrl.el);
  $("[data-controls]", root).hidden = false;

  async function handle(file) {
    try {
      img = await loadImageFile(file);
      $("[data-preview-panel]", root).hidden = false;
      $("[data-dim]", root).textContent = img.width + " × " + img.height;
      const canvas = $("[data-canvas]", root);
      const scale = Math.min(1, 900 / img.width, 520 / img.height);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      extract();
      toast("Image loaded locally");
    } catch (e) { toast(e.message || "Could not load that image"); }
  }
  function extract() {
    const source = S.imageToCanvas(img, 320);
    const pixels = S.pixelsFromCanvas(source);
    const colors = S.medianCut(pixels, count);
    const box = resultBox({ name: "Image palette" });
    const mountEl = $("[data-result]", root);
    mountEl.innerHTML = "";
    box._set(colors);
    mountEl.append(box);
    mountEl.insertAdjacentHTML("beforeend", `<p class="note" style="margin-top:8px">Sampled ${pixels.length.toLocaleString()} opaque pixels with median-cut quantization.</p>`);
  }
}

export const tools = {
  "color-palette-generator": { mount: mountGenerator },
  "explore-palettes": { mount: mountExplore },
  "ai-palette-generator": { mount: mountAI },
  "color-harmony": { mount: mountHarmony },
  "palette-variations": { mount: mountVariations },
  "random-color": { mount: mountRandom },
  "text-palette": { mount: mountTextPalette },
  "image-palette": { mount: mountImagePalette },
};
