/* Image tools: picker, converter, editor, SVG recolor, collage, compressor, resizer. */
import { StudioUI, icon, toast } from "../shell.mjs";
import {
  S, D, $, colorField, sliderField, selectField, fileDrop, loadImageFile,
  downloadCanvas, canvasToBlob, fileSize,
} from "./common.mjs";

const CM = window.ColorMath;

function imageStage(img, maxW = 1000, maxH = 620) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, maxW / img.width, maxH / img.height);
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/* ---------- 24. image color picker ---------- */
function mountImagePicker(root) {
  root.innerHTML = `
    <div class="split split-wide">
      <div class="tool-stack">
        <div data-drop></div>
        <div class="panel">
          <div class="panel-head"><h3>Picked color</h3><span class="note" data-hover>Hover the image</span></div>
          <div style="border-radius:12px;min-height:100px;padding:16px;display:flex;flex-direction:column;justify-content:flex-end" data-picked>
            <strong data-picked-hex style="font-family:var(--font-mono);font-size:1.4rem">#000000</strong>
            <span data-picked-name style="font-size:0.76rem;opacity:0.75"></span>
          </div>
          <div class="inline" style="margin-top:10px">
            <label class="inline" style="font-size:0.76rem;color:var(--ink-2)"><input type="checkbox" data-average checked /> 3×3 average</label>
            <button class="btn btn-sm" data-copy-picked>${icon("copy")} Copy</button>
            <button class="btn btn-sm" data-save-picked>${icon("heart")} Favourite</button>
          </div>
        </div>
        <div class="panel panel-soft">
          <div class="panel-head"><h3>Picked history</h3><button class="mini-icon" data-clear aria-label="Clear history">${icon("trash")}</button></div>
          <div class="history-strip" data-history></div>
        </div>
      </div>
      <div class="panel" data-preview-panel>
        <div class="panel-head"><h2>Click a pixel</h2><span class="note" data-meta>No image loaded</span></div>
        <div class="canvas-wrap" data-wrap>
          <div style="padding:44px 20px;text-align:center;color:var(--muted);font-size:0.84rem" data-placeholder>Upload an image to start picking exact pixels.</div>
          <canvas data-canvas hidden></canvas>
          <div class="loupe" data-loupe></div>
        </div>
      </div>
    </div>`;
  const historyKey = "palette-studio:picked-history:v1";
  let img = null, picked = "#000000";
  const drop = fileDrop({ title: "Drop an image or click to upload", onFile: async (file) => {
    try {
      img = await loadImageFile(file);
      const c = imageStage(img, 1100, 640);
      const live = $("[data-canvas]", root);
      live.width = c.width; live.height = c.height;
      live.getContext("2d").drawImage(c, 0, 0);
      live.hidden = false;
      $("[data-placeholder]", root).hidden = true;
      $("[data-meta]", root).textContent = img.width + " × " + img.height + " · " + fileSize(file.size);
      toast("Image ready — click any pixel");
    } catch (e) { toast(e.message); }
  } });
  $("[data-drop]", root).append(drop.el);
  const canvas = $("[data-canvas]", root);
  const loupe = $("[data-loupe]", root);
  const loupeCanvas = document.createElement("canvas");
  loupeCanvas.width = 96; loupeCanvas.height = 96;
  loupe.style.backgroundImage = "none";
  loupe.append(loupeCanvas);
  loupe.style.display = "none";

  function pixelAt(clientX, clientY, average) {
    const rect = canvas.getBoundingClientRect();
    const sx = (clientX - rect.left) * (canvas.width / rect.width);
    const sy = (clientY - rect.top) * (canvas.height / rect.height);
    const x = Math.floor(sx), y = Math.floor(sy);
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return null;
    const ctx = canvas.getContext("2d");
    if (!average) {
      const d = ctx.getImageData(x, y, 1, 1).data;
      return { r: d[0], g: d[1], b: d[2], x, y };
    }
    const x0 = Math.max(0, x - 1), y0 = Math.max(0, y - 1);
    const w = Math.min(3, canvas.width - x0), h = Math.min(3, canvas.height - y0);
    const data = ctx.getImageData(x0, y0, w, h).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < data.length; i += 4) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
    return { r: r / n, g: g / n, b: b / n, x, y };
  }
  function show(clientX, clientY) {
    if (!img) return;
    const p = pixelAt(clientX, clientY, $("[data-average]", root).checked);
    if (!p) return;
    const hex = S.rgb255ToHex(p.r, p.g, p.b);
    $("[data-hover]", root).textContent = hex.toUpperCase() + " · x" + p.x + " y" + p.y;
    $("[data-picked]", root).style.background = hex;
    $("[data-picked]", root).style.color = S.textOn(hex);
    $("[data-picked-hex]", root).textContent = hex.toUpperCase();
    $("[data-picked-name]", root).textContent = CM.nameColor(hex);
    const ctx = loupeCanvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 96, 96);
    ctx.drawImage(canvas, p.x - 4, p.y - 4, 9, 9, 0, 0, 96, 96);
    const rect = canvas.getBoundingClientRect();
    const wrapRect = $("[data-wrap]", root).getBoundingClientRect();
    loupe.style.display = "block";
    loupe.style.left = (clientX - wrapRect.left + 16) + "px";
    loupe.style.top = (clientY - wrapRect.top - 110) + "px";
    picked = hex;
  }
  canvas.addEventListener("pointermove", (e) => show(e.clientX, e.clientY));
  canvas.addEventListener("pointerleave", () => { loupe.style.display = "none"; });
  canvas.addEventListener("click", (e) => {
    show(e.clientX, e.clientY);
    picked = picked;
    $("[data-picked-hex]", root).textContent = picked.toUpperCase();
    const list = S.readJSON(historyKey, []);
    S.writeJSON(historyKey, [picked].concat(list.filter((c) => c !== picked)).slice(0, 16));
    renderHistory();
    toast("Picked " + picked.toUpperCase());
  });
  function renderHistory() {
    const list = S.readJSON(historyKey, []);
    $("[data-history]", root).innerHTML = list.length ? list.map((c) => `<button class="hchip" data-copy="${c}" style="background:${c}" title="${c}" aria-label="Copy ${c}"></button>`).join("") : '<span class="note">No colors picked yet.</span>';
  }
  $("[data-copy-picked]", root).addEventListener("click", () => StudioUI.copy(picked.toUpperCase()));
  $("[data-save-picked]", root).addEventListener("click", () => {
    const list = S.readJSON("palette-studio:favourites:v1", []);
    S.writeJSON("palette-studio:favourites:v1", [picked].concat(list.filter((c) => c !== picked)).slice(0, 60));
    toast("Added to favourites");
  });
  $("[data-clear]", root).addEventListener("click", () => { S.writeJSON(historyKey, []); renderHistory(); });
  renderHistory();
}

/* ---------- 25. converter ---------- */
function mountImageConverter(root) {
  root.innerHTML = `
    <div class="split split-wide">
      <div class="tool-stack">
        <div data-drop></div>
        <div class="panel tool-stack">
          <div data-format></div>
          <div data-quality></div>
          <div data-maxw></div>
          <div data-bg></div>
          <button class="btn btn-primary" data-convert>${icon("repeat")} Convert &amp; download</button>
        </div>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Preview</h2><span class="note" data-meta>No image</span></div>
          <div class="canvas-wrap" data-preview><span class="note" style="padding:40px">Upload an image to preview it.</span></div>
        </div>
        <div class="panel panel-soft" data-result hidden>
          <div class="panel-head"><h3>Result</h3></div>
          <div class="file-meta" data-stats></div>
        </div>
      </div>
    </div>`;
  let img = null, file = null;
  let format = "image/jpeg", quality = 0.9, maxW = 0, bg = "#ffffff";
  const drop = fileDrop({ title: "Drop an image to convert", onFile: async (f) => {
    try {
      img = await loadImageFile(f); file = f;
      const wrap = $("[data-preview]", root);
      const c = imageStage(img, 900, 520);
      wrap.innerHTML = ""; wrap.append(c);
      $("[data-meta]", root).textContent = `${img.width} × ${img.height} · ${f.type || "image"} · ${fileSize(f.size)}`;
      $("[data-result]", root).hidden = true;
    } catch (e) { toast(e.message); }
  } });
  $("[data-drop]", root).append(drop.el);
  $("[data-format]", root).append(selectField("Output format", [["image/png", "PNG (lossless, alpha)"], ["image/jpeg", "JPEG (small photos)"], ["image/webp", "WebP (modern)"]], format, (v) => { format = v; qualityCtrl.el.style.display = v === "image/png" ? "none" : ""; }).el);
  const qualityCtrl = sliderField("Quality", 10, 100, 90, (v) => { quality = v / 100; }, 1, "%");
  $("[data-quality]", root).append(qualityCtrl.el);
  const maxCtrl = sliderField("Max width (0 = original)", 0, 4000, 0, (v) => { maxW = v; }, 50, "px");
  $("[data-maxw]", root).append(maxCtrl.el);
  const bgField = colorField("JPEG background", "#FFFFFF", (v) => { bg = v; });
  $("[data-bg]", root).append(bgField.el);
  $("[data-convert]", root).addEventListener("click", async () => {
    if (!img) { toast("Upload an image first"); return; }
    const scale = maxW && img.width > maxW ? maxW / img.width : 1;
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    const ctx = c.getContext("2d");
    if (format === "image/jpeg") { ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const blob = await canvasToBlob(c, format, quality);
    S.download("palette-studio-converted." + (format === "image/jpeg" ? "jpg" : format.split("/")[1]), blob);
    $("[data-result]", root).hidden = false;
    $("[data-stats]", root).innerHTML = `<span>Dimensions <strong>${c.width} × ${c.height}</strong></span><span>Original <strong>${fileSize(file.size)}</strong></span><span>Converted <strong>${fileSize(blob.size)}</strong></span><span>Saved <strong>${file.size > blob.size ? Math.round((1 - blob.size / file.size) * 100) + "%" : "0%"}</strong></span>`;
    toast("Converted and downloaded");
  });
}

/* ---------- 26. photo editor ---------- */
function mountPhotoEditor(root) {
  root.innerHTML = `
    <div class="split split-wide">
      <div class="tool-stack">
        <div data-drop></div>
        <div class="panel tool-stack" data-controls hidden>
          <div data-presets class="pill-group"></div>
          <div data-sliders class="form-grid"></div>
          <div class="inline">
            <button class="btn btn-sm" data-reset>${icon("rotate")} Reset</button>
            <button class="btn btn-sm" data-compare>${icon("eye")} Hold to compare</button>
          </div>
          <div class="inline">
            <select class="select" data-format style="max-width:130px" aria-label="Output format">
              <option value="image/png">PNG</option><option value="image/jpeg" selected>JPEG</option><option value="image/webp">WebP</option>
            </select>
            <button class="btn btn-primary grow" data-download>${icon("download")} Download</button>
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Live preview</h2><span class="note" data-meta>No image</span></div>
        <div class="canvas-wrap" data-preview><span class="note" style="padding:40px">Upload a photo to start editing.</span></div>
        <p class="note" style="margin-top:10px">Adjustments are applied in the browser with canvas filters. The original file is never modified.</p>
      </div>
    </div>`;
  let img = null, file = null, sourceCanvas = null;
  const state = { brightness: 100, contrast: 100, saturate: 100, hue: 0, blur: 0, grayscale: 0, sepia: 0 };
  const drop = fileDrop({ title: "Drop a photo or click to upload", onFile: async (f) => {
    try {
      img = await loadImageFile(f); file = f;
      sourceCanvas = imageStage(img, 1000, 620);
      $("[data-controls]", root).hidden = false;
      $("[data-meta]", root).textContent = `${img.width} × ${img.height} · ${fileSize(f.size)}`;
      paint();
    } catch (e) { toast(e.message); }
  } });
  $("[data-drop]", root).append(drop.el);
  const wrap = $("[data-preview]", root);
  const output = document.createElement("canvas");
  function filter() {
    return `brightness(${state.brightness}%) contrast(${state.contrast}%) saturate(${state.saturate}%) hue-rotate(${state.hue}deg) blur(${state.blur}px) grayscale(${state.grayscale}%) sepia(${state.sepia}%)`;
  }
  function paint() {
    if (!sourceCanvas) return;
    output.width = sourceCanvas.width;
    output.height = sourceCanvas.height;
    const ctx = output.getContext("2d");
    ctx.filter = filter();
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.filter = "none";
    if (wrap.firstChild !== output) { wrap.innerHTML = ""; wrap.append(output); }
  }
  const sliders = $("[data-sliders]", root);
  const defs = [
    ["brightness", "Brightness", 0, 200, 100, "%"],
    ["contrast", "Contrast", 0, 200, 100, "%"],
    ["saturate", "Saturation", 0, 220, 100, "%"],
    ["hue", "Hue rotate", -180, 180, 0, "°"],
    ["blur", "Blur", 0, 12, 0, "px"],
    ["grayscale", "Grayscale", 0, 100, 0, "%"],
    ["sepia", "Sepia", 0, 100, 0, "%"],
  ];
  defs.forEach(([key, label, min, max, val, suffix]) => {
    sliders.append(sliderField(label, min, max, val, (v) => { state[key] = v; paint(); }, key === "blur" ? 0.5 : 1, suffix).el);
  });
  const presets = [
    ["Original", { brightness: 100, contrast: 100, saturate: 100, hue: 0, blur: 0, grayscale: 0, sepia: 0 }],
    ["Warm", { brightness: 104, contrast: 106, saturate: 118, hue: 8, blur: 0, grayscale: 0, sepia: 12 }],
    ["Cool", { brightness: 102, contrast: 108, saturate: 96, hue: -12, blur: 0, grayscale: 0, sepia: 0 }],
    ["Mono", { brightness: 102, contrast: 118, saturate: 0, hue: 0, blur: 0, grayscale: 100, sepia: 0 }],
    ["Fade", { brightness: 108, contrast: 88, saturate: 78, hue: 0, blur: 0, grayscale: 0, sepia: 18 }],
    ["Punch", { brightness: 102, contrast: 128, saturate: 145, hue: 0, blur: 0, grayscale: 0, sepia: 0 }],
  ];
  $("[data-presets]", root).innerHTML = presets.map(([n]) => `<button class="pill" type="button" data-preset="${n}">${n}</button>`).join("");
  $("[data-presets]", root).addEventListener("click", (e) => {
    const b = e.target.closest("[data-preset]");
    if (!b) return;
    const p = presets.find(([n]) => n === b.dataset.preset);
    if (!p) return;
    Object.assign(state, p[1]);
    sliders.innerHTML = "";
    defs.forEach(([key, label, min, max, , suffix]) => sliders.append(sliderField(label, min, max, state[key], (v) => { state[key] = v; paint(); }, key === "blur" ? 0.5 : 1, suffix).el));
    paint();
  });
  $("[data-reset]", root).addEventListener("click", () => { Object.assign(state, presets[0][1]); sliders.innerHTML = ""; defs.forEach(([key, label, min, max, , suffix]) => sliders.append(sliderField(label, min, max, state[key], (v) => { state[key] = v; paint(); }, key === "blur" ? 0.5 : 1, suffix).el)); paint(); });
  $("[data-compare]", root).addEventListener("pointerdown", () => { const ctx = output.getContext("2d"); ctx.filter = "none"; ctx.clearRect(0, 0, output.width, output.height); ctx.drawImage(sourceCanvas, 0, 0); });
  $("[data-compare]", root).addEventListener("pointerup", paint);
  $("[data-compare]", root).addEventListener("pointerleave", () => { if (sourceCanvas) paint(); });
  $("[data-download]", root).addEventListener("click", () => {
    if (!img) { toast("Upload a photo first"); return; }
    paint();
    const fmt = $("[data-format]", root).value;
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext("2d");
    ctx.filter = filter();
    ctx.drawImage(img, 0, 0);
    ctx.filter = "none";
    c.toBlob((b) => { S.download("palette-studio-photo." + (fmt === "image/jpeg" ? "jpg" : fmt.split("/")[1]), b); toast("Photo downloaded"); }, fmt, 0.92);
  });
}

/* ---------- 27. SVG recolor ---------- */
function sanitizeSvg(text) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(text, "image/svg+xml");
  const err = doc.querySelector("parsererror");
  if (err) throw new Error("That doesn't look like valid SVG markup");
  const svg = doc.documentElement;
  if (!svg || svg.nodeName.toLowerCase() !== "svg") throw new Error("The root element must be <svg>");
  svg.querySelectorAll("script, foreignObject, iframe, object, embed, audio, video, use[href^='http'], use[href^='//']").forEach((n) => n.remove());
  const walk = (el) => {
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on")) el.removeAttribute(attr.name);
      else if ((name === "href" || name === "xlink:href") && /^\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
      else if (name === "style" && /url\s*\(\s*['"]?\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
    });
    Array.from(el.children).forEach(walk);
  };
  walk(svg);
  if (!svg.getAttribute("xmlns")) svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return new XMLSerializer().serializeToString(svg);
}
function recolorSvg(svgText, fill, stroke, doFill, doStroke) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, "image/svg+xml");
  const svg = doc.documentElement;
  const all = [svg].concat(Array.from(svg.querySelectorAll("*")));
  all.forEach((el) => {
    const tag = el.nodeName.toLowerCase();
    if (tag === "defs" || tag === "lineargradient" || tag === "radialgradient" || tag === "stop" || tag === "clippath" || tag === "mask") return;
    const f = el.getAttribute("fill");
    if (doFill && f && f !== "none" && !/^url\(/i.test(f) && !(el.closest("defs"))) el.setAttribute("fill", fill);
    else if (doFill && tag !== "svg" && !f && el.getAttribute("stroke")) el.setAttribute("fill", fill);
    const s = el.getAttribute("stroke");
    if (doStroke && s && s !== "none" && !/^url\(/i.test(s)) el.setAttribute("stroke", stroke);
  });
  return new XMLSerializer().serializeToString(svg);
}
function mountSvgRecolor(root) {
  root.innerHTML = `
    <div class="split split-wide">
      <div class="tool-stack">
        <div class="panel">
          <div class="inline-between" style="margin-bottom:8px"><span class="label">SVG source</span>
            <label class="btn btn-sm" style="cursor:pointer">${icon("upload")} Upload<input type="file" accept=".svg,image/svg+xml" hidden data-file /></label>
          </div>
          <textarea class="textarea" rows="8" data-source spellcheck="false" aria-label="SVG source" placeholder="&lt;svg viewBox=&quot;0 0 24 24&quot;&gt;…&lt;/svg&gt;"></textarea>
          <p class="note">Scripts, event handlers, foreignObject and external use references are stripped before preview.</p>
        </div>
        <div class="panel tool-stack">
          <div data-fill></div>
          <div data-stroke></div>
          <div class="inline">
            <label class="inline" style="font-size:0.78rem"><input type="checkbox" data-dofill checked /> Recolor fills</label>
            <label class="inline" style="font-size:0.78rem"><input type="checkbox" data-dostroke checked /> Recolor strokes</label>
          </div>
          <button class="btn btn-primary" data-apply>${icon("brush")} Apply colors</button>
        </div>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Preview</h2><span class="note" data-meta>Paste or upload an SVG</span></div>
          <div class="canvas-wrap" style="min-height:260px;padding:24px" data-preview><span class="note">Your SVG will appear here.</span></div>
        </div>
        <div class="panel"><div class="inline">
          <button class="btn btn-sm" data-download>${icon("download")} Download clean SVG</button>
          <button class="btn btn-sm" data-copy>${icon("copy")} Copy markup</button>
        </div></div>
      </div>
    </div>`;
  const source = $("[data-source]", root);
  let fill = "#4F46E5", stroke = "#111827", current = "", clean = "";
  $("[data-fill]", root).append(colorField("New fill", fill, (v) => { fill = v; }).el);
  $("[data-stroke]", root).append(colorField("New stroke", stroke, (v) => { stroke = v; }).el);
  function preview(svgText) {
    current = svgText;
    const c = $("[data-preview]", root);
    c.innerHTML = '<span class="note">Rendering…</span>';
    const blob = new Blob([svgText], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      c.innerHTML = "";
      img.style.maxWidth = "100%";
      img.style.maxHeight = "420px";
      img.alt = "SVG preview";
      c.append(img);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => { c.innerHTML = '<span class="note" style="color:var(--bad)">Could not render this SVG.</span>'; URL.revokeObjectURL(url); };
    img.src = url;
    $("[data-meta]", root).textContent = "Safe preview · " + Math.round(svgText.length / 1024 * 10) / 10 + " KB";
  }
  function apply() {
    if (!source.value.trim()) { toast("Paste or upload SVG markup first"); return; }
    try {
      clean = sanitizeSvg(source.value);
      const recolored = recolorSvg(clean, fill, stroke, $("[data-dofill]", root).checked, $("[data-dostroke]", root).checked);
      current = recolored;
      preview(recolored);
      toast("SVG recolored and sanitized");
    } catch (e) { toast(e.message); }
  }
  source.addEventListener("input", S.debounce(() => {
    if (!source.value.trim()) return;
    try { clean = sanitizeSvg(source.value); preview(clean); } catch { /* wait for valid input */ }
  }, 400));
  $("[data-file]", root).addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    source.value = await f.text();
    apply();
  });
  $("[data-apply]", root).addEventListener("click", apply);
  $("[data-copy]", root).addEventListener("click", () => { if (current) StudioUI.copy(current); });
  $("[data-download]", root).addEventListener("click", () => {
    if (!clean) { toast("Apply colors first"); return; }
    S.download("palette-studio-icon.svg", clean, "image/svg+xml");
  });
}

/* ---------- 28. collage ---------- */
function mountCollage(root) {
  root.innerHTML = `
    <div class="split split-wide">
      <div class="tool-stack">
        <div data-drop></div>
        <p class="note">Add up to nine images. They are cropped to fill a balanced grid, composed locally, and downloaded as one file.</p>
        <div class="panel tool-stack" data-options hidden>
          <div data-gap></div>
          <div data-bg></div>
          <div data-radius></div>
          <div data-width></div>
          <div class="inline">
            <select class="select" data-format style="max-width:130px" aria-label="Output format"><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option></select>
            <button class="btn btn-primary grow" data-download>${icon("download")} Download collage</button>
          </div>
        </div>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Collage preview</h2><span class="note" data-count>0 images</span></div>
          <div class="canvas-wrap" style="min-height:240px;padding:14px" data-preview><span class="note">Add images to build a collage.</span></div>
        </div>
        <div class="panel">
          <div class="panel-head"><h3>Images</h3><span class="note">Reorder or remove</span></div>
          <div class="history-strip" data-thumbs></div>
        </div>
      </div>
    </div>`;
  let files = [];
  let gap = 10, bg = "#FFFFFF", radius = 12, width = 1200;
  const drop = fileDrop({ title: "Add images", hint: "Up to 9 images · PNG, JPEG or WebP", multiple: true, onFile: async (file) => {
    if (files.length >= 9) { toast("Nine images is the limit"); return; }
    try {
      const img = await loadImageFile(file);
      const tc = document.createElement("canvas");
      const s = Math.min(96 / img.width, 96 / img.height, 1);
      tc.width = Math.max(1, Math.round(img.width * s)); tc.height = Math.max(1, Math.round(img.height * s));
      tc.getContext("2d").drawImage(img, 0, 0, tc.width, tc.height);
      files.push({ img, file, thumb: tc.toDataURL("image/jpeg", 0.7) });
      render();
    }
    catch (e) { toast(e.message); }
  } });
  $("[data-drop]", root).append(drop.el);
  $("[data-gap]", root).append(sliderField("Spacing", 0, 40, gap, (v) => { gap = v; render(); }, 1, "px").el);
  const bgField = colorField("Background", bg, (v) => { bg = v; render(); });
  $("[data-bg]", root).append(bgField.el);
  $("[data-radius]", root).append(sliderField("Corner radius", 0, 40, radius, (v) => { radius = v; render(); }, 1, "px").el);
  $("[data-width]", root).append(sliderField("Output width", 400, 2400, width, (v) => { width = v; render(); }, 100, "px").el);

  function cols() {
    const n = files.length;
    if (n <= 1) return 1;
    if (n === 2) return 2;
    if (n === 3) return 3;
    return Math.ceil(Math.sqrt(n));
  }
  function draw() {
    if (!files.length) return null;
    const c = document.createElement("canvas");
    const cw = Math.round(width);
    const n = files.length;
    const colsCount = cols();
    const rows = Math.ceil(n / colsCount);
    const cell = (cw - gap * (colsCount - 1)) / colsCount;
    const ch = Math.round(cell * (n === 1 ? 0.66 : 1));
    c.width = cw; c.height = Math.round(rows * ch + gap * (rows - 1));
    const ctx = c.getContext("2d");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
    files.forEach(({ img }, i) => {
      const col = i % colsCount, row = Math.floor(i / colsCount);
      const x = col * (cell + gap), y = row * (ch + gap);
      const scale = Math.max(cell / img.width, ch / img.height);
      const sw = img.width * scale, sh = img.height * scale;
      ctx.save();
      roundRect(ctx, x, y, cell, ch, radius);
      ctx.clip();
      ctx.drawImage(img, x + (cell - sw) / 2, y + (ch - sh) / 2, sw, sh);
      ctx.restore();
    });
    return c;
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function render() {
    $("[data-options]", root).hidden = files.length === 0;
    $("[data-count]", root).textContent = files.length + (files.length === 1 ? " image" : " images");
    const preview = $("[data-preview]", root);
    const c = draw();
    if (!c) { preview.innerHTML = '<span class="note">Add images to build a collage.</span>'; }
    else {
      preview.innerHTML = "";
      c.style.maxWidth = "100%";
      c.style.height = "auto";
      preview.append(c);
    }
    $("[data-thumbs]", root).innerHTML = files.map((f, i) => `
      <div class="inline" style="gap:4px">
        <span class="mini-icon" style="background:transparent;border:0" aria-hidden="true"><img src="${f.thumb}" alt="Image ${i + 1}" style="width:44px;height:44px;object-fit:cover;border-radius:8px" /></span>
        <button class="mini-icon" data-left="${i}" aria-label="Move image ${i + 1} left">←</button>
        <button class="mini-icon" data-right="${i}" aria-label="Move image ${i + 1} right">→</button>
        <button class="mini-icon" data-remove="${i}" aria-label="Remove image ${i + 1}">${icon("trash")}</button>
      </div>`).join("");
  }
  $("[data-thumbs]", root).addEventListener("click", (e) => {
    const left = e.target.closest("[data-left]"), right = e.target.closest("[data-right]"), rm = e.target.closest("[data-remove]");
    if (left) { const i = Number(left.dataset.left); if (i > 0) { [files[i - 1], files[i]] = [files[i], files[i - 1]]; render(); } }
    if (right) { const i = Number(right.dataset.right); if (i < files.length - 1) { [files[i + 1], files[i]] = [files[i], files[i + 1]]; render(); } }
    if (rm) { files.splice(Number(rm.dataset.remove), 1); render(); }
  });
  $("[data-download]", root).addEventListener("click", () => {
    const c = draw();
    if (!c) { toast("Add images first"); return; }
    const fmt = $("[data-format]", root).value;
    c.toBlob((b) => { S.download("palette-studio-collage." + (fmt === "image/jpeg" ? "jpg" : "png"), b); toast("Collage downloaded"); }, fmt, 0.92);
  });
  render();
}

/* ---------- 29. compressor ---------- */
function mountCompressor(root) {
  root.innerHTML = `
    <div class="split split-wide">
      <div class="tool-stack">
        <div data-drop></div>
        <div class="panel tool-stack">
          <div data-quality></div>
          <div data-format></div>
          <div data-maxw></div>
          <button class="btn btn-primary" data-download>${icon("archive")} Compress &amp; download</button>
          <div class="file-meta" data-stats hidden></div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Preview</h2><span class="note" data-meta>No image</span></div>
        <div class="canvas-wrap" data-preview><span class="note" style="padding:40px">Upload an image to compress it.</span></div>
      </div>
    </div>`;
  let img = null, file = null;
  let quality = 72, format = "image/jpeg", maxW = 0;
  const drop = fileDrop({ title: "Drop an image to compress", onFile: async (f) => {
    try {
      img = await loadImageFile(f); file = f;
      const wrap = $("[data-preview]", root); wrap.innerHTML = ""; wrap.append(imageStage(img, 900, 520));
      $("[data-meta]", root).textContent = `${img.width} × ${img.height} · ${fileSize(f.size)}`;
      toast("Image loaded — adjust quality and download");
      updateEstimate();
    } catch (e) { toast(e.message); }
  } });
  $("[data-drop]", root).append(drop.el);
  const qualityCtrl = sliderField("Quality", 10, 100, quality, (v) => { quality = v; updateEstimate(); }, 1, "%");
  $("[data-quality]", root).append(qualityCtrl.el);
  $("[data-format]", root).append(selectField("Format", [["image/jpeg", "JPEG"], ["image/webp", "WebP"], ["image/png", "PNG"]], format, (v) => { format = v; updateEstimate(); }).el);
  const maxCtrl = sliderField("Max width (0 = keep)", 0, 5000, 0, (v) => { maxW = v; updateEstimate(); }, 50, "px");
  $("[data-maxw]", root).append(maxCtrl.el);
  function scaled() {
    const c = document.createElement("canvas");
    const scale = maxW && img.width > maxW ? maxW / img.width : 1;
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  const updateEstimate = S.debounce(async () => {
    if (!img) return;
    const c = scaled();
    const blob = await canvasToBlob(c, format, quality / 100);
    $("[data-stats]", root).hidden = false;
    $("[data-stats]", root).innerHTML = `<span>Output <strong>${c.width} × ${c.height}</strong></span><span>Original <strong>${fileSize(file.size)}</strong></span><span>Compressed <strong>${fileSize(blob.size)}</strong></span><span>Saved <strong>${file.size > blob.size ? Math.round((1 - blob.size / file.size) * 100) + "%" : "0%"}</strong></span>`;
  }, 220);
  $("[data-download]", root).addEventListener("click", async () => {
    if (!img) { toast("Upload an image first"); return; }
    const c = scaled();
    const blob = await canvasToBlob(c, format, quality / 100);
    S.download("palette-studio-compressed." + (format === "image/jpeg" ? "jpg" : format.split("/")[1]), blob);
    toast(`Compressed to ${fileSize(blob.size)}`);
  });
}

/* ---------- 30. resizer ---------- */
function mountResizer(root) {
  root.innerHTML = `
    <div class="split split-wide">
      <div class="tool-stack">
        <div data-drop></div>
        <div class="panel tool-stack">
          <div class="form-grid two">
            <div class="field"><label for="rzW">Width (px)</label><input class="input" id="rzW" type="number" min="1" max="8000" value="1200" data-w /></div>
            <div class="field"><label for="rzH">Height (px)</label><input class="input" id="rzH" type="number" min="1" max="8000" value="800" data-h /></div>
          </div>
          <label class="inline" style="font-size:0.8rem"><input type="checkbox" data-lock checked /> Lock aspect ratio</label>
          <div data-percent></div>
          <div data-format></div>
          <button class="btn btn-primary" data-download>${icon("maximize")} Resize &amp; download</button>
          <div class="file-meta" data-stats hidden></div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>Preview</h2><span class="note" data-meta>No image</span></div>
        <div class="canvas-wrap" data-preview><span class="note" style="padding:40px">Upload an image to resize it.</span></div>
      </div>
    </div>`;
  let img = null, file = null, ratio = 1, format = "image/png";
  const w = $("[data-w]", root), h = $("[data-h]", root);
  const drop = fileDrop({ title: "Drop an image to resize", onFile: async (f) => {
    try {
      img = await loadImageFile(f); file = f; ratio = img.width / img.height;
      w.value = img.width; h.value = img.height;
      const wrap = $("[data-preview]", root); wrap.innerHTML = ""; wrap.append(imageStage(img, 900, 520));
      $("[data-meta]", root).textContent = `${img.width} × ${img.height} · ${fileSize(f.size)}`;
      $("[data-stats]", root).hidden = false;
      $("[data-stats]", root).innerHTML = `<span>Current <strong>${img.width} × ${img.height}</strong></span><span>File <strong>${fileSize(f.size)}</strong></span>`;
    } catch (e) { toast(e.message); }
  } });
  $("[data-drop]", root).append(drop.el);
  w.addEventListener("input", () => {
    if (!img) return;
    if ($("[data-lock]", root).checked) h.value = Math.max(1, Math.round(Number(w.value) / ratio));
  });
  h.addEventListener("input", () => {
    if (!img) return;
    if ($("[data-lock]", root).checked) w.value = Math.max(1, Math.round(Number(h.value) * ratio));
  });
  const percent = sliderField("Or scale by percentage", 10, 300, 100, (v) => {
    if (!img) return;
    w.value = Math.max(1, Math.round(img.width * v / 100));
    h.value = Math.max(1, Math.round(img.height * v / 100));
  }, 1, "%");
  $("[data-percent]", root).append(percent.el);
  $("[data-format]", root).append(selectField("Format", [["image/png", "PNG"], ["image/jpeg", "JPEG"], ["image/webp", "WebP"]], format, (v) => { format = v; }).el);
  $("[data-download]", root).addEventListener("click", () => {
    if (!img) { toast("Upload an image first"); return; }
    const cw = Math.max(1, Math.min(8000, Number(w.value) || img.width));
    const ch = Math.max(1, Math.min(8000, Number(h.value) || img.height));
    const c = document.createElement("canvas"); c.width = cw; c.height = ch;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, cw, ch);
    c.toBlob((b) => { S.download("palette-studio-resized." + (format === "image/jpeg" ? "jpg" : format.split("/")[1]), b); toast(`Resized to ${cw} × ${ch}`); }, format, 0.92);
  });
}

export const tools = {
  "image-color-picker": { mount: mountImagePicker },
  "image-converter": { mount: mountImageConverter },
  "photo-editor": { mount: mountPhotoEditor },
  "svg-recolor": { mount: mountSvgRecolor },
  "collage-maker": { mount: mountCollage },
  "image-compressor": { mount: mountCompressor },
  "image-resizer": { mount: mountResizer },
};
