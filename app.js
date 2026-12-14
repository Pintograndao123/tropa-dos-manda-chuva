(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};
  var THEME_KEY = "tmc-theme";

  function isHttpUrl(value) {
    return typeof value === "string" && /^https?:\/\//i.test(value.trim());
  }

  function setHref(selectors, url) {
    if (!isHttpUrl(url)) return;
    selectors.forEach(function (selector) {
      var node = document.querySelector(selector);
      if (node) node.setAttribute("href", url);
    });
  }

  function setText(selector, text) {
    var node = document.querySelector(selector);
    if (node && typeof text === "string" && text.trim()) node.textContent = text;
  }

  /* Tema claro/escuro: o tema inicial ja foi aplicado no <head> (sem flash).
     Aqui apenas sincronizamos o botao e permitimos alternar. */
  function currentTheme() {
    var t = document.documentElement.getAttribute("data-theme");
    return t === "light" ? "light" : "dark";
  }

  function syncThemeButton() {
    var btn = document.querySelector("[data-theme-toggle]");
    if (!btn) return;
    var isLight = currentTheme() === "light";
    btn.setAttribute("aria-pressed", isLight ? "true" : "false");
    var label = btn.querySelector("[data-theme-label]");
    if (label) label.textContent = isLight ? "Tema escuro" : "Tema claro";
    btn.setAttribute(
      "aria-label",
      isLight ? "Alternar para o tema escuro" : "Alternar para o tema claro"
    );
  }

  function toggleTheme() {
    var next = currentTheme() === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch (err) {
      /* localStorage indisponivel: tema vale apenas nesta sessao */
    }
    syncThemeButton();
  }

  var themeBtn = document.querySelector("[data-theme-toggle]");
  if (themeBtn) {
    themeBtn.addEventListener("click", toggleTheme);
    syncThemeButton();
  }

  /* Menu mobile */
  var navToggle = document.querySelector("[data-nav-toggle]");
  var nav = document.querySelector("[data-site-nav]");
  if (navToggle && nav) {
    function closeNav() {
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    }
    navToggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (event) {
      if (event.target && event.target.tagName === "A") closeNav();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        closeNav();
        navToggle.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 860) closeNav();
    });
  }

  // Instagram e TikTok
  setHref(["#hero-instagram", "#card-instagram", 'a[data-link="instagram"]'], cfg.instagram);
  setHref(["#hero-tiktok", "#card-tiktok", 'a[data-link="tiktok"]'], cfg.tiktok);
  setText("#tiktok-handle", cfg.tiktokHandle);

  var igHandle = document.querySelector('[data-link="instagram"] .social-handle');
  if (igHandle && cfg.instagramHandle) igHandle.textContent = cfg.instagramHandle;
  var igHandle2 = document.querySelector("#instagram-handle");
  if (igHandle2 && cfg.instagramHandle) igHandle2.textContent = cfg.instagramHandle;

  // Link de afiliado: exibido somente quando houver URL http(s) valida
  var affiliateCard = document.querySelector("#card-affiliate");
  if (affiliateCard) {
    if (isHttpUrl(cfg.affiliate)) {
      affiliateCard.setAttribute("href", cfg.affiliate.trim());
      affiliateCard.removeAttribute("hidden");
      setText("#affiliate-tag", cfg.affiliateTag);
      setText("#affiliate-label", cfg.affiliateLabel);
      setText("#affiliate-desc", cfg.affiliateDesc);
    } else {
      affiliateCard.setAttribute("hidden", "");
    }
  }

  // Aviso de publicidade de apostas (18+), exibido somente quando ha link de afiliado
  if (isHttpUrl(cfg.affiliate)) {
    var bar = document.querySelector("[data-age-notice]");
    if (bar) bar.removeAttribute("hidden");

    // Todos os botoes de acesso da Central apontam para o link de afiliado
    var affiliateUrl = cfg.affiliate.trim();
    document.querySelectorAll("[data-affiliate-link]").forEach(function (node) {
      node.setAttribute("href", affiliateUrl);
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener sponsored");
      node.removeAttribute("hidden");
    });

    var sticky = document.querySelector("[data-sticky-cta]");
    if (sticky) sticky.removeAttribute("hidden");
  }

  // Ano automatico no rodape (mantem 2026 se o script falhar)
  var yearNodes = document.querySelectorAll("[data-current-year]");
  yearNodes.forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });

  /* Service worker (PWA) com degradacao segura */
  if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
    var swUrl = window.location.pathname.indexOf("/artigos/") !== -1 ? "../sw.js" : "sw.js";
    window.addEventListener("load", function () {
      navigator.serviceWorker.register(swUrl).catch(function () {
        /* PWA nao suportado ou falhou: o site continua funcionando normalmente */
      });
    });
  }
})();
