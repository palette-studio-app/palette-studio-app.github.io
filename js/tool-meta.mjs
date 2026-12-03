/* Single source of truth for every tool page: metadata, SEO copy and navigation.
   Imported by the browser and by scripts/build-pages.mjs. */

export const SITE = {
  name: "Palette Studio",
  url: "https://palette-studio-app.github.io",
  tagline: "Free color tools for designers and developers",
  description:
    "40 free, private, browser-based color tools: palette generator, color picker, gradients, contrast checker, image tools and developer exports. No sign-up, no ads.",
};

export const CATEGORIES = [
  { id: "palette", name: "Palette tools", icon: "palette", blurb: "Generate, explore and remix complete color palettes." },
  { id: "color", name: "Color & analysis", icon: "droplet", blurb: "Pick, convert, name and study individual colors." },
  { id: "gradient", name: "Gradient tools", icon: "blend", blurb: "Build smooth CSS gradients and mesh backgrounds." },
  { id: "image", name: "Image & graphics", icon: "image", blurb: "Extract, convert, edit and compose images locally." },
  { id: "a11y", name: "Accessibility", icon: "eye", blurb: "WCAG contrast, color vision simulation and inclusive palettes." },
  { id: "design", name: "Design & developer", icon: "code", blurb: "Visualize palettes and ship tokens, CSS and Tailwind." },
];

const f = (title, text) => ({ title, text });

export const TOOLS = [
  {
    slug: "color-palette-generator",
    name: "Color Palette Generator",
    category: "palette",
    module: "palette",
    icon: "palette",
    title: "Free Color Palette Generator — Create Palettes in Seconds",
    description:
      "Generate beautiful 2–10 color palettes with harmony rules, mood presets, color locking and one-click copy. Free, private and offline-ready.",
    keywords: ["color palette generator", "palette maker", "random color palette", "harmony generator"],
    intro:
      "Create a balanced palette from a single base color. Pick a harmony and mood, lock the colors you love, then shuffle until the set feels right. Everything runs in your browser.",
    features: [
      f("2–10 colors", "Set the exact palette size from a compact slider."),
      f("7 harmony rules", "Analogous, monochromatic, complementary, split-complementary, triadic, tetradic and square."),
      f("Mood presets", "Pastel, muted, vivid, deep, airy or balanced."),
      f("Lock & reorder", "Keep a color while regenerating, or drag swatches to reorder."),
      f("Everywhere exports", "Copy CSS, SCSS, Tailwind, JSON, SVG, PDF and more."),
    ],
    faq: [
      { q: "Is the palette generator free?", a: "Yes. Every tool on Palette Studio is free, needs no account, and runs locally in your browser." },
      { q: "How many colors should a palette have?", a: "Most product palettes use 5 colors: a background, surface, primary, accent and a text-ready dark tone. You can generate 2 to 10 here." },
      { q: "Can I keep one color while generating?", a: "Yes. Click the lock icon on a swatch and it survives every generation and variation." },
    ],
  },
  {
    slug: "explore-palettes",
    name: "Explore Color Palettes",
    category: "palette",
    module: "palette",
    icon: "compass",
    title: "Explore Curated Color Palettes — Free Inspiration Gallery",
    description:
      "Browse 40+ curated color palettes for websites, apps and branding. Search by color or mood, copy hex codes and save any palette.",
    keywords: ["explore color palettes", "color palette inspiration", "curated palettes", "palette gallery"],
    intro:
      "A hand-picked gallery of palettes that already work together. Filter by mood or search a hex code, then copy or open any set in the generator.",
    features: [
      f("Curated, not random", "Every palette is selected for usable contrast and a clear role split."),
      f("Search & filter", "Find palettes by name, hex code or mood."),
      f("Copy instantly", "Click a swatch to copy its hex value."),
      f("Open in generator", "Send any palette to the full workspace to edit it."),
    ],
    faq: [
      { q: "Are these palettes free to use?", a: "Yes, all palettes are free for personal and commercial projects. Attribution is appreciated but not required." },
      { q: "Can I edit a palette?", a: "Open any palette in the generator to change colors, size and harmony." },
    ],
  },
  {
    slug: "ai-palette-generator",
    name: "AI Color Palette Generator",
    category: "palette",
    module: "palette",
    icon: "sparkles",
    title: "AI Color Palette Generator — Describe a Palette in Words",
    description:
      "Describe a mood, brand or scene and get a matching palette from a transparent, offline rule-based engine. No API key, no data leaves your device.",
    keywords: ["ai color palette generator", "palette from description", "text to palette", "brand color ai"],
    intro:
      "Type a description such as “calm coastal spa” or “bold retro arcade” and the offline rule-based engine maps your words to hue families, saturation and lightness. This is deterministic suggestion logic, not a hosted generative model.",
    features: [
      f("Offline by default", "A transparent keyword-to-color engine that runs instantly on your device."),
      f("Explainable output", "See which mood, hue family and contrast strategy was used."),
      f("Editable result", "Every generated color can be locked, copied or refined."),
      f("No secrets", "No API key is ever requested or embedded in the page."),
    ],
    faq: [
      { q: "Is this real AI?", a: "The default engine is rule-based: it maps descriptive words to color-science parameters. It is labeled honestly and works offline. Optional external AI is not required for any feature." },
      { q: "Do you store my text?", a: "No. Your description never leaves the browser." },
    ],
  },
  {
    slug: "color-harmony",
    name: "Color Harmony Generator",
    category: "palette",
    module: "palette",
    icon: "circle-dot",
    title: "Color Harmony Generator — Complementary, Triadic & More",
    description:
      "See all seven color harmony schemes from one base color: analogous, complementary, split-complementary, triadic, tetradic, square and monochromatic.",
    keywords: ["color harmony generator", "complementary colors", "triadic color scheme", "split complementary"],
    intro:
      "One base color, seven color-wheel relationships. Compare each harmony side by side, copy the set you like, and send it to the generator for fine tuning.",
    features: [
      f("Seven schemes", "Every classic harmony plus monochromatic variations."),
      f("Side-by-side", "Compare all sets on the same page."),
      f("Copy any row", "One click copies the whole harmony as hex codes."),
      f("Color-wheel math", "Hues are rotated in OKLCH for even perceptual spacing."),
    ],
    faq: [
      { q: "What is a triadic color scheme?", a: "Three colors evenly spaced 120° apart on the color wheel. It is vivid but balanced because the hues are perceptually equal." },
      { q: "Which harmony is safest for UI?", a: "Analogous or monochromatic palettes are easiest to use in interfaces. Reserve complementary accents for calls to action." },
    ],
  },
  {
    slug: "palette-variations",
    name: "Palette Variations Generator",
    category: "palette",
    module: "palette",
    icon: "layers",
    title: "Palette Variations Generator — Light, Dark & Muted Versions",
    description:
      "Turn one palette into lighter, darker, warmer, cooler, muted and vivid variations while keeping the original relationships intact.",
    keywords: ["palette variations", "color palette variations", "lighter palette", "darker palette"],
    intro:
      "A good palette is a family, not a single set. Adjust lightness, chroma, hue temperature and harmony spread to create consistent variants for surfaces, hover states and dark mode.",
    features: [
      f("Six variation axes", "Lightness, chroma, warmth, contrast, hue spread and saturation."),
      f("Preserves relationships", "All colors move together in OKLCH."),
      f("Dark-mode preview", "See how the variant behaves on a dark surface."),
      f("Export everything", "Copy any variation as CSS or JSON."),
    ],
    faq: [
      { q: "What is a palette variation?", a: "A related set derived from the same colors, usually by shifting lightness or chroma. Variations keep brand recognition while adapting to new contexts." },
    ],
  },
  {
    slug: "random-color",
    name: "Random Color Generator",
    category: "palette",
    module: "palette",
    icon: "shuffle",
    title: "Random Color Generator — Instant Hex, RGB & HSL Colors",
    description:
      "Generate random colors with one click or the spacebar. Copy hex, RGB, HSL, OKLCH and more, or build a palette around the result.",
    keywords: ["random color generator", "random hex color", "random rgb color", "color shuffler"],
    intro:
      "Need a color right now? Generate a random color, read it in every format, and lock it into a palette when something clicks.",
    features: [
      f("Spacebar shuffle", "Press Space anywhere on the page for a new color."),
      f("All formats", "Hex, HEXA, RGB, HSL, HSV, CMYK, LAB, LCH, OKLCH, XYZ and HWB."),
      f("History", "Your last ten colors stay one click away."),
      f("Build a palette", "Send the color to the generator as the base color."),
    ],
    faq: [
      { q: "Is the color truly random?", a: "It uses the browser's Math.random generator, seeded per click. For cryptographic randomness you would use crypto.getRandomValues; that is unnecessary for design work." },
    ],
  },
  {
    slug: "text-palette",
    name: "Palette from Text Generator",
    category: "palette",
    module: "palette",
    icon: "type",
    title: "Palette from Text Generator — Turn Words into Colors",
    description:
      "Type any word, brand name or sentence and get a deterministic color palette derived from its characters. The same text always returns the same colors.",
    keywords: ["palette from text", "text to color palette", "word color generator", "brand name palette"],
    intro:
      "Every string has a color fingerprint. This tool hashes your text and maps it to a stable hue family, so a brand name always produces the same palette.",
    features: [
      f("Deterministic", "The same text always produces the same colors."),
      f("Readable by design", "Lightness is spread for text and background roles."),
      f("Copy or edit", "Copy hex codes or continue in the full generator."),
      f("Private", "Text is processed locally and never uploaded."),
    ],
    faq: [
      { q: "How does text become color?", a: "The tool computes a small hash of the characters, then uses it to choose a hue family, chroma and lightness spread. It is repeatable, not random." },
    ],
  },
  {
    slug: "image-palette",
    name: "Palette from Image Generator",
    category: "palette",
    module: "palette",
    icon: "image",
    title: "Palette from Image — Extract Colors from Any Photo",
    description:
      "Upload a photo and extract its dominant colors with median-cut quantization. Everything is processed locally; images never leave your device.",
    keywords: ["palette from image", "extract colors from image", "image color palette", "photo color extractor"],
    intro:
      "Drop a photo and get its dominant colors in seconds. Adjust the color count and sampling area, then copy the palette or keep editing.",
    features: [
      f("Median-cut extraction", "A proven quantization algorithm groups similar pixels."),
      f("2–12 colors", "Choose how detailed the palette should be."),
      f("Private by default", "Decoding and sampling happen in your browser."),
      f("Uses any format", "JPEG, PNG, WebP, GIF and AVIF where the browser supports them."),
    ],
    faq: [
      { q: "Are my images uploaded?", a: "No. The file is read with the File API and drawn to a local canvas. Nothing is transmitted." },
      { q: "Why do colors look different from the photo?", a: "Quantization averages pixel clusters. Increase the color count for more detail, or crop tightly around the area you care about." },
    ],
  },
  {
    slug: "color-picker",
    name: "Advanced Color Picker",
    category: "color",
    module: "color",
    icon: "pipette",
    title: "Advanced Color Picker — HEX, RGB, HSL, OKLCH & More",
    description:
      "Pick a color visually or by number and read it in 11 color models, including OKLCH, CIELAB, LCH, XYZ, CMYK and HWB.",
    keywords: ["advanced color picker", "hex color picker", "oklch picker", "online color picker"],
    intro:
      "A color picker for people who need the numbers. Choose visually, type any supported format, and watch every other model update in sync.",
    features: [
      f("Visual + numeric", "Native picker, hex field and one slider per channel."),
      f("11 models", "HEX, HEXA, RGB, HSL, HSV, CMYK, LAB, LCH, OKLAB, OKLCH, XYZ and HWB."),
      f("Live preview", "See the color on light and dark surfaces with readable text."),
      f("Copy any value", "Click a format to copy it."),
    ],
    faq: [
      { q: "What is OKLCH?", a: "A perceptually uniform color space. Equal numeric steps look like equal visual steps, which makes it excellent for generating palettes." },
    ],
  },
  {
    slug: "color-converter",
    name: "Color Format Converter",
    category: "color",
    module: "color",
    icon: "repeat",
    title: "Color Converter — HEX to RGB, HSL, CMYK, LAB & OKLCH",
    description:
      "Convert any color between HEX, RGB, HSL, HSV, CMYK, LAB, LCH, OKLAB, OKLCH, XYZ and HWB instantly, with copy and CSS output.",
    keywords: ["color converter", "hex to rgb", "rgb to hsl", "hex to cmyk", "oklch converter"],
    intro:
      "Paste a color in any common notation and get every other notation immediately. Conversions use standard sRGB matrices and D65 white points.",
    features: [
      f("Smart parsing", "Accepts hex, rgb(), hsl(), hsv(), hwb(), cmyk(), lab(), lch(), oklab(), oklch() and xyz()."),
      f("Alpha support", "RGBA, HSLA and 8-digit hex are preserved."),
      f("Copy-ready CSS", "Every row is a valid CSS color value."),
      f("All conversions local", "No network requests, no tracking."),
    ],
    faq: [
      { q: "Why is CMYK approximate?", a: "CMYK is device-dependent. This tool uses the standard naive conversion, which is ideal for screen design but not a press proof." },
      { q: "Which format should I use in CSS?", a: "Hex or OKLCH for modern browsers. OKLCH gives perceptually even lightness and better gradient interpolation." },
    ],
  },
  {
    slug: "shades-generator",
    name: "Color Shades Generator",
    category: "color",
    module: "color",
    icon: "moon",
    title: "Color Shades Generator — 11-Step Dark Scale",
    description:
      "Create a 50–950 shade scale from any color for buttons, borders, hover states and dark mode. Copy the full scale as CSS or Tailwind.",
    keywords: ["color shades generator", "shades of color", "dark color scale", "50 950 color scale"],
    intro:
      "A shade scale is the backbone of a design system. Generate eleven steps from near-white to near-black while keeping the hue recognizable.",
    features: [
      f("11 usable steps", "50, 100, 200 … 900, 950."),
      f("OKLCH interpolation", "Even perceived lightness between steps."),
      f("Tailwind-ready", "Copy a scale object or CSS variables."),
      f("Click to copy", "Every step is a button."),
    ],
    faq: [
      { q: "What is the 50–950 scale?", a: "A naming convention popularized by Tailwind CSS. 50 is the lightest step, 950 the darkest, which makes component variants easy to reason about." },
    ],
  },
  {
    slug: "tints-generator",
    name: "Color Tints Generator",
    category: "color",
    module: "color",
    icon: "sun",
    title: "Color Tints Generator — Lighten Any Color",
    description:
      "Generate clean tints of any color by mixing it with white in perceptual space. Perfect for surfaces, hover states and subtle backgrounds.",
    keywords: ["color tints generator", "tints of color", "lighten color", "color tint scale"],
    intro:
      "Tints lighten a color toward white. Use them for card backgrounds, hover fills and quiet borders without introducing a new hue.",
    features: [
      f("Perceptual mixing", "OKLab mixing avoids the muddy midpoint of naive RGB blends."),
      f("Adjustable steps", "Choose 5, 9 or 11 tints."),
      f("Contrast hints", "See which tints still work with dark text."),
      f("Copy or export", "Grab single values or the whole set."),
    ],
    faq: [
      { q: "What is the difference between a tint and a shade?", a: "A tint mixes a color with white; a shade mixes it with black. A tone mixes it with gray." },
    ],
  },
  {
    slug: "tones-generator",
    name: "Color Tones Generator",
    category: "color",
    module: "color",
    icon: "contrast",
    title: "Color Tones Generator — Muted Color Scales",
    description:
      "Create muted tones by mixing any color with neutral gray. Ideal for sophisticated, editorial and low-chroma interfaces.",
    keywords: ["color tones generator", "muted colors", "desaturate color", "tone scale"],
    intro:
      "Tones reduce saturation by adding gray rather than white or black. The result is calmer than a shade and richer than a tint.",
    features: [
      f("Gray mixing", "A true tone scale, not a simple opacity change."),
      f("Adjustable intensity", "Control the starting gray and step count."),
      f("Readable pairs", "Each tone shows a suggested text color."),
      f("Export", "CSS, JSON and Tailwind output included."),
    ],
    faq: [
      { q: "When should I use tones?", a: "Use tones for large surfaces and secondary UI where vivid colors would compete with content." },
    ],
  },
  {
    slug: "color-mixer",
    name: "Color Mixing Tool",
    category: "color",
    module: "color",
    icon: "blend",
    title: "Color Mixer — Blend Two Colors in RGB, HSL or OKLab",
    description:
      "Mix any two colors with a precise ratio in RGB, HSL or OKLab, then copy the result and its full format set.",
    keywords: ["color mixer", "mix two colors", "color blending tool", "blend colors online"],
    intro:
      "Choose two colors, set a ratio and a color space. RGB mixing is what most legacy tools do; OKLab mixing avoids the gray dead zone in the middle.",
    features: [
      f("Three spaces", "Compare sRGB, HSL and OKLab results."),
      f("Precise ratio", "Anywhere from 0% to 100%."),
      f("Swap one click", "Reverse the inputs instantly."),
      f("Copy the result", "All formats available."),
    ],
    faq: [
      { q: "Why do RGB and OKLab mixes differ?", a: "RGB mixing averages light non-linearly, which can look muddy. OKLab mixes in a perceptually uniform space, keeping intermediate colors vivid." },
    ],
  },
  {
    slug: "color-names",
    name: "Color Names Finder",
    category: "color",
    module: "color",
    icon: "tag",
    title: "Color Names Finder — 32,000+ Named Colors & Closest Match",
    description:
      "Search 32,000+ color names or find the closest CSS name to any hex, ranked by perceptual distance in OKLab.",
    keywords: ["color name finder", "name that color", "hex to color name", "closest color name", "color dictionary"],
    intro:
      "Search a 32,000+ name color dictionary or paste a hex to see the closest CSS names in OKLab. Partial words, common misspellings and hex values all return results.",
    features: [
      f("32,000+ names", "A large public-domain and MIT-licensed name dictionary."),
      f("Fuzzy search", "Partial words and common misspellings still find matches."),
      f("Perceptual ranking", "OKLab distance, not raw RGB."),
      f("Human description", "A generated name such as “Deep teal”."),
      f("One-click copy", "Copy the hex or apply the name to the picker."),
    ],
    faq: [
      { q: "What is the CSS named color list?", a: "The 148 color keywords defined by CSS Color Module Level 4, including rebeccapurple, tomato and steelblue." },
      { q: "Where do the extra color names come from?", a: "The expanded dictionary is the MIT-licensed color-name-list by David Aerne, which aggregates descriptive names from several public sources. It is loaded only when you open this tool." },
    ],
  },
  {
    slug: "color-meaning",
    name: "Color Information & Meaning",
    category: "color",
    module: "color",
    icon: "info",
    title: "Color Information & Meaning — Psychology, Values & Contrast",
    description:
      "Get every technical value for a color plus its common psychological associations, accessibility notes and palette suggestions.",
    keywords: ["color meaning", "color psychology", "color information", "what does this color mean"],
    intro:
      "A single page of context for any color: technical values, hue family, common associations and practical notes for interfaces. Associations are cultural and not universal.",
    features: [
      f("Technical profile", "All formats, luminance and contrast against white and black."),
      f("Associations", "Common Western design associations, clearly labeled as cultural."),
      f("Accessibility", "Which text colors pass on this background."),
      f("Matching palettes", "Harmony suggestions built from the same base."),
    ],
    faq: [
      { q: "Is color psychology scientific?", a: "Color associations are real but culturally dependent and context-sensitive. Treat them as communication shortcuts, not fixed rules." },
    ],
  },
  {
    slug: "similar-colors",
    name: "Similar Color Finder",
    category: "color",
    module: "color",
    icon: "search",
    title: "Similar Colors Finder — Nearby Hues & Tones",
    description:
      "Find colors that sit near any hex value in perceptual space. Great for building hover states, gradients and harmonious accents.",
    keywords: ["similar colors", "colors like this", "color alternatives", "nearby colors"],
    intro:
      "Explore the neighborhood of a color. This tool shifts lightness, chroma and hue by small perceptual amounts so the results stay related.",
    features: [
      f("Three axes", "Nearby lightness, chroma and hue variants."),
      f("Visual grid", "Compare dozens of related colors at once."),
      f("Distance readout", "See each color's OKLab distance from the base."),
      f("Send anywhere", "Open results in the generator or copy them."),
    ],
    faq: [
      { q: "How is similarity measured?", a: "Euclidean distance in OKLab, a perceptually uniform space. Small distances look similar to the human eye." },
    ],
  },
  {
    slug: "color-wheel",
    name: "Color Wheel",
    category: "color",
    module: "color",
    icon: "circle",
    title: "Interactive Color Wheel — Pick Colors & Harmonies",
    description:
      "Click an interactive color wheel to pick a hue, then overlay complementary, triadic, tetradic or analogous harmony markers.",
    keywords: ["color wheel", "interactive color wheel", "color wheel picker", "harmony wheel"],
    intro:
      "A visual color wheel with harmony overlays. Click anywhere to set the base hue, then cycle schemes to see how the angles relate.",
    features: [
      f("Click to pick", "The wheel responds to pointer and keyboard."),
      f("Harmony overlays", "Complementary, triadic, tetradic, square and analogous."),
      f("Lightness control", "Keep the hue and adjust tone."),
      f("Palette output", "Copy the harmony as hex codes."),
    ],
    faq: [
      { q: "Is this wheel based on RGB or artist pigments?", a: "It is an HSL hue wheel for screen design. Traditional artist wheels use pigment mixing, which behaves differently." },
    ],
  },
  {
    slug: "gradient-generator",
    name: "CSS Gradient Generator",
    category: "gradient",
    module: "gradient",
    icon: "blend",
    title: "CSS Gradient Generator — Linear, Radial & Conic",
    description:
      "Build linear, radial and conic CSS gradients with unlimited color stops, angle control and instant copy-ready CSS.",
    keywords: ["css gradient generator", "linear gradient", "radial gradient", "conic gradient"],
    intro:
      "Design a gradient visually, then copy the exact CSS. Supports linear, radial and conic gradients, custom stops and modern color interpolation.",
    features: [
      f("Three types", "Linear, radial and conic."),
      f("Unlimited stops", "Add, move and delete color stops."),
      f("Angle & position", "Precise control for every gradient type."),
      f("Valid CSS", "Copy a declaration that works in production."),
    ],
    faq: [
      { q: "Why does my gradient look gray in the middle?", a: "sRGB interpolation can pass through gray between complementary colors. Try OKLCH interpolation or add a vivid midpoint stop." },
    ],
  },
  {
    slug: "gradient-explorer",
    name: "Gradient Explorer",
    category: "gradient",
    module: "gradient",
    icon: "compass",
    title: "Gradient Explorer — Curated CSS Gradient Gallery",
    description:
      "Browse ready-made linear and radial gradients, preview them full width, copy the CSS and adapt the colors.",
    keywords: ["gradient inspiration", "css gradient gallery", "gradient examples", "background gradients"],
    intro:
      "A gallery of gradients that are ready to drop into a hero, card or button. Filter by hue family and copy the CSS in one click.",
    features: [
      f("Curated gallery", "Balanced gradients across warm, cool, pastel and dark moods."),
      f("Live preview", "See each gradient at full card size."),
      f("Copy CSS", "One click per gradient."),
      f("Editable", "Open any gradient in the generator."),
    ],
    faq: [
      { q: "Can I use these gradients commercially?", a: "Yes. The CSS values are free to use. No attribution is required." },
    ],
  },
  {
    slug: "gradient-palette",
    name: "Gradient Palette Generator",
    category: "gradient",
    module: "gradient",
    icon: "layers",
    title: "Gradient Palette Generator — Palettes into Gradients",
    description:
      "Turn any color palette into six matching gradients for heroes, cards and backgrounds, with copy-ready CSS for each.",
    keywords: ["gradient palette generator", "palette to gradient", "gradient color scheme", "css gradient from palette"],
    intro:
      "Generate gradients directly from a palette so backgrounds and UI colors stay in the same family. Choose which pairs to blend and in which direction.",
    features: [
      f("Six recipes", "Adjacent, complementary, diagonal, soft, vivid and dark."),
      f("Palette-aware", "Uses the colors you already chose."),
      f("Copy CSS", "Every card has its own snippet."),
      f("PNG export", "Download a gradient background image."),
    ],
    faq: [
      { q: "How do I keep text readable on a gradient?", a: "Test both ends with the contrast checker and add a subtle overlay behind text." },
    ],
  },
  {
    slug: "mesh-gradient",
    name: "Mesh Gradient Generator",
    category: "gradient",
    module: "gradient",
    icon: "grid",
    title: "Mesh Gradient Generator — Layered Radial Backgrounds",
    description:
      "Create soft mesh-style gradients with movable color blobs and export them as a single CSS background or PNG.",
    keywords: ["mesh gradient generator", "mesh gradient css", "aurora background", "blob gradient"],
    intro:
      "Mesh gradients are several blurred radial gradients layered together. Drag the blobs, change colors and copy one CSS background declaration.",
    features: [
      f("Up to six blobs", "Independent color, position and size."),
      f("Drag to move", "Direct manipulation on the preview."),
      f("One-line CSS", "Export the layered background."),
      f("PNG export", "Download a static image at 2× size."),
    ],
    faq: [
      { q: "Do mesh gradients hurt performance?", a: "Large blurred layers can be expensive. This tool exports CSS that uses radial gradients without filters, which is much cheaper than blurring elements." },
    ],
  },
  {
    slug: "random-gradient",
    name: "Random Gradient Generator",
    category: "gradient",
    module: "gradient",
    icon: "shuffle",
    title: "Random Gradient Generator — Instant Background Gradients",
    description:
      "Generate random, always-pleasant CSS gradients with one click. Copy the CSS or download a PNG background.",
    keywords: ["random gradient generator", "random css gradient", "gradient shuffler", "random background"],
    intro:
      "Press generate and get a fresh gradient built from a constrained palette, so the result is random but rarely ugly.",
    features: [
      f("Spacebar generate", "Quick iteration without the mouse."),
      f("Angle randomization", "Fresh direction with every shuffle."),
      f("Copy CSS", "Ready to paste."),
      f("Download", "PNG at your chosen size."),
    ],
    faq: [
      { q: "Can I lock a color?", a: "Yes. Click a stop to lock it, then generate again." },
    ],
  },
  {
    slug: "image-color-picker",
    name: "Image Color Picker",
    category: "image",
    module: "image",
    icon: "pipette",
    title: "Image Color Picker — Pick Exact Pixels from a Photo",
    description:
      "Upload an image and click any pixel to read its exact color. Zoom, sample a 3×3 average and copy the hex value.",
    keywords: ["image color picker", "pick color from image", "eye dropper online", "photo color picker"],
    intro:
      "Click the exact pixel you want. A magnified loupe and 3×3 averaging help avoid anti-aliased edges. Images stay on your device.",
    features: [
      f("Pixel-accurate", "Reads the real canvas pixel, not an approximation."),
      f("3×3 average", "Smooths noise and compression artifacts."),
      f("Loupe preview", "See neighboring pixels before you commit."),
      f("Palette history", "Keep the colors you pick."),
    ],
    faq: [
      { q: "Why can't I pick colors from a remote URL?", a: "Cross-origin images taint the canvas and block pixel reads. Upload the file instead; it never leaves your browser." },
    ],
  },
  {
    slug: "image-converter",
    name: "Image Format Converter",
    category: "image",
    module: "image",
    icon: "repeat",
    title: "Image Converter — PNG, JPEG, WebP & BMP in Your Browser",
    description:
      "Convert images between PNG, JPEG, WebP and BMP locally. Control quality, resize on export and download instantly.",
    keywords: ["image converter", "png to jpg", "jpg to webp", "convert image online free"],
    intro:
      "Convert an image without uploading it. Pick an output format, quality and optional maximum dimension, then download the result.",
    features: [
      f("Four formats", "PNG, JPEG, WebP and BMP."),
      f("Quality control", "Tune JPEG and WebP compression."),
      f("Resize on export", "Cap the longest side to keep files small."),
      f("100% local", "No server, no upload, no waiting."),
    ],
    faq: [
      { q: "Does converting to JPEG remove transparency?", a: "Yes. JPEG has no alpha channel, so transparent areas become the chosen background color. Use PNG or WebP to keep transparency." },
    ],
  },
  {
    slug: "photo-editor",
    name: "Photo Editor",
    category: "image",
    module: "image",
    icon: "sliders",
    title: "Free Online Photo Editor — Brightness, Contrast & Filters",
    description:
      "Adjust brightness, contrast, saturation, sepia, grayscale and blur with live preview, then export PNG, JPEG or WebP.",
    keywords: ["online photo editor", "photo brightness editor", "image filter online", "free photo editor"],
    intro:
      "A fast, focused editor for quick corrections. All adjustments use the browser canvas and update live; nothing is uploaded.",
    features: [
      f("Live sliders", "Brightness, contrast, saturation, hue and blur."),
      f("One-click presets", "Warm, cool, mono, fade and punch."),
      f("Before / after", "Hold to compare against the original."),
      f("High-quality export", "PNG, JPEG and WebP."),
    ],
    faq: [
      { q: "Does the editor modify my original file?", a: "No. Editing happens on an in-memory canvas, and you download a new file." },
    ],
  },
  {
    slug: "svg-recolor",
    name: "SVG Recolor Tool",
    category: "image",
    module: "image",
    icon: "brush",
    title: "SVG Recolor Tool — Recolor & Sanitize SVG Icons",
    description:
      "Upload or paste an SVG, replace its fills and strokes with your palette, preview it safely and download a sanitized file.",
    keywords: ["svg recolor", "change svg color", "svg color editor", "recolor icon"],
    intro:
      "Paste SVG markup or upload a file, choose a target color and replace fills and strokes. Scripts and event handlers are stripped before preview.",
    features: [
      f("Safe sanitizing", "Removes script, foreignObject, iframe and on* attributes."),
      f("Fill & stroke control", "Recolor either or both."),
      f("Gradient preservation", "Leaves gradient references intact."),
      f("Download", "Export a clean, valid SVG."),
    ],
    faq: [
      { q: "Is it safe to paste SVG?", a: "This tool sanitizes markup before inserting it into the page. Still avoid pasting SVGs from untrusted sources into any tool." },
    ],
  },
  {
    slug: "collage-maker",
    name: "Collage Maker",
    category: "image",
    module: "image",
    icon: "layout-grid",
    title: "Collage Maker — Combine Images into One Picture",
    description:
      "Arrange multiple images in a clean grid, adjust spacing, background and corner radius, then download a single PNG or JPEG.",
    keywords: ["collage maker", "photo collage online", "combine images", "image grid maker"],
    intro:
      "Drop up to nine images, pick a grid, tune the spacing and download a single composed image. All composition happens on canvas.",
    features: [
      f("Automatic grids", "1–9 images with balanced layouts."),
      f("Styling", "Spacing, background color and rounded corners."),
      f("Reorder", "Move images with arrow buttons."),
      f("Export", "PNG and JPEG at up to 2400px."),
    ],
    faq: [
      { q: "Are my photos uploaded?", a: "No. Files are decoded and composed in your browser." },
    ],
  },
  {
    slug: "image-compressor",
    name: "Image Compressor",
    category: "image",
    module: "image",
    icon: "archive",
    title: "Image Compressor — Reduce Image Size Locally",
    description:
      "Compress JPEG, PNG and WebP images by adjusting quality and dimensions. See the before/after size immediately.",
    keywords: ["image compressor", "compress image online", "reduce image size", "jpeg compressor"],
    intro:
      "Shrink images before uploading them to a site. Choose a quality level and optional maximum width, then compare the original and compressed sizes.",
    features: [
      f("Quality slider", "Fine control from 10% to 100%."),
      f("Size comparison", "See the exact byte savings."),
      f("Dimension cap", "Resize and compress in one step."),
      f("Local processing", "No upload limits or queues."),
    ],
    faq: [
      { q: "What quality should I use?", a: "For photos, 70–80% JPEG quality is usually indistinguishable at normal viewing sizes. Logos and screenshots compress better as PNG or WebP." },
    ],
  },
  {
    slug: "image-resizer",
    name: "Image Resizer",
    category: "image",
    module: "image",
    icon: "maximize",
    title: "Image Resizer — Resize Images to Exact Dimensions",
    description:
      "Resize any image by width, height or percentage with aspect-ratio lock. Export PNG, JPEG or WebP without uploading.",
    keywords: ["image resizer", "resize image online", "change image dimensions", "scale image"],
    intro:
      "Set a width, a height or a percentage. Aspect ratio stays locked unless you unlock it. The resized image is generated locally at full quality.",
    features: [
      f("Ratio lock", "Avoid stretched images by default."),
      f("Percentage mode", "Scale up or down in one step."),
      f("Background fill", "Choose a color when padding is needed."),
      f("Instant download", "PNG, JPEG or WebP."),
    ],
    faq: [
      { q: "Does resizing up lose quality?", a: "Yes. Enlarging cannot invent detail. For print, start from the largest source you have." },
    ],
  },
  {
    slug: "contrast-checker",
    name: "WCAG Contrast Checker",
    category: "a11y",
    module: "a11y",
    icon: "eye",
    title: "WCAG Contrast Checker — AA & AAA for Text and UI",
    description:
      "Check any two colors against WCAG 2.2 contrast requirements for normal text, large text and UI components, with one-click fixing.",
    keywords: ["contrast checker", "wcag contrast", "color contrast checker", "accessible colors"],
    intro:
      "Enter a text and background color to get the exact contrast ratio and pass/fail results for AA and AAA at normal and large sizes.",
    features: [
      f("WCAG 2.2 math", "Relative luminance per the specification."),
      f("AA & AAA", "Normal text and large text thresholds."),
      f("UI components", "The 3:1 non-text requirement."),
      f("Fix button", "Nudge the foreground until it passes."),
    ],
    faq: [
      { q: "What ratio do I need?", a: "4.5:1 for normal text at AA, 3:1 for large text, and 3:1 for essential UI graphics. AAA raises those to 7:1 and 4.5:1." },
      { q: "What counts as large text?", a: "18pt (24px) regular, or 14pt (18.66px) bold and above." },
    ],
  },
  {
    slug: "color-blindness-simulator",
    name: "Color Blindness Simulator",
    category: "a11y",
    module: "a11y",
    icon: "eye-off",
    title: "Color Blindness Simulator — Protanopia, Deuteranopia & More",
    description:
      "Simulate protanopia, deuteranopia, tritanopia and achromatopsia for any color or uploaded image, entirely in your browser.",
    keywords: ["color blindness simulator", "colorblind test", "deuteranopia simulator", "cvd simulator"],
    intro:
      "See your colors through different color vision types. Apply simulation to a swatch palette or a full image and check whether information survives.",
    features: [
      f("Four simulations", "Protanopia, deuteranopia, tritanopia and achromatopsia."),
      f("Palette + image", "Test colors and real screenshots."),
      f("Side-by-side", "Compare original and simulated."),
      f("Local processing", "Images are never uploaded."),
    ],
    faq: [
      { q: "How common is color blindness?", a: "Roughly 1 in 12 men and 1 in 200 women have some form of red-green color vision deficiency." },
      { q: "Does this replace user testing?", a: "No. Simulation is a fast check; real users with different vision remain the best test." },
    ],
  },
  {
    slug: "palette-accessibility",
    name: "Palette Accessibility Checker",
    category: "a11y",
    module: "a11y",
    icon: "check-circle",
    title: "Palette Accessibility Checker — Audit a Whole Palette",
    description:
      "Audit an entire palette at once: contrast against white and black, pairwise readability and color-blind separation.",
    keywords: ["palette accessibility checker", "palette contrast audit", "accessible palette", "wcag palette"],
    intro:
      "A palette is only useful if all its colors can carry text. This audit scores every color against common surfaces and flags weak pairings.",
    features: [
      f("Full matrix", "Every color against every other color."),
      f("Surface checks", "White and near-black backgrounds."),
      f("CVD preview", "Spot colors that collapse under simulation."),
      f("Actionable fixes", "Suggested adjusted colors that pass."),
    ],
    faq: [
      { q: "Does every palette color need 4.5:1?", a: "No. Only colors used for body text need the full ratio. Decorative colors have no contrast requirement." },
    ],
  },
  {
    slug: "accessible-color-generator",
    name: "Accessible Color Generator",
    category: "a11y",
    module: "a11y",
    icon: "shield",
    title: "Accessible Color Generator — Palettes That Pass WCAG",
    description:
      "Generate a palette where every text/background pair meets a chosen WCAG target. Lock brand colors and let the engine fix the rest.",
    keywords: ["accessible color generator", "wcag compliant palette", "accessible palette generator", "contrast safe colors"],
    intro:
      "Start with a brand color and a contrast target. The generator builds a palette and adjusts each role until text passes against its surface.",
    features: [
      f("Target selectable", "3:1, 4.5:1 or 7:1."),
      f("Role-aware", "Separate surface, text and accent roles."),
      f("Brand color lock", "Keep the hue while the engine shifts lightness."),
      f("Verified output", "Every pair is checked, not assumed."),
    ],
    faq: [
      { q: "Can a brand color always pass?", a: "No. Very light or very saturated brand colors may need a darker variant for text. The tool keeps the hue and adjusts lightness." },
    ],
  },
  {
    slug: "palette-visualizer",
    name: "Live Palette Visualizer",
    category: "design",
    module: "design",
    icon: "monitor",
    title: "Live Palette Visualizer — Website, App & Brand Mockups",
    description:
      "Preview a palette in nine real layouts: website, mobile app, dashboard, branding, typography, poster, business card, chart and illustration.",
    keywords: ["palette visualizer", "color palette preview", "palette mockup", "ui color preview"],
    intro:
      "Colors behave differently in context. Preview the same palette as a website, app, dashboard, poster and more before committing.",
    features: [
      f("Nine contexts", "Web, mobile, dashboard, branding, type, poster, card, chart and illustration."),
      f("Editable palette", "Change colors and see every mockup update."),
      f("Light and dark", "Toggle the mockup surface independently of the site theme."),
      f("Share", "Copy a link that restores the palette."),
    ],
    faq: [
      { q: "Why preview multiple layouts?", a: "A palette that works on a landing page may fail in a dense dashboard. Context reveals contrast and hierarchy problems early." },
    ],
  },
  {
    slug: "tailwind-colors",
    name: "Tailwind Color Generator",
    category: "design",
    module: "design",
    icon: "wind",
    title: "Tailwind Color Generator — 50–950 Scales & Config",
    description:
      "Turn any color into a Tailwind-ready 50–950 scale. Copy a config for Tailwind v3 or CSS variables for v4.",
    keywords: ["tailwind color generator", "tailwind colors", "tailwind palette", "tailwind color scale"],
    intro:
      "Create a full Tailwind color scale from one brand color. Every step is generated in OKLCH for even perceptual spacing, then exported in the format your Tailwind version expects.",
    features: [
      f("11 steps", "50 through 950, ready for utilities."),
      f("v3 and v4 output", "Config object or CSS-first theme variables."),
      f("Preview", "See the scale and sample components."),
      f("Copy or download", "One click for either format."),
    ],
    faq: [
      { q: "Can I use this with Tailwind v4?", a: "Yes. Copy the @theme block and define your scale with CSS variables." },
      { q: "Why not use Tailwind's built-in colors?", a: "A brand-specific scale stays consistent with your logo and avoids the familiar default-color look." },
    ],
  },
  {
    slug: "css-variables",
    name: "CSS Variables Generator",
    category: "design",
    module: "design",
    icon: "code",
    title: "CSS Variables Generator — :root Custom Properties",
    description:
      "Turn a palette into clean CSS custom properties with light and dark themes, semantic names and copy-ready output.",
    keywords: ["css variables generator", "css custom properties", "palette to css", "generate css variables"],
    intro:
      "Generate a consistent variable set for surfaces, text, borders and accents. Semantic names make the palette easier to maintain than raw hex values.",
    features: [
      f("Semantic naming", "--color-primary, --color-surface and friends."),
      f("Light + dark", "Two blocks generated from one palette."),
      f("Prefix control", "Match your project's convention."),
      f("Copy or download", "CSS and SCSS."),
    ],
    faq: [
      { q: "Should I use hex or OKLCH in CSS variables?", a: "Hex is the safest baseline. OKLCH is better for programmatic lightening and darkening, and is supported in all modern browsers." },
    ],
  },
  {
    slug: "design-tokens",
    name: "Design Token Generator",
    category: "design",
    module: "design",
    icon: "box",
    title: "Design Token Generator — JSON, CSS, JS & Platform Exports",
    description:
      "Create a structured design-token set from a palette and export W3C JSON, CSS, SCSS, JavaScript, TypeScript, Android XML, Flutter and SwiftUI.",
    keywords: ["design token generator", "design tokens json", "color tokens", "w3c design tokens"],
    intro:
      "Design tokens are the contract between design and code. Build a token set with color, surface and text roles, then export it for every platform you ship.",
    features: [
      f("W3C format", "Follows the Design Tokens Community Group shape."),
      f("Role-based", "Primary, secondary, accent, surface, text and border."),
      f("Seven exports", "JSON, CSS, SCSS, JS, TS, Android and SwiftUI."),
      f("Editable values", "Rename roles and adjust colors."),
    ],
    faq: [
      { q: "What is a design token?", a: "A named design decision, such as color.text.primary, stored in a platform-neutral format and transformed for each platform." },
    ],
  },
  {
    slug: "fonts-explorer",
    name: "Free Fonts Explorer",
    category: "design",
    module: "design",
    icon: "type",
    title: "Free Fonts Explorer — Google Fonts Specimens & Pairings",
    description:
      "Browse popular free fonts from Google Fonts, preview custom text at any size and copy the embed link or CSS family stack.",
    keywords: ["free fonts", "google fonts explorer", "font preview", "web font library"],
    intro:
      "Preview open-source fonts with your own text. Fonts load from Google Fonts on demand; the page stays fast and falls back cleanly when offline.",
    features: [
      f("Live specimens", "Your text, your size, real rendering."),
      f("Category filters", "Sans, serif, display, mono and handwriting."),
      f("Copy embed code", "The exact Google Fonts link tag."),
      f("Pairing suggestions", "Jump straight to a matching font."),
    ],
    faq: [
      { q: "Are these fonts free?", a: "Every font listed is open source and available from Google Fonts under its own license. Check the font's license for embedding and redistribution." },
      { q: "Do fonts load when offline?", a: "No. The page falls back to system fonts until a connection is available; font files are not bundled." },
    ],
  },
  {
    slug: "font-pairing",
    name: "Font Pairing Generator",
    category: "design",
    module: "design",
    icon: "link",
    title: "Font Pairing Generator — Heading & Body Combinations",
    description:
      "Generate and preview heading/body font pairings from a curated list of open-source families, with live samples and copy-ready embed code.",
    keywords: ["font pairing generator", "font combinations", "google font pairs", "heading body fonts"],
    intro:
      "Pairing fonts is mostly contrast plus restraint. This generator combines a display or serif heading with a readable body face and shows both in context.",
    features: [
      f("Curated pairs", "Combinations that are known to work."),
      f("Live preview", "Headline, subhead and body together."),
      f("Shuffle", "Cycle pairs without reloading."),
      f("Copy embed", "Both families in one link tag."),
    ],
    faq: [
      { q: "How many fonts should a website use?", a: "Two is usually enough: one for headings and one for body. A third can work for code or accents." },
    ],
  },
];

export const TOOL_BY_SLUG = Object.fromEntries(TOOLS.map((t) => [t.slug, t]));

export function toolsByCategory(category) {
  return TOOLS.filter((t) => t.category === category);
}

export function relatedTools(slug, count = 4) {
  const tool = TOOL_BY_SLUG[slug];
  if (!tool) return [];
  const same = TOOLS.filter((t) => t.category === tool.category && t.slug !== slug);
  const rest = TOOLS.filter((t) => t.category !== tool.category);
  return same.concat(rest).slice(0, count);
}
