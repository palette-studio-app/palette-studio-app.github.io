/* Shared client-side filter for the homepage and the /tools/ index. */
export function initToolFilter(root = document) {
  const grid = root.querySelector("[data-tool-grid]");
  const filterWrap = root.querySelector("[data-cat-filters]");
  const search = root.querySelector("[data-tool-search]");
  const empty = root.querySelector("[data-tool-empty]");
  if (!grid && !root.querySelector("[data-cat]")) return;

  let category = "all";
  let query = "";

  function cards() {
    return Array.from(root.querySelectorAll(".tool-card"));
  }

  function apply() {
    const list = cards();
    let visible = 0;
    list.forEach((card) => {
      const catMatch = category === "all" || card.dataset.cat === category;
      const textMatch = !query || (card.dataset.name || card.textContent).toLowerCase().includes(query);
      const show = catMatch && textMatch;
      card.hidden = !show;
      if (show) visible++;
    });
    if (empty) empty.hidden = visible > 0;
    if (filterWrap) {
      filterWrap.querySelectorAll("[data-cat]").forEach((button) => {
        const active = button.dataset.cat === category;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    }
    // On the grouped index, hide an empty category block and its heading.
    if (root.querySelector("[data-category-block]")) {
      root.querySelectorAll("[data-category-block]").forEach((block) => {
        block.hidden = !block.querySelector(".tool-card:not([hidden])");
      });
    }
  }

  if (filterWrap) {
    filterWrap.addEventListener("click", (event) => {
      const button = event.target.closest("[data-cat]");
      if (!button || !filterWrap.contains(button)) return;
      category = button.dataset.cat;
      apply();
    });
  }
  if (search) {
    search.addEventListener("input", () => {
      query = search.value.trim().toLowerCase();
      apply();
    });
  }
  apply();
}
