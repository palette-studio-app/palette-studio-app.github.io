# Palette Studio

A dependency-free color toolkit for designers. Generate harmonious palettes, edit any swatch precisely, check accessibility, and preview the result in a real interface — then export it to the format your project needs. Nothing leaves the browser.

**Live:** https://palette-studio-app.github.io/

No dependencies · no build step · MIT licensed.

## Features

**Generate**

- Palettes built in OKLCH, so lightness and hue step evenly (no muddy HSL ramps)
- Analogous, monochromatic, triadic, complementary, split-complement, tetradic, square, and random harmonies
- Six moods (balanced, pastel, muted, vivid, deep, airy) and 3–10 colors
- Per-swatch locking, `Space` to regenerate, undo/redo history
- Drag-and-drop reordering

**Edit**

- Inspector with hex input, HSL sliders, live color name, and one-click copy as HEX / RGB / HSL / OKLCH
- 50–950 shade and tint scale for any selected color
- Shuffle a single color or promote it to the new base

**Verify**

- WCAG contrast checker with AA / AAA / AA-large badges and a live text preview
- Full palette contrast matrix
- One-click "fix to AA" contrast repair
- Color-vision simulation (protanopia, deuteranopia, tritanopia, achromatopsia)

**Preview & ship**

- Live UI preview rendered with your palette, in light or dark
- Export CSS variables, SCSS, Tailwind config, JSON, hex list, SVG, or a 1200×630 PNG
- Share links via `#/hex-hex-hex`
- Import from pasted CSS/JSON/hex, or extract a palette from an image
- Named saved palettes with rename, delete, and JSON backup

**Interface**

- Dark and light themes, responsive layout, keyboard shortcuts
- Everything persists locally; works offline

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Generate a new palette |
| `1`–`9` | Select a swatch |
| `L` | Lock / unlock the selected color |
| `Ctrl`/`⌘` + `Z` | Undo |
| `Shift` + `Ctrl`/`⌘` + `Z` | Redo |
| `?` | Shortcuts dialog |
| `Esc` | Close dialogs |

## Run locally

It is plain static files — open `index.html` directly, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Structure

| File | Purpose |
| --- | --- |
| `index.html` | Markup |
| `styles.css` | Layout, themes, components |
| `color.js` | sRGB ↔ OKLab/OKLCH/HSL, WCAG contrast, CVD simulation, naming |
| `palette.js` | Harmonies, moods, shade scales |
| `app.js` | State, editing, history, preview, import/export, storage |

## License

MIT
