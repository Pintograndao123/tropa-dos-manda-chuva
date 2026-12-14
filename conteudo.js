(function () {
  "use strict";

  var cards = Array.prototype.slice.call(document.querySelectorAll("[data-category]"));
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-filter-btn]"));
  var searchInput = document.querySelector("[data-search-input]");
  var countNode = document.querySelector("[data-result-count]");
  var emptyNode = document.querySelector("[data-empty-state]");
  var activeCategory = "todos";

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function applyFilters() {
    var term = normalize(searchInput ? searchInput.value : "");
    var visible = 0;

    cards.forEach(function (card) {
      var category = card.getAttribute("data-category") || "";
      var haystack = normalize(
        (card.getAttribute("data-search") || "") +
          " " +
          (card.textContent || "")
      );
      var byCategory = activeCategory === "todos" || category === activeCategory;
      var bySearch = !term || haystack.indexOf(term) !== -1;
      var show = byCategory && bySearch;
      card.hidden = !show;
      if (show) visible += 1;
    });

    if (countNode) {
      countNode.textContent =
        visible === 1
          ? "1 artigo encontrado"
          : visible + " artigos encontrados";
    }
    if (emptyNode) emptyNode.hidden = visible !== 0;
  }

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      activeCategory = button.getAttribute("data-filter-btn") || "todos";
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", b === button ? "true" : "false");
      });
      applyFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", applyFilters);
  }

  applyFilters();
})();
