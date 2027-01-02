/* Danivata Studios website: GSAP + ScrollTrigger + Lenis (same engine as the Hourly site). */
(() => {
  "use strict";
  const I18N = window.DS_I18N, LANGS = ["ro", "en", "ru"];
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, fine = matchMedia("(pointer: fine)").matches;
  const root = document.documentElement;
  // shared with the Hourly page (same site), so the visitor keeps their choice
  let lang = localStorage.getItem("hourly.lang");
  if (!LANGS.includes(lang)) { const n = (navigator.language || "en").slice(0, 2); lang = n === "ro" ? "ro" : n === "ru" ? "ru" : "en"; }
  let theme = root.dataset.theme === "dark" ? "dark" : "light";
  const get = (path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), I18N[lang]) ?? path.split(".").reduce((o, k) => (o == null ? o : o[k]), I18N.ro);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const MAIL = "daniel.vatamaniuc21@gmail.com";
  const SOCIAL = [
    ["GitHub", "danivata", "https://github.com/danivata"],
    ["Instagram", "@danivatta", "https://www.instagram.com/danivatta/"],
    ["YouTube", "@danivata", "https://www.youtube.com/@danivata"],
    ["TikTok", "@danivattta", "https://www.tiktok.com/@danivattta"],
    ["X", "@danivattta", "https://x.com/danivattta"],
    ["LinkedIn", "Daniel Vatamaniuc", "https://www.linkedin.com/in/daniel-vatamaniuc-130972375/"],
  ];
  const ICONS = [
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 5.5h3"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="15" rx="2.5"/><path d="M2.5 8.5h19M6 6.3h.01M8.5 6.3h.01"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.9 1.2-1.8-.6-1.1.2-2.2 1.4-2.2H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/></svg>',
  ];

  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  if (!reduce) { lenis = new Lenis({ lerp: 0.1, smoothWheel: true }); lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); lenis.stop(); }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const el = a.getAttribute("href") === "#top" ? document.body : $(a.getAttribute("href")); if (!el) return;
    e.preventDefault(); closeMenu();
    if (lenis) lenis.scrollTo(el === document.body ? 0 : el, { duration: 1.4, offset: -10 }); else el.scrollIntoView();
  });


  /* brand name hides while scrolling */
  const barEl = $("#bar"), onBar = (y) => barEl.classList.toggle("scrolled", y > 60);
  if (lenis) lenis.on("scroll", (l) => onBar(l.scroll)); else addEventListener("scroll", () => onBar(scrollY), { passive: true });
  onBar(scrollY);

  /* ---------- texts ---------- */
  const setLines = (el, t) => { el.innerHTML = String(t).split("\n").map((l) => `<span class="ln"><span>${esc(l)}</span></span>`).join(""); };
  const setWords = (el, t) => { el.innerHTML = String(t).split(/(\*[^*]+\*)/).filter(Boolean).map((p) => { const acc = p.startsWith("*"); return p.replace(/\*/g, "").split(/\s+/).filter(Boolean).map((w) => `<span class="w${acc ? " acc" : ""}">${esc(w)}</span>`).join(" "); }).join(" "); };
  const screen = (n) => `hourly/assets/${theme === "dark" ? "screens" : "screens-light"}/${lang === "ro" ? "ro" : "en"}/${n}.jpg`;
  function applyTexts() {
    root.lang = lang; document.title = get("meta.title");
    $('meta[name="description"]').setAttribute("content", get("meta.description"));
    $$("[data-t]").forEach((el) => { el.textContent = get(el.dataset.t); });
    $$("[data-lines]").forEach((el) => setLines(el, get(el.dataset.lines)));
    $$("[data-words]").forEach((el) => setWords(el, get(el.dataset.words)));
    $("#langName").textContent = lang.toUpperCase();
    $("#askInput").placeholder = get("contact.placeholder"); $("#askSend").setAttribute("aria-label", get("contact.send"));
    $("#hourlyChips").innerHTML = get("projects.hourly.chips").map((c) => `<span>${esc(c)}</span>`).join("");
    $("#workGrid").innerHTML = get("work.items").map(([t, p], i) => `<article class="wk"><div class="ic" aria-hidden="true">${ICONS[i]}</div><div><p class="n">0${i + 1}</p><h3>${esc(t)}</h3><p>${esc(p)}</p></div></article>`).join("");
    $("#aboutTl").innerHTML = get("about.items").map(([b, s], i) => `<li class="${i < 3 ? "done" : ""}"><div><b>${esc(b)}</b><span>${esc(s)}</span></div></li>`).join("");
    $("#socialGrid").innerHTML = SOCIAL.map(([n, h, u]) => `<a class="soc" href="${u}" target="_blank" rel="noopener"><div><b>${n}</b><span>${esc(h)}</span></div><i aria-hidden="true">↗</i></a>`).join("");
    $$("img[data-screen]").forEach((img) => { img.src = screen(img.dataset.screen); });
  }

  /* ---------- dial ---------- */
  function buildDial() {
    $$(".dial").forEach((d) => {
      const n = +d.dataset.ticks;
      if (d.children.length !== n) d.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i % 5 === 0 ? "major" : ""}"></i>`).join("");
      const R = d.clientWidth / 2;
      [...d.children].forEach((t, i) => { const a = (i / n) * Math.PI * 2, h = t.classList.contains("major") ? 24 : 14;
        t.style.cssText = `left:${R + Math.sin(a) * (R - h / 2) - 1}px;top:${R - Math.cos(a) * (R - h / 2) - h / 2}px;transform:rotate(${a}rad)`; });
    });
  }
  // the ring works as a clock: the ticks light up to the current second
  const dial = $(".hero-stage .dial");
  function clock() { const s = new Date().getSeconds(); [...dial.children].forEach((t, i) => t.classList.toggle("on", i <= s)); }
  clock(); setInterval(clock, 1000);

  /* ---------- menu, theme, language ---------- */
  const menu = $("#menu"), menuBtn = $("#menuBtn");
  function openMenu() { menu.hidden = false; document.body.classList.add("menu-open"); menuBtn.setAttribute("aria-expanded", "true"); $("span", menuBtn).textContent = get("nav.close");
    gsap.fromTo(".menu-card", { y: -14, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.45, ease: "power3.out" }); }
  function closeMenu() { if (menu.hidden) return; document.body.classList.remove("menu-open"); menuBtn.setAttribute("aria-expanded", "false"); $("span", menuBtn).textContent = get("nav.menu");
    gsap.to(".menu-card", { y: -10, opacity: 0, duration: 0.25, ease: "power2.in", onComplete: () => { menu.hidden = true; } }); }
  menuBtn.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
  document.addEventListener("click", (e) => { if (!menu.hidden && !e.target.closest(".menu-card, #menuBtn")) closeMenu(); });
  function paintTheme() { root.dataset.theme = theme; $('meta[name="theme-color"]').setAttribute("content", theme === "dark" ? "#08171E" : "#EEF5F8"); $("#themeName").textContent = theme === "dark" ? "☾" : "☀︎"; $$("img[data-screen]").forEach((img) => { img.src = screen(img.dataset.screen); }); }
  $("#themeBtn").addEventListener("click", () => { theme = theme === "dark" ? "light" : "dark"; localStorage.setItem("hourly.theme", theme); paintTheme(); });
  $("#langBtn").addEventListener("click", () => { lang = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]; localStorage.setItem("hourly.lang", lang);
    ScrollTrigger.getAll().forEach((s) => s.kill()); applyTexts(); setupScroll(); ScrollTrigger.refresh(); $("span", menuBtn).textContent = get(menu.hidden ? "nav.menu" : "nav.close"); });

  $("#ask").addEventListener("submit", (e) => { e.preventDefault(); const t = $("#askInput").value.trim();
    location.href = `mailto:${MAIL}?subject=${encodeURIComponent("Danivata Studios")}${t ? `&body=${encodeURIComponent(t)}` : ""}`; });

  /* ---------- logo tilt ---------- */
  const tile = $("#logoTile");
  if (fine && !reduce) {
    const rx = gsap.quickTo(tile, "rotationX", { duration: 0.8, ease: "power3" }), ry = gsap.quickTo(tile, "rotationY", { duration: 0.8, ease: "power3" });
    $("#hero").addEventListener("mousemove", (e) => { const r = tile.getBoundingClientRect(); ry(((e.clientX - (r.left + r.width / 2)) / innerWidth) * 30); rx(-((e.clientY - (r.top + r.height / 2)) / innerHeight) * 30); });
    $("#hero").addEventListener("mouseleave", () => { rx(0); ry(0); });
    $$(".btn, .cta, .menu-btn").forEach((el) => {
      el.addEventListener("mousemove", (e) => { const r = el.getBoundingClientRect(); gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.15, y: (e.clientY - r.top - r.height / 2) * 0.2, duration: 0.4, ease: "power3" }); });
      el.addEventListener("mouseleave", () => gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: "elastic.out(1, 0.45)" }));
    });
  }

  /* ---------- waves ---------- */
  const cv = $("#waves"), cx = cv.getContext("2d"); let wOn = false, mx = -1, wt = 0;
  function waves() {
    if (!wOn) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); wt += reduce ? 0 : 0.016;
    const gap = 9, mid = H * 0.6;
    for (let i = 0, n = Math.ceil(W / gap); i < n; i++) {
      const x = i * gap, v = Math.sin(i * 0.2 + wt * 2) * 0.5 + Math.sin(i * 0.063 - wt * 1.2) * 0.5;
      let h = (0.25 + Math.abs(v) * 0.75) * H * 0.3; if (mx >= 0) h *= 1 + 1.2 * Math.exp(-((x - mx) ** 2) / 9000);
      for (let y = mid - h; y < mid + h * 0.45; y += 7) { cx.fillStyle = `rgba(113,183,213,${0.12 + 0.5 * (1 - Math.abs(y - mid) / h)})`; cx.fillRect(x, y, 3, 3); }
    }
    requestAnimationFrame(waves);
  }
  cv.parentElement.addEventListener("mousemove", (e) => { mx = e.clientX - cv.getBoundingClientRect().left; });
  cv.parentElement.addEventListener("mouseleave", () => { mx = -1; });
  new IntersectionObserver((es) => { const v = es[0].isIntersecting; if (v && !wOn) { wOn = true; requestAnimationFrame(waves); } else if (!v) wOn = false; }).observe(cv);

  /* ---------- scroll ---------- */
  function setupScroll() {
    if (reduce) return;
    const mobile = innerWidth < 900;
    gsap.timeline({ scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true } })
      .to(".hero-text", { filter: "blur(8px)", opacity: 0, y: -50, ease: "none" }, 0)
      .to("#logoTile", { scale: 0.8, rotation: -8, y: mobile ? 0 : 80, ease: "none" }, 0);
    gsap.to("#statement .w", { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: "#statement", start: "top 75%", end: "center 45%", scrub: 0.5 } });
    gsap.fromTo(".phone.p1", { y: 60 }, { y: -30, ease: "none", scrollTrigger: { trigger: "#projHourly", start: "top bottom", end: "bottom top", scrub: true } });
    gsap.fromTo(".phone.p2", { y: -20 }, { y: 50, ease: "none", scrollTrigger: { trigger: "#projHourly", start: "top bottom", end: "bottom top", scrub: true } });
    gsap.fromTo(".proj", { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: ".proj-grid", start: "top 85%", toggleActions: "play none none reverse" } });
    gsap.fromTo(".wk", { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: "#workGrid", start: "top 85%", toggleActions: "play none none reverse" } });
    gsap.fromTo("#aboutTl li", { x: 30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: "#aboutTl", start: "top 85%", toggleActions: "play none none reverse" } });
    gsap.fromTo(".soc", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "expo.out", stagger: 0.05, scrollTrigger: { trigger: "#socialGrid", start: "top 88%", toggleActions: "play none none reverse" } });
    $$("section:not(.hero) .lines").forEach((el) => gsap.fromTo($$(".ln > span", el), { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" } }));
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

  /* ---------- boot ---------- */
  applyTexts(); paintTheme(); buildDial(); clock(); setupScroll();
  let arrived = false;
  try { arrived = sessionStorage.getItem("ds-portal") === "1"; sessionStorage.removeItem("ds-portal"); } catch (_) {}
  if (arrived && !reduce) {
    $("#loader").remove(); document.body.classList.remove("is-loading");
    const w = makePortal("assets/ds-logo.png"), logo = w.querySelector(".portal-logo"), R = Math.hypot(innerWidth, innerHeight);
    requestAnimationFrame(() => {
      const t = $("#logoTile").getBoundingClientRect(), l = logo.getBoundingClientRect();
      const tx = t.left + t.width / 2, ty = t.top + t.height / 2;
      const tl = gsap.timeline({ delay: 0.15, onComplete: () => { w.remove(); lenis && lenis.start(); ScrollTrigger.refresh(); } });
      tl.to(w.querySelector(".portal-name"), { opacity: 0, y: -10, duration: 0.3 }, 0)
        .to(w.querySelectorAll(".portal-dial i"), { opacity: 0, duration: 0.25, stagger: 0.004 }, 0)
        .to(logo, { x: tx - (l.left + l.width / 2), y: ty - (l.top + l.height / 2), scale: t.width / l.width, duration: 1, ease: "expo.inOut" }, 0.1)
        .fromTo(w, { clipPath: `circle(${R}px at ${tx}px ${ty}px)` }, { clipPath: `circle(${t.width * 0.62}px at ${tx}px ${ty}px)`, duration: 1, ease: "expo.inOut" }, 0.1)
        .to(w, { opacity: 0, duration: 0.3 }, 1.05)
        .from(".hero .lines .ln > span", { yPercent: 110, duration: 1.1, ease: "expo.out", stagger: 0.08 }, 0.7)
        .from([".hero .eyebrow", ".lead", ".hero-ctas"], { y: 24, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.8)
        .from(".bar > *", { y: -20, opacity: 0, duration: 0.8, ease: "expo.out", stagger: 0.05 }, 0.85);
    });
  } else {
  const imgs = $$("img").filter((i) => !i.complete); let loaded = 0; const bar = $(".loader-bar span");
  const prog = () => gsap.to(bar, { scaleX: imgs.length ? loaded / imgs.length : 1, duration: 0.3 });
  imgs.forEach((i) => { const d = () => { loaded++; prog(); }; i.addEventListener("load", d, { once: true }); i.addEventListener("error", d, { once: true }); });
  prog();
  Promise.all([new Promise((r) => setTimeout(r, reduce ? 0 : 900)), document.fonts ? document.fonts.ready : 0,
    new Promise((r) => { const c = () => (loaded >= imgs.length ? r() : setTimeout(c, 60)); c(); setTimeout(r, 4000); })]).then(() => {
    gsap.to(bar, { scaleX: 1, duration: 0.25 });
    const tl = gsap.timeline({ delay: 0.25, onComplete: () => $("#loader").remove() });
    tl.to("#loader", { yPercent: -100, duration: reduce ? 0 : 1.1, ease: "expo.inOut" })
      .add(() => { document.body.classList.remove("is-loading"); lenis && lenis.start(); ScrollTrigger.refresh(); }, 0.5);
    if (!reduce) tl.from(".hero .lines .ln > span", { yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.1 }, 0.6)
      .from([".hero .eyebrow", ".lead", ".hero-ctas"], { y: 24, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.08 }, 0.75)
      .from("#logoTile", { scale: 0.6, rotation: 20, opacity: 0, duration: 1.4, ease: "expo.out" }, 0.55)
      .from(".bar > *", { y: -20, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.06 }, 0.8);
  });
  }
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { buildDial(); clock(); ScrollTrigger.refresh(); }, 200); });
})();
