/* Palette Studio — shared engine and helpers.
   Exposes window.Studio. Depends on window.ColorMath and window.Palette. */
(function (global) {
  "use strict";

  var CM = global.ColorMath || {};
  var P = global.Palette || {};
  var clamp = CM.clamp || function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- hex helpers ---------- */

  function normalizeHex(h) {
    h = String(h == null ? "" : h).trim().replace(/^#/, "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    return /^[0-9a-f]{6}$/i.test(h) ? "#" + h.toLowerCase() : null;
  }
  function isHex(h) { return /^#?[0-9a-f]{6}$/i.test(String(h == null ? "" : h).trim()); }
  function hexToRgb255(hex) {
    var c = CM.hexToRgb ? CM.hexToRgb(hex) : null;
    if (!c) return { r: 0, g: 0, b: 0 };
    return { r: Math.round(c.r * 255), g: Math.round(c.g * 255), b: Math.round(c.b * 255) };
  }
  function rgb255ToHex(r, g, b) {
    function h(v) { v = Math.round(clamp(v, 0, 255)); return v.toString(16).padStart(2, "0"); }
    return "#" + h(r) + h(g) + h(b);
  }

  /* ---------- HSV / HSB ---------- */

  function hexToHsv(hex) {
    var c = CM.hexToRgb(hex); if (!c) return null;
    var r = c.r, g = c.g, b = c.b;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    var h = 0;
    if (d !== 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    var s = max === 0 ? 0 : d / max;
    return { h: Math.round(h), s: Math.round(s * 100), v: Math.round(max * 100) };
  }
  function hsvToHex(h, s, v) {
    h = ((h % 360) + 360) % 360; s = clamp(s, 0, 100) / 100; v = clamp(v, 0, 100) / 100;
    var c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
    var r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return rgb255ToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }

  /* ---------- CMYK ---------- */

  function hexToCmyk(hex) {
    var c = CM.hexToRgb(hex); if (!c) return null;
    var r = c.r, g = c.g, b = c.b;
    var k = 1 - Math.max(r, g, b);
    var d = 1 - k || 1;
    return {
      c: Math.round(((1 - r - k) / d) * 100),
      m: Math.round(((1 - g - k) / d) * 100),
      y: Math.round(((1 - b - k) / d) * 100),
      k: Math.round(k * 100),
    };
  }
  function cmykToHex(c, m, y, k) {
    c = clamp(c, 0, 100) / 100; m = clamp(m, 0, 100) / 100; y = clamp(y, 0, 100) / 100; k = clamp(k, 0, 100) / 100;
    return rgb255ToHex(255 * (1 - c) * (1 - k), 255 * (1 - m) * (1 - k), 255 * (1 - y) * (1 - k));
  }

  /* ---------- XYZ / CIELAB / LCH (D65) ---------- */

  var Xn = 0.95047, Yn = 1.0, Zn = 1.08883;
  function toLinear(v) { return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function fromLinear(v) { return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; }

  function hexToXyz(hex) {
    var c = CM.hexToRgb(hex); if (!c) return null;
    var r = toLinear(c.r), g = toLinear(c.g), b = toLinear(c.b);
    return {
      x: 0.4124564 * r + 0.3575761 * g + 0.1804375 * b,
      y: 0.2126729 * r + 0.7151522 * g + 0.0721750 * b,
      z: 0.0193339 * r + 0.1191920 * g + 0.9503041 * b,
    };
  }
  function xyzToHex(x, y, z) {
    var r = 3.2404542 * x - 1.5371385 * y - 0.4985314 * z;
    var g = -0.9692660 * x + 1.8760108 * y + 0.0415560 * z;
    var b = 0.0556434 * x - 0.2040259 * y + 1.0572252 * z;
    return rgb255ToHex(fromLinear(clamp(r, 0, 1)) * 255, fromLinear(clamp(g, 0, 1)) * 255, fromLinear(clamp(b, 0, 1)) * 255);
  }

  var LAB_EPS = 216 / 24389, LAB_KAPPA = 24389 / 27;
  function labF(t) { return t > LAB_EPS ? Math.cbrt(t) : (LAB_KAPPA * t + 16) / 116; }
  function labFInv(t) { var t3 = t * t * t; return t3 > LAB_EPS ? t3 : (116 * t - 16) / LAB_KAPPA; }

  function xyzToLab(x, y, z) {
    var fx = labF(x / Xn), fy = labF(y / Yn), fz = labF(z / Zn);
    return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
  }
  function labToXyz(L, a, b) {
    var fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
    return { x: Xn * labFInv(fx), y: Yn * labFInv(fy), z: Zn * labFInv(fz) };
  }
  function hexToLab(hex) { var v = hexToXyz(hex); return v ? xyzToLab(v.x, v.y, v.z) : null; }
  function labToHex(L, a, b) { var v = labToXyz(L, a, b); return xyzToHex(v.x, v.y, v.z); }

  function hexToLch(hex) {
    var lab = hexToLab(hex); if (!lab) return null;
    var C = Math.sqrt(lab.a * lab.a + lab.b * lab.b);
    var H = (Math.atan2(lab.b, lab.a) * 180) / Math.PI; if (H < 0) H += 360;
    return { L: lab.L, C: C, H: H };
  }
  function lchToHex(L, C, H) {
    var rad = (H * Math.PI) / 180;
    return labToHex(L, Math.cos(rad) * C, Math.sin(rad) * C);
  }

  /* ---------- OKLab ---------- */

  function hexToOklab(hex) {
    var o = CM.hexToOklch ? CM.hexToOklch(hex) : null; if (!o) return null;
    var rad = (o.H * Math.PI) / 180;
    return { L: o.L, a: Math.cos(rad) * o.C, b: Math.sin(rad) * o.C };
  }
  function oklabToHex(L, a, b) {
    var C = Math.sqrt(a * a + b * b);
    var H = (Math.atan2(b, a) * 180) / Math.PI; if (H < 0) H += 360;
    return CM.oklchToHex ? CM.oklchToHex(L, C, H) : "#000000";
  }

  /* ---------- HWB ---------- */

  function hexToHwb(hex) {
    var c = CM.hexToRgb(hex); if (!c) return null;
    var hsv = hexToHsv(hex);
    var max = Math.max(c.r, c.g, c.b), min = Math.min(c.r, c.g, c.b);
    return { h: hsv.h, w: Math.round(min * 100), b: Math.round((1 - max) * 100) };
  }
  function hwbToHex(h, w, b) {
    w = clamp(w, 0, 100) / 100; b = clamp(b, 0, 100) / 100;
    if (w + b >= 1) { var g = Math.round((w / (w + b)) * 255); return rgb255ToHex(g, g, g); }
    var base = hsvToHex(h, 100, 100);
    var c = CM.hexToRgb(base);
    function mix(v) { return Math.round((v * (1 - w - b) + w) * 255); }
    return rgb255ToHex(mix(c.r), mix(c.g), mix(c.b));
  }

  /* ---------- formatting ---------- */

  function fmt(n, d) { var p = Math.pow(10, d == null ? 2 : d); return Math.round(n * p) / p; }

  function formatColor(hex, format, alpha) {
    if (alpha == null) alpha = 1;
    hex = normalizeHex(hex) || "#000000";
    var rgb = hexToRgb255(hex);
    var hsl = CM.hexToHsl ? CM.hexToHsl(hex) : null;
    switch (format) {
      case "hex": return hex.toUpperCase();
      case "hexa": return (hex + Math.round(clamp(alpha, 0, 1) * 255).toString(16).padStart(2, "0")).toUpperCase();
      case "rgb": return alpha < 1 ? "rgba(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ", " + fmt(alpha, 2) + ")" : "rgb(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ")";
      case "hsl": if (!hsl) return "";
        return alpha < 1 ? "hsla(" + hsl.h + ", " + hsl.s + "%, " + hsl.l + "%, " + fmt(alpha, 2) + ")" : "hsl(" + hsl.h + ", " + hsl.s + "%, " + hsl.l + "%)";
      case "hsv": case "hsb": { var v = hexToHsv(hex); return "hsv(" + v.h + ", " + v.s + "%, " + v.v + "%)"; }
      case "cmyk": { var k = hexToCmyk(hex); return "cmyk(" + k.c + "%, " + k.m + "%, " + k.y + "%, " + k.k + "%)"; }
      case "lab": { var l = hexToLab(hex); return "lab(" + fmt(l.L, 1) + " " + fmt(l.a, 1) + " " + fmt(l.b, 1) + ")"; }
      case "lch": { var lc = hexToLch(hex); return "lch(" + fmt(lc.L, 1) + " " + fmt(lc.C, 1) + " " + fmt(lc.H, 1) + ")"; }
      case "oklab": { var ok = hexToOklab(hex); return "oklab(" + fmt(ok.L, 3) + " " + fmt(ok.a, 3) + " " + fmt(ok.b, 3) + ")"; }
      case "oklch": { var oc = CM.hexToOklch(hex); return "oklch(" + fmt(oc.L * 100, 1) + "% " + fmt(oc.C, 3) + " " + fmt(oc.H, 1) + ")"; }
      case "xyz": { var x = hexToXyz(hex); return "xyz(" + fmt(x.x, 3) + " " + fmt(x.y, 3) + " " + fmt(x.z, 3) + ")"; }
      case "hwb": { var h = hexToHwb(hex); return "hwb(" + h.h + " " + h.w + "% " + h.b + "%)"; }
      default: return hex.toUpperCase();
    }
  }

  /* Parse many textual color formats into {hex, alpha}. */
  function parseColor(input) {
    if (!input) return null;
    var s = String(input).trim().toLowerCase();
    var m;
    if ((m = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})([0-9a-f]{2})?$/))) {
      var base = normalizeHex(m[1]); if (!base) return null;
      var a = m[2] ? parseInt(m[2], 16) / 255 : 1;
      return { hex: base, alpha: a };
    }
    if ((m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/))) {
      return { hex: rgb255ToHex(+m[1], +m[2], +m[3]), alpha: m[4] != null ? +m[4] : 1 };
    }
    if ((m = s.match(/^hsla?\(\s*([\d.]+)[,\s]+([\d.]+)%?[,\s]+([\d.]+)%?(?:[,\s/]+([\d.]+))?\s*\)$/))) {
      return { hex: CM.hslToHex(+m[1], +m[2], +m[3]), alpha: m[4] != null ? +m[4] : 1 };
    }
    if ((m = s.match(/^hsv\(\s*([\d.]+)[,\s]+([\d.]+)%?[,\s]+([\d.]+)%?\s*\)$/))) {
      return { hex: hsvToHex(+m[1], +m[2], +m[3]), alpha: 1 };
    }
    if ((m = s.match(/^hwb\(\s*([\d.]+)[,\s]+([\d.]+)%?[,\s]+([\d.]+)%?\s*\)$/))) {
      return { hex: hwbToHex(+m[1], +m[2], +m[3]), alpha: 1 };
    }
    if ((m = s.match(/^cmyk\(\s*([\d.]+)%?[,\s]+([\d.]+)%?[,\s]+([\d.]+)%?[,\s]+([\d.]+)%?\s*\)$/))) {
      return { hex: cmykToHex(+m[1], +m[2], +m[3], +m[4]), alpha: 1 };
    }
    if ((m = s.match(/^oklch\(\s*([\d.]+)%?[,\s]+([\d.]+)[,\s]+([\d.]+)\s*\)$/))) {
      var L = +m[1] > 1 ? +m[1] / 100 : +m[1];
      return { hex: CM.oklchToHex(L, +m[2], +m[3]), alpha: 1 };
    }
    if ((m = s.match(/^oklab\(\s*([\d.]+)[,\s]+(-?[\d.]+)[,\s]+(-?[\d.]+)\s*\)$/))) {
      var L2 = +m[1] > 1 ? +m[1] / 100 : +m[1];
      return { hex: oklabToHex(L2, +m[2], +m[3]), alpha: 1 };
    }
    if ((m = s.match(/^lab\(\s*([\d.]+)[,\s]+(-?[\d.]+)[,\s]+(-?[\d.]+)\s*\)$/))) {
      return { hex: labToHex(+m[1], +m[2], +m[3]), alpha: 1 };
    }
    if ((m = s.match(/^lch\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)\s*\)$/))) {
      return { hex: lchToHex(+m[1], +m[2], +m[3]), alpha: 1 };
    }
    if ((m = s.match(/^xyz\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)\s*\)$/))) {
      return { hex: xyzToHex(+m[1], +m[2], +m[3]), alpha: 1 };
    }
    return null;
  }

  /* ---------- analysis ---------- */

  var NAMED = (global.StudioData && global.StudioData.NAMED) || global.NAMED_COLORS || [];
  function distance(a, b) {
    var x = hexToOklab(a), y = hexToOklab(b);
    if (!x || !y) return Infinity;
    var dL = x.L - y.L, da = x.a - y.a, db = x.b - y.b;
    return Math.sqrt(dL * dL + da * da + db * db);
  }
  function nearestNamed(hex, count, list) {
    count = count || 5;
    return (list || NAMED).map(function (n) { return { name: n.name, hex: n.hex, source: n.source || "css", d: distance(hex, n.hex) }; })
      .sort(function (a, b) { return a.d - b.d; }).slice(0, count);
  }
  function contrast(a, b) { return CM.contrast ? CM.contrast(a, b) : 1; }
  function wcag(a, b) {
    var r = contrast(a, b);
    return { ratio: r, aa: r >= 4.5, aaa: r >= 7, aaLarge: r >= 3, aaaLarge: r >= 4.5 };
  }
  function bestInk(hex) { return CM.readableInk ? CM.readableInk(hex) : "#000000"; }
  function fixContrast(fg, bg, target) { return CM.adjustForContrast ? CM.adjustForContrast(fg, bg, target || 4.5) : fg; }

  /* ---------- mixing / scales ---------- */

  function mix(a, b, t, space) {
    t = clamp(t == null ? 0.5 : t, 0, 1);
    if (space === "oklab") {
      var x = hexToOklab(a), y = hexToOklab(b);
      return oklabToHex(x.L + (y.L - x.L) * t, x.a + (y.a - x.a) * t, x.b + (y.b - x.b) * t);
    }
    var ca = hexToRgb255(a), cb = hexToRgb255(b);
    return rgb255ToHex(ca.r + (cb.r - ca.r) * t, ca.g + (cb.g - ca.g) * t, ca.b + (cb.b - ca.b) * t);
  }

  function scale(hex, kind, steps) {
    steps = steps || 11;
    var out = [];
    for (var i = 0; i < steps; i++) {
      var t = steps === 1 ? 0 : i / (steps - 1);
      if (kind === "tint") out.push(mix(hex, "#ffffff", t));
      else if (kind === "tone") out.push(mix(hex, "#808080", t));
      else out.push(mix(hex, "#000000", t));
    }
    return out;
  }
  function shades(hex) { return P.shades ? P.shades(hex) : []; }
  function generate(opts) { return P.generate ? P.generate(opts) : []; }

  /* ---------- DOM / UI ---------- */

  function ensureToast() {
    var t = document.getElementById("toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status");
      t.setAttribute("aria-live", "polite"); t.setAttribute("aria-atomic", "true");
      document.body.appendChild(t);
    }
    return t;
  }
  var toastTimer;
  function toast(msg) {
    var t = ensureToast();
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 1900);
  }

  function copyText(text) {
    var done = function () { toast("Copied"); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(done, fallback);
    }
    fallback();
    function fallback() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta); done();
      } catch (e) { toast("Copy failed — select the text manually"); }
    }
  }

  function download(name, data, type) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: type || "text/plain" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function downloadDataUrl(name, url) {
    var a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }

  function swatch(hex, label, opts) {
    opts = opts || {};
    var ink = bestInk(hex);
    return '<button type="button" class="swatch-chip" data-copy="' + hex.toUpperCase() + '" style="background:' + hex + ';color:' + ink + '" title="Copy ' + hex.toUpperCase() + '">' +
      '<span class="sw-hex">' + hex.toUpperCase() + "</span>" +
      (label ? '<span class="sw-label">' + esc(label) + "</span>" : "") +
      "</button>";
  }
  function swatchStrip(colors, labels) {
    return '<div class="swatch-strip">' + colors.map(function (c, i) {
      return swatch(c, labels ? labels[i] : "");
    }).join("") + "</div>";
  }
  function bindCopy(root) {
    (root || document).addEventListener("click", function (e) {
      var b = e.target.closest("[data-copy]");
      if (!b) return;
      copyText(b.getAttribute("data-copy"));
    });
  }

  /* ---------- image ---------- */

  function readFile(file, as) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = reject;
      if (as === "dataurl") fr.readAsDataURL(file); else fr.readAsArrayBuffer(file);
    });
  }
  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("Image failed to load")); };
      img.crossOrigin = "anonymous";
      img.src = src;
    });
  }
  function imageToCanvas(img, maxDim) {
    var max = maxDim || 260;
    var scale = Math.min(max / img.width, max / img.height, 1);
    var canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  }
  function pixelsFromCanvas(canvas) {
    var d = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    var out = [];
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 160) continue;
      out.push([d[i], d[i + 1], d[i + 2]]);
    }
    return out;
  }
  function medianCut(pixels, n) {
    n = Math.max(1, Math.min(n || 6, 16));
    if (!pixels.length) return [];
    var boxes = [pixels.slice()];
    while (boxes.length < n) {
      var idx = -1, best = -1;
      for (var i = 0; i < boxes.length; i++) {
        if (boxes[i].length < 2) continue;
        var rng = rangeOf(boxes[i]);
        if (rng.max > best) { best = rng.max; idx = i; }
      }
      if (idx < 0) break;
      var box = boxes[idx];
      var ch = rangeOf(box).channel;
      box.sort(function (a, b) { return a[ch] - b[ch]; });
      var mid = Math.floor(box.length / 2);
      boxes.splice(idx, 1, box.slice(0, mid), box.slice(mid));
    }
    return boxes.map(function (b) {
      var r = 0, g = 0, bl = 0;
      b.forEach(function (p) { r += p[0]; g += p[1]; bl += p[2]; });
      return rgb255ToHex(r / b.length, g / b.length, bl / b.length);
    }).filter(function (v, i, a) { return a.indexOf(v) === i; });
  }
  function rangeOf(box) {
    var mn = [255, 255, 255], mx = [0, 0, 0];
    box.forEach(function (p) {
      for (var i = 0; i < 3; i++) { if (p[i] < mn[i]) mn[i] = p[i]; if (p[i] > mx[i]) mx[i] = p[i]; }
    });
    var r = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]];
    var max = Math.max(r[0], r[1], r[2]);
    var channel = r[0] === max ? 0 : r[1] === max ? 1 : 2;
    return { max: max, channel: channel };
  }

  /* ---------- storage ---------- */

  var KEY = {
    saved: "palette-studio:saved:v2",
    last: "palette-studio:last:v2",
    ui: "palette-studio:ui:v1",
    gradients: "palette-studio:gradients:v1",
    projects: "palette-studio:projects:v1",
    recent: "palette-studio:recent:v1",
  };
  function readJSON(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function getSaved() { return readJSON(KEY.saved, []); }
  function addSaved(name, colors) {
    var list = getSaved();
    list.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: name || "Palette", colors: colors.slice(), created: Date.now() });
    writeJSON(KEY.saved, list.slice(0, 200));
    return list;
  }
  function recordRecent(slug) {
    var list = readJSON(KEY.recent, []).filter(function (s) { return s !== slug; });
    list.unshift(slug);
    writeJSON(KEY.recent, list.slice(0, 8));
  }

  /* ---------- exports ---------- */

  function paletteCss(colors, prefix) {
    prefix = prefix || "color";
    return ":root {\n" + colors.map(function (c, i) {
      return "  --" + prefix + "-" + (i + 1) + ": " + c.toUpperCase() + ";";
    }).join("\n") + "\n}";
  }
  function paletteJson(colors, meta) {
    return JSON.stringify(Object.assign({ palette: colors.map(function (c) { return c.toUpperCase(); }) }, meta || {}), null, 2);
  }
  function paletteTailwind(colors, name) {
    name = name || "brand";
    return "module.exports = {\n  theme: {\n    extend: {\n      colors: {\n        " + name + ": {\n" +
      colors.map(function (c, i) { return '          "' + (i + 1) * 100 + '": "' + c.toUpperCase() + '",'; }).join("\n") +
      "\n        }\n      }\n    }\n  }\n};";
  }

  /* ---------- extra utilities ---------- */

  function slugify(s) {
    return String(s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "palette";
  }
  function debounce(fn, ms) {
    var t;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, ms == null ? 180 : ms);
    };
  }
  function isDark(hex) { return CM.luminance ? CM.luminance(hex) < 0.35 : true; }
  function textOn(hex) { return CM.readableInk ? CM.readableInk(hex) : "#000000"; }

  /* Parse hex codes from CSS, JSON, arrays or a plain list. */
  function parsePalette(input) {
    if (!input) return [];
    if (Array.isArray(input)) return input.map(normalizeHex).filter(Boolean);
    var s = String(input);
    try {
      var j = JSON.parse(s);
      var arr = Array.isArray(j) ? j : (j.palette || j.colors || []);
      if (Array.isArray(arr)) {
        return arr.map(function (c) {
          return normalizeHex(typeof c === "string" ? c : c && (c.hex || c.value)) || null;
        }).filter(Boolean);
      }
    } catch (e) { /* not JSON */ }
    var found = s.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/ig) || [];
    return found.map(normalizeHex).filter(Boolean);
  }

  /* ---------- code exports ---------- */

  var ROLE_NAMES = ["primary", "secondary", "accent", "surface", "text", "muted", "border", "highlight", "subtle", "deep"];
  function roles(colors, prefix) {
    prefix = prefix || "color";
    return colors.map(function (c, i) {
      return { name: "--" + prefix + "-" + (ROLE_NAMES[i] || "extra-" + (i + 1)), hex: c.toUpperCase() };
    });
  }
  function codeCss(colors, prefix, name) {
    return "/* " + (name || "Palette") + " — generated with Palette Studio */\n:root {\n" +
      roles(colors, prefix).map(function (x) { return "  " + x.name + ": " + x.hex + ";"; }).join("\n") + "\n}";
  }
  function codeScss(colors, prefix, name) {
    return "// " + (name || "Palette") + "\n" +
      roles(colors, prefix).map(function (x) { return "$" + x.name.replace(/^--/, "") + ": " + x.hex + ";"; }).join("\n");
  }
  function codeJson(colors, name) {
    return JSON.stringify({
      name: name || "Palette Studio palette",
      colors: colors.map(function (c, i) { return { role: ROLE_NAMES[i] || "extra-" + (i + 1), hex: c.toUpperCase() }; }),
      generatedBy: "Palette Studio",
    }, null, 2);
  }
  function codeJs(colors) {
    return "export const palette = [\n" + colors.map(function (c) { return '  "' + c.toUpperCase() + '",'; }).join("\n") + "\n];";
  }
  function codeTs(colors) {
    return "export const palette = [\n" + colors.map(function (c) { return '  "' + c.toUpperCase() + '",'; }).join("\n") + "\n] as const;\n\nexport type PaletteColor = (typeof palette)[number];";
  }
  function scaleFrom(colors, steps) {
    var base = colors[Math.floor(colors.length / 2)] || colors[0] || "#3366FF";
    var o = CM.hexToOklch ? CM.hexToOklch(base) : null;
    if (P.shades) {
      var sc = P.shades(base);
      if (sc.length >= steps) return sc.slice(0, steps).map(function (s) { return s.hex; });
    }
    if (!o) return colors;
    var out = [];
    for (var i = 0; i < steps; i++) {
      var t = steps === 1 ? 0 : i / (steps - 1);
      out.push(CM.oklchToHex(0.97 - t * 0.8, Math.min(o.C, 0.3), o.H));
    }
    return out;
  }
  var TW_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  function codeTailwindV3(colors, name) {
    name = slugify(name || "brand");
    var scale = scaleFrom(colors, TW_STEPS.length);
    return "/** Tailwind CSS v3 — tailwind.config.js */\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n        " + name + ": {\n" +
      scale.map(function (c, i) { return '          ' + TW_STEPS[i] + ': "' + c.toUpperCase() + '",'; }).join("\n") +
      "\n        }\n      }\n    }\n  }\n};";
  }
  function codeTailwindV4(colors, name) {
    name = slugify(name || "brand");
    var scale = scaleFrom(colors, TW_STEPS.length);
    return "/* Tailwind CSS v4 — app.css */\n@import \"tailwindcss\";\n\n@theme {\n" +
      scale.map(function (c, i) { return "  --color-" + name + "-" + TW_STEPS[i] + ": " + c.toUpperCase() + ";"; }).join("\n") +
      "\n}";
  }
  function codeAndroid(colors) {
    return "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<resources>\n" +
      roles(colors).map(function (x) { return '    <color name="' + x.name.replace(/^--/, "").replace(/-/g, "_") + '">' + x.hex + "</color>"; }).join("\n") +
      "\n</resources>";
  }
  function codeFlutter(colors) {
    return "import 'package:flutter/material.dart';\n\nclass AppColors {\n  AppColors._();\n\n" +
      roles(colors).map(function (x) {
        return "  static const Color " + x.name.replace(/^--/, "").replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); }) + " = Color(0xFF" + x.hex.replace("#", "") + ");";
      }).join("\n") + "\n}";
  }
  function codeSwift(colors) {
    return "import SwiftUI\n\nextension Color {\n" +
      roles(colors).map(function (x) {
        return "    static let " + x.name.replace(/^--/, "").replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); }) + " = Color(hex: \"" + x.hex + "\")";
      }).join("\n") + "\n}\n\nextension Color {\n    init(hex: String) {\n        let v = UInt64(hex.replacingOccurrences(of: \"#\", with: \"\"), radix: 16) ?? 0\n        self.init(.sRGB, red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255, opacity: 1)\n    }\n}";
  }
  function codeEmbed(colors, name) {
    return "<!-- Palette Studio embed: " + esc(name || "Palette") + " -->\n<div style=\"display:flex;border-radius:12px;overflow:hidden;height:96px\">\n" +
      colors.map(function (c) { return '  <div style="flex:1;background:' + c + '" title="' + c.toUpperCase() + '"></div>'; }).join("\n") +
      "\n</div>";
  }

  /* ---------- SVG / PNG / PDF / ASE ---------- */

  function paletteSvg(colors, name, w, h) {
    w = w || 1200; h = h || 630;
    var n = colors.length || 1;
    var bw = w / n;
    var label = esc((name || "Palette Studio").slice(0, 48));
    var parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Color palette">'];
    colors.forEach(function (c, i) {
      parts.push('<rect x="' + (i * bw).toFixed(2) + '" y="0" width="' + bw.toFixed(2) + '" height="' + h + '" fill="' + c + '"/>');
      parts.push('<text x="' + (i * bw + 20).toFixed(2) + '" y="' + (h - 24) + '" font-family="system-ui, sans-serif" font-size="20" font-weight="600" fill="' + textOn(c) + '">' + c.toUpperCase() + "</text>");
    });
    parts.push('<text x="24" y="44" font-family="system-ui, sans-serif" font-size="22" font-weight="700" fill="' + textOn(colors[0] || "#000000") + '">' + label + "</text>");
    parts.push("</svg>");
    return parts.join("\n");
  }

  function paletteRaster(colors, name, w, h, type, quality) {
    w = w || 1200; h = h || 630;
    return new Promise(function (resolve, reject) {
      try {
        var canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext("2d");
        var n = colors.length || 1, bw = w / n;
        colors.forEach(function (c, i) {
          ctx.fillStyle = c; ctx.fillRect(i * bw, 0, Math.ceil(bw) + 1, h);
          ctx.fillStyle = textOn(c);
          ctx.font = "600 20px system-ui, sans-serif";
          ctx.fillText(c.toUpperCase(), i * bw + 20, h - 24);
        });
        ctx.fillStyle = textOn(colors[0] || "#000000");
        ctx.font = "700 22px system-ui, sans-serif";
        ctx.fillText((name || "Palette Studio").slice(0, 48), 24, 44);
        canvas.toBlob(function (b) { b ? resolve(b) : reject(new Error("Canvas export failed")); }, type || "image/png", quality);
      } catch (e) { reject(e); }
    });
  }
  function palettePng(colors, name, w, h) { return paletteRaster(colors, name, w, h, "image/png"); }

  /* Minimal valid PDF writer: palette bands + hex labels. */
  function palettePdf(colors, name, wPt, hPt) {
    var W = wPt || 842, H = hPt || 595;
    var n = colors.length || 1, bw = W / n;
    var content = [];
    colors.forEach(function (c, i) {
      var rgb = hexToRgb255(c);
      content.push((rgb.r / 255) + " " + (rgb.g / 255) + " " + (rgb.b / 255) + " rg");
      content.push((i * bw).toFixed(2) + " 0 " + bw.toFixed(2) + " " + H + " re f");
      var ink = textOn(c) === "#ffffff" ? "1 1 1 rg" : "0 0 0 rg";
      content.push(ink + " BT /F1 11 Tf " + (i * bw + 12).toFixed(2) + " 18 Td (" + c.toUpperCase() + ") Tj ET");
    });
    content.push("0 0 0 rg BT /F1 16 Tf 24 " + (H - 30) + " Td (" + pdfText(name || "Palette Studio") + ") Tj ET");
    var stream = content.join("\n");
    var objs = [];
    objs.push("<< /Type /Catalog /Pages 2 0 R >>");
    objs.push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    objs.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + W + " " + H + "] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>");
    objs.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
    objs.push("<< /Length " + byteLen(stream) + " >>\nstream\n" + stream + "\nendstream");
    var pdf = "%PDF-1.4\n";
    var offsets = [];
    objs.forEach(function (o, i) {
      offsets.push(byteLen(pdf));
      pdf += (i + 1) + " 0 obj\n" + o + "\nendobj\n";
    });
    var xref = byteLen(pdf);
    pdf += "xref\n0 " + (objs.length + 1) + "\n0000000000 65535 f \n";
    for (var i = 1; i <= objs.length; i++) {
      pdf += String(offsets[i - 1]).padStart(10, "0") + " 00000 n \n";
    }
    pdf += "trailer\n<< /Size " + (objs.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF";
    return pdf;
  }
  function pdfText(s) { return String(s).replace(/[\\()]/g, "\\$&").replace(/[^\x20-\x7e]/g, "?"); }
  function byteLen(s) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(s).length;
    return s.length;
  }

  /* Adobe Swatch Exchange (.ase) — RGB colors. */
  function paletteAse(colors, name) {
    var enc = new TextEncoder();
    function u16(v) { var b = new Uint8Array(2); new DataView(b.buffer).setUint16(0, v); return b; }
    function u32(v) { var b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v); return b; }
    function f32(v) { var b = new Uint8Array(4); new DataView(b.buffer).setFloat32(0, v); return b; }
    function concat(list) {
      var len = list.reduce(function (n, a) { return n + a.length; }, 0);
      var out = new Uint8Array(len), off = 0;
      list.forEach(function (a) { out.set(a, off); off += a.length; });
      return out;
    }
    function nameBlock(label) {
      var bytes = enc.encode(label);
      return concat([u16(bytes.length + 1), bytes, new Uint8Array([0, 0])]);
    }
    var blocks = [concat([enc.encode("ASEF"), u16(1), u16(0), u32(colors.length)])];
    colors.forEach(function (c, i) {
      var rgb = hexToRgb255(c);
      var nm = nameBlock((name || "Color") + " " + (i + 1));
      var body = concat([nm, enc.encode("RGB "), f32(rgb.r / 255), f32(rgb.g / 255), f32(rgb.b / 255), u16(2)]);
      blocks.push(concat([u16(0x0001), u32(body.length), body]));
    });
    return concat(blocks);
  }

  /* ---------- share links ---------- */

  function shareUrl(colors, base) {
    var root = base || (location.origin + location.pathname);
    return root.replace(/[#?].*$/, "") + "#palette=" + colors.map(function (c) { return c.replace("#", ""); }).join("-");
  }
  function readShareHash() {
    var m = (location.hash || "").match(/palette=([0-9a-f-]{6,})/i);
    if (!m) return [];
    return m[1].split("-").filter(function (s) { return s.length === 3 || s.length === 6; }).map(normalizeHex).filter(Boolean);
  }

  /* Build an export payload for any supported format. */
  function buildExport(colors, format, meta) {
    meta = meta || {};
    var name = meta.name || "palette";
    var file = slugify(name);
    switch (format) {
      case "css": return { kind: "text", mode: "copy", data: codeCss(colors, meta.prefix, name) };
      case "scss": return { kind: "text", mode: "copy", data: codeScss(colors, meta.prefix, name) };
      case "tailwind3": return { kind: "text", mode: "download", filename: file + ".tailwind.config.js", mime: "text/javascript", data: codeTailwindV3(colors, name) };
      case "tailwind4": return { kind: "text", mode: "download", filename: "theme.css", mime: "text/css", data: codeTailwindV4(colors, name) };
      case "json": return { kind: "text", mode: "download", filename: file + ".json", mime: "application/json", data: codeJson(colors, name) };
      case "js": return { kind: "text", mode: "download", filename: file + ".js", mime: "text/javascript", data: codeJs(colors) };
      case "ts": return { kind: "text", mode: "download", filename: file + ".ts", mime: "text/typescript", data: codeTs(colors) };
      case "android": return { kind: "text", mode: "download", filename: "colors.xml", mime: "application/xml", data: codeAndroid(colors) };
      case "flutter": return { kind: "text", mode: "download", filename: "app_colors.dart", mime: "text/plain", data: codeFlutter(colors) };
      case "swift": return { kind: "text", mode: "download", filename: "AppColors.swift", mime: "text/plain", data: codeSwift(colors) };
      case "svg": return { kind: "text", mode: "download", filename: file + ".svg", mime: "image/svg+xml", data: paletteSvg(colors, name, meta.w, meta.h) };
      case "pdf": return { kind: "text", mode: "download", filename: file + ".pdf", mime: "application/pdf", data: palettePdf(colors, name) };
      case "ase": return { kind: "blob", mode: "download", filename: file + ".ase", mime: "application/octet-stream", data: new Blob([paletteAse(colors, name)], { type: "application/octet-stream" }) };
      case "png": return { kind: "blob", mode: "download", filename: file + ".png", mime: "image/png", data: palettePng(colors, name, meta.w, meta.h) };
      case "jpeg": case "jpg": return { kind: "blob", mode: "download", filename: file + ".jpg", mime: "image/jpeg", data: paletteRaster(colors, name, meta.w, meta.h, "image/jpeg", 0.94) };
      case "webp": return { kind: "blob", mode: "download", filename: file + ".webp", mime: "image/webp", data: paletteRaster(colors, name, meta.w, meta.h, "image/webp", 0.94) };
      case "url": return { kind: "text", mode: "copy", data: shareUrl(colors, meta.base) };
      case "embed": return { kind: "text", mode: "copy", data: codeEmbed(colors, name) };
      case "list": return { kind: "text", mode: "copy", data: colors.map(function (c) { return c.toUpperCase(); }).join(", ") };
      case "hex": return { kind: "text", mode: "copy", data: colors.map(function (c) { return c.toUpperCase(); }).join("\n") };
      default: return { kind: "text", mode: "copy", data: colors.join(", ") };
    }
  }

  global.Studio = {
    $: $, $$: $$, esc: esc, clamp: clamp,
    normalizeHex: normalizeHex, isHex: isHex,
    hexToRgb255: hexToRgb255, rgb255ToHex: rgb255ToHex,
    hexToHsv: hexToHsv, hsvToHex: hsvToHex,
    hexToCmyk: hexToCmyk, cmykToHex: cmykToHex,
    hexToXyz: hexToXyz, xyzToHex: xyzToHex,
    hexToLab: hexToLab, labToHex: labToHex,
    hexToLch: hexToLch, lchToHex: lchToHex,
    hexToOklab: hexToOklab, oklabToHex: oklabToHex,
    hexToHwb: hexToHwb, hwbToHex: hwbToHex,
    formatColor: formatColor, parseColor: parseColor,
    distance: distance, nearestNamed: nearestNamed,
    contrast: contrast, wcag: wcag, bestInk: bestInk, fixContrast: fixContrast,
    mix: mix, scale: scale, shades: shades, generate: generate,
    toast: toast, copyText: copyText, download: download, downloadDataUrl: downloadDataUrl,
    swatch: swatch, swatchStrip: swatchStrip, bindCopy: bindCopy,
    readFile: readFile, loadImage: loadImage, imageToCanvas: imageToCanvas,
    pixelsFromCanvas: pixelsFromCanvas, medianCut: medianCut,
    readJSON: readJSON, writeJSON: writeJSON, getSaved: getSaved, addSaved: addSaved,
    recordRecent: recordRecent, KEY: KEY,
    paletteCss: paletteCss, paletteJson: paletteJson, paletteTailwind: paletteTailwind,
    slugify: slugify, debounce: debounce, isDark: isDark, textOn: textOn,
    parsePalette: parsePalette,
    codeCss: codeCss, codeScss: codeScss, codeJson: codeJson, codeJs: codeJs, codeTs: codeTs,
    codeTailwindV3: codeTailwindV3, codeTailwindV4: codeTailwindV4,
    codeAndroid: codeAndroid, codeFlutter: codeFlutter, codeSwift: codeSwift, codeEmbed: codeEmbed,
    scaleFrom: scaleFrom, TW_STEPS: TW_STEPS,
    paletteSvg: paletteSvg, palettePng: palettePng, paletteRaster: paletteRaster, palettePdf: palettePdf, paletteAse: paletteAse,
    shareUrl: shareUrl, readShareHash: readShareHash,
    buildExport: buildExport,
    NAMED: NAMED,
  };
})(typeof window !== "undefined" ? window : globalThis);
