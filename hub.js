/* ============================================================
   hub.js — Hub da Tropa (tela unica)
   - injeta o link afiliado em todos os CTAs (config.js)
   - coverflow 3D com capas oficiais (autoplay, swipe, teclado)
   - dialogs nativos (jogos, bonus, como funciona)
   ============================================================ */
(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};
  var AFF = cfg.affiliate || "";

  /* 1) CTAs */
  function wireCtas(root) {
    (root || document).querySelectorAll("[data-cta]").forEach(function (el) {
      if (!AFF) {
        el.removeAttribute("href");
        el.setAttribute("aria-disabled", "true");
        el.removeAttribute("target");
        return;
      }
      el.setAttribute("href", AFF);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener sponsored");
    });
  }
  wireCtas(document);
  const destination = document.getElementById("destination");
  if (destination) destination.textContent = AFF ? new URL(AFF).hostname : "indisponível";

  /* 2) catalogo de jogos do dialog (capas oficiais) */
  var GAMES = [
    ["gates-of-olympus", "Gates of Olympus", "Pragmatic Play"],
    ["sweet-bonanza", "Sweet Bonanza", "Pragmatic Play"],
    ["sugar-rush", "Sugar Rush", "Pragmatic Play"],
    ["big-bass-bonanza", "Big Bass Bonanza", "Pragmatic Play"],
    ["starlight-princess", "Starlight Princess", "Pragmatic Play"],
    ["gates-of-olympus-1000", "Gates of Olympus 1000", "Pragmatic Play"],
    ["sweet-bonanza-1000", "Sweet Bonanza 1000", "Pragmatic Play"],
    ["sugar-rush-1000", "Sugar Rush 1000", "Pragmatic Play"],
    ["big-bass-splash", "Big Bass Splash", "Pragmatic Play"],
    ["big-bass-cluster-catch", "Big Bass Cluster Catch", "Pragmatic Play"],
    ["dog-house-megaways", "The Dog House Megaways", "Pragmatic Play"],
    ["fortune-of-olympus", "Fortune of Olympus", "Pragmatic Play"],
    ["gates-of-gatotkaca", "Gates of Gatot Kaca", "Pragmatic Play"],
    ["wisdom-of-athena", "Wisdom of Athena", "Pragmatic Play"],
    ["5-lions", "5 Lions", "Pragmatic Play"],
    ["gem-horde", "Gem Horde", "Pragmatic Play"],
    ["man-vs-ape", "Man vs Ape", "Pragmatic Play"],
    ["great-great-ghosts", "Great Great Ghosts", "Pragmatic Play"],
    ["sweet-bonanza-xmas-2500", "Sweet Bonanza Xmas 2500", "Pragmatic Play"],
    ["genie-triple-wish", "Genie Triple Wish", "Pragmatic Play"],
    ["book-of-dead", "Book of Dead", "Play'n GO"],
    ["rich-wilde-and-the-tome-of-dead", "Rich Wilde: Tome of Dead", "Play'n GO"],
    ["myth-of-dead", "Myth of Dead", "Play'n GO"],
    ["book-of-dead-go-collect", "Book of Dead Go Collect", "Play'n GO"],
    ["fate-of-dead-blitzways", "Fate of Dead Blitzways", "Play'n GO"]
  ];

  var grid = document.getElementById("dg-grid");
  if (grid) {
    var frag = document.createDocumentFragment();
    GAMES.forEach(function (g) {
      var a = document.createElement("a");
      a.className = "dg-card";
      if (AFF) a.href = AFF;
      a.target = "_blank";
      a.rel = "noopener sponsored";
      a.setAttribute("data-cta", "");
      var img = document.createElement("img");
      img.src = "assets/games/" + g[0] + ".png";
      img.alt = g[1] + " — " + g[2];
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 339;
      img.height = 180;
      var name = document.createElement("span");
      name.className = "dg-name";
      var strong = document.createElement("strong");
      strong.textContent = g[1];
      var small = document.createElement("small");
      small.textContent = g[2];
      name.appendChild(strong);
      name.appendChild(small);
      a.appendChild(img);
      a.appendChild(name);
      frag.appendChild(a);
    });
    grid.appendChild(frag);
    wireCtas(grid);
    const term = document.getElementById("game-name");
    const studio = document.getElementById("game-studio");
    const count = document.getElementById("game-count");
    const normalize = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
    function filterCatalog() {
      const query = normalize(term.value);
      let matches = 0;
      GAMES.forEach(([slug, name, provider], i) => {
        const show = (!studio.value || provider === studio.value) && normalize(name).includes(query);
        grid.children[i].hidden = !show;
        if (show) matches++;
      });
      count.textContent = matches ? matches + (matches === 1 ? " jogo" : " jogos") : "Nenhum jogo encontrado";
    }
    term.addEventListener("input", filterCatalog);
    studio.addEventListener("change", filterCatalog);
    filterCatalog();
  }

  /* 3) dialogs nativos */
  var dialogs = Array.prototype.slice.call(document.querySelectorAll("dialog.hx-dialog"));
  function closeAllDialogs() {
    dialogs.forEach(function (d) { if (d.open) d.close(); });
  }
  document.querySelectorAll("[data-open]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var d = document.getElementById(btn.getAttribute("data-open"));
      if (!d) return;
      closeAllDialogs();
      if (typeof d.showModal === "function") d.showModal();
      else d.setAttribute("open", "");
    });
  });
  dialogs.forEach(function (d) {
    d.addEventListener("click", function (e) {
      // clique no backdrop (fora do conteudo) fecha
      if (e.target === d) d.close();
    });
    d.querySelectorAll("[data-close]").forEach(function (b) {
      b.addEventListener("click", function () { d.close(); });
    });
  });

  /* 4) coverflow 3D */
  var cf = document.getElementById("cf");
  var cards = cf ? Array.prototype.slice.call(cf.querySelectorAll(".cf-card")) : [];
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cur = 0;
  var autoTimer = null;
  var stopped = reduce;
  var suppressClick = false;

  function wrapOffset(diff, n) {
    var half = Math.floor(n / 2);
    if (diff > half) diff -= n;
    if (diff < -half) diff += n;
    return diff;
  }

  function layout() {
    var n = cards.length;
    if (!n) return;
    var vis = 2; // cards visiveis para cada lado
    cards.forEach(function (card, i) {
      var off = wrapOffset(i - cur, n);
      var abs = Math.abs(off);
      var hidden = abs > vis;
      var x = off * 30; // % da largura do card
      var z = -abs * 140;
      var ry = off * -26;
      var sc = 1 - Math.min(abs, 3) * 0.075;
      var op = hidden ? 0 : Math.max(0.18, 1 - abs * 0.26);
      card.style.setProperty("--x", x + "%");
      card.style.setProperty("--z", z + "px");
      card.style.setProperty("--ry", ry + "deg");
      card.style.setProperty("--sc", sc.toFixed(3));
      card.style.setProperty("--op", op.toFixed(2));
      card.style.zIndex = String(10 - abs);
      card.classList.toggle("is-active", off === 0);
      card.setAttribute("aria-hidden", hidden ? "true" : "false");
      if (hidden) card.setAttribute("tabindex", "-1");
      else card.removeAttribute("tabindex");
    });
  }

  function go(delta) {
    if (!cards.length) return;
    cur = (cur + delta + cards.length) % cards.length;
    layout();
  }

  function startAuto() {
    stopAuto();
    if (stopped || !cards.length) return;
    autoTimer = window.setInterval(function () {
      if (!dragging && !cf.matches(":hover, :focus-within") && !document.hidden && !dialogs.some(function (d) { return d.open; })) go(1);
    }, 2600);
  }
  function stopAuto() {
    if (autoTimer) window.clearInterval(autoTimer);
    autoTimer = null;
  }

  if (cf && cards.length) {
    layout();
    startAuto();

    var toggle = document.getElementById("cf-toggle");
    function updateToggle() {
      toggle.setAttribute("aria-label", stopped ? "Retomar rotação" : "Pausar rotação");
      toggle.textContent = stopped ? "▶" : "Ⅱ";
    }
    if (toggle) {
      updateToggle();
      toggle.addEventListener("click", function () {
        stopped = !stopped;
        updateToggle();
        startAuto();
      });
    }

    var prev = document.getElementById("cf-prev");
    var next = document.getElementById("cf-next");
    if (prev) prev.addEventListener("click", function () { go(-1); });
    if (next) next.addEventListener("click", function () { go(1); });

    cf.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    });

    // swipe / drag
    var startX = null;
    var dragging = false;
    cf.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      startX = e.clientX;
      dragging = true;
      suppressClick = false;
    });
    cf.addEventListener("pointerup", function (e) {
      if (!dragging) return;
      dragging = false;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 36) {
        suppressClick = true;
        go(dx < 0 ? 1 : -1);
      }
    });
    cf.addEventListener("pointercancel", function () { dragging = false; suppressClick = false; });

    // clicar num card lateral traz ele para frente em vez de navegar direto?
    // mantem o link: se for o card ativo, deixa o navegador abrir o link.
    cards.forEach(function (card, i) {
      card.addEventListener("click", function (e) {
        if (suppressClick && e.detail > 0) {
          suppressClick = false;
          e.preventDefault();
          return;
        }
        if (i !== cur) {
          e.preventDefault();
          // leva o card clicado para o centro
          var n = cards.length;
          var off = wrapOffset(i - cur, n);
          go(off);
        }
      });
    });
  }
})();
