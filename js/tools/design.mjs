/* Design & developer tools: visualizer, Tailwind, CSS variables, tokens, fonts, pairings. */
import { StudioUI, icon, toast } from "../shell.mjs";
import { S, D, $, colorField, sliderField, selectField, resultBox } from "./common.mjs";

const CM = window.ColorMath;

/* ---------- shared role mapping ---------- */
function rolesFor(colors, light) {
  const list = colors.slice().sort((a, b) => CM.luminance(a) - CM.luminance(b));
  const byChroma = colors.slice().sort((a, b) => (CM.hexToOklch(b)?.C || 0) - (CM.hexToOklch(a)?.C || 0));
  const bg = light ? list[list.length - 1] : list[0];
  const surface = light ? list[list.length - 2] || bg : list[1] || bg;
  const ink = light ? list[0] : list[list.length - 1];
  const muted = list[Math.floor(list.length / 2)];
  let primary = byChroma[0] || colors[0];
  let secondary = byChroma[1] || primary;
  let accent = byChroma[2] || secondary;
  if (primary === bg || primary === ink) primary = colors.find((c) => c !== bg && c !== ink) || primary;
  if (secondary === primary) secondary = colors.find((c) => c !== primary) || primary;
  if (accent === primary || accent === secondary) accent = colors.find((c) => c !== primary && c !== secondary) || secondary;
  return { bg, surface, ink, muted, primary, secondary, accent };
}

/* ---------- 35. visualizer ---------- */
function mountVisualizer(root) {
  const layouts = [
    ["website", "Website"], ["mobile", "Mobile app"], ["dashboard", "Dashboard"],
    ["branding", "Branding"], ["typography", "Typography"], ["poster", "Poster"],
    ["card", "Business card"], ["chart", "Chart"], ["illustration", "Illustration"],
  ];
  root.innerHTML = `
    <div class="tool-stack">
      <div class="panel">
        <div class="form-grid two">
          <div class="field"><label for="pvColors">Palette (hex, comma separated)</label>
            <input class="input mono" id="pvColors" value="" data-colors />
          </div>
          <div class="form-grid two">
            <div data-surface></div>
            <div data-layout></div>
          </div>
        </div>
        <div class="inline" style="margin-top:10px">
          <button class="btn btn-sm" data-shuffle>${icon("shuffle")} Random palette</button>
          <button class="btn btn-sm" data-save>${icon("save")} Save palette</button>
          <button class="btn btn-sm" data-copy>${icon("link")} Copy share link</button>
          <span class="note">Switch layouts to test the same colors in different contexts.</span>
        </div>
      </div>
      <div class="panel">
        <div class="mockup-frame">
          <div class="mockup-bar"><i></i><i></i><i></i><span data-url>palette-studio.app</span></div>
          <div class="mockup-body" data-stage></div>
        </div>
        <div data-palette-bar style="margin-top:12px"></div>
      </div>
    </div>`;
  const last = S.readJSON(S.KEY.last, {});
  let colors = (S.readShareHash().length ? S.readShareHash() : last.colors || ["#0B3C5D", "#328CC1", "#D9B310", "#F6F7EB", "#1D2731"]).slice(0, 8);
  let light = true, layout = "website";
  $("[data-colors]", root).value = colors.join(", ");
  $("[data-surface]", root).append(selectField("Surface", [["light", "Light"], ["dark", "Dark"]], "light", (v) => { light = v === "light"; render(); }).el);
  $("[data-layout]", root).append(selectField("Layout", layouts, layout, (v) => { layout = v; render(); }).el);
  $("[data-colors]", root).addEventListener("change", (e) => {
    const parsed = S.parsePalette(e.target.value);
    if (parsed.length >= 2) { colors = parsed; render(); }
    else toast("Enter at least two hex colors");
  });
  $("[data-shuffle]", root).addEventListener("click", () => {
    const p = D.PALETTES[Math.floor(Math.random() * D.PALETTES.length)];
    colors = p.colors.slice(); $("[data-colors]", root).value = colors.join(", "); render();
  });
  $("[data-save]", root).addEventListener("click", () => StudioUI.savePalette(colors, "Visualizer palette"));
  $("[data-copy]", root).addEventListener("click", () => StudioUI.copy(location.origin + location.pathname + "#palette=" + colors.map((c) => c.slice(1)).join("-")));
  function render() {
    const r = rolesFor(colors, light);
    const stage = $("[data-stage]", root);
    stage.innerHTML = mockups[layout](r);
    $("[data-url]", root).textContent = layouts.find(([k]) => k === layout)[1].toLowerCase() + ".palette-studio.app";
    $("[data-palette-bar]", root).innerHTML = `<div class="swatch-strip">${colors.map((c) => `<button class="swatch-chip" data-copy="${c}" style="background:${c};color:${S.textOn(c)}"><span class="sw-hex">${c.toUpperCase()}</span></button>`).join("")}</div>`;
    history.replaceState(null, "", location.pathname + "#palette=" + colors.map((c) => c.slice(1)).join("-"));
  }
  const e = S.esc;
  const mockups = {
    website: (r) => `<div style="color:${r.ink}">
      <div class="mock-nav"><span class="mk-logo">Acme Studio</span><b>Work</b><b>About</b><b>Journal</b><span class="mock-cta" style="background:${r.primary};color:${S.textOn(r.primary)}">Start a project</span></div>
      <div style="display:grid;grid-template-columns:1.15fr .85fr;gap:18px;align-items:center">
        <div><div class="mock-h">Design that feels<br><span style="color:${r.primary}">unmistakably yours.</span></div>
        <p class="mock-p">A brand, a product and a website that share one clear visual language.</p>
        <div class="inline" style="margin-top:12px"><span class="mock-cta" style="background:${r.primary};color:${S.textOn(r.primary)}">Get started</span><span class="mock-cta" style="border:1px solid ${r.ink};color:${r.ink}">See work</span></div></div>
        <div style="background:${r.surface};border-radius:14px;padding:16px;aspect-ratio:1.15;display:flex;flex-direction:column;justify-content:space-between">
          <span style="font-size:.6rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${r.muted}">Featured</span>
          <div style="display:flex;gap:5px;height:52%;align-items:flex-end"><i style="flex:1;height:58%;background:${r.primary};border-radius:5px"></i><i style="flex:1;height:92%;background:${r.secondary};border-radius:5px"></i><i style="flex:1;height:72%;background:${r.accent};border-radius:5px"></i></div>
          <strong style="font-size:.78rem">Brand system, 2026</strong>
        </div>
      </div>
      <div class="mock-cards">${[["Strategy", r.surface], ["Identity", r.primary], ["Digital", r.secondary]].map(([t, c]) => `<div class="mock-card" style="background:${c};color:${S.textOn(c)}">${t}<span>Case study</span></div>`).join("")}</div>
    </div>`,
    mobile: (r) => `<div class="phone" style="border-color:${r.ink};background:${r.bg}">
      <div class="notch"><i style="background:${r.ink}"></i></div>
      <div class="ph-body" style="color:${r.ink}">
        <div class="inline-between"><strong style="font-size:.82rem">Good morning</strong><span style="width:26px;height:26px;border-radius:50%;background:${r.primary}"></span></div>
        <div style="background:${r.primary};color:${S.textOn(r.primary)};border-radius:14px;padding:14px;margin-top:12px">
          <span style="font-size:.58rem;opacity:.8;text-transform:uppercase;letter-spacing:.12em">Today</span>
          <div style="font-size:1.35rem;font-weight:800;letter-spacing:-.04em;margin-top:4px">$2,480.00</div>
          <div style="font-size:.6rem;opacity:.8;margin-top:2px">+12.4% vs last week</div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
          ${[["Send", r.surface], ["Request", r.secondary], ["Cards", r.surface], ["More", r.surface]].map(([t, c], i) => `<div style="background:${c};color:${S.textOn(c)};border-radius:10px;padding:10px;font-size:.64rem;font-weight:700;min-height:52px;display:flex;align-items:flex-end">${t}</div>`).join("")}
        </div>
        <div style="margin-top:12px;background:${r.surface};border-radius:12px;padding:10px">
          <div style="font-size:.6rem;font-weight:700;color:${r.muted}">Recent activity</div>
          ${[["Coffee Lab","−$4.80"],["Studio rent","−$1,200"],["Client payment","+$3,400"]].map(([a,b])=>`<div class="inline-between" style="font-size:.58rem;padding:5px 0;border-bottom:1px solid ${r.ink}18"><span>${a}</span><b>${b}</b></div>`).join("")}
        </div>
        <div style="display:flex;justify-content:space-around;margin-top:12px;color:${r.muted};font-size:.7rem">⌂ ◐ ＋ ◎</div>
      </div>
    </div>`,
    dashboard: (r) => `<div class="dash" style="color:${r.ink}">
      <div class="dash-side" style="background:${r.surface}"><b style="color:${r.primary}">Pulse</b>${["Overview","Reports","Customers","Settings"].map((x,i)=>`<a href="#" style="${i===0?`background:${r.primary};color:${S.textOn(r.primary)};opacity:1`:""}">${x}</a>`).join("")}</div>
      <div class="dash-main">
        ${[["Revenue","$48.2k",r.primary],["Active users","12,940",r.secondary],["Churn","2.1%",r.accent]].map(([l,v,c])=>`<div class="dash-kpi" style="background:${c};color:${S.textOn(c)}"><span>${l}</span><strong>${v}</strong></div>`).join("")}
        <div class="dash-chart" style="background:${r.surface}">${[38,62,48,82,56,94,70,88,64,78,92,58].map((h,i)=>`<i style="height:${h}%;background:${i%3===0?r.primary:i%3===1?r.secondary:r.accent}"></i>`).join("")}</div>
      </div>
    </div>`,
    branding: (r) => `<div class="brand-sheet" style="color:${r.ink}">
      <div><div class="bs-logo">North<br>Harbor</div><div class="bs-sub" style="color:${r.muted}">Brand identity · 2026</div>
        <div style="font-size:.66rem;line-height:1.6;max-width:30ch;margin-top:12px;color:${r.muted}">A coastal studio for brands that build slowly and last.</div></div>
      <div style="background:${r.surface};border-radius:14px;padding:18px">
        <div style="width:54px;height:54px;border-radius:50%;background:${r.primary};display:grid;place-items:center;color:${S.textOn(r.primary)};font-weight:800;font-size:1.2rem">N</div>
        <div class="bs-palette">${colors.map((c)=>`<i style="background:${c}"></i>`).join("")}</div>
        <div style="display:flex;justify-content:space-between;font-size:.55rem;color:${r.muted};margin-top:6px"><span>Primary</span><span>Accent</span><span>Surface</span><span>Ink</span></div>
      </div>
    </div>`,
    typography: (r) => `<div class="type-sheet" style="color:${r.ink}">
      <div style="font-size:.58rem;letter-spacing:.2em;text-transform:uppercase;color:${r.primary};margin-bottom:10px">Chapter 01 · Typography</div>
      <div class="ts-display">The shape of a good idea is usually simple.</div>
      <p class="ts-body" style="color:${r.muted}">Type carries the voice of a brand before a single image loads. A clear hierarchy — display, subhead, body, caption — lets readers move at their own pace without wondering where to look next.</p>
      <div style="display:flex;gap:14px;margin-top:16px;flex-wrap:wrap;font-size:.6rem;color:${r.muted}"><span><b style="color:${r.ink}">Display</b> 64/1.02</span><span><b style="color:${r.ink}">Body</b> 16/1.7</span><span><b style="color:${r.ink}">Caption</b> 12/1.4</span></div>
    </div>`,
    poster: (r) => `<div class="poster" style="background:${r.primary};color:${S.textOn(r.primary)}">
      <div><div class="po-kicker">Palette Studio presents</div><div class="po-title" style="margin-top:10px">COLOR<br>IN<br>MOTION</div></div>
      <div style="display:flex;gap:4px;height:10px">${colors.map((c)=>`<i style="flex:1;background:${c};border-radius:2px"></i>`).join("")}</div>
      <div class="inline-between"><span class="po-foot">A workshop on systems</span><span class="po-foot">24.06.26</span></div>
    </div>`,
    card: (r) => `<div class="biz-card" style="background:${r.ink};color:${r.bg}">
      <div class="inline-between"><div><div class="bc-name">Mara Ellison</div><div class="bc-role">Design Director</div></div><span style="width:30px;height:30px;border-radius:50%;background:${r.primary}"></span></div>
      <div class="bc-line" style="background:${r.primary}"></div>
      <div class="bc-foot">mara@northharbor.studio<br>+1 555 0142 · northharbor.studio</div>
    </div>`,
    chart: (r) => `<div class="chart-demo" style="color:${r.ink}">
      <div style="background:${r.surface};border-radius:12px;padding:14px">
        <div class="inline-between" style="margin-bottom:10px"><strong style="font-size:.72rem">Quarterly growth</strong><span style="font-size:.56rem;color:${r.muted}">2026</span></div>
        <div class="chart-bars">${[42,58,51,76,68,92,84].map((h,i)=>`<i style="height:${h}%;background:${i%2?r.primary:r.secondary}"></i>`).join("")}</div>
      </div>
      <div class="chart-legend"><span><i style="background:${r.primary}"></i> New business</span><span><i style="background:${r.secondary}"></i> Expansion</span><span><i style="background:${r.accent}"></i> Retention</span><span><i style="background:${r.muted}"></i> Target</span></div>
    </div>`,
    illustration: (r) => `<div class="illustration-demo" style="background:${r.surface}">
      <i style="width:180px;height:180px;background:${r.primary};left:-30px;top:-20px"></i>
      <i style="width:120px;height:120px;background:${r.accent};right:40px;top:30px"></i>
      <i style="width:90px;height:90px;background:${r.secondary};left:35%;bottom:-10px"></i>
      <i style="width:46px;height:46px;background:${r.ink};right:20%;bottom:24%"></i>
      <div style="position:absolute;inset:auto 20px 18px;color:${r.ink};font-size:.66rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase">Composition 04</div>
    </div>`,
  };
  render();
}

/* ---------- 36. tailwind ---------- */
function mountTailwind(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-brand></div>
        <label class="field"><label for="twName">Color name</label><input class="input" id="twName" value="brand" data-name /></label>
        <button class="btn btn-primary" data-run>${icon("wind")} Generate scale</button>
        <p class="note">Steps are generated in OKLCH for even perceived lightness. Copy the v3 config or the v4 <code>@theme</code> block.</p>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="panel-head"><h2>Scale</h2><span class="note" data-count>11 steps</span></div>
          <div class="scale-row" data-scale></div>
          <div class="inline" style="margin-top:12px">
            <button class="btn btn-sm" data-copy-scale>${icon("copy")} Copy hex list</button>
            <button class="btn btn-sm" data-download3>${icon("download")} v3 config</button>
            <button class="btn btn-sm" data-download4>${icon("download")} v4 theme</button>
          </div>
        </div>
        <div class="panel panel-soft">
          <div class="panel-head"><h3>Sample components</h3></div>
          <div class="inline" data-samples></div>
        </div>
        <div class="panel">
          <div class="tabs"><button aria-selected="true" data-code-tab="v3">Tailwind v3</button><button aria-selected="false" data-code-tab="v4">Tailwind v4</button></div>
          <div class="code-block"><div class="code-head"><span data-code-label>tailwind.config.js</span><button class="mini-icon" data-copy-code aria-label="Copy code">${icon("copy")}</button></div><pre data-code></pre></div>
        </div>
      </div>
    </div>`;
  let brand = "#4F46E5", name = "brand", tab = "v3";
  let scale = [];
  $("[data-brand]", root).append(colorField("Brand color", brand, (v) => { brand = v; }).el);
  $("[data-name]", root).addEventListener("input", (e) => { name = e.target.value || "brand"; render(); });
  const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  function render() {
    scale = S.scaleFrom([brand], 11);
    $("[data-scale]", root).innerHTML = scale.map((c, i) => `<button class="step" data-copy="${c}" style="background:${c};color:${S.textOn(c)}" title="Copy ${c}"><span class="sl">${steps[i]}</span><span class="sh">${c}</span></button>`).join("");
    $("[data-samples]", root).innerHTML = `
      <span style="background:${scale[6]};color:${S.textOn(scale[6])};padding:8px 14px;border-radius:8px;font-size:.78rem;font-weight:700">Primary button</span>
      <span style="background:${scale[1]};color:${S.textOn(scale[1])};padding:8px 14px;border-radius:8px;font-size:.78rem;font-weight:700">Soft badge</span>
      <span style="border:1px solid ${scale[4]};color:${scale[7]};padding:8px 14px;border-radius:8px;font-size:.78rem;font-weight:700">Outline</span>`;
    setTab(tab);
  }
  function setTab(t) {
    tab = t;
    const code = t === "v3" ? S.codeTailwindV3([brand], name) : S.codeTailwindV4([brand], name);
    $("[data-code]", root).textContent = code;
    $("[data-code]", root).dataset.code = code;
    $("[data-code-label]", root).textContent = t === "v3" ? "tailwind.config.js" : "app.css";
    root.querySelectorAll("[data-code-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.codeTab === t)));
  }
  root.querySelectorAll("[data-code-tab]").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.codeTab)));
  $("[data-run]", root).addEventListener("click", render);
  $("[data-copy-scale]", root).addEventListener("click", () => StudioUI.copy(scale.join(", ")));
  $("[data-copy-code]", root).addEventListener("click", () => StudioUI.copy($("[data-code]", root).textContent));
  $("[data-download3]", root).addEventListener("click", () => S.download("tailwind.config.js", S.codeTailwindV3([brand], name), "text/javascript"));
  $("[data-download4]", root).addEventListener("click", () => S.download("theme.css", S.codeTailwindV4([brand], name), "text/css"));
  render();
}

/* ---------- 37. CSS variables ---------- */
function mountCssVars(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <label class="field"><label for="cvPalette">Palette (hex, comma separated)</label>
          <input class="input mono" id="cvPalette" data-colors /></label>
        <label class="field"><label for="cvPrefix">Variable prefix</label>
          <input class="input mono" id="cvPrefix" value="color" data-prefix /></label>
        <button class="btn btn-primary" data-run>${icon("code")} Generate variables</button>
        <p class="note">Semantic names map palette colors to primary, secondary, accent, surface, text, muted and border roles. Adjust the hex list to match your brand.</p>
      </div>
      <div class="tool-stack">
        <div class="panel"><div class="panel-head"><h2>Preview</h2></div><div data-preview class="form-grid two"></div></div>
        <div class="panel">
          <div class="tabs"><button aria-selected="true" data-t="css">CSS</button><button aria-selected="false" data-t="scss">SCSS</button></div>
          <div class="code-block"><div class="code-head"><span data-label>:root</span><span class="inline"><button class="mini-icon" data-copy-code aria-label="Copy code">${icon("copy")}</button><button class="mini-icon" data-download aria-label="Download">${icon("download")}</button></span></div><pre data-code></pre></div>
        </div>
      </div>
    </div>`;
  const last = S.readJSON(S.KEY.last, {});
  let colors = last.colors && last.colors.length ? last.colors : ["#4F46E5", "#7C3AED", "#EC4899", "#F9FAFB", "#111827", "#6B7280"];
  let prefix = "color", tab = "css";
  $("[data-colors]", root).value = colors.join(", ");
  $("[data-colors]", root).addEventListener("change", (e) => { const p = S.parsePalette(e.target.value); if (p.length) colors = p; });
  $("[data-prefix]", root).addEventListener("input", (e) => { prefix = e.target.value || "color"; });
  function code() { return tab === "css" ? S.codeCss(colors, prefix, "Palette Studio palette") : S.codeScss(colors, prefix, "Palette Studio palette"); }
  function render() {
    const roles = colors.map((c, i) => ({ name: S.codeCss([c], prefix).match(/--[\w-]+/)[0], hex: c }));
    $("[data-preview]", root).innerHTML = roles.map((r) => `<div class="inline-between" style="padding:7px 0;border-bottom:1px solid var(--line-soft)"><span class="inline"><span class="swatch-dot" style="background:${r.hex}"></span><code style="font-size:.68rem">${r.name}</code></span><code style="font-size:.68rem;color:var(--muted)">${r.hex.toUpperCase()}</code></div>`).join("");
    $("[data-code]", root).textContent = code();
    $("[data-code]", root).dataset.code = code();
    $("[data-label]", root).textContent = tab === "css" ? ":root" : "_variables.scss";
    root.querySelectorAll("[data-t]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.t === tab)));
    toastIfError();
  }
  function toastIfError() {}
  root.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => { tab = b.dataset.t; render(); }));
  $("[data-run]", root).addEventListener("click", render);
  $("[data-copy-code]", root).addEventListener("click", () => StudioUI.copy($("[data-code]", root).textContent));
  $("[data-download]", root).addEventListener("click", () => S.download(tab === "css" ? "variables.css" : "_variables.scss", code(), tab === "css" ? "text/css" : "text/plain"));
  render();
}

/* ---------- 38. design tokens ---------- */
function mountTokens(root) {
  const roleNames = ["primary", "secondary", "accent", "surface", "text", "muted", "border", "highlight"];
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-base></div>
        <div class="form-grid two" data-roles></div>
        <button class="btn btn-primary" data-run>${icon("box")} Build tokens</button>
        <p class="note">Output follows the W3C Design Tokens Community Group shape. Every export is generated from the colors you set here.</p>
      </div>
      <div class="tool-stack">
        <div class="panel">
          <div class="tabs" data-tabs></div>
          <div class="code-block"><div class="code-head"><span data-label>tokens.json</span><span class="inline"><button class="mini-icon" data-copy-code aria-label="Copy">${icon("copy")}</button><button class="mini-icon" data-download aria-label="Download">${icon("download")}</button></span></div><pre data-code></pre></div>
        </div>
      </div>
    </div>`;
  const last = S.readJSON(S.KEY.last, {});
  let colors = (last.colors && last.colors.length ? last.colors : ["#4F46E5", "#7C3AED", "#F59E0B", "#FFFFFF", "#111827", "#6B7280", "#E5E7EB", "#EC4899"]).slice(0, 8);
  let format = "json";
  const rolesWrap = $("[data-roles]", root);
  const inputs = roleNames.map((n, i) => {
    const f = colorField(n, colors[i] || colors[0], (v) => { colors[i] = v; });
    rolesWrap.append(f.el);
    return f;
  });
  function tokenObject() {
    const obj = { color: {} };
    roleNames.forEach((n, i) => {
      obj.color[n] = { $type: "color", $value: colors[i] || colors[0], $description: "Palette Studio " + n + " color" };
    });
    return obj;
  }
  function code() {
    if (format === "json") return JSON.stringify(tokenObject(), null, 2);
    if (format === "css") return S.codeCss(colors);
    if (format === "scss") return S.codeScss(colors);
    if (format === "js") return S.codeJs(colors);
    if (format === "ts") return S.codeTs(colors);
    if (format === "android") return S.codeAndroid(colors);
    if (format === "flutter") return S.codeFlutter(colors);
    if (format === "swift") return S.codeSwift(colors);
    return "";
  }
  const tabs = [["json", "JSON"], ["css", "CSS"], ["scss", "SCSS"], ["js", "JS"], ["ts", "TS"], ["android", "Android"], ["flutter", "Flutter"], ["swift", "SwiftUI"]];
  $("[data-tabs]", root).innerHTML = tabs.map(([k, l], i) => `<button data-t="${k}" aria-selected="${i === 0}">${l}</button>`).join("");
  const fileNames = { json: "tokens.json", css: "tokens.css", scss: "_tokens.scss", js: "tokens.js", ts: "tokens.ts", android: "colors.xml", flutter: "tokens.dart", swift: "Tokens.swift" };
  function render() {
    const c = code();
    $("[data-code]", root).textContent = c;
    $("[data-code]", root).dataset.code = c;
    $("[data-label]", root).textContent = fileNames[format];
    root.querySelectorAll("[data-t]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.t === format)));
  }
  root.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => { format = b.dataset.t; render(); }));
  $("[data-run]", root).addEventListener("click", () => { inputs.forEach((f, i) => { colors[i] = f.get(); }); render(); toast("Tokens rebuilt"); });
  $("[data-copy-code]", root).addEventListener("click", () => StudioUI.copy($("[data-code]", root).textContent));
  $("[data-download]", root).addEventListener("click", () => S.download(fileNames[format], code(), "text/plain"));
  render();
}

/* ---------- 39. fonts explorer ---------- */
const loadedFonts = new Set();
function loadGoogleFonts(names) {
  const families = names.filter((n) => !loadedFonts.has(n)).map((n) => {
    const f = D.FONTS.find((x) => x.name === n);
    return "family=" + encodeURIComponent(n) + (f ? ":wght@" + f.weights : "") + "&display=swap";
  });
  if (!families.length) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "https://fonts.googleapis.com/css2?" + families.join("&");
  document.head.append(link);
  names.forEach((n) => loadedFonts.add(n));
}
function mountFonts(root) {
  root.innerHTML = `
    <div class="tool-stack">
      <div class="panel">
        <div class="font-controls">
          <label class="field"><label for="ftText">Preview text</label><input class="input" id="ftText" value="The quick brown fox jumps over the lazy dog" maxlength="100" /></label>
          <div data-size></div>
        </div>
        <div class="inline-between" style="margin-top:10px">
          <div class="segmented" data-cats></div>
          <button class="btn btn-sm" data-load>${icon("download")} Load Google Fonts previews</button>
        </div>
        <p class="note" style="margin-top:8px">Fonts are not bundled. Previews use system fallbacks until you load the open-source files from Google Fonts.</p>
      </div>
      <div class="font-grid" data-grid></div>
    </div>`;
  let text = "The quick brown fox jumps over the lazy dog", size = 30, cat = "all";
  const cats = [["all", "All"], ["sans", "Sans"], ["serif", "Serif"], ["display", "Display"], ["mono", "Mono"], ["hand", "Handwriting"]];
  $("[data-cats]", root).innerHTML = cats.map(([k, l], i) => `<button data-cat="${k}" aria-pressed="${i === 0}">${l}</button>`).join("");
  $("#ftText", root).addEventListener("input", (e) => { text = e.target.value || "The quick brown fox"; render(); });
  $("[data-size]", root).append(sliderField("Sample size", 18, 54, size, (v) => { size = v; render(); }, 1, "px").el);
  $("[data-cats]", root).addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    cat = b.dataset.cat;
    root.querySelectorAll("[data-cat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    render();
  });
  $("[data-load]", root).addEventListener("click", () => {
    loadGoogleFonts(D.FONTS.map((f) => f.name));
    $("[data-load]", root).disabled = true;
    $("[data-load]", root).textContent = "Fonts loading…";
    setTimeout(() => { $("[data-load]", root).textContent = "Fonts loaded"; }, 600);
    render();
  });
  function render() {
    const list = D.FONTS.filter((f) => cat === "all" || f.cat === cat);
    $("[data-grid]", root).innerHTML = list.map((f) => `
      <div class="font-card">
        <div class="fc-head"><strong>${f.name}</strong><span>${f.cat}</span></div>
        <div class="fc-sample" style="font-family:${f.stack};font-size:${size}px">${S.esc(text)}</div>
        <div class="fc-note">${f.note}</div>
        <div class="fc-actions">
          <button class="btn btn-sm" data-embed="${encodeURIComponent(f.name)}:${encodeURIComponent(f.weights)}">${icon("code")} Embed</button>
          <button class="btn btn-sm" data-loadfont="${encodeURIComponent(f.name)}">${icon("download")} Load</button>
        </div>
      </div>`).join("");
  }
  $("[data-grid]", root).addEventListener("click", (e) => {
    const embed = e.target.closest("[data-embed]");
    const load = e.target.closest("[data-loadfont]");
    if (embed) {
      const [name, weights] = embed.dataset.embed.split(":").map(decodeURIComponent);
      StudioUI.copy(`<link href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(name)}:wght@${weights.replace(/,/g, ";")}&display=swap" rel="stylesheet">`, "Embed code copied");
    }
    if (load) {
      const name = decodeURIComponent(load.dataset.loadfont);
      loadGoogleFonts([name]);
      load.textContent = "Loaded";
      render();
    }
  });
  render();
}

/* ---------- 40. font pairing ---------- */
function mountFontPairing(root) {
  root.innerHTML = `
    <div class="split">
      <div class="panel tool-stack">
        <div data-pair></div>
        <div class="inline">
          <button class="btn btn-primary grow" data-shuffle>${icon("shuffle")} Shuffle pair</button>
        </div>
        <div class="inline">
          <button class="btn btn-sm" data-copy>${icon("code")} Copy embed</button>
          <button class="btn btn-sm" data-copy-css>${icon("copy")} Copy CSS</button>
          <button class="btn btn-sm" data-load>${icon("download")} Load fonts</button>
        </div>
        <p class="note">Pairs are curated for contrast and restraint: a distinctive heading face with a readable body face.</p>
        <a class="btn btn-sm" href="/tools/fonts-explorer/">Browse all fonts ${icon("arrow-up-right")}</a>
      </div>
      <div class="tool-stack">
        <div class="pair-preview" data-preview></div>
        <div class="panel panel-soft">
          <div class="panel-head"><h3>Why it works</h3></div>
          <p class="note" data-why></p>
        </div>
      </div>
    </div>`;
  let index = Math.floor(Math.random() * D.PAIRS.length);
  const pairSelect = selectField("Pair", D.PAIRS.map((p, i) => [String(i), p.heading + " + " + p.body]), String(index), (v) => { index = Number(v); render(); });
  $("[data-pair]", root).append(pairSelect.el);
  function current() { return D.PAIRS[index]; }
  function family(name) { return (D.FONTS.find((f) => f.name === name) || { stack: "system-ui" }).stack; }
  function render() {
    const p = current();
    const pf = $("[data-preview]", root);
    pf.innerHTML = `
      <div class="pp-eyebrow">${p.heading} × ${p.body}</div>
      <div class="pp-h" style="font-family:${family(p.heading)}">Build something worth<br>remembering.</div>
      <p class="pp-sub" style="font-family:${family(p.body)}">A short introduction sits here, set in the body face for comfortable reading.</p>
      <p class="pp-body" style="font-family:${family(p.body)}">Good typography is mostly a sequence of clear decisions: one voice for display, one for reading, and enough space for both to breathe. The heading carries personality; the body carries the argument.</p>
      <div class="pp-actions"><span class="badge">Heading · ${p.heading}</span><span class="badge">Body · ${p.body}</span></div>`;
    $("[data-why]", root).textContent = p.why;
    pairSelect.set(String(index));
    loadGoogleFonts([p.heading, p.body]);
  }
  $("[data-shuffle]", root).addEventListener("click", () => { index = (index + 1 + Math.floor(Math.random() * (D.PAIRS.length - 1))) % D.PAIRS.length; render(); });
  $("[data-copy]", root).addEventListener("click", () => {
    const p = current();
    const hf = D.FONTS.find((f) => f.name === p.heading), bf = D.FONTS.find((f) => f.name === p.body);
    const url = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(p.heading) + ":wght@" + (hf ? hf.weights : "400;700") + "&family=" + encodeURIComponent(p.body) + ":wght@" + (bf ? bf.weights : "400;500;700") + "&display=swap";
    StudioUI.copy(`<link href="${url}" rel="stylesheet">`, "Both families copied");
  });
  $("[data-copy-css]", root).addEventListener("click", () => {
    const p = current();
    StudioUI.copy(`:root {\n  --font-heading: ${family(p.heading)};\n  --font-body: ${family(p.body)};\n}\n\nh1, h2, h3 { font-family: var(--font-heading); }\nbody { font-family: var(--font-body); }`, "CSS family stack copied");
  });
  $("[data-load]", root).addEventListener("click", () => { loadGoogleFonts([current().heading, current().body]); toast("Fonts loading"); render(); });
  render();
}

export const tools = {
  "palette-visualizer": { mount: mountVisualizer },
  "tailwind-colors": { mount: mountTailwind },
  "css-variables": { mount: mountCssVars },
  "design-tokens": { mount: mountTokens },
  "fonts-explorer": { mount: mountFonts },
  "font-pairing": { mount: mountFontPairing },
};
