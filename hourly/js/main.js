/* Hourly website v3: GSAP + ScrollTrigger + Lenis. */
(() => {
  "use strict";
  const APP_STORE_URL = "https://apps.apple.com/app/id6851056220";
  // Launch switch: set to true on launch day (buttons link to the App Store).
  const LIVE = false;

  const I18N = window.HOURLY_I18N, LANGS = ["ro", "en", "ru"];
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const root = document.documentElement;
  let lang = localStorage.getItem("hourly.lang");
  if (!LANGS.includes(lang)) { const n = (navigator.language || "en").slice(0, 2); lang = n === "ro" ? "ro" : n === "ru" ? "ru" : "en"; }
  let theme = root.dataset.theme === "dark" ? "dark" : "light";
  const get = (path, l = lang) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), I18N[l]) ?? path.split(".").reduce((o, k) => (o == null ? o : o[k]), I18N.ro);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const el = a.getAttribute("href") === "#top" ? document.body : $(a.getAttribute("href"));
    if (!el) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(el === document.body ? 0 : el, { duration: 1.4, offset: -10 }); else el.scrollIntoView();
  });


  /* brand name hides while scrolling */
  const barEl = $("#bar"), onBar = (y) => barEl.classList.toggle("scrolled", y > 60);
  if (lenis) lenis.on("scroll", (l) => onBar(l.scroll)); else addEventListener("scroll", () => onBar(scrollY), { passive: true });
  onBar(scrollY);

  /* ---------- texts ---------- */
  function setLines(el, text) { el.innerHTML = String(text).split("\n").map((l) => `<span class="ln"><span>${esc(l)}</span></span>`).join(""); }
  function setWords(el, text) {
    const parts = String(text).split(/(\*[^*]+\*)/).filter(Boolean);
    el.innerHTML = parts.map((p) => {
      const acc = p.startsWith("*");
      return p.replace(/\*/g, "").split(/\s+/).filter(Boolean).map((w) => `<span class="w${acc ? " acc" : ""}">${esc(w)}</span>`).join(" ");
    }).join(" ");
  }
  const screen = (name, forceDark) => `assets/${forceDark || theme === "dark" ? "screens" : "screens-light"}/${lang === "ro" ? "ro" : "en"}/${name}.jpg`;
  function setScreens() { $$("img[data-screen]").forEach((img) => { const s = screen(img.dataset.screen, img.dataset.themeScreen === "dark"); if (img.getAttribute("src") !== s) img.src = s; }); }

  const DEPTH = [
    { cls: "img tall", img: "02-today" }, { cls: "circ" }, { cls: "" }, { cls: "img tall", img: "06-finance" },
    { cls: "dark" }, { cls: "" }, { cls: "img wide", img: "08-habits" }, { cls: "img wide", img: "05-planner-month" },
  ];
  function applyTexts() {
    root.lang = lang;
    document.title = get("meta.title");
    $('meta[name="description"]').setAttribute("content", get("meta.description"));
    $$("[data-t]").forEach((el) => { el.textContent = get(el.dataset.t); });
    $$("[data-lines]").forEach((el) => setLines(el, get(el.dataset.lines)));
    $$("[data-words]").forEach((el) => setWords(el, get(el.dataset.words)));
    $("#askInput").placeholder = get("contact.placeholder");
    $("#askSend").setAttribute("aria-label", get("contact.send"));
    $("#langName").textContent = lang.toUpperCase();
    $$("[data-legal]").forEach((a) => { const ro = lang === "ro"; a.href = a.dataset.legal === "privacy" ? (ro ? "politica-de-confidentialitate.html" : "privacy-policy.html") : (ro ? "termeni.html" : "terms.html"); });
    if (LIVE) {
      $("#heroCta span").textContent = get("hero.ctaLive"); $("#barCta span").textContent = get("nav.ctaLive"); $("#priceCta span").textContent = get("price.btnLive");
      ["#heroCta", "#barCta", "#priceCta"].forEach((s) => { const a = $(s); a.href = APP_STORE_URL; a.target = "_blank"; a.rel = "noopener"; });
    }
    $("#rot").innerHTML = get("band.words").concat(get("band.words")[0]).map((w) => `<span>${esc(w)}</span>`).join("");
    $("#tabs").innerHTML = get("band.tabs").map(([t, p], i) => `<button type="button" class="tab${i === 0 ? " on" : ""}"><b>${esc(t)}</b><p>${esc(p)}</p></button>`).join("");
    $("#strip").innerHTML = get("strip").map((s) => `<span>${esc(s)}</span>`).join("");
    $("#steps").innerHTML = get("steps").map((s, i) => `<article class="step${i === 0 ? " on" : ""}">
      <p class="eyebrow"><i></i>${esc(s.tag)}</p><h3>${esc(s.title)}</h3>
      <div class="two"><p>${esc(s.a)}</p><p>${esc(s.b)}</p></div>
      <div class="cards3">${s.cards.map(([b, t]) => `<div><b>${esc(b)}</b><span>${esc(t)}</span></div>`).join("")}</div></article>`).join("");
    $("#priceList").innerHTML = get("price.list").map((x) => `<li>${esc(x)}</li>`).join("");
    $("#specs").innerHTML = get("pocket.specs").map((s) => `<li>${esc(s)}</li>`).join("");
    $("#bento").innerHTML = get("depth.cards").map(([n, k], i) => { const d = DEPTH[i] || {}; return `<div class="bx ${d.cls || ""}">${d.img ? `<img alt="" src="${screen(d.img, true)}">` : ""}<p class="n">${esc(n)}</p><p class="k">${esc(k)}</p></div>`; }).join("");
    $("#tl").innerHTML = get("timeline.items").map(([b, p], i) => `<li class="${i === 0 ? "done" : ""}"><b>${esc(b)}</b><p>${esc(p)}</p></li>`).join("");
    $("#faq").innerHTML = get("faq.items").map(([q, a]) => `<div class="q"><button type="button" aria-expanded="false"><span>${esc(q)}</span><i>+</i></button><div class="a"><p>${esc(a)}</p></div></div>`).join("");
    setScreens();
  }

  /* ---------- dials (clock ticks) ---------- */
  function buildDials() {
    $$(".dial").forEach((d) => {
      const n = +d.dataset.ticks, major = n === 60 ? 5 : 6;
      if (d.children.length !== n) d.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i % major === 0 ? "major" : ""}"></i>`).join("");
      const R = d.clientWidth / 2, ticks = d.children;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, t = ticks[i], h = t.classList.contains("major") ? 24 : 14;
        t.style.cssText = `left:${R + Math.sin(a) * (R - h / 2) - 1}px;top:${R - Math.cos(a) * (R - h / 2) - h / 2}px;transform:rotate(${a}rad);transform-origin:50% 50%`;
      }
    });
  }
  function lightDial(d, k) { const t = d.children; for (let i = 0; i < t.length; i++) t[i].classList.toggle("on", i < k); }

  /* ---------- menu ---------- */
  const menu = $("#menu"), menuBtn = $("#menuBtn");
  function openMenu() { menu.hidden = false; document.body.classList.add("menu-open"); menuBtn.setAttribute("aria-expanded", "true"); $("#menuBtn span").textContent = get("nav.close");
    gsap.fromTo(".menu-card", { y: -14, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" }); }
  function closeMenu() { if (menu.hidden) return; document.body.classList.remove("menu-open"); menuBtn.setAttribute("aria-expanded", "false"); $("#menuBtn span").textContent = get("nav.menu");
    gsap.to(".menu-card", { y: -10, opacity: 0, duration: 0.25, ease: "power2.in", onComplete: () => { menu.hidden = true; } }); }
  menuBtn.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
  document.addEventListener("click", (e) => { if (!menu.hidden && !e.target.closest(".menu-card, #menuBtn")) closeMenu(); });

  /* ---------- theme & language ---------- */
  function paintTheme() {
    root.dataset.theme = theme;
    $('meta[name="theme-color"]').setAttribute("content", theme === "dark" ? "#0B0D1E" : "#EEF0F6");
    $("#themeName").textContent = theme === "dark" ? "☾" : "☀︎";
    setScreens();
  }
  $("#themeBtn").addEventListener("click", () => { theme = theme === "dark" ? "light" : "dark"; localStorage.setItem("hourly.theme", theme); paintTheme(); });
  $("#langBtn").addEventListener("click", () => {
    lang = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]; localStorage.setItem("hourly.lang", lang);
    ScrollTrigger.getAll().forEach((s) => s.kill());
    applyTexts(); bindDynamic(); setupScroll(); ScrollTrigger.refresh();
    $("#menuBtn span").textContent = get(menu.hidden ? "nav.menu" : "nav.close");
  });

  /* ---------- interactive bits ---------- */
  let rotTimer = 0, tabTimer = 0;
  function bindDynamic() {
    // rotating words
    clearInterval(rotTimer);
    const rot = $("#rot"), items = $$("span", rot);
    let ri = 0;
    const sizeRot = () => { rot.style.width = items[ri % (items.length - 1)].offsetWidth + "px"; };
    sizeRot();
    if (!reduce) rotTimer = setInterval(() => {
      ri++;
      gsap.to(items, { yPercent: -100 * ri, duration: 0.7, ease: "expo.inOut", onComplete: () => { if (ri === items.length - 1) { ri = 0; gsap.set(items, { yPercent: 0 }); } sizeRot(); } });
      gsap.to(rot, { width: items[ri].offsetWidth, duration: 0.7, ease: "expo.inOut" });
    }, 1900);
    // tabs
    clearInterval(tabTimer);
    const tabs = $$(".tab");
    let ti = 0;
    const setTab = (i) => { ti = i; tabs.forEach((t, k) => t.classList.toggle("on", k === i)); };
    tabs.forEach((t, i) => t.addEventListener("click", () => { setTab(i); clearInterval(tabTimer); }));
    if (!reduce) tabTimer = setInterval(() => setTab((ti + 1) % tabs.length), 2600);
    // faq
    $$(".q").forEach((q) => {
      const b = $("button", q), a = $(".a", q);
      b.addEventListener("click", () => {
        const open = !q.classList.contains("open");
        q.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open));
        gsap.to(a, { height: open ? "auto" : 0, duration: 0.5, ease: "power3.inOut", onComplete: () => ScrollTrigger.refresh() });
      });
    });
    // magnetic
    if (fine && !reduce) $$(".btn, .circle, .cta, .menu-btn").forEach((el) => {
      if (el.dataset.mag) return; el.dataset.mag = "1";
      el.addEventListener("mousemove", (e) => { const r = el.getBoundingClientRect(); gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.15, y: (e.clientY - r.top - r.height / 2) * 0.2, duration: 0.4, ease: "power3" }); });
      el.addEventListener("mouseleave", () => gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: "elastic.out(1, 0.45)" }));
    });
  }

  // contact: email with the question
  $("#ask").addEventListener("submit", (e) => {
    e.preventDefault();
    const txt = $("#askInput").value.trim();
    location.href = `mailto:${get("contact.mail")}?subject=${encodeURIComponent("Hourly")}${txt ? `&body=${encodeURIComponent(txt)}` : ""}`;
  });

  /* ---------- waves (contact) ---------- */
  const cv = $("#waves"), cx = cv.getContext("2d");
  let wavesOn = false, mx = -1, wt = 0;
  function drawWaves() {
    if (!wavesOn) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    wt += reduce ? 0 : 0.016;
    const gap = 9, cols = Math.ceil(W / gap), mid = H * 0.62;
    for (let i = 0; i < cols; i++) {
      const x = i * gap, n = Math.sin(i * 0.21 + wt * 2.1) * 0.5 + Math.sin(i * 0.067 - wt * 1.3) * 0.5;
      let h = (0.25 + Math.abs(n) * 0.75) * H * 0.32;
      if (mx >= 0) h *= 1 + 1.2 * Math.exp(-((x - mx) ** 2) / 9000);
      for (let y = mid - h; y < mid + h * 0.45; y += 7) { cx.fillStyle = `rgba(174,180,245,${0.14 + 0.5 * (1 - Math.abs(y - mid) / h)})`; cx.fillRect(x, y, 3, 3); }
    }
    requestAnimationFrame(drawWaves);
  }
  cv.parentElement.addEventListener("mousemove", (e) => { mx = e.clientX - cv.getBoundingClientRect().left; });
  cv.parentElement.addEventListener("mouseleave", () => { mx = -1; });
  new IntersectionObserver((es) => { const v = es[0].isIntersecting; if (v && !wavesOn) { wavesOn = true; requestAnimationFrame(drawWaves); } else if (!v) wavesOn = false; }).observe(cv);

  /* ---------- scroll animations ---------- */
  function setupScroll() {
    if (reduce) { $$(".dial").forEach((d) => lightDial(d, d.children.length)); return; }
    const mobile = innerWidth < 900;
    // hero: text blurs away, phone moves to the centre
    gsap.timeline({ scrollTrigger: { trigger: "#hero", start: "top top", end: mobile ? "bottom top" : "+=70%", scrub: true, pin: !mobile, anticipatePin: 1 } })
      .to(".hero-text", { filter: "blur(10px)", opacity: 0, y: -60, ease: "none" }, 0)
      .to("#heroPhone", { rotation: 0, scale: mobile ? 1 : 1.12, x: () => (mobile ? 0 : -($("#heroPhone").getBoundingClientRect().left + $("#heroPhone").offsetWidth / 2 - innerWidth / 2)), y: () => (mobile ? innerHeight * 0.18 : 0), ease: "none" }, 0);
    // statement: clock ticks light up and words appear
    const dial = $("#statement .dial");
    ScrollTrigger.create({ trigger: "#statement", start: "top 70%", end: "bottom 60%", scrub: true, onUpdate: (s) => lightDial(dial, Math.round(s.progress * dial.children.length)) });
    gsap.to("#statement .w", { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: "#statement", start: "top 60%", end: "center 45%", scrub: 0.5 } });
    gsap.to(dial, { rotation: 30, ease: "none", scrollTrigger: { trigger: "#statement", start: "top bottom", end: "bottom top", scrub: true } });
    // band
    gsap.fromTo(".band-bg", { yPercent: -8 }, { yPercent: 8, ease: "none", scrollTrigger: { trigger: "#band", start: "top bottom", end: "bottom top", scrub: true } });
    // split words and drawn outline
    gsap.fromTo(".split-w.l", { x: () => -innerWidth * 0.25 }, { x: 0, ease: "power2.out", scrollTrigger: { trigger: "#functii", start: "top bottom", end: "center center", scrub: true } });
    gsap.fromTo(".split-w.r", { x: () => innerWidth * 0.25 }, { x: 0, ease: "power2.out", scrollTrigger: { trigger: "#functii", start: "top bottom", end: "center center", scrub: true } });
    $$(".outline .o").forEach((o) => { const L = o.getTotalLength(); o.style.strokeDasharray = L; gsap.fromTo(o, { strokeDashoffset: L }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: "#functii", start: "top 75%", end: "center 45%", scrub: true } }); });
    // sticky features
    const ring = $(".feat .dial"), steps = $$(".step"), shots = $$("#featPhone img"), nums = $$("#counter b");
    let cur = -1;
    const show = (i) => { if (i === cur) return; cur = i; steps.forEach((s, k) => s.classList.toggle("on", k === i)); shots.forEach((s, k) => s.classList.toggle("on", k === i)); nums.forEach((n, k) => n.classList.toggle("on", k === i)); };
    show(0);
    ScrollTrigger.create({ trigger: "#feat", start: "top top", end: "bottom bottom", scrub: true,
      onUpdate: (s) => { show(Math.min(3, Math.floor(s.progress * 4))); lightDial(ring, Math.round(s.progress * ring.children.length)); gsap.set("#featPhone", { rotation: -4 + s.progress * 8 }); } });
    // choice phones
    gsap.fromTo(".choice-phone.a", { y: 80, rotationY: 18 }, { y: -40, rotationY: 6, ease: "none", scrollTrigger: { trigger: "#choice", start: "top bottom", end: "bottom top", scrub: true } });
    gsap.fromTo(".choice-phone.b", { y: -40, rotationY: -18 }, { y: 60, rotationY: -6, ease: "none", scrollTrigger: { trigger: "#choice", start: "top bottom", end: "bottom top", scrub: true } });
    // pocket: card opens up, phone turns
    gsap.fromTo("#pocketCard", { clipPath: "inset(7% 5% 7% 5% round 40px)" }, { clipPath: "inset(0% 0% 0% 0% round 40px)", ease: "none", scrollTrigger: { trigger: "#pocket", start: "top bottom", end: "top 10%", scrub: true } });
    gsap.fromTo("#pocketPhone", { rotation: -24, y: 80 }, { rotation: -8, y: -30, ease: "none", scrollTrigger: { trigger: "#pocket", start: "top bottom", end: "bottom top", scrub: true } });
    // price circle pops
    gsap.fromTo(".circle", { scale: 0.55 }, { scale: 1, ease: "back.out(1.6)", duration: 1, scrollTrigger: { trigger: ".price-card", start: "top 75%", toggleActions: "play none none reverse" } });
    // bento and timeline
    gsap.fromTo(".bx", { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.06, scrollTrigger: { trigger: "#bento", start: "top 80%", toggleActions: "play none none reverse" } });
    gsap.to(".tl-line span", { scaleX: 0.3, ease: "none", scrollTrigger: { trigger: "#timeline", start: "top 75%", end: "center 50%", scrub: true } });
    gsap.fromTo("#tl li", { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.8, ease: "expo.out", scrollTrigger: { trigger: "#timeline", start: "top 70%", toggleActions: "play none none reverse" } });
    // headings rise line by line
    $$("section:not(.hero) .lines").forEach((el) => gsap.fromTo($$(".ln > span", el), { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" } }));
    // giant word in the footer
    gsap.fromTo(".foot-giant", { xPercent: 6 }, { xPercent: -4, ease: "none", scrollTrigger: { trigger: ".foot", start: "top bottom", end: "bottom bottom", scrub: true } });
  }


  /* ---------- portal between Hourly and Danivata Studios ---------- */
  function makePortal(logoSrc) {
    const w = document.createElement("div");
    w.className = "portal"; w.setAttribute("aria-hidden", "true");
    w.innerHTML = `<div class="portal-dial">${Array.from({ length: 60 }, (_, i) => `<i class="${i % 5 === 0 ? "major" : ""}"></i>`).join("")}</div><div class="portal-mid"><div class="portal-logo"><img src="${logoSrc}" alt=""></div><p class="portal-name">Danivata Studios</p></div>`;
    document.body.appendChild(w);
    const d = w.querySelector(".portal-dial"), R = d.clientWidth / 2;
    [...d.children].forEach((t, i) => { const a = (i / 60) * Math.PI * 2, h = t.classList.contains("major") ? 24 : 14;
      t.style.cssText = `left:${R + Math.sin(a) * (R - h / 2) - 1}px;top:${R - Math.cos(a) * (R - h / 2) - h / 2}px;transform:rotate(${a}rad)`; });
    return w;
  }
  const onStudioSubpath = /\/hourly\/?/.test(location.pathname);
  const STUDIO_URL = onStudioSubpath ? "../" : "https://danivata.github.io/";
  $$("[data-studio]").forEach((a) => {
    a.href = STUDIO_URL;
    a.addEventListener("click", (e) => {
      if (reduce || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const x = e.clientX || innerWidth / 2, y = e.clientY || innerHeight / 2;
      const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      lenis && lenis.stop();
      const w = makePortal("assets/ds-logo.png");
      gsap.timeline({ onComplete: () => { try { sessionStorage.setItem("ds-portal", "1"); } catch (_) {} location.href = a.href; } })
        .add(() => closeMenu(), 0)
        .fromTo(w, { clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, duration: 1, ease: "expo.inOut" }, 0)
        .to("main, .foot", { scale: 0.93, opacity: 0.6, duration: 1, ease: "power3.inOut", transformOrigin: `${x}px ${y + scrollY}px` }, 0)
        .from(w.querySelectorAll(".portal-dial i"), { opacity: 0, scale: 0, duration: 0.3, stagger: 0.008, ease: "power2.out" }, 0.35)
        .from(w.querySelector(".portal-logo"), { scale: 0.2, rotation: -40, opacity: 0, duration: 0.9, ease: "back.out(1.6)" }, 0.4)
        .from(w.querySelector(".portal-name"), { y: 14, opacity: 0, duration: 0.6, ease: "expo.out" }, 0.75)
        .to({}, { duration: 0.25 });
    });
  });

  /* ---------- boot ---------- */
  applyTexts(); paintTheme(); buildDials(); bindDynamic(); setupScroll();
  const imgs = $$("img").filter((i) => !i.complete);
  let loaded = 0;
  const bar = $(".loader-bar span");
  const progress = () => gsap.to(bar, { scaleX: imgs.length ? loaded / imgs.length : 1, duration: 0.3, ease: "power2.out" });
  imgs.forEach((i) => { const done = () => { loaded++; progress(); }; i.addEventListener("load", done, { once: true }); i.addEventListener("error", done, { once: true }); });
  progress();
  const ready = Promise.all([new Promise((r) => setTimeout(r, reduce ? 0 : 900)), document.fonts ? document.fonts.ready : 0,
    new Promise((r) => { const chk = () => (loaded >= imgs.length ? r() : setTimeout(chk, 60)); chk(); setTimeout(r, 4000); })]);
  ready.then(() => {
    gsap.to(bar, { scaleX: 1, duration: 0.25 });
    const tl = gsap.timeline({ delay: 0.25, onComplete: () => { $("#loader").remove(); } });
    tl.to("#loader", { yPercent: -100, duration: reduce ? 0 : 1.1, ease: "expo.inOut" })
      .add(() => { document.body.classList.remove("is-loading"); lenis && lenis.start(); ScrollTrigger.refresh(); }, 0.5);
    if (!reduce) {
      tl.from(".hero .lines .ln > span", { yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.1 }, 0.6)
        .from([".hero .eyebrow", ".lead", "#heroCta"], { y: 24, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.08 }, 0.75)
        .from("#heroPhone", { y: 120, rotation: 20, opacity: 0, duration: 1.5, ease: "expo.out" }, 0.55)
        .from(".bar > *", { y: -20, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.8);
    }
  });
  let rz;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { buildDials(); ScrollTrigger.refresh(); }, 200); });
})();
