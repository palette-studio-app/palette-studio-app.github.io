/* Gradient tools: generator, explorer, palette gradients, mesh, random. */
import { StudioUI, icon, toast } from "../shell.mjs";
import { S, D, $, colorField, sliderField, selectField, downloadCanvas, saveGradient } from "./common.mjs";

const CM = window.ColorMath;

function sortedStops(stops) { return stops.slice().sort((a, b) => a.pos - b.pos); }
function stopCss(stops) {
  return sortedStops(stops).map((s) => `${s.color} ${Math.round(s.pos)}%`).join(", ");
}
export function gradientCss(type, angle, stops) {
  const list = stopCss(stops);
  if (type === "radial") return `radial-gradient(circle at 50% 50%, ${list})`;
  if (type === "conic") return `conic-gradient(from ${angle}deg at 50% 50%, ${list})`;
  return `linear-gradient(${angle}deg, ${list})`;
}
function parseStopPositions(stops) { return sortedStops(stops).map((s) => ({ color: s.color, pos: s.pos / 100 })); }
function colorAt(stops, t) {
  const list = parseStopPositions(stops);
  if (!list.length) return "#000000";
  if (t <= list[0].pos) return list[0].color;
  if (t >= list[list.length - 1].pos) return list[list.length - 1].color;
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i], b = list[i + 1];
    if (t >= a.pos && t <= b.pos) {
      const f = b.pos === a.pos ? 0 : (t - a.pos) / (b.pos - a.pos);
      return S.mix(a.color, b.color, f, "oklab");
    }
  }
  return list[list.length - 1].color;
}
function paintGradient(canvas, type, angle, stops) {
  const w = canvas.width, h = canvas.height;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  const list = sortedStops(stops);
  if (type === "conic") {
    for (let deg = 0; deg < 360; deg += 0.5) {
      const t = (deg / 360 + (angle || 0) / 360) % 1;
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2);
      ctx.arc(w / 2, h / 2, Math.hypot(w, h) / 2, ((deg - 0.7) * Math.PI) / 180, ((deg + 0.7) * Math.PI) / 180);
      ctx.closePath();
      ctx.fillStyle = colorAt(list, t);
      ctx.fill();
    }
    return;
  }
  let grad;
  if (type === "radial") {
    grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) / 2);
  } else {
    const rad = ((angle - 90) * Math.PI) / 180;
    const dx = Math.cos(rad) * w / 2, dy = Math.sin(rad) * h / 2;
    grad = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
  }
  list.forEach((s) => grad.addColorStop(S.clamp(s.pos / 100, 0, 1), s.color));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

/* ---------- 19. generator ---------- */
function mountGenerator(root) {
  root.innerHTML = `
    <div class="split split-wide">
      <div class="panel tool-stack">
        <div data-type></div>
        <div data-angle></div>
        <div class="inline-between"><span class="label">Color stops</span>
          <button class="btn btn-sm" data-add>${icon("plus")} Add stop</button>
        </div>
        <div class="stop-bar" data-stop-bar></div>
        <div class="stop-list" data-stops></div>
        <div class="inline">
          <button class="btn btn-sm" data-random>${icon("shuffle")} Randomize</button>
          <button class="btn btn-sm" data-save>${icon("save")} Save</button>
          <button class="btn btn-sm" data-png>${icon("download")} PNG</button>
        </div>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="gradient-preview tall" data-preview></div>
          <div class="inline" style="margin-top:10px">
            <button class="btn btn-sm" data-copy-css>${icon("copy")} Copy CSS</button>
            <button class="btn btn-sm" data-copy-tailwind>${icon("copy")} Copy Tailwind</button>
          </div>
        </div>
        <div class="panel">
          <div class="code-block"><div class="code-head"><span>CSS</span><button class="mini-icon" data-copy-css2 aria-label="Copy CSS">${icon("copy")}</button></div><pre data-css></pre></div>
        </div>
      </div>
    </div>`;
  let type = "linear", angle = 135;
  let stops = [{ color: "#FF6B6B", pos: 0 }, { color: "#4ECDC4", pos: 100 }];
  (function readHash() {
    const params = new URLSearchParams((location.hash || "").replace(/^#/, ""));
    if (params.get("from") && params.get("to")) {
      stops = [
        { color: "#" + params.get("from"), pos: 0 },
        { color: "#" + params.get("to"), pos: 100 },
      ];
    }
    if (params.get("palette")) {
      const colors = params.get("palette").split("-").filter((c) => c.length === 6).map((c) => "#" + c);
      if (colors.length >= 2) stops = colors.map((c, i) => ({ color: c, pos: (i / (colors.length - 1)) * 100 }));
    }
    if (params.get("stops")) {
      try {
        const parsed = JSON.parse(params.get("stops"));
        const valid = Array.isArray(parsed) ? parsed.filter((s) => s && S.normalizeHex(s.color) && Number.isFinite(Number(s.pos))) : [];
        if (valid.length >= 2) stops = valid.map((s) => ({ color: S.normalizeHex(s.color), pos: S.clamp(Number(s.pos), 0, 100) }));
      } catch { /* ignore malformed shared stops */ }
    }
    if (["linear", "radial", "conic"].includes(params.get("type"))) type = params.get("type");
    if (params.get("angle")) angle = S.clamp(Number(params.get("angle")), 0, 360);
  })();
  const typeCtrl = document.createElement("div");
  typeCtrl.className = "segmented";
  [["linear", "Linear"], ["radial", "Radial"], ["conic", "Conic"]].forEach(([v, label]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.setAttribute("aria-pressed", String(v === type));
    b.addEventListener("click", () => { type = v; typeCtrl.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x.textContent === label))); render(); });
    typeCtrl.append(b);
  });
  $("[data-type]", root).append(typeCtrl);
  const angleCtrl = sliderField("Angle", 0, 360, angle, (v) => { angle = v; render(); }, 1, "°");
  $("[data-angle]", root).append(angleCtrl.el);
  const stopList = $("[data-stops]", root);

  function render() {
    stopList.innerHTML = sortedStops(stops).map((s) => {
      const realIndex = stops.indexOf(s);
      return `<div class="stop-row" data-stop="${realIndex}">
        <input type="color" value="${s.color}" aria-label="Stop color" data-stop-color />
        <button class="pill mono grow" type="button" data-copy="${s.color.toUpperCase()}">${s.color.toUpperCase()}</button>
        <input class="input stop-pos" type="number" min="0" max="100" value="${Math.round(s.pos)}" aria-label="Stop position" data-stop-pos />
        <button class="mini-icon" data-del aria-label="Remove stop">${icon("trash")}</button>
      </div>`;
    }).join("");
    $("[data-stop-bar]", root).style.background = gradientCss(type, angle, stops);
    $("[data-preview]", root).style.background = gradientCss(type, angle, stops);
    const css = `background: ${gradientCss(type, angle, stops)};`;
    $("[data-css]", root).textContent = css;
    $("[data-css]", root).dataset.css = css;
  }
  stopList.addEventListener("input", (e) => {
    const row = e.target.closest("[data-stop]");
    if (!row) return;
    const i = Number(row.dataset.stop);
    if (e.target.matches("[data-stop-color]")) stops[i].color = e.target.value;
    if (e.target.matches("[data-stop-pos]")) stops[i].pos = S.clamp(Number(e.target.value), 0, 100);
    render();
  });
  stopList.addEventListener("click", (e) => {
    const del = e.target.closest("[data-del]");
    if (!del) return;
    if (stops.length <= 2) { toast("A gradient needs at least two stops"); return; }
    stops.splice(Number(del.closest("[data-stop]").dataset.stop), 1);
    render();
  });
  $("[data-add]", root).addEventListener("click", () => {
    const sorted = sortedStops(stops);
    let pos = 50;
    for (let i = 0; i < sorted.length - 1; i++) {
      if (sorted[i + 1].pos - sorted[i].pos > 12) { pos = Math.round((sorted[i].pos + sorted[i + 1].pos) / 2); break; }
    }
    stops.push({ color: colorAt(stops, pos / 100), pos });
    render();
  });
  $("[data-random]", root).addEventListener("click", () => {
    const h = Math.random() * 360;
    stops = [
      { color: CM.hslToHex(h, 70, 58), pos: 0 },
      { color: CM.hslToHex(h + 40 + Math.random() * 60, 70, 46), pos: 55 },
      { color: CM.hslToHex(h + 140 + Math.random() * 80, 72, 62), pos: 100 },
    ];
    angle = Math.round(Math.random() * 360);
    angleCtrl.set(angle);
    render();
  });
  $("[data-save]", root).addEventListener("click", () => {
    const list = S.readJSON(S.KEY.gradients, []);
    list.unshift({ id: Date.now().toString(36), name: "Gradient " + (list.length + 1), type, angle, stops: stops.map((s) => ({ ...s })), created: Date.now() });
    S.writeJSON(S.KEY.gradients, list.slice(0, 60));
    toast("Gradient saved");
  });
  $("[data-png]", root).addEventListener("click", () => {
    const c = document.createElement("canvas");
    c.width = 1200; c.height = 800;
    paintGradient(c, type, angle, stops);
    downloadCanvas(c, "palette-studio-gradient.png");
  });
  $("[data-copy-css]", root).addEventListener("click", () => StudioUI.copy($("[data-css]", root).textContent));
  $("[data-copy-css2]", root).addEventListener("click", () => StudioUI.copy($("[data-css]", root).textContent));
  $("[data-copy-tailwind]", root).addEventListener("click", () => StudioUI.copy(`/* Tailwind arbitrary value */\n<div class="bg-[${gradientCss(type, angle, stops).replace(/\s+/g, "_")}]"></div>`, "Tailwind class copied"));
  render();
}

/* ---------- 20. explorer ---------- */
function mountExplorer(root) {
  root.innerHTML = `
    <div class="tool-stack">
      <div class="panel inline-between">
        <div class="segmented" data-moods role="group" aria-label="Filter gradients"></div>
        <input class="input" style="max-width:230px" type="search" placeholder="Search gradients…" data-search aria-label="Search gradients" />
      </div>
      <div class="gallery" data-grid></div>
      <div class="empty-state" data-empty hidden>No gradients match that search.</div>
    </div>`;
  const moods = ["all"].concat(Array.from(new Set(D.GRADIENTS.map((g) => g.mood))));
  const wrap = $("[data-moods]", root);
  let active = "all", q = "";
  moods.forEach((m) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = m === "all" ? "All" : m;
    b.setAttribute("aria-pressed", String(m === active));
    b.addEventListener("click", () => { active = m; render(); });
    wrap.append(b);
  });
  $("[data-search]", root).addEventListener("input", S.debounce((e) => { q = e.target.value.toLowerCase(); render(); }, 120));
  function render() {
    const list = D.GRADIENTS.filter((g) => (active === "all" || g.mood === active) && (!q || g.name.toLowerCase().includes(q)));
    $("[data-grid]", root).innerHTML = list.map((g, i) => {
      const css = `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})`;
      return `<div class="grad-card">
        <div class="grad" style="background:${css}"></div>
        <div class="meta"><strong>${S.esc(g.name)}</strong>
          <span class="inline"><button type="button" data-copy="${css}" aria-label="Copy ${S.esc(g.name)} CSS">Copy CSS</button>
          <button type="button" data-save="${i}" aria-label="Save ${S.esc(g.name)} to library">Save</button>
          <button type="button" data-open="${i}" aria-label="Open ${S.esc(g.name)} in generator">Open</button></span>
        </div>
      </div>`;
    }).join("");
    $("[data-empty]", root).hidden = list.length > 0;
    wrap.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String((b.textContent === "All" ? "all" : b.textContent) === active)));
  }
  $("[data-grid]", root).addEventListener("click", (e) => {
    const list = D.GRADIENTS.filter((g) => (active === "all" || g.mood === active) && (!q || g.name.toLowerCase().includes(q)));
    const save = e.target.closest("[data-save]");
    if (save) {
      const g = list[Number(save.dataset.save)];
      if (!g) return;
      saveGradient({ name: g.name, type: "linear", angle: g.angle, stops: [{ color: g.from, pos: 0 }, { color: g.to, pos: 100 }] });
      return;
    }
    const open = e.target.closest("[data-open]");
    if (!open) return;
    const g = list[Number(open.dataset.open)];
    if (!g) return;
    location.href = "/tools/gradient-generator/#from=" + g.from.slice(1) + "&to=" + g.to.slice(1) + "&angle=" + g.angle;
  });
  render();
}

/* ---------- 21. gradient palette ---------- */
function mountPaletteGradients(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div class="form-grid" data-src></div>
        <div data-palette></div>
        <p class="note">Choose a saved palette or enter colors, then use six recipes that keep backgrounds in the same family.</p>
        <a class="btn btn-sm" href="/library/">Saved palettes ${icon("arrow-up-right")}</a>
      </div>
      <div class="tool-stack" data-results></div>
    </div>`;
  const last = S.readJSON(S.KEY.last, {});
  let colors = (last.colors && last.colors.length ? last.colors : ["#4F46E5", "#9333EA", "#EC4899", "#F59E0B", "#10B981"]).slice(0, 8);
  const src = $("[data-src]", root);
  const savedSel = selectField("Start from", [["current", "Current colors"]].concat(S.getSaved().slice(0, 12).map((p, i) => ["saved-" + p.id, p.name])), "current", (v) => {
    if (v.startsWith("saved-")) {
      const item = S.getSaved().find((p) => p.id === v.slice(6));
      if (item) { colors = item.colors.slice(); render(); }
    }
  });
  src.append(savedSel.el);
  const input = document.createElement("div");
  input.className = "field";
  input.innerHTML = `<label for="gpHexList">Colors (hex, comma separated)</label><input class="input mono" id="gpHexList" value="${colors.join(", ")}" data-hexlist />`;
  src.append(input);
  $("[data-hexlist]", root).addEventListener("change", (e) => {
    const parsed = S.parsePalette(e.target.value);
    if (parsed.length >= 2) { colors = parsed; render(); } else toast("Enter at least two hex colors");
  });
  const recipes = [
    ["Diagonal", (c) => 135, (c) => [c[0], c[c.length - 1]]],
    ["Soft fade", (c) => 180, (c) => [c[0], c[Math.min(1, c.length - 1)]]],
    ["Vivid pair", (c) => 90, (c) => [c[0], c[Math.floor(c.length / 2)]]],
    ["Complement", (c) => 120, (c) => [c[0], c[c.length - 1], c[0]]],
    ["Vertical", (c) => 180, (c) => {
      const o = CM.hexToOklch(c[c.length - 1]);
      return [c[c.length - 1], o ? CM.oklchToHex(S.clamp(o.L + 0.28, 0, 0.98), Math.min(o.C, 0.2), o.H) : "#ffffff"];
    }],
    ["Deep", (c) => 160, (c) => {
      const o = CM.hexToOklch(c[0]);
      return [o ? CM.oklchToHex(0.18, Math.min(o.C, 0.18), o.H) : "#111111", c[0]];
    }],
  ];
  function render() {
    $("[data-hexlist]", root).value = colors.join(", ");
    $("[data-palette]", root).innerHTML = `<div class="swatch-strip">${colors.map((c) => `<button class="swatch-chip" data-copy="${c.toUpperCase()}" style="background:${c};color:${S.textOn(c)}"><span class="sw-hex">${c.toUpperCase()}</span></button>`).join("")}</div>`;
    const wrap = $("[data-results]", root);
    wrap.innerHTML = recipes.map(([name, ang, pick]) => {
      const cs = pick(colors).filter(Boolean);
      const a = ang(colors);
      const css = `linear-gradient(${a}deg, ${cs.join(", ")})`;
      return `<div class="panel">
        <div class="gradient-preview" style="background:${css};min-height:150px"></div>
        <div class="inline-between" style="margin-top:10px"><strong style="font-size:0.82rem">${name}</strong>
          <div class="inline">
            <button class="btn btn-sm" data-copy="background: ${css};">${icon("copy")} CSS</button>
            <button class="btn btn-sm" data-save-recipe="${name}">${icon("save")} Save</button>
            <button class="btn btn-sm" data-open="${cs.map((c) => c.slice(1)).join("-")}|${a}">${icon("arrow-up-right")} Open</button>
          </div>
        </div>
      </div>`;
    }).join("");
  }
  $("[data-results]", root).addEventListener("click", (e) => {
    const save = e.target.closest("[data-save-recipe]");
    if (save) {
      const recipe = recipes.find(([name]) => name === save.dataset.saveRecipe);
      if (!recipe) return;
      const [name, ang, pickFn] = recipe;
      const cs = pickFn(colors).filter(Boolean);
      const a = ang(colors);
      saveGradient({
        name: name + " gradient",
        type: "linear",
        angle: a,
        stops: cs.map((c, i) => ({ color: c, pos: cs.length === 1 ? 0 : (i / (cs.length - 1)) * 100 })),
      });
      return;
    }
    const open = e.target.closest("[data-open]");
    if (!open) return;
    const [cols, a] = open.dataset.open.split("|");
    location.href = "/tools/gradient-generator/#palette=" + cols + "&angle=" + a;
  });
  render();
}

/* ---------- 22. mesh ---------- */
function mountMesh(root) {
  root.innerHTML = `
    <div class="split split-wide">
      <div class="panel tool-stack">
        <div class="inline-between"><span class="label">Blobs</span><button class="btn btn-sm" data-add>${icon("plus")} Add blob</button></div>
        <div class="stop-list" data-blobs></div>
        <div class="inline">
          <button class="btn btn-sm" data-random>${icon("shuffle")} Randomize</button>
          <button class="btn btn-sm" data-save>${icon("save")} Save</button>
        </div>
        <p class="note">Drag the handles on the preview to move a blob. Export uses layered radial gradients — no blur filters.</p>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="mesh-stage" data-stage></div>
        </div>
        <div class="panel">
          <div class="code-block"><div class="code-head"><span>CSS</span><button class="mini-icon" data-copy-css aria-label="Copy CSS">${icon("copy")}</button></div><pre data-css></pre></div>
          <div class="inline" style="margin-top:10px"><button class="btn btn-sm" data-png>${icon("download")} Download PNG</button></div>
        </div>
      </div>
    </div>`;
  let blobs = [
    { color: "#7C3AED", x: 25, y: 30, size: 60 },
    { color: "#EC4899", x: 70, y: 25, size: 55 },
    { color: "#22D3EE", x: 55, y: 78, size: 65 },
    { color: "#F59E0B", x: 15, y: 85, size: 45 },
  ];
  (function readHash() {
    const params = new URLSearchParams((location.hash || "").replace(/^#/, ""));
    if (!params.get("mesh")) return;
    try {
      const parsed = JSON.parse(params.get("mesh"));
      const valid = Array.isArray(parsed) ? parsed.filter((b) => b && S.normalizeHex(b.color)) : [];
      if (valid.length >= 2) {
        blobs = valid.slice(0, 6).map((b) => ({
          color: S.normalizeHex(b.color),
          x: S.clamp(Number(b.x) || 50, 0, 100),
          y: S.clamp(Number(b.y) || 50, 0, 100),
          size: S.clamp(Number(b.size) || 55, 10, 110),
        }));
      }
    } catch { /* ignore malformed shared blobs */ }
  })();
  const stage = $("[data-stage]", root);
  const list = $("[data-blobs]", root);
  function css() {
    return blobs.map((b) => `radial-gradient(circle at ${Math.round(b.x)}% ${Math.round(b.y)}%, ${b.color} 0%, transparent ${Math.round(b.size)}%)`).join(",\n    ") + ",\n    #0f172a";
  }
  function bg() {
    return blobs.map((b) => `radial-gradient(circle at ${b.x}% ${b.y}%, ${b.color} 0%, transparent ${b.size}%)`).join(", ") + ", #0f172a";
  }
  function render() {
    stage.innerHTML = "";
    stage.style.background = bg();
    blobs.forEach((b, i) => {
      const h = document.createElement("button");
      h.type = "button";
      h.className = "mesh-handle";
      h.style.left = b.x + "%"; h.style.top = b.y + "%";
      h.style.background = b.color;
      h.setAttribute("aria-label", `Drag blob ${i + 1}`);
      h.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        const move = (ev) => {
          const r = stage.getBoundingClientRect();
          b.x = S.clamp(((ev.clientX - r.left) / r.width) * 100, 0, 100);
          b.y = S.clamp(((ev.clientY - r.top) / r.height) * 100, 0, 100);
          h.style.left = b.x + "%"; h.style.top = b.y + "%";
          stage.style.background = bg();
          updateCss();
        };
        const up = () => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); render(); };
        document.addEventListener("pointermove", move);
        document.addEventListener("pointerup", up);
      });
      stage.append(h);
    });
    list.innerHTML = blobs.map((b, i) => `
      <div class="stop-row" data-blob="${i}">
        <input type="color" value="${b.color}" data-bcolor aria-label="Blob ${i + 1} color" />
        <span class="pill mono grow" style="text-align:center">${b.color.toUpperCase()}</span>
        <input class="input" style="width:64px" type="number" min="10" max="110" value="${Math.round(b.size)}" data-bsize aria-label="Blob ${i + 1} size" />
        <button class="mini-icon" data-del aria-label="Remove blob">${icon("trash")}</button>
      </div>`).join("");
    updateCss();
  }
  function updateCss() {
    const text = `background:\n    ${css()};`;
    $("[data-css]", root).textContent = text;
    $("[data-css]", root).dataset.css = text;
  }
  list.addEventListener("input", (e) => {
    const row = e.target.closest("[data-blob]");
    if (!row) return;
    const b = blobs[Number(row.dataset.blob)];
    if (e.target.matches("[data-bcolor]")) b.color = e.target.value;
    if (e.target.matches("[data-bsize]")) b.size = S.clamp(Number(e.target.value), 10, 110);
    stage.style.background = bg();
    updateCss();
  });
  list.addEventListener("click", (e) => {
    const del = e.target.closest("[data-del]");
    if (!del) return;
    if (blobs.length <= 2) { toast("Keep at least two blobs"); return; }
    blobs.splice(Number(del.closest("[data-blob]").dataset.blob), 1);
    render();
  });
  $("[data-add]", root).addEventListener("click", () => {
    if (blobs.length >= 6) { toast("Six blobs is the limit"); return; }
    blobs.push({ color: CM.hslToHex(Math.random() * 360, 70, 60), x: Math.random() * 100, y: Math.random() * 100, size: 45 + Math.random() * 25 });
    render();
  });
  $("[data-random]", root).addEventListener("click", () => {
    const h = Math.random() * 360;
    blobs = blobs.map((b, i) => ({
      color: CM.hslToHex(h + i * 55 + Math.random() * 30, 65 + Math.random() * 20, 52 + Math.random() * 16),
      x: 12 + Math.random() * 76, y: 12 + Math.random() * 76, size: 40 + Math.random() * 30,
    }));
    render();
  });
  $("[data-save]", root).addEventListener("click", () => {
    const listG = S.readJSON(S.KEY.gradients, []);
    listG.unshift({ id: Date.now().toString(36), name: "Mesh " + (listG.length + 1), type: "mesh", blobs: blobs.map((b) => ({ ...b })), created: Date.now() });
    S.writeJSON(S.KEY.gradients, listG.slice(0, 60));
    toast("Mesh gradient saved");
  });
  $("[data-copy-css]", root).addEventListener("click", () => StudioUI.copy($("[data-css]", root).textContent));
  $("[data-png]", root).addEventListener("click", () => {
    const c = document.createElement("canvas");
    c.width = 1600; c.height = 1000;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, c.width, c.height);
    blobs.forEach((b) => {
      const x = (b.x / 100) * c.width, y = (b.y / 100) * c.height;
      const r = (b.size / 100) * Math.max(c.width, c.height);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, b.color);
      g.addColorStop(1, "rgba(15,23,42,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
    });
    downloadCanvas(c, "palette-studio-mesh.png");
  });
  render();
}

/* ---------- 23. random gradient ---------- */
function mountRandomGradient(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-angle></div>
        <div class="inline">
          <button class="btn btn-primary grow" data-gen>${icon("shuffle")} Generate gradient</button>
        </div>
        <div class="inline">
          <button class="btn btn-sm" data-copy>${icon("copy")} Copy CSS</button>
          <button class="btn btn-sm" data-png>${icon("download")} PNG</button>
          <button class="btn btn-sm" data-save>${icon("save")} Save</button>
        </div>
        <p class="note">Press <kbd>Space</kbd> for a new gradient. Pairs are constrained to a pleasant chroma and lightness range.</p>
      </div>
      <div class="panel">
        <div class="gradient-preview tall" data-preview></div>
        <div class="code-block" style="margin-top:12px"><div class="code-head"><span>CSS</span><button class="mini-icon" data-copy2 aria-label="Copy CSS">${icon("copy")}</button></div><pre data-css></pre></div>
      </div>
    </div>`;
  let angle = 135, from = "#4F46E5", to = "#EC4899";
  const angleCtrl = sliderField("Angle", 0, 360, angle, (v) => { angle = v; render(); }, 1, "°");
  $("[data-angle]", root).append(angleCtrl.el);
  function render() {
    const css = `linear-gradient(${angle}deg, ${from}, ${to})`;
    $("[data-preview]", root).style.background = css;
    $("[data-css]", root).textContent = `background: ${css};`;
    $("[data-css]", root).dataset.css = `background: ${css};`;
  }
  function next() {
    const h = Math.random() * 360;
    const span = [25, 60, 120, 180][Math.floor(Math.random() * 4)];
    from = CM.hslToHex(h, 62 + Math.random() * 28, 48 + Math.random() * 16);
    to = CM.hslToHex(h + span, 58 + Math.random() * 30, 52 + Math.random() * 16);
    angle = Math.round(Math.random() * 360);
    angleCtrl.set(angle);
    render();
    const list = S.readJSON("palette-studio:gradient-history:v1", []);
    S.writeJSON("palette-studio:gradient-history:v1", [(from + "," + to + "," + angle)].concat(list.filter((x) => x !== from + "," + to + "," + angle)).slice(0, 10));
  }
  $("[data-gen]", root).addEventListener("click", next);
  $("[data-copy]", root).addEventListener("click", () => StudioUI.copy($("[data-css]", root).textContent));
  $("[data-copy2]", root).addEventListener("click", () => StudioUI.copy($("[data-css]", root).textContent));
  $("[data-png]", root).addEventListener("click", () => {
    const c = document.createElement("canvas"); c.width = 1200; c.height = 800;
    paintGradient(c, "linear", angle, [{ color: from, pos: 0 }, { color: to, pos: 100 }]);
    downloadCanvas(c, "palette-studio-gradient.png");
  });
  $("[data-save]", root).addEventListener("click", () => {
    const list = S.readJSON(S.KEY.gradients, []);
    list.unshift({ id: Date.now().toString(36), name: "Random " + (list.length + 1), type: "linear", angle, stops: [{ color: from, pos: 0 }, { color: to, pos: 100 }], created: Date.now() });
    S.writeJSON(S.KEY.gradients, list.slice(0, 60));
    toast("Gradient saved");
  });
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && !/input|textarea|select|button/i.test(document.activeElement.tagName)) { e.preventDefault(); next(); }
  });
  next();
}

export const tools = {
  "gradient-generator": { mount: mountGenerator },
  "gradient-explorer": { mount: mountExplorer },
  "gradient-palette": { mount: mountPaletteGradients },
  "mesh-gradient": { mount: mountMesh },
  "random-gradient": { mount: mountRandomGradient },
};
