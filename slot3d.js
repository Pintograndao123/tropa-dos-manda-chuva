/* ============================================================
   slot3d.js — Slot 3D de demonstracao (Three.js, WebGL)
   Cena: rolo de 3 carretéis girando, moedas de ouro e notas
   caindo, luzes quentes e reflexos. Tudo procedural (canvas),
   sem imagens externas. Demo ilustrativa — nao e jogo real.

   API:  window.SlotDemo.spin()  -> Promise<boolean win>
         evento "slot:win" no document quando os 3 batem.
   ============================================================ */

import * as THREE from "./vendor/three.module.min.js";

const canvas = document.getElementById("slot-canvas");
const stage = document.getElementById("slot-stage");

if (canvas && stage && !document.documentElement.classList.contains("no-webgl")) {
  init();
}

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (err) {
    document.documentElement.classList.add("no-webgl");
    return;
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0, 0.42, 8.6);
  camera.lookAt(0, -0.06, 0);

  const root = new THREE.Group();
  scene.add(root);

  /* ---------------------------------------------------------- ambiente/reflexos */
  scene.environment = buildEnvTexture(renderer);

  /* ---------------------------------------------------------- luzes */
  scene.add(new THREE.HemisphereLight(0xfff1cd, 0x06120c, 0.55));

  const key = new THREE.DirectionalLight(0xffe0a0, 2.4);
  key.position.set(4, 6, 7);
  scene.add(key);

  const warm = new THREE.PointLight(0xff7d1a, 64, 16, 2);
  warm.position.set(-3.4, 0.8, 3.4);
  scene.add(warm);

  const limeLight = new THREE.PointLight(0x9dff3c, 46, 16, 2);
  limeLight.position.set(3.4, -1.4, 2.8);
  scene.add(limeLight);

  const rim = new THREE.DirectionalLight(0x8dff36, 1.1);
  rim.position.set(-4, -2, -5);
  scene.add(rim);

  /* ---------------------------------------------------------- materiais */
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd24a,
    metalness: 0.92,
    roughness: 0.2,
    emissive: 0x8a5a00,
    emissiveIntensity: 0.62,
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x0b1a12,
    metalness: 0.72,
    roughness: 0.38,
  });

  const barrelMat = new THREE.MeshStandardMaterial({
    color: 0x08110c,
    metalness: 0.6,
    roughness: 0.5,
  });

  /* ---------------------------------------------------------- moldura do slot */
  const cabinet = new THREE.Group();
  root.add(cabinet);

  const back = new THREE.Mesh(new THREE.BoxGeometry(4.05, 2.55, 0.55), darkMetal);
  back.position.set(0, 0, -1.06);
  cabinet.add(back);

  const trimY = 1.3;
  const bars = [
    { g: [4.24, 0.11, 0.62], p: [0, trimY, -0.52] },
    { g: [4.24, 0.11, 0.62], p: [0, -trimY, -0.52] },
    { g: [0.11, 2.7, 0.62], p: [-2.06, 0, -0.52] },
    { g: [0.11, 2.7, 0.62], p: [2.06, 0, -0.52] },
    { g: [0.055, 2.54, 0.2], p: [-0.64, 0, 0.56] },
    { g: [0.055, 2.54, 0.2], p: [0.64, 0, 0.56] },
  ];
  for (const b of bars) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...b.g), goldMat);
    mesh.position.set(...b.p);
    cabinet.add(mesh);
  }

  /* letreiro luminoso */
  const signTex = drawSignTexture();
  const signMat = new THREE.MeshBasicMaterial({
    map: signTex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.55), signMat);
  sign.position.set(0, 1.86, -0.42);
  cabinet.add(sign);

  /* ---------------------------------------------------------- carretéis */
  const SYMBOL_COUNT = 8;
  const reelRadius = 1.02;
  const reelWidth = 1.18;
  const reelGroupZ = -0.46;
  const reelX = [-1.32, 0, 1.32];

  const reels = [];
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = Math.PI / 2; // eixo do cilindro passa a ser X (horizontal)
    pivot.position.set(reelX[i], 0, reelGroupZ);

    const symbolTex = drawReelTexture(i);
    const geo = new THREE.CylinderGeometry(reelRadius, reelRadius, reelWidth, 72, 1, true);
    const mat = new THREE.MeshStandardMaterial({
      map: symbolTex,
      roughness: 0.38,
      metalness: 0.18,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    pivot.add(mesh);
    root.add(pivot);

    reels.push({
      pivot,
      mesh,
      angle: 0,
      spinning: false,
      spinFrom: 0,
      spinTo: 0,
      startAt: 0,
      stopAt: 0,
    });
  }

  /* tambor interno escuro para profundidade */
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.9, 24, 1, true), barrelMat);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, 0, reelGroupZ);
  drum.material.side = THREE.BackSide;
  root.add(drum);

  /* ---------------------------------------------------------- moedas e notas */
  const isSmall = () => window.innerWidth < 700;
  const COIN_N = isSmall() ? 64 : 118;
  const NOTE_N = isSmall() ? 14 : 26;

  const coinGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 20);
  const coins = new THREE.InstancedMesh(coinGeo, goldMat, COIN_N);
  coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  coins.frustumCulled = false;
  root.add(coins);

  const noteTex = drawNoteTexture();
  const noteMat = new THREE.MeshStandardMaterial({
    map: noteTex,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.5,
    metalness: 0.1,
    emissive: 0x0a3d22,
    emissiveIntensity: 0.4,
  });
  const noteGeo = new THREE.PlaneGeometry(0.62, 0.3);
  const notes = new THREE.InstancedMesh(noteGeo, noteMat, NOTE_N);
  notes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  notes.frustumCulled = false;
  root.add(notes);

  const dummy = new THREE.Object3D();
  const particles = [];

  function resetCoin(p, initial) {
    p.kind = "coin";
    p.x = (Math.random() - 0.5) * 6.4;
    p.y = initial ? -2.8 + Math.random() * 6 : 3.4 + Math.random() * 2.2;
    p.z = -0.9 + Math.random() * 2.3;
    p.vx = (Math.random() - 0.5) * 0.16;
    p.vy = -0.38 - Math.random() * 0.55;
    p.rx = Math.random() * Math.PI * 2;
    p.ry = Math.random() * Math.PI * 2;
    p.rz = Math.random() * Math.PI * 2;
    p.srx = (Math.random() - 0.5) * 2.4;
    p.sry = (Math.random() - 0.5) * 3.2;
    p.scale = 0.72 + Math.random() * 0.7;
    p.sway = Math.random() * Math.PI * 2;
  }

  function resetNote(p, initial) {
    p.kind = "note";
    p.x = (Math.random() - 0.5) * 6.2;
    p.y = initial ? -2.8 + Math.random() * 6 : 3.6 + Math.random() * 2.4;
    p.z = -1.2 + Math.random() * 2.4;
    p.vx = (Math.random() - 0.5) * 0.2;
    p.vy = -0.26 - Math.random() * 0.3;
    p.rx = Math.random() * Math.PI * 2;
    p.ry = Math.random() * Math.PI * 2;
    p.rz = Math.random() * Math.PI * 2;
    p.srx = (Math.random() - 0.5) * 0.9;
    p.sry = (Math.random() - 0.5) * 0.9;
    p.scale = 0.8 + Math.random() * 0.55;
    p.sway = Math.random() * Math.PI * 2;
  }

  for (let i = 0; i < COIN_N; i++) {
    const p = {};
    resetCoin(p, true);
    particles.push(p);
  }
  for (let i = 0; i < NOTE_N; i++) {
    const p = {};
    resetNote(p, true);
    particles.push(p);
  }

  /* ---------------------------------------------------------- dimensionamento */
  function resize() {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(240, rect.width);
    const h = Math.max(240, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, isSmall() ? 1.35 : 1.6);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 520 ? 40 : 34;
    camera.updateProjectionMatrix();
  }
  resize();

  if ("ResizeObserver" in window) {
    new ResizeObserver(resize).observe(stage);
  } else {
    window.addEventListener("resize", resize);
  }

  /* ---------------------------------------------------------- giro */
  const SYM_STEP = (Math.PI * 2) / SYMBOL_COUNT;
  const btn = document.getElementById("demo-spin");
  const resultEl = document.getElementById("demo-result");
  let spinning = false;
  let lastWinAt = 0;

  function frontIndex(reel) {
    const phase = -reel.angle / SYM_STEP;
    return ((Math.round(phase) % SYMBOL_COUNT) + SYMBOL_COUNT) % SYMBOL_COUNT;
  }

  function alignTo(reel, symbolIndex, extraTurns, startAngle) {
    // o simbolo k fica de frente quando angle = -k * SYM_STEP (mod 2pi)
    const desired = -symbolIndex * SYM_STEP;
    const current = startAngle % (Math.PI * 2);
    let delta = (desired - current) % SYM_STEP;
    if (delta < 0) delta += SYM_STEP;
    // adiciona pequena aleatoriedade dentro da celula para nao ficar seco
    // (nao: precisa alinhar) -> alinha exatamente
    return startAngle + extraTurns * Math.PI * 2 + delta;
  }

  function setSpinUI(on) {
    if (btn) {
      btn.disabled = on;
      const label = btn.querySelector("span");
      if (label) label.textContent = on ? "Girando..." : "Girar demo";
    }
  }

  function showResult(text) {
    if (!resultEl) return;
    resultEl.textContent = text;
    resultEl.classList.add("is-on");
    clearTimeout(showResult.t);
    showResult.t = setTimeout(() => resultEl.classList.remove("is-on"), 3200);
  }

  function spin() {
    if (spinning) return Promise.resolve(false);
    spinning = true;
    setSpinUI(true);

    const now = performance.now();
    // resultado: ~22% de chance de bater os 3 (demo)
    const win = Math.random() < 0.22;
    const winSymbol = Math.floor(Math.random() * SYMBOL_COUNT);
    const targets = win
      ? [winSymbol, winSymbol, winSymbol]
      : [0, 1, 2].map(() => Math.floor(Math.random() * SYMBOL_COUNT));
    if (!win) {
      // garante que nao saiu trinca por acidente
      if (targets[0] === targets[1] && targets[1] === targets[2]) {
        targets[2] = (targets[2] + 3) % SYMBOL_COUNT;
      }
    }

    const durations = [1500, 1950, 2420];

    reels.forEach((reel, i) => {
      reel.spinning = true;
      reel.spinFrom = reel.angle;
      reel.spinTo = alignTo(reel, targets[i], 5 + i * 2 + Math.floor(Math.random() * 2), reel.spinFrom);
      // como alignTo usa relativo ao start, ajustar o giro total:
      const startMod = reel.spinFrom;
      const desired = -targets[i] * SYM_STEP;
      let delta = (desired - (startMod % (Math.PI * 2))) % SYM_STEP;
      if (delta < 0) delta += SYM_STEP;
      reel.spinTo = startMod + (5 + i * 2 + Math.floor(Math.random() * 2)) * Math.PI * 2 + delta;
      reel.startAt = now;
      reel.stopAt = now + durations[i];
    });

    return new Promise((resolve) => {
      spinResolve = (won) => resolve(won);
      spinWin = win;
    });
  }

  let spinResolve = null;
  let spinWin = false;

  function finishSpin() {
    spinning = false;
    setSpinUI(false);
    if (spinWin) {
      celebrate();
      lastWinAt = performance.now();
      document.dispatchEvent(new CustomEvent("slot:win"));
      showResult("Bateu 3 iguais! Jogue pra valer →");
      // pulsa o botao principal de CTA
      document.querySelectorAll("[data-cta]").forEach((el) => el.classList.add("is-pulse"));
      setTimeout(() => {
        document.querySelectorAll("[data-cta].is-pulse").forEach((el) => el.classList.remove("is-pulse"));
      }, 2600);
      if (spinResolve) spinResolve(true);
    } else {
      showResult("Quase! Gira de novo — ou jogue pra valer");
      if (spinResolve) spinResolve(false);
    }
    spinResolve = null;
  }

  /* ---------------------------------------------------------- celebracao */
  function celebrate() {
    for (const p of particles) {
      if (p.kind === "coin") {
        p.vy = 1.4 + Math.random() * 2.4;
        p.vx = (Math.random() - 0.5) * 2.2;
      } else {
        p.vy = 0.9 + Math.random() * 1.2;
        p.vx = (Math.random() - 0.5) * 1.1;
      }
    }
    flash = 1;
  }

  let flash = 0;

  /* ---------------------------------------------------------- parallax */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  stage.addEventListener("pointerleave", () => {
    pointer.tx = 0;
    pointer.ty = 0;
  });

  /* ---------------------------------------------------------- render */
  const clock = new THREE.Clock();
  let visible = true;
  let rafId = 0;

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  function renderFrame(dt, now) {
    // parallax suave
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3.5);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3.5);
    root.rotation.y = pointer.x * 0.16;
    root.rotation.x = pointer.y * 0.08;

    // carretéis
    let anySpinning = false;
    for (const reel of reels) {
      if (reel.spinning) {
        anySpinning = true;
        const t = Math.min(1, (now - reel.startAt) / (reel.stopAt - reel.startAt));
        const e = easeOutQuart(t);
        reel.angle = reel.spinFrom + (reel.spinTo - reel.spinFrom) * e;
        reel.mesh.rotation.y = reel.angle;
        if (t >= 1) {
          reel.spinning = false;
          reel.angle = reel.spinTo % (Math.PI * 2);
          reel.mesh.rotation.y = reel.angle;
        }
      }
    }
    if (spinning && !anySpinning) finishSpin();

    // letreiro leve pulsacao
    sign.material.opacity = 0.82 + Math.sin(now * 0.0028) * 0.18;

    // particulas
    let idx = 0;
    for (const p of particles) {
      const gravity = p.kind === "coin" ? 3.4 : 1.1;
      p.vy -= gravity * dt * 0.55;
      p.sway += dt * 1.6;
      p.x += (p.vx + Math.sin(p.sway) * 0.12) * dt;
      p.y += p.vy * dt;
      p.rx += p.srx * dt;
      p.ry += p.sry * dt;
      p.rz += dt * 0.4;

      if (p.y < -3.2) {
        if (p.kind === "coin") resetCoin(p, false);
        else resetNote(p, false);
      }

      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      if (p.kind === "coin") coins.setMatrixAt(idx++, dummy.matrix);
      else notes.setMatrixAt(idx - COIN_N, dummy.matrix);
    }
    coins.instanceMatrix.needsUpdate = true;
    notes.instanceMatrix.needsUpdate = true;

    // flash de premio
    if (flash > 0.001) {
      renderer.toneMappingExposure = 1.12 + flash * 0.5;
      flash *= Math.pow(0.02, dt);
    } else {
      renderer.toneMappingExposure = 1.12;
    }

    renderer.render(scene, camera);
  }

  function loop() {
    if (!visible || document.hidden) {
      rafId = 0;
      return;
    }
    const dt = Math.min(0.05, clock.getDelta());
    renderFrame(dt, performance.now());
    rafId = window.requestAnimationFrame(loop);
  }

  function startLoop() {
    if (rafId) return;
    clock.getDelta();
    rafId = window.requestAnimationFrame(loop);
  }

  /* pausa fora da tela / aba escondida */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
        if (visible) startLoop();
      },
      { threshold: 0.05 }
    ).observe(stage);
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) startLoop();
  });

  /* ---------------------------------------------------------- API + botao */
  if (btn) {
    btn.addEventListener("click", () => {
      spin();
    });
  }

  window.SlotDemo = {
    spin,
    isSpinning: () => spinning,
  };

  /* pose inicial: 7 7 7 na frente */
  reels.forEach((r) => {
    r.angle = 0;
    r.mesh.rotation.y = 0;
  });
  renderFrame(0.016, performance.now());

  if (reduceMotion.matches) {
    // sem animacao: mostra um quadro estatico bonito, sem loop
    renderFrame(0.016, performance.now());
    if (btn) {
      btn.addEventListener("click", () => {
        showResult("No celular o jogo é na BBB5 →");
      });
    }
  } else {
    startLoop();
    // giro de atracao ao carregar
    window.setTimeout(() => {
      if (!spinning) spin();
    }, 900);
  }

  /* ---------------------------------------------------------- texturas procedurais */

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function drawSignTexture() {
    const c = makeCanvas(1024, 224);
    const g = c.getContext("2d");

    g.clearRect(0, 0, c.width, c.height);
    // placa arredondada
    const r = 44;
    g.beginPath();
    g.moveTo(r, 8);
    g.arcTo(c.width - 8, 8, c.width - 8, 8 + r, r);
    g.arcTo(c.width - 8, c.height - 8, c.width - 8 - r, c.height - 8, r);
    g.arcTo(8, c.height - 8, 8, c.height - 8 - r, r);
    g.arcTo(8, 8, 8 + r, 8, r);
    g.closePath();
    g.fillStyle = "#140d02";
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = "#ffc63a";
    g.stroke();

    g.font = "900 118px 'Arial Black', Impact, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const label = "JACKPOT";
    const grad = g.createLinearGradient(0, 30, 0, 190);
    grad.addColorStop(0, "#fff3b0");
    grad.addColorStop(0.5, "#ffd24a");
    grad.addColorStop(1, "#ff8a00");
    g.shadowColor = "rgba(255, 170, 0, 0.9)";
    g.shadowBlur = 26;
    g.fillStyle = grad;
    g.fillText(label, c.width / 2, c.height / 2 + 6);
    g.shadowBlur = 0;

    // estrelinhas
    for (let i = 0; i < 14; i++) {
      const x = 60 + i * 68;
      const y = i % 2 === 0 ? 28 : c.height - 28;
      g.beginPath();
      g.arc(x, y, 4, 0, Math.PI * 2);
      g.fillStyle = i % 2 ? "#a8ff3e" : "#ffd24a";
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function rrect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + r, r);
    g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.arcTo(x, y + h, x, y + h - r, r);
    g.arcTo(x, y, x + r, y, r);
    g.closePath();
  }

  function drawSymbol(g, kind, cx, cy, s) {
    // placa de fundo
    const w = s * 0.86;
    const h = s * 0.92;
    rrect(g, cx - w / 2, cy - h / 2, w, h, s * 0.14);
    const bg = g.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
    bg.addColorStop(0, "#173324");
    bg.addColorStop(1, "#07120c");
    g.fillStyle = bg;
    g.fill();
    g.lineWidth = s * 0.035;
    g.strokeStyle = "rgba(255, 198, 58, 0.85)";
    g.stroke();

    g.textAlign = "center";
    g.textBaseline = "middle";
    g.save();
    g.translate(cx, cy);

    if (kind === "seven") {
      const grad = g.createLinearGradient(0, -s * 0.32, 0, s * 0.34);
      grad.addColorStop(0, "#fff0a8");
      grad.addColorStop(0.45, "#ffc93a");
      grad.addColorStop(1, "#ff5a1f");
      g.font = `900 ${Math.round(s * 0.62)}px 'Arial Black', Impact, sans-serif`;
      g.shadowColor = "rgba(255, 120, 0, 0.85)";
      g.shadowBlur = s * 0.16;
      g.fillStyle = grad;
      g.fillText("7", 0, s * 0.04);
      g.shadowBlur = 0;
    } else if (kind === "bar") {
      g.font = `900 ${Math.round(s * 0.3)}px 'Arial Black', Impact, sans-serif`;
      g.fillStyle = "#ffd24a";
      g.fillText("BAR", 0, 0);
    } else if (kind === "gem") {
      const gem = g.createLinearGradient(0, -s * 0.3, 0, s * 0.3);
      gem.addColorStop(0, "#c9fff2");
      gem.addColorStop(0.5, "#2fe6c3");
      gem.addColorStop(1, "#0b8f7b");
      g.fillStyle = gem;
      g.shadowColor = "rgba(47, 230, 195, 0.8)";
      g.shadowBlur = s * 0.14;
      g.beginPath();
      g.moveTo(0, -s * 0.34);
      g.lineTo(s * 0.3, 0);
      g.lineTo(0, s * 0.34);
      g.lineTo(-s * 0.3, 0);
      g.closePath();
      g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(255,255,255,0.6)";
      g.lineWidth = s * 0.025;
      g.stroke();
    } else if (kind === "coin") {
      g.fillStyle = "#ffc63a";
      g.shadowColor = "rgba(255, 198, 58, 0.8)";
      g.shadowBlur = s * 0.14;
      g.beginPath();
      g.arc(0, 0, s * 0.32, 0, Math.PI * 2);
      g.fill();
      g.shadowBlur = 0;
      g.fillStyle = "#7a4c00";
      g.font = `900 ${Math.round(s * 0.3)}px 'Arial Black', Impact, sans-serif`;
      g.fillText("R$", 0, s * 0.03);
    } else if (kind === "crown") {
      g.fillStyle = "#a8ff3e";
      g.shadowColor = "rgba(168, 255, 62, 0.8)";
      g.shadowBlur = s * 0.14;
      g.beginPath();
      g.moveTo(-s * 0.3, s * 0.22);
      g.lineTo(-s * 0.34, -s * 0.2);
      g.lineTo(-s * 0.12, 0);
      g.lineTo(0, -s * 0.3);
      g.lineTo(s * 0.12, 0);
      g.lineTo(s * 0.34, -s * 0.2);
      g.lineTo(s * 0.3, s * 0.22);
      g.closePath();
      g.fill();
      g.shadowBlur = 0;
    } else {
      // "wild" / star
      g.fillStyle = "#ffd24a";
      g.shadowColor = "rgba(255, 210, 74, 0.85)";
      g.shadowBlur = s * 0.15;
      g.beginPath();
      const R1 = s * 0.34, R2 = s * 0.15, spikes = 5;
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i * Math.PI) / spikes - Math.PI / 2;
        const rr = i % 2 === 0 ? R1 : R2;
        const px = Math.cos(ang) * rr;
        const py = Math.sin(ang) * rr;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
      g.shadowBlur = 0;
    }

    g.restore();
  }

  function drawReelTexture(seed) {
    const symbols = ["seven", "gem", "coin", "bar", "crown", "star", "seven", "gem"];
    // rotaciona a ordem por carretel para nao ficar igual
    const order = symbols.slice();
    const shift = (seed * 3) % SYMBOL_COUNT;
    const rotated = order.slice(shift).concat(order.slice(0, shift));

    const cellW = 256;
    const c = makeCanvas(cellW * SYMBOL_COUNT, 512);
    const g = c.getContext("2d");

    // fundo do carretel
    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, "#1c3a29");
    bg.addColorStop(0.5, "#102518");
    bg.addColorStop(1, "#08120d");
    g.fillStyle = bg;
    g.fillRect(0, 0, c.width, 512);

    // divisorias finas
    g.strokeStyle = "rgba(0,0,0,0.35)";
    g.lineWidth = 4;
    for (let i = 0; i <= SYMBOL_COUNT; i++) {
      g.beginPath();
      g.moveTo(i * cellW, 0);
      g.lineTo(i * cellW, 512);
      g.stroke();
    }

    for (let i = 0; i < SYMBOL_COUNT; i++) {
      drawSymbol(g, rotated[i], i * cellW + cellW / 2, 256, 440);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  function drawNoteTexture() {
    const c = makeCanvas(512, 248);
    const g = c.getContext("2d");

    // nota estilizada (nao imita cedula real): verde + ouro
    const bg = g.createLinearGradient(0, 0, 512, 248);
    bg.addColorStop(0, "#0f7a45");
    bg.addColorStop(0.5, "#138a4e");
    bg.addColorStop(1, "#0a5c33");
    rrect(g, 0, 0, 512, 248, 26);
    g.fillStyle = bg;
    g.fill();

    g.lineWidth = 10;
    g.strokeStyle = "#ffd24a";
    rrect(g, 14, 14, 484, 220, 18);
    g.stroke();

    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#ffe9a1";
    g.font = "900 108px 'Arial Black', Impact, sans-serif";
    g.fillText("R$", 256, 128);

    g.font = "900 34px 'Arial Black', Impact, sans-serif";
    g.fillStyle = "#ffd24a";
    g.fillText("TROPA", 86, 52);
    g.fillText("BÔNUS", 426, 52);
    g.fillText("BÔNUS", 86, 204);
    g.fillText("TROPA", 426, 204);

    g.fillStyle = "#a8ff3e";
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc(40 + i * 86, 128, 6, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function buildEnvTexture(rendererRef) {
    const c = makeCanvas(512, 256);
    const g = c.getContext("2d");

    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#0a2418");
    grad.addColorStop(0.42, "#10331f");
    grad.addColorStop(0.5, "#ffcf5c");
    grad.addColorStop(0.58, "#4a2a07");
    grad.addColorStop(1, "#040a07");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 256);

    // janelas de luz (highlights para o metal)
    g.fillStyle = "rgba(255, 240, 200, 0.95)";
    g.fillRect(60, 54, 46, 36);
    g.fillRect(330, 40, 38, 30);
    g.fillStyle = "rgba(168, 255, 62, 0.9)";
    g.fillRect(410, 70, 30, 26);
    g.fillStyle = "rgba(255, 140, 40, 0.9)";
    g.fillRect(230, 60, 36, 30);

    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;

    const pmrem = new THREE.PMREMGenerator(rendererRef);
    const env = pmrem.fromEquirectangular(tex).texture;
    pmrem.dispose();
    tex.dispose();
    return env;
  }
}
