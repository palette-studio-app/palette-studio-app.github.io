/* Palette Studio — shared shell: icons, theme, search, toasts, export menus. */
import { TOOLS, CATEGORIES } from "./tool-meta.mjs";

const S = window.Studio;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* ---------- icons (Lucide-style, ISC) ---------- */
const ICONS = {
  palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.7-.7 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.7 1.7-1.7H17c2.8 0 5-2.3 5-5.2C22 6 17.5 2 12 2z"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
  "circle-dot": '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.8-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
  type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  pipette: '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>',
  contrast: '<circle cx="12" cy="12" r="10"/><path d="M12 18a6 6 0 0 0 0-12v12z"/>',
  blend: '<circle cx="9" cy="9" r="7"/><circle cx="15" cy="15" r="7"/>',
  tag: '<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.2 8.2a2 2 0 0 0 2.8 0l7.2-7.2a2 2 0 0 0 0-2.8Z"/><circle cx="7" cy="7" r="1.2"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  circle: '<circle cx="12" cy="12" r="10"/>',
  grid: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>',
  sliders: '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
  brush: '<path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>',
  "layout-grid": '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  eye: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
  "eye-off": '<path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/>',
  "check-circle": '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1 1 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
  wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  "arrow-right": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  "arrow-up-right": '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  unlock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
  save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  menu: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  "chevron-down": '<path d="m6 9 6 6 6-6"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  wand: '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72Z"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>',
  rotate: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  zoom: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/>',
  github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  "file-image": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><circle cx="10" cy="12" r="2"/><path d="m20 17-1.3-1.3a2 2 0 0 0-2.8 0L10 22"/>',
  "text-cursor": '<path d="M17 22h-1a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4h1"/><path d="M7 22h1a4 4 0 0 0 4-4v-1"/><path d="M7 2h1a4 4 0 0 1 4 4v1"/>',
};

export function icon(name, cls = "") {
  const body = ICONS[name] || ICONS.circle;
  return `<svg class="${cls}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

/* ---------- theme ---------- */
const THEME_KEY = "palette-studio:theme";
let themeTimer = 0;
function getTheme() {
  try { return localStorage.getItem(THEME_KEY) || "system"; } catch { return "system"; }
}
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* private mode */ }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    meta.setAttribute("content", dark ? "#0b0d11" : "#f7f5f0");
  }
  $$("[data-theme-toggle]").forEach((b) => {
    const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    b.innerHTML = icon(dark ? "sun" : "moon");
    b.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    b.title = b.getAttribute("aria-label");
  });
  $$("[data-theme-label]").forEach((el) => { el.textContent = theme.charAt(0).toUpperCase() + theme.slice(1); });
}
function cycleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "system";
  const next = current === "light" ? "dark" : current === "dark" ? "system" : "light";
  const root = document.documentElement;
  root.classList.add("theme-changing");
  applyTheme(next);
  clearTimeout(themeTimer);
  themeTimer = setTimeout(() => root.classList.remove("theme-changing"), 320);
  toast(`Theme: ${next}`);
}

/* ---------- toast ---------- */
function toast(message, ms = 2000) {
  let stack = $(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    stack.setAttribute("aria-live", "polite");
    stack.setAttribute("aria-atomic", "false");
    document.body.appendChild(stack);
  }
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.classList.add("is-out");
    setTimeout(() => el.remove(), 220);
  }, ms);
  while (stack.children.length > 3) stack.firstElementChild.remove();
}

/* ---------- clipboard ---------- */
async function copy(text, label = "Copied") {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    toast(label + (text.length < 40 ? `: ${text}` : ""));
  } catch {
    toast("Copy failed — select and copy manually");
  }
}

/* ---------- export menu ---------- */
const EXPORT_ITEMS = [
  ["copy", "Copy as text", [
    ["css", "CSS variables"], ["scss", "SCSS"], ["json", "JSON"], ["list", "Hex list"],
  ]],
  ["download", "Download code", [
    ["tailwind3", "Tailwind v3 config"], ["tailwind4", "Tailwind v4 theme"], ["js", "JavaScript"], ["ts", "TypeScript"],
    ["android", "Android XML"], ["flutter", "Flutter"], ["swift", "SwiftUI"],
  ]],
  ["file-image", "Download image", [
    ["svg", "SVG palette card"], ["png", "PNG palette card"], ["jpeg", "JPEG palette card"], ["webp", "WebP palette card"], ["pdf", "PDF"], ["ase", "Adobe ASE swatches"],
  ]],
  ["link", "Share", [
    ["url", "Copy share link"], ["embed", "Copy embed code"],
  ]],
];

function exportMenu(getColors, getMeta = () => ({})) {
  const wrap = document.createElement("div");
  wrap.className = "menu-wrap";
  wrap.innerHTML =
    `<button type="button" class="btn btn-sm" aria-haspopup="true" aria-expanded="false">${icon("download")} Export</button>
     <div class="menu" hidden role="menu"></div>`;
  const btn = $("button", wrap);
  const menu = $(".menu", wrap);
  let html = "";
  EXPORT_ITEMS.forEach(([ic, label, items]) => {
    html += `<div class="menu-label">${label}</div>`;
    items.forEach(([format, text]) => {
      html += `<button type="button" role="menuitem" data-format="${format}">${icon(ic)} ${text}</button>`;
    });
  });
  menu.innerHTML = html;
  function close() { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); }
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = menu.hidden;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", (e) => { if (!wrap.contains(e.target)) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  menu.addEventListener("click", async (e) => {
    const item = e.target.closest("[data-format]");
    if (!item) return;
    close();
    const colors = (getColors() || []).filter(Boolean);
    if (!colors.length) { toast("Add some colors first"); return; }
    const meta = getMeta() || {};
    const payload = S.buildExport(colors, item.dataset.format, meta);
    try {
      if (payload.kind === "blob" && payload.data instanceof Promise) {
        const blob = await payload.data;
        S.download(payload.filename, blob);
        toast("Downloading " + payload.filename);
      } else if (payload.kind === "blob") {
        S.download(payload.filename, payload.data, payload.mime);
        toast("Downloading " + payload.filename);
      } else if (payload.mode === "copy") {
        await copy(payload.data, "Copied");
      } else {
        S.download(payload.filename, payload.data, payload.mime);
        toast("Downloading " + payload.filename);
      }
    } catch (err) {
      toast("Export failed: " + (err && err.message ? err.message : "unknown error"));
    }
  });
  return wrap;
}

/* ---------- save palette ---------- */
function savePalette(colors, name) {
  if (!colors || !colors.length) { toast("No colors to save"); return; }
  const label = name || prompt("Name this palette", "My palette") || "My palette";
  const list = S.getSaved();
  list.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: String(label).slice(0, 80),
    colors: colors.slice(0, 12),
    created: Date.now(),
  });
  S.writeJSON(S.KEY.saved, list.slice(0, 200));
  toast(`Saved “${label}”`);
}

/* ---------- palette rendering helpers ---------- */
function swatchBars(colors, opts = {}) {
  const ink = (c) => S.textOn(c);
  return `<div class="palette-bars" role="list" aria-label="${opts.label || "Color palette"}">
    ${colors.map((c, i) => `
      <div class="pbar" role="listitem" style="background:${c};color:${ink(c)}" ${opts.editable ? 'draggable="true"' : ""} data-index="${i}">
        ${opts.locks ? `<button type="button" class="lock" data-lock="${i}" aria-pressed="${opts.locks[i] ? "true" : "false"}" aria-label="Lock color ${i + 1}">${icon(opts.locks[i] ? "lock" : "unlock")}</button>` : ""}
        <button type="button" class="hex" data-copy="${c.toUpperCase()}" title="Copy ${c.toUpperCase()}">${c.toUpperCase()}</button>
        ${opts.names && opts.names[i] ? `<span class="pname">${S.esc(opts.names[i])}</span>` : ""}
      </div>`).join("")}
  </div>`;
}

function colorGrid(colors, opts = {}) {
  return `<div class="color-grid">${colors.map((c, i) => `
    <button type="button" class="color-tile" data-copy="${c.toUpperCase()}" style="background:${c};color:${S.textOn(c)}" title="Copy ${c.toUpperCase()}">
      <span class="ct-hex">${c.toUpperCase()}</span>
      ${opts.labels && opts.labels[i] ? `<span class="ct-name">${S.esc(opts.labels[i])}</span>` : ""}
    </button>`).join("")}</div>`;
}

/* ---------- search ---------- */
let searchModal = null;
let searchIndex = 0;
function ensureSearch() {
  if (searchModal) return searchModal;
  searchModal = document.createElement("div");
  searchModal.className = "search-modal";
  searchModal.hidden = true;
  searchModal.innerHTML = `
    <div class="search-backdrop" data-close></div>
    <div class="search-panel" role="dialog" aria-modal="true" aria-label="Search tools">
      <div class="search-field">
        ${icon("search")}
        <input type="search" id="toolSearch" placeholder="Search 40 color tools…" autocomplete="off" spellcheck="false" aria-label="Search tools" role="combobox" aria-autocomplete="list" aria-controls="searchResults" aria-expanded="true" />
      </div>
      <div class="search-results" id="searchResults" role="listbox"></div>
      <div class="search-hint"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
    </div>`;
  document.body.appendChild(searchModal);
  const input = $("#toolSearch", searchModal);
  const results = $("#searchResults", searchModal);
  let matches = TOOLS.slice(0, 7);
  function render() {
    searchIndex = Math.min(searchIndex, Math.max(0, matches.length - 1));
    input.setAttribute("aria-expanded", String(matches.length > 0));
    if (!matches.length) {
      results.innerHTML = '<div class="search-empty">No tool matches that search. Try “gradient”, “contrast” or “image”.</div>';
      return;
    }
    results.innerHTML = matches.map((t, i) => `
      <a href="/tools/${t.slug}/" class="${i === searchIndex ? "is-active" : ""}" data-idx="${i}" role="option" aria-selected="${i === searchIndex}">
        <span class="tile">${icon(t.icon)}</span>
        <span><strong>${t.name}</strong><span>${CATEGORIES.find((c) => c.id === t.category)?.name || ""}</span></span>
      </a>`).join("");
    const active = results.querySelector(".is-active");
    if (active && typeof active.scrollIntoView === "function") active.scrollIntoView({ block: "nearest" });
  }
  function filter() {
    const q = input.value.trim().toLowerCase();
    if (!q) matches = TOOLS.slice(0, 7);
    else {
      matches = TOOLS.filter((t) => {
        const category = CATEGORIES.find((c) => c.id === t.category)?.name || "";
        return (t.name + " " + t.description + " " + category + " " + t.keywords.join(" ")).toLowerCase().includes(q);
      }).slice(0, 9);
    }
    searchIndex = 0;
    render();
  }
  input.addEventListener("input", filter);
  input.addEventListener("keydown", (e) => {
    if (!matches.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); searchIndex = (searchIndex + 1) % matches.length; render(); }
    if (e.key === "ArrowUp") { e.preventDefault(); searchIndex = (searchIndex - 1 + matches.length) % matches.length; render(); }
    if (e.key === "Enter" && matches[searchIndex]) location.href = `/tools/${matches[searchIndex].slug}/`;
  });
  searchModal.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeSearch();
  });
  searchModal._input = input;
  searchModal._filter = filter;
  return searchModal;
}
function openSearch() {
  const menu = $("#siteMenu");
  if (menu && !menu.hidden) {
    menu.classList.remove("is-open");
    menu.hidden = true;
    document.documentElement.classList.remove("menu-open");
    $$("[data-menu-open]").forEach((b) => b.setAttribute("aria-expanded", "false"));
  }
  const m = ensureSearch();
  m.hidden = false;
  const input = m._input;
  input.value = "";
  m._filter();
  setTimeout(() => input.focus(), 30);
}
function closeSearch() { if (searchModal) searchModal.hidden = true; }

/* ---------- floating site menu ---------- */
function initSiteMenu() {
  const menu = $("#siteMenu");
  if (!menu) return;
  const panel = $(".site-menu-panel", menu);
  const openers = $$("[data-menu-open]");
  let lastFocus = null;
  let closeTimer = 0;
  const calm = () =>
    document.documentElement.getAttribute("data-motion") === "lite" ||
    (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);

  function focusables() {
    if (!panel) return [];
    return $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', panel)
      .filter((el) => el.getAttribute("aria-hidden") !== "true");
  }
  function open() {
    if (!menu.hidden) return;
    lastFocus = document.activeElement;
    clearTimeout(closeTimer);
    menu.hidden = false;
    void menu.offsetWidth;
    menu.classList.add("is-open");
    document.documentElement.classList.add("menu-open");
    openers.forEach((b) => b.setAttribute("aria-expanded", "true"));
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => {
      const first = $(".menu-close", menu) || focusables()[0];
      if (first && first.focus) first.focus();
    });
  }
  function finishClose() {
    if (!menu.classList.contains("is-open")) menu.hidden = true;
  }
  function close() {
    if (menu.hidden) return;
    menu.classList.remove("is-open");
    document.documentElement.classList.remove("menu-open");
    openers.forEach((b) => b.setAttribute("aria-expanded", "false"));
    document.removeEventListener("keydown", onKey);
    clearTimeout(closeTimer);
    if (calm()) finishClose();
    else closeTimer = setTimeout(finishClose, 380);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const list = focusables();
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  openers.forEach((button) => button.addEventListener("click", open));
  menu.addEventListener("click", (event) => {
    if (event.target.closest("[data-menu-close]")) close();
  });
  menu.querySelectorAll("[data-search-open]").forEach((button) => {
    button.addEventListener("click", () => {
      menu.classList.remove("is-open");
      menu.hidden = true;
      document.documentElement.classList.remove("menu-open");
      openers.forEach((b) => b.setAttribute("aria-expanded", "false"));
    });
  });
  menu.querySelectorAll('a[href^="#"]').forEach((link) => link.addEventListener("click", close));
}

/* ---------- scroll state, parallax, magnetic buttons ---------- */
function initHeaderState() {
  const header = $("[data-header]");
  if (!header) return;
  const update = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  update();
  window.addEventListener("scroll", update, { passive: true });
}

function calmMotion() {
  return (
    document.documentElement.getAttribute("data-motion") === "lite" ||
    (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}

function initParallax() {
  const items = $$("[data-parallax]");
  if (!items.length || calmMotion()) return;
  const layers = items.map((el) => ({
    el,
    speed: parseFloat(el.getAttribute("data-parallax")) || 0,
    top: 0,
    height: 0,
  }));
  let frame = 0;
  function measure() {
    layers.forEach((layer) => {
      layer.el.style.transform = "";
      const rect = layer.el.getBoundingClientRect();
      layer.top = rect.top + window.scrollY;
      layer.height = rect.height;
    });
  }
  function update() {
    frame = 0;
    const center = window.scrollY + window.innerHeight / 2;
    layers.forEach((layer) => {
      const offset = (layer.top + layer.height / 2 - center) * layer.speed * -1;
      layer.el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  measure();
  update();
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", () => {
    measure();
    request();
  });
}

function initMagnetic() {
  if (calmMotion()) return;
  if (typeof matchMedia === "function" && !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  $$("[data-magnetic]").forEach((el) => {
    el.addEventListener("pointermove", (event) => {
      const rect = el.getBoundingClientRect();
      const x = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2 || 1);
      const y = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2 || 1);
      el.style.transform = `translate(${(x * 7).toFixed(1)}px, ${(y * 6).toFixed(1)}px)`;
    });
    const reset = () => { el.style.transform = ""; };
    el.addEventListener("pointerleave", reset);
    el.addEventListener("blur", reset);
  });
}

/* ---------- init ---------- */
function initShell() {
  applyTheme(getTheme());
  $$("[data-theme-toggle]").forEach((b) => b.addEventListener("click", cycleTheme));
  $$("[data-search-open]").forEach((b) => b.addEventListener("click", openSearch));
  const mobileBtn = $("[data-mobile-toggle]");
  const mobileNav = $("#mobileNav");
  if (mobileBtn && mobileNav) {
    mobileBtn.addEventListener("click", () => {
      mobileNav.hidden = !mobileNav.hidden;
      mobileBtn.setAttribute("aria-expanded", String(!mobileNav.hidden));
    });
  }
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault(); openSearch();
    } else if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault(); openSearch();
    } else if (e.key === "Escape") {
      closeSearch();
    }
  });
  if (matchMedia("(prefers-color-scheme: dark)").addEventListener) {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (document.documentElement.getAttribute("data-theme") === "system") applyTheme("system");
    });
  }
  // delegated copy for any data-copy element
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    copy(b.getAttribute("data-copy"), "Copied");
    b.classList.remove("is-copied");
    void b.offsetWidth;
    b.classList.add("is-copied");
    setTimeout(() => b.classList.remove("is-copied"), 420);
  });
  // reveal on scroll
  const reveals = $$(".reveal");
  if (reveals.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }
  initHeaderState();
  initSiteMenu();
  initParallax();
  initMagnetic();
  const year = $("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initShell);
} else {
  initShell();
}

export const StudioUI = {
  icon, toast, copy, exportMenu, savePalette, swatchBars, colorGrid, openSearch, closeSearch,
  getTheme, applyTheme,
};
export { TOOLS, CATEGORIES, S, toast, copy, exportMenu, savePalette };
