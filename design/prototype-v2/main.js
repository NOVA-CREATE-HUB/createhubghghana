/* CREATE Hub Ghana · prototype v2 — calm motion only */
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const G = window.GHANA;

  /* ---------- Brand marks ---------- */
  document.querySelectorAll(".mark-path").forEach((p) => p.setAttribute("d", G.mark));

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  window.addEventListener("load", () => {
    if (reduced || !window.Lenis) return;
    lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  });
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const el = id === "#" ? null : document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      closeMenu();
      if (lenis) lenis.scrollTo(el, { offset: id === "#top" ? -200 : -80 });
      else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
      history.replaceState(null, "", id);
    });
  });

  /* ---------- Header border on scroll ---------- */
  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const menuBtn = document.querySelector(".menu-btn");
  const mobileNav = document.getElementById("mobile-nav");
  function closeMenu() {
    if (!mobileNav.hidden) { mobileNav.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); menuBtn.textContent = "Menu"; }
  }
  menuBtn.addEventListener("click", () => {
    const open = mobileNav.hidden;
    mobileNav.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? "Close" : "Menu";
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

  /* ---------- Reveal ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el, i) => {
    el.style.transitionDelay = (el.closest(".cards") ? (i % 2) * 90 : 0) + "ms";
    io.observe(el);
  });

  /* ---------- Mission scroll-fill ---------- */
  const fill = document.querySelector(".fill-text");
  if (fill) {
    const words = fill.textContent.trim().split(/\s+/);
    fill.setAttribute("aria-label", fill.textContent.trim());
    fill.innerHTML = words.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(" ");
    const spans = [...fill.querySelectorAll(".w")];
    const update = () => {
      const r = fill.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      const n = Math.round(p * spans.length);
      spans.forEach((s, i) => s.classList.toggle("on", i < n));
    };
    if (!reduced) { window.addEventListener("scroll", update, { passive: true }); window.addEventListener("resize", update); update(); }
  }

  /* ---------- Static card art (dot motifs) ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const dot = (svg, x, y, r, fill, op = 1) => {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", r);
    c.setAttribute("fill", fill); c.setAttribute("opacity", op);
    svg.appendChild(c);
  };
  const ART = {
    route(svg) {          // a dotted tour route between stops
      const pts = [[30, 90], [110, 50], [190, 78], [270, 30], [350, 64]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
        for (let t = 0; t <= 1; t += 0.08) dot(svg, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 1.6, "#161138", 0.35);
      }
      pts.forEach(([x, y], i) => dot(svg, x, y, i === 0 ? 7 : 5, i === 0 ? "#04B19A" : "#F2B630"));
    },
    circuit(svg) {        // a grid with a lit path, like a breadboard
      for (let x = 20; x <= 360; x += 20) for (let y = 15; y <= 105; y += 18) dot(svg, x, y, 1.6, "#161138", 0.22);
      [[40, 33], [80, 33], [80, 69], [160, 69], [200, 69], [200, 33], [280, 33], [320, 87]].forEach(([x, y]) => dot(svg, x, y, 4, "#F2B630"));
    },
    rings(svg) {          // concentric circles of dots: voices joining
      [[0, 3, 0.9], [22, 10, 0.55], [42, 18, 0.35], [62, 26, 0.2]].forEach(([r, n, o]) => {
        for (let i = 0; i < Math.max(1, n); i++) {
          const a = (i / n) * Math.PI * 2;
          dot(svg, 190 + Math.cos(a) * r, 60 + Math.sin(a) * r * 0.82, r === 0 ? 7 : 3, r === 0 ? "#3B2F8F" : "#161138", o);
        }
      });
    },
    lab(svg) {            // a dashed outline grid: not built yet
      for (let x = 20; x <= 360; x += 20) for (let y = 15; y <= 105; y += 18) {
        const edge = x === 20 || x === 360 || y === 15 || y === 105;
        dot(svg, x, y, edge ? 2 : 1.3, "#161138", edge ? 0.4 : 0.12);
      }
    },
  };
  document.querySelectorAll(".card-art").forEach((svg) => {
    svg.setAttribute("viewBox", "0 0 380 120");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    ART[svg.dataset.art]?.(svg);
  });

  /* ---------- Footer mark: Ghana in dots ---------- */
  const fm = document.querySelector(".footer-mark");
  if (fm) {
    fm.setAttribute("viewBox", "0 0 734 1000");
    const p2 = new Path2D(G.path);
    const ctx = document.createElement("canvas").getContext("2d");
    for (let y = 20; y < 1000; y += 46) for (let x = 20; x < 734; x += 46) {
      if (ctx.isPointInPath(p2, x, y)) dot(fm, x, y, 17, y > 620 ? "#04B19A" : "#FFFFFF", y > 620 ? 1 : 0.9);
    }
  }

  /* ---------- Hero dot map ---------- */
  const canvas = document.getElementById("dots");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const outline = new Path2D(G.path);
  const project = (lat, lng) => ({
    x: G.scale * (lng * Math.PI / 180) + G.tx,
    y: G.ty - G.scale * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI / 180) / 2)),
  });
  // Home plus sample CHSSET stops (demo data, labelled "sample" on the page).
  const HOME = project(6.4636, -2.3194); // Bibiani
  const STOPS = [
    project(6.6885, -1.6244),  // Kumasi
    project(9.4008, -0.8393),  // Tamale
    project(6.6008, 0.4713),   // Ho
    project(5.6037, -0.187),   // Accra
    project(5.1053, -1.2466),  // Cape Coast
    project(4.8845, -1.7554),  // Takoradi
  ];
  const ROUTE = [HOME, ...STOPS, HOME];

  // Build dots once in map space.
  const STEP = 15;
  const pts = [];
  const probe = document.createElement("canvas").getContext("2d");
  const hubs = [HOME, ...STOPS];
  for (let y = STEP / 2; y < 1000; y += STEP) {
    for (let x = STEP / 2; x < 734; x += STEP) {
      if (!probe.isPointInPath(outline, x, y)) continue;
      const near = Math.min(...hubs.map((h) => Math.hypot(h.x - x, h.y - y)));
      const w = Math.max(0, 1 - near / 180);
      const teal = Math.random() < 0.05 + w * 0.12;
      pts.push({
        x, y, ox: 0, oy: 0,
        r: 1.7 + w * 1.4,
        a: 0.2 + w * 0.45 + Math.random() * 0.12,
        c: teal ? "4,177,154" : "22,17,56",
        d: Math.random() * 0.5 + (y / 1000) * 0.5, // assemble top to bottom, loosely
        sx: (Math.random() - 0.5) * 120, sy: (Math.random() - 0.5) * 120,
      });
    }
  }

  let W = 0, H = 0, k = 1, offX = 0, offY = 0, dpr = 1, rs = 1;
  function size() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    k = Math.min(W / 734, H / 1000);
    offX = (W - 734 * k) / 2; offY = (H - 1000 * k) / 2;
    rs = Math.max(1, 0.5 / k); // keep dots legible on small screens
  }
  size();
  window.addEventListener("resize", () => { size(); draw(performance.now()); });

  const mouse = { x: -9999, y: -9999 };
  canvas.parentElement.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left - offX) / k; mouse.y = (e.clientY - r.top - offY) / k;
    wake();
  });
  canvas.parentElement.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; wake(); });

  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const T_ASSEMBLE = 1200, T_ROUTE = 1400;
  let t0 = reduced ? -1e6 : null;

  function draw(now) {
    if (t0 === null) t0 = now;
    const t = now - t0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(offX, offY); ctx.scale(k, k);

    let moving = false;
    for (const p of pts) {
      const at = Math.min(1, Math.max(0, (t - p.d * 500) / (T_ASSEMBLE - 500)));
      const e = ease(at);
      if (at < 1) moving = true;
      // gentle push away from the cursor
      const dx = p.x - mouse.x, dy = p.y - mouse.y, dist = Math.hypot(dx, dy);
      const R = 70;
      const tx = dist < R ? (dx / (dist || 1)) * (R - dist) * 0.35 : 0;
      const ty = dist < R ? (dy / (dist || 1)) * (R - dist) * 0.35 : 0;
      p.ox += (tx - p.ox) * 0.15; p.oy += (ty - p.oy) * 0.15;
      if (Math.abs(tx - p.ox) > 0.1 || Math.abs(ty - p.oy) > 0.1) moving = true;
      const x = p.x + p.sx * (1 - e) + p.ox, y = p.y + p.sy * (1 - e) + p.oy;
      ctx.fillStyle = `rgba(${p.c},${(p.a * e).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, p.r * rs, 0, Math.PI * 2); ctx.fill();
    }

    // Route drawn once after the dots settle.
    const rt = Math.min(1, Math.max(0, (t - T_ASSEMBLE * 0.7) / T_ROUTE));
    if (rt > 0) {
      if (rt < 1) moving = true;
      const segs = ROUTE.length - 1, upto = ease(rt) * segs;
      ctx.strokeStyle = "rgba(186,130,10,.9)";
      ctx.lineWidth = 2.2; ctx.setLineDash([2, 7]); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(ROUTE[0].x, ROUTE[0].y);
      for (let i = 1; i <= Math.ceil(upto); i++) {
        const a = ROUTE[i - 1], b = ROUTE[i], f = Math.min(1, upto - (i - 1));
        ctx.lineTo(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f);
      }
      ctx.stroke(); ctx.setLineDash([]);
      STOPS.forEach((s, i) => {
        if (upto < i + 1) return;
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#F2B630"; ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.fill();
      });
      // Home: Bibiani
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(HOME.x, HOME.y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#04B19A"; ctx.beginPath(); ctx.arc(HOME.x, HOME.y, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.font = "500 26px Geist, system-ui, sans-serif";
      const la = ease(Math.min(1, rt * 3));
      ctx.lineJoin = "round"; ctx.lineWidth = 8; ctx.strokeStyle = `rgba(245,246,248,${la})`;
      ctx.strokeText("Bibiani", HOME.x - 118, HOME.y + 9);
      ctx.fillStyle = `rgba(22,17,56,${la})`;
      ctx.fillText("Bibiani", HOME.x - 118, HOME.y + 9);
    }
    ctx.restore();
    return moving;
  }

  // Render only while something moves and the map is on screen.
  let running = false, visible = true;
  function loop(now) {
    const moving = draw(now);
    if (moving && visible) requestAnimationFrame(loop); else running = false;
  }
  function wake() { if (!running && visible) { running = true; requestAnimationFrame(loop); } }
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake(); }).observe(canvas);
  if (document.fonts) document.fonts.ready.then(() => { size(); wake(); });
  wake();
})();
