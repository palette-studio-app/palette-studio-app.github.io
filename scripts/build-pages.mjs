/* Static site generator for Palette Studio.
   Builds the homepage, /tools/ index, 40 tool pages, library shell,
   sitemap, robots, manifest, service worker and PWA icons. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { SITE, CATEGORIES, TOOLS, TOOL_BY_SLUG, relatedTools } from "../js/tool-meta.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUILD_TIME = new Date().toISOString();
const TODAY = BUILD_TIME.slice(0, 10);

/* ---------- static data from the browser data file ---------- */
const dataContext = { Math, console };
vm.createContext(dataContext);
vm.runInContext(fs.readFileSync(path.join(ROOT, "js/data.js"), "utf8"), dataContext);
const D = dataContext.StudioData;

/* ---------- icons (reuse the shell icon set) ---------- */
const shellSource = fs.readFileSync(path.join(ROOT, "js/shell.mjs"), "utf8");
const iconBlock = shellSource.match(/const ICONS = \{([\s\S]*?)\n\};/)[1];
const ICONS = vm.runInNewContext("({" + iconBlock + "})");
function icon(name, cls = "") {
  const body = ICONS[name] || ICONS.circle;
  return `<svg class="${cls}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

const esc = (value) => String(value == null ? "" : value)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const LOGO_MARK = `<svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true">
  <rect x="2" y="2" width="13" height="13" rx="3.4" fill="#4F46E5"/>
  <rect x="17" y="2" width="13" height="13" rx="3.4" fill="#F59E0B"/>
  <rect x="2" y="17" width="13" height="13" rx="3.4" fill="#10B981"/>
  <rect x="17" y="17" width="13" height="13" rx="3.4" fill="#EC4899"/>
</svg>`;

const NAV = [
  ["/tools/", "All tools"],
  ["/tools/explore-palettes/", "Explore"],
  ["/tools/contrast-checker/", "Accessibility"],
  ["/library/", "Library"],
  ["/studio/", "Studio"],
];

const MENU_LINKS = [
  ["/tools/", "All 40 tools", "The complete directory"],
  ["/tools/explore-palettes/", "Explore palettes", "Curated colour sets"],
  ["/tools/color-palette-generator/", "Palette generator", "Start from one colour"],
  ["/tools/gradient-generator/", "Gradient studio", "Build CSS gradients"],
  ["/tools/contrast-checker/", "Accessibility", "Contrast that holds up"],
  ["/library/", "Your library", "Saved on this device"],
];

function header(active = "") {
  return `<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header" data-header>
  <div class="wrap wrap-wide header-inner">
    <a class="logo" href="/" aria-label="Palette Studio home">
      ${LOGO_MARK}
      <span>Palette Studio<small>Colour tools</small></span>
    </a>
    <nav class="nav" aria-label="Primary">
      ${NAV.map(([href, label]) => `<a href="${href}"${active === href ? ' aria-current="page"' : ""}>${label}</a>`).join("")}
    </nav>
    <div class="header-tools">
      <button class="search-trigger" type="button" data-search-open aria-label="Search all 40 tools">
        ${icon("search")}<span>Search tools</span><kbd>Ctrl K</kbd>
      </button>
      <button class="icon-btn" type="button" data-theme-toggle aria-label="Toggle theme">${icon("moon")}</button>
    </div>
  </div>
</header>
<button class="menu-orb" type="button" data-menu-open aria-expanded="false" aria-controls="siteMenu" aria-label="Open the site menu">${icon("menu")}</button>
<div class="site-menu" id="siteMenu" hidden>
  <div class="site-menu-scrim" data-menu-close></div>
  <div class="site-menu-panel" role="dialog" aria-modal="true" aria-labelledby="siteMenuTitle">
    <div class="wrap wrap-wide site-menu-head">
      <a class="logo" href="/" id="siteMenuTitle" aria-label="Palette Studio home">${LOGO_MARK}<span>Palette Studio<small>Colour tools</small></span></a>
      <button class="menu-close" type="button" data-menu-close>Close ${icon("x")}</button>
    </div>
    <nav class="wrap wrap-wide site-menu-links" aria-label="Full site menu">
      ${MENU_LINKS.map(([href, label, note], i) => `<a href="${href}"><small>0${i + 1}</small><span>${label}</span><span class="sr-only">— ${note}</span></a>`).join("")}
    </nav>
    <div class="wrap wrap-wide site-menu-foot">
      <div>
        <div class="menu-cats" aria-label="Tool categories">
          ${CATEGORIES.map((c) => `<a href="/tools/#${c.id}">${c.name}</a>`).join("")}
        </div>
        <p class="menu-note">Forty free, private colour tools. No account, no uploads, no tracking — everything runs in your browser.</p>
      </div>
      <div class="inline">
        <button class="btn btn-sm" type="button" data-search-open>${icon("search")} Search tools</button>
        <button class="btn btn-sm" type="button" data-theme-toggle>${icon("moon")} Theme</button>
      </div>
    </div>
  </div>
</div>`;
}

function footer() {
  return `<footer class="site-footer" id="footer">
  <div class="wrap wrap-wide">
    <div class="footer-top">
      <div>
        <a class="footer-wordmark" href="/">Palette <em>Studio</em></a>
        <div class="footer-swatches" aria-hidden="true">
          <i style="background:var(--accent)"></i>
          <i style="background:var(--accent-3)"></i>
          <i style="background:var(--accent-2)"></i>
          <i style="background:var(--accent-4)"></i>
          <i style="background:var(--accent-5)"></i>
        </div>
      </div>
      <p class="footer-tag">${esc(SITE.tagline)}. A quiet, independent studio for colour — free, private and built for the browser.</p>
    </div>
    <div class="footer-grid">
      <div class="footer-col">
        <h3>Popular tools</h3>
        <a href="/tools/color-palette-generator/">Palette generator</a>
        <a href="/tools/color-picker/">Color picker</a>
        <a href="/tools/gradient-generator/">Gradient generator</a>
        <a href="/tools/contrast-checker/">Contrast checker</a>
        <a href="/tools/image-palette/">Image palette</a>
        <a href="/tools/palette-visualizer/">Palette visualizer</a>
      </div>
      <div class="footer-col">
        <h3>Categories</h3>
        ${CATEGORIES.map((c) => `<a href="/tools/#${c.id}">${c.name}</a>`).join("")}
      </div>
      <div class="footer-col">
        <h3>Studio</h3>
        <a href="/library/">Your library</a>
        <a href="/studio/">Classic studio</a>
        <a href="/sitemap.xml">Sitemap</a>
        <a href="https://github.com/palette-studio-app" rel="noopener" target="_blank">GitHub ${icon("arrow-up-right")}</a>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© <span data-year>2026</span> Palette Studio. Built in the open.</span>
      <span>No accounts. No uploads. No tracking.</span>
    </div>
  </div>
</footer>`;
}

const CLASSIC_SCRIPTS = `<script src="/color.js"></script>
<script src="/palette.js"></script>
<script src="/js/data.js"></script>
<script src="/js/studio-core.js"></script>`;

const PWA = `<link rel="manifest" href="/site.webmanifest" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
<meta name="theme-color" content="#f7f5f0" />
<script src="/js/pwa.js" defer></script>`;

/* Runs before the stylesheets paint so a stored dark theme never flashes
   light, and so low-power / reduced-motion devices get the calm variant. */
const EARLY_BOOT = `<script>(function(){try{var d=document.documentElement;d.classList.add("js");var t=localStorage.getItem("palette-studio:theme");if(t!=="light"&&t!=="dark"&&t!=="system")t="system";d.setAttribute("data-theme",t);var m=document.querySelector('meta[name="theme-color"]');if(m&&(t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)))m.setAttribute("content","#0b0d11");var c=navigator.connection||{};if(matchMedia("(prefers-reduced-motion: reduce)").matches||c.saveData||(navigator.deviceMemory&&navigator.deviceMemory<=2))d.setAttribute("data-motion","lite")}catch(e){}})();</script>`;

const GOOGLE_SITE_VERIFICATION = "8XhfWcZQ3GC0F6YSnK3W2I08DDoK9tNWwvQeIaf5ntc";

function head({ title, description, canonical, image = "/og-image.png", extra = "", toolStyles = true, verifyGoogle = false }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<link rel="canonical" href="${canonical}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Palette Studio" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:url" content="${canonical}" />
<meta property="og:image" content="${SITE.url}${image}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${SITE.url}${image}" />
${verifyGoogle ? `<meta name="google-site-verification" content="${GOOGLE_SITE_VERIFICATION}" />` : ""}
${PWA}
${EARLY_BOOT}
<link rel="stylesheet" href="/styles/tokens.css" />
<link rel="stylesheet" href="/styles/site.css" />
${toolStyles ? '<link rel="stylesheet" href="/styles/tools.css" />' : ""}
${extra}
</head>`;
}

function toolCard(t, extraClass = "", index = null, art = null) {
  const stagger = index == null ? "" : ` style="--i:${Math.min(index, 12)}"`;
  return `<a class="tool-card ${extraClass}"${stagger} href="/tools/${t.slug}/" data-cat="${t.category}" data-name="${esc((t.name + " " + t.description + " " + t.keywords.join(" ")).toLowerCase())}">
    <span class="tile">${icon(t.icon)}</span>
    ${art ? `<span class="card-art" aria-hidden="true">${art.map((c) => `<i style="background:${c}"></i>`).join("")}</span>` : ""}
    <h3>${esc(t.name)}</h3>
    <p>${esc(t.description.split(".")[0])}.</p>
    <span class="card-arrow">${icon("arrow-up-right")}</span>
  </a>`;
}

function paletteCard(p, index) {
  return `<a class="pal-card" href="/tools/color-palette-generator/#palette=${p.colors.map((c) => c.slice(1)).join("-")}" aria-label="Open the ${esc(p.name)} palette in the generator">
    <span class="bars">${p.colors.map((c) => `<i style="background:${c}"></i>`).join("")}</span>
    <span class="meta"><strong>${esc(p.name)}</strong><span>${esc(p.mood)}</span></span>
  </a>`;
}

function gradientCard(g) {
  const css = `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})`;
  return `<div class="grad-card">
    <span class="grad" style="background:${css}"></span>
    <span class="meta"><strong>${esc(g.name)}</strong>
      <span><button type="button" data-copy="background: ${css};">Copy CSS</button>
      <button type="button" data-gradient-open="${esc(g.from.slice(1))}-${esc(g.to.slice(1))}-${g.angle}">Open</button></span>
    </span>
  </div>`;
}

const HOME_FAQ = [
  ["What is Palette Studio?", "Palette Studio is a free collection of 40 color tools for designers and developers: palette generation, color conversion, gradients, image utilities, contrast checking, font pairing and developer exports."],
  ["Do I need an account?", "No. There is no sign-up, no email and no paid plan. Saved palettes live in your browser's local storage, so they belong to your device."],
  ["Are my images uploaded anywhere?", "No. Images are decoded with the browser File API and processed on a canvas on your device. Nothing is transmitted to a server."],
  ["Is the AI palette generator a real generative model?", "No. It is a transparent, offline rule-based engine that maps your words to hue families, moods and harmony rules. It is labelled rule-based wherever it appears."],
  ["Can I use the palettes commercially?", "Yes. Colors and color values are not copyrightable, and every palette on the site is free for personal and commercial work."],
  ["Does the site work offline?", "Yes, after the first visit. It is an installable progressive web app, and the service worker caches the interface and tools for offline use."],
];

const HOME_SEO = `Palette Studio is a complete, browser-based color platform. Start with the <a href="/tools/color-palette-generator/">color palette generator</a> to build a 2–10 color set with harmony rules, locking and mood presets. Study a single color in the <a href="/tools/color-converter/">color converter</a>, which understands HEX, RGB, HSL, HSV, CMYK, LAB, LCH, OKLAB, OKLCH, XYZ and HWB. Check readability with the <a href="/tools/contrast-checker/">WCAG contrast checker</a>, then see the palette in context in the <a href="/tools/palette-visualizer/">palette visualizer</a>. When the set is ready, export CSS, SCSS, JSON, Tailwind, Android, Flutter or SwiftUI, or download a PNG, SVG, PDF or Adobe ASE swatch file.`;

const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;

/* ---------- homepage helpers ---------- */
const CATEGORY_LABEL = {
  palette: "Palettes",
  color: "Colour & analysis",
  gradient: "Gradients",
  image: "Image & graphics",
  a11y: "Accessibility",
  design: "Design & code",
};

function inkFor(hex) {
  const raw = hex.replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  const channel = (offset) => {
    const value = parseInt(full.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  return luminance > 0.42 ? "#141312" : "#f4efe4";
}

function featuredToolCard(t, { large = false, index = 0, visual = "", note = "", swatches = [] } = {}) {
  const category = CATEGORIES.find((c) => c.id === t.category);
  return `<a class="feature-tool${large ? " feature-tool-lg" : ""} reveal" style="--i:${index}" href="/tools/${t.slug}/">
    <span class="ft-index">${String(index + 1).padStart(2, "0")}</span>
    <span class="ft-top">${icon(t.icon)} ${esc(CATEGORY_LABEL[t.category] || category?.name || "Tool")}</span>
    ${visual}
    ${note ? `<span class="ft-note">${note}</span>` : ""}
    <span class="ft-body">
      <h3>${esc(t.name)}</h3>
      <p>${esc(t.description.split(".")[0])}.</p>
      <span class="ft-link">Open tool ${icon("arrow-up-right")}</span>
      ${swatches.length ? `<span class="ft-swatches" aria-hidden="true">${swatches.map((c) => `<i style="background:${c}"></i>`).join("")}</span>` : ""}
    </span>
  </a>`;
}

function collectionCard(c, index, count) {
  const tints = {
    palette: "var(--card-peach)",
    color: "var(--card-lilac)",
    gradient: "var(--card-sky)",
    image: "var(--card-mint)",
    a11y: "var(--card-rose)",
    design: "var(--card-butter)",
  };
  return `<a class="collection reveal" style="--tint:${tints[c.id]};--i:${index}" href="/tools/#${c.id}">
    <span class="collection-num">${String(index + 1).padStart(2, "0")} — ${esc(c.name)}</span>
    <span>
      <h3>${esc(CATEGORY_LABEL[c.id] || c.name)}</h3>
      <p>${esc(c.blurb)}</p>
    </span>
    <span class="collection-foot">
      <span class="collection-count">${count} tool${count === 1 ? "" : "s"}</span>
      <span class="collection-arrow">${icon("arrow-up-right")}</span>
    </span>
  </a>`;
}

/* ---------- homepage ---------- */
function clockFace(variant = "") {
  return `<div class="hero-clock${variant ? " " + variant : ""}" data-clock role="group" aria-label="Studio clock: local time, date and time zone">
            <div class="hero-clock-inner" aria-live="off">
              <span class="hero-clock-label" aria-hidden="true">Studio time</span>
              <time class="hero-clock-time" data-clock-time>--:--:--</time>
              <span class="hero-clock-date" data-clock-date>Local date</span>
              <span class="hero-clock-zone" data-clock-zone>Time zone</span>
              <span class="hero-clock-offset" data-clock-offset>UTC</span>
            </div>
          </div>`;
}

function buildHome() {
  const wallPalettes = D.PALETTES.slice(0, 6);
  const wallColors = [];
  wallPalettes.forEach((p) => p.colors.slice(0, 3).forEach((c) => wallColors.push(c)));
  const columns = [[], [], [], []];
  wallColors.slice(0, 16).forEach((c, i) => columns[i % 4].push(c));

  const featured = ["color-palette-generator", "gradient-generator", "image-palette", "contrast-checker"]
    .map((slug) => TOOL_BY_SLUG[slug]).filter(Boolean);
  const gallery = D.PALETTES.slice(20, 24);
  const gradients = D.GRADIENTS.slice(4, 6);
  const categories = CATEGORIES;
  const paletteByName = (name, fallback) => D.PALETTES.find((p) => p.name === name) || D.PALETTES[fallback];
  const labSets = [
    { label: "Sunlit", note: "Warm, tactile, close to skin", palette: paletteByName("Peach Sorbet", 1) },
    { label: "Coastline", note: "Cool air and mineral greys", palette: paletteByName("Coastal Calm", 0) },
    { label: "Electric", note: "High-chroma after dark", palette: paletteByName("Berry Studio", 4) },
    { label: "Soft focus", note: "Quiet, powdery, optimistic", palette: paletteByName("Mint Condition", 14) },
  ];
  const firstLab = labSets[0].palette;
  const featuredBars = (colors) => `<span class="ft-visual" aria-hidden="true"><span class="bars">${colors.map((c) => `<i style="background:${c}"></i>`).join("")}</span></span>`;
  const firstGradient = D.GRADIENTS[0];
  const gradientVisual = `<span class="ft-visual is-compact" aria-hidden="true" style="background:linear-gradient(${firstGradient.angle}deg, ${firstGradient.from}, ${firstGradient.to})"></span>`;
  const contrastVisual = featuredBars(["#151412", "#3d3a35", "#fbf9f3", "#c2401d", "#f0b429"]);

  const tickerWords = ["Palettes", "Gradients", "Contrast", "Colour names", "Image colour", "Tokens", "Harmony", "Accessibility"];
  const tickerRun = tickerWords.map((word) => `<span>${word} <i>✳</i></span>`).join("");

  const body = `${head({
    title: "Palette Studio — 40 Free Color Tools for Designers & Developers",
    description: SITE.description,
    canonical: SITE.url + "/",
    toolStyles: false,
    verifyGoogle: true,
    extra: '<link rel="stylesheet" href="/styles/editorial.css" />',
  })}
<body>
${header("/")}
<main id="main">
  <section class="hero-editorial" aria-labelledby="heroTitle">
    <div class="hero-ambient" aria-hidden="true">
      <span class="amb amb-a" data-parallax="0.035"></span>
      <span class="amb amb-b" data-parallax="0.05"></span>
      <span class="amb amb-c" data-parallax="0.025"></span>
      <span class="amb amb-d" data-parallax="0.045"></span>
    </div>
    <div class="wrap wrap-wide">
      <div class="hero-editorial-grid">
        <div class="hero-copy">
          <p class="hero-kicker"><span class="dot"></span> Independent colour studio <span class="rule"></span> <span class="kicker-tail">40 tools</span></p>
          <h1 class="hero-title" id="heroTitle" aria-label="Colour beyond imagination.">
            <span class="hero-line"><span class="hero-word">Colour</span></span>
            <span class="hero-line"><span class="hero-word"><em>beyond</em></span></span>
            <span class="hero-line"><span class="hero-word">imagination.</span></span>
          </h1>
          <p class="lede">A free, private studio for palettes, gradients, contrast and every colour in between. Forty real workspaces — no account, no uploads, no noise.</p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" data-magnetic href="/tools/color-palette-generator/">${icon("palette")} Start a palette</a>
            <a class="btn btn-lg" data-magnetic href="#tools">${icon("arrow-right")} Explore 40 tools</a>
          </div>
          <div class="hero-meta">
            <span>${icon("check-circle")} Free forever</span>
            <span>${icon("shield")} Private by design</span>
            <span>${icon("zap")} Works offline</span>
          </div>
        </div>
        ${clockFace("hero-clock-top")}
        <div class="hero-art" data-parallax="0.055">
          <span class="hero-disc" aria-hidden="true"></span>
          <span class="hero-slab slab-a" aria-hidden="true"></span>
          <span class="hero-slab slab-b" aria-hidden="true"></span>
          <span class="hero-slab slab-c" aria-hidden="true"></span>
          <div class="palette-wall" aria-hidden="true">
            ${columns.map((col) => `<div class="wall-col">${col.map((c) => `<div class="wall-chip" style="background:${c}"><span>${c.toUpperCase()}</span></div>`).join("")}</div>`).join("")}
          </div>
          <div class="hero-caption"><span>01</span><strong>${esc(wallPalettes[0].name)}</strong><span>Palette no. 001</span></div>
          <button class="wall-shuffle" type="button" data-wall-shuffle aria-label="Shuffle the hero colour wall">${icon("shuffle")} Shuffle colours</button>
        </div>
      </div>
    </div>
    <a class="hero-scroll" href="#featured" aria-label="Scroll to featured tools"><span></span>Scroll</a>
  </section>

  <div class="stat-strip" aria-label="Palette Studio at a glance">
    <div class="wrap wrap-wide stat-grid">
      <div class="stat"><strong>40</strong><span>Focused tools</span></div>
      <div class="stat"><strong>12</strong><span>Colour models</span></div>
      <div class="stat"><strong>0</strong><span>Uploads to servers</span></div>
      <div class="stat"><strong>100%</strong><span>Browser-based</span></div>
    </div>
  </div>

  <div class="ticker" aria-hidden="true"><div class="ticker-track">${tickerRun}${tickerRun}</div></div>

  <section class="section editorial-section" id="featured">
    <div class="wrap wrap-wide">
      <div class="editorial-head reveal">
        <div>
          <span class="kicker">01 — Featured tools</span>
          <h2 class="display">Small tools.<br><em>Serious colour.</em></h2>
        </div>
        <p>Four ways into the studio: build a palette, bend a gradient, pull colour from a photograph, then check that every pair holds up.</p>
      </div>
      <div class="featured-grid">
        ${featuredToolCard(featured[0], { large: true, index: 0, visual: featuredBars(wallPalettes[0].colors), note: "Colour is a language. Learn to speak it." })}
        ${featuredToolCard(featured[1], { index: 1, visual: gradientVisual, swatches: [firstGradient.from, firstGradient.to] })}
        ${featuredToolCard(featured[2], { index: 2, visual: featuredBars(gallery[0].colors), swatches: gallery[0].colors.slice(0, 4) })}
        ${featuredToolCard(featured[3], { index: 3, visual: contrastVisual, swatches: ["#151412", "#fbf9f3", "#c2401d"] })}
      </div>
    </div>
  </section>

  <section class="section editorial-section collections">
    <div class="wrap wrap-wide">
      <div class="editorial-head reveal">
        <div>
          <span class="kicker">02 — Collections</span>
          <h2 class="display">Six ways to<br><em>think in colour.</em></h2>
        </div>
        <p>Every tool belongs to a clear job. Browse a collection, then open the exact workspace you need without hunting through a menu.</p>
      </div>
      <div class="collections-grid">
        ${categories.map((c, i) => collectionCard(c, i, TOOLS.filter((t) => t.category === c.id).length)).join("")}
      </div>
    </div>
  </section>

  <section class="section editorial-section lab" id="lab">
    <div class="wrap wrap-wide">
      <div class="lab-grid">
        <div class="lab-copy reveal">
          <span class="kicker">03 — Colour lab</span>
          <h2 class="display">A palette is a<br><em>temperament.</em></h2>
          <p>Choose a mood and watch the room change. Each set is a real, hand-tuned palette from the studio. Copy the hex values, or send the whole palette into the generator.</p>
          <div class="lab-controls" role="group" aria-label="Choose a palette mood">
            ${labSets.map((s, i) => `<button class="lab-btn${i === 0 ? " is-active" : ""}" type="button" data-lab data-colors="${s.palette.colors.join(",")}" data-name="${esc(s.palette.name)}" data-note="${esc(s.note)}" aria-pressed="${i === 0}"><i style="--sw:${s.palette.colors[1]}"></i>${esc(s.label)}</button>`).join("")}
          </div>
          <div class="lab-actions">
            <a class="btn" data-lab-open href="/tools/color-palette-generator/#palette=${firstLab.colors.map((c) => c.slice(1)).join("-")}">Open this palette ${icon("arrow-up-right")}</a>
            <span class="lab-note"><span data-lab-count>${firstLab.colors.length} colours</span> · <span data-lab-caption>${esc(firstLab.name)}</span></span>
          </div>
        </div>
        <div class="lab-stage reveal" data-lab-stage style="--c1:${firstLab.colors[0]};--c2:${firstLab.colors[1]};--c3:${firstLab.colors[2]};--c4:${firstLab.colors[3]};--c5:${firstLab.colors[4] || firstLab.colors[0]};--lab-ink:${inkFor(firstLab.colors[0])}">
          <span class="lab-word" aria-hidden="true">Colour<br>study</span>
          <div class="lab-meta"><span data-lab-mood>${esc(labSets[0].label)}</span><span data-lab-name>${esc(firstLab.name)}</span></div>
          <div class="lab-chips" data-lab-chips>${firstLab.colors.map((c) => `<code>${c.toUpperCase()}</code>`).join("")}</div>
          <div class="lab-stack" aria-hidden="true">${firstLab.colors.map((c) => `<span style="--c:${c}"></span>`).join("")}</div>
        </div>
      </div>
    </div>
  </section>

  <section class="section editorial-section inspiration" id="inspiration">
    <div class="wrap wrap-wide">
      <div class="editorial-head reveal">
        <div>
          <span class="kicker">04 — Inspiration</span>
          <h2 class="display">Colour,<br><em>arranged.</em></h2>
        </div>
        <p>Curated palettes and gradients that already work together. Open any set in the generator, or copy a background straight into your CSS.</p>
      </div>
      <div class="inspiration-split">
        <div class="inspiration-block reveal">
          <div class="inspiration-label"><h3>Palettes</h3><a href="/tools/explore-palettes/">All palettes ${icon("arrow-right")}</a></div>
          <div class="mosaic">${gallery.map(paletteCard).join("")}</div>
        </div>
        <div class="inspiration-block reveal">
          <div class="inspiration-label"><h3>Gradients</h3><a href="/tools/gradient-explorer/">All gradients ${icon("arrow-right")}</a></div>
          <div class="gallery">${gradients.map(gradientCard).join("")}</div>
        </div>
      </div>
    </div>
  </section>

  <section class="section editorial-section directory" id="tools">
    <div class="wrap wrap-wide">
      <div class="editorial-head reveal">
        <div>
          <span class="kicker">05 — Directory</span>
          <h2 class="display">The complete<br><em>directory.</em></h2>
        </div>
        <p>Forty working tools, six collections. Filter by category or search for the job — every card opens a real workspace, not a demo.</p>
      </div>
      <div class="directory-shell">
        <div class="directory-meta">
          <span class="directory-count">40 tools · 6 collections · 0 accounts</span>
          <a class="btn btn-sm" href="/tools/">Open the index ${icon("arrow-up-right")}</a>
        </div>
        <div class="home-tool-controls">
          <div class="tool-filters" data-cat-filters role="group" aria-label="Filter tools by category">
            <button class="chip is-active" type="button" data-cat="all" aria-pressed="true">All 40</button>
            ${categories.map((c) => `<button class="chip" type="button" data-cat="${c.id}" aria-pressed="false">${esc(CATEGORY_LABEL[c.id] || c.name)}</button>`).join("")}
          </div>
          <label class="tool-search-field">${icon("search")}<input type="search" placeholder="Search 40 tools…" data-tool-search aria-label="Search tools on this page" /></label>
        </div>
        <div class="tool-grid" data-tool-grid>
          ${TOOLS.map((t, i) => toolCard(t, "reveal", i, i === 0 ? D.PALETTES[0].colors : null)).join("")}
        </div>
        <div class="empty-state" data-tool-empty hidden>No tool matches that search. Try “gradient”, “contrast” or “image”.</div>
      </div>
    </div>
  </section>

  <section class="section editorial-section manifesto" id="studio">
    <div class="wrap wrap-wide">
      <div class="manifesto-grid">
        <div class="reveal">
          <span class="kicker">06 — The studio</span>
          <p class="manifesto-statement" style="margin-top:16px">Colour should be <em>free</em>, private and a little <em>playful.</em></p>
          <div class="manifesto-stats">
            <div class="manifesto-stat"><strong>40</strong><span>Working tools</span></div>
            <div class="manifesto-stat"><strong>12</strong><span>Colour models</span></div>
            <div class="manifesto-stat"><strong>100%</strong><span>On your device</span></div>
            <div class="manifesto-stat"><strong>0</strong><span>Accounts or ads</span></div>
          </div>
        </div>
        <div class="manifesto-copy reveal">
          <p>${HOME_SEO}</p>
          <p>Palette Studio is deliberately made of small, focused pages rather than one overloaded app. Each tool has its own URL, its own explanation and its own export path, so you can bookmark the exact workflow you use. The <a href="/library/">library</a> keeps saved palettes, gradients and recent tools on your device, with JSON backup and restore when you change browsers.</p>
          <p>All colour maths is implemented in plain JavaScript: sRGB conversion, CIELAB, OKLab, OKLCH, WCAG relative luminance and Machado colour-vision matrices. The source is public and the site ships without a backend, a framework runtime or third-party analytics.</p>
        </div>
      </div>
    </div>
  </section>

  <section class="section editorial-section questions" id="questions">
    <div class="wrap wrap-wide">
      <div class="questions-grid">
        <div class="reveal">
          <span class="kicker">07 — Questions</span>
          <h2 class="display" style="margin-top:16px">Good to<br><em>know.</em></h2>
          <p style="color:var(--muted);margin-top:18px;max-width:34ch;font-size:0.94rem">The short answers to the things people ask before they start working.</p>
        </div>
        <div class="faq reveal">
          ${HOME_FAQ.map(([q, a], i) => `<details${i === 0 ? " open" : ""}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}
        </div>
      </div>
    </div>
  </section>

  <section class="closing" id="start">
    <div class="wrap wrap-wide">
      <div class="closing-card reveal">
        <div>
          <span class="kicker">08 — Ready when you are</span>
          <h2 style="margin-top:16px">Make the next palette <em>in your browser.</em></h2>
          <p style="color:var(--muted);margin-top:14px;max-width:52ch">No account, no credit card, no upload. Pick a tool and start working.</p>
        </div>
        <div class="closing-actions">
          <a class="btn btn-primary btn-lg" data-magnetic href="/tools/color-palette-generator/">${icon("palette")} Generate a palette</a>
          <a class="btn btn-lg" data-magnetic href="/library/">${icon("heart")} Open library</a>
        </div>
      </div>
    </div>
  </section>
</main>
${footer()}
${CLASSIC_SCRIPTS}
<script type="module" src="/js/home.mjs"></script>
${jsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": SITE.url + "/#website",
        url: SITE.url + "/",
        name: SITE.name,
        description: SITE.description,
        inLanguage: "en",
      },
      {
        "@type": "WebApplication",
        name: SITE.name,
        url: SITE.url + "/",
        applicationCategory: "DesignApplication",
        operatingSystem: "Any browser",
        description: SITE.description,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: TOOLS.map((t) => t.name),
      },
      {
        "@type": "FAQPage",
        mainEntity: HOME_FAQ.map(([q, a]) => ({
          "@type": "Question", name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  })}
</body>
</html>`;

  fs.writeFileSync(path.join(ROOT, "index.html"), body);
}

/* ---------- /tools/ index ---------- */
function buildToolIndex() {
  const body = `${head({
    title: "All 40 Color Tools — Palette Studio",
    description: "Browse every free Palette Studio tool: palettes, color conversion, gradients, image utilities, WCAG accessibility, fonts and developer exports.",
    canonical: SITE.url + "/tools/",
  })}
<body>
${header("/tools/")}
<main id="main">
  <section class="tool-hero">
    <div class="wrap">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>All tools</span></nav>
      <h1>Forty color tools, organised by job</h1>
      <p class="lede">Every page is a working tool with validation, reset, save and export. Filter by category or search the full index.</p>
      <div class="home-tool-controls" style="margin-top:18px">
        <div class="tool-filters" data-cat-filters role="group" aria-label="Filter tools by category">
          <button class="chip is-active" type="button" data-cat="all" aria-pressed="true">All 40</button>
          ${CATEGORIES.map((c) => `<button class="chip" type="button" data-cat="${c.id}" aria-pressed="false">${esc(c.name)}</button>`).join("")}
        </div>
        <label class="tool-search-field">${icon("search")}<input type="search" placeholder="Search tools…" data-tool-search aria-label="Search tools" /></label>
      </div>
    </div>
  </section>
  <section class="section" style="padding-top:10px">
    <div class="wrap tool-stack" style="gap:34px">
      ${CATEGORIES.map((c) => `<section id="${c.id}" data-category-block="${c.id}">
        <div class="section-head" style="margin-bottom:14px"><div><h2 style="font-size:1.25rem">${esc(c.name)}</h2><p>${esc(c.blurb)}</p></div></div>
        <div class="tool-grid">${TOOLS.filter((t) => t.category === c.id).map((t) => toolCard(t)).join("")}</div>
      </section>`).join("")}
      <div class="empty-state" data-tool-empty hidden>No tool matches that search.</div>
    </div>
  </section>
</main>
${footer()}
${CLASSIC_SCRIPTS}
<script type="module" src="/js/tools-index.mjs"></script>
</body>
</html>`;
  fs.mkdirSync(path.join(ROOT, "tools"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "tools/index.html"), body);
}

/* ---------- tool pages ---------- */
function buildToolPage(t) {
  const category = CATEGORIES.find((c) => c.id === t.category);
  const related = relatedTools(t.slug, 4);
  const steps = t.features.slice(0, 3);
  const body = `${head({
    title: t.title,
    description: t.description,
    canonical: `${SITE.url}/tools/${t.slug}/`,
    extra: jsonLd({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareApplication",
          name: t.name,
          url: `${SITE.url}/tools/${t.slug}/`,
          applicationCategory: "DesignApplication",
          operatingSystem: "Any browser",
          description: t.description,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          isPartOf: { "@type": "WebSite", name: SITE.name, url: SITE.url + "/" },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE.url + "/" },
            { "@type": "ListItem", position: 2, name: "All tools", item: SITE.url + "/tools/" },
            { "@type": "ListItem", position: 3, name: t.name, item: `${SITE.url}/tools/${t.slug}/` },
          ],
        },
        {
          "@type": "FAQPage",
          mainEntity: t.faq.map((f) => ({
            "@type": "Question", name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
      ],
    }),
  })}
<body data-tool="${t.slug}">
${header("/tools/")}
<main id="main">
  <section class="tool-hero">
    <div class="wrap">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a><span aria-hidden="true">/</span>
        <a href="/tools/">Tools</a><span aria-hidden="true">/</span>
        <span>${esc(t.name)}</span>
      </nav>
      <h1>${esc(t.name)}</h1>
      <p class="lede">${esc(t.intro)}</p>
      <div class="badges">
        <span class="badge">${icon("check-circle")} Free</span>
        <span class="badge">${icon("shield")} Private</span>
        <span class="badge">${icon("zap")} Works offline</span>
        <span class="badge">${icon("tag")} No sign-up</span>
        <span class="badge">${icon(category.icon)} ${esc(category.name)}</span>
      </div>
    </div>
  </section>

  <div class="wrap">
    <section class="workspace" aria-label="${esc(t.name)} workspace">
      <div class="workspace-bar">
        <strong style="font-size:0.8rem;letter-spacing:0.08em;text-transform:uppercase;color:var(--muted)">Interactive workspace</strong>
        <span class="spacer"></span>
        <span class="workspace-note">${icon("shield")} Runs locally in your browser</span>
      </div>
      <div id="toolRoot"><p class="note">Loading the workspace…</p></div>
      <noscript><div class="empty-state">This tool needs JavaScript. Every calculation runs in your browser; nothing is uploaded.</div></noscript>
    </section>

    <div class="tool-body">
      <div class="tool-copy">
        <article>
          <h2>About the ${esc(t.name.toLowerCase())}</h2>
          <p>${esc(t.intro)}</p>
          <p>${esc(t.description)}</p>
          <ul class="feature-list">${t.features.map((f) => `<li><strong>${esc(f.title)}</strong> — ${esc(f.text)}</li>`).join("")}</ul>
          <h2 style="margin-top:26px">How to use it</h2>
          <ol style="display:grid;gap:8px;color:var(--muted);font-size:0.88rem;margin-top:10px">
            ${steps.map((s) => `<li>${esc(s.text)}</li>`).join("")}
            <li>Save the result, copy the values you need, or use Export for CSS, Tailwind, JSON, SVG, PDF and more.</li>
          </ol>
        </article>
        <aside class="info-card">
          <h3>At a glance</h3>
          <dl>
            <div><dt>Category</dt><dd>${esc(category.name)}</dd></div>
            <div><dt>Price</dt><dd>Free</dd></div>
            <div><dt>Account</dt><dd>Not required</dd></div>
            <div><dt>Processing</dt><dd>On your device</dd></div>
            <div><dt>Exports</dt><dd>CSS · JSON · SVG · PNG</dd></div>
            <div><dt>Offline</dt><dd>Yes, after first load</dd></div>
          </dl>
          <p class="note" style="margin-top:12px">Part of <a href="/tools/">40 free color tools</a> on Palette Studio.</p>
        </aside>
      </div>

      <section aria-labelledby="faqTitle">
        <h2 id="faqTitle" style="font-size:1.35rem;margin-bottom:14px">Frequently asked questions</h2>
        <div class="faq">
          ${t.faq.map((f, i) => `<details${i === 0 ? " open" : ""}><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}
          <details><summary>Is my data uploaded?</summary><p>No. This page runs entirely in your browser. Saved palettes are stored in local storage on your device, and image tools use the File API plus canvas.</p></details>
        </div>
      </section>

      <section class="related" aria-labelledby="relatedTitle">
        <div class="section-head" style="margin-bottom:14px"><div><h2 id="relatedTitle" style="font-size:1.35rem">Keep working</h2><p>Related tools from the same studio.</p></div></div>
        <div class="related-grid">
          ${related.map((r) => `<a href="/tools/${r.slug}/"><span class="tile" style="width:32px;height:32px;border-radius:9px;display:grid;place-items:center;background:var(--surface-2)">${icon(r.icon)}</span><strong>${esc(r.name)}</strong><span>${esc(r.description.split(".")[0])}.</span></a>`).join("")}
        </div>
      </section>
    </div>
  </div>
</main>
${footer()}
${CLASSIC_SCRIPTS}
<script type="module" src="/js/tool-page.mjs"></script>
</body>
</html>`;
  const dir = path.join(ROOT, "tools", t.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), body);
}

/* ---------- library ---------- */
function buildLibrary() {
  const body = `${head({
    title: "Your Library — Saved Palettes, Gradients & Projects",
    description: "Open your saved palettes, favourite colors, gradients, projects and recent tools. Rename, duplicate, export, back up and restore — all stored on your device.",
    canonical: SITE.url + "/library/",
  })}
<body>
${header("/library/")}
<main id="main">
  <section class="tool-hero">
    <div class="wrap">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>Library</span></nav>
      <h1>Your library</h1>
      <p class="lede">Saved palettes, favourite colors, gradients, projects and recent tools. Everything here lives in this browser — no account and no cloud sync.</p>
      <div class="badges">
        <span class="badge">${icon("shield")} On-device storage</span>
        <span class="badge">${icon("download")} JSON backup</span>
        <span class="badge">${icon("layers")} Projects</span>
      </div>
    </div>
  </section>
  <div class="wrap">
    <section class="workspace" aria-label="Library workspace">
      <div id="libraryRoot"><p class="note">Loading your library…</p></div>
    </section>
    <div class="tool-copy" style="padding-bottom:40px">
      <div>
        <h2>How storage works</h2>
        <p>Palettes, gradients, favourites and preferences are stored with <code>localStorage</code> under the <code>palette-studio:</code> prefix. A copy of your saved palettes is also mirrored into IndexedDB when the browser supports it, and the Backup tab can create a portable JSON file.</p>
        <p>Clearing site data removes the library. Use <strong>Export backup</strong> before clearing browser data or switching devices, then <strong>Import backup</strong> to restore it.</p>
      </div>
      <aside class="info-card">
        <h3>Good habits</h3>
        <dl>
          <div><dt>Backup</dt><dd>JSON file</dd></div>
          <div><dt>Sync</dt><dd>None (by design)</dd></div>
          <div><dt>Projects</dt><dd>Group palettes</dd></div>
          <div><dt>Privacy</dt><dd>Never uploaded</dd></div>
        </dl>
      </aside>
    </div>
  </div>
</main>
${footer()}
${CLASSIC_SCRIPTS}
<script type="module" src="/js/library.mjs"></script>
</body>
</html>`;
  fs.mkdirSync(path.join(ROOT, "library"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "library/index.html"), body);
}

/* ---------- 404 ---------- */
function build404() {
  const body = `${head({
    title: "Page not found — Palette Studio",
    description: "That page does not exist. Browse all 40 Palette Studio color tools instead.",
    canonical: SITE.url + "/404.html",
    toolStyles: false,
  })}
<body>
${header("")}
<main id="main" class="section">
  <div class="wrap" style="text-align:center;max-width:680px">
    <span class="eyebrow" style="margin-bottom:16px"><span class="dot"></span>404</span>
    <h1 style="font-size:clamp(2.4rem,7vw,4rem)">That color is out of gamut.</h1>
    <p class="lede" style="margin:14px auto 24px">The page you asked for does not exist. Head back to the studio or search the full tool index.</p>
    <div class="hero-actions" style="justify-content:center">
      <a class="btn btn-primary" href="/">${icon("arrow-right")} Go home</a>
      <a class="btn" href="/tools/">${icon("grid")} All 40 tools</a>
    </div>
  </div>
</main>
${footer()}
${CLASSIC_SCRIPTS}
<script type="module" src="/js/home.mjs"></script>
</body>
</html>`;
  fs.writeFileSync(path.join(ROOT, "404.html"), body);
}

/* ---------- sitemap / robots / manifest / service worker ---------- */
function buildMetaFiles() {
  const urls = [
    ["/", "1.0"],
    ["/tools/", "0.9"],
    ["/library/", "0.6"],
    ["/studio/", "0.5"],
    ...TOOLS.map((t) => [`/tools/${t.slug}/`, "0.8"]),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, p]) => `  <url><loc>${SITE.url}${u}</loc><lastmod>${TODAY}</lastmod><changefreq>${u === "/" || u === "/tools/" ? "weekly" : "monthly"}</changefreq><priority>${p}</priority></url>`).join("\n")}
</urlset>`;
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), sitemap);

  fs.writeFileSync(path.join(ROOT, "robots.txt"), `User-agent: *
Allow: /

Sitemap: ${SITE.url}/sitemap.xml
`);

  const manifest = {
    name: "Palette Studio — Color Tools",
    short_name: "Palette Studio",
    description: SITE.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f7f5f0",
    theme_color: "#4F46E5",
    categories: ["design", "productivity", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Palette generator", url: "/tools/color-palette-generator/" },
      { name: "Color picker", url: "/tools/color-picker/" },
      { name: "Contrast checker", url: "/tools/contrast-checker/" },
      { name: "Library", url: "/library/" },
    ],
  };
  fs.writeFileSync(path.join(ROOT, "site.webmanifest"), JSON.stringify(manifest, null, 2));

  const assets = [
    "/", "/tools/", "/library/", "/404.html",
    "/styles/tokens.css", "/styles/site.css", "/styles/tools.css", "/styles/editorial.css",
    "/color.js", "/palette.js", "/js/data.js", "/js/studio-core.js",
    "/js/shell.mjs", "/js/tool-meta.mjs", "/js/tool-page.mjs", "/js/home.mjs",
    "/js/tools-index.mjs", "/js/library.mjs", "/js/pwa.js", "/js/db.mjs",
    "/js/tools/common.mjs", "/js/tools/palette.mjs", "/js/tools/color.mjs",
    "/js/tools/gradient.mjs", "/js/tools/image.mjs", "/js/tools/a11y.mjs",
    "/js/tools/design.mjs", "/js/color-name-data.mjs",
    "/favicon.svg", "/site.webmanifest", "/og-image.png",
    "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png",
    ...TOOLS.map((t) => `/tools/${t.slug}/`),
  ];
  const sw = `/* Palette Studio service worker — offline shell and tool pages. */
const VERSION = "palette-studio-${BUILD_TIME}";
const ASSETS = ${JSON.stringify(assets, null, 2)};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      Promise.allSettled(ASSETS.map((url) => cache.add(new Request(url, { cache: "reload" }))))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  const networkFirst = request.mode === "navigate" || request.destination === "script" || request.destination === "style";
  if (networkFirst) {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const hit = await caches.match(request);
          if (hit) return hit;
          if (request.mode === "navigate") return (await caches.match("/")) || new Response("Offline", { status: 503 });
          return new Response("", { status: 504 });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request).then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
`;
  fs.writeFileSync(path.join(ROOT, "sw.js"), sw);

  const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="7" fill="#fbfaf7"/>
  <rect x="3" y="3" width="12" height="12" rx="3" fill="#4F46E5"/>
  <rect x="17" y="3" width="12" height="12" rx="3" fill="#F59E0B"/>
  <rect x="3" y="17" width="12" height="12" rx="3" fill="#10B981"/>
  <rect x="17" y="17" width="12" height="12" rx="3" fill="#EC4899"/>
</svg>`;
  fs.writeFileSync(path.join(ROOT, "favicon.svg"), favicon);
}

/* ---------- PNG encoder for icons and OG image ---------- */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4); crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function encodePng(width, height, pixelFn) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y);
      const i = row + 1 + x * 4;
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}
function mix(a, b, t) { return Math.round(a + (b - a) * t); }
function insideRoundRect(x, y, left, top, width, height, radius) {
  if (x < left || x >= left + width || y < top || y >= top + height) return false;
  const dx = Math.max(left + radius - x, 0, x - (left + width - radius));
  const dy = Math.max(top + radius - y, 0, y - (top + height - radius));
  return dx * dx + dy * dy <= radius * radius;
}
function iconPixels(size, maskable) {
  const pad = maskable ? size * 0.18 : size * 0.08;
  const gap = size * 0.055;
  const cell = (size - pad * 2 - gap) / 2;
  const radius = cell * 0.24;
  const colors = [[79, 70, 229], [245, 158, 11], [16, 185, 129], [236, 72, 153]];
  return (x, y) => {
    const outer = size * (maskable ? 0.5 : 0.22);
    if (!maskable) {
      const bg = [251, 250, 247];
      const dx = Math.max(outer - radius, 0, x - (size - outer - radius));
      const dy = Math.max(outer - radius, 0, y - (size - outer - radius));
      if (dx * dx + dy * dy > radius * radius) return [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) {
        const left = pad + (i % 2) * (cell + gap);
        const top = pad + Math.floor(i / 2) * (cell + gap);
        if (insideRoundRect(x, y, left, top, cell, cell, radius)) return [...colors[i], 255];
      }
      return [...bg, 255];
    }
    for (let i = 0; i < 4; i++) {
      const left = pad + (i % 2) * (cell + gap);
      const top = pad + Math.floor(i / 2) * (cell + gap);
      if (insideRoundRect(x, y, left, top, cell, cell, radius)) return [...colors[i], 255];
    }
    return [79, 70, 229, 255];
  };
}
function buildImages() {
  fs.mkdirSync(path.join(ROOT, "icons"), { recursive: true });
  const icon192 = encodePng(192, 192, iconPixels(192, false));
  fs.writeFileSync(path.join(ROOT, "icons/icon-192.png"), icon192);
  fs.writeFileSync(path.join(ROOT, "icons/icon-512.png"), encodePng(512, 512, iconPixels(512, false)));
  fs.writeFileSync(path.join(ROOT, "icons/icon-maskable-512.png"), encodePng(512, 512, iconPixels(512, true)));
  fs.writeFileSync(path.join(ROOT, "icons/apple-touch-icon.png"), encodePng(180, 180, iconPixels(180, false)));

  const W = 1200, H = 630;
  const og = encodePng(W, H, (x, y) => {
    const t = (x / W) * 0.6 + (y / H) * 0.4;
    let r = mix(79, 236, t), g = mix(70, 72, t), b = mix(229, 153, t);
    const bars = ["#4F46E5", "#F59E0B", "#10B981", "#EC4899", "#0EA5E9"];
    const barX = 90, barY = 420, barW = (W - 180 - 4 * 18) / 5, barH = 120;
    for (let i = 0; i < bars.length; i++) {
      const left = barX + i * (barW + 18);
      if (insideRoundRect(x, y, left, barY, barW, barH, 18)) {
        const rgb = bars[i].match(/\w\w/g).map((h) => parseInt(h, 16));
        return [...rgb, 255];
      }
    }
    // white logo card
    if (insideRoundRect(x, y, 90, 90, 150, 150, 32)) {
      const pad = 112, gap = 10, cell = 45, radius = 11;
      const cols = [[79, 70, 229], [245, 158, 11], [16, 185, 129], [236, 72, 153]];
      for (let i = 0; i < 4; i++) {
        const left = pad + (i % 2) * (cell + gap);
        const top = pad + Math.floor(i / 2) * (cell + gap);
        if (insideRoundRect(x, y, left, top, cell, cell, radius)) return [...cols[i], 255];
      }
      return [251, 250, 247, 255];
    }
    // subtle glow
    const dx = x - 980, dy = y - 160;
    const glow = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 430);
    r = Math.round(mix(r, 255, glow * 0.28));
    g = Math.round(mix(g, 255, glow * 0.28));
    b = Math.round(mix(b, 255, glow * 0.28));
    return [r, g, b, 255];
  });
  fs.writeFileSync(path.join(ROOT, "og-image.png"), og);
}

/* ---------- run ---------- */
buildHome();
buildToolIndex();
TOOLS.forEach(buildToolPage);
buildLibrary();
build404();
buildMetaFiles();
buildImages();

console.log(`Built homepage, tool index, ${TOOLS.length} tool pages, library, 404, sitemap, manifest, service worker and images.`);
