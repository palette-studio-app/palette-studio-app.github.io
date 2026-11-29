(function () {
  "use strict";

  const CM = window.ColorMath;
  const $ = (sel) => document.querySelector(sel);

  const STORE_SAVED = "palette-studio:saved:v1";
  const STORE_LAST = "palette-studio:last:v1";

  const els = {
    palette: $("#palette"),
    harmony: $("#harmony"),
    size: $("#size"),
    sizeVal: $("#sizeVal"),
    seed: $("#seed"),
    seedHex: $("#seedHex"),
    generate: $("#generate"),
    toast: $("#toast"),
    fg: $("#fgColor"),
    bg: $("#bgColor"),
    fgHex: $("#fgHex"),
    bgHex: $("#bgHex"),
    ratio: $("#ratio"),
    badges: $("#badges"),
    preview: $("#preview"),
    saved: $("#saved"),
  };

  const state = {
    colors: [],
    locks: new Set(),
    harmony: "analogous",
    baseHue: 265,
    baseC: 0.16,
  };

  let toastTimer = 0;

  /* ---------- palette generation ---------- */

  function hueAt(mode, base, i, n) {
    switch (mode) {
      case "analogous": {
        const t = n <= 1 ? 0 : i / (n - 1) - 0.5;
        return base + t * 64;
      }
      case "monochromatic":
        return base;
      case "triadic":
        return base + (i % 3) * 120;
      case "complementary":
        return base + (i % 2) * 180;
      case "split-complement":
        return base + [0, 150, 210][i % 3];
      case "tetradic":
        return base + [0, 90, 180, 270][i % 4];
      case "random":
        return Math.random() * 360;
      default:
        return base;
    }
  }

  function buildPalette(randomize) {
    if (randomize) {
      state.baseHue = Math.random() * 360;
      state.baseC = 0.09 + Math.random() * 0.07;
    }

    const n = Number(els.size.value);
    const mode = els.harmony.value;
    state.harmony = mode;

    const next = [];
    for (let i = 0; i < n; i++) {
      if (state.locks.has(i) && state.colors[i]) {
        next.push(state.colors[i]);
        continue;
      }
      const t = n === 1 ? 0 : i / (n - 1);
      const L = 0.93 - 0.59 * t;
      const C = state.baseC * (0.55 + 0.45 * Math.sin(Math.PI * t));
      next.push(CM.oklchToHex(L, C, hueAt(mode, state.baseHue, i, n)));
    }
    state.colors = next;

    Array.from(state.locks).forEach((i) => {
      if (i >= n) state.locks.delete(i);
    });

    if (randomize) syncSeedInput();
    renderSwatches();
    syncContrast();
    persist();
  }

  function loadColors(hexes) {
    state.colors = hexes.slice();
    state.locks.clear();
    state.harmony = els.harmony.value;

    const mid = hexes[Math.floor(hexes.length / 2)];
    const o = CM.hexToOklch(mid);
    if (o) {
      state.baseHue = o.H;
      state.baseC = CM.clamp(o.C, 0.004, 0.17);
    }

    els.size.value = String(hexes.length);
    els.sizeVal.textContent = String(hexes.length);
    els.seed.value = mid;
    els.seedHex.textContent = mid.toUpperCase();

    renderSwatches();
    syncContrast();
    persist();
  }

  function syncSeedInput() {
    const hex = CM.oklchToHex(0.62, state.baseC, state.baseHue);
    els.seed.value = hex;
    els.seedHex.textContent = hex.toUpperCase();
  }

  /* ---------- rendering ---------- */

  function renderSwatches() {
    els.palette.style.setProperty("--n", String(state.colors.length));
    els.palette.innerHTML = "";

    state.colors.forEach((hex, i) => {
      const locked = state.locks.has(i);
      const label = hex.toUpperCase();

      const sw = document.createElement("div");
      sw.className = "swatch" + (locked ? " locked" : "");
      sw.style.setProperty("--c", hex);
      sw.style.setProperty("--ink", CM.readableInk(hex));
      sw.innerHTML =
        '<button class="lock" type="button" aria-pressed="' + locked + '" ' +
        'aria-label="' + (locked ? "Unlock" : "Lock") + " " + label + '" ' +
        'title="' + (locked ? "Unlock" : "Lock") + ' color">' +
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"></rect>' +
        '<path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"></path></svg></button>' +
        '<div class="meta">' +
        '<button class="hex" type="button" title="Copy ' + label + '">' + label + "</button>" +
        '<span class="rgb">' + CM.hexToRgbString(hex) + "</span>" +
        "</div>";

      sw.addEventListener("click", (e) => {
        if (e.target.closest(".lock")) {
          toggleLock(i);
        } else {
          copy(label, "Copied " + label);
        }
      });

      els.palette.appendChild(sw);
    });
  }

  function toggleLock(i) {
    if (state.locks.has(i)) state.locks.delete(i);
    else state.locks.add(i);
    renderSwatches();
    persist();
  }

  function syncContrast() {
    if (!state.colors.length) return;
    els.fg.value = state.colors[state.colors.length - 1];
    els.bg.value = state.colors[0];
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
      .map(([label, min]) => {
        const pass = ratio >= min;
        return (
          '<span class="badge ' + (pass ? "pass" : "fail") + '">' +
          label + " " + (pass ? "\u2713" : "\u2715") + "</span>"
        );
      })
      .join("");
  }

  function renderSaved() {
    const list = getSaved();
    if (!list.length) {
      els.saved.innerHTML =
        '<p class="saved-empty">No saved palettes yet. Hit \u201cSave palette\u201d to keep the current one here.</p>';
      return;
    }
    els.saved.innerHTML = list
      .map((pal, idx) => {
        const swatches = pal
          .map((c) => '<span style="background:' + c + '"></span>')
          .join("");
        return (
          '<div class="saved-item" data-index="' + idx + '">' +
          '<button class="saved-load" type="button" title="Load ' + pal.join(", ") + '" ' +
          'aria-label="Load palette ' + pal.join(", ") + '">' + swatches + "</button>" +
          '<button class="saved-del" type="button" aria-label="Delete saved palette" title="Delete">\u00d7</button>' +
          "</div>"
        );
      })
      .join("");
  }

  /* ---------- storage ---------- */

  function getSaved() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_SAVED) || "[]");
      if (!Array.isArray(raw)) return [];
      /* Normalise and drop anything that isn't a palette of valid hex colors. */
      return raw
        .map((pal) => {
          if (!Array.isArray(pal) || pal.length < 3 || pal.length > 8) return null;
          const colors = pal.map((c) => {
            const rgb = CM.hexToRgb(c);
            return rgb ? CM.rgbToHex(rgb) : null;
          });
          return colors.every(Boolean) ? colors : null;
        })
        .filter(Boolean);
    } catch (e) {
      return [];
    }
  }

  function setSaved(list) {
    try {
      localStorage.setItem(STORE_SAVED, JSON.stringify(list.slice(0, 24)));
    } catch (e) {
      /* storage unavailable — the app still works, just without saving */
    }
  }

  function readLast() {
    try {
      const raw = localStorage.getItem(STORE_LAST);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.colors) || data.colors.length < 3) return null;
      const colors = data.colors.map((h) => {
        const rgb = CM.hexToRgb(h);
        return rgb ? CM.rgbToHex(rgb) : null;
      });
      if (colors.some((c) => !c)) return null;
      return { colors: colors, harmony: data.harmony, baseHue: data.baseHue, baseC: data.baseC };
    } catch (e) {
      return null;
    }
  }

  function persist() {
    try {
      localStorage.setItem(
        STORE_LAST,
        JSON.stringify({
          colors: state.colors,
          harmony: state.harmony,
          baseHue: state.baseHue,
          baseC: state.baseC,
        })
      );
    } catch (e) {
      /* ignore */
    }

    try {
      const hash = "#/" + state.colors.map((c) => c.slice(1)).join("-");
      if (location.hash !== hash) history.replaceState(null, "", hash);
    } catch (e) {
      /* file:// or restricted context — ignore */
    }
  }

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, "").trim();
    if (!raw) return null;
    const parts = raw.split("-").filter(Boolean);
    if (parts.length < 3 || parts.length > 8) return null;
    const hexes = parts.map((p) => {
      const rgb = CM.hexToRgb(p);
      return rgb ? CM.rgbToHex(rgb) : null;
    });
    return hexes.every(Boolean) ? hexes : null;
  }

  /* ---------- clipboard + toast ---------- */

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove("show"), 1600);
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
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand("copy");
      } catch (e) {
        ok = false;
      }
      ta.remove();
    }
    showToast(ok ? msg : "Copy failed \u2014 select and copy manually");
  }

  /* ---------- events ---------- */

  function bind() {
    els.generate.addEventListener("click", () => buildPalette(true));

    els.harmony.addEventListener("change", () => buildPalette(false));

    els.size.addEventListener("input", () => {
      els.sizeVal.textContent = els.size.value;
      buildPalette(false);
    });

    els.seed.addEventListener("input", () => {
      const o = CM.hexToOklch(els.seed.value);
      if (!o) return;
      state.baseHue = o.H;
      state.baseC = CM.clamp(o.C, 0.004, 0.17);
      els.seedHex.textContent = els.seed.value.toUpperCase();
      buildPalette(false);
    });

    els.fg.addEventListener("input", renderContrast);
    els.bg.addEventListener("input", renderContrast);
    $("#swapColors").addEventListener("click", () => {
      const fg = els.fg.value;
      els.fg.value = els.bg.value;
      els.bg.value = fg;
      renderContrast();
    });

    $("#copyCss").addEventListener("click", () => {
      const body = state.colors
        .map((c, i) => "  --color-" + (i + 1) + ": " + c.toUpperCase() + ";")
        .join("\n");
      copy(":root {\n" + body + "\n}", "CSS variables copied");
    });

    $("#copyJson").addEventListener("click", () => {
      copy(JSON.stringify(state.colors.map((c) => c.toUpperCase()), null, 2), "JSON copied");
    });

    $("#copyList").addEventListener("click", () => {
      copy(state.colors.map((c) => c.toUpperCase()).join(", "), "Hex list copied");
    });

    $("#share").addEventListener("click", () => {
      const url =
        location.href.split("#")[0] +
        "#/" +
        state.colors.map((c) => c.slice(1)).join("-");
      copy(url, "Share link copied");
    });

    $("#save").addEventListener("click", () => {
      const list = getSaved();
      const key = state.colors.join(",");
      if (list.some((p) => p.join(",") === key)) {
        showToast("Already saved");
        return;
      }
      list.unshift(state.colors.slice());
      setSaved(list);
      renderSaved();
      showToast("Palette saved");
    });

    els.saved.addEventListener("click", (e) => {
      const item = e.target.closest(".saved-item");
      if (!item) return;
      const idx = Number(item.dataset.index);
      const list = getSaved();
      if (e.target.closest(".saved-del")) {
        list.splice(idx, 1);
        setSaved(list);
        renderSaved();
        showToast("Palette removed");
        return;
      }
      if (list[idx]) {
        loadColors(list[idx]);
        showToast("Palette loaded");
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.code !== "Space" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t && t.closest && t.closest("input, select, textarea, button, [contenteditable]")) return;
      e.preventDefault();
      buildPalette(true);
    });
  }

  /* ---------- init ---------- */

  function init() {
    bind();

    const fromHash = parseHash();
    if (fromHash) {
      loadColors(fromHash);
    } else {
      const last = readLast();
      if (last) {
        if (last.harmony && els.harmony.querySelector('option[value="' + last.harmony + '"]')) {
          els.harmony.value = last.harmony;
        }
        loadColors(last.colors);
      } else {
        buildPalette(true);
      }
    }

    renderSaved();
  }

  init();
})();
