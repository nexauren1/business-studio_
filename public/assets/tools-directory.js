(() => {
  const cards = Array.from(document.querySelectorAll(".tool-card"));
  const search = document.getElementById("tool-search");
  const filters = document.getElementById("tool-filters");
  const count = document.getElementById("tool-results-count");
  const empty = document.getElementById("tool-empty-state");
  if (!cards.length || !search || !filters || !count || !empty) return;

  let activeFilter = "all";
  function categories(card) {
    const title = (card.querySelector("h2")?.textContent || "").toLowerCase();
    const label = (card.querySelector(".tool-card-label")?.textContent || "").toLowerCase();
    const all = title + " " + label;
    const set = new Set();
    if (label.includes("document") || /invoice|quote|receipt/.test(title)) set.add("documents");
    if (/pricing|profit|markup|unit cost|discount|processing fee|payment/.test(all)) set.add("pricing");
    if (/customer|acquisition|lifetime value|churn|retention/.test(all)) set.add("customers");
    if (/cash flow|cash runway|loan payment/.test(all)) set.add("cash");
    if (/inventory|reorder|stock/.test(all)) set.add("inventory");
    if (/sales|commission|revenue target|growth|project|order value/.test(all)) set.add("growth");
    if (card.dataset.access === "pro") set.add("pro");
    if (/vat|tax/.test(all)) set.add("pricing");
    if (!set.size) set.add("growth");
    return set;
  }
  const meta = cards.map(card => ({ card, text: card.textContent.toLowerCase(), categories: categories(card) }));
  function apply() {
    const term = search.value.trim().toLowerCase();
    let visible = 0;
    for (const item of meta) {
      const matchesText = !term || item.text.includes(term);
      const matchesFilter = activeFilter === "all" || item.categories.has(activeFilter);
      const show = matchesText && matchesFilter;
      item.card.hidden = !show;
      if (show) visible++;
    }
    count.textContent = "Showing " + visible + " of " + cards.length + " tools";
    empty.hidden = visible !== 0;
    const newTools = document.querySelector(".new-tools-section");
    if (newTools) newTools.hidden = Boolean(term || activeFilter !== "all");
    document.querySelectorAll(".collection-documents,.tool-grid").forEach(grid => {
      const visibleCards = grid.querySelectorAll(".tool-card:not([hidden])").length;
      grid.closest(".collection-documents")?.classList.toggle("directory-empty", visibleCards === 0);
    });
  }
  filters.addEventListener("click", event => {
    const button = event.target.closest("[data-tool-filter]");
    if (!button) return;
    activeFilter = button.dataset.toolFilter || "all";
    filters.querySelectorAll("[data-tool-filter]").forEach(item => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    apply();
  });
  search.addEventListener("input", apply);
  search.addEventListener("keydown", event => {
    if (event.key === "Escape") { search.value = ""; apply(); search.blur(); }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "/" && !/input|textarea/i.test(document.activeElement?.tagName || "")) {
      event.preventDefault(); search.focus();
    }
  });
  apply();
})();