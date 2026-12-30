/* Hourly website: intro (chaos → particles → hourglass → phone), scroll story, 3D effects.
   No libraries. Performance: only transforms/opacity are animated, each section is updated only while it
   is on screen, layout is measured on resize (not every frame) and the particles are pre-rendered sprites. */
(() => {
  "use strict";

  const APP_STORE_URL = "https://apps.apple.com/app/id6851056220";
  // Set to true on launch day: the buttons then open the App Store ("in January" until then).
  const LIVE = false;
  const isLive = () => LIVE;

  const I18N = window.HOURLY_I18N;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const small = () => window.innerWidth < 700;

  /* ---------------- Theme (light / dark) ---------------- */
  const root = document.documentElement;
  const theme = () => (root.dataset.theme === "light" ? "light" : "dark");
  function applyTheme(next) {
    root.dataset.theme = next;
    localStorage.setItem("hourly.theme", next);
    $('meta[name="theme-color"]').setAttribute("content", next === "light" ? "#FAFAFD" : "#0B1236");
    setScreens();
  }
  $("#themeToggle").addEventListener("click", () => applyTheme(theme() === "light" ? "dark" : "light"));

  // Screenshots: light or dark, Romanian or English (Russian uses the English ones).
  function setScreens() {
    const folder = lang === "ro" ? "ro" : "en";
    const base = theme() === "light" ? "assets/screens-light" : "assets/screens";
    $$("img[data-screen]").forEach((img) => {
      const src = `${base}/${folder}/${img.dataset.screen}.jpg`;
      if (img.getAttribute("src") !== src) img.src = src;
    });
  }

  /* ---------------- Language ---------------- */
  let lang = "ro";
  const LEGAL = {
    ro: { privacy: "politica-de-confidentialitate.html", terms: "termeni.html" },
    en: { privacy: "privacy-policy.html", terms: "terms.html" },
  };

  function pickLanguage() {
    const saved = localStorage.getItem("hourly.lang");
    if (saved && I18N[saved]) return saved;
    const nav = (navigator.language || "ro").slice(0, 2).toLowerCase();
    return I18N[nav] ? nav : "en";
  }

  function splitWords(el) {
    const text = el.textContent.trim();
    el.textContent = "";
    text.split(/\s+/).forEach((word, i) => {
      const w = document.createElement("span");
      w.className = "w";
      const inner = document.createElement("span");
      inner.textContent = word;
      inner.style.setProperty("--i", i);
      w.appendChild(inner);
      el.appendChild(w);
      el.appendChild(document.createTextNode(" "));
    });
  }

  function applyLanguage(code) {
    lang = code;
    const t = I18N[code];
    document.documentElement.lang = code;
    document.title = t["meta.title"];
    $('meta[name="description"]').setAttribute("content", t["meta.description"]);
    $$("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      let value = t[key];
      if (key === "hero.cta" && isLive()) value = t["hero.ctaLive"];
      if (key === "finale.soon" && isLive()) value = t["finale.live"];
      if (value === undefined) return;
      el.textContent = value;
      if (el.classList.contains("split")) {
        const wasIn = el.classList.contains("in");
        splitWords(el);
        if (wasIn) { el.classList.remove("in"); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("in"))); }
      }
    });
    setScreens();
    const legal = LEGAL[code === "ro" ? "ro" : "en"];  // the policy exists in Romanian and English
    $$("[data-legal]").forEach((a) => { a.href = legal[a.dataset.legal]; });
    $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === code)));
    localStorage.setItem("hourly.lang", code);
    buildChaos();
  }

  $$(".lang button").forEach((b) => b.addEventListener("click", () => applyLanguage(b.dataset.lang)));
  $$(".store-link").forEach((a) => { if (isLive()) { a.href = APP_STORE_URL; a.target = "_blank"; a.rel = "noopener"; } });

  /* ---------------- Reveal on scroll (starts a little before the element is visible) ---------------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); revealObserver.unobserve(e.target); } });
  }, { threshold: 0.01, rootMargin: "0px 0px 12% 0px" });

  function observeReveals() {
    $$(".grid, .plans").forEach((g) => $$(".reveal", g).forEach((el, i) => el.style.setProperty("--d", `${(i % 3) * 50}ms`)));
    $$(".reveal, .split").forEach((el) => { if (!el.closest(".hero")) revealObserver.observe(el); });
  }

  /* ---------------- Which sections are on screen (only those are animated) ---------------- */
  const visible = new Set();
  const visObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
  }, { rootMargin: "20% 0px 20% 0px" });
  ["hero", "story", "gallery", "download"].forEach((id) => visObserver.observe(document.getElementById(id)));

  // Section positions, measured on load and resize instead of every frame.
  const layout = { story: { top: 0, h: 1 }, gallery: { top: 0, h: 1 }, finale: { top: 0 } };
  function measure() {
    const top = (el) => el.getBoundingClientRect().top + window.scrollY;
    const s = $("#story"), g = $("#gallery"), f = $("#download");
    layout.story = { top: top(s), h: s.offsetHeight };
    layout.gallery = { top: top(g), h: g.offsetHeight };
    layout.finale = { top: top(f) };
  }

  /* ---------------- The chaos of the day (hero papers) ---------------- */
  const chaos = $("#chaos");
  let papers = [];

  function buildChaos() {
    if (!chaos || reduceMotion) return;
    chaos.innerHTML = "";
    papers = [];
    if (document.body.classList.contains("intro-done")) return;
    const t = I18N[lang];
    const count = small() ? 8 : 14;
    for (let i = 0; i < count; i++) {
      const kind = ["note", "receipt", "calendar", "note", "receipt"][i % 5];
      const el = document.createElement("div");
      el.className = `paper ${kind}`;
      if (kind === "note") {
        el.textContent = t.chaos[i % t.chaos.length];
        el.style.setProperty("--pw", `${rand(96, 130)}px`); el.style.setProperty("--ph", `${rand(90, 120)}px`);
      } else if (kind === "receipt") {
        el.innerHTML = `<b>${t["chaos.receipt"]}</b>${"·····<br>".repeat(4)}<b>${t["chaos.total"]} ${rand(9, 240).toFixed(2)}</b>`;
        el.style.setProperty("--pw", `${rand(86, 110)}px`); el.style.setProperty("--ph", `${rand(150, 200)}px`);
      } else {
        el.dataset.month = t["chaos.months"][i % 3];
        el.innerHTML = `<div class="cal">${Array.from({ length: 28 }, (_, d) => `<span>${d + 1}</span>`).join("")}</div>`;
        el.style.setProperty("--pw", `${rand(120, 150)}px`); el.style.setProperty("--ph", `${rand(120, 140)}px`);
      }
      const p = { el, x: rand(2, 96), y: rand(4, 90), z: rand(-420, 120), rx: rand(-50, 50), ry: rand(-60, 60), rz: rand(-40, 40),
        vx: rand(-0.015, 0.015), vy: rand(-0.025, 0.01), vr: rand(-0.3, 0.3) };
      chaos.appendChild(el);
      papers.push(p);
      placePaper(p);
    }
  }

  function placePaper(p) {
    p.el.style.transform = `translate3d(${p.x}vw, ${p.y}vh, ${p.z}px) rotateX(${p.rx}deg) rotateY(${p.ry}deg) rotateZ(${p.rz}deg)`;
  }

  /* ---------------- Particles (canvas, pre-rendered glow sprites) ---------------- */
  const canvas = $("#particles");
  const ctx = canvas.getContext("2d", { alpha: true });
  let W = 0, H = 0, DPR = 1;
  let particles = [];
  let phase = "chaos";                     // chaos → funnel → pour → dust
  let phaseStart = performance.now();
  const INTRO_COUNT = () => (small() ? 260 : 520);
  const DUST_COUNT = () => (small() ? 70 : 140);

  function sprite(color) {
    const c = document.createElement("canvas");
    c.width = c.height = 16;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, color); grad.addColorStop(0.35, color.replace(/[\d.]+\)$/, "0.55)")); grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad; g.fillRect(0, 0, 16, 16);
    return c;
  }
  const SPRITES = { dark: [sprite("rgba(185,192,255,1)"), sprite("rgba(205,180,255,1)")],
                    light: [sprite("rgba(91,101,220,1)"), sprite("rgba(130,100,230,1)")] };

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    measure();
  }

  const makeParticle = (x, y) => ({ x, y, vx: rand(-0.5, 0.5), vy: rand(-0.5, 0.5), tx: 0, ty: 0, spin: 1,
    size: rand(2.5, 7), alpha: rand(0.4, 1), tw: rand(0, 6.28), s: Math.random() < 0.75 ? 0 : 1, life: 1 });

  function seedParticles() { particles = Array.from({ length: INTRO_COUNT() }, () => makeParticle(rand(0, W), rand(0, H))); }

  let phoneBox = null;
  function phoneCenter() {
    if (!phoneBox) {
      const r = $("#heroPhone").getBoundingClientRect();
      phoneBox = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, top: r.top };
    }
    return phoneBox;
  }

  // The funnel of the ad: a wide cone above the phone, narrowing into its screen.
  function funnelTargets() {
    phoneBox = null;
    const c = phoneCenter();
    const topY = Math.max(30, c.top - H * 0.5);
    particles.forEach((p) => {
      const t = Math.pow(Math.random(), 0.7);
      const half = lerp(Math.min(W * 0.32, 400), 6, t);
      p.tx = c.x + rand(-1, 1) * half;
      p.ty = lerp(topY, c.y, t) + rand(-8, 8);
      p.spin = rand(0.6, 1.4) * (Math.random() < 0.5 ? -1 : 1);
    });
  }

  function setPhase(next) { phase = next; phaseStart = performance.now(); if (next === "funnel") funnelTargets(); }

  let lastDraw = 0;
  function drawParticles(now) {
    // The calm dust only needs ~30 frames per second.
    if (phase === "dust" && now - lastDraw < 33) return;
    lastDraw = now;
    ctx.clearRect(0, 0, W, H);
    const elapsed = (now - phaseStart) / 1000;
    const intro = phase !== "dust";
    const light = theme() === "light";
    const sprites = SPRITES[light ? "light" : "dark"];
    if (intro && !light) ctx.globalCompositeOperation = "lighter";
    const c = phase === "pour" || phase === "funnel" ? phoneCenter() : null;
    const scrollShift = window.scrollY * 0.03;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.tw += 0.06;
      if (phase === "chaos") {
        p.x += p.vx; p.y += p.vy;
      } else if (phase === "funnel") {
        const k = clamp(elapsed / 1.1, 0, 1);
        const ease = 0.05 + k * 0.1;
        const ox = Math.cos(now / 1000 * p.spin + i) * 9 * (1 - k);
        p.x += (p.tx + ox - p.x) * ease;
        p.y += (p.ty - p.y) * ease;
      } else if (phase === "pour") {
        const dx = c.x - p.x, dy = c.y - p.y;
        p.x += dx * 0.12; p.y += dy * 0.12;
        if (Math.abs(dx) < c.w * 0.4 && Math.abs(dy) < c.h * 0.4) p.life -= 0.08;
      } else {
        p.x += p.vx * 0.5; p.y += p.vy * 0.5;
        if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
      }
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      const a = p.alpha * (0.6 + 0.4 * Math.sin(p.tw)) * p.life * (intro ? 1 : 0.5) * (light ? 0.7 : 1);
      ctx.globalAlpha = a;
      const y = intro ? p.y : (((p.y - scrollShift * p.size * 0.3) % H) + H) % H;
      const d = p.size * 2;
      ctx.drawImage(sprites[p.s], p.x - p.size, y - p.size, d, d);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  /* ---------------- Intro timeline (about 2.5 s) ---------------- */
  function startIntro() {
    const heroBits = $$(".hero .reveal, .hero .split");
    if (reduceMotion) {
      document.body.classList.add("intro-done");
      heroBits.forEach((el) => el.classList.add("in"));
      particles = Array.from({ length: DUST_COUNT() }, () => makeParticle(rand(0, W), rand(0, H)));
      setPhase("dust");
      return;
    }
    setTimeout(() => heroBits.forEach((el) => el.classList.add("in")), 120);
    // 1.1 s: the papers are pulled in and dissolve into particles
    setTimeout(() => {
      papers.forEach((p, i) => {
        const r = p.el.getBoundingClientRect();
        for (let k = 0; k < 14; k++) particles.push(makeParticle(r.left + rand(0, r.width), r.top + rand(0, r.height)));
        p.el.style.transitionDelay = `${i * 25}ms`;
        p.x = 50 + rand(-6, 6); p.y = 30 + rand(-6, 6); p.z = -900; p.rz += rand(120, 260);
        placePaper(p);
        p.el.classList.add("gone");
      });
      setPhase("funnel");
    }, 1100);
    setTimeout(() => setPhase("pour"), 2150);                                // the hourglass pours into the phone
    setTimeout(() => document.body.classList.add("intro-done"), 2350);       // the phone and the cards appear
    setTimeout(() => {                                                       // calm dust for the rest of the page
      chaos.innerHTML = ""; papers = [];
      particles = Array.from({ length: DUST_COUNT() }, () => makeParticle(rand(0, W), rand(0, H)));
      setPhase("dust");
    }, 3100);
  }

  /* ---------------- Hero 3D (mouse + scroll) ---------------- */
  const heroPhone = $("#heroPhone");
  const glare = heroPhone.querySelector(".glare");
  const floatCards = $$(".float-card");
  let mouseX = 0, mouseY = 0, smx = 0, smy = 0;
  if (finePointer) {
    window.addEventListener("mousemove", (e) => {
      mouseX = e.clientX / window.innerWidth - 0.5;
      mouseY = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });
  }

  function updateHero(now) {
    const s = clamp(window.scrollY / window.innerHeight, 0, 1);
    heroPhone.style.transform = `rotateY(${(-16 + smx * 18 + s * 26).toFixed(2)}deg) rotateX(${(8 - smy * 12 + s * 10).toFixed(2)}deg) rotateZ(${(2 - s * 4).toFixed(2)}deg)`;
    if (glare) glare.style.transform = `translateX(${(smx * -40).toFixed(1)}px)`;
    floatCards.forEach((card, i) => {
      const depth = (i + 1) * 14;
      const bob = Math.sin(now / 1000 * (0.8 + i * 0.15) + i * 2) * 7;   // a gentle float
      card.style.transform = `translate3d(${(smx * -depth).toFixed(1)}px, ${(smy * -depth - s * (60 + i * 30) + bob).toFixed(1)}px, 0)`;
    });
    papers.forEach((p) => {
      if (p.el.classList.contains("gone")) return;
      p.x += p.vx; p.y += p.vy; p.rz += p.vr * 0.2; p.ry += p.vr * 0.3;
      placePaper(p);
    });
  }

  /* ---------------- Scroll story (one phone, four steps) ---------------- */
  const storyPhone = $("#storyPhone");
  const storyFrame = storyPhone.querySelector(".phone-frame");
  const steps = $$(".step");
  const stepScreens = $$("[data-step-screen]");
  const bars = $("#bars3d"), checks = $("#checks"), orbit = $("#orbit");
  let currentStep = -1;
  const sp = { ry: -22, rx: 10, rz: 2, s: 1 };          // smoothed values

  function updateStory() {
    const total = layout.story.h - window.innerHeight;
    const p = clamp((window.scrollY - layout.story.top) / total, 0, 1);
    const step = Math.min(3, Math.floor(p * 4));
    const local = p * 4 - step;
    const target = {
      ry: -22 + step * 14 + Math.sin(local * Math.PI) * 8,
      rx: 10 - Math.sin(p * Math.PI) * 6,
      rz: step === 1 ? -4 : step === 3 ? 0 : 2,
      s: step === 3 ? 0.94 : 1,
    };
    for (const k in sp) sp[k] += (target[k] - sp[k]) * 0.22;
    storyPhone.style.transform = `rotateY(${sp.ry.toFixed(2)}deg) rotateX(${sp.rx.toFixed(2)}deg) rotateZ(${sp.rz.toFixed(2)}deg) scale(${sp.s.toFixed(3)})`;
    if (step !== currentStep) {
      steps.forEach((s, i) => { s.classList.toggle("active", i === step); s.classList.toggle("past", i < step); });
      stepScreens.forEach((img) => img.classList.toggle("active", Number(img.dataset.stepScreen) === step));
      bars.classList.toggle("on", step === 1);
      checks.classList.toggle("on", step === 2);
      orbit.classList.toggle("on", step === 3);
      if (currentStep !== -1 && !reduceMotion) {
        storyFrame.animate(
          [{ transform: "rotateY(0) scale(1)" }, { transform: "rotateY(-14deg) scale(.97)" }, { transform: "rotateY(0) scale(1)" }],
          { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" }
        );
      }
      currentStep = step;
    }
  }

  /* ---------------- Gallery: the fan of phones opens with the scroll ---------------- */
  const fanPhones = $$(".fan-phone").map((el) => ({ el, i: Number(el.dataset.i) }));
  let fanSpread = reduceMotion ? 1 : 0, fanDrawn = -1;
  const fanGap = () => (window.innerWidth < 620 ? 112 : window.innerWidth < 980 ? 175 : 270);
  function updateFan() {
    const start = layout.gallery.top - window.innerHeight * 0.85;
    const end = layout.gallery.top + layout.gallery.h * 0.25;
    const target = reduceMotion ? 1 : clamp((window.scrollY - start) / (end - start), 0, 1);
    fanSpread += (target - fanSpread) * 0.16;
    if (Math.abs(fanSpread - fanDrawn) < 0.0015) return;
    fanDrawn = fanSpread;
    const k = fanSpread, gap = fanGap();
    fanPhones.forEach(({ el, i }) => {
      el.style.transform = `translate3d(${(i * k * gap).toFixed(1)}px, ${(i * i * k * 14).toFixed(1)}px, ${(-i * i * k * 40).toFixed(1)}px) ` +
        `rotateY(${(-i * k * 16).toFixed(2)}deg) rotateZ(${(i * (1 - k) * 5).toFixed(2)}deg) scale(${(1 - i * i * 0.03).toFixed(3)})`;
      el.style.zIndex = String(10 - i * i);
    });
  }

  /* ---------------- Tilt cards ---------------- */
  if (finePointer && !reduceMotion) {
    $$(".tilt").forEach((card) => {
      let raf = 0;
      card.addEventListener("mousemove", (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          card.style.transform = `perspective(900px) rotateX(${((0.5 - y) * 8).toFixed(2)}deg) rotateY(${((x - 0.5) * 9).toFixed(2)}deg) translateZ(6px)`;
          card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`); card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
        });
      });
      card.addEventListener("mouseleave", () => { cancelAnimationFrame(raf); card.style.transform = ""; });
    });
  }

  /* ---------------- Finale (glowing arc + floating icon) ---------------- */
  const finale = $("#download");
  const icon = $(".finale-icon");
  const arc = $(".arc");
  function updateFinale() {
    const p = clamp((window.scrollY + window.innerHeight - layout.finale.top) / window.innerHeight, 0, 1);
    arc.style.transform = `translate(-50%, 0) scale(${lerp(0.55, 1, p).toFixed(3)})`;
    arc.style.opacity = clamp(p * 1.4 - 0.2, 0, 1).toFixed(3);
    const bob = Math.sin(performance.now() / 1100) * 8;
    icon.style.transform = `translateY(${bob.toFixed(1)}px) perspective(900px) rotateX(${(10 - smy * 16).toFixed(2)}deg) rotateY(${(-14 + smx * 24).toFixed(2)}deg)`;
  }

  /* ---------------- Main loop ---------------- */
  const nav = $("#nav");
  let navScrolled = null;
  function frame(now) {
    if (!document.hidden) {
      smx += (mouseX - smx) * 0.12; smy += (mouseY - smy) * 0.12;
      const scrolled = window.scrollY > 20;
      if (scrolled !== navScrolled) { nav.classList.toggle("scrolled", scrolled); navScrolled = scrolled; }
      if (visible.has("hero") || !document.body.classList.contains("intro-done")) updateHero(now);
      if (visible.has("story")) updateStory();
      if (visible.has("gallery")) updateFan();
      if (visible.has("download")) updateFinale();
      drawParticles(now);
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- Start ---------------- */
  applyLanguage(pickLanguage());
  resize();
  window.addEventListener("resize", () => { resize(); phoneBox = null; if (phase === "funnel") funnelTargets(); }, { passive: true });
  window.addEventListener("load", measure);
  seedParticles();
  observeReveals();
  startIntro();
  requestAnimationFrame(frame);
})();
