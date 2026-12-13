/* Homepage behaviour: filtering, gradient shortcuts and a small live touch. */
import { StudioUI, icon } from "./shell.mjs";
import { initToolFilter } from "./tool-filter.mjs";

initToolFilter(document);

/* Open explorer gradients in the gradient editor. */
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-gradient-open]");
  if (!button) return;
  const [from, to, angle] = button.dataset.gradientOpen.split("-");
  location.href = `/tools/gradient-generator/#from=${from}&to=${to}&angle=${angle}`;
});

/* Recolour the hero wall chips from the shuffle button or a double click —
   a small, discoverable toy that never blocks the main calls to action. */
const wall = document.querySelector(".palette-wall");
if (wall) {
  wall.style.cursor = "pointer";
  wall.title = "Double-click to recolour the wall";
  wall.addEventListener("dblclick", recolourWall);
  const shuffle = document.querySelector("[data-wall-shuffle]");
  if (shuffle) shuffle.addEventListener("click", recolourWall);
}

function recolourWall() {
  if (!wall) return;
  const hues = [18, 42, 204, 156, 332, 268];
  wall.querySelectorAll(".wall-chip").forEach((chip, i) => {
    const hue = hues[(i + Math.floor(Math.random() * hues.length)) % hues.length];
    const sat = 48 + Math.random() * 32;
    const light = 28 + Math.random() * 44;
    const hex = hslToHex(hue, sat, light);
    chip.style.background = hex;
    const label = chip.querySelector("span");
    if (label) label.textContent = hex.toUpperCase();
  });
  const caption = document.querySelector(".hero-caption");
  if (caption) {
    const strong = caption.querySelector("strong");
    if (strong) strong.textContent = "Improvised set";
    const number = caption.querySelectorAll("span")[1];
    if (number) number.textContent = "Palette no. " + String(1 + Math.floor(Math.random() * 99)).padStart(3, "0");
  }
  StudioUI.toast("Wall recoloured");
}

/* Live studio clock: local time, date and IANA time zone. */
const clockFaces = Array.from(document.querySelectorAll("[data-clock]"));
if (clockFaces.length) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Local";
  const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  const dateFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
  const offsetFmt = new Intl.DateTimeFormat("en-GB", { timeZoneName: "short" });
  let clockTimer = null;

  const tickClock = () => {
    const now = new Date();
    const time = timeFmt.format(now);
    const date = dateFmt.format(now);
    const part = offsetFmt.formatToParts(now).find((item) => item.type === "timeZoneName");
    const offset = part ? part.value : "";
    const iso = now.toISOString();
    const progress = String((now.getSeconds() + now.getMilliseconds() / 1000) / 60);

    clockFaces.forEach((clock) => {
      const timeEl = clock.querySelector("[data-clock-time]");
      const dateEl = clock.querySelector("[data-clock-date]");
      const zoneEl = clock.querySelector("[data-clock-zone]");
      const offsetEl = clock.querySelector("[data-clock-offset]");
      if (timeEl) {
        timeEl.textContent = time;
        timeEl.setAttribute("datetime", iso);
      }
      if (dateEl) dateEl.textContent = date;
      if (zoneEl) {
        zoneEl.textContent = zone;
        zoneEl.title = offset ? `${zone} (${offset})` : zone;
      }
      if (offsetEl) offsetEl.textContent = offset || "Local";
      clock.style.setProperty("--clock-progress", progress);
    });
  };

  tickClock();
  const scheduleClock = () => {
    /* Align ticks to the next second boundary so the display cannot drift. */
    clockTimer = setTimeout(() => {
      tickClock();
      scheduleClock();
    }, 1000 - (Date.now() % 1000));
  };
  scheduleClock();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(clockTimer);
      clockTimer = null;
    } else if (!clockTimer) {
      tickClock();
      scheduleClock();
    }
  });
}

/* Colour lab: swap the stage variables from a curated palette. */
function inkFor(hex) {
  const raw = String(hex || "").replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  const channel = (offset) => {
    const value = parseInt(full.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  };
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  return luminance > 0.42 ? "#141312" : "#f4efe4";
}
const labStage = document.querySelector("[data-lab-stage]");
const labButtons = Array.from(document.querySelectorAll("[data-lab]"));
if (labStage && labButtons.length) {
  labButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const colors = (button.dataset.colors || "").split(",").filter(Boolean);
      if (!colors.length) return;
      const last = colors[colors.length - 1];
      labStage.style.setProperty("--c1", colors[0]);
      labStage.style.setProperty("--c2", colors[1] || colors[0]);
      labStage.style.setProperty("--c3", colors[2] || colors[0]);
      labStage.style.setProperty("--c4", colors[3] || last);
      labStage.style.setProperty("--c5", colors[4] || last);
      labStage.style.setProperty("--lab-ink", inkFor(colors[0]));

      const chips = labStage.querySelector("[data-lab-chips]");
      if (chips) chips.innerHTML = colors.map((c) => `<code>${c.toUpperCase()}</code>`).join("");
      const stack = labStage.querySelector(".lab-stack");
      if (stack) stack.innerHTML = colors.map((c) => `<span style="--c:${c}"></span>`).join("");

      const name = button.dataset.name || "Studio palette";
      const nameEl = labStage.querySelector("[data-lab-name]");
      if (nameEl) nameEl.textContent = name;
      const moodEl = labStage.querySelector("[data-lab-mood]");
      if (moodEl) moodEl.textContent = button.textContent.trim();
      const caption = document.querySelector("[data-lab-caption]");
      if (caption) caption.textContent = name;
      const count = document.querySelector("[data-lab-count]");
      if (count) count.textContent = colors.length + " colours";
      const open = document.querySelector("[data-lab-open]");
      if (open) open.href = "/tools/color-palette-generator/#palette=" + colors.map((c) => c.slice(1)).join("-");

      labButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      labStage.classList.remove("is-switching");
      void labStage.offsetWidth;
      labStage.classList.add("is-switching");
    });
  });
}

function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x) => Math.round(255 * x).toString(16).padStart(2, "0");
  return "#" + to(f(0)) + to(f(8)) + to(f(4));
}

/* Keep the icon imported for future enhancements without a bundler warning. */
void icon;
