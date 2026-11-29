/* Color math: sRGB <-> OKLab/OKLCH plus WCAG contrast.
   Exposes window.ColorMath (also loadable from Node for tests). */
(function (global) {
  "use strict";

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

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
    return "#" + toHexByte(rgb.r) + toHexByte(rgb.g) + toHexByte(rgb.b);
  }

  function hexToRgbString(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return "";
    return (
      "rgb(" +
      Math.round(rgb.r * 255) + ", " +
      Math.round(rgb.g * 255) + ", " +
      Math.round(rgb.b * 255) + ")"
    );
  }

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

  /* Convert OKLCH to hex, reducing chroma until the color fits in sRGB. */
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
      r: linearToSrgb(clamp(lin.r, 0, 1)),
      g: linearToSrgb(clamp(lin.g, 0, 1)),
      b: linearToSrgb(clamp(lin.b, 0, 1)),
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

  /* Pick white or near-black, whichever reads better on this color. */
  function readableInk(hex) {
    return contrast(hex, "#ffffff") >= contrast(hex, "#000000") ? "#ffffff" : "#0b0d10";
  }

  global.ColorMath = {
    clamp,
    hexToRgb,
    rgbToHex,
    hexToRgbString,
    hexToOklch,
    oklchToHex,
    luminance,
    contrast,
    readableInk,
  };
})(typeof window !== "undefined" ? window : globalThis);
