/* Palette construction: harmonies, mood presets and shade scales.
   Exposes window.Palette. */
(function (global) {
  "use strict";

  const CM = global.ColorMath;

  const HARMONIES = {
    analogous: (h, i, n) => h + (n <= 1 ? 0 : (i / (n - 1) - 0.5) * 64),
    monochromatic: (h) => h,
    triadic: (h, i) => h + (i % 3) * 120,
    complementary: (h, i) => h + (i % 2) * 180,
    "split-complement": (h, i) => h + [0, 150, 210][i % 3],
    tetradic: (h, i) => h + [0, 90, 180, 270][i % 4],
    square: (h, i) => h + (i % 4) * 90,
    random: () => Math.random() * 360,
  };

  const MOODS = {
    balanced: { l0: 0.93, l1: 0.34, c: 1.0 },
    pastel: { l0: 0.96, l1: 0.72, c: 0.62 },
    muted: { l0: 0.90, l1: 0.44, c: 0.42 },
    vivid: { l0: 0.88, l1: 0.40, c: 1.45 },
    deep: { l0: 0.74, l1: 0.16, c: 0.85 },
    airy: { l0: 0.98, l1: 0.56, c: 0.75 },
  };

  function hueAt(mode, hue, i, n) {
    const fn = HARMONIES[mode] || HARMONIES.analogous;
    return fn(hue, i, n);
  }

  function generate(opts) {
    const o = opts || {};
    const n = o.n || 5;
    const mode = o.mode || "analogous";
    const mood = MOODS[o.mood] || MOODS.balanced;
    const hue = o.hue == null ? Math.random() * 360 : o.hue;
    const chroma = o.chroma == null ? 0.14 : o.chroma;
    const colors = [];

    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1);
      const L = mood.l0 + (mood.l1 - mood.l0) * t;
      const C = chroma * mood.c * (0.55 + 0.45 * Math.sin(Math.PI * t));
      colors.push(CM.oklchToHex(L, C, hueAt(mode, hue, i, n)));
    }

    return colors;
  }

  /* A 50–950 scale derived from one color. */
  const SHADE_STEPS = [
    ["50", 0.97], ["100", 0.94], ["200", 0.87], ["300", 0.78],
    ["400", 0.68], ["500", 0.58], ["600", 0.49], ["700", 0.40],
    ["800", 0.32], ["900", 0.24], ["950", 0.17],
  ];

  function shades(hex) {
    const o = CM.hexToOklch(hex);
    if (!o) return [];
    return SHADE_STEPS.map(function (step) {
      return {
        step: step[0],
        hex: CM.oklchToHex(step[1], Math.min(o.C, 0.34), o.H),
      };
    });
  }

  global.Palette = {
    HARMONIES: HARMONIES,
    MOODS: MOODS,
    hueAt: hueAt,
    generate: generate,
    shades: shades,
  };
})(typeof window !== "undefined" ? window : globalThis);
