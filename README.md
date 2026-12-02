# Palette Studio

A small, dependency-free color palette generator. Pick a base color, choose a harmony, lock the swatches you like, and export the result as CSS, JSON, or a hex list. Every palette is checked for WCAG contrast, and nothing leaves the browser.

**Live:** https://deep1405.github.io/palette-studio/

No dependencies · no build step · MIT licensed. Everything runs in the browser.

## Features

- Palettes generated in OKLCH, so lightness and hue step evenly (no muddy HSL ramps)
- Analogous, monochromatic, triadic, complementary, split-complement, tetradic, and random harmonies
- 3–8 colors, per-swatch locking, `Space` to regenerate
- Live WCAG contrast checker with AA / AAA / AA-large badges
- Copy CSS variables, JSON, or a hex list; shareable `#/hex-hex-hex` links
- Saved palettes in `localStorage` (up to 24)
- Responsive, keyboard accessible, works offline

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
| `styles.css` | Layout and theme |
| `color.js` | sRGB ↔ OKLab/OKLCH conversion, WCAG contrast |
| `app.js` | Generation, locking, storage, events |

## License

MIT
