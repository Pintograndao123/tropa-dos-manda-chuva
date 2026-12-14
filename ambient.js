/* Camada ambiente da Central: notas e moedas abstratas em canvas.
   Arte original (nao usa imagem de terceiros). Leve, sem dependencias.
   Respeita prefers-reduced-motion e pausa quando a aba nao esta visivel. */
(function () {
  "use strict";

  var canvas = document.getElementById("hub-particles");
  if (!canvas || !canvas.getContext) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce.matches) return;

  var ctx = canvas.getContext("2d");
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0;
  var H = 0;
  var items = [];
  var running = true;
  var raf = 0;

  var GOLD = "245, 196, 81";
  var TEAL = "53, 208, 186";

  function resize() {
    var rect = canvas.parentElement.getBoundingClientRect();
    W = Math.max(320, rect.width);
    H = Math.max(320, rect.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seed() {
    var count = Math.round(Math.min(26, Math.max(10, W / 60)));
    items = [];
    for (var i = 0; i < count; i++) {
      items.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.15 - Math.random() * 0.35,
        r: 8 + Math.random() * 16,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.006,
        kind: Math.random() > 0.45 ? "note" : "coin",
        hue: Math.random() > 0.5 ? GOLD : TEAL,
        alpha: 0.10 + Math.random() * 0.22
      });
    }
  }

  function drawNote(p) {
    var w = p.r * 2.4;
    var h = p.r * 1.2;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.alpha;
    ctx.strokeStyle = "rgb(" + p.hue + ")";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.beginPath();
    ctx.arc(0, 0, h * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawCoin(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = p.alpha;
    ctx.strokeStyle = "rgb(" + p.hue + ")";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.r * 0.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, p.r * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < items.length; i++) {
      var p = items[i];
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      if (p.y < -40) { p.y = H + 40; p.x = Math.random() * W; }
      if (p.x < -40) { p.x = W + 40; }
      if (p.x > W + 40) { p.x = -40; }
      if (p.kind === "note") drawNote(p); else drawCoin(p);
    }
    raf = window.requestAnimationFrame(frame);
  }

  function start() {
    if (raf) window.cancelAnimationFrame(raf);
    running = true;
    raf = window.requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  }

  resize();
  seed();
  start();

  var t = null;
  window.addEventListener("resize", function () {
    window.clearTimeout(t);
    t = window.setTimeout(function () { resize(); seed(); }, 180);
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
  });

  if (reduce.addEventListener) {
    reduce.addEventListener("change", function (e) {
      if (e.matches) stop(); else start();
    });
  }
})();
