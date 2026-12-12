<p align="center">
  <a href="https://pstudio.dpdns.org/">
    <img src="og-image.png" alt="Palette Studio — 40 focused color tools in one calm, private studio" width="100%" />
  </a>
</p>

<h1 align="center">Palette Studio</h1>

<p align="center">
  <strong>40 focused color tools. One calm, private studio.</strong><br />
  Palettes, color conversion, gradients, image utilities, WCAG audits and developer-ready exports — entirely in your browser.
</p>

<p align="center">
  <a href="https://pstudio.dpdns.org/"><img alt="Live site" src="https://img.shields.io/badge/visit-pstudio.dpdns.org-4f46e5?style=flat-square" /></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-0f7a4a?style=flat-square" /></a>
  <a href="https://pstudio.dpdns.org/tools/"><img alt="40 tools" src="https://img.shields.io/badge/tools-40-ec4899?style=flat-square" /></a>
  <img alt="No runtime dependencies" src="https://img.shields.io/badge/runtime_dependencies-0-f59e0b?style=flat-square" />
  <img alt="Installable PWA" src="https://img.shields.io/badge/PWA-offline--ready-06b6d4?style=flat-square" />
  <img alt="WCAG 2.2" src="https://img.shields.io/badge/WCAG-2.2-7c3aed?style=flat-square" />
</p>

<p align="center">
  <a href="https://pstudio.dpdns.org/"><strong>Visit the live studio →</strong></a>
  &nbsp;·&nbsp;
  <a href="https://pstudio.dpdns.org/tools/">Browse all 40 tools</a>
  &nbsp;·&nbsp;
  <a href="https://pstudio.dpdns.org/library/">Open your library</a>
</p>

---

## Why Palette Studio

Most color utilities are split across ad-heavy converters, sign-up walls and disconnected generators. Palette Studio brings the whole workflow into one coherent, fast interface:

- **No account, no uploads, no tracking.** Palettes and preferences stay on your device. Image tools decode files with the File API and process them on a canvas — nothing is transmitted.
- **40 real workspaces, not demos.** Every tool validates input, updates live, resets, saves and exposes the exports that make sense for the job.
- **Color science you can trust.** 14 color formats, OKLab/OKLCH interpolation, WCAG 2.2 contrast and Machado color-vision simulation.
- **Production exports.** CSS, SCSS, JSON, JavaScript, TypeScript, Tailwind v3/v4, Android XML, Flutter, SwiftUI, SVG, PNG, JPEG, WebP, PDF, Adobe ASE, share URLs and embed snippets.
- **Fast and offline.** A static, dependency-free PWA. Install it once and the shell plus every tool page keeps working without a connection.
- **Open source.** MIT licensed, with the generated site committed so GitHub Pages serves it directly.

## The toolkit

| Category | Tools |
| --- | --- |
| **Palette** (8) | Palette generator, curated palettes, word-to-palette, harmony generator, variations, random color, text palette, palette from image |
| **Color** (10) | Picker, converter, shade/tint/tone generators, mixer, named colors, color meaning, similar colors, color wheel |
| **Gradient** (5) | Linear/radial/conic generator, gradient explorer, palette-to-gradient, mesh gradient, random gradient |
| **Image** (7) | Image color picker, converter, photo editor, SVG recolour, collage maker, compressor, resizer |
| **Accessibility** (4) | Contrast checker, palette accessibility audit, color-blindness simulator, accessible color generator |
| **Design & developer** (6) | Palette visualizer, Tailwind scales, CSS variables, design tokens, font explorer, font pairing |

Every tool has its own URL, static explanation, FAQ, related links, keyboard support, reduced-motion handling and a relevant export path.

## Built for real work

| Area | What is included |
| --- | --- |
| **Color engine** | HEX, HEXA, RGB, RGBA, HSL, HSLA, HSV/HSB, CMYK, LAB, LCH, OKLAB, OKLCH, XYZ and HWB conversion |
| **Palettes** | 2–10 colors, per-swatch locking, drag reorder, harmony rules, six moods, undo/redo and shareable `#palette=` links |
| **Accessibility** | WCAG 2.2 contrast, pass/fail matrices, suggested fixes, CVD simulation and accessible palette generation |
| **Library** | Saved palettes, favourites, gradients, projects and recent tools in `localStorage`, mirrored to IndexedDB with JSON backup/restore |
| **Search** | 32,093 color names, fuzzy matching, hex search, nearest-spelling fallback and a lazy-loaded MIT dictionary |
| **Interface** | Light/dark/system themes, responsive bento layout, global tool search and native, reduced-motion-aware animation |

## Architecture

Palette Studio is deliberately boring infrastructure: static files, native browser APIs and no runtime dependencies.

- **Vanilla HTML, CSS and ES modules** — no framework, no bundler, no client-side router.
- **Static generation** — `scripts/build-pages.mjs` produces the homepage, 40 tool pages, library shell, 404, sitemap, manifest, service worker and icons.
- **Route-level code splitting** — each tool category is a dynamic import, loaded only on the pages that need it.
- **Progressive web app** — a service worker caches the shell and tool pages after the first visit.
- **GitHub Pages** — the generated output is committed and served from `main` on the custom domain, with HTTPS enforced.

## Repository map

| Path | Purpose |
| --- | --- |
| `index.html` | Generated homepage |
| `tools/<slug>/index.html` | 40 generated tool pages with static SEO copy |
| `tools/index.html` | Searchable tool index |
| `library/index.html` | Saved palettes, gradients, projects and backup |
| `studio/index.html` | Preserved classic studio at `/studio/` |
| `color.js`, `palette.js` | Classic color math and harmony engine |
| `js/studio-core.js` | Shared engine, exporters, storage and global `Studio` API |
| `js/tool-meta.mjs` | Source of truth for every tool's route and copy |
| `js/shell.mjs` | Header, search, theme, toasts, copy and export menus |
| `js/tools/*.mjs` | Workspaces grouped by category |
| `js/home.mjs`, `js/library.mjs` | Homepage and library behaviour |
| `scripts/build-pages.mjs` | Static site generator |
| `scripts/smoke.mjs`, `scripts/interactions.mjs` | jsdom verification suites |
| `styles/` | Design tokens, editorial shell, homepage sections and tool components |
| `IMPLEMENTATION_STATUS.md` | Verified behavior, limitations and unmeasured claims |
| `CHANGELOG.md` | Release notes, starting with the 2026-12-12 editorial redesign |

## Quality

- **780** structural and accessibility assertions across the generated pages and all 40 mounted workspaces.
- **114** interaction assertions covering color parsing, contrast, palette generation, exports, locking, filtering, library writes and representative controls.
- Generated pages are checked for valid document structure, canonical URLs, structured data, labelled controls and explicit icon dimensions.
- No Lighthouse score, Core Web Vitals result or formal WCAG certification is claimed. `IMPLEMENTATION_STATUS.md` records exactly what has and has not been measured.

## Privacy

- No accounts, analytics, advertising or third-party tracking scripts.
- No image, palette or prompt leaves the browser.
- Saved work lives in `localStorage`, with an IndexedDB resilience snapshot and an explicit JSON backup/restore path.
- The word-to-palette tool is a transparent rule-based engine, clearly labelled — not a hosted generative model.

## Credits

- Color names from [color-name-list](https://github.com/meodai/color-names) by David Aerne (MIT).
- Icons in the style of [Lucide](https://lucide.dev/) (ISC).
- Type uses system font stacks; no font binaries are hosted or licensed by this project.

## License

[MIT](LICENSE) © 2026 Deep1405
