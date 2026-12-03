/* Shared tool UI builders used by every tool module. */
import { StudioUI, icon, toast, exportMenu, savePalette } from "../shell.mjs";

export const S = window.Studio;
export const D = window.StudioData;
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function html(strings, ...values) {
  return strings.map((s, i) => s + (values[i] == null ? "" : values[i])).join("");
}

export function colorField(label, value, onChange, opts = {}) {
  const wrap = document.createElement("div");
  wrap.className = "field";
  wrap.innerHTML = `
    <label>${S.esc(label)}</label>
    <div class="color-input">
      <span class="swatch-btn" style="background:${value}">
        <input type="color" value="${value}" aria-label="${S.esc(label)} picker" />
      </span>
      <input type="text" value="${value.toUpperCase()}" spellcheck="false" autocomplete="off" maxlength="7" aria-label="${S.esc(label)} hex value" />
    </div>`;
  const picker = $('input[type="color"]', wrap);
  const text = $('input[type="text"]', wrap);
  const swatch = $(".swatch-btn", wrap);
  let current = value;
  function set(v, silent) {
    if (!v) return;
    const n = S.normalizeHex(v);
    if (!n) return;
    current = n;
    picker.value = n;
    text.value = n.toUpperCase();
    swatch.style.background = n;
    if (!silent && onChange) onChange(n);
  }
  picker.addEventListener("input", () => set(picker.value));
  text.addEventListener("change", () => {
    const n = S.normalizeHex(text.value);
    if (n) set(n);
    else { text.value = current.toUpperCase(); toast("Enter a 3 or 6 digit hex value"); }
  });
  text.addEventListener("keydown", (e) => { if (e.key === "Enter") text.blur(); });
  return { el: wrap, get: () => current, set };
}

export function sliderField(label, min, max, value, onInput, step = 1, suffix = "") {
  const wrap = document.createElement("div");
  wrap.className = "slider-field";
  wrap.innerHTML = `
    <div class="lbl"><span>${S.esc(label)}</span><output>${value}${suffix}</output></div>
    <input type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${S.esc(label)}" />`;
  const input = $("input", wrap);
  const out = $("output", wrap);
  input.addEventListener("input", () => {
    out.textContent = input.value + suffix;
    onInput(Number(input.value));
  });
  return { el: wrap, input, get: () => Number(input.value), set: (v) => { input.value = v; out.textContent = v + suffix; } };
}

let fieldSeq = 0;
export function selectField(label, options, value, onChange) {
  const wrap = document.createElement("div");
  wrap.className = "field";
  const id = "sel-" + (++fieldSeq);
  wrap.innerHTML = `<label for="${id}">${S.esc(label)}</label><select id="${id}" class="select">${options.map(([v, t]) => `<option value="${v}"${v === value ? " selected" : ""}>${S.esc(t)}</option>`).join("")}</select>`;
  const sel = $("select", wrap);
  sel.addEventListener("change", () => onChange(sel.value));
  return { el: wrap, get: () => sel.value, set: (v) => { sel.value = v; } };
}

export function checkbox(label, checked, onChange) {
  const wrap = document.createElement("label");
  wrap.className = "inline";
  wrap.style.fontSize = "0.8rem";
  wrap.style.color = "var(--ink-2)";
  wrap.innerHTML = `<input type="checkbox" ${checked ? "checked" : ""} /> <span>${S.esc(label)}</span>`;
  $("input", wrap).addEventListener("change", (e) => onChange(e.target.checked));
  return wrap;
}

/* Shared library actions for tools that build their own result markup. */
export function saveColors(colors, name) {
  const list = (colors || []).filter((c) => S.normalizeHex(c));
  if (!list.length) { toast("Nothing to save yet"); return; }
  savePalette(list, name);
}

export function saveGradient(opts) {
  const list = S.readJSON(S.KEY.gradients, []);
  list.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    name: opts.name || "Gradient " + (list.length + 1),
    type: opts.type || "linear",
    angle: opts.angle == null ? 135 : opts.angle,
    stops: (opts.stops || []).map((s) => ({ color: s.color, pos: s.pos })),
    created: Date.now(),
  });
  S.writeJSON(S.KEY.gradients, list.slice(0, 60));
  toast("Gradient saved to your library");
}

export function favouriteColor(hex, label = "Added to favourites") {
  const list = S.readJSON("palette-studio:favourites:v1", []);
  S.writeJSON("palette-studio:favourites:v1", [hex].concat(list.filter((c) => c !== hex)).slice(0, 60));
  toast(label);
}

export function resultBox(opts = {}) {
  const box = document.createElement("div");
  box.className = "tool-stack";
  box.innerHTML = `<div class="palette-bars" aria-label="Generated palette"></div>
    <div class="inline-between">
      <div class="inline" data-actions></div>
      <div class="inline" data-end></div>
    </div>`;
  const bars = $(".palette-bars", box);
  const actions = $("[data-actions]", box);
  const end = $("[data-end]", box);
  let colors = [];
  let name = opts.name || "Palette";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "btn btn-sm";
  copyBtn.innerHTML = icon("copy") + " Copy all";
  copyBtn.addEventListener("click", () => StudioUI.copy(colors.map((c) => c.toUpperCase()).join(", "), "Palette copied"));

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "btn btn-sm";
  saveBtn.innerHTML = icon("save") + " Save";
  saveBtn.addEventListener("click", () => savePalette(colors, name));

  const menu = exportMenu(() => colors, () => ({ name, ...(opts.meta || {}) }));
  actions.append(copyBtn, saveBtn);
  end.append(menu);

  box._set = (next, nextName) => {
    colors = next.filter(Boolean);
    if (nextName) name = nextName;
    bars.innerHTML = colors.map((c) => {
      const ink = S.textOn(c);
      return `<div class="pbar" style="background:${c};color:${ink}">
        <button type="button" class="hex" data-copy="${c.toUpperCase()}" title="Copy ${c.toUpperCase()}">${c.toUpperCase()}</button>
      </div>`;
    }).join("");
    if (opts.onChange) opts.onChange(colors);
  };
  box._get = () => colors;
  return box;
}

/* Editable palette: click hex to edit, drag to reorder, add/remove. */
export function paletteEditor(initial, opts = {}) {
  const wrap = document.createElement("div");
  wrap.className = "tool-stack";
  wrap.innerHTML = `<div class="palette-bars" data-bars></div>
    <div class="inline-between"><div class="inline" data-actions></div><div class="inline" data-end></div></div>`;
  const bars = $("[data-bars]", wrap);
  const actions = $("[data-actions]", wrap);
  const end = $("[data-end]", wrap);
  let colors = initial.slice();
  let locks = colors.map(() => false);
  let dragIndex = -1;

  function emit() { if (opts.onChange) opts.onChange(colors.slice()); render(); }
  function render() {
    bars.innerHTML = colors.map((c, i) => {
      const ink = S.textOn(c);
      return `<div class="pbar" draggable="true" data-index="${i}" style="background:${c};color:${ink}">
        <button type="button" class="lock" data-lock="${i}" aria-pressed="${locks[i]}" aria-label="${locks[i] ? "Unlock" : "Lock"} color ${i + 1}" title="${locks[i] ? "Unlock" : "Lock"} color">${icon(locks[i] ? "lock" : "unlock")}</button>
        ${colors.length > 2 && opts.removable !== false ? `<button type="button" class="remove" data-remove="${i}" aria-label="Remove color ${i + 1}" title="Remove color">${icon("x")}</button>` : ""}
        <button type="button" class="hex" data-copy="${c.toUpperCase()}" title="Click to copy · double-click to edit">${c.toUpperCase()}</button>
      </div>`;
    }).join("");
    syncButtons();
  }
  function syncButtons() {
    actions.innerHTML = "";
    if (opts.onAdd !== false) {
      const add = document.createElement("button");
      add.type = "button"; add.className = "btn btn-sm"; add.innerHTML = icon("plus") + " Add color";
      add.addEventListener("click", () => {
        if (colors.length >= (opts.max || 10)) { toast("Ten colors is the maximum"); return; }
        colors.push(opts.newColor ? opts.newColor() : colors[colors.length - 1] || "#888888");
        locks.push(false);
        emit();
      });
      actions.append(add);
    }
    if (opts.onShuffle) {
      const sh = document.createElement("button");
      sh.type = "button"; sh.className = "btn btn-sm"; sh.innerHTML = icon("shuffle") + " Shuffle";
      sh.addEventListener("click", () => opts.onShuffle(colors, locks));
      actions.append(sh);
    }
    const copyBtn = document.createElement("button");
    copyBtn.type = "button"; copyBtn.className = "btn btn-sm"; copyBtn.innerHTML = icon("copy") + " Copy";
    copyBtn.addEventListener("click", () => StudioUI.copy(colors.join(", "), "Palette copied"));
    actions.append(copyBtn);
    end.innerHTML = "";
    const save = document.createElement("button");
    save.type = "button"; save.className = "btn btn-sm"; save.innerHTML = icon("save") + " Save";
    save.addEventListener("click", () => savePalette(colors));
    end.append(save, exportMenu(() => colors));
  }
  bars.addEventListener("click", (e) => {
    const lock = e.target.closest("[data-lock]");
    if (lock) {
      const i = Number(lock.dataset.lock);
      locks[i] = !locks[i];
      render();
      return;
    }
    const rm = e.target.closest("[data-remove]");
    if (rm) {
      const i = Number(rm.dataset.remove);
      if (colors.length <= 2) { toast("A palette needs at least two colors"); return; }
      colors.splice(i, 1); locks.splice(i, 1);
      emit();
      return;
    }
  });
  bars.addEventListener("dblclick", (e) => {
    const hex = e.target.closest(".hex");
    if (!hex) return;
    const i = Number(hex.closest("[data-index]").dataset.index);
    const v = prompt("Edit hex color", colors[i]);
    const n = v && S.normalizeHex(v);
    if (n) { colors[i] = n; emit(); }
  });
  bars.addEventListener("dragstart", (e) => {
    const bar = e.target.closest("[data-index]");
    if (!bar) return;
    dragIndex = Number(bar.dataset.index);
    bar.classList.add("is-dragging");
    e.dataTransfer.effectAllowed = "move";
  });
  bars.addEventListener("dragend", (e) => {
    const bar = e.target.closest("[data-index]");
    if (bar) bar.classList.remove("is-dragging");
  });
  bars.addEventListener("dragover", (e) => e.preventDefault());
  bars.addEventListener("drop", (e) => {
    e.preventDefault();
    const bar = e.target.closest("[data-index]");
    if (!bar || dragIndex < 0) return;
    const to = Number(bar.dataset.index);
    const [c] = colors.splice(dragIndex, 1);
    const [l] = locks.splice(dragIndex, 1);
    colors.splice(to, 0, c); locks.splice(to, 0, l);
    dragIndex = -1;
    emit();
  });

  const api = {
    el: wrap,
    get: () => colors.slice(),
    set: (next) => {
      colors = next.slice();
      if (locks.length !== colors.length) locks = colors.map(() => false);
      emit();
    },
    setLocks: (l) => { locks = l.slice(); render(); },
    getLocks: () => locks.slice(),
    render,
    add: (c) => { colors.push(c); locks.push(false); emit(); },
  };
  render();
  return api;
}

/* File input + drag/drop zone. */
export function fileDrop(opts = {}) {
  const wrap = document.createElement("div");
  wrap.className = "dropzone";
  wrap.innerHTML = `${icon("upload")}<strong>${S.esc(opts.title || "Drop an image or click to upload")}</strong><span>${S.esc(opts.hint || "PNG, JPEG, WebP, GIF or AVIF · processed locally")}</span><input type="file" accept="${opts.accept || "image/*"}" ${opts.multiple ? "multiple" : ""} aria-label="${S.esc(opts.title || "Upload an image")}" hidden />`;
  const input = $("input", wrap);
  wrap.addEventListener("click", (e) => { if (e.target !== input) input.click(); });
  wrap.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
  wrap.tabIndex = 0;
  wrap.setAttribute("role", "button");
  ["dragenter", "dragover"].forEach((ev) => wrap.addEventListener(ev, (e) => { e.preventDefault(); wrap.classList.add("is-over"); }));
  ["dragleave", "drop"].forEach((ev) => wrap.addEventListener(ev, (e) => { e.preventDefault(); wrap.classList.remove("is-over"); }));
  wrap.addEventListener("drop", (e) => {
    const files = Array.from((e.dataTransfer.files || []));
    if (files.length) handle(files);
  });
  input.addEventListener("change", () => { const files = Array.from(input.files || []); if (files.length) handle(files); input.value = ""; });
  async function handle(files) {
    for (const file of files) {
      if (!file.type.startsWith("image/")) { toast("Please choose an image file"); continue; }
      if (file.size > 25 * 1024 * 1024) { toast("Image is larger than 25 MB"); continue; }
      if (opts.onFile) await opts.onFile(file);
      if (!opts.multiple) break;
    }
  }
  return { el: wrap, input };
}

export function downloadCanvas(canvas, filename, type = "image/png", quality = 0.92) {
  canvas.toBlob((blob) => {
    if (!blob) { toast("Export failed"); return; }
    S.download(filename, blob);
    toast("Downloaded " + filename);
  }, type, quality);
}

export function fileSize(bytes) {
  if (!bytes && bytes !== 0) return "—";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}

export function canvasToBlob(canvas, type = "image/png", quality = 0.92) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => b ? resolve(b) : reject(new Error("Canvas export failed")), type, quality);
  });
}

export function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not decode this image")); };
    img.src = url;
  });
}

export function historyList(key, color, limit = 12) {
  const list = S.readJSON(key, []);
  const next = [color].concat(list.filter((c) => c !== color)).slice(0, limit);
  S.writeJSON(key, next);
  return next;
}

/* Simple debounce wrapper */
export function debounce(fn, ms = 160) { return S.debounce(fn, ms); }
