/* The on-device library: palettes, favourites, gradients, projects, recents and backup. */
import { StudioUI, icon, toast, TOOLS, S } from "./shell.mjs";
import { saveSnapshot, readSnapshot } from "./db.mjs";

const COLLECTIONS = "palette-studio:collections:v1";
const FAVOURITES = "palette-studio:favourites:v1";
const PREFIX = "palette-studio:";

const root = document.getElementById("libraryRoot");
let tab = "palettes";
let selectedProject = null;

function read(key, fallback) { return S.readJSON(key, fallback); }
function write(key, value) { S.writeJSON(key, value); }
function esc(v) { return S.esc(v); }
function saved() { return read(S.KEY.saved, []); }
function projects() { return read(COLLECTIONS, []); }

function mirror() {
  const data = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(PREFIX)) data[key] = localStorage.getItem(key);
    }
  } catch { /* private mode */ }
  saveSnapshot({ savedAt: Date.now(), data }).catch(() => {});
}

function paletteHash(colors) {
  return "/tools/color-palette-generator/#palette=" + colors.map((c) => c.replace("#", "")).join("-");
}

function empty(title, text, action = "") {
  return `<div class="empty-state"><strong style="display:block;color:var(--ink);margin-bottom:4px">${esc(title)}</strong><span>${esc(text)}</span>${action}</div>`;
}

function bars(colors, height = 62) {
  return `<div class="sbars" style="height:${height}px">${colors.map((c) => `<i style="background:${c}"></i>`).join("")}</div>`;
}

function gradientCss(g) {
  if (g.type === "mesh" && g.blobs) {
    return g.blobs.map((b) => `radial-gradient(circle at ${b.x}% ${b.y}%, ${b.color} 0%, transparent ${b.size}%)`).join(", ") + ", #0f172a";
  }
  const stops = (g.stops || []).slice().sort((a, b) => a.pos - b.pos);
  if (g.type === "radial") return `radial-gradient(circle at 50% 50%, ${stops.map((s) => `${s.color} ${s.pos}%`).join(", ")})`;
  if (g.type === "conic") return `conic-gradient(from ${g.angle || 0}deg at 50% 50%, ${stops.map((s) => `${s.color} ${s.pos}%`).join(", ")})`;
  return `linear-gradient(${g.angle || 135}deg, ${stops.map((s) => `${s.color} ${s.pos}%`).join(", ")})`;
}

function tabs() {
  const items = [
    ["palettes", "Palettes", saved().length],
    ["favourites", "Favourites", read(FAVOURITES, []).length],
    ["gradients", "Gradients", read(S.KEY.gradients, []).length],
    ["projects", "Projects", projects().length],
    ["recent", "Recent tools", read(S.KEY.recent, []).length],
    ["backup", "Backup", ""],
  ];
  return `<div class="library-head">
    <div class="segmented" data-tabs role="tablist" aria-label="Library sections">
      ${items.map(([key, label, count]) => `<button type="button" role="tab" aria-selected="${key === tab}" data-tab="${key}">${label}${count !== "" ? ` <span class="tab-count">${count}</span>` : ""}</button>`).join("")}
    </div>
    <span class="note" data-count></span>
  </div>`;
}

function renderPalettes() {
  const list = saved();
  if (!list.length) return empty("No saved palettes yet", "Generate a palette and press Save, or open a curated palette and save it here.", `<div class="inline" style="justify-content:center;margin-top:12px"><a class="btn btn-primary btn-sm" href="/tools/color-palette-generator/">${icon("palette")} Open the generator</a></div>`);
  const allProjects = projects();
  return `<div class="saved-grid">${list.map((p) => `
    <article class="saved-card">
      ${bars(p.colors)}
      <div class="sinfo"><span><strong>${esc(p.name || "Untitled palette")}</strong><span>${p.colors.length} colors · ${new Date(p.created || Date.now()).toLocaleDateString()}</span></span>
        <span class="inline" style="gap:4px">
          <a class="mini-icon" href="${paletteHash(p.colors)}" title="Open in generator" aria-label="Open ${esc(p.name || "palette")} in the generator">${icon("arrow-up-right")}</a>
          <button class="mini-icon" type="button" data-palette-copy="${p.id}" title="Copy colors" aria-label="Copy ${esc(p.name || "palette")}">${icon("copy")}</button>
        </span>
      </div>
      <div class="saved-actions">
        <button class="btn btn-sm" type="button" data-palette-rename="${p.id}">Rename</button>
        <button class="btn btn-sm" type="button" data-palette-duplicate="${p.id}">Duplicate</button>
        <button class="btn btn-sm" type="button" data-palette-delete="${p.id}">Delete</button>
        ${allProjects.length ? `<select class="select select-sm" data-palette-project="${p.id}" aria-label="Add ${esc(p.name || "palette")} to a project">
          <option value="">Add to project…</option>
          ${allProjects.map((pr) => `<option value="${pr.id}">${esc(pr.name)}</option>`).join("")}
        </select>` : ""}
      </div>
    </article>`).join("")}</div>`;
}

function renderFavourites() {
  const list = read(FAVOURITES, []);
  if (!list.length) return empty("No favourite colors yet", "Use the heart button in the random color or mixer tool to collect single colors.", `<div class="inline" style="justify-content:center;margin-top:12px"><a class="btn btn-sm" href="/tools/random-color/">${icon("heart")} Open random color</a></div>`);
  return `<div class="color-grid">${list.map((c) => `
    <div class="color-tile" style="background:${c};color:${S.textOn(c)}">
      <button class="mini-icon" type="button" data-fav-remove="${c}" title="Remove favourite" aria-label="Remove ${c}" style="position:absolute;top:6px;right:6px;background:rgba(255,255,255,.18);border:0;color:inherit">${icon("x")}</button>
      <button type="button" data-copy="${c}" style="background:none;border:0;padding:0;color:inherit;text-align:left">${icon("copy")}</button>
      <span class="ct-hex">${c.toUpperCase()}</span>
      <span class="ct-name">${esc(S.nearestNamed(c, 1)[0]?.name || "Custom color")}</span>
    </div>`).join("")}</div>`;
}

function renderGradients() {
  const list = read(S.KEY.gradients, []);
  if (!list.length) return empty("No saved gradients", "Build a linear, radial, conic or mesh gradient and press Save.", `<div class="inline" style="justify-content:center;margin-top:12px"><a class="btn btn-primary btn-sm" href="/tools/gradient-generator/">${icon("blend")} Open gradient generator</a></div>`);
  return `<div class="gallery">${list.map((g) => {
    const css = gradientCss(g);
    const open = g.type === "mesh" ? "/tools/mesh-gradient/" : "/tools/gradient-generator/";
    return `<article class="saved-card">
      <div style="height:112px;background:${css}" role="img" aria-label="${esc(g.name || "Saved gradient")}"></div>
      <div class="sinfo"><span><strong>${esc(g.name || "Gradient")}</strong><span>${esc(g.type || "linear")}${g.angle != null ? " · " + g.angle + "°" : ""}</span></span>
        <span class="inline" style="gap:4px">
          <a class="mini-icon" href="${open}" title="Open in editor" aria-label="Open ${esc(g.name || "gradient")}">${icon("arrow-up-right")}</a>
          <button class="mini-icon" type="button" data-gradient-copy="${g.id}" title="Copy CSS" aria-label="Copy CSS for ${esc(g.name || "gradient")}">${icon("copy")}</button>
          <button class="mini-icon" type="button" data-gradient-delete="${g.id}" title="Delete" aria-label="Delete ${esc(g.name || "gradient")}">${icon("trash")}</button>
        </span>
      </div>
    </article>`;
  }).join("")}</div>`;
}

function renderProjects() {
  const list = projects();
  const all = saved();
  const header = `<div class="inline-between" style="margin-bottom:12px">
    <p class="note">Projects group saved palettes for a client, product or direction. They are stored alongside your library.</p>
    <button class="btn btn-sm" type="button" data-project-new>${icon("plus")} New project</button>
  </div>`;
  if (!list.length) return header + empty("No projects yet", "Create a project, then add saved palettes from the Palettes tab.");
  const active = list.find((p) => p.id === selectedProject) || list[0];
  return header + `<div class="project-layout">
    <div class="project-list">
      ${list.map((p) => `<button type="button" class="project-item ${p.id === active.id ? "is-active" : ""}" data-project-select="${p.id}">
        <span><strong>${esc(p.name)}</strong><span>${p.paletteIds.length} palette${p.paletteIds.length === 1 ? "" : "s"}</span></span>
        <span class="mini-icon" aria-hidden="true">${icon("arrow-right")}</span>
      </button>`).join("")}
    </div>
    <div class="panel">
      <div class="inline-between" style="margin-bottom:10px">
        <h2 style="font-size:1.1rem">${esc(active.name)}</h2>
        <div class="inline">
          <button class="btn btn-sm" type="button" data-project-export="${active.id}">${icon("download")} Export</button>
          <button class="btn btn-sm" type="button" data-project-delete="${active.id}">${icon("trash")} Delete</button>
        </div>
      </div>
      ${active.paletteIds.length ? `<div class="saved-grid">${active.paletteIds.map((id) => all.find((p) => p.id === id)).filter(Boolean).map((p) => `
        <div class="saved-card">${bars(p.colors, 48)}
          <div class="sinfo"><strong>${esc(p.name)}</strong><button class="mini-icon" type="button" data-project-remove="${active.id}:${p.id}" aria-label="Remove ${esc(p.name)} from project">${icon("x")}</button></div>
        </div>`).join("")}</div>` : `<div class="empty-state">Add palettes from the Palettes tab using the “Add to project” menu.</div>`}
    </div>
  </div>`;
}

function renderRecent() {
  const slugs = read(S.KEY.recent, []);
  if (!slugs.length) return empty("No recent tools", "Tools you open appear here, newest first.");
  const list = slugs.map((slug) => TOOLS.find((t) => t.slug === slug)).filter(Boolean);
  return `<div class="tool-grid">${list.map((t) => `<a class="tool-card" href="/tools/${t.slug}/" data-cat="${t.category}">
    <span class="tile">${icon(t.icon)}</span><h3>${esc(t.name)}</h3><p>${esc(t.description.split(".")[0])}.</p><span class="card-arrow">${icon("arrow-up-right")}</span>
  </a>`).join("")}</div>`;
}

function renderBackup() {
  const savedCount = saved().length;
  const gradientCount = read(S.KEY.gradients, []).length;
  return `<div class="split">
    <div class="panel tool-stack">
      <div class="panel-head"><h2>Portable backup</h2><span class="note">JSON</span></div>
      <p class="note">Export every <code>palette-studio:</code> key as a single JSON file. Import it on another device to restore palettes, gradients, favourites and projects.</p>
      <div class="inline">
        <button class="btn btn-primary btn-sm" type="button" data-backup-export>${icon("download")} Export backup</button>
        <label class="btn btn-sm" style="cursor:pointer">${icon("upload")} Import backup<input type="file" accept="application/json,.json" hidden data-backup-import /></label>
      </div>
      <div class="file-meta"><span>Palettes <strong>${savedCount}</strong></span><span>Gradients <strong>${gradientCount}</strong></span><span>Favourites <strong>${read(FAVOURITES, []).length}</strong></span></div>
    </div>
    <div class="panel tool-stack">
      <div class="panel-head"><h2>Device snapshot</h2><span class="note">IndexedDB</span></div>
      <p class="note">A resilience copy stored in IndexedDB. It is not a cloud backup and stays on this device.</p>
      <div class="inline">
        <button class="btn btn-sm" type="button" data-snapshot-save>${icon("save")} Save snapshot</button>
        <button class="btn btn-sm" type="button" data-snapshot-restore>${icon("rotate")} Restore snapshot</button>
      </div>
      <hr class="hr" />
      <div class="panel-head"><h3>Danger zone</h3></div>
      <p class="note">Clear every Palette Studio key in this browser. This cannot be undone. Export a backup first.</p>
      <button class="btn btn-sm" type="button" data-clear-all style="border-color:var(--bad);color:var(--bad)">${icon("trash")} Clear all library data</button>
    </div>
  </div>`;
}

function render() {
  root.innerHTML = `<div class="library-shell">${tabs()}<div data-panel>${renderPanel()}</div></div>`;
  root.querySelector("[data-tabs]")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-tab]");
    if (!button) return;
    tab = button.dataset.tab;
    render();
  });
  bindPanel();
  const count = root.querySelector("[data-count]");
  if (count) count.textContent = `${saved().length} palettes · ${read(FAVOURITES, []).length} favourites · ${projects().length} projects`;
}

function renderPanel() {
  if (tab === "palettes") return renderPalettes();
  if (tab === "favourites") return renderFavourites();
  if (tab === "gradients") return renderGradients();
  if (tab === "projects") return renderProjects();
  if (tab === "recent") return renderRecent();
  return renderBackup();
}

function persistPalettes(list) {
  write(S.KEY.saved, list.slice(0, 200));
  mirror();
  render();
}

function bindPanel() {
  const panel = root.querySelector("[data-panel]");
  if (!panel) return;

  panel.addEventListener("click", async (event) => {
    const t = event.target;
    const copyP = t.closest("[data-palette-copy]");
    if (copyP) {
      const p = saved().find((x) => x.id === copyP.dataset.paletteCopy);
      if (p) StudioUI.copy(p.colors.join(", "), "Palette copied");
      return;
    }
    const rename = t.closest("[data-palette-rename]");
    if (rename) {
      const list = saved();
      const p = list.find((x) => x.id === rename.dataset.paletteRename);
      if (!p) return;
      const name = prompt("Rename palette", p.name || "Palette");
      if (name && name.trim()) { p.name = name.trim().slice(0, 80); persistPalettes(list); toast("Renamed"); }
      return;
    }
    const duplicate = t.closest("[data-palette-duplicate]");
    if (duplicate) {
      const list = saved();
      const p = list.find((x) => x.id === duplicate.dataset.paletteDuplicate);
      if (!p) return;
      list.unshift({ ...p, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: p.name + " copy", created: Date.now() });
      persistPalettes(list);
      toast("Palette duplicated");
      return;
    }
    const del = t.closest("[data-palette-delete]");
    if (del) {
      const list = saved();
      const p = list.find((x) => x.id === del.dataset.paletteDelete);
      if (!p || !confirm(`Delete “${p.name || "this palette"}”?`)) return;
      projects().forEach((pr) => { pr.paletteIds = pr.paletteIds.filter((id) => id !== p.id); });
      write(COLLECTIONS, projects());
      persistPalettes(list.filter((x) => x.id !== p.id));
      toast("Palette deleted");
      return;
    }
    const removeFav = t.closest("[data-fav-remove]");
    if (removeFav) {
      write(FAVOURITES, read(FAVOURITES, []).filter((c) => c !== removeFav.dataset.favRemove));
      mirror();
      render();
      return;
    }
    const gradCopy = t.closest("[data-gradient-copy]");
    if (gradCopy) {
      const g = read(S.KEY.gradients, []).find((x) => x.id === gradCopy.dataset.gradientCopy);
      if (g) StudioUI.copy(`background: ${gradientCss(g)};`);
      return;
    }
    const gradDel = t.closest("[data-gradient-delete]");
    if (gradDel) {
      write(S.KEY.gradients, read(S.KEY.gradients, []).filter((x) => x.id !== gradDel.dataset.gradientDelete));
      mirror();
      render();
      return;
    }
    const projNew = t.closest("[data-project-new]");
    if (projNew) {
      const name = prompt("Name this project", "New project");
      if (!name || !name.trim()) return;
      const list = projects();
      list.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.trim().slice(0, 80), paletteIds: [], created: Date.now() });
      write(COLLECTIONS, list);
      selectedProject = list[0].id;
      tab = "projects";
      render();
      return;
    }
    const projSelect = t.closest("[data-project-select]");
    if (projSelect) { selectedProject = projSelect.dataset.projectSelect; render(); return; }
    const projDelete = t.closest("[data-project-delete]");
    if (projDelete) {
      const list = projects();
      const p = list.find((x) => x.id === projDelete.dataset.projectDelete);
      if (!p || !confirm(`Delete project “${p.name}”? Palettes stay in your library.`)) return;
      write(COLLECTIONS, list.filter((x) => x.id !== p.id));
      selectedProject = null;
      render();
      return;
    }
    const projRemove = t.closest("[data-project-remove]");
    if (projRemove) {
      const [projectId, paletteId] = projRemove.dataset.projectRemove.split(":");
      const list = projects();
      const p = list.find((x) => x.id === projectId);
      if (p) { p.paletteIds = p.paletteIds.filter((id) => id !== paletteId); write(COLLECTIONS, list); }
      render();
      return;
    }
    const projExport = t.closest("[data-project-export]");
    if (projExport) {
      const project = projects().find((x) => x.id === projExport.dataset.projectExport);
      if (!project) return;
      const data = { project: project.name, exported: new Date().toISOString(), palettes: project.paletteIds.map((id) => saved().find((p) => p.id === id)).filter(Boolean) };
      S.download(`${S.slugify(project.name)}.json`, JSON.stringify(data, null, 2), "application/json");
      toast("Project exported");
      return;
    }

    /* backup actions */
    if (t.closest("[data-backup-export]")) return exportBackup();
    if (t.closest("[data-snapshot-save]")) {
      mirror();
      toast("Device snapshot saved");
      return;
    }
    if (t.closest("[data-snapshot-restore]")) {
      try {
        const snap = await readSnapshot();
        if (!snap || !snap.data) { toast("No device snapshot found"); return; }
        if (!confirm("Restore the IndexedDB snapshot? Current keys with the same names will be replaced.")) return;
        restoreData(snap.data);
        toast("Snapshot restored");
      } catch (err) { toast(err.message || "Could not restore snapshot"); }
      return;
    }
    if (t.closest("[data-clear-all]")) {
      if (!confirm("Clear every Palette Studio key in this browser? Export a backup first. This cannot be undone.")) return;
      try {
        Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
      } catch { /* ignore */ }
      render();
      toast("Library cleared");
    }
  });

  panel.addEventListener("change", (event) => {
    const select = event.target.closest("[data-palette-project]");
    if (select && select.value) {
      const list = projects();
      const project = list.find((x) => x.id === select.value);
      if (project && !project.paletteIds.includes(select.dataset.paletteProject)) {
        project.paletteIds.push(select.dataset.paletteProject);
        write(COLLECTIONS, list);
        mirror();
        toast(`Added to ${project.name}`);
      }
      select.value = "";
      render();
    }
    const importInput = event.target.closest("[data-backup-import]");
    if (importInput && importInput.files && importInput.files[0]) importBackup(importInput.files[0]);
  });
}

function exportBackup() {
  const data = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(PREFIX)) data[key] = localStorage.getItem(key);
    }
  } catch { /* ignore */ }
  const payload = { app: "palette-studio", version: 1, exported: new Date().toISOString(), data };
  S.download(`palette-studio-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), "application/json");
  toast("Backup exported");
}

function restoreData(data) {
  Object.keys(data).forEach((key) => {
    if (!key.startsWith(PREFIX)) return;
    const value = data[key];
    if (typeof value === "string") {
      try { JSON.parse(value); localStorage.setItem(key, value); } catch { /* skip invalid */ }
    }
  });
  mirror();
  render();
}

async function importBackup(file) {
  try {
    const text = await file.text();
    const payload = JSON.parse(text);
    if (!payload || payload.app !== "palette-studio" || !payload.data || typeof payload.data !== "object") {
      throw new Error("This is not a Palette Studio backup file");
    }
    if (!confirm("Import this backup? Matching keys in your library will be replaced.")) return;
    restoreData(payload.data);
    toast("Backup imported");
  } catch (err) {
    toast(err.message || "Could not read that backup");
  }
}

mirror();
render();
