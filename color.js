/* Color math: sRGB <-> OKLab/OKLCH, HSL, WCAG contrast, CVD simulation,
   color naming and contrast repair. Exposes window.ColorMath. */
(function (global) {
  "use strict";

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const clamp01 = (v) => clamp(v, 0, 1);

  /* ---------- hex <-> rgb ---------- */

  function hexToRgb(hex) {
    if (typeof hex !== "string") return null;
    let h = hex.trim().replace(/^#/, "");
    if (h.length === 3) h = h.split("").map((ch) => ch + ch).join("");
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    return {
      r: parseInt(h.slice(0, 2), 16) / 255,
      g: parseInt(h.slice(2, 4), 16) / 255,
      b: parseInt(h.slice(4, 6), 16) / 255,
    };
  }

  function toHexByte(v) {
    return Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, "0");
  }

  function rgbToHex(rgb) {
    if (!rgb) return "#000000";
    return "#" + toHexByte(rgb.r) + toHexByte(rgb.g) + toHexByte(rgb.b);
  }

  function rgbString(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return "";
    return (
      "rgb(" +
      Math.round(rgb.r * 255) + ", " +
      Math.round(rgb.g * 255) + ", " +
      Math.round(rgb.b * 255) + ")"
    );
  }

  const hexToRgbString = rgbString;

  /* ---------- hsl ---------- */

  function hexToHsl(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return null;
    const { r, g, b } = rgb;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }

    return { h: Math.round(h) % 360, s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = clamp(s, 0, 100) / 100;
    l = clamp(l, 0, 100) / 100;

    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0;
    let g = 0;
    let b = 0;

    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }

    return rgbToHex({ r: r + m, g: g + m, b: b + m });
  }

  function hslString(hex) {
    const hsl = hexToHsl(hex);
    if (!hsl) return "";
    return "hsl(" + hsl.h + ", " + hsl.s + "%, " + hsl.l + "%)";
  }

  /* ---------- oklab / oklch ---------- */

  const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const linearToSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

  function linearToOklab(r, g, b) {
    const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
    const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
    const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
    const l_ = Math.cbrt(l);
    const m_ = Math.cbrt(m);
    const s_ = Math.cbrt(s);
    return {
      L: 0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
      a: 1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
      b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_,
    };
  }

  function oklabToLinear(L, A, B) {
    const l_ = L + 0.3963377774 * A + 0.2158037573 * B;
    const m_ = L - 0.1055613458 * A - 0.0638541728 * B;
    const s_ = L - 0.0894841775 * A - 1.2914855480 * B;
    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;
    return {
      r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      b: -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    };
  }

  function oklchToHex(L, C, H) {
    const rad = (H * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    let c = Math.max(0, C);
    let lin = { r: 0, g: 0, b: 0 };

    for (let i = 0; i < 64; i++) {
      lin = oklabToLinear(L, c * cos, c * sin);
      if (
        lin.r >= -0.001 && lin.r <= 1.001 &&
        lin.g >= -0.001 && lin.g <= 1.001 &&
        lin.b >= -0.001 && lin.b <= 1.001
      ) break;
      c *= 0.97;
    }

    return rgbToHex({
      r: linearToSrgb(clamp01(lin.r)),
      g: linearToSrgb(clamp01(lin.g)),
      b: linearToSrgb(clamp01(lin.b)),
    });
  }

  function hexToOklch(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return null;
    const lab = linearToOklab(
      srgbToLinear(rgb.r),
      srgbToLinear(rgb.g),
      srgbToLinear(rgb.b)
    );
    const C = Math.sqrt(lab.a * lab.a + lab.b * lab.b);
    let H = (Math.atan2(lab.b, lab.a) * 180) / Math.PI;
    if (H < 0) H += 360;
    return { L: lab.L, C, H };
  }

  function oklchString(hex) {
    const o = hexToOklch(hex);
    if (!o) return "";
    return (
      "oklch(" + (o.L * 100).toFixed(1) + "% " +
      o.C.toFixed(3) + " " + o.H.toFixed(1) + ")"
    );
  }

  /* ---------- contrast ---------- */

  function luminance(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return 0;
    return (
      0.2126 * srgbToLinear(rgb.r) +
      0.7152 * srgbToLinear(rgb.g) +
      0.0722 * srgbToLinear(rgb.b)
    );
  }

  function contrast(a, b) {
    const la = luminance(a);
    const lb = luminance(b);
    const hi = Math.max(la, lb);
    const lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }

  function readableInk(hex) {
    return contrast(hex, "#ffffff") >= contrast(hex, "#000000") ? "#ffffff" : "#0b0d10";
  }

  /* Nudge a foreground color until it clears `target` against the background. */
  function adjustForContrast(fg, bg, target) {
    const need = target || 4.5;
    const o = hexToOklch(fg);
    if (!o) return fg;

    const darkBg = luminance(bg) < 0.18;
    const dirs = darkBg ? [1, -1] : [-1, 1];

    for (let d = 0; d < dirs.length; d++) {
      let L = o.L;
      for (let i = 0; i < 220; i++) {
        const hex = oklchToHex(clamp01(L), o.C, o.H);
        if (contrast(hex, bg) >= need) return hex;
        L += dirs[d] * 0.005;
        if (L <= 0 || L >= 1) break;
      }
    }

    return oklchToHex(darkBg ? 0.98 : 0.06, Math.min(o.C, 0.08), o.H);
  }

  /* ---------- color vision deficiency ---------- */

  const CVD = {
    protanopia: [
      [0.152286, 1.052583, -0.204868],
      [0.114503, 0.786281, 0.099216],
      [-0.003882, -0.048116, 1.051998],
    ],
    deuteranopia: [
      [0.367322, 0.860646, -0.227968],
      [0.280085, 0.672501, 0.047413],
      [-0.011820, 0.042940, 0.968881],
    ],
    tritanopia: [
      [1.255528, -0.076749, -0.178779],
      [-0.078411, 0.930809, 0.147602],
      [0.004733, 0.691367, 0.303900],
    ],
  };

  function simulate(hex, type) {
    if (!type || type === "none") return hex;
    const rgb = hexToRgb(hex);
    if (!rgb) return hex;

    const r = srgbToLinear(rgb.r);
    const g = srgbToLinear(rgb.g);
    const b = srgbToLinear(rgb.b);

    if (type === "achromatopsia") {
      const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      return rgbToHex({
        r: linearToSrgb(clamp01(y)),
        g: linearToSrgb(clamp01(y)),
        b: linearToSrgb(clamp01(y)),
      });
    }

    const m = CVD[type];
    if (!m) return hex;

    return rgbToHex({
      r: linearToSrgb(clamp01(m[0][0] * r + m[0][1] * g + m[0][2] * b)),
      g: linearToSrgb(clamp01(m[1][0] * r + m[1][1] * g + m[1][2] * b)),
      b: linearToSrgb(clamp01(m[2][0] * r + m[2][1] * g + m[2][2] * b)),
    });
  }

  /* ---------- naming ---------- */

  const HUE_NAMES = [
    [15, "Pink"], [40, "Red"], [65, "Orange"], [100, "Yellow"], [135, "Lime"],
    [165, "Green"], [190, "Emerald"], [215, "Cyan"], [245, "Azure"], [270, "Blue"],
    [290, "Indigo"], [320, "Violet"], [345, "Magenta"], [360, "Pink"],
  ];

  function nameColor(hex) {
    const o = hexToOklch(hex);
    if (!o) return "Unknown";

    if (o.C < 0.035) {
      if (o.L > 0.92) return "White";
      if (o.L < 0.10) return "Black";
      if (o.L > 0.78) return "Light gray";
      if (o.L < 0.28) return "Charcoal";
      return "Slate gray";
    }

    let base = "Red";
    for (let i = 0; i < HUE_NAMES.length; i++) {
      if (o.H < HUE_NAMES[i][0]) { base = HUE_NAMES[i][1]; break; }
    }

    let prefix = "";
    if (o.L < 0.26) prefix = "Deep ";
    else if (o.L < 0.40) prefix = "Dark ";
    else if (o.L > 0.90) prefix = "Pale ";
    else if (o.L > 0.78) prefix = "Light ";
    else if (o.C < 0.07) prefix = "Muted ";

    return prefix + base;
  }

  global.ColorMath = {
    clamp,
    clamp01,
    hexToRgb,
    rgbToHex,
    rgbString,
    hexToRgbString,
    hexToHsl,
    hslToHex,
    hslString,
    hexToOklch,
    oklchToHex,
    oklchString,
    luminance,
    contrast,
    readableInk,
    adjustForContrast,
    simulate,
    nameColor,
  };
})(typeof window !== "undefined" ? window : globalThis);
