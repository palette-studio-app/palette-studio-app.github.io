/* jsdom smoke test: boots every tool module against a real DOM and checks
   the generated static pages. Run with: node scripts/smoke.mjs */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const { JSDOM } = require("/data/user/0/ai.antigem/files/usr/tmp/palette-test/node_modules/jsdom");
const { TOOLS, CATEGORIES, SITE } = await import(pathToFileURL(path.join(ROOT, "js/tool-meta.mjs")).href);

const failures = [];
const checks = [];
const escHtml = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
function check(condition, message) {
  checks.push(message);
  if (!condition) failures.push(message);
}

/* ---------- static pages ---------- */
const home = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
check(home.includes("<title>Palette Studio"), "homepage has a title");
check(home.includes('<meta name="google-site-verification" content="8XhfWcZQ3GC0F6YSnK3W2I08DDoK9tNWwvQeIaf5ntc" />'), "homepage keeps Google Search Console verification");
const googleVerifyFile = path.join(ROOT, "google47e0d65e7e9d935f.html");
check(fs.existsSync(googleVerifyFile), "Google site verification file exists");
check(
  fs.existsSync(googleVerifyFile) && fs.readFileSync(googleVerifyFile, "utf8").trim() === "google-site-verification: google47e0d65e7e9d935f.html",
  "Google site verification file has the expected content",
);
check(home.includes('rel="canonical" href="' + SITE.url + '/"'), "homepage canonical");
check(home.includes("application/ld+json"), "homepage has JSON-LD");
check(home.includes("data-tool-grid"), "homepage has a tool grid");
check(home.includes('data-tool="color-palette-generator"') === false, "homepage is not a tool page");
check((home.match(/class="tool-card/g) || []).length >= 40, "homepage lists at least 40 tools");
const homeIcons = Array.from(home.matchAll(/<svg class=""([^>]*)>/g));
check(homeIcons.length > 0 && homeIcons.every((m) => /width="\d+"/.test(m[1]) && /height="\d+"/.test(m[1])), "homepage icons have explicit dimensions");
const toolsCss = fs.readFileSync(path.join(ROOT, "styles/tools.css"), "utf8");
check(toolsCss.includes(".pill svg"), "format pills constrain icon size");
check(toolsCss.includes(".fmt-pill"), "format pills use a wrapping value layout");
check(toolsCss.includes(".note svg"), "inline note icons stay inline");
const tokensCss = fs.readFileSync(path.join(ROOT, "styles/tokens.css"), "utf8");
check(tokensCss.includes("--line-soft:"), "soft line token is defined");
const toolsIndexJs = fs.readFileSync(path.join(ROOT, "js/tools-index.mjs"), "utf8");
check(/import\s+["']\.\/shell\.mjs["']/.test(toolsIndexJs), "tool index loads the shared shell");
const toolsIndexHtml = fs.readFileSync(path.join(ROOT, "tools/index.html"), "utf8");
check(toolsIndexHtml.includes('/js/tools-index.mjs'), "tool index page loads its module");
const toolFilterJs = fs.readFileSync(path.join(ROOT, "js/tool-filter.mjs"), "utf8");
check(toolFilterJs.includes('classList.add("is-in")'), "tool filter reveals filtered cards");
const siteCss = fs.readFileSync(path.join(ROOT, "styles/site.css"), "utf8");
check((home.match(/<!doctype html>/gi) || []).length === 1, "homepage has exactly one doctype");
check((home.match(/<html\b/gi) || []).length === 1, "homepage has exactly one html root");
check(home.includes("data-wall-shuffle"), "homepage has a keyboard-accessible wall shuffle control");
check((home.match(/class="wall-chip"/g) || []).length === 16, "hero wall renders sixteen chips");
check(!home.includes("/styles/tools.css"), "homepage ships only the CSS it uses");
check(toolsIndexHtml.includes("/styles/tools.css"), "tool index loads the workspace stylesheet");
check(home.includes('style="--i:'), "homepage tool cards stagger their reveal");
check(home.includes('data-motion="lite"') || home.includes('setAttribute("data-motion","lite")'), "pages boot the low-power/reduced-motion variant");
check(home.indexOf("setAttribute(\"data-theme\"") < home.indexOf("/styles/tokens.css"), "stored theme is applied before stylesheets paint");
check(tokensCss.includes('html[data-theme="dark"]'), "dark theme tokens are defined");
check(siteCss.includes("prefers-reduced-motion"), "shared CSS honours reduced motion");
check(siteCss.includes("safe-area-inset"), "layout respects safe-area insets");
check(siteCss.includes("@container"), "shared CSS ships a container query");
check(!/@import\s+url\(\s*["']?https?:/.test(siteCss + tokensCss + toolsCss), "no remote font imports");
for (const file of ["index.html", "tools/index.html", "library/index.html", "404.html"]) {
  const html = fs.readFileSync(path.join(ROOT, file), "utf8");
  check((html.match(/<!doctype html>/gi) || []).length === 1, `${file}: exactly one doctype`);
  check((html.match(/<html\b/gi) || []).length === 1, `${file}: exactly one html root`);
  check(html.includes('name="viewport"'), `${file}: viewport meta`);
}

for (const tool of TOOLS) {
  const file = path.join(ROOT, "tools", tool.slug, "index.html");
  check(fs.existsSync(file), `${tool.slug}: page exists`);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, "utf8");
  check(html.includes(`<h1>${escHtml(tool.name)}</h1>`), `${tool.slug}: H1`);
  check((html.match(/<!doctype html>/gi) || []).length === 1, `${tool.slug}: exactly one doctype`);
  check(html.includes(`<title>${escHtml(tool.title)}</title>`), `${tool.slug}: title`);
  check(html.includes(`rel="canonical" href="${SITE.url}/tools/${tool.slug}/"`), `${tool.slug}: canonical`);
  check(html.includes('id="toolRoot"'), `${tool.slug}: mount root`);
  check(html.includes("/js/tool-page.mjs"), `${tool.slug}: loader script`);
  check(html.includes("application/ld+json"), `${tool.slug}: structured data`);
  check(html.includes("FAQPage"), `${tool.slug}: FAQ structured data`);
  check(html.indexOf("/color.js") < html.indexOf("/js/studio-core.js"), `${tool.slug}: engine script order`);
  check(html.includes(tool.features[0].title), `${tool.slug}: static feature copy`);
  const pageIcons = Array.from(html.matchAll(/<svg class=""([^>]*)>/g));
  check(pageIcons.every((m) => /width="\d+"/.test(m[1]) && /height="\d+"/.test(m[1])), `${tool.slug}: page icons have explicit dimensions`);
}

check(fs.existsSync(path.join(ROOT, "tools/index.html")), "tool index exists");
check(fs.existsSync(path.join(ROOT, "library/index.html")), "library exists");
check(fs.existsSync(path.join(ROOT, "404.html")), "404 exists");
check(fs.existsSync(path.join(ROOT, "sitemap.xml")), "sitemap exists");
check(fs.existsSync(path.join(ROOT, "robots.txt")), "robots exists");
check(fs.existsSync(path.join(ROOT, "site.webmanifest")), "manifest exists");
check(fs.existsSync(path.join(ROOT, "sw.js")), "service worker exists");
const swSource = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
check(swSource.includes("networkFirst"), "service worker refreshes code network-first");
check(swSource.includes('cache: "no-cache"'), "service worker revalidates scripts and pages");
const pwaSource = fs.readFileSync(path.join(ROOT, "js/pwa.js"), "utf8");
check(pwaSource.includes("controllerchange"), "PWA reloads once after a worker update");
check(fs.existsSync(path.join(ROOT, "icons/icon-512.png")), "icon 512 exists");
check(fs.existsSync(path.join(ROOT, "og-image.png")), "og image exists");
const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
check(TOOLS.every((t) => sitemap.includes(`/tools/${t.slug}/`)), "sitemap lists every tool");

/* ---------- boot tools in jsdom ---------- */
const dom = new JSDOM(`<!doctype html><html lang="en"><head><title>test</title></head><body><div id="toolRoot"></div></body></html>`, {
  url: "https://palette-studio-app.github.io/tools/color-palette-generator/",
  runScripts: "outside-only",
  pretendToBeVisual: true,
});
const { window } = dom;
const { document } = window;

/* canvas is not implemented by jsdom; provide a deterministic stub. */
const gradientStub = { addColorStop() {} };
const ctxStub = {
  canvas: null,
  clearRect() {}, fillRect() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
  arc() {}, arcTo() {}, stroke() {}, fill() {}, save() {}, restore() {}, clip() {}, drawImage() {},
  putImageData() {}, set filter(v) {}, get filter() { return "none"; },
  createLinearGradient() { return gradientStub; },
  createRadialGradient() { return gradientStub; },
  createPattern() { return null; },
  getImageData(x, y, w, h) { return { data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }; },
  measureText() { return { width: 0 }; },
  set fillStyle(v) {}, get fillStyle() { return "#000"; },
  set strokeStyle(v) {}, get strokeStyle() { return "#000"; },
  set lineWidth(v) {}, get lineWidth() { return 1; },
  set font(v) {}, get font() { return "16px sans-serif"; },
  set imageSmoothingEnabled(v) {}, get imageSmoothingEnabled() { return true; },
  set imageSmoothingQuality(v) {}, get imageSmoothingQuality() { return "low"; },
};
window.HTMLCanvasElement.prototype.getContext = function () { return ctxStub; };
window.HTMLCanvasElement.prototype.toDataURL = function () { return "data:image/png;base64,"; };
window.HTMLCanvasElement.prototype.toBlob = function (cb) { setTimeout(() => cb(new window.Blob(["x"], { type: "image/png" })), 0); };
window.URL.createObjectURL = () => "blob:mock";
window.URL.revokeObjectURL = () => {};
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
window.scrollTo = () => {};
window.prompt = () => null;
window.confirm = () => true;
window.alert = () => {};

function setGlobal(key, value) {
  try {
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true });
  } catch {
    globalThis[key] = value;
  }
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
check(Boolean(window.ColorMath), "ColorMath loaded");
check(Boolean(window.Palette), "Palette loaded");
check(Boolean(window.StudioData), "StudioData loaded");
check(Boolean(window.Studio), "Studio core loaded");

const errors = [];
window.addEventListener("error", (e) => errors.push(e.message || String(e.error)));
window.addEventListener("unhandledrejection", (e) => errors.push(String(e.reason)));

const loaderUrl = pathToFileURL(path.join(ROOT, "js/tool-page.mjs")).href;
let id = 0;
for (const tool of TOOLS) {
  document.body.dataset.tool = tool.slug;
  document.documentElement.removeAttribute("data-tool-ready");
  const holder = document.createElement("div");
  holder.id = "toolRoot";
  const old = document.getElementById("toolRoot");
  if (old) old.replaceWith(holder);
  const startErrors = errors.length;
  try {
    await import(`${loaderUrl}?slug=${tool.slug}&i=${id++}`);
    await new Promise((resolve) => setTimeout(resolve, 180));
  } catch (err) {
    failures.push(`${tool.slug}: threw during boot — ${err && err.message ? err.message : err}`);
  }
  const mounted = holder.children.length > 0;
  const ready = document.documentElement.getAttribute("data-tool-ready") === "true";
  check(mounted && ready, `${tool.slug}: mounted without an error state`);
  const fatal = holder.textContent.includes("This workspace could not start.");
  check(!fatal, `${tool.slug}: no fatal error panel`);
  check(!holder.textContent.includes("undefined"), `${tool.slug}: no undefined leaked into the UI`);
  const unnamedButtons = Array.from(holder.querySelectorAll("button")).filter((b) => {
    const name = b.textContent.trim() || b.getAttribute("aria-label") || b.getAttribute("title");
    return !name;
  });
  check(unnamedButtons.length === 0, `${tool.slug}: every button has an accessible name`);
  const unnamedFields = Array.from(holder.querySelectorAll("input:not([type=hidden]), select, textarea")).filter((el) => {
    if (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.getAttribute("title")) return false;
    if (el.labels && el.labels.length) return false;
    if (el.closest("label")) return false;
    return true;
  });
  check(unnamedFields.length === 0, `${tool.slug}: every form field has a label — ${unnamedFields.map((el) => el.outerHTML.slice(0, 100)).join(" | ")}`);
  const unsizedSvgs = Array.from(holder.querySelectorAll("svg")).filter((s) => !s.getAttribute("width") || !s.getAttribute("height"));
  check(unsizedSvgs.length === 0, `${tool.slug}: every inline icon has explicit dimensions — ${unsizedSvgs.length} unsized`);
  if (errors.length > startErrors) {
    failures.push(`${tool.slug}: runtime errors — ${errors.slice(startErrors).join(" | ")}`);
  }
}

/* ---------- report ---------- */
console.log(`\n${checks.length} assertions · ${failures.length} failed`);
if (failures.length) {
  console.error("\nFAILURES");
  failures.forEach((f) => console.error(" - " + f));
  process.exit(1);
}
console.log("All smoke checks passed.");
