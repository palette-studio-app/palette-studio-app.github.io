# Palette Studio

A complete, browser-based color platform: **40 focused tools**, one calm interface. Generate palettes, convert between twelve color formats, build gradients, extract colors from images, audit accessibility, pair fonts and export production code — without an account, a backend or an upload.

**Live:** https://palette-studio-app.github.io/

No frameworks · no build step to run · no paid APIs · MIT licensed.

## What is included

| Category | Tools |
| --- | --- |
| **Palette** (8) | Palette generator, curated palettes, AI-style palette from words, harmony generator, variations, random color, text palette, palette from image |
| **Color** (10) | Picker, converter, shade/tint/tone generators, mixer, named colors, color meaning, similar colors, color wheel |
| **Gradient** (5) | Linear/radial/conic generator, gradient explorer, palette-to-gradient, mesh gradient, random gradient |
| **Image** (7) | Image color picker, converter, photo editor, SVG recolour, collage maker, compressor, resizer |
| **Accessibility** (4) | Contrast checker, palette accessibility audit, colour-blindness simulator, accessible color generator |
| **Design & developer** (6) | Palette visualizer, Tailwind scales, CSS variables, design tokens, font explorer, font pairing |

Every tool page has its own URL, static explanation, FAQ, related links, validation, reset, copy/save and a relevant export path.

## Core capabilities

- **Color science** — HEX, HEXA, RGB, RGBA, HSL, HSLA, HSV/HSB, CMYK, LAB, LCH, OKLAB, OKLCH, XYZ and HWB conversion, plus WCAG 2.2 contrast and Machado colour-vision simulation.
- **Palettes** — 2–10 colors, per-swatch locking, drag reorder, harmony rules, six moods, undo/redo and shareable `#palette=` links.
- **Exports** — CSS, SCSS, JSON, JavaScript, TypeScript, Tailwind v3/v4, Android XML, Flutter, SwiftUI, SVG, PNG, JPEG, WebP, PDF, Adobe ASE, share URL and embed snippet.
- **Privacy** — images are decoded and processed on a canvas locally. No image, palette or prompt is transmitted.
- **Offline** — installable PWA with a service worker that caches the shell and every tool page after the first visit.
- **Library** — saved palettes, favourites, gradients, projects and recent tools in `localStorage`, mirrored to IndexedDB, with JSON backup/restore.
- **Interface** — light/dark/system themes, responsive bento layout, global tool search, Lucide-style icons and reduced-motion support.

## Honest "AI"

The word-to-palette tool is a **transparent rule-based engine**: descriptive words map to hue families, moods and harmony rules. It is labelled rule-based in the interface and does not call a hosted model, require an API key or upload your text.

## Run locally

The site is plain static files. Any static server works:

```sh
python3 -m http.server 8000
# visit http://localhost:8000
```

Rebuild the generated pages, sitemap, manifest, service worker and icons after editing `js/tool-meta.mjs` or the build script:

```sh
node scripts/build-pages.mjs
```

Run the verification suites:

```sh
node scripts/smoke.mjs        # static pages + all 40 workspaces mount
node scripts/interactions.mjs # color math, exports, representative controls
```

Both suites use `jsdom`. The path to its modules is configured at the top of each script.

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | Homepage (generated) |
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
| `styles/` | Design tokens, site layout and tool components |

## Verification

`IMPLEMENTATION_STATUS.md` records what was checked, what is intentionally limited and which claims are not measured. Pages are generated, all 40 workspaces boot in jsdom, and interaction tests cover parsing, contrast, exports and representative controls.

## License

MIT
