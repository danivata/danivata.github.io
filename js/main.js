/* Hourly website v2: GSAP + ScrollTrigger + Lenis (smooth scroll) + Matter.js (footer physics). */
(() => {
  "use strict";
  const APP_STORE_URL = "https://apps.apple.com/app/id6851056220";
  // Launch switch: set to true on launch day (buttons link to the App Store).
  const LIVE = false;

  const I18N = window.HOURLY_I18N;
  const LANGS = ["ro", "en", "ru"];
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  let lang = localStorage.getItem("hourly.lang");
  if (!LANGS.includes(lang)) lang = (navigator.language || "ro").slice(0, 2) === "ru" ? "ru" : (navigator.language || "ro").startsWith("ro") ? "ro" : "en";
  const t = (k) => (I18N[lang] && I18N[lang][k] !== undefined ? I18N[lang][k] : I18N.ro[k]);

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href");
    const el = id === "#top" ? document.body : $(id);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(id === "#top" ? 0 : el, { duration: 1.4 });
    else el.scrollIntoView();
  });

  /* ---------- text helpers ---------- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function setLines(el, text) {
    el.innerHTML = String(text).split("\n").map((l) => `<span class="ln"><span>${esc(l)}</span></span>`).join("");
  }
  function setWords(el, text) {
    el.innerHTML = String(text).split(/\s+/).map((w) => `<span class="w">${esc(w)}</span>`).join(" ");
  }

  /* ---------- modules (one full screen each) ---------- */
  const MODS = [
    { img: "02-today", bg: "#5B65DC", fg: "#FFFFFF", big: "#EEEEFD", card: "linear-gradient(160deg,#8189EC,#4851C4)", screen: "light", dark: true },
    { img: "03-planner-day", bg: "#122056", fg: "#EEEEFD", big: "#EEEEFD", card: "linear-gradient(160deg,#27388A,#0E1848)", screen: "dark", dark: true },
    { img: "06-finance", bg: "#EEEEFD", fg: "#122056", big: "#122056", card: "linear-gradient(160deg,#FFFFFF,#D6D9F8)", screen: "light", dark: false,
      night: { bg: "#141C4D", fg: "#EEEEFD", big: "#AEB4F5", card: "linear-gradient(160deg,#26327A,#111A48)", screen: "dark", dark: true } },
    { img: "07-finance-budgets", bg: "#0B1236", fg: "#EEEEFD", big: "#5B65DC", card: "linear-gradient(160deg,#1F2B6E,#0B1236)", screen: "dark", dark: true },
    { img: "08-habits", bg: "#DADDFA", fg: "#122056", big: "#122056", card: "linear-gradient(160deg,#FFFFFF,#C6CAF5)", screen: "light", dark: false,
      night: { bg: "#1A2366", fg: "#FFFFFF", big: "#EEEEFD", card: "linear-gradient(160deg,#323DA6,#161E5C)", screen: "dark", dark: true } },
    { img: "09-goals", bg: "#2E3699", fg: "#FFFFFF", big: "#EEEEFD", card: "linear-gradient(160deg,#4A54C8,#20287F)", screen: "dark", dark: true },
  ];
  let theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  const look = (m) => (theme === "dark" && m.night ? { ...m, ...m.night } : m);
  const screenSrc = (m) => { const l = look(m); return `assets/${l.screen === "light" ? "screens-light" : "screens"}/${lang === "ro" ? "ro" : "en"}/${m.img}.jpg`; };
  function paintPanels() {
    panels.forEach((p) => {
      const l = look(p.m);
      p.art.style.cssText = `--bg:${l.bg};--fg:${l.fg};--big:${l.big};--card:${l.card}`;
      p.art.dataset.dark = l.dark ? "1" : "0";
      const src = screenSrc(p.m);
      if (p.img.getAttribute("src") !== src) { p.ready = false; p.img.src = src; }
    });
  }
  const modRoot = $("#module");
  const panels = MODS.map((m, i) => {
    const art = document.createElement("article");
    art.className = "mod";
    art.style.cssText = `--bg:${m.bg};--fg:${m.fg};--big:${m.big};--card:${m.card}`;
    art.dataset.dark = m.dark ? "1" : "0";
    art.innerHTML = `<div class="mod-pin">
      <p class="mod-count"></p>
      <div class="mod-big" aria-hidden="true"></div>
      <div class="mod-card"><div class="phone"><canvas></canvas></div></div>
      <div class="mod-info"><div><h3></h3><p class="tags"></p><p class="txt"></p></div><a class="pill" href="#descarca"><span></span> <i>→</i></a></div>
    </div>`;
    modRoot.appendChild(art);
    const p = { m, i, art, canvas: $("canvas", art), img: new Image(), q: reduce ? 1 : 0.02, drawnQ: -1, ready: false };
    p.img.decoding = "async";
    p.img.onload = () => { p.ready = true; p.drawnQ = -1; drawPixel(p); };
    return p;
  });

  // pixel "dissolve": the screenshot resolves from big pixels to sharp
  const tiny = document.createElement("canvas");
  const tctx = tiny.getContext("2d");
  function sizeCanvas(p) {
    const r = p.canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if (p.canvas.width !== w || p.canvas.height !== h) { p.canvas.width = w; p.canvas.height = h; p.drawnQ = -1; }
  }
  function drawPixel(p) {
    if (!p.ready) return;
    const steps = [0.012, 0.02, 0.032, 0.05, 0.075, 0.11, 0.16, 0.24, 0.36, 0.55, 1];
    let q = steps[steps.length - 1];
    for (const s of steps) { if (p.q <= s) { q = s; break; } }
    if (q === p.drawnQ) return;
    p.drawnQ = q;
    const c = p.canvas, ctx = c.getContext("2d"), W = c.width, H = c.height;
    if (q >= 1) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; ctx.drawImage(p.img, 0, 0, W, H); return; }
    const sw = Math.max(3, Math.round(W * q)), sh = Math.max(3, Math.round(H * q));
    tiny.width = sw; tiny.height = sh;
    tctx.imageSmoothingEnabled = true;
    tctx.drawImage(p.img, 0, 0, sw, sh);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tiny, 0, 0, sw, sh, 0, 0, W, H);
  }

  /* ---------- more rows, cards, steps, chips ---------- */
  const MORE_IMG = ["05-planner-month", "10-projects", null, null, null, null, null, null];
  const rowsEl = $("#moreRows"), cardsEl = $("#cards"), stepsEl = $("#steps"), chipsEl = $("#chips");
  let chosen = 0;

  function applyTexts() {
    document.documentElement.lang = lang;
    document.title = t("meta.title");
    $('meta[name="description"]').setAttribute("content", t("meta.description"));
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$("[data-i18n-lines]").forEach((el) => setLines(el, t(el.dataset.i18nLines)));
    $$("[data-i18n-words]").forEach((el) => setWords(el, t(el.dataset.i18nWords)));
    $("#lang").textContent = lang.toUpperCase();
    // live / soon
    const ctaKey = LIVE ? "hero.ctaLive" : "hero.cta";
    $("#heroCta span").textContent = t(ctaKey);
    $("#navCta span").textContent = t(LIVE ? "nav.ctaLive" : "nav.cta");
    $("#soon").textContent = t(LIVE ? "contact.live" : "contact.soon");
    if (LIVE) { [$("#heroCta"), $("#navCta")].forEach((a) => { a.href = APP_STORE_URL; a.target = "_blank"; a.rel = "noopener"; }); }
    // legal pages in the visitor's language
    $$("[data-legal]").forEach((a) => {
      const ro = lang === "ro";
      a.href = a.dataset.legal === "privacy" ? (ro ? "politica-de-confidentialitate.html" : "privacy-policy.html") : (ro ? "termeni.html" : "terms.html");
    });
    // modules
    const mods = t("modules");
    panels.forEach((p) => {
      const d = mods[p.i];
      $(".mod-count", p.art).textContent = `${t("modules.label")} · ${p.i + 1} / ${panels.length}`;
      $(".mod-big", p.art).textContent = Array(4).fill(d.name).join("  ");
      $("h3", p.art).textContent = d.name;
      $(".tags", p.art).textContent = d.tags;
      $(".txt", p.art).textContent = d.text;
      $(".mod-info .pill span", p.art).textContent = t(ctaKey);
      if (LIVE) { const a = $(".mod-info .pill", p.art); a.href = APP_STORE_URL; a.target = "_blank"; a.rel = "noopener"; }
    });
    paintPanels();
    // more rows
    rowsEl.innerHTML = t("more").map(([name, tags], i) => `<li data-i="${i}"><b>${esc(name)}</b><span>${esc(tags)}</span></li>`).join("");
    // plan cards
    cardsEl.innerHTML = t("cards").map((c, i) => `<article class="card c${i}">
      <span class="num">0${i + 1}</span><span class="tag">${esc(c.tag)}</span>
      <div class="main"><h3>${esc(c.title)}</h3>${c.price ? `<p class="price">${esc(c.price)}</p>` : ""}<p class="txt">${esc(c.text)}</p></div>
      <ul>${c.list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><i class="shade" aria-hidden="true"></i></article>`).join("");
    // steps
    stepsEl.innerHTML = t("steps").map(([b, p]) => `<li class="reveal"><b>${esc(b)}</b><p>${esc(p)}</p></li>`).join("");
    // contact chips
    chipsEl.innerHTML = t("contact.chips").map((c, i) => `<button type="button" class="chip" aria-pressed="${i === chosen}">${esc(c)}</button>`).join("");
    updateMail();
  }
  function updateMail() {
    const label = t("contact.chips")[chosen];
    $("#askSend").href = `mailto:support.hourly.app@gmail.com?subject=${encodeURIComponent("Hourly · " + label)}`;
    $(".ask-bar span").style.width = `${34 + chosen * 16}%`;
  }
  chipsEl.addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    chosen = $$(".chip", chipsEl).indexOf(b);
    $$(".chip", chipsEl).forEach((c, i) => c.setAttribute("aria-pressed", String(i === chosen)));
    updateMail();
  });

  /* ---------- hover preview on the rows ---------- */
  const hp = $(".hover-preview"), hpImg = $(".hp-card img", hp), hpTxt = $(".hp-card b", hp);
  if (finePointer) {
    const xTo = gsap.quickTo(hp, "x", { duration: 0.5, ease: "power3" });
    const yTo = gsap.quickTo(hp, "y", { duration: 0.5, ease: "power3" });
    const rTo = gsap.quickTo(hp, "rotation", { duration: 0.6, ease: "power3" });
    let lastX = 0;
    rowsEl.addEventListener("mousemove", (e) => { xTo(e.clientX + 140); yTo(e.clientY); rTo(gsap.utils.clamp(-12, 12, (e.clientX - lastX) * 0.8)); lastX = e.clientX; });
    rowsEl.addEventListener("mouseover", (e) => {
      const li = e.target.closest("li");
      if (!li) return;
      const i = +li.dataset.i, img = MORE_IMG[i];
      if (img) hpImg.src = `assets/${theme === "dark" ? "screens" : "screens-light"}/${lang === "ro" ? "ro" : "en"}/${img}.jpg`; else hpImg.removeAttribute("src");
      hpTxt.textContent = li.querySelector("b").textContent;
      hp.classList.add("on");
    });
    rowsEl.addEventListener("mouseleave", () => hp.classList.remove("on"));
  }

  /* ---------- clock ---------- */
  const clockEl = $("#clock");
  const pad = (n) => String(n).padStart(2, "0");
  function tick() {
    const d = new Date();
    clockEl.textContent = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  tick(); setInterval(tick, 1000);

  /* ---------- top bar state ---------- */
  const top = $("#top");
  const onScroll = (y) => top.classList.toggle("scrolled", y > 40);
  if (lenis) lenis.on("scroll", (l) => onScroll(l.scroll)); else addEventListener("scroll", () => onScroll(scrollY), { passive: true });

  /* ---------- animations ---------- */
  let wordTriggers = [];
  function animateWords() {
    wordTriggers.forEach((tr) => tr.kill());
    wordTriggers = [];
    if (reduce) return;
    $$(".words").forEach((el) => {
      const tw = gsap.to($$(".w", el), { opacity: 1, ease: "none", stagger: 0.12,
        scrollTrigger: { trigger: el, start: "top 85%", end: el.classList.contains("dim") ? "top 45%" : "bottom 50%", scrub: 0.6 } });
      wordTriggers.push(tw.scrollTrigger);
    });
  }

  function setupModules() {
    panels.forEach((p) => {
      const big = $(".mod-big", p.art), card = $(".mod-card", p.art), info = $(".mod-info", p.art), count = $(".mod-count", p.art);
      // nav colour over dark panels
      ScrollTrigger.create({ trigger: p.art, start: "top 40px", end: "bottom 40px",
        onToggle: (s) => { if (s.isActive) top.classList.toggle("on-dark", p.art.dataset.dark === "1"); } });
      if (reduce) return;
      // giant word slides across while the panel is on screen
      gsap.fromTo(big, { x: () => innerWidth * 0.35 }, { x: () => -(big.scrollWidth - innerWidth * 0.55), ease: "none",
        scrollTrigger: { trigger: p.art, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true } });
      // card enters in 3D, then drifts up when leaving
      gsap.fromTo(card, { yPercent: 28, rotationX: 24, scale: 0.84, transformPerspective: 1200 },
        { yPercent: 0, rotationX: 0, scale: 1, ease: "power2.out", scrollTrigger: { trigger: p.art, start: "top bottom", end: "top top", scrub: true } });
      gsap.fromTo(card, { rotationY: -6 }, { rotationY: 6, ease: "none",
        scrollTrigger: { trigger: p.art, start: "top top", end: "bottom bottom", scrub: true } });
      gsap.to(card, { yPercent: innerWidth < 900 ? -6 : -18, scale: 0.92, ease: "none", scrollTrigger: { trigger: p.art, start: "bottom bottom", end: "bottom top", scrub: true } });
      // pixels resolve as it arrives
      ScrollTrigger.create({ trigger: p.art, start: "top 85%", end: "top 5%",
        onUpdate: (s) => { p.q = gsap.parseEase("power2.in")(s.progress) * 0.99 + 0.012; if (s.progress > 0.995) p.q = 1; drawPixel(p); },
        onLeave: () => { p.q = 1; drawPixel(p); }, onEnterBack: () => {} });
      // caption
      gsap.fromTo([count, info], { y: 30, opacity: 0 }, { y: 0, opacity: 1, ease: "power3.out", duration: 0.9, stagger: 0.08,
        scrollTrigger: { trigger: p.art, start: "top 30%", toggleActions: "play none none reverse" } });
    });
  }

  function setupStack() {
    if (reduce) return;
    const cards = $$(".card", cardsEl);
    const rest = [-2.2, 2.6, -1.6, 1.4];
    gsap.set(cards, { transformPerspective: 1400, transformOrigin: "50% 100%" });
    gsap.set(cards[0], { rotation: rest[0], y: 0 });
    cards.slice(1).forEach((c, i) => gsap.set(c, { y: () => innerHeight * 1.05, rotation: (i % 2 ? -1 : 1) * 12, rotationX: 28 }));
    const tl = gsap.timeline({ scrollTrigger: { trigger: "#stack", start: "top top", end: "bottom bottom", scrub: 0.8, invalidateOnRefresh: true } });
    cards.slice(1).forEach((c, k) => {
      const i = k + 1;
      tl.to(c, { y: -i * 14, rotation: rest[i], rotationX: 0, ease: "power3.out", duration: 1 }, k);
      cards.slice(0, i).forEach((prev, j) => {
        tl.to(prev, { scale: 1 - (i - j) * 0.045, y: -(j * 14) - (i - j) * 26, ease: "power2.out", duration: 1 }, k);
        tl.to(prev.querySelector(".shade"), { opacity: Math.min(0.5, (i - j) * 0.16), ease: "power2.out", duration: 1 }, k);
      });
    });
    tl.to({}, { duration: 0.4 });
  }

  function setupGeneric() {
    if (reduce) return;
    $$(".reveal").forEach((el) => gsap.fromTo(el, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: "expo.out",
      scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" } }));
    // section headings rising line by line
    $$(".band .split-lines, .foot .split-lines").forEach((el) => gsap.fromTo($$(".ln > span", el), { yPercent: 110 }, { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: 0.08,
      scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play none none reverse" } }));
    // hero parallax on scroll
    gsap.to(".hero-inner", { yPercent: -18, opacity: 0.2, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true } });
    // progress on the right
    gsap.to(".progress span", { scaleY: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });
  }

  function magnetic() {
    if (reduce || !finePointer) return;
    $$(".pill").forEach((b) => {
      b.addEventListener("mousemove", (e) => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.18, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.4, ease: "power3" }); });
      b.addEventListener("mouseleave", () => gsap.to(b, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" }));
    });
  }

  function heroIntro() {
    if (reduce) return;
    const tl = gsap.timeline({ defaults: { ease: "expo.out" }, delay: 0.15 });
    tl.from(".hero .title .ln > span", { yPercent: 115, duration: 1.4, stagger: 0.1 })
      .from(".kicker", { y: 20, opacity: 0, duration: 1 }, 0.1)
      .from(".rule", { scaleX: 0, duration: 1.6, ease: "power3.inOut" }, 0.3)
      .from([".lead", ".hero-ctas"], { y: 24, opacity: 0, duration: 1.1, stagger: 0.1 }, 0.55)
      .from(".clock", { opacity: 0, duration: 1.2 }, 0.8)
      .from(".top > *", { y: -20, opacity: 0, duration: 1, stagger: 0.08 }, 0.4);
  }

  /* ---------- footer physics (Matter.js) ---------- */
  const world = $("#pillsWorld"), foot = $("#foot");
  let phys = null;
  function buildPhysics() {
    if (reduce || !window.Matter) return;
    if (phys) { phys.stop(); phys = null; }
    world.innerHTML = "";
    const { Engine, Bodies, Composite, Body, Mouse, MouseConstraint } = Matter;
    const W = foot.clientWidth, H = foot.clientHeight;
    const engine = Engine.create({ gravity: { x: 0, y: 1.05 } });
    const wallT = 200;
    Composite.add(engine.world, [
      Bodies.rectangle(W / 2, $(".foot-bar", foot).offsetTop - 14 + wallT / 2, W * 3, wallT, { isStatic: true }),
      Bodies.rectangle(-wallT / 2, H / 2, wallT, H * 4, { isStatic: true }),
      Bodies.rectangle(W + wallT / 2, H / 2, wallT, H * 4, { isStatic: true }),
    ]);
    const names = t("footer.pills").slice(0, W < 700 ? 6 : 10);
    const kinds = ["", "i", "o", "", "i", "", "o", "i", "", "o"];
    const items = names.map((name, i) => {
      const el = document.createElement("span");
      el.className = "fpill " + (kinds[i % kinds.length] || "");
      el.textContent = name;
      world.appendChild(el);
      const w = el.offsetWidth, h = el.offsetHeight;
      const x = gsap.utils.random(w / 2 + 10, W - w / 2 - 10), y = -gsap.utils.random(80, 900);
      const body = Bodies.rectangle(x, y, w, h, { chamfer: { radius: h / 2 - 1 }, restitution: 0.35, friction: 0.25, frictionAir: 0.012, density: 0.0016 });
      Body.setAngle(body, gsap.utils.random(-0.6, 0.6));
      Composite.add(engine.world, body);
      return { el, body, w, h };
    });
    if (finePointer) {
      const mouse = Mouse.create(world);
      // let the page scroll normally over the footer
      ["mousewheel", "DOMMouseScroll", "wheel"].forEach((ev) => mouse.element.removeEventListener(ev, mouse.mousewheel));
      const mc = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.18, damping: 0.1, render: { visible: false } } });
      Composite.add(engine.world, mc);
    } else {
      world.style.pointerEvents = "none";
    }
    let running = false;
    const step = () => {
      Engine.update(engine, 1000 / 60);
      for (const it of items) {
        const { x, y } = it.body.position;
        it.el.style.transform = `translate3d(${x - it.w / 2}px, ${y - it.h / 2}px, 0) rotate(${it.body.angle}rad)`;
      }
    };
    phys = {
      start() { if (!running) { running = true; gsap.ticker.add(step); } },
      stop() { if (running) { running = false; gsap.ticker.remove(step); } },
    };
  }
  let footVisible = false;
  new IntersectionObserver((es) => {
    footVisible = es[0].isIntersecting;
    if (footVisible) { if (!phys) buildPhysics(); phys && phys.start(); } else phys && phys.stop();
  }, { threshold: 0.15 }).observe(foot);

  /* ---------- theme ---------- */
  function applyTheme(next) {
    theme = next;
    document.documentElement.dataset.theme = theme;
    $('meta[name="theme-color"]').setAttribute("content", theme === "dark" ? "#080D2A" : "#FAFAFD");
    $("#themeBtn").setAttribute("aria-pressed", String(theme === "dark"));
    paintPanels();
    const cur = ScrollTrigger.getAll().find((s) => s.isActive && s.trigger && s.trigger.classList && s.trigger.classList.contains("mod"));
    if (cur) top.classList.toggle("on-dark", cur.trigger.dataset.dark === "1");
    window.dispatchEvent(new CustomEvent("hourly-theme", { detail: theme }));
  }
  $("#themeBtn").addEventListener("click", () => {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem("hourly.theme", next);
    applyTheme(next);
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => { if (!localStorage.getItem("hourly.theme")) applyTheme(e.matches ? "dark" : "light"); });

  /* ---------- language ---------- */
  $("#lang").addEventListener("click", () => {
    lang = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length];
    localStorage.setItem("hourly.lang", lang);
    applyTexts();
    // rebuild what depends on the texts
    ScrollTrigger.getAll().forEach((s) => s.kill());
    gsap.killTweensOf("*");
    setupAll();
    if (phys) { buildPhysics(); footVisible && phys && phys.start(); }
  });

  function setupAll() {
    setupModules();
    setupStack();
    setupGeneric();
    animateWords();
    panels.forEach((p) => { sizeCanvas(p); p.drawnQ = -1; drawPixel(p); });
    ScrollTrigger.refresh();
  }

  /* ---------- boot ---------- */
  applyTexts();
  applyTheme(theme);
  heroIntro();
  setupAll();
  magnetic();
  let rz;
  addEventListener("resize", () => {
    clearTimeout(rz);
    rz = setTimeout(() => { panels.forEach((p) => { sizeCanvas(p); drawPixel(p); }); if (phys && footVisible) { buildPhysics(); phys.start(); } }, 200);
  });
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
