/* Interaction checks for core math, exports and representative tool widgets. */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const { JSDOM } = require("/data/user/0/ai.antigem/files/usr/tmp/palette-test/node_modules/jsdom");

const failures = [];
let assertions = 0;
function check(condition, message) {
  assertions++;
  if (!condition) failures.push(message);
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const dom = new JSDOM(`<!doctype html><html lang="en"><head><title>interactions</title></head><body><div id="toolRoot"></div></body></html>`, {
  url: "https://palette-studio-app.github.io/tools/color-palette-generator/",
  runScripts: "outside-only",
  pretendToBeVisual: true,
});
const { window } = dom;
const { document } = window;

const gradientStub = { addColorStop() {} };
const ctxStub = {
  clearRect() {}, fillRect() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
  arc() {}, arcTo() {}, stroke() {}, fill() {}, fillText() {}, strokeText() {}, save() {}, restore() {}, clip() {}, drawImage() {},
  putImageData() {}, set filter(v) {}, get filter() { return "none"; },
  createLinearGradient() { return gradientStub; }, createRadialGradient() { return gradientStub; },
  createPattern() { return null; }, measureText() { return { width: 0 }; },
  getImageData(x, y, w, h) { return { data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }; },
  set fillStyle(v) {}, get fillStyle() { return "#000"; }, set strokeStyle(v) {}, get strokeStyle() { return "#000"; },
  set lineWidth(v) {}, get lineWidth() { return 1; }, set font(v) {}, get font() { return "16px sans-serif"; },
  set imageSmoothingEnabled(v) {}, get imageSmoothingEnabled() { return true; },
  set imageSmoothingQuality(v) {}, get imageSmoothingQuality() { return "low"; },
  set textAlign(v) {}, get textAlign() { return "left"; }, set textBaseline(v) {}, get textBaseline() { return "alphabetic"; },
};
window.HTMLCanvasElement.prototype.getContext = () => ctxStub;
window.HTMLCanvasElement.prototype.toDataURL = () => "data:image/png;base64,";
window.HTMLCanvasElement.prototype.toBlob = (cb) => setTimeout(() => cb(new window.Blob(["x"], { type: "image/png" })), 0);
window.URL.createObjectURL = () => "blob:mock";
window.URL.revokeObjectURL = () => {};
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
window.scrollTo = () => {};
window.prompt = () => "Test palette";
window.confirm = () => true;
window.alert = () => {};
window.open = () => null;

function setGlobal(key, value) {
  try { Object.defineProperty(globalThis, key, { value, writable: true, configurable: true }); }
  catch { globalThis[key] = value; }
}
setGlobal("window", window);
setGlobal("document", document);
setGlobal("navigator", window.navigator);
setGlobal("localStorage", window.localStorage);
setGlobal("location", window.location);
setGlobal("history", window.history);
setGlobal("matchMedia", window.matchMedia);
setGlobal("getComputedStyle", window.getComputedStyle.bind(window));
setGlobal("HTMLElement", window.HTMLElement);
setGlobal("HTMLCanvasElement", window.HTMLCanvasElement);
setGlobal("Node", window.Node);
setGlobal("Event", window.Event);
setGlobal("CustomEvent", window.CustomEvent);
setGlobal("File", window.File);
setGlobal("Blob", window.Blob);
setGlobal("URL", window.URL);
setGlobal("DOMParser", window.DOMParser);
setGlobal("XMLSerializer", window.XMLSerializer);
setGlobal("Image", window.Image);

for (const script of ["color.js", "palette.js", "js/data.js", "js/studio-core.js"]) {
  window.eval(fs.readFileSync(path.join(ROOT, script), "utf8"));
}
const CM = window.ColorMath;
const S = window.Studio;

/* ---------- math ---------- */
check(S.hexToRgb255("#FF0000").r === 255, "hex to RGB red channel");
const hsl = CM.hexToHsl("#FF0000");
check(hsl.h === 0 && hsl.s === 100 && hsl.l === 50, "hex to HSL primary red");
check(Math.abs(S.contrast("#000000", "#FFFFFF") - 21) < 0.05, "black/white contrast is 21:1");
check(S.wcag("#000000", "#FFFFFF").aaa === true, "black/white passes AAA");
check(/^#[0-9a-f]{6}$/i.test(CM.simulate("#FF0000", "deuteranopia")), "CVD simulation returns a hex color");
const parsed = S.parseColor("oklch(62% 0.22 274)");
check(Boolean(parsed && parsed.hex), "OKLCH parser returns a color");
check(S.parseColor("not-a-color") === null, "invalid color is rejected");
check(S.parseColor("rgb(79 70 229)").hex.toLowerCase() === "#4f46e5", "RGB parser");
check(/^#[0-9a-f]{6}$/.test(S.parseColor("hsl(243 75% 59%)").hex.toLowerCase()), "HSL parser");
check(/^#[0-9a-f]{6}$/.test(S.parseColor("cmyk(66 69 0 10)").hex.toLowerCase()), "CMYK parser");

const generated = window.Palette.generate({ n: 7, mode: "triadic", mood: "vivid", hue: 30, chroma: 0.15 });
check(generated.length === 7, "palette generator returns the requested size");
check(generated.every((c) => /^#[0-9a-f]{6}$/i.test(c)), "generated palette is valid hex");
check(new Set(generated).size >= 4, "generated palette has distinct colors");

/* ---------- exports ---------- */
const colors = ["#4F46E5", "#F59E0B", "#10B981", "#EC4899"];
for (const format of ["css", "scss", "json", "js", "ts", "tailwind3", "tailwind4", "android", "flutter", "swift", "svg", "pdf", "list", "hex", "url", "embed"]) {
  const payload = S.buildExport(colors, format, { name: "Test palette" });
  const ok = payload && (payload.mode === "copy" || payload.mode === "download");
  check(Boolean(ok), `export ${format} returns a payload`);
}
const png = S.buildExport(colors, "png", { name: "Test" });
check(png && png.kind === "blob", "PNG export returns a blob payload");
const ase = S.buildExport(colors, "ase", { name: "Test" });
check(ase && ase.kind === "blob", "ASE export returns a blob payload");
const jpeg = S.buildExport(colors, "jpeg", { name: "Test" });
check(jpeg && jpeg.kind === "blob" && jpeg.filename.endsWith(".jpg"), "JPEG export returns a blob payload");
const webp = S.buildExport(colors, "webp", { name: "Test" });
check(webp && webp.kind === "blob" && webp.filename.endsWith(".webp"), "WebP export returns a blob payload");
const css = S.buildExport(colors, "css").data;
check(css.includes("--color-primary") || css.includes("--color-1"), "CSS export contains variables");
check(S.codeTailwindV4(colors, "brand").includes("@theme"), "Tailwind v4 export uses @theme");
check(S.shareUrl(colors, "https://example.com/tool").includes("#palette=4F46E5"), "share URL includes colors");

/* ---------- shell: search, theme ---------- */
const themeButton = document.createElement("button");
themeButton.setAttribute("data-theme-toggle", "");
document.body.append(themeButton);
const shell = await import(pathToFileURL(path.join(ROOT, "js/shell.mjs")).href);
const { StudioUI } = shell;
check(Boolean(document.documentElement.getAttribute("data-theme")), "shell applies a theme");
StudioUI.openSearch();
const searchInput = document.getElementById("toolSearch");
check(Boolean(searchInput), "search modal opens");
searchInput.value = "contrast";
searchInput.dispatchEvent(new window.Event("input", { bubbles: true }));
check(document.querySelectorAll("#searchResults a").length >= 1, "search filters tools");
searchInput.value = "accessibility";
searchInput.dispatchEvent(new window.Event("input", { bubbles: true }));
check(document.querySelectorAll("#searchResults a").length >= 1, "search matches category names");
searchInput.value = "zzzz-no-tool";
searchInput.dispatchEvent(new window.Event("input", { bubbles: true }));
check(Boolean(document.querySelector("#searchResults .search-empty")), "search reports an empty result");
StudioUI.closeSearch();
check(document.getElementById("toolSearch").closest(".search-modal").hidden === true, "search closes");

const themeBefore = document.documentElement.getAttribute("data-theme");
document.querySelector("[data-theme-toggle]")?.dispatchEvent(new window.Event("click", { bubbles: true }));
check(document.documentElement.getAttribute("data-theme") !== themeBefore, "theme toggle changes the theme");

/* ---------- tool mounts and interactions ---------- */
function freshRoot(id = "toolRoot") {
  const holder = document.createElement("div");
  const old = document.getElementById(id);
  if (old) old.replaceWith(holder);
  else document.body.append(holder);
  holder.id = id;
  return holder;
}
function dispatch(el, type, options = {}) {
  el.dispatchEvent(new window.Event(type, { bubbles: true, ...options }));
}
function setInput(el, value, type = "input") {
  el.value = value;
  dispatch(el, type);
}

const paletteModule = await import(pathToFileURL(path.join(ROOT, "js/tools/palette.mjs")).href);
let root = freshRoot();
paletteModule.tools["color-palette-generator"].mount(root);
check(root.querySelectorAll(".pbar").length === 5, "generator mounts a five-color palette");
const before = Array.from(root.querySelectorAll(".pbar .hex")).map((b) => b.textContent).join(",");
root.querySelector("[data-generate]").dispatchEvent(new window.Event("click", { bubbles: true }));
const after = Array.from(root.querySelectorAll(".pbar .hex")).map((b) => b.textContent).join(",");
check(before !== after, "generate button changes the palette");
check(root.querySelectorAll(".pbar .remove").length === 5, "each swatch has a remove control");
const lockedHex = root.querySelector(".pbar .hex").textContent;
root.querySelector(".pbar [data-lock]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.querySelector(".pbar [data-lock]").getAttribute("aria-pressed") === "true", "lock toggles on");
root.querySelector("[data-generate]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.querySelector(".pbar .hex").textContent === lockedHex, "locked color survives regeneration");
check(root.querySelector(".pbar [data-lock]").getAttribute("aria-pressed") === "true", "lock stays active after regeneration");
root.querySelector("[data-undo]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.querySelectorAll(".pbar").length === 5, "undo restores a palette");

const colorModule = await import(pathToFileURL(path.join(ROOT, "js/tools/color.mjs")).href);
root = freshRoot();
colorModule.tools["contrast-checker"]?.mount?.(root);
/* contrast lives in a11y */
const a11yModule = await import(pathToFileURL(path.join(ROOT, "js/tools/a11y.mjs")).href);
root = freshRoot();
a11yModule.tools["contrast-checker"].mount(root);
check(root.querySelector("[data-ratio]").textContent.includes(":"), "contrast checker renders a ratio");
const fgText = root.querySelector('[data-fg] input[type="text"]');
setInput(fgText, "#777777", "change");
check(root.querySelector("[data-ratio]").textContent.startsWith("4.4") || root.querySelector("[data-ratio]").textContent.startsWith("4.5"), "contrast updates after changing a color");

root = freshRoot();
colorModule.tools["color-converter"].mount(root);
const cvInput = root.querySelector("#cvInput");
setInput(cvInput, "not-a-color");
await wait(320);
check(root.querySelector("[data-status]").textContent.includes("Could not parse"), "converter reports invalid input");
setInput(cvInput, "oklch(62% 0.22 274)");
await wait(320);
check(root.querySelector("[data-pv-hex]").textContent.startsWith("#"), "converter parses OKLCH");
check(root.querySelectorAll("[data-formats] .pill").length >= 10, "converter lists every format");
const formatIcon = root.querySelector("[data-formats] .pill svg");
check(Boolean(formatIcon && formatIcon.getAttribute("width") === "16" && formatIcon.getAttribute("height") === "16"), "format row icons carry explicit dimensions");
check(root.querySelectorAll("[data-formats] .pill").length === root.querySelectorAll("[data-formats] .pill svg").length, "every format row has a copy icon");
const fmtPill = root.querySelector("[data-formats] .fmt-pill");
check(Boolean(fmtPill && fmtPill.querySelector(".fmt-value")), "format values use a dedicated wrapping element");
check(Boolean(fmtPill && fmtPill.querySelector(".fmt-value").textContent.startsWith("#")), "format values render readable text");
check(Boolean(fmtPill && fmtPill.getAttribute("aria-label").includes("Copy HEX")), "format rows announce the copied value");

root = freshRoot();
colorModule.tools["color-names"].mount(root);
const nmSearch = root.querySelector("#nmSearch");
setInput(nmSearch, "tomato");
await wait(220);
check(root.querySelectorAll("[data-search-results] .color-tile").length >= 1, "names search finds Tomato");
check(root.querySelector("[data-search-results]").textContent.toLowerCase().includes("tomato"), "names search labels the match");
check(nmSearch.closest(".panel").contains(root.querySelector("[data-search-results]")), "names search results sit beside the search field");
const nmTiles = root.querySelectorAll("[data-search-results] .color-tile");
check(nmTiles.length >= 1 && nmTiles[0].querySelector(".ct-hex").textContent.startsWith("#"), "names results render readable swatch tiles");
const nmPicked = nmTiles[0].dataset.pick;
nmTiles[0].dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.querySelector("[data-base] input[type=text]").value === nmPicked, "names result applies the named color");

// The extended dictionary is lazy-loaded, so give the dynamic import time.
await wait(900);
const nameLabelCount = Number((root.querySelector("[data-name-label]")?.textContent || "").replace(/[^0-9]/g, ""));
check(nameLabelCount >= 10000, "names search loads more than ten thousand color names");
setInput(nmSearch, "potato");
await wait(220);
const potatoNames = Array.from(root.querySelectorAll("[data-search-results] .ct-name")).map((el) => el.textContent.toLowerCase());
check(potatoNames.some((text) => text.includes("potato")), "names search finds Potato names in the extended dictionary");
setInput(nmSearch, "tomaot");
await wait(220);
check(root.querySelector("[data-search-results]").textContent.toLowerCase().includes("tomato"), "names search handles a common misspelling");
setInput(nmSearch, "sky blue");
await wait(220);
check(root.querySelectorAll("[data-search-results] .color-tile").length >= 1, "names search matches multiple words");
setInput(nmSearch, "");
await wait(220);
check(!root.querySelector("[data-search-results] .color-tile"), "empty names search shows guidance instead of results");

root = freshRoot();
colorModule.tools["shades-generator"].mount(root);
check(root.querySelectorAll(".scale-row .step").length === 11, "shades generator renders 11 steps");
check(root.querySelector(".scale-row .step .sh").textContent.startsWith("#"), "shade steps show hex values");

root = freshRoot();
colorModule.tools["similar-colors"].mount(root);
check(root.querySelectorAll("[data-grid] .color-tile").length >= 4, "similar colors renders matches");

root = freshRoot();
colorModule.tools["color-wheel"].mount(root);
check(root.querySelectorAll("[data-formats] .pill").length >= 10, "color wheel shows every format");

root = freshRoot();
paletteModule.tools["random-color"].mount(root);
const randomBefore = root.querySelector("[data-hex]").textContent;
root.querySelector("[data-gen]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.querySelector("[data-hex]").textContent !== randomBefore, "random color generates a new value");

root = freshRoot();
paletteModule.tools["text-palette"].mount(root);
const textBefore = root.querySelector(".pbar .hex").textContent;
setInput(root.querySelector("#tpText"), "Ocean studio");
await wait(260);
check(root.querySelector(".pbar .hex").textContent !== textBefore, "text palette responds to new text");

root = freshRoot();
colorModule.tools["color-mixer"].mount(root);
const ratioRange = root.querySelector('[data-ratio] input[type="range"]');
if (ratioRange) {
  setInput(ratioRange, "20");
  check(root.querySelector("[data-result-hex]").textContent.startsWith("#"), "mixer updates the result");
}

const gradientModule = await import(pathToFileURL(path.join(ROOT, "js/tools/gradient.mjs")).href);
root = freshRoot();
gradientModule.tools["gradient-generator"].mount(root);
check(root.querySelectorAll(".stop-row").length === 2, "gradient starts with two stops");
root.querySelector("[data-add]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.querySelectorAll(".stop-row").length === 3, "gradient add-stop works");
root.querySelector("[data-del]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.querySelectorAll(".stop-row").length === 2, "gradient delete-stop works");
check(root.querySelector("[data-css]").textContent.includes("linear-gradient"), "gradient CSS is generated");

root = freshRoot();
gradientModule.tools["gradient-explorer"].mount(root);
const gradientCards = root.querySelectorAll("[data-grid] .grad-card").length;
setInput(root.querySelector("[data-search]"), "sunset");
check(root.querySelectorAll("[data-grid] .grad-card").length <= gradientCards, "gradient search filters the gallery");

const designModule = await import(pathToFileURL(path.join(ROOT, "js/tools/design.mjs")).href);
root = freshRoot();
designModule.tools["palette-visualizer"].mount(root);
check(root.querySelector("[data-stage]").children.length > 0, "visualizer renders a mockup");
const layoutSelect = root.querySelector("[data-layout] select");
setInput(layoutSelect, "dashboard", "change");
check(root.querySelector("[data-stage]").innerHTML.includes("dash"), "visualizer switches layout");

root = freshRoot();
designModule.tools["tailwind-colors"].mount(root);
check(root.querySelectorAll("[data-scale] .step").length === 11, "Tailwind scale has 11 steps");
check(root.querySelector("[data-code]").textContent.includes("brand"), "Tailwind v3 config renders");

root = freshRoot();
designModule.tools["font-pairing"].mount(root);
const pairingBefore = root.querySelector(".pp-eyebrow").textContent;
root.querySelector("[data-shuffle]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.querySelector(".pp-eyebrow").textContent !== pairingBefore, "font pairing shuffle changes the pair");

const imageModule = await import(pathToFileURL(path.join(ROOT, "js/tools/image.mjs")).href);
root = freshRoot();
imageModule.tools["image-resizer"].mount(root);
check(Boolean(root.querySelector("[data-w]")), "resizer mounts dimension fields");

/* ---------- library ---------- */
const libraryUrl = pathToFileURL(path.join(ROOT, "js/library.mjs")).href;
root = freshRoot("libraryRoot");
StudioUI.savePalette(["#112233", "#445566"], "Interaction palette");
await import(`${libraryUrl}?v=1`);
await wait(60);
check(root.textContent.includes("Interaction palette"), "library lists a saved palette");
check(root.textContent.includes("2 colors"), "library shows palette metadata");
localStorage.setItem("palette-studio:favourites:v1", JSON.stringify(["#ABCDEF"]));
await import(`${libraryUrl}?v=2`);
await wait(60);
const favTab = root.querySelector('[data-tab="favourites"]');
favTab.dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.textContent.includes("#ABCDEF"), "library renders favourites");
const backupTab = root.querySelector('[data-tab="backup"]');
backupTab.dispatchEvent(new window.Event("click", { bubbles: true }));
check(Boolean(root.querySelector("[data-backup-export]")), "library backup tab renders");

/* ---------- filter ---------- */
const gridHost = document.createElement("div");
gridHost.innerHTML = `<div data-cat-filters><button data-cat="all">All</button><button data-cat="palette">Palette</button><button data-cat="image">Image</button></div>
  <input data-tool-search />
  <div class="tool-grid"><a class="tool-card reveal" data-cat="palette" data-name="palette generator">Palette</a><a class="tool-card reveal" data-cat="image" data-name="image resizer">Image</a></div>
  <div data-tool-empty hidden></div>`;
document.body.append(gridHost);
const filter = await import(pathToFileURL(path.join(ROOT, "js/tool-filter.mjs")).href);
filter.initToolFilter(gridHost);
gridHost.querySelector('[data-cat="image"]').dispatchEvent(new window.Event("click", { bubbles: true }));
check(gridHost.querySelectorAll(".tool-card:not([hidden])").length === 1, "category filter hides other cards");
check(gridHost.querySelector(".tool-card:not([hidden])").classList.contains("is-in"), "filtered cards are revealed immediately");
setInput(gridHost.querySelector("[data-tool-search]"), "palette");
check(gridHost.querySelectorAll(".tool-card:not([hidden])").length === 0, "search and category filters combine");
check(gridHost.querySelector("[data-tool-empty]").textContent.includes("No tool matches"), "empty state explains a failed search");
setInput(gridHost.querySelector("[data-tool-search]"), "image");
gridHost.querySelector('[data-cat="all"]').dispatchEvent(new window.Event("click", { bubbles: true }));
check(gridHost.querySelectorAll(".tool-card:not([hidden])").length === 1, "clearing the category keeps the search match");

/* ---------- copy feedback ---------- */
const copyBtn = document.createElement("button");
copyBtn.type = "button";
copyBtn.setAttribute("data-copy", "#ABCDEF");
document.body.append(copyBtn);
copyBtn.dispatchEvent(new window.Event("click", { bubbles: true }));
check(copyBtn.classList.contains("is-copied"), "copy buttons animate their confirmation");

/* ---------- library save actions on palette and gradient tools ---------- */
root = freshRoot();
paletteModule.tools["explore-palettes"].mount(root);
localStorage.removeItem("palette-studio:saved:v2");
root.querySelector("[data-save-colors]").dispatchEvent(new window.Event("click", { bubbles: true }));
const savedAfterExplore = JSON.parse(localStorage.getItem("palette-studio:saved:v2") || "[]");
check(savedAfterExplore.length === 1 && savedAfterExplore[0].colors.length >= 2, "explore palette save writes to the library");

root = freshRoot();
paletteModule.tools["color-harmony"].mount(root);
const savedBeforeHarmony = JSON.parse(localStorage.getItem("palette-studio:saved:v2") || "[]").length;
root.querySelector("[data-save-colors]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(JSON.parse(localStorage.getItem("palette-studio:saved:v2") || "[]").length === savedBeforeHarmony + 1, "harmony row saves to the library");

root = freshRoot();
gradientModule.tools["gradient-explorer"].mount(root);
localStorage.removeItem("palette-studio:gradients:v1");
root.querySelector("[data-save]").dispatchEvent(new window.Event("click", { bubbles: true }));
const savedGradients = JSON.parse(localStorage.getItem("palette-studio:gradients:v1") || "[]");
check(savedGradients.length === 1 && savedGradients[0].stops.length === 2, "gradient explorer save stores stops");

root = freshRoot();
a11yModule.tools["contrast-checker"].mount(root);
const savedBeforePair = JSON.parse(localStorage.getItem("palette-studio:saved:v2") || "[]").length;
root.querySelector("[data-save-pair]").dispatchEvent(new window.Event("click", { bubbles: true }));
const savedAfterPair = JSON.parse(localStorage.getItem("palette-studio:saved:v2") || "[]");
check(savedAfterPair.length === savedBeforePair + 1 && savedAfterPair[0].colors.length === 2, "contrast pair saves both colors");

root = freshRoot();
a11yModule.tools["palette-accessibility"].mount(root);
check(root.querySelectorAll("[data-matrix] tbody tr").length >= 3, "palette audit renders a contrast matrix");
root.querySelector("[data-preset]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.querySelectorAll("[data-matrix] tbody tr").length >= 3, "palette audit preset refreshes the matrix");
root.querySelector("[data-fix]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.querySelectorAll("[data-fixes] .swatch-chip").length >= 3, "palette audit renders suggested fixes");

root = freshRoot();
a11yModule.tools["accessible-color-generator"].mount(root);
check(root.querySelectorAll("[data-checks] .pass-item").length === 5, "accessible generator verifies five contrast pairs");
check(root.querySelector("[data-score]").textContent.includes("/5"), "accessible generator reports a pass score");
check(root.querySelectorAll(".pbar").length === 6, "accessible generator shows its palette bars");

root = freshRoot();
a11yModule.tools["color-blindness-simulator"].mount(root);
check(root.querySelectorAll("[data-results] .panel").length === 5, "CVD simulator renders original plus four simulations");

root = freshRoot();
paletteModule.tools["ai-palette-generator"].mount(root);
check(root.querySelectorAll(".pbar").length === 5, "AI palette tool renders the suggested palette");
root.querySelector("[data-run]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(root.querySelectorAll(".pbar").length === 5, "AI palette tool regenerates the palette");

/* ---------- homepage wall shuffle ---------- */
const wallHost = document.createElement("div");
wallHost.innerHTML = `<div class="palette-wall"><div class="wall-col"><div class="wall-chip" style="background:#111111"><span>#111111</span></div></div></div>
  <button type="button" data-wall-shuffle aria-label="Shuffle the hero color wall">Shuffle</button>`;
document.body.append(wallHost);
await import(pathToFileURL(path.join(ROOT, "js/home.mjs")).href);
const wallChip = wallHost.querySelector(".wall-chip");
const beforeWall = wallChip.style.background;
wallHost.querySelector("[data-wall-shuffle]").dispatchEvent(new window.Event("click", { bubbles: true }));
check(wallChip.style.background !== beforeWall, "wall shuffle recolours the hero chips");
check(wallChip.querySelector("span").textContent.startsWith("#"), "wall shuffle keeps a readable hex label");
check(Boolean(document.querySelector(".toast-stack .toast")), "wall shuffle confirms with a toast");

console.log(`\n${assertions} assertions · ${failures.length} failed`);
if (failures.length) {
  failures.forEach((f) => console.error(" - " + f));
  process.exit(1);
}
console.log("All interaction checks passed.");
