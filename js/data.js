/* Static data: named colors, curated palettes, gradients, fonts and color meanings.
   Loaded as a classic script before the ES modules. Exposes window.StudioData. */
(function (global) {
  "use strict";

  var NAMED = (
    "aliceblue:f0f8ff,antiquewhite:faebd7,aqua:00ffff,aquamarine:7fffd4,azure:f0ffff," +
    "beige:f5f5dc,bisque:ffe4c4,black:000000,blanchedalmond:ffebcd,blue:0000ff," +
    "blueviolet:8a2be2,brown:a52a2a,burlywood:deb887,cadetblue:5f9ea0,chartreuse:7fff00," +
    "chocolate:d2691e,coral:ff7f50,cornflowerblue:6495ed,cornsilk:fff8dc,crimson:dc143c," +
    "cyan:00ffff,darkblue:00008b,darkcyan:008b8b,darkgoldenrod:b8860b,darkgray:a9a9a9," +
    "darkgreen:006400,darkkhaki:bdb76b,darkmagenta:8b008b,darkolivegreen:556b2f,darkorange:ff8c00," +
    "darkorchid:9932cc,darkred:8b0000,darksalmon:e9967a,darkseagreen:8fbc8f,darkslateblue:483d8b," +
    "darkslategray:2f4f4f,darkturquoise:00ced1,darkviolet:9400d3,deeppink:ff1493,deepskyblue:00bfff," +
    "dimgray:696969,dodgerblue:1e90ff,firebrick:b22222,floralwhite:fffaf0,forestgreen:228b22," +
    "fuchsia:ff00ff,gainsboro:dcdcdc,ghostwhite:f8f8ff,gold:ffd700,goldenrod:daa520," +
    "gray:808080,green:008000,greenyellow:adff2f,honeydew:f0fff0,hotpink:ff69b4," +
    "indianred:cd5c5c,indigo:4b0082,ivory:fffff0,khaki:f0e68c,lavender:e6e6fa," +
    "lavenderblush:fff0f5,lawngreen:7cfc00,lemonchiffon:fffacd,lightblue:add8e6,lightcoral:f08080," +
    "lightcyan:e0ffff,lightgoldenrodyellow:fafad2,lightgray:d3d3d3,lightgreen:90ee90,lightpink:ffb6c1," +
    "lightsalmon:ffa07a,lightseagreen:20b2aa,lightskyblue:87cefa,lightslategray:778899,lightsteelblue:b0c4de," +
    "lightyellow:ffffe0,lime:00ff00,limegreen:32cd32,linen:faf0e6,magenta:ff00ff," +
    "maroon:800000,mediumaquamarine:66cdaa,mediumblue:0000cd,mediumorchid:ba55d3,mediumpurple:9370db," +
    "mediumseagreen:3cb371,mediumslateblue:7b68ee,mediumspringgreen:00fa9a,mediumturquoise:48d1cc,mediumvioletred:c71585," +
    "midnightblue:191970,mintcream:f5fffa,mistyrose:ffe4e1,moccasin:ffe4b5,navajowhite:ffdead," +
    "navy:000080,oldlace:fdf5e6,olive:808000,olivedrab:6b8e23,orange:ffa500," +
    "orangered:ff4500,orchid:da70d6,palegoldenrod:eee8aa,palegreen:98fb98,paleturquoise:afeeee," +
    "palevioletred:db7093,papayawhip:ffefd5,peachpuff:ffdab9,peru:cd853f,pink:ffc0cb," +
    "plum:dda0dd,powderblue:b0e0e6,purple:800080,rebeccapurple:663399,red:ff0000," +
    "rosybrown:bc8f8f,royalblue:4169e1,saddlebrown:8b4513,salmon:fa8072,sandybrown:f4a460," +
    "seagreen:2e8b57,seashell:fff5ee,sienna:a0522d,silver:c0c0c0,skyblue:87ceeb," +
    "slateblue:6a5acd,slategray:708090,snow:fffafa,springgreen:00ff7f,steelblue:4682b4," +
    "tan:d2b48c,teal:008080,thistle:d8bfd8,tomato:ff6347,turquoise:40e0d0," +
    "violet:ee82ee,wheat:f5deb3,white:ffffff,whitesmoke:f5f5f5,yellow:ffff00,yellowgreen:9acd32," +
    "grey:808080,darkgrey:a9a9a9,darkslategrey:2f4f4f,dimgrey:696969,lightgrey:d3d3d3," +
    "lightslategrey:778899,slategrey:708090"
  ).split(",").map(function (pair) {
    var p = pair.split(":");
    return { name: p[0].replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }), hex: "#" + p[1].toUpperCase(), source: "css" };
  });

  var PALETTES = [
    { name: "Coastal Calm", mood: "cool", colors: ["#0B3C5D", "#328CC1", "#D9B310", "#F6F7EB", "#1D2731"], tags: ["ocean", "professional", "calm"] },
    { name: "Peach Sorbet", mood: "warm", colors: ["#FDF0E0", "#F7C59F", "#EF8A72", "#C95D63", "#5C374C"], tags: ["pastel", "friendly", "food"] },
    { name: "Midnight Neon", mood: "dark", colors: ["#0B0C10", "#1F2833", "#45A29E", "#66FCF1", "#C5C6C7"], tags: ["tech", "gaming", "dark"] },
    { name: "Forest Floor", mood: "earthy", colors: ["#2D3A2E", "#4F6F52", "#86A789", "#D2E3C8", "#F6F1E9"], tags: ["nature", "organic", "wellness"] },
    { name: "Berry Studio", mood: "vivid", colors: ["#2B0F3A", "#6B2D8B", "#C0448F", "#F27EA9", "#FFE3EC"], tags: ["creative", "bold", "beauty"] },
    { name: "Citrus Pop", mood: "warm", colors: ["#FFF3B0", "#FFD166", "#FF9F1C", "#EF476F", "#073B4C"], tags: ["playful", "energy", "food"] },
    { name: "Slate & Sand", mood: "neutral", colors: ["#3E4A56", "#7A8A99", "#C4B7A6", "#E8DFD3", "#F7F3EE"], tags: ["minimal", "editorial", "interior"] },
    { name: "Blueprint", mood: "cool", colors: ["#001F3F", "#0A4D8C", "#3FA7D6", "#8ED1FC", "#EAF6FF"], tags: ["tech", "saas", "trust"] },
    { name: "Rosewater", mood: "pastel", colors: ["#FDE2E4", "#FAD2E1", "#E2ECE9", "#BEE1E6", "#8E9AAF"], tags: ["soft", "wellness", "wedding"] },
    { name: "Espresso", mood: "earthy", colors: ["#2C1B18", "#5C3D2E", "#A47148", "#D9B08C", "#F2E5D7"], tags: ["cafe", "craft", "cozy"] },
    { name: "Electric Violet", mood: "vivid", colors: ["#10002B", "#3C096C", "#7B2CBF", "#C77DFF", "#E0AAFF"], tags: ["music", "nightlife", "bold"] },
    { name: "Sage Kitchen", mood: "earthy", colors: ["#344E41", "#588157", "#A3B18A", "#DAD7CD", "#FFFCF2"], tags: ["organic", "food", "calm"] },
    { name: "Harbor Light", mood: "cool", colors: ["#1B2A41", "#324A5F", "#CCC9DC", "#F3F4F6", "#FCA311"], tags: ["maritime", "professional", "contrast"] },
    { name: "Terracotta Sun", mood: "warm", colors: ["#9C3D1E", "#C96C3B", "#E9A178", "#F6D7B0", "#FFF8EC"], tags: ["travel", "craft", "warm"] },
    { name: "Mint Condition", mood: "pastel", colors: ["#D8F3DC", "#B7E4C7", "#95D5B2", "#52B788", "#1B4332"], tags: ["health", "fresh", "finance"] },
    { name: "Candy Shop", mood: "vivid", colors: ["#FF99C8", "#FCF6BD", "#D0F4DE", "#A9DEF9", "#E4C1F9"], tags: ["kids", "playful", "pastel"] },
    { name: "Monochrome", mood: "neutral", colors: ["#0D0D0D", "#404040", "#808080", "#BFBFBF", "#F2F2F2"], tags: ["minimal", "portfolio", "editorial"] },
    { name: "Desert Dusk", mood: "warm", colors: ["#3D2C2E", "#7A4E48", "#B5838D", "#E5989B", "#FFCDB2"], tags: ["sunset", "beauty", "warm"] },
    { name: "Deep Space", mood: "dark", colors: ["#03071E", "#370617", "#6A040F", "#DC2F02", "#FFBA08"], tags: ["bold", "gaming", "contrast"] },
    { name: "Linen & Ink", mood: "neutral", colors: ["#1F1B16", "#4A4037", "#8A7A66", "#D8CDBD", "#F7F2EA"], tags: ["editorial", "fashion", "minimal"] },
    { name: "Polar Night", mood: "cool", colors: ["#2E3440", "#3B4252", "#4C566A", "#88C0D0", "#ECEFF4"], tags: ["developer", "dark", "calm"] },
    { name: "Turmeric", mood: "warm", colors: ["#7F4F24", "#936639", "#C08552", "#E6B566", "#FFF3D6"], tags: ["food", "culture", "warm"] },
    { name: "Sea Glass", mood: "cool", colors: ["#0F4C5C", "#2A6F77", "#5FA8A0", "#A8DADC", "#F1FAEE"], tags: ["wellness", "coastal", "fresh"] },
    { name: "Neon Arcade", mood: "vivid", colors: ["#0D0221", "#261447", "#F706CF", "#00E5FF", "#FCFF4B"], tags: ["gaming", "retro", "bold"] },
    { name: "Clay & Cream", mood: "earthy", colors: ["#3B2F2F", "#6F4E37", "#B08968", "#E6CCB2", "#FAF0E6"], tags: ["craft", "cozy", "interior"] },
    { name: "Arctic Blue", mood: "cool", colors: ["#012A4A", "#01497C", "#2A6F97", "#89C2D9", "#EAF4F8"], tags: ["health", "tech", "trust"] },
    { name: "Cherry Soda", mood: "vivid", colors: ["#590D22", "#A4133C", "#FF4D6D", "#FF8FA3", "#FFE5EC"], tags: ["food", "playful", "bold"] },
    { name: "Olive Grove", mood: "earthy", colors: ["#283618", "#606C38", "#A3B18A", "#DDE5B6", "#FEFAE0"], tags: ["organic", "nature", "calm"] },
    { name: "Cosmic Latte", mood: "neutral", colors: ["#3A3431", "#6E6259", "#A99F96", "#DCD3CB", "#FFF8F0"], tags: ["minimal", "tech", "warm"] },
    { name: "Electric Lime", mood: "vivid", colors: ["#1A1A1A", "#2B2B2B", "#B9FF66", "#DFFF9E", "#F7FFF0"], tags: ["sport", "energy", "bold"] },
    { name: "Dusty Rose", mood: "pastel", colors: ["#46323A", "#8A5A68", "#C08B9A", "#E5C4CB", "#FFF0F3"], tags: ["beauty", "wedding", "soft"] },
    { name: "Cobalt", mood: "cool", colors: ["#03045E", "#023E8A", "#0077B6", "#90E0EF", "#CAF0F8"], tags: ["tech", "finance", "trust"] },
    { name: "Autumn Market", mood: "warm", colors: ["#442D1C", "#9C5A2C", "#D98E36", "#F2C14E", "#FFF4D6"], tags: ["food", "seasonal", "warm"] },
    { name: "Fern", mood: "earthy", colors: ["#1B2E1F", "#31572C", "#5A8F3D", "#A7C957", "#F2E8CF"], tags: ["nature", "garden", "fresh"] },
    { name: "Lavender Haze", mood: "pastel", colors: ["#2E1A47", "#5B3A8E", "#9B72CF", "#CDB4DB", "#F3E8FF"], tags: ["beauty", "wellness", "soft"] },
    { name: "Sunset Drive", mood: "warm", colors: ["#2B124C", "#7B2D8E", "#D34E8A", "#FF8C61", "#FFD166"], tags: ["retro", "travel", "bold"] },
    { name: "Office Green", mood: "neutral", colors: ["#1E2D24", "#37513F", "#7A9A7E", "#C6D8C4", "#F4F8F1"], tags: ["finance", "corporate", "calm"] },
    { name: "Ceramic", mood: "neutral", colors: ["#4A4238", "#8C7A6B", "#C9B8A8", "#E8DED2", "#FBF7F2"], tags: ["interior", "craft", "minimal"] },
    { name: "Ultraviolet", mood: "dark", colors: ["#0B0014", "#2B0B3F", "#6A00F4", "#B100E8", "#F20089"], tags: ["music", "nightlife", "bold"] },
    { name: "Soft Serve", mood: "pastel", colors: ["#FFF1E6", "#FDE2E4", "#E2ECE9", "#D6E2E9", "#B8C0FF"], tags: ["kids", "food", "soft"] },
  ];

  var GRADIENTS = [
    { name: "Aurora", from: "#00C9FF", to: "#92FE9D", angle: 135, mood: "cool" },
    { name: "Sunset Boulevard", from: "#FF512F", to: "#F09819", angle: 120, mood: "warm" },
    { name: "Deep Ocean", from: "#2E3192", to: "#1BFFFF", angle: 45, mood: "cool" },
    { name: "Cotton Candy", from: "#FFB6C1", to: "#B8C0FF", angle: 135, mood: "pastel" },
    { name: "Lime Light", from: "#A8E063", to: "#56AB2F", angle: 90, mood: "fresh" },
    { name: "Berry Nice", from: "#DA22FF", to: "#9733EE", angle: 135, mood: "vivid" },
    { name: "Golden Hour", from: "#FDC830", to: "#F37335", angle: 120, mood: "warm" },
    { name: "Mint Chip", from: "#D9F7BE", to: "#52C41A", angle: 160, mood: "fresh" },
    { name: "Nightfall", from: "#0F2027", to: "#2C5364", angle: 180, mood: "dark" },
    { name: "Peach Tea", from: "#FFD3A5", to: "#FD6585", angle: 135, mood: "warm" },
    { name: "Blue Raspberry", from: "#00D2FF", to: "#3A7BD5", angle: 90, mood: "cool" },
    { name: "Grape Soda", from: "#8E2DE2", to: "#4A00E0", angle: 135, mood: "vivid" },
    { name: "Sunkissed", from: "#FCEABB", to: "#F8B500", angle: 120, mood: "warm" },
    { name: "Emerald City", from: "#11998E", to: "#38EF7D", angle: 135, mood: "fresh" },
    { name: "Rose Gold", from: "#F4C4F3", to: "#FC67FA", angle: 135, mood: "pastel" },
    { name: "Steel", from: "#485563", to: "#29323C", angle: 180, mood: "dark" },
    { name: "Tangerine", from: "#F7971E", to: "#FFD200", angle: 90, mood: "warm" },
    { name: "Periwinkle", from: "#B3FFAB", to: "#12FFF7", angle: 160, mood: "cool" },
    { name: "Plum Velvet", from: "#41295A", to: "#2F0743", angle: 180, mood: "dark" },
    { name: "Coral Reef", from: "#FF9966", to: "#FF5E62", angle: 120, mood: "warm" },
    { name: "Frost", from: "#E0EAFC", to: "#CFDEF3", angle: 135, mood: "pastel" },
    { name: "Forest", from: "#5A3F37", to: "#2C7744", angle: 160, mood: "earthy" },
    { name: "Hyper", from: "#FC466B", to: "#3F5EFB", angle: 135, mood: "vivid" },
    { name: "Sand Dune", from: "#EACDA3", to: "#D6AE7B", angle: 120, mood: "earthy" },
    { name: "Ice", from: "#83A4D4", to: "#B6FBFF", angle: 160, mood: "cool" },
    { name: "Mango", from: "#FFE259", to: "#FFA751", angle: 90, mood: "warm" },
    { name: "Orchid", from: "#DA22FF", to: "#9733EE", angle: 160, mood: "vivid" },
    { name: "Slate", from: "#BDC3C7", to: "#2C3E50", angle: 180, mood: "dark" },
    { name: "Bubblegum", from: "#FF9A9E", to: "#FECFEF", angle: 135, mood: "pastel" },
    { name: "Northern Lights", from: "#43CEA2", to: "#185A9D", angle: 135, mood: "cool" },
  ];

  var FONTS = [
    { name: "Inter", cat: "sans", stack: "'Inter', system-ui, sans-serif", weights: "400,500,600,700,800", note: "Neutral UI workhorse with excellent legibility." },
    { name: "Manrope", cat: "sans", stack: "'Manrope', system-ui, sans-serif", weights: "400,500,600,700,800", note: "Geometric sans with a friendly, modern feel." },
    { name: "Space Grotesk", cat: "sans", stack: "'Space Grotesk', system-ui, sans-serif", weights: "400,500,600,700", note: "Techy display sans with quirky details." },
    { name: "DM Sans", cat: "sans", stack: "'DM Sans', system-ui, sans-serif", weights: "400,500,700", note: "Low-contrast geometric sans, great for product UI." },
    { name: "Plus Jakarta Sans", cat: "sans", stack: "'Plus Jakarta Sans', system-ui, sans-serif", weights: "400,500,600,700,800", note: "Contemporary sans built for interfaces." },
    { name: "Outfit", cat: "sans", stack: "'Outfit', system-ui, sans-serif", weights: "300,400,500,600,700", note: "Clean geometric display with wide proportions." },
    { name: "Sora", cat: "sans", stack: "'Sora', system-ui, sans-serif", weights: "400,500,600,700", note: "Crisp tech sans for startups and SaaS." },
    { name: "Work Sans", cat: "sans", stack: "'Work Sans', system-ui, sans-serif", weights: "400,500,600,700", note: "Optimized for screen text at small sizes." },
    { name: "Playfair Display", cat: "serif", stack: "'Playfair Display', Georgia, serif", weights: "400,500,600,700,800", note: "High-contrast editorial serif for headlines." },
    { name: "Lora", cat: "serif", stack: "'Lora', Georgia, serif", weights: "400,500,600,700", note: "Well-balanced serif for body copy and blogs." },
    { name: "Merriweather", cat: "serif", stack: "'Merriweather', Georgia, serif", weights: "300,400,700", note: "Sturdy reading serif designed for screens." },
    { name: "Fraunces", cat: "serif", stack: "'Fraunces', Georgia, serif", weights: "400,500,600,700", note: "Expressive old-style serif with optical sizes." },
    { name: "Cormorant Garamond", cat: "serif", stack: "'Cormorant Garamond', Georgia, serif", weights: "300,400,500,600,700", note: "Elegant display serif for luxury and editorial." },
    { name: "Source Serif 4", cat: "serif", stack: "'Source Serif 4', Georgia, serif", weights: "400,600,700", note: "Readable serif with a contemporary tone." },
    { name: "Bricolage Grotesque", cat: "display", stack: "'Bricolage Grotesque', system-ui, sans-serif", weights: "400,600,700", note: "Characterful display face for bold headlines." },
    { name: "Clash Display", cat: "display", stack: "'Clash Display', system-ui, sans-serif", weights: "400,500,600,700", note: "Editorial display sans with tight spacing." },
    { name: "Bebas Neue", cat: "display", stack: "'Bebas Neue', Impact, sans-serif", weights: "400", note: "Condensed all-caps poster face." },
    { name: "Abril Fatface", cat: "display", stack: "'Abril Fatface', Georgia, serif", weights: "400", note: "Heavy high-contrast display serif." },
    { name: "Archivo Black", cat: "display", stack: "'Archivo Black', system-ui, sans-serif", weights: "400", note: "Ultra-bold sans for punchy headlines." },
    { name: "JetBrains Mono", cat: "mono", stack: "'JetBrains Mono', ui-monospace, monospace", weights: "400,500,700", note: "Code font with tall x-height and clear glyphs." },
    { name: "IBM Plex Mono", cat: "mono", stack: "'IBM Plex Mono', ui-monospace, monospace", weights: "400,500,600,700", note: "Technical mono with a humanist touch." },
    { name: "Fira Code", cat: "mono", stack: "'Fira Code', ui-monospace, monospace", weights: "400,500,700", note: "Monospace with programming ligatures." },
    { name: "Caveat", cat: "hand", stack: "'Caveat', cursive", weights: "400,500,600,700", note: "Casual handwriting for annotations." },
    { name: "Dancing Script", cat: "hand", stack: "'Dancing Script', cursive", weights: "400,500,600,700", note: "Lively script for invitations and accents." },
    { name: "Pacifico", cat: "hand", stack: "'Pacifico', cursive", weights: "400", note: "Retro surf-style script." },
    { name: "Kalam", cat: "hand", stack: "'Kalam', cursive", weights: "300,400,700", note: "Friendly informal handwriting." },
  ];

  var PAIRS = [
    { heading: "Playfair Display", body: "Inter", why: "Editorial contrast: high-contrast serif headlines with a neutral UI body." },
    { heading: "Space Grotesk", body: "DM Sans", why: "Techy headlines balanced by a quiet geometric body." },
    { heading: "Fraunces", body: "Work Sans", why: "Expressive serif display with a dependable reading face." },
    { heading: "Bricolage Grotesque", body: "Manrope", why: "Personality at the top, calm and legible below." },
    { heading: "Abril Fatface", body: "Lora", why: "Luxury pairing with strong display contrast." },
    { heading: "Archivo Black", body: "Source Serif 4", why: "Bold sans headlines with a warm serif body." },
    { heading: "Cormorant Garamond", body: "Plus Jakarta Sans", why: "Classic elegance meets modern product UI." },
    { heading: "Sora", body: "Inter", why: "Safe SaaS pairing with distinct but related voices." },
    { heading: "Bebas Neue", body: "Merriweather", why: "Poster headlines with a sturdy editorial body." },
    { heading: "Caveat", body: "Inter", why: "Handwritten accent with maximum body legibility." },
    { heading: "Outfit", body: "Lora", why: "Geometric display paired with a readable serif." },
    { heading: "Clash Display", body: "Work Sans", why: "Fashion-forward headlines, neutral supporting text." },
  ];

  var MEANINGS = {
    red: { label: "Red", assoc: "energy, urgency, passion, appetite", use: "Use for destructive actions, sale badges and food brands. Avoid large red fields for long reading." },
    orange: { label: "Orange", assoc: "warmth, playfulness, creativity, value", use: "Works well for friendly calls to action and lifestyle brands. Pair with dark text for contrast." },
    yellow: { label: "Yellow", assoc: "optimism, attention, caution, sunshine", use: "Excellent for highlights, poor for body text. Darken it for accessible text use." },
    green: { label: "Green", assoc: "growth, health, money, calm", use: "Natural fit for finance, wellness and success states. Check contrast on white." },
    teal: { label: "Teal", assoc: "balance, clarity, sophistication", use: "A calm alternative to blue; works in medical and SaaS interfaces." },
    blue: { label: "Blue", assoc: "trust, stability, technology, calm", use: "The default corporate and link color. Differentiate primary and link blues carefully." },
    purple: { label: "Purple", assoc: "creativity, luxury, imagination", use: "Strong for creative tools and premium products. Large fields can feel heavy." },
    pink: { label: "Pink", assoc: "care, playfulness, romance, boldness", use: "Range from soft pastel to hot magenta changes the message entirely." },
    brown: { label: "Brown", assoc: "craft, earth, comfort, reliability", use: "Great for coffee, furniture and artisanal brands. Pair with cream rather than pure white." },
    neutral: { label: "Neutral", assoc: "clarity, restraint, professionalism", use: "Neutrals carry most of an interface. Warm and cool grays set different moods." },
  };

  function hueFamily(hex) {
    var o = global.ColorMath && global.ColorMath.hexToOklch ? global.ColorMath.hexToOklch(hex) : null;
    if (!o) return "neutral";
    if (o.C < 0.04) return "neutral";
    var h = o.H;
    if (h < 20 || h >= 345) return "red";
    if (h < 45) return "orange";
    if (h < 70) return "yellow";
    if (h < 160) return "green";
    if (h < 200) return "teal";
    if (h < 250) return "blue";
    if (h < 290) return "purple";
    return "pink";
  }

  global.StudioData = {
    NAMED: NAMED,
    PALETTES: PALETTES,
    GRADIENTS: GRADIENTS,
    FONTS: FONTS,
    PAIRS: PAIRS,
    MEANINGS: MEANINGS,
    hueFamily: hueFamily,
  };
})(typeof window !== "undefined" ? window : globalThis);
