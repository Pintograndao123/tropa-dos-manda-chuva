/* ============================================================
   bet.js — interacoes da landing BBB5 (Tropa dos Manda Chuva)
   - injeta o link afiliado (config.js) em todos os CTAs
   - menu mobile, filtro de jogos, CTA fixo, spotlight, reveal
   - registra service worker
   ============================================================ */
(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};
  var AFF =
    typeof cfg.affiliate === "string" && /^https?:\/\//i.test(cfg.affiliate.trim())
      ? cfg.affiliate.trim()
      : "https://bbb5005.com/?pid=4131678945&fromPage=AGENCY_ONE";

  /* 1) link afiliado em todo CTA marcado */
  document.querySelectorAll("[data-cta]").forEach(function (el) {
    el.setAttribute("href", AFF);
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener sponsored");
  });

  /* 2) menu mobile */
  var nav = document.querySelector(".bnav");
  var burger = document.querySelector("[data-nav-toggle]");
  if (nav && burger) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    });
    document.querySelectorAll(".bet-nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("is-open");
        burger.setAttribute("aria-expanded", "false");
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        burger.setAttribute("aria-expanded", "false");
        burger.focus();
      }
    });
  }

  /* 3) filtro de jogos com View Transitions (escopo no grid quando suportado) */
  var chips = document.querySelectorAll(".chip[data-filter]");
  var grid = document.getElementById("games-grid");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".game-card"));

  // nome unico de view-transition por card (morph suave ao filtrar)
  cards.forEach(function (card, i) {
    card.style.setProperty("--vt-name", "gcard-" + i);
  });

  function applyFilter(filter) {
    chips.forEach(function (c) {
      var on = c.getAttribute("data-filter") === filter;
      c.classList.toggle("is-active", on);
      c.setAttribute("aria-selected", on ? "true" : "false");
    });
    cards.forEach(function (card) {
      var cats = (card.getAttribute("data-cat") || "").split(/\s+/);
      card.hidden = !(filter === "todos" || cats.indexOf(filter) !== -1);
      if (!card.hidden) card.classList.add("in");
    });
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var filter = chip.getAttribute("data-filter");
      if (!grid) { applyFilter(filter); return; }
      // element-scoped view transition (Chrome 147+) -> fallback documento -> fallback direto
      if (typeof grid.startViewTransition === "function") {
        grid.startViewTransition(function () { applyFilter(filter); });
      } else if (typeof document.startViewTransition === "function") {
        document.startViewTransition(function () { applyFilter(filter); });
      } else {
        applyFilter(filter);
      }
    });
  });

  /* 3b) provedoras: stagger por sibling-index() quando entrarem em tela */
  var providers = document.querySelector("[data-providers]");
  if (providers && "IntersectionObserver" in window) {
    var pio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          providers.classList.add("is-in");
          pio.disconnect();
        }
      });
    }, { threshold: 0.25 });
    pio.observe(providers);
  } else if (providers) {
    providers.classList.add("is-in");
  }

  /* 3c) CTA magnetico (micro-interacao no hover) */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".cta--xl").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var mx = (e.clientX - r.left - r.width / 2) / r.width;
        var my = (e.clientY - r.top - r.height / 2) / r.height;
        btn.style.setProperty("--mag-x", (mx * 10).toFixed(2) + "px");
        btn.style.setProperty("--mag-y", (my * 6).toFixed(2) + "px");
      });
      btn.addEventListener("pointerleave", function () {
        btn.style.setProperty("--mag-x", "0px");
        btn.style.setProperty("--mag-y", "0px");
      });
    });
  }

  /* 3d) fallback da barra de progresso quando nao ha scroll timeline */
  var supportsScrollTimeline =
    window.CSS && CSS.supports && CSS.supports("animation-timeline", "scroll(root block)");
  if (!supportsScrollTimeline) {
    var bar = document.querySelector(".scroll-progress");
    if (bar) {
      var upd = function () {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
        bar.style.setProperty("--scroll-progress", p.toFixed(4));
      };
      window.addEventListener("scroll", upd, { passive: true });
      window.addEventListener("resize", upd, { passive: true });
      upd();
    }
  }

  /* 4) spotlight nos cards (segue o ponteiro) */
  if (window.matchMedia("(hover: hover)").matches) {
    cards.forEach(function (card) {
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
        card.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
      });
    });
  }

  /* 5) reveal ao rolar */
  var reveals = document.querySelectorAll(".reveal");
  if (reveals.length && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach(function (el) {
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add("in");
    });
  }

  /* 6) CTA fixo mobile aparece depois do hero */
  var mcta = document.getElementById("mcta");
  var hero = document.getElementById("hero");
  if (mcta && hero) {
    var onScroll = function () {
      var past = window.scrollY > (hero.offsetHeight || 480) * 0.55;
      mcta.classList.toggle("is-on", past);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* 7) demo fallback (sem WebGL) e feedback do slot */
  var demoBtn = document.getElementById("demo-spin");
  var heroSec = document.querySelector(".hero");
  var resultEl = document.getElementById("demo-result");

  if (demoBtn && document.documentElement.classList.contains("no-webgl")) {
    demoBtn.addEventListener("click", function () {
      var reels = document.querySelectorAll(".fb-reel");
      demoBtn.disabled = true;
      reels.forEach(function (r, i) {
        r.style.transition = "transform 0.5s ease";
        r.style.transform = "translateY(-10px) rotateX(360deg)";
        r.style.transitionDelay = i * 0.18 + "s";
      });
      setTimeout(function () {
        reels.forEach(function (r) {
          r.style.transform = "none";
        });
        demoBtn.disabled = false;
        if (heroSec) {
          heroSec.classList.add("is-win");
          setTimeout(function () {
            heroSec.classList.remove("is-win");
          }, 1100);
        }
        if (resultEl) {
          resultEl.textContent = "Bateu 3 iguais! Jogue pra valer →";
          resultEl.classList.add("is-on");
          setTimeout(function () {
            resultEl.classList.remove("is-on");
          }, 3200);
        }
      }, 1400);
    });
  }

  document.addEventListener("slot:win", function () {
    if (!heroSec) return;
    heroSec.classList.add("is-win");
    setTimeout(function () {
      heroSec.classList.remove("is-win");
    }, 1100);
  });


  /* 7b) video do hero: autoplay resiliente + pausa fora da tela (economia de bateria) */
  var heroVideo = document.getElementById("hero-video");
  if (heroVideo) {
    var playVideo = function () {
      var pr = heroVideo.play();
      if (pr && typeof pr.catch === "function") pr.catch(function () {});
    };
    playVideo();
    if ("IntersectionObserver" in window) {
      var vio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) playVideo();
          else heroVideo.pause();
        });
      }, { threshold: 0.1 });
      vio.observe(heroVideo);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) heroVideo.pause();
      else playVideo();
    });
  }

  /* 8) ano no rodape */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* 9) service worker (PWA) com degradacao segura */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();
