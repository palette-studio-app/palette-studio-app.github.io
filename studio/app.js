(function () {
  "use strict";

  const CM = window.ColorMath;
  const P = window.Palette;
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const STORE_SAVED = "palette-studio:saved:v2";
  const STORE_LAST = "palette-studio:last:v2";
  const STORE_UI = "palette-studio:ui:v1";

  const GRIP_SVG =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">' +
    '<circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/>' +
    '<circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/>' +
    '<circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';

  const LOCK_SVG =
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"></rect>' +
    '<path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"></path></svg>';

  const els = {
    palette: $("#palette"),
    seed: $("#seed"),
    seedHex: $("#seedHex"),
    harmony: $("#harmony"),
    mood: $("#mood"),
    size: $("#size"),
    sizeVal: $("#sizeVal"),
    undo: $("#undoBtn"),
    redo: $("#redoBtn"),
    generate: $("#generate"),
    tabs: $$(".tab"),
    inspBlock: $("#inspBlock"),
    inspName: $("#inspName"),
    inspHex: $("#inspHex"),
    hexInput: $("#hexInput"),
    hue: $("#hueSlider"),
    sat: $("#satSlider"),
    light: $("#lightSlider"),
    hueOut: $("#hueOut"),
    satOut: $("#satOut"),
    lightOut: $("#lightOut"),
    lockSel: $("#lockSel"),
    baseSel: $("#baseSel"),
    resetSel: $("#resetSel"),
    shades: $("#shades"),
    fg: $("#fgColor"),
    bg: $("#bgColor"),
    fgHex: $("#fgHex"),
    bgHex: $("#bgHex"),
    ratio: $("#ratio"),
    badges: $("#badges"),
    preview: $("#preview"),
    matrix: $("#matrix"),
    vision: $("#vision"),
    mock: $("#mock"),
    previewTheme: $("#previewTheme"),
    saved: $("#savedList"),
    savedCount: $("#savedCount"),
    toast: $("#toast"),
    modal: $("#modal"),
    modalTitle: $("#modalTitle"),
    modalBody: $("#modalBody"),
    modalFoot: $("#modalFoot"),
    exportMenu: $("#exportMenu"),
    exportBtn: $("#exportBtn"),
  };

  const state = {
    colors: [],
    locks: [],
    selected: 0,
    harmony: "analogous",
    mood: "balanced",
    seedHue: 265,
    seedC: 0.16,
    view: "inspect",
    theme: "dark",
    previewDark: false,
    history: [],
    hIndex: -1,
  };

  let toastTimer = 0;
  let dragFrom = -1;
  let sliderLock = false;

  /* ---------- small helpers ---------- */

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function mixHex(a, b, t) {
    const A = CM.hexToRgb(a);
    const B = CM.hexToRgb(b);
    if (!A || !B) return a;
    return CM.rgbToHex({
      r: A.r + (B.r - A.r) * t,
      g: A.g + (B.g - A.g) * t,
      b: A.b + (B.b - A.b) * t,
    });
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage unavailable */
    }
  }

  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("show"), 1700);
  }

  async function copy(text, msg) {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (e) {
      ok = false;
    }
    if (!ok) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand("copy");
      } catch (e) {
        ok = false;
      }
      ta.remove();
    }
    toast(ok ? msg : "Copy failed — select and copy manually");
  }

  function download(name, data, type) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  /* ---------- palette ---------- */

  function syncSeedInput() {
    const hex = CM.oklchToHex(0.62, state.seedC, state.seedHue);
    els.seed.value = hex;
    els.seedHex.textContent = hex.toUpperCase();
  }

  function syncSeedFromHex(hex) {
    const o = CM.hexToOklch(hex);
    if (!o) return;
    state.seedHue = o.H;
    state.seedC = CM.clamp(o.C, 0.004, 0.17);
  }

  function regenerate(randomize, opts) {
    const n = Number(els.size.value);
    if (randomize) {
      state.seedHue = Math.random() * 360;
      state.seedC = 0.09 + Math.random() * 0.07;
    }

    const next = P.generate({
      hue: state.seedHue,
      chroma: state.seedC,
      n: n,
      mode: state.harmony,
      mood: state.mood,
    });

    const locks = state.colors.map((_, i) => !!state.locks[i]);
    const merged = next.map((hex, i) => (locks[i] && state.colors[i] ? state.colors[i] : hex));

    state.colors = merged;
    state.locks = merged.map((_, i) => !!locks[i]);
    if (state.selected >= merged.length) state.selected = merged.length - 1;

    if (randomize) syncSeedInput();
    if (!opts || opts.contrast !== false) syncContrast();
    refresh();
    if (!opts || opts.history !== false) {
      commitHistory();
      updateHistoryButtons();
    }
  }

  function applyPalette(colors, opts) {
    state.colors = colors.slice();
    state.locks = colors.map(() => false);
    state.selected = 0;
    els.size.value = String(colors.length);
    els.sizeVal.textContent = String(colors.length);
    syncSeedFromHex(colors[Math.floor(colors.length / 2)]);
    syncSeedInput();
    syncContrast();
    refresh();
    if (!opts || opts.history !== false) {
      commitHistory();
      updateHistoryButtons();
    }
  }

  function setSelectedColor(hex, commit) {
    if (!state.colors.length) return;
    state.colors[state.selected] = hex;
    refresh();
    if (commit) {
      commitHistory();
      updateHistoryButtons();
    }
  }

  function toggleLock(i) {
    if (i < 0 || i >= state.colors.length) return;
    state.locks[i] = !state.locks[i];
    renderSwatches();
    renderInspector();
    persist();
    toast(state.locks[i] ? "Locked " + state.colors[i].toUpperCase() : "Unlocked");
  }

  function selectColor(i) {
    if (i < 0 || i >= state.colors.length) return;
    state.selected = i;
    renderSwatches();
    renderInspector();
    persist();
    if (state.view !== "inspect") setView("inspect");
  }

  function reorder(from, to) {
    if (from === to || from < 0 || to < 0) return;
    if (from >= state.colors.length || to >= state.colors.length) return;

    const colors = state.colors.slice();
    const locks = state.locks.slice();
    const c = colors.splice(from, 1)[0];
    colors.splice(to, 0, c);
    const l = locks.splice(from, 1)[0];
    locks.splice(to, 0, l);

    if (state.selected === from) state.selected = to;
    else if (from < state.selected && to >= state.selected) state.selected -= 1;
    else if (from > state.selected && to <= state.selected) state.selected += 1;

    state.colors = colors;
    state.locks = locks;
    refresh();
    commitHistory();
    updateHistoryButtons();
  }

  /* ---------- history ---------- */

  function snapshot() {
    return {
      colors: state.colors.slice(),
      locks: state.locks.slice(),
      harmony: state.harmony,
      mood: state.mood,
      seedHue: state.seedHue,
      seedC: state.seedC,
    };
  }

  function commitHistory() {
    const snap = snapshot();
    const prev = state.history[state.hIndex];
    if (prev && JSON.stringify(prev) === JSON.stringify(snap)) {
      updateHistoryButtons();
      return;
    }
    state.history = state.history.slice(0, state.hIndex + 1);
    state.history.push(snap);
    if (state.history.length > 80) state.history.shift();
    state.hIndex = state.history.length - 1;
    updateHistoryButtons();
  }

  function applySnapshot(snap) {
    state.colors = snap.colors.slice();
    state.locks = snap.locks.slice();
    state.harmony = snap.harmony;
    state.mood = snap.mood;
    state.seedHue = snap.seedHue;
    state.seedC = snap.seedC;

    els.harmony.value = state.harmony;
    els.mood.value = state.mood;
    els.size.value = String(state.colors.length);
    els.sizeVal.textContent = String(state.colors.length);
    if (state.selected >= state.colors.length) state.selected = state.colors.length - 1;
    if (state.selected < 0) state.selected = 0;

    syncSeedInput();
    syncContrast();
    refresh();
  }

  function undo() {
    if (state.hIndex <= 0) return;
    state.hIndex -= 1;
    applySnapshot(state.history[state.hIndex]);
    updateHistoryButtons();
    toast("Undo");
  }

  function redo() {
    if (state.hIndex >= state.history.length - 1) return;
    state.hIndex += 1;
    applySnapshot(state.history[state.hIndex]);
    updateHistoryButtons();
    toast("Redo");
  }

  function updateHistoryButtons() {
    els.undo.disabled = state.hIndex <= 0;
    els.redo.disabled = state.hIndex >= state.history.length - 1;
  }

  /* ---------- rendering: palette ---------- */

  function buildSwatch() {
    const el = document.createElement("div");
    el.className = "swatch";
    el.draggable = true;
    el.setAttribute("role", "button");
    el.tabIndex = 0;
    el.innerHTML =
      '<div class="swatch-top">' +
      '<span class="drag" aria-hidden="true">' + GRIP_SVG + "</span>" +
      '<button class="lock" type="button" aria-label="Lock color">' + LOCK_SVG + "</button>" +
      "</div>" +
      '<div class="swatch-meta">' +
      '<span class="swatch-name"></span>' +
      '<button class="hex" type="button"></button>' +
      "</div>";
    return el;
  }

  function renderSwatches() {
    const n = state.colors.length;
    els.palette.style.setProperty("--n", String(n));

    while (els.palette.children.length > n) els.palette.lastElementChild.remove();
    while (els.palette.children.length < n) els.palette.appendChild(buildSwatch());

    state.colors.forEach((hex, i) => {
      const el = els.palette.children[i];
      const locked = !!state.locks[i];
      const name = CM.nameColor(hex);
      el.dataset.index = String(i);
      el.style.setProperty("--c", hex);
      el.style.setProperty("--ink", CM.readableInk(hex));
      el.classList.toggle("is-locked", locked);
      el.classList.toggle("is-selected", i === state.selected);
      el.setAttribute("aria-label", name + ", " + hex.toUpperCase());
      el.setAttribute("aria-pressed", i === state.selected ? "true" : "false");
      el.querySelector(".hex").textContent = hex.toUpperCase();
      el.querySelector(".swatch-name").textContent = name;

      const lock = el.querySelector(".lock");
      lock.setAttribute("aria-pressed", locked ? "true" : "false");
      lock.setAttribute("aria-label", (locked ? "Unlock " : "Lock ") + hex.toUpperCase());
    });
  }

  /* ---------- rendering: inspector ---------- */

  function renderInspector() {
    if (!state.colors.length) return;
    const hex = state.colors[state.selected] || "#000000";
    const hsl = CM.hexToHsl(hex);

    updateReadout(hex);

    if (hsl && !sliderLock) {
      els.hue.value = String(hsl.h);
      els.sat.value = String(hsl.s);
      els.light.value = String(hsl.l);
      els.hueOut.textContent = String(hsl.h);
      els.satOut.textContent = String(hsl.s);
      els.lightOut.textContent = String(hsl.l);
    }

    const locked = !!state.locks[state.selected];
    els.lockSel.textContent = locked ? "Unlock color" : "Lock color";
    els.lockSel.setAttribute("aria-pressed", locked ? "true" : "false");
  }

  function updateReadout(hex) {
    const ink = CM.readableInk(hex);
    els.inspBlock.style.background = hex;
    els.inspBlock.style.color = ink;
    els.inspName.textContent = CM.nameColor(hex);
    els.inspHex.textContent = hex.toUpperCase();
    if (document.activeElement !== els.hexInput) els.hexInput.value = hex.toUpperCase();
    renderShades(hex);
  }

  function renderShades(hex) {
    const list = P.shades(hex || state.colors[state.selected]);
    els.shades.innerHTML = list
      .map((sh) => {
        const ink = CM.readableInk(sh.hex);
        return (
          '<button class="shade" type="button" data-shade="' + sh.hex + '" ' +
          'style="background:' + sh.hex + ";color:" + ink + '" ' +
          'title="' + sh.hex.toUpperCase() + '">' +
          "<span>" + sh.step + "</span></button>"
        );
      })
      .join("");
  }

  /* ---------- rendering: contrast ---------- */

  function syncContrast() {
    if (!state.colors.length) return;
    let dark = state.colors[0];
    let light = state.colors[0];
    state.colors.forEach((c) => {
      if (CM.luminance(c) < CM.luminance(dark)) dark = c;
      if (CM.luminance(c) > CM.luminance(light)) light = c;
    });
    els.fg.value = dark;
    els.bg.value = light;
    renderContrast();
  }

  function renderContrast() {
    const fg = els.fg.value;
    const bg = els.bg.value;
    const ratio = CM.contrast(fg, bg);

    els.fgHex.textContent = fg.toUpperCase();
    els.bgHex.textContent = bg.toUpperCase();
    els.ratio.textContent = ratio.toFixed(2) + ":1";
    els.preview.style.color = fg;
    els.preview.style.background = bg;

    const tests = [["AA", 4.5], ["AAA", 7], ["AA large", 3]];
    els.badges.innerHTML = tests
      .map((t) => {
        const pass = ratio >= t[1];
        return '<span class="badge ' + (pass ? "pass" : "fail") + '">' + t[0] + " " + (pass ? "\u2713" : "\u2715") + "</span>";
      })
      .join("");
  }

  function renderMatrix() {
    const colors = state.colors;
    const n = colors.length;
    if (!n) return;

    let html = '<div class="head corner"></div>';
    colors.forEach((c) => {
      html += '<div class="head sw" style="background:' + c + '" title="' + c.toUpperCase() + '"></div>';
    });

    colors.forEach((bg) => {
      html += '<div class="head sw" style="background:' + bg + '" title="' + bg.toUpperCase() + '"></div>';
      colors.forEach((fg) => {
        const r = CM.contrast(fg, bg);
        const cls = r >= 4.5 ? "ok" : r >= 3 ? "large" : "bad";
        html +=
          '<button class="cell ' + cls + '" type="button" data-fg="' + fg + '" data-bg="' + bg + '" ' +
          'title="' + fg.toUpperCase() + " on " + bg.toUpperCase() + " — " + r.toFixed(2) + ':1">' +
          r.toFixed(1) + "</button>";
      });
    });

    els.matrix.style.gridTemplateColumns = "24px repeat(" + n + ", minmax(34px, 1fr))";
    els.matrix.innerHTML = html;
  }

  /* ---------- rendering: vision / preview ---------- */

  const VISION_TYPES = [
    ["none", "Normal"],
    ["protanopia", "Protanopia"],
    ["deuteranopia", "Deuteranopia"],
    ["tritanopia", "Tritanopia"],
    ["achromatopsia", "Achromatopsia"],
  ];

  function renderVision() {
    els.vision.innerHTML = VISION_TYPES.map(function (t) {
      const strip = state.colors
        .map(function (c) {
          const sim = CM.simulate(c, t[0]);
          return '<span style="background:' + sim + '" title="' + sim.toUpperCase() + '"></span>';
        })
        .join("");
      return (
        '<div class="vision-row"><span class="vision-label">' + t[1] +
        '</span><div class="vision-strip">' + strip + "</div></div>"
      );
    }).join("");
  }

  function pickAccent(colors) {
    let best = colors[Math.floor(colors.length / 2)];
    let score = -1;
    colors.forEach(function (c) {
      const o = CM.hexToOklch(c);
      if (!o) return;
      if (o.L < 0.34 || o.L > 0.8) return;
      if (o.C > score) {
        score = o.C;
        best = c;
      }
    });
    return best;
  }

  function renderPreview() {
    if (!state.colors.length) return;
    const sorted = state.colors.slice().sort(function (a, b) {
      return CM.luminance(a) - CM.luminance(b);
    });

    const dark = state.previewDark;
    const bg = dark ? sorted[0] : sorted[sorted.length - 1];
    const text = dark ? sorted[sorted.length - 1] : sorted[0];
    const accent = pickAccent(state.colors);
    const accentInk = CM.readableInk(accent);
    const line = mixHex(text, bg, 0.82);
    const surface = mixHex(bg, text, dark ? 0.08 : 0.04);
    const mutedText = mixHex(text, bg, 0.25);

    const cards = [1, 2, 3]
      .map(function (i) {
        return (
          '<div class="mock-card" style="background:' + surface + ";border-color:" + line + '">' +
          '<b style="color:' + text + '">Feature ' + i + "</b>" +
          '<p style="color:' + mutedText + '">A short description that shows how body copy reads on this surface.</p>' +
          '<span class="mock-chip" style="background:' + mixHex(bg, accent, 0.85) + ";color:" + text + '">Detail</span>' +
          "</div>"
        );
      })
      .join("");

    els.mock.style.background = bg;
    els.mock.style.color = text;
    els.mock.innerHTML =
      '<div class="mock-nav" style="border-color:' + line + '">' +
      '<strong style="color:' + accent + '">Studio</strong>' +
      "<span>Product</span><span>Pricing</span><span>Docs</span>" +
      "</div>" +
      '<div class="mock-hero">' +
      '<span class="mock-tag" style="background:' + accent + ";color:" + accentInk + '">New</span>' +
      "<h3>Ship polished interfaces in less time.</h3>" +
      '<p style="color:' + mutedText + '">One palette, verified contrast, and a preview that shows exactly how your colors behave in real components.</p>' +
      '<div class="mock-btns">' +
      '<button class="mock-btn" type="button" style="background:' + accent + ";color:" + accentInk + '">Get started</button>' +
      '<button class="mock-btn ghost" type="button" style="color:' + accent + ";border-color:" + accent + '">View demo</button>' +
      "</div></div>" +
      '<div class="mock-cards">' + cards + "</div>";

    els.previewTheme.textContent = dark ? "Light preview" : "Dark preview";
  }

  /* ---------- rendering: saved ---------- */

  function getSaved() {
    const raw = readJSON(STORE_SAVED, []);
    if (!Array.isArray(raw)) return [];
    return raw
      .map(function (item) {
        if (!item || !Array.isArray(item.colors) || item.colors.length < 3) return null;
        const colors = item.colors.map(function (c) {
          const rgb = CM.hexToRgb(c);
          return rgb ? CM.rgbToHex(rgb) : null;
        });
        if (colors.some(function (c) { return !c; })) return null;
        return {
          id: String(item.id || uid()),
          name: String(item.name || "Untitled").slice(0, 60),
          colors: colors,
          created: Number(item.created) || Date.now(),
        };
      })
      .filter(Boolean);
  }

  function renderSaved() {
    const list = getSaved();
    els.savedCount.textContent = String(list.length);

    if (!list.length) {
      els.saved.innerHTML =
        '<p class="saved-empty">Nothing saved yet. Hit <strong>Save</strong> to keep the current palette, or import one from CSS, JSON or an image.</p>';
      return;
    }

    els.saved.innerHTML = list
      .map(function (item) {
        const strip = item.colors
          .map(function (c) { return '<span style="background:' + c + '"></span>'; })
          .join("");
        return (
          '<div class="saved-item" data-id="' + esc(item.id) + '">' +
          '<button class="saved-load" type="button" data-act="load">' +
          '<span class="saved-strip">' + strip + "</span>" +
          '<span class="saved-name">' + esc(item.name) + "</span>" +
          "</button>" +
          '<div class="saved-tools">' +
          '<button type="button" data-act="rename" title="Rename" aria-label="Rename">&#9998;</button>' +
          '<button type="button" data-act="delete" title="Delete" aria-label="Delete">&times;</button>' +
          "</div></div>"
        );
      })
      .join("");
  }

  /* ---------- views ---------- */

  function setView(view) {
    state.view = view;
    els.tabs.forEach(function (tab) {
      const on = tab.dataset.view === view;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
    $$(".view").forEach(function (section) {
      section.hidden = section.id !== "view-" + view;
    });
    if (view === "contrast") {
      renderContrast();
      renderMatrix();
    } else if (view === "vision") {
      renderVision();
    } else if (view === "preview") {
      renderPreview();
    } else if (view === "saved") {
      renderSaved();
    } else if (view === "inspect") {
      renderInspector();
    }
  }

  function renderVisibleView() {
    if (state.view === "contrast") {
      renderContrast();
      renderMatrix();
    } else if (state.view === "vision") {
      renderVision();
    } else if (state.view === "preview") {
      renderPreview();
    } else if (state.view === "saved") {
      renderSaved();
    }
  }

  function refresh() {
    renderSwatches();
    renderInspector();
    renderVisibleView();
    persist();
  }

  /* ---------- persistence ---------- */

  function persist() {
    writeJSON(STORE_LAST, {
      colors: state.colors,
      locks: state.locks,
      harmony: state.harmony,
      mood: state.mood,
      seedHue: state.seedHue,
      seedC: state.seedC,
      selected: state.selected,
    });

    writeJSON(STORE_UI, { theme: state.theme });

    try {
      const hash = "#/" + state.colors.map(function (c) { return c.slice(1); }).join("-");
      if (location.hash !== hash) history.replaceState(null, "", hash);
    } catch (e) {
      /* file:// or sandboxed context */
    }
  }

  function restoreLast() {
    const d = readJSON(STORE_LAST, null);
    if (!d || !Array.isArray(d.colors) || d.colors.length < 3 || d.colors.length > 10) return false;

    const colors = d.colors.map(function (c) {
      const rgb = CM.hexToRgb(c);
      return rgb ? CM.rgbToHex(rgb) : null;
    });
    if (colors.some(function (c) { return !c; })) return false;

    state.colors = colors;
    state.locks = colors.map(function (_, i) { return !!(d.locks && d.locks[i]); });
    state.harmony = P.HARMONIES[d.harmony] ? d.harmony : "analogous";
    state.mood = P.MOODS[d.mood] ? d.mood : "balanced";
    state.seedHue = typeof d.seedHue === "number" ? d.seedHue : 265;
    state.seedC = typeof d.seedC === "number" ? d.seedC : 0.16;
    state.selected = Math.min(Math.max(0, Number(d.selected) || 0), colors.length - 1);

    els.harmony.value = state.harmony;
    els.mood.value = state.mood;
    els.size.value = String(colors.length);
    els.sizeVal.textContent = String(colors.length);
    syncSeedInput();
    return true;
  }

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, "").trim();
    if (!raw) return null;
    const parts = raw.split("-").filter(Boolean);
    if (parts.length < 3 || parts.length > 10) return null;
    const hexes = parts.map(function (p) {
      const rgb = CM.hexToRgb(p);
      return rgb ? CM.rgbToHex(rgb) : null;
    });
    return hexes.every(Boolean) ? hexes : null;
  }

  /* ---------- modal ---------- */

  function openModal(opts) {
    els.modalTitle.textContent = opts.title || "";
    els.modalBody.innerHTML = opts.body || "";
    els.modalFoot.innerHTML = opts.foot || "";
    els.modal.hidden = false;

    const focusable = els.modal.querySelector("input, textarea") || els.modal.querySelector("button");
    if (focusable) focusable.focus();

    if (opts.onMount) opts.onMount();
  }

  function closeModal() {
    els.modal.hidden = true;
    els.modalBody.innerHTML = "";
    els.modalFoot.innerHTML = "";
  }

  /* ---------- import ---------- */

  function parseColors(text) {
    const out = [];
    const seen = new Set();

    function push(hex) {
      const rgb = CM.hexToRgb(hex);
      if (!rgb) return;
      const norm = CM.rgbToHex(rgb);
      if (seen.has(norm)) return;
      seen.add(norm);
      out.push(norm);
    }

    const hexRe = /#([0-9a-f]{6}|[0-9a-f]{3})\b/gi;
    let m;
    while ((m = hexRe.exec(text))) push(m[0]);

    const rgbRe = /rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/gi;
    while ((m = rgbRe.exec(text))) {
      push(CM.rgbToHex({ r: Number(m[1]) / 255, g: Number(m[2]) / 255, b: Number(m[3]) / 255 }));
    }

    return out.slice(0, 10);
  }

  function handleImage(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = function () {
      const size = 140;
      const scale = Math.min(size / img.width, size / img.height, 1);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      let data;
      try {
        data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      } catch (e) {
        URL.revokeObjectURL(url);
        toast("Could not read that image");
        return;
      }

      const buckets = new Map();
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 200) continue;
        const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
        buckets.set(key, (buckets.get(key) || 0) + 1);
      }

      const ranked = Array.from(buckets.entries())
        .sort(function (a, b) { return b[1] - a[1]; })
        .map(function (entry) {
          const k = entry[0];
          return {
            r: (((k >> 8) & 15) << 4) + 8,
            g: (((k >> 4) & 15) << 4) + 8,
            b: ((k & 15) << 4) + 8,
          };
        });

      const picked = [];
      ranked.forEach(function (c) {
        if (picked.length >= 8) return;
        const far = picked.every(function (p) {
          return Math.abs(p.r - c.r) + Math.abs(p.g - c.g) + Math.abs(p.b - c.b) > 70;
        });
        if (far) picked.push(c);
      });

      URL.revokeObjectURL(url);

      if (!picked.length) {
        toast("Could not read that image");
        return;
      }

      applyPalette(
        picked.map(function (c) {
          return CM.rgbToHex({ r: c.r / 255, g: c.g / 255, b: c.b / 255 });
        })
      );
      closeModal();
      toast("Extracted " + picked.length + " colors from the image");
    };

    img.onerror = function () {
      URL.revokeObjectURL(url);
      toast("Could not load that image");
    };

    img.src = url;
  }

  /* ---------- export ---------- */

  function cssVars() {
    return ":root {\n" + state.colors.map(function (c, i) {
      return "  --color-" + (i + 1) + ": " + c.toUpperCase() + ";";
    }).join("\n") + "\n}";
  }

  function scssVars() {
    return state.colors.map(function (c, i) {
      return "$color-" + (i + 1) + ": " + c.toUpperCase() + ";";
    }).join("\n");
  }

  function tailwindConfig() {
    return (
      "// tailwind.config.js\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n        palette: {\n" +
      state.colors.map(function (c, i) {
        return '          "' + (i + 1) + '": "' + c.toUpperCase() + '",';
      }).join("\n") +
      "\n        },\n      },\n    },\n  },\n};"
    );
  }

  function buildSvg() {
    const n = state.colors.length;
    const w = 1200;
    const h = 400;
    const cell = w / n;
    const parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '">'];

    state.colors.forEach(function (c, i) {
      const x = i * cell;
      parts.push('<rect x="' + x + '" y="0" width="' + cell + '" height="' + h + '" fill="' + c + '"/>');
      parts.push(
        '<text x="' + (x + cell / 2) + '" y="' + (h - 28) + '" text-anchor="middle" ' +
        'font-family="ui-monospace, Menlo, monospace" font-size="18" fill="' + CM.readableInk(c) + '">' +
        c.toUpperCase() + "</text>"
      );
    });

    parts.push("</svg>");
    return parts.join("");
  }

  function downloadPng() {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      toast("PNG export is not available here");
      return;
    }

    ctx.fillStyle = "#0b0d11";
    ctx.fillRect(0, 0, 1200, 630);

    ctx.fillStyle = "#e9edf3";
    ctx.font = "600 34px system-ui, -apple-system, sans-serif";
    ctx.fillText("Palette Studio", 60, 88);

    ctx.fillStyle = "#8e99a8";
    ctx.font = "400 16px system-ui, -apple-system, sans-serif";
    ctx.fillText(state.colors.length + "-color palette", 60, 116);

    const x0 = 60;
    const y0 = 156;
    const width = 1080;
    const height = 360;
    const cw = width / state.colors.length;

    state.colors.forEach(function (c, i) {
      ctx.fillStyle = c;
      ctx.fillRect(x0 + i * cw, y0, cw, height);
    });

    ctx.font = "500 15px ui-monospace, Menlo, monospace";
    state.colors.forEach(function (c, i) {
      ctx.fillStyle = "#8e99a8";
      ctx.fillText(c.toUpperCase(), x0 + i * cw + 10, y0 + height + 30);
    });

    ctx.fillStyle = "#5d6878";
    ctx.font = "400 16px system-ui, -apple-system, sans-serif";
    ctx.fillText("palette-studio-app.github.io", 60, 596);

    canvas.toBlob(function (blob) {
      if (blob) download("palette.png", blob);
    });
  }

  function runExport(kind) {
    const hexes = state.colors.map(function (c) { return c.toUpperCase(); });

    if (kind === "css") return copy(cssVars(), "CSS variables copied");
    if (kind === "scss") return copy(scssVars(), "SCSS variables copied");
    if (kind === "tailwind") return copy(tailwindConfig(), "Tailwind config copied");
    if (kind === "json") return copy(JSON.stringify(hexes, null, 2), "JSON copied");
    if (kind === "list") return copy(hexes.join(", "), "Hex list copied");
    if (kind === "link") {
      const url = location.href.split("#")[0] + "#/" + state.colors.map(function (c) { return c.slice(1); }).join("-");
      return copy(url, "Share link copied");
    }
    if (kind === "svg") {
      download("palette.svg", buildSvg(), "image/svg+xml");
      toast("SVG downloaded");
      return;
    }
    if (kind === "png") {
      downloadPng();
      return;
    }
  }

  /* ---------- dialogs ---------- */

  function openSaveDialog(item) {
    const editing = !!item;
    const suggested = editing ? item.name : "Palette " + (getSaved().length + 1);

    openModal({
      title: editing ? "Rename palette" : "Save palette",
      body:
        '<label>Name<input type="text" id="saveName" maxlength="40" value="' + esc(suggested) + '"></label>',
      foot:
        '<button class="btn ghost" type="button" data-close>Cancel</button>' +
        '<button class="btn primary" type="button" id="saveConfirm">' + (editing ? "Rename" : "Save") + "</button>",
      onMount: function () {
        const input = $("#saveName");
        input.focus();
        input.select();
        input.addEventListener("keydown", function (e) {
          if (e.key === "Enter") $("#saveConfirm").click();
        });
        $("#saveConfirm").addEventListener("click", function () {
          const name = input.value.trim().slice(0, 40) || suggested;
          const list = getSaved();
          if (editing) {
            const target = list.find(function (p) { return p.id === item.id; });
            if (target) target.name = name;
          } else {
            list.unshift({ id: uid(), name: name, colors: state.colors.slice(), created: Date.now() });
          }
          writeJSON(STORE_SAVED, list.slice(0, 50));
          closeModal();
          renderSaved();
          toast(editing ? "Renamed" : "Saved \u201c" + name + "\u201d");
        });
      },
    });
  }

  function openDeleteDialog(item) {
    openModal({
      title: "Delete palette?",
      body: '<p class="note" style="margin:0">\u201c' + esc(item.name) + '\u201d will be removed from this browser. This cannot be undone.</p>',
      foot:
        '<button class="btn ghost" type="button" data-close>Cancel</button>' +
        '<button class="btn primary" type="button" id="deleteConfirm">Delete</button>',
      onMount: function () {
        $("#deleteConfirm").addEventListener("click", function () {
          const list = getSaved().filter(function (p) { return p.id !== item.id; });
          writeJSON(STORE_SAVED, list);
          closeModal();
          renderSaved();
          toast("Palette deleted");
        });
      },
    });
  }

  function openImportDialog() {
    openModal({
      title: "Import colors",
      body:
        '<label>Paste hex codes, CSS or JSON' +
        '<textarea id="importText" placeholder="#4f7cff, #ff8ac2, rgb(20, 30, 40) &#10;--brand: #0b6bcb;"></textarea></label>' +
        '<div class="file-row"><input type="file" id="importFile" accept="image/*" />' +
        '<span class="note" style="margin:0">or pick an image to extract a palette</span></div>',
      foot:
        '<button class="btn ghost" type="button" data-close>Cancel</button>' +
        '<button class="btn primary" type="button" id="importConfirm">Import</button>',
      onMount: function () {
        $("#importConfirm").addEventListener("click", function () {
          const colors = parseColors($("#importText").value);
          if (!colors.length) {
            toast("No colors found in that text");
            return;
          }
          applyPalette(colors);
          closeModal();
          toast("Imported " + colors.length + " colors");
        });
        $("#importFile").addEventListener("change", function (e) {
          handleImage(e.target.files && e.target.files[0]);
        });
      },
    });
  }

  function openHelp() {
    const rows = [
      ["Space", "Generate a new palette"],
      ["1 – 9", "Select a swatch"],
      ["L", "Lock or unlock the selected color"],
      ["Ctrl / ⌘ + Z", "Undo"],
      ["Shift + Ctrl / ⌘ + Z", "Redo"],
      ["?", "Show this panel"],
      ["Esc", "Close dialogs"],
    ];
    openModal({
      title: "Keyboard shortcuts",
      body: '<div class="shortcut-list">' + rows.map(function (r) {
        return "<kbd>" + esc(r[0]) + "</kbd><span>" + esc(r[1]) + "</span>";
      }).join("") + "</div>",
      foot: '<button class="btn primary" type="button" data-close>Got it</button>',
    });
  }

  /* ---------- theme ---------- */

  const SUN_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/>' +
    '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

  const MOON_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

  function setTheme(theme) {
    state.theme = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", state.theme);
    const btn = $("#themeBtn");
    btn.innerHTML = state.theme === "dark" ? MOON_SVG : SUN_SVG;
    btn.title = state.theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
    btn.setAttribute("aria-label", btn.title);
    writeJSON(STORE_UI, { theme: state.theme });
  }

  /* ---------- menu ---------- */

  function closeMenu() {
    els.exportMenu.hidden = true;
    els.exportBtn.setAttribute("aria-expanded", "false");
  }

  /* ---------- events ---------- */

  function bind() {
    els.generate.addEventListener("click", function () { regenerate(true); });

    els.harmony.addEventListener("change", function () {
      state.harmony = els.harmony.value;
      regenerate(false);
    });

    els.mood.addEventListener("change", function () {
      state.mood = els.mood.value;
      regenerate(false);
    });

    els.size.addEventListener("input", function () {
      els.sizeVal.textContent = els.size.value;
      regenerate(false, { history: false, contrast: false });
    });
    els.size.addEventListener("change", function () {
      commitHistory();
      updateHistoryButtons();
    });

    els.seed.addEventListener("input", function () {
      const o = CM.hexToOklch(els.seed.value);
      if (!o) return;
      state.seedHue = o.H;
      state.seedC = CM.clamp(o.C, 0.004, 0.17);
      els.seedHex.textContent = els.seed.value.toUpperCase();
      regenerate(false, { history: false, contrast: false });
    });
    els.seed.addEventListener("change", function () {
      commitHistory();
      updateHistoryButtons();
    });

    els.undo.addEventListener("click", undo);
    els.redo.addEventListener("click", redo);

    els.tabs.forEach(function (tab) {
      tab.addEventListener("click", function () { setView(tab.dataset.view); });
    });

    /* palette interactions */
    els.palette.addEventListener("click", function (e) {
      const sw = e.target.closest(".swatch");
      if (!sw) return;
      const i = Number(sw.dataset.index);
      if (e.target.closest(".lock")) {
        toggleLock(i);
      } else if (e.target.closest(".hex")) {
        copy(state.colors[i].toUpperCase(), "Copied " + state.colors[i].toUpperCase());
      } else {
        selectColor(i);
      }
    });

    els.palette.addEventListener("dragstart", function (e) {
      const sw = e.target.closest(".swatch");
      if (!sw) return;
      dragFrom = Number(sw.dataset.index);
      sw.classList.add("dragging");
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        try { e.dataTransfer.setData("text/plain", String(dragFrom)); } catch (err) { /* ignore */ }
      }
    });

    els.palette.addEventListener("dragover", function (e) {
      const sw = e.target.closest(".swatch");
      if (!sw || dragFrom < 0) return;
      e.preventDefault();
      $$(".drop-target").forEach(function (el) { el.classList.remove("drop-target"); });
      if (Number(sw.dataset.index) !== dragFrom) sw.classList.add("drop-target");
    });

    els.palette.addEventListener("drop", function (e) {
      const sw = e.target.closest(".swatch");
      if (!sw || dragFrom < 0) return;
      e.preventDefault();
      reorder(dragFrom, Number(sw.dataset.index));
      dragFrom = -1;
    });

    els.palette.addEventListener("dragend", function () {
      dragFrom = -1;
      $$(".swatch").forEach(function (el) {
        el.classList.remove("dragging");
        el.classList.remove("drop-target");
      });
    });

    /* inspector */
    $("#copyRow").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-copy]");
      if (!btn) return;
      const hex = state.colors[state.selected];
      const kind = btn.dataset.copy;
      if (kind === "hex") copy(hex.toUpperCase(), "Copied " + hex.toUpperCase());
      else if (kind === "rgb") copy(CM.rgbString(hex), "RGB copied");
      else if (kind === "hsl") copy(CM.hslString(hex), "HSL copied");
      else if (kind === "oklch") copy(CM.oklchString(hex), "OKLCH copied");
    });

    els.hexInput.addEventListener("input", function () {
      const value = els.hexInput.value.trim();
      if (!/^#?[0-9a-f]{6}$/i.test(value)) return;
      const hex = "#" + value.replace("#", "").toLowerCase();
      state.colors[state.selected] = hex;
      renderSwatches();
      updateReadout(hex);
      const hsl = CM.hexToHsl(hex);
      if (hsl) {
        els.hue.value = String(hsl.h);
        els.sat.value = String(hsl.s);
        els.light.value = String(hsl.l);
        els.hueOut.textContent = String(hsl.h);
        els.satOut.textContent = String(hsl.s);
        els.lightOut.textContent = String(hsl.l);
      }
      renderVisibleView();
      persist();
    });
    els.hexInput.addEventListener("change", function () {
      commitHistory();
      updateHistoryButtons();
    });

    function onSlider() {
      sliderLock = true;
      const hex = CM.hslToHex(Number(els.hue.value), Number(els.sat.value), Number(els.light.value));
      els.hueOut.textContent = els.hue.value;
      els.satOut.textContent = els.sat.value;
      els.lightOut.textContent = els.light.value;
      state.colors[state.selected] = hex;
      renderSwatches();
      updateReadout(hex);
      renderVisibleView();
      persist();
      sliderLock = false;
    }

    [els.hue, els.sat, els.light].forEach(function (slider) {
      slider.addEventListener("input", onSlider);
      slider.addEventListener("change", function () {
        commitHistory();
        updateHistoryButtons();
        renderInspector();
      });
    });

    els.lockSel.addEventListener("click", function () { toggleLock(state.selected); });

    els.baseSel.addEventListener("click", function () {
      const hex = state.colors[state.selected];
      syncSeedFromHex(hex);
      syncSeedInput();
      persist();
      toast("Base color set — hit Generate for a new family");
    });

    els.resetSel.addEventListener("click", function () {
      const hex = CM.hslToHex(Math.random() * 360, 60 + Math.random() * 30, 45 + Math.random() * 20);
      setSelectedColor(hex, true);
      toast("Color shuffled");
    });

    els.shades.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-shade]");
      if (!btn) return;
      setSelectedColor(btn.dataset.shade, true);
    });

    /* contrast */
    els.fg.addEventListener("input", renderContrast);
    els.bg.addEventListener("input", renderContrast);
    $("#swapColors").addEventListener("click", function () {
      const fg = els.fg.value;
      els.fg.value = els.bg.value;
      els.bg.value = fg;
      renderContrast();
    });
    $("#fixBtn").addEventListener("click", function () {
      const fixed = CM.adjustForContrast(els.fg.value, els.bg.value, 4.5);
      els.fg.value = fixed;
      renderContrast();
      toast("Text color adjusted to " + fixed.toUpperCase());
    });

    els.matrix.addEventListener("click", function (e) {
      const cell = e.target.closest("button.cell");
      if (!cell) return;
      els.fg.value = cell.dataset.fg;
      els.bg.value = cell.dataset.bg;
      renderContrast();
      toast("Loaded " + cell.dataset.fg.toUpperCase() + " on " + cell.dataset.bg.toUpperCase());
    });

    /* vision + preview */
    els.previewTheme.addEventListener("click", function () {
      state.previewDark = !state.previewDark;
      renderPreview();
    });

    /* saved */
    els.saved.addEventListener("click", function (e) {
      const item = e.target.closest(".saved-item");
      if (!item) return;
      const list = getSaved();
      const entry = list.find(function (p) { return p.id === item.dataset.id; });
      if (!entry) return;
      const act = e.target.closest("[data-act]");
      if (!act) return;
      if (act.dataset.act === "load") {
        applyPalette(entry.colors, { history: true });
        setView("inspect");
        toast("Loaded \u201c" + entry.name + "\u201d");
      } else if (act.dataset.act === "rename") {
        openSaveDialog(entry);
      } else if (act.dataset.act === "delete") {
        openDeleteDialog(entry);
      }
    });

    /* top actions */
    $("#saveBtn").addEventListener("click", function () { openSaveDialog(null); });
    $("#importBtn").addEventListener("click", openImportDialog);
    $("#helpBtn").addEventListener("click", openHelp);

    $("#shareBtn").addEventListener("click", function () { runExport("link"); });

    els.exportBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      const open = els.exportMenu.hidden;
      els.exportMenu.hidden = !open;
      els.exportBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    els.exportMenu.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-export]");
      if (!btn) return;
      closeMenu();
      runExport(btn.dataset.export);
    });

    document.addEventListener("click", function (e) {
      if (!e.target.closest(".menu-wrap")) closeMenu();
    });

    $("#backupBtn").addEventListener("click", function () {
      const list = getSaved();
      if (!list.length) {
        toast("Nothing to back up yet");
        return;
      }
      download("palette-studio-backup.json", JSON.stringify({ version: 1, palettes: list }, null, 2), "application/json");
      toast("Backup downloaded");
    });

    $("#themeBtn").addEventListener("click", function () {
      setTheme(state.theme === "dark" ? "light" : "dark");
    });

    /* modal */
    els.modal.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) closeModal();
    });

    /* keyboard */
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeModal();
        closeMenu();
        return;
      }
      if (!els.modal.hidden) return;
      const t = e.target;
      const typing = t && t.closest && t.closest("input, select, textarea, [contenteditable]");
      if (typing) return;

      if (e.code === "Space" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        regenerate(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (e.key === "?") {
        e.preventDefault();
        openHelp();
        return;
      }
      if (e.key.toLowerCase() === "l") {
        toggleLock(state.selected);
        return;
      }
      if (/^[1-9]$/.test(e.key)) {
        const i = Number(e.key) - 1;
        if (i < state.colors.length) selectColor(i);
      }
    });
  }

  /* ---------- init ---------- */

  function init() {
    const ui = readJSON(STORE_UI, {});
    setTheme(ui && ui.theme === "light" ? "light" : "dark");

    bind();

    const fromHash = parseHash();
    if (fromHash) {
      applyPalette(fromHash, { history: true });
    } else if (restoreLast()) {
      syncContrast();
      commitHistory();
      refresh();
    } else {
      state.colors = P.generate({
        hue: state.seedHue,
        chroma: state.seedC,
        n: 5,
        mode: state.harmony,
        mood: state.mood,
      });
      state.locks = state.colors.map(function () { return false; });
      syncSeedInput();
      syncContrast();
      commitHistory();
      refresh();
    }

    updateHistoryButtons();
    renderSaved();
    setView("inspect");
  }

  init();
})();
