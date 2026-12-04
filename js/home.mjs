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
  const hues = [235, 24, 152, 190, 48, 285];
  wall.querySelectorAll(".wall-chip").forEach((chip, i) => {
    const hue = hues[(i + Math.floor(Math.random() * hues.length)) % hues.length];
    const sat = 55 + Math.random() * 30;
    const light = 32 + Math.random() * 42;
    const hex = hslToHex(hue, sat, light);
    chip.style.background = hex;
    const label = chip.querySelector("span");
    if (label) label.textContent = hex.toUpperCase();
  });
  StudioUI.toast("Wall recoloured");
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
