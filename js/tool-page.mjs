/* Mount the matching tool module for the current tool page. */
import { StudioUI, TOOLS, S } from "./shell.mjs";

const slug = document.body.dataset.tool;
const tool = TOOLS.find((t) => t.slug === slug);
const root = document.getElementById("toolRoot");

const modules = {
  palette: () => import("./tools/palette.mjs"),
  color: () => import("./tools/color.mjs"),
  gradient: () => import("./tools/gradient.mjs"),
  image: () => import("./tools/image.mjs"),
  a11y: () => import("./tools/a11y.mjs"),
  design: () => import("./tools/design.mjs"),
};

async function boot() {
  if (!tool || !root) return;
  try {
    const module = await modules[tool.module]();
    const entry = module.tools && module.tools[slug];
    if (!entry || typeof entry.mount !== "function") throw new Error("This tool has no workspace registered");
    root.innerHTML = "";
    entry.mount(root);
    S.recordRecent(slug);
    document.documentElement.dataset.toolReady = "true";
    /* Keep the workspace title in sync if the tool updates the hash. */
    root.querySelectorAll("[data-copy]").forEach((el) => {
      if (!el.getAttribute("title")) el.setAttribute("title", "Copy " + (el.getAttribute("data-copy") || "value"));
    });
  } catch (err) {
    console.error(err);
    root.innerHTML = `<div class="empty-state" style="border-color:var(--bad);color:var(--bad)">
      <strong style="display:block;margin-bottom:6px">This workspace could not start.</strong>
      <span style="color:var(--muted)">${S.esc(err && err.message ? err.message : "Unknown error")}</span>
      <div class="inline" style="justify-content:center;margin-top:12px">
        <a class="btn btn-sm" href="/tools/">Browse other tools</a>
        <button class="btn btn-sm" type="button" onclick="location.reload()">Reload</button>
      </div>
    </div>`;
    StudioUI.toast("Tool failed to load — see the console");
  }
}

boot();
