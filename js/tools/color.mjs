/* Color tools: picker, converter, scales, mixer, names, meaning, similar, wheel. */
import { StudioUI, icon, toast } from "../shell.mjs";
import { S, D, $, colorField, sliderField, selectField, resultBox } from "./common.mjs";

const CM = window.ColorMath;
const P = window.Palette;

/* ---------- expanded color-name search ---------- */
const NAME_RESULT_LIMIT = 60;
let extraNamesPromise = null;

function normalizeName(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9#]+/g, " ")
    .trim();
}

function loadExtraNames() {
  if (!extraNamesPromise) {
    extraNamesPromise = import("../color-name-data.mjs")
      .then((mod) => String(mod.COLOR_NAMES || "").split("\n").map((line) => {
        const tab = line.indexOf("\t");
        if (tab < 1) return null;
        const name = line.slice(0, tab).trim();
        const hex = line.slice(tab + 1).trim().toUpperCase();
        if (!name || !/^#[0-9A-F]{6}$/.test(hex)) return null;
        return { name, hex, key: normalizeName(name) };
      }).filter(Boolean))
      .catch(() => []);
  }
  return extraNamesPromise;
}

function nameMatchScore(key, q) {
  if (!key || !q) return 99;
  if (key === q) return 0;
  if (key.startsWith(q)) return 1;
  if (key.startsWith(q + " ") || key.endsWith(" " + q) || key.includes(" " + q + " ")) return 2;
  if (key.includes(q)) return 3;
  const parts = q.split(" ").filter(Boolean);
  if (parts.length > 1 && parts.every((part) => key.includes(part))) return 4;
  return 99;
}

function editDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  // Optimal string alignment: counts an adjacent transposition ("tomaot")
  // as one edit, so typos rank the intended name above unrelated words.
  let prev2 = null;
  let prev = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    const curr = new Array(b.length + 1);
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, prev2[j - 2] + 1);
      }
      curr[j] = value;
    }
    prev2 = prev;
    prev = curr;
  }
  return prev[b.length];
}

function fuzzyNameScore(item, q) {
  const max = q.length <= 4 ? 1 : 2;
  let best = 99;
  if (Math.abs(item.key.length - q.length) <= max + 6) best = Math.min(best, editDistance(q, item.key));
  for (const word of item.key.split(" ")) {
    if (!word || Math.abs(word.length - q.length) > max) continue;
    best = Math.min(best, editDistance(q, word));
    if (best === 0) break;
  }
  return best <= max ? best : 99;
}

function formatsGrid(hex, alpha = 1) {
  const formats = [
    ["hex", "HEX"], ["hexa", "HEXA"], ["rgb", "RGB"], ["hsl", "HSL"], ["hsv", "HSV / HSB"],
    ["cmyk", "CMYK"], ["lab", "CIELAB"], ["lch", "LCH"], ["oklab", "OKLAB"],
    ["oklch", "OKLCH"], ["xyz", "XYZ"], ["hwb", "HWB"],
  ];
  return `<div class="form-grid two">${formats.map(([f, label]) => {
    const value = S.formatColor(hex, f, alpha);
    return `<div class="field"><span class="label">${label}</span>
      <button class="pill fmt-pill mono" type="button" data-copy="${S.esc(value)}" title="Copy ${label} value" aria-label="Copy ${label} value ${S.esc(value)}">
        <span class="fmt-value">${S.esc(value)}</span>${icon("copy")}
      </button>
    </div>`;
  }).join("")}</div>`;
}

/* ---------- 9. picker ---------- */
function mountPicker(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-color></div>
        <div class="form-grid" data-sliders></div>
        <div class="inline">
          <button class="btn btn-sm" data-copy-current>${icon("copy")} Copy hex</button>
          <button class="btn btn-sm" data-reset>${icon("rotate")} Reset</button>
        </div>
        <p class="note">The native picker, hex field and sliders stay in sync. Values are converted with standard sRGB math.</p>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Preview</h2><span class="note">Text uses the best-contrast ink</span></div>
          <div data-preview style="border-radius:12px;padding:22px;min-height:150px;display:flex;flex-direction:column;justify-content:center;gap:6px">
            <strong style="font-size:1.4rem;letter-spacing:-0.03em" data-pv-hex>#000000</strong>
            <p style="font-size:0.85rem" data-pv-name></p>
            <p style="font-size:0.78rem;opacity:0.8">The quick brown fox jumps over the lazy dog.</p>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head"><h2>Every format</h2></div>
          <div data-formats></div>
        </div>
      </div>
    </div>`;
  let hex = (location.hash.match(/color=([0-9a-f]{6})/i) || [])[1] || "4F46E5";
  hex = "#" + hex.replace("#", "");
  const field = colorField("Color", hex, (v) => set(v));
  const sliderWrap = $("[data-sliders]", root);
  let h = CM.hexToHsl(hex).h, s = CM.hexToHsl(hex).s, l = CM.hexToHsl(hex).l;
  const hue = sliderField("Hue", 0, 360, Math.round(h), (v) => { h = v; updateFromHsl(); }, 1, "°");
  const sat = sliderField("Saturation", 0, 100, Math.round(s), (v) => { s = v; updateFromHsl(); }, 1, "%");
  const lig = sliderField("Lightness", 0, 100, Math.round(l), (v) => { l = v; updateFromHsl(); }, 1, "%");
  sliderWrap.append(hue.el, sat.el, lig.el);
  $("[data-color]", root).append(field.el);

  function set(v) {
    hex = v;
    const hsl = CM.hexToHsl(hex);
    h = hsl.h; s = hsl.s; l = hsl.l;
    hue.set(Math.round(h)); sat.set(Math.round(s)); lig.set(Math.round(l));
    field.set(hex, true);
    paint();
  }
  function updateFromHsl() {
    hex = CM.hslToHex(h, s, l);
    field.set(hex, true);
    paint();
  }
  function paint() {
    const pv = $("[data-preview]", root);
    pv.style.background = hex;
    pv.style.color = S.textOn(hex);
    $("[data-pv-hex]", root).textContent = hex.toUpperCase();
    $("[data-pv-name]", root).textContent = CM.nameColor(hex);
    $("[data-formats]", root).innerHTML = formatsGrid(hex);
    history.replaceState(null, "", location.pathname + "#color=" + hex.slice(1));
  }
  $("[data-copy-current]", root).addEventListener("click", () => StudioUI.copy(hex.toUpperCase()));
  $("[data-reset]", root).addEventListener("click", () => set("#4F46E5"));
  paint();
}

/* ---------- 10. converter ---------- */
function mountConverter(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div class="field"><label for="cvInput">Color in any format</label>
          <input class="input mono" id="cvInput" value="oklch(62% 0.22 274)" spellcheck="false" autocomplete="off" aria-describedby="cvHelp" />
        </div>
        <p class="note" id="cvHelp">Try <code>#4F46E5</code>, <code>rgb(79 70 229)</code>, <code>hsl(243 75% 59%)</code>, <code>cmyk(66 69 0 10)</code>, <code>oklch(62% 0.22 274)</code>, <code>lab(45 40 -70)</code> or <code>hwb(243 31% 10%)</code>.</p>
        <div class="inline">
          <button class="btn btn-primary" data-convert>${icon("repeat")} Convert</button>
          <button class="btn" data-copy-all>${icon("copy")} Copy all</button>
        </div>
        <div class="pill-group" data-examples></div>
        <p class="note" data-status></p>
      </div>
      <div class="tool-stack">
        <div class="panel"><div class="panel-head"><h2>Result</h2><span class="note" data-original></span></div>
          <div style="border-radius:12px;padding:20px;margin-bottom:14px" data-preview><strong data-pv-hex style="font-size:1.5rem;font-family:var(--font-mono)"></strong></div>
          <div data-formats></div>
        </div>
        <div class="panel panel-soft">
          <div class="panel-head"><h3>CSS snippet</h3><button class="mini-icon" data-copy-css aria-label="Copy CSS">${icon("copy")}</button></div>
          <pre class="mono" style="margin:0;font-size:0.76rem" data-css></pre>
        </div>
      </div>
    </div>`;
  const input = $("#cvInput", root);
  let current = null;
  const examples = ["#4F46E5", "rgb(79 70 229)", "hsl(243 75% 59%)", "oklch(62% 0.22 274)", "lab(45 40 -70)", "cmyk(66 69 0 10)"];
  $("[data-examples]", root).innerHTML = examples.map((e) => `<button class="pill mono" type="button" data-ex="${e}">${e}</button>`).join("");
  function convert() {
    const raw = input.value.trim();
    const parsed = S.parseColor(raw);
    const status = $("[data-status]", root);
    if (!parsed) {
      current = null;
      status.textContent = "Could not parse that value. Check the syntax and try again.";
      status.style.color = "var(--bad)";
      $("[data-formats]", root).innerHTML = "";
      $("[data-pv-hex]", root).textContent = "Invalid";
      $("[data-preview]", root).style.background = "var(--surface-3)";
      $("[data-css]", root).textContent = "";
      return;
    }
    current = parsed;
    status.textContent = "Parsed successfully" + (parsed.alpha < 1 ? ` with alpha ${S.clamp(parsed.alpha, 0, 1).toFixed(2)}` : "") + ".";
    status.style.color = "var(--ok)";
    const pv = $("[data-preview]", root);
    pv.style.background = parsed.hex;
    pv.style.color = S.textOn(parsed.hex);
    $("[data-pv-hex]", root).textContent = parsed.hex.toUpperCase();
    $("[data-original]", root).textContent = raw;
    $("[data-formats]", root).innerHTML = formatsGrid(parsed.hex, parsed.alpha);
    $("[data-css]", root).textContent = `color: ${S.formatColor(parsed.hex, "oklch", parsed.alpha)}; /* ${parsed.hex.toUpperCase()} */`;
    history.replaceState(null, "", location.pathname + "#color=" + parsed.hex.slice(1));
  }
  $("[data-convert]", root).addEventListener("click", convert);
  input.addEventListener("input", S.debounce(convert, 260));
  $("[data-examples]", root).addEventListener("click", (e) => {
    const b = e.target.closest("[data-ex]");
    if (b) { input.value = b.dataset.ex; convert(); }
  });
  $("[data-copy-all]", root).addEventListener("click", () => {
    if (!current) return;
    StudioUI.copy(RANDOM_FORMATS.map((f) => S.formatColor(current.hex, f, current.alpha)).join("\n"), "All formats copied");
  });
  $("[data-copy-css]", root).addEventListener("click", () => current && StudioUI.copy($("[data-css]", root).textContent));
  const m = (location.hash.match(/color=([0-9a-f]{6})/i) || [])[1];
  if (m) input.value = "#" + m;
  convert();
}
const RANDOM_FORMATS = ["hex", "hexa", "rgb", "hsl", "hsv", "cmyk", "lab", "lch", "oklab", "oklch", "xyz", "hwb"];

/* ---------- scales: shades / tints / tones ---------- */
function mountScale(root, kind) {
  const labels = { shade: "Shades", tint: "Tints", tone: "Tones" };
  const targets = { shade: "#000000", tint: "#FFFFFF", tone: "#808080" };
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-base></div>
        <div data-steps></div>
        <div class="inline">
          <button class="btn btn-sm" data-copy-scale>${icon("copy")} Copy scale</button>
          <button class="btn btn-sm" data-open>${icon("palette")} Open in generator</button>
        </div>
        <p class="note">${kind === "shade" ? "Shades mix toward black." : kind === "tint" ? "Tints mix toward white." : "Tones mix toward neutral gray."} Mixing happens in OKLab, so the midpoint stays clean instead of turning muddy.</p>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>${labels[kind]} of your color</h2><span class="note" data-count></span></div>
          <div class="scale-row" data-scale></div>
          <p class="note" style="margin-top:10px">Click any step to copy its hex value. Suggested text color is shown on each step.</p>
        </div>
        <div class="panel panel-soft">
          <div class="panel-head"><h3>Usage notes</h3></div>
          <p class="note">${kind === "shade" ? "Use 700–950 for text and pressed states, 100–300 for subtle borders and backgrounds." : kind === "tint" ? "Use 50–200 for page and card surfaces, 300–500 for hover fills and dividers." : "Tones are ideal for large surfaces, empty states and secondary UI where vivid color would compete."}</p>
        </div>
      </div>
    </div>`;
  let hex = "#4F46E5";
  let steps = 11;
  const base = colorField("Base color", hex, (v) => { hex = v; render(); });
  $("[data-base]", root).append(base.el);
  const stepSeg = document.createElement("div");
  stepSeg.className = "segmented";
  [5, 9, 11].forEach((n) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = n + " steps"; b.setAttribute("aria-pressed", String(n === steps));
    b.addEventListener("click", () => { steps = n; stepSeg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(Number(x.textContent.split(" ")[0]) === steps))); render(); });
    stepSeg.append(b);
  });
  $("[data-steps]", root).append(stepSeg);
  let scale = [];
  function render() {
    scale = [];
    for (let i = 0; i < steps; i++) {
      const t = steps === 1 ? 0 : i / (steps - 1);
      scale.push(S.mix(hex, targets[kind], t, "oklab"));
    }
    $("[data-count]", root).textContent = `${steps} steps`;
    $("[data-scale]", root).innerHTML = scale.map((c, i) => {
      const label = kind === "shade" ? [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950][i] || (i + 1) * 100 : String(i + 1) + "00";
      return `<button class="step" type="button" data-copy="${c}" style="background:${c};color:${S.textOn(c)}">
        <span class="sl">${label}</span><span class="sh">${c.toUpperCase()}</span>
      </button>`;
    }).join("");
    base.set(hex, true);
  }
  $("[data-copy-scale]", root).addEventListener("click", () => StudioUI.copy(scale.join(", "), labels[kind] + " copied"));
  $("[data-open]", root).addEventListener("click", () => { location.href = "/tools/color-palette-generator/#palette=" + scale.map((c) => c.slice(1)).join("-"); });
  render();
}

/* ---------- 14. mixer ---------- */
function mountMixer(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div class="form-grid two">
          <div data-a></div><div data-b></div>
        </div>
        <div data-ratio></div>
        <div data-space></div>
        <div class="inline">
          <button class="btn btn-sm" data-swap>${icon("repeat")} Swap</button>
          <button class="btn btn-sm" data-copy-result>${icon("copy")} Copy result</button>
        </div>
        <p class="note">RGB mixing averages light. OKLab mixing is perceptually even and keeps the midpoint vivid. HSL mixing walks hue and lightness separately.</p>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Mixed result</h2><span class="note" data-mix-note></span></div>
          <div data-result style="border-radius:14px;min-height:190px;display:flex;flex-direction:column;justify-content:flex-end;padding:18px">
            <strong data-result-hex style="font-family:var(--font-mono);font-size:1.7rem;letter-spacing:-0.03em"></strong>
            <span data-result-name style="font-size:0.8rem;opacity:0.75"></span>
          </div>
          <div class="inline" style="margin-top:10px">
            <button class="mini-icon" data-copy-result2 aria-label="Copy result">${icon("copy")}</button>
            <button class="mini-icon" data-save-result aria-label="Save colour">${icon("heart")}</button>
          </div>
        </div>
        <div class="panel"><div class="panel-head"><h3>Result formats</h3></div><div data-formats></div></div>
      </div>
    </div>`;
  let a = "#FF6B6B", b = "#4ECDC4", ratio = 50, space = "oklab";
  const fa = colorField("First color", a, (v) => { a = v; render(); });
  const fb = colorField("Second color", b, (v) => { b = v; render(); });
  $("[data-a]", root).append(fa.el); $("[data-b]", root).append(fb.el);
  $("[data-ratio]", root).append(sliderField("Mix ratio", 0, 100, ratio, (v) => { ratio = v; render(); }, 1, "%").el);
  $("[data-space]", root).append(selectField("Color space", [["oklab", "OKLab (perceptual)"], ["rgb", "RGB (legacy)"], ["hsl", "HSL"]], space, (v) => { space = v; render(); }).el);
  const result = { hex: "#000000", alpha: 1 };
  function hslMix(from, to, t) {
    const A = CM.hexToHsl(from), B = CM.hexToHsl(to);
    const diff = ((B.h - A.h + 540) % 360) - 180;
    return CM.hslToHex(A.h + diff * t, A.s + (B.s - A.s) * t, A.l + (B.l - A.l) * t);
  }
  function render() {
    result.hex = space === "hsl" ? hslMix(a, b, ratio / 100) : S.mix(a, b, ratio / 100, space);
    const pv = $("[data-result]", root);
    pv.style.background = result.hex;
    pv.style.color = S.textOn(result.hex);
    $("[data-result-hex]", root).textContent = result.hex.toUpperCase();
    $("[data-result-name]", root).textContent = CM.nameColor(result.hex);
    $("[data-mix-note]", root).textContent = `${ratio}% ${a.toUpperCase()} + ${100 - ratio}% ${b.toUpperCase()} · ${space.toUpperCase()}`;
    $("[data-formats]", root).innerHTML = formatsGrid(result.hex);
  }
  $("[data-swap]", root).addEventListener("click", () => { const t = a; a = b; b = t; fa.set(a, true); fb.set(b, true); render(); });
  $("[data-copy-result]", root).addEventListener("click", () => StudioUI.copy(result.hex.toUpperCase()));
  $("[data-copy-result2]", root).addEventListener("click", () => StudioUI.copy(result.hex.toUpperCase()));
  $("[data-save-result]", root).addEventListener("click", () => {
    const list = S.readJSON("palette-studio:favourites:v1", []);
    S.writeJSON("palette-studio:favourites:v1", [result.hex].concat(list.filter((c) => c !== result.hex)).slice(0, 60));
    toast("Added to favourites");
  });
  render();
}

/* ---------- 15. names ---------- */
function mountNames(root) {
  const CSS_NAMES = (D.NAMED || []).map((n) => ({ ...n, source: "css" }));
  const items = [];
  const seen = new Set();
  function addNames(list, source) {
    let added = 0;
    for (const n of list) {
      const key = n.key || normalizeName(n.name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      items.push({ name: n.name, hex: String(n.hex).toUpperCase(), key, source: n.source || source });
      added++;
    }
    return added;
  }
  addNames(CSS_NAMES, "css");
  const cssCount = items.length;
  let extraCount = 0;
  let extrasReady = false;
  let query = "";

  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-base></div>
        <div class="field"><label for="nmSearch" data-name-label>Search ${items.length} color names</label>
          <input class="input" id="nmSearch" type="search" placeholder="Try potato, sky blue, coffee or #ff6347" autocomplete="off" enterkeyhint="search" />
        </div>
        <div data-search-results aria-live="polite"><p class="note">Type a name, a word or a hex value. Searches names, partial words, common misspellings and hex codes.</p></div>
        <p class="note" data-name-source>Includes the ${cssCount} CSS keywords. The extended name dictionary loads in the background.</p>
        <div class="quick-colors" data-quick></div>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Closest CSS colors</h2><span class="note" data-gen-name></span></div>
          <div class="color-grid" data-matches></div>
        </div>
      </div>
    </div>`;
  let hex = "#4F46E5";
  const field = colorField("Color to name", hex, (v) => { hex = v; render(); });
  $("[data-base]", root).append(field.el);
  $("[data-quick]", root).innerHTML = ["#E11D48", "#F59E0B", "#10B981", "#0EA5E9", "#6366F1", "#111827", "#F5F5F4"].map((c) => `<button type="button" data-use-color="${c}" style="background:${c}" aria-label="Use ${c}"></button>`).join("");
  $("[data-quick]", root).addEventListener("click", (e) => {
    const b = e.target.closest("button[data-use-color]");
    if (b) { hex = b.dataset.useColor; field.set(hex, true); render(); }
  });
  function render() {
    const matches = S.nearestNamed(hex, 8);
    $("[data-gen-name]", root).textContent = CM.nameColor(hex);
    $("[data-matches]", root).innerHTML = matches.map((m) => `
      <button class="color-tile" type="button" data-copy="${m.hex}" style="background:${m.hex};color:${S.textOn(m.hex)}">
        <span class="ct-hex">${m.hex}</span><span class="ct-name">${S.esc(m.name)} · ${m.d.toFixed(3)}</span>
      </button>`).join("");
  }

  const searchInput = $("#nmSearch", root);
  const searchResults = $("[data-search-results]", root);
  const nameLabel = $("[data-name-label]", root);
  const sourceNote = $("[data-name-source]", root);

  function updateCounts() {
    nameLabel.textContent = `Search ${items.length.toLocaleString()} color names`;
    sourceNote.textContent = extrasReady
      ? `Includes the ${cssCount} CSS keywords plus ${extraCount.toLocaleString()} extended names from the color-name-list dictionary (MIT). The closest matches on the right are ranked in OKLab.`
      : `Includes the ${cssCount} CSS keywords. Loading the extended name dictionary…`;
  }

  function hexQuery(raw) {
    const cleaned = raw.replace(/^#/, "");
    const looks = /^[0-9a-f]{3}([0-9a-f]{3})?([0-9a-f]{2})?$/i.test(cleaned) && (raw.startsWith("#") || /[0-9]/.test(cleaned));
    if (!looks) return null;
    let h = cleaned.toLowerCase();
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    if (h.length === 8) h = h.slice(0, 6);
    return h.length === 6 ? "#" + h.toUpperCase() : null;
  }

  function rank(raw) {
    const q = normalizeName(raw);
    if (!q) return { list: [], mode: "empty", total: 0 };
    const direct = [];
    for (const item of items) {
      const s = nameMatchScore(item.key, q);
      if (s < 99) direct.push({ item, s });
    }
    if (direct.length) {
      direct.sort((a, b) => a.s - b.s || a.item.key.length - b.item.key.length || a.item.name.localeCompare(b.item.name));
      return { list: direct.slice(0, NAME_RESULT_LIMIT).map((x) => x.item), mode: "match", total: direct.length };
    }
    let fuzzy = [];
    for (const item of items) {
      const d = fuzzyNameScore(item, q);
      if (d < 99) fuzzy.push({ item, d });
    }
    if (fuzzy.length) {
      fuzzy.sort((a, b) => a.d - b.d || a.item.key.length - b.item.key.length || a.item.name.localeCompare(b.item.name));
      return { list: fuzzy.slice(0, 12).map((x) => x.item), mode: "fuzzy", total: fuzzy.length };
    }
    // Last resort: nearest spellings regardless of edit distance, so the
    // panel always suggests something instead of a dead end.
    const near = [];
    for (const item of items) {
      let best = 99;
      for (const word of item.key.split(" ")) {
        if (!word || Math.abs(word.length - q.length) > 4) continue;
        best = Math.min(best, editDistance(q, word));
      }
      if (best < 99) near.push({ item, d: best });
    }
    near.sort((a, b) => a.d - b.d || a.item.key.length - b.item.key.length || a.item.name.localeCompare(b.item.name));
    return { list: near.slice(0, 12).map((x) => x.item), mode: "near", total: near.length };
  }

  function renderList(list, meta) {
    const tiles = list.map((n) => {
      const source = n.source === "css" ? "" : " · extended";
      return `<button class="color-tile" type="button" data-pick="${n.hex}" title="Use ${S.esc(n.name)} ${n.hex}${source}" aria-label="Use ${S.esc(n.name)} ${n.hex}" style="background:${n.hex};color:${S.textOn(n.hex)}"><span class="ct-hex">${n.hex}</span><span class="ct-name">${S.esc(n.name)}${source}</span></button>`;
    }).join("");
    searchResults.innerHTML = `<p class="note search-count">${meta}</p><div class="color-grid">${tiles}</div>`;
    // On phones the on-screen keyboard can cover the results. Scroll the
    // first row into view as soon as a match exists.
    if (typeof searchResults.scrollIntoView === "function") {
      setTimeout(() => searchResults.scrollIntoView({ block: "nearest", behavior: "smooth" }), 30);
    }
  }

  function search() {
    const raw = searchInput.value.trim();
    query = raw;
    if (!raw) {
      searchResults.innerHTML = '<p class="note">Type a name, a word or a hex value. Searches names, partial words, common misspellings and hex codes.</p>';
      return;
    }
    const h = hexQuery(raw);
    if (h) {
      renderList(S.nearestNamed(h, 12, items), `Closest names to ${h}`);
      return;
    }
    const result = rank(raw);
    if (!result.list.length) {
      searchResults.innerHTML = '<p class="note">No color names are loaded yet. Give the dictionary a moment and try again.</p>';
      return;
    }
    const label = result.mode === "match"
      ? `${result.total.toLocaleString()} name${result.total === 1 ? "" : "s"} match “${S.esc(raw)}”`
      : result.mode === "fuzzy"
        ? `No exact name for “${S.esc(raw)}” — showing ${result.list.length} close spelling${result.list.length === 1 ? "" : "s"}`
        : `No close name for “${S.esc(raw)}” — showing the nearest spellings`;
    renderList(result.list, label);
  }

  searchInput.addEventListener("input", S.debounce(search, 120));
  searchInput.addEventListener("search", search);
  searchInput.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const first = searchResults.querySelector("[data-pick]");
    if (first) { e.preventDefault(); first.click(); }
  });
  searchResults.addEventListener("click", (e) => {
    const tile = e.target.closest("[data-pick]");
    if (!tile) return;
    hex = tile.dataset.pick;
    field.set(hex, true);
    render();
    toast(`Using ${hex.toUpperCase()}`);
  });

  updateCounts();
  loadExtraNames().then((extra) => {
    extraCount = addNames(extra, "extended");
    extrasReady = true;
    updateCounts();
    if (query) search();
  });
  render();
}

/* ---------- 16. meaning ---------- */
function mountMeaning(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-base></div>
        <div class="quick-colors" data-quick></div>
        <p class="note">Associations are cultural shortcuts from Western design practice. Context, audience and culture change meaning — treat this as a starting point, not a rule.</p>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Color profile</h2><span class="note" data-family></span></div>
          <div style="border-radius:12px;padding:22px;margin-bottom:14px" data-hero>
            <strong data-hex style="font-family:var(--font-mono);font-size:1.6rem"></strong>
            <p data-name style="font-size:0.95rem;margin-top:4px"></p>
          </div>
          <div class="form-grid two">
            <div class="info-card"><h3>Associations</h3><p class="note" data-assoc></p></div>
            <div class="info-card"><h3>Practical use</h3><p class="note" data-use></p></div>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Accessibility</h3></div>
          <div class="pass-grid" data-a11y></div>
        </div>
        <div class="panel"><div class="panel-head"><h3>Formats</h3></div><div data-formats></div></div>
      </div>
    </div>`;
  let hex = "#4F46E5";
  const field = colorField("Color", hex, (v) => { hex = v; render(); });
  $("[data-base]", root).append(field.el);
  $("[data-quick]", root).innerHTML = ["#DC2626", "#EA580C", "#CA8A04", "#16A34A", "#0D9488", "#2563EB", "#7C3AED", "#DB2777", "#78716C"].map((c) => `<button data-use-color="${c}" type="button" style="background:${c}" aria-label="Use ${c}"></button>`).join("");
  $("[data-quick]", root).addEventListener("click", (e) => { const b = e.target.closest("button[data-use-color]"); if (b) { hex = b.dataset.useColor; field.set(hex, true); render(); } });
  function render() {
    const family = D.hueFamily(hex);
    const meaning = D.MEANINGS[family] || D.MEANINGS.neutral;
    const hero = $("[data-hero]", root);
    hero.style.background = hex; hero.style.color = S.textOn(hex);
    $("[data-hex]", root).textContent = hex.toUpperCase();
    $("[data-name]", root).textContent = CM.nameColor(hex) + " · " + family;
    $("[data-family]", root).textContent = meaning.label + " family";
    $("[data-assoc]", root).textContent = meaning.assoc;
    $("[data-use]", root).textContent = meaning.use;
    const cw = S.contrast(hex, "#FFFFFF"), cb = S.contrast(hex, "#000000");
    const checks = [
      ["Text on white", cw, cw >= 4.5],
      ["Large text on white", cw, cw >= 3],
      ["Text on black", cb, cb >= 4.5],
      ["Large text on black", cb, cb >= 3],
    ];
    $("[data-a11y]", root).innerHTML = checks.map(([label, ratio, pass]) => `
      <div class="pass-item" style="background:var(--surface-2)">
        <span>${label}</span>
        <span class="${pass ? "ok" : "no"}">${ratio.toFixed(2)}:1 ${pass ? "✓" : "✕"}</span>
      </div>`).join("");
    $("[data-formats]", root).innerHTML = formatsGrid(hex);
  }
  render();
}

/* ---------- 17. similar ---------- */
function mountSimilar(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-base></div>
        <div data-spread></div>
        <div data-count></div>
        <p class="note">Variants shift lightness, chroma and hue by small perceptual amounts. The distance shown is Euclidean OKLab distance from the base color.</p>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Nearby colors</h2><span class="note" data-count-label></span></div>
        <div class="color-grid" data-grid></div>
      </div>
    </div>`;
  let hex = "#4F46E5", spread = 30, count = 24;
  const field = colorField("Base color", hex, (v) => { hex = v; render(); });
  $("[data-base]", root).append(field.el);
  $("[data-spread]", root).append(sliderField("Variation spread", 5, 80, spread, (v) => { spread = v; render(); }, 1, "%").el);
  $("[data-count]", root).append(sliderField("Number of colors", 12, 48, count, (v) => { count = v; render(); }, 1).el);
  function render() {
    const o = CM.hexToOklch(hex);
    const list = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = spread / 100;
      const L = S.clamp(o.L + Math.sin(a * 2) * r * 0.5, 0.05, 0.98);
      const C = S.clamp(o.C * (1 + Math.cos(a) * r), 0, 0.4);
      const H = o.H + Math.sin(a) * spread * 1.2;
      list.push({ hex: CM.oklchToHex(L, C, H) });
    }
    const uniq = Array.from(new Map(list.map((x) => [x.hex, x])).values()).slice(0, count);
    $("[data-count-label]", root).textContent = uniq.length + " colors";
    $("[data-grid]", root).innerHTML = uniq.map((x) => {
      const d = S.distance(hex, x.hex);
      return `<button class="color-tile" type="button" data-copy="${x.hex}" style="background:${x.hex};color:${S.textOn(x.hex)}">
        <span class="ct-hex">${x.hex}</span><span class="ct-name">Δ ${d.toFixed(3)}</span>
      </button>`;
    }).join("");
  }
  render();
}

/* ---------- 18. wheel ---------- */
function mountWheel(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-base></div>
        <div data-light></div>
        <div data-harmony></div>
        <div class="inline">
          <button class="btn btn-sm" data-copy>${icon("copy")} Copy harmony</button>
          <button class="btn btn-sm" data-open>${icon("palette")} Open</button>
        </div>
        <p class="note">Click or drag on the wheel to pick a hue and saturation. The slider controls lightness. Markers show the selected harmony.</p>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Interactive wheel</h2><span class="note" data-hex-label></span></div>
          <div style="position:relative;display:grid;place-items:center" data-wheel-wrap>
            <canvas data-wheel width="360" height="360" style="max-width:100%;height:auto;cursor:crosshair" tabindex="0" role="img" aria-label="Color wheel. Use the sliders for keyboard control."></canvas>
          </div>
          <div class="palette-bars" data-harmony-bar style="min-height:74px;margin-top:14px"></div>
        </div>
        <div class="panel panel-soft">
          <div class="panel-head"><h3>Selected color</h3><span class="note" data-name></span></div>
          <div data-formats></div>
        </div>
      </div>
    </div>`;
  let hex = "#4F46E5";
  let harmony = "complementary";
  const field = colorField("Base color", hex, (v) => { hex = v; render(); });
  $("[data-base]", root).append(field.el);
  let lightness = Math.round(CM.hexToHsl(hex).l);
  const lightCtrl = sliderField("Lightness", 0, 100, lightness, (v) => { lightness = v; const hsl = CM.hexToHsl(hex); hex = CM.hslToHex(hsl.h, hsl.s, v); field.set(hex, true); render(); }, 1, "%");
  $("[data-light]", root).append(lightCtrl.el);
  $("[data-harmony]", root).append(selectField("Harmony", [["complementary", "Complementary"], ["analogous", "Analogous"], ["triadic", "Triadic"], ["tetradic", "Tetradic"], ["square", "Square"], ["split-complement", "Split complementary"], ["monochromatic", "Monochromatic"]], harmony, (v) => { harmony = v; render(); }).el);
  const canvas = $("[data-wheel]", root);
  const ctx = canvas.getContext("2d");
  const R = 160, CX = 180, CY = 180;
  function drawWheel() {
    ctx.clearRect(0, 0, 360, 360);
    for (let a = 0; a < 360; a += 0.5) {
      ctx.beginPath();
      ctx.strokeStyle = `hsl(${a} 100% 50%)`;
      ctx.lineWidth = 2;
      ctx.arc(CX, CY, R - 1, ((a - 0.6) * Math.PI) / 180, ((a + 0.6) * Math.PI) / 180);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(CX, CY, 0, CX, CY, R - 2);
    g.addColorStop(0, "rgba(255,255,255,0.95)");
    g.addColorStop(0.7, "rgba(255,255,255,0.15)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.beginPath(); ctx.arc(CX, CY, R - 2, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    const dark = lightness < 50;
    const lg = ctx.createRadialGradient(CX, CY, R * 0.2, CX, CY, R);
    lg.addColorStop(0, "rgba(0,0,0,0)");
    lg.addColorStop(1, `rgba(0,0,0,${dark ? 0 : Math.min(0.8, (lightness - 50) / 62)})`);
    ctx.beginPath(); ctx.arc(CX, CY, R - 2, 0, Math.PI * 2); ctx.fillStyle = lg; ctx.fill();
    // harmony markers
    const o = CM.hexToOklch(hex);
    const hue = o.H;
    const marks = harmonyHues(harmony, hue);
    marks.forEach((h, i) => {
      const rad = (h * Math.PI) / 180;
      const x = CX + Math.cos(rad) * (R - 16), y = CY + Math.sin(rad) * (R - 16);
      ctx.beginPath(); ctx.arc(x, y, i === 0 ? 9 : 6, 0, Math.PI * 2);
      ctx.fillStyle = hexForHue(h); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = "#fff"; ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.stroke();
    });
    // selection dot
    const sel = CM.hexToHsl(hex);
    const rad = (sel.h * Math.PI) / 180, rr = (sel.s / 100) * (R - 20);
    ctx.beginPath(); ctx.arc(CX + Math.cos(rad) * rr, CY + Math.sin(rad) * rr, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = "#111"; ctx.stroke();
  }
  function hexForHue(h) { return CM.hslToHex(h, 80, lightness); }
  function harmonyHues(mode, hue) {
    switch (mode) {
      case "complementary": return [hue, hue + 180];
      case "triadic": return [hue, hue + 120, hue + 240];
      case "tetradic": return [hue, hue + 90, hue + 180, hue + 270];
      case "square": return [hue, hue + 90, hue + 180, hue + 270];
      case "split-complement": return [hue, hue + 150, hue + 210];
      case "analogous": return [hue - 30, hue, hue + 30];
      case "monochromatic": return [hue];
      default: return [hue];
    }
  }
  function pickAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 360;
    const y = ((clientY - rect.top) / rect.height) * 360;
    const dx = x - CX, dy = y - CY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > R) return;
    let h = (Math.atan2(dy, dx) * 180) / Math.PI; if (h < 0) h += 360;
    const s = S.clamp((dist / (R - 8)) * 100, 0, 100);
    hex = CM.hslToHex(h, s, lightness);
    field.set(hex, true);
    render();
  }
  canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); pickAt(e.clientX, e.clientY); });
  canvas.addEventListener("pointermove", (e) => { if (e.buttons === 1) pickAt(e.clientX, e.clientY); });
  function render() {
    const o = CM.hexToOklch(hex);
    const colors = harmonyHues(harmony, o.H).map((h, i) => CM.oklchToHex(S.clamp(o.L + (i - 1) * 0.06, 0.1, 0.95), Math.min(o.C, 0.25), h));
    hex = colors[0] || hex;
    lightness = Math.round(CM.hexToHsl(hex).l);
    lightCtrl.set(lightness);
    field.set(hex, true);
    drawWheel();
    $("[data-hex-label]", root).textContent = hex.toUpperCase();
    $("[data-name]", root).textContent = CM.nameColor(hex);
    $("[data-harmony-bar]", root).innerHTML = colors.map((c) => `<div class="pbar" style="background:${c};color:${S.textOn(c)}" data-copy="${c.toUpperCase()}"><button class="hex" type="button">${c.toUpperCase()}</button></div>`).join("");
    $("[data-formats]", root).innerHTML = formatsGrid(hex);
    canvas.dataset.colors = colors.join(",");
  }
  $("[data-copy]", root).addEventListener("click", () => StudioUI.copy(canvas.dataset.colors || hex, "Harmony copied"));
  $("[data-open]", root).addEventListener("click", () => { location.href = "/tools/color-palette-generator/#palette=" + (canvas.dataset.colors || hex).split(",").map((c) => c.replace("#", "")).join("-"); });
  render();
}

export const tools = {
  "color-picker": { mount: mountPicker },
  "color-converter": { mount: mountConverter },
  "shades-generator": { mount: (root) => mountScale(root, "shade") },
  "tints-generator": { mount: (root) => mountScale(root, "tint") },
  "tones-generator": { mount: (root) => mountScale(root, "tone") },
  "color-mixer": { mount: mountMixer },
  "color-names": { mount: mountNames },
  "color-meaning": { mount: mountMeaning },
  "similar-colors": { mount: mountSimilar },
  "color-wheel": { mount: mountWheel },
};
