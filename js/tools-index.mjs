/* Importing the shell wires the header search, theme toggle, mobile nav and
   toasts on the index page. Without it those controls silently do nothing. */
import "./shell.mjs";
import { initToolFilter } from "./tool-filter.mjs";

initToolFilter(document);

/* A category chip click also brings the matching section heading into view
   once the filter has painted. */
document.querySelector("[data-cat-filters]")?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cat]");
  if (!button || button.dataset.cat === "all") return;
  const block = document.getElementById(button.dataset.cat);
  if (block) block.scrollIntoView({ behavior: "smooth", block: "start" });
});
