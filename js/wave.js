/* Hero: a 3D field of dots that moves like a slow wave (Three.js + GLSL shaders). */
import * as THREE from "../vendor/three.module.min.js";

const canvas = document.getElementById("wave");
const hero = document.getElementById("hero");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

function webglOK() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

if (!canvas || !webglOK()) {
  document.documentElement.classList.add("no-webgl");
} else {
  const small = innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200);

  // grid of points on the XZ plane
  const COLS = small ? 130 : 230, ROWS = small ? 80 : 120, GAP = small ? 0.55 : 0.42;
  const n = COLS * ROWS;
  const pos = new Float32Array(n * 3), rnd = new Float32Array(n);
  let k = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      pos[k * 3] = (c - COLS / 2) * GAP;
      pos[k * 3 + 1] = 0;
      pos[k * 3 + 2] = -r * GAP + 8;
      rnd[k] = Math.random();
      k++;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aRand", new THREE.BufferAttribute(rnd, 1));

  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, -6) },
    uMouseK: { value: 0 },
    uAmp: { value: 1 },
    uFade: { value: 0 },
    uPR: { value: renderer.getPixelRatio() },
    uNavy: { value: new THREE.Color("#122056") },
    uIndigo: { value: new THREE.Color("#5B65DC") },
    uBase: { value: 0.78 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime, uMouseK, uAmp, uPR;
      uniform vec2 uMouse;
      attribute float aRand;
      varying float vAlpha, vAccent, vH;
      void main() {
        vec3 p = position;
        float h = sin(p.x * 0.16 + uTime * 0.55) * 0.85
                + sin(p.z * 0.23 - uTime * 0.42) * 0.75
                + sin((p.x + p.z) * 0.075 + uTime * 0.3) * 1.25;
        float d = distance(p.xz, uMouse);
        h += exp(-d * d * 0.03) * 2.4 * uMouseK;
        p.y += h * uAmp;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float depth = -mv.z;
        vAccent = step(0.968, aRand);
        vH = h;
        gl_PointSize = (1.6 + aRand * 1.1 + vAccent * 1.6) * uPR * (18.0 / depth) * 1.6;
        vAlpha = smoothstep(62.0, 14.0, depth) * smoothstep(1.0, 6.0, depth) * (0.32 + 0.68 * smoothstep(-2.0, 2.4, h));
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uNavy, uIndigo;
      uniform float uFade, uBase;
      varying float vAlpha, vAccent, vH;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        if (r > 0.5) discard;
        float a = vAlpha * smoothstep(0.5, 0.28, r) * uFade;
        vec3 col = mix(uNavy, uIndigo, vAccent);
        gl_FragColor = vec4(col, a * mix(uBase, 1.0, vAccent));
      }`,
  });
  const PALETTE = { light: ["#122056", "#5B65DC", 0.78], dark: ["#AEB4F5", "#7C85F0", 0.9] };
  function setTheme(t) {
    const p = PALETTE[t === "dark" ? "dark" : "light"];
    uniforms.uNavy.value.set(p[0]); uniforms.uIndigo.value.set(p[1]); uniforms.uBase.value = p[2];
    if (!raf && reduce) frame(performance.now());
  }
  const points = new THREE.Points(geo, mat);
  scene.add(points);

  // mouse → point on the wave plane
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const target = new THREE.Vector2(0, -6);
  let mouseActive = 0;
  addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(plane, hit)) { target.set(hit.x, hit.z); mouseActive = 1; }
  }, { passive: true });
  hero.addEventListener("pointerleave", () => { mouseActive = 0; });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 760 ? 62 : 48;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);

  let visible = true, last = performance.now(), time = 0, raf = 0, scrollK = 0;
  const camBase = { y: 10, z: 15 };
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    scrollK += (Math.min(1, scrollY / innerHeight) - scrollK) * 0.12;
    uniforms.uTime.value = time;
    uniforms.uFade.value = Math.min(1, uniforms.uFade.value + dt * 0.7);
    uniforms.uMouse.value.lerp(target, 0.08);
    uniforms.uMouseK.value += (mouseActive - uniforms.uMouseK.value) * 0.05;
    uniforms.uAmp.value = 1 + scrollK * 0.9;
    camera.position.set(Math.sin(time * 0.07) * 1.5, camBase.y + scrollK * 4, camBase.z - scrollK * 3);
    camera.lookAt(0, -4.5 - scrollK * 2, -12);
    renderer.render(scene, camera);
    if (visible && !reduce) raf = requestAnimationFrame(frame);
  }
  function play() { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  new IntersectionObserver((es) => { visible = es[0].isIntersecting && !document.hidden; play(); }, { threshold: 0 }).observe(hero);
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; play(); });
  setTheme(document.documentElement.dataset.theme);
  addEventListener("hourly-theme", (e) => setTheme(e.detail));
  if (reduce) { uniforms.uFade.value = 1; frame(performance.now()); } else play();
}
