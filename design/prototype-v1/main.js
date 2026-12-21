/* CREATE Hub Ghana · design prototype engine (vanilla, no build step). */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced) document.documentElement.classList.add("is-intro");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

  /* ---------- Ghana geometry ---------- */
  const G = window.GHANA;
  const project = (lat, lng) => {
    const l = (lng * Math.PI) / 180, p = (lat * Math.PI) / 180;
    return { x: G.scale * l + G.tx, y: G.ty - G.scale * Math.log(Math.tan(Math.PI / 4 + p / 2)) };
  };
  $$(".mark-path, .loader-path").forEach((p) => p.setAttribute("d", G.mark));

  // Demo tour route, starting at the hub. Replaced by CMS tour stops in the real site.
  const STOPS = [
    ["Bibiani", 6.4636, -2.3194], ["Sefwi Wiawso", 6.2058, -2.4894], ["Juaboso", 6.3333, -2.8333],
    ["Goaso", 6.8036, -2.5172], ["Sunyani", 7.3349, -2.3123], ["Techiman", 7.5833, -1.9333],
    ["Tamale", 9.4008, -0.8393], ["Kumasi", 6.6885, -1.6244], ["Obuasi", 6.2025, -1.667],
    ["Tarkwa", 5.3018, -1.993], ["Takoradi", 4.8845, -1.7554], ["Cape Coast", 5.1053, -1.2466], ["Accra", 5.6037, -0.187],
  ].map(([name, lat, lng]) => ({ name, ...project(lat, lng) }));
  const HUB = STOPS[0];
  // Bigger towns glow brighter, like lights seen from above.
  const LIGHTS = [[5.6037, -0.187, 1], [6.6885, -1.6244, .9], [9.4008, -0.8393, .7], [4.9, -1.73, .7], [7.33, -2.31, .5], [6.4636, -2.3194, .6], [10.79, -0.85, .45], [10.06, -2.51, .45], [6.09, 0.26, .45], [5.1, -1.25, .5], [7.58, -1.93, .45]]
    .map(([lat, lng, w]) => ({ ...project(lat, lng), w }));

  function sample(spacing) {
    const ctx = document.createElement("canvas").getContext("2d");
    const path = new Path2D(G.path);
    const pts = [];
    let row = 0;
    for (let y = spacing / 2; y < 1000; y += spacing * 0.866, row++) {
      for (let x = row % 2 ? spacing / 2 : 0; x < 734; x += spacing) {
        const jx = x + (Math.random() - 0.5) * spacing * 0.55, jy = y + (Math.random() - 0.5) * spacing * 0.55;
        if (ctx.isPointInPath(path, jx, jy)) pts.push([jx, jy]);
      }
    }
    return pts;
  }

  /* ---------- Glow sprites ---------- */
  function sprite(rgb) {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, `rgba(${rgb},1)`); grd.addColorStop(0.18, `rgba(${rgb},.85)`);
    grd.addColorStop(0.4, `rgba(${rgb},.18)`); grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    return c;
  }
  const SPR = { white: sprite("214,240,236"), teal: sprite("4,177,154"), lilac: sprite("160,150,255"), gold: sprite("242,182,48") };

  /* ---------- Dot map ---------- */
  const canvas = $("#dots");
  const ctx = canvas.getContext("2d");
  const story = $(".story");
  let W = 0, H = 0, DPR = 1, dots = [], gridIdx = [], box, mobile = false;
  const mouse = { x: -1e4, y: -1e4 };
  let introStart = 0;
  const N_GRID = 800;

  function build() {
    mobile = innerWidth < 860;
    const pts = sample(mobile ? 16 : 12);
    dots = pts.map(([x, y]) => {
      let light = 0;
      for (const L of LIGHTS) { const d = Math.hypot(L.x - x, L.y - y); light += L.w * Math.exp(-(d * d) / (2 * 30 * 30)); }
      const r = Math.random();
      return {
        hx: x, hy: y, light: Math.min(1, light),
        size: 0.45 + Math.random() * 0.6 + light * 1.9,
        a: 0.22 + Math.random() * 0.3 + light * 0.8,
        spr: r < 0.1 ? "teal" : r < 0.14 ? "lilac" : "white",
        ph: Math.random() * Math.PI * 2,
        sx: 0, sy: 0, tx: 0, vxr: (Math.random() - 0.5) * 80, vyr: 20 + Math.random() * 70,
        ox: 0, oy: 0, vx: 0, vy: 0,
        d: Math.random(), g: -1, gd: 0,
      };
    });
    // 800 dots become the student grid, recruited outward from the hub so the grid fills like a wave from Bibiani.
    const order = dots.map((d, i) => [i, Math.hypot(d.hx - HUB.x, d.hy - HUB.y) + Math.random() * 60]).sort((a, b) => a[1] - b[1]);
    gridIdx = order.slice(0, Math.min(N_GRID, dots.length)).map(([i]) => i);
    gridIdx.forEach((i, k) => { dots[i].g = k; dots[i].gd = k / gridIdx.length; });
  }

  function resize() {
    DPR = Math.min(2, devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    const wasMobile = mobile;
    mobile = W < 860;
    box = mobile ? { x: W * 0.16, y: H * 0.07, w: W * 0.68, h: H * 0.4 } : { x: W * 0.44, y: H * 0.09, w: W * 0.5, h: H * 0.84 };
    if (!dots.length || wasMobile !== mobile) build();
  }

  // The intro wordmark, drawn in dots at the centre of the screen.
  function wordmarkPoints() {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    const size = Math.round(Math.min(mobile ? W * 0.1 : W * 0.05, 64));
    g.font = `500 ${size}px Geist, ui-sans-serif, system-ui, sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
    g.fillText("CREATE Hub Ghana", W / 2, H / 2);
    const data = g.getImageData(0, 0, W, H).data, pts = [];
    const step = mobile ? 2 : 3;
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (data[(y * W + x) * 4 + 3] > 140) pts.push([x, y]);
    return pts;
  }
  function seedIntro() {
    const pts = wordmarkPoints();
    if (!pts.length) return;
    let minX = Infinity, maxX = -Infinity;
    pts.forEach(([x]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); });
    dots.forEach((d) => {
      const [x, y] = pts[Math.floor(Math.random() * pts.length)];
      d.sx = x + (Math.random() - 0.5) * 1.5; d.sy = y + (Math.random() - 0.5) * 1.5;
      d.tx = (x - minX) / Math.max(1, maxX - minX);
    });
  }

  function storyProgress() {
    const r = story.getBoundingClientRect();
    return clamp(-r.top / (r.height - innerHeight));
  }

  // Chapter thresholds (story progress 0..1 across 4 screens).
  const PH = { zoomIn: [0.16, 0.34], zoomOut: [0.42, 0.56], tour: [0.44, 0.64], tourFade: [0.7, 0.8], grid: [0.7, 0.96] };

  function draw(now) {
    const p = storyProgress();
    const t = now / 1000;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const s0 = Math.min(box.w / 734, box.h / 1000);
    const ox0 = box.x + (box.w - 734 * s0) / 2, oy0 = box.y + (box.h - 1000 * s0) / 2;
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    const zoom = reduced ? 0 : easeInOut(smooth(...PH.zoomIn, p) * (1 - smooth(...PH.zoomOut, p)));
    const zs = s0 * (mobile ? 2.2 : 2.6);
    const mapX = (hx) => lerp(ox0 + hx * s0, cx + (hx - HUB.x) * zs, zoom);
    const mapY = (hy) => lerp(oy0 + hy * s0, cy + (hy - HUB.y) * zs, zoom);
    const scaleNow = lerp(s0, zs, zoom) / s0;

    const tour = smooth(...PH.tour, p) * (1 - smooth(...PH.tourFade, p));
    let grid = smooth(...PH.grid, p);
    if (reduced) grid = grid > 0.5 ? 1 : 0;

    // grid geometry
    const cols = mobile ? 25 : 40, rows = Math.ceil(N_GRID / cols);
    const gap = mobile ? Math.min(box.w / (cols + 1), (box.h * 1.1) / (rows + 1)) : Math.min(box.w / (cols + 1), (box.h * 0.62) / (rows + 1));
    const gx0 = box.x + (box.w - gap * (cols - 1)) / 2, gy0 = (mobile ? box.y : cy - (gap * (rows - 1)) / 2);

    const T = reduced || !introStart ? 1e9 : now - introStart;
    ctx.globalCompositeOperation = "lighter";

    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      let x = mapX(d.hx), y = mapY(d.hy);
      let alpha = d.a * (reduced ? 1 : 0.78 + 0.22 * Math.sin(t * 1.3 + d.ph));
      let size = d.size * (0.8 + 0.2 * scaleNow);
      // intro: the wordmark holds, then vaporises left to right and the dust drifts into Ghana
      if (T < 3400) {
        const lead = clamp(T / 500);
        const k = easeInOut(clamp((T - 1000 - d.tx * 750) / 1400));
        const sw = Math.sin(k * Math.PI);
        x = lerp(d.sx, x, k) + sw * d.vxr; y = lerp(d.sy, y, k) - sw * d.vyr;
        alpha = lerp(0.9 * lead, alpha, k); size = lerp(0.9, size, k);
      }
      let spr = SPR[d.spr];

      if (grid > 0) {
        if (d.g >= 0) {
          const k = easeInOut(clamp((grid - d.gd * 0.45) / 0.55));
          const tx = gx0 + (d.g % cols) * gap, ty = gy0 + Math.floor(d.g / cols) * gap;
          x = lerp(x, tx, k); y = lerp(y, ty, k);
          size = lerp(size, mobile ? 1.5 : 1.8, k);
          alpha = lerp(alpha, 0.95, k);
          if (k > 0.5) spr = SPR.teal;
        } else {
          alpha *= 1 - grid * 0.92;
        }
      }

      // cursor: dots part around the pointer and spring back
      if (!reduced && !mobile) {
        const dx = x + d.ox - mouse.x, dy = y + d.oy - mouse.y;
        const R = 90;
        if (dx > -R && dx < R && dy > -R && dy < R) {
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < R) { const f = (1 - dist / R) * 1.6; d.vx += (dx / dist) * f; d.vy += (dy / dist) * f; }
        }
        d.vx = (d.vx - d.ox * 0.06) * 0.84; d.vy = (d.vy - d.oy * 0.06) * 0.84;
        d.ox += d.vx; d.oy += d.vy;
        x += d.ox; y += d.oy;
      }

      const px = size * 7;
      ctx.globalAlpha = clamp(alpha);
      ctx.drawImage(spr, x - px / 2, y - px / 2, px, px);
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    const fade = (1 - smooth(0.68, 0.76, p)) * clamp((T - 2400) / 800);

    // tour route (gold network, after the logo's node-and-line motif)
    if (tour > 0.001 && fade > 0) {
      const segs = STOPS.length - 1, drawn = tour * segs * 1.15;
      ctx.lineWidth = 1.2; ctx.strokeStyle = `rgba(242,182,48,${0.55 * fade})`;
      ctx.beginPath();
      for (let i = 0; i < segs; i++) {
        const f = clamp(drawn - i); if (f <= 0) break;
        const a = STOPS[i], b = STOPS[i + 1];
        const ax = mapX(a.x), ay = mapY(a.y), bx = mapX(b.x), by = mapY(b.y);
        ctx.moveTo(ax, ay); ctx.lineTo(lerp(ax, bx, f), lerp(ay, by, f));
      }
      ctx.stroke();
      ctx.font = "500 10px 'Geist Mono', monospace";
      ctx.textBaseline = "middle";
      STOPS.forEach((s, i) => {
        const f = clamp(drawn - i + 1);
        if (f <= 0) return;
        const x = mapX(s.x), y = mapY(s.y), r = 14 * f;
        ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = fade;
        ctx.drawImage(SPR.gold, x - r, y - r, r * 2, r * 2);
        ctx.globalCompositeOperation = "source-over";
        if (!mobile) { ctx.globalAlpha = fade * f * 0.85; ctx.fillStyle = "#F1EFF8"; ctx.fillText(s.name.toUpperCase(), x + 10, y); }
      });
      ctx.globalAlpha = 1;
    }

    // hub pulse (Bibiani)
    const hubOn = Math.max(zoom, tour) * fade;
    if (hubOn > 0.01) {
      const x = mapX(HUB.x), y = mapY(HUB.y);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = hubOn; ctx.drawImage(SPR.gold, x - 18, y - 18, 36, 36);
      ctx.globalCompositeOperation = "source-over";
      const ring = reduced ? 0.5 : (t * 0.6) % 1;
      ctx.strokeStyle = `rgba(242,182,48,${(1 - ring) * 0.8 * hubOn})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, 8 + ring * 46, 0, Math.PI * 2); ctx.stroke();
      if (zoom > 0.2) {
        ctx.globalAlpha = zoom * fade; ctx.fillStyle = "#F2B630";
        ctx.font = "500 11px 'Geist Mono', monospace"; ctx.textBaseline = "middle";
        ctx.fillText("BIBIANI · CREATE HUB", x + 16, y - 14);
        ctx.globalAlpha = 1;
      }
    }

    // UI sync: counter, legend, ticks
    const ch = p < 0.2 ? 0 : p < 0.45 ? 1 : p < 0.68 ? 2 : 3;
    if (ch !== lastCh) {
      lastCh = ch;
      $$(".legend li").forEach((li) => li.classList.toggle("on", +li.dataset.k === ch || (ch === 2 && li.dataset.k === "1")));
      $$(".ticks li").forEach((li, i) => li.classList.toggle("on", i === ch));
    }
    const n = Math.round(N_GRID * (reduced ? grid : smooth(0.72, 0.95, p)));
    if (n !== lastCount) { lastCount = n; setOdo(counter, String(n).padStart(3, "0"), true); }
  }
  let lastCh = -1, lastCount = -1;
  const counter = $(".count");

  /* ---------- Mission scroll-fill (Stillmind) ---------- */
  const fill = $(".fill-text");
  const words = fill.textContent.trim().split(/\s+/);
  const mi = words.findIndex((w, i) => w === "every" && words[i + 1] === "young" && /^Ghanaian/.test(words[i + 2] || ""));
  fill.innerHTML = words.map((w, i) => {
    let s = `<span class="fw">${w}</span>`;
    if (i === mi) s = `<span class="mark">` + s;
    if (i === mi + 2) s += `<svg class="mark-svg" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M10,34 C24,8 150,2 262,10 C302,14 298,46 248,53 C168,62 40,58 14,44 C4,38 22,22 64,15"/></svg></span>`;
    return s;
  }).join(" ");
  const mark = fill.querySelector(".mark");
  const fws = $$(".fw", fill);
  function updateFill() {
    const r = fill.getBoundingClientRect();
    const prog = reduced ? 1 : clamp((innerHeight * 0.82 - r.top) / (r.height + innerHeight * 0.3));
    const lit = Math.round(prog * fws.length);
    fws.forEach((w, i) => w.classList.toggle("lit", i < lit));
    if (mark && mi >= 0 && lit > mi + 2) mark.classList.add("drawn");
  }

  /* ---------- Stacking cards (WorldQuant) ---------- */
  const cards = $$(".card");
  function updateCards() {
    if (reduced) return;
    for (let i = 0; i < cards.length - 1; i++) {
      const top = parseFloat(getComputedStyle(cards[i]).top);
      const next = cards[i + 1].getBoundingClientRect().top;
      const cover = clamp((innerHeight - next) / (innerHeight - top));
      cards[i].style.transform = `scale(${1 - cover * 0.07})`;
      cards[i].querySelector(".card-shade").style.opacity = (cover * 0.45).toFixed(3);
    }
  }

  /* ---------- Steps along a route (after 21st.dev taxiing-jet-steps) ---------- */
  const stepsSec = $(".steps"), lit = $(".route-lit"), routeDot = $(".route-dot"), routeNum = $(".route-num");
  const stepEls = $$(".step"), stops = $$(".route-stop");
  let routeLen = 0;
  if (lit) {
    routeLen = lit.getTotalLength(); lit.setAttribute("pathLength", "1");
    stops.forEach((s) => { const t = +getComputedStyle(s).getPropertyValue("--t"); const pt = lit.getPointAtLength(t * routeLen); s.style.left = (pt.x / 2) + "%"; s.style.top = (pt.y / 10) + "%"; s.dataset.t = t; });
  }
  function updateSteps() {
    if (!stepsSec || innerWidth < 860) return;
    const r = stepsSec.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight));
    const active = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
    stepEls.forEach((s, i) => s.classList.toggle("on", i === active));
    stops.forEach((s) => s.classList.toggle("on", p >= +s.dataset.t - 0.02));
    lit.style.strokeDashoffset = String(1 - p);
    const pt = lit.getPointAtLength(p * routeLen);
    routeDot.style.left = (pt.x / 2) + "%"; routeDot.style.top = (pt.y / 10) + "%";
    routeNum.style.top = (pt.y / 10) + "%"; routeNum.style.left = `calc(${pt.x / 2}% + 2.25rem)`;
    routeNum.textContent = "0" + (active + 1);
  }

  /* ---------- Header: theme + hide on scroll down ---------- */
  const header = $(".site-header");
  const themed = $$("[data-theme]").filter((el) => el !== header);
  let lastY = scrollY;
  function updateHeader() {
    const probe = 28;
    let theme = "dark";
    for (const el of themed) { const r = el.getBoundingClientRect(); if (r.top <= probe && r.bottom > probe) theme = el.dataset.theme; }
    header.classList.toggle("is-light", theme === "light" || theme === "teal");
    const y = scrollY;
    if (Math.abs(y - lastY) > 6) { header.classList.toggle("hide", y > lastY && y > innerHeight * 0.6); lastY = y; }
  }

  /* ---------- Split headline words + reveals ---------- */
  $$(".split").forEach((el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(" "); return; }
            const w = document.createElement("span"); w.className = "w";
            const wi = document.createElement("span"); wi.className = "wi"; wi.textContent = part;
            w.append(wi); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains("rot")) walk(n);
      });
    };
    walk(el);
    $$(".wi", el).forEach((wi, i) => wi.style.setProperty("--d", i));
  });
  $$(".values .reveal").forEach((el, i) => el.style.setProperty("--d", i));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target; io.unobserve(el);
    if (el.classList.contains("eyebrow")) decode(el);
    else if (el.classList.contains("stats")) $$(".odo", el).forEach((o, i) => { o.style.setProperty("--d", i); setOdo(o, o.dataset.value); });
    else el.classList.add("in");
  }), { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
  function armReveals() { $$(".split, .reveal, .eyebrow, .stats").forEach((el) => io.observe(el)); }

  /* Mono labels decode letter by letter (after 21st.dev text-decode) */
  const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·+";
  function decode(el) {
    if (reduced) return;
    const node = [...el.childNodes].reverse().find((n) => n.nodeType === 3 && n.textContent.trim());
    if (!node) return;
    const final = node.textContent, start = performance.now(), dur = 650 + final.length * 12;
    el.setAttribute("aria-label", el.textContent.trim());
    const tick = (now) => {
      const p = clamp((now - start) / dur), shown = Math.floor(p * final.length);
      node.textContent = final.split("").map((ch, i) => (i < shown || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join("");
      if (p < 1) requestAnimationFrame(tick); else { node.textContent = final; el.removeAttribute("aria-label"); }
    };
    requestAnimationFrame(tick);
  }

  /* Rolling digits (after 21st.dev sliding-number) */
  function buildOdo(el) {
    const final = el.dataset.value || el.textContent.trim();
    if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", final);
    el.innerHTML = final.split("").map((ch) => /\d/.test(ch)
      ? `<span class="odo-col" aria-hidden="true"><span class="odo-strip">${"0123456789".split("").map((n) => `<span>${n}</span>`).join("")}</span></span>`
      : `<span aria-hidden="true">${ch}</span>`).join("");
  }
  function setOdo(el, value, hideLead = false) {
    const cols = $$(".odo-col", el), digits = value.replace(/\D/g, "").split("");
    let leading = true;
    cols.forEach((c, i) => {
      const dgt = +(digits[i] || 0);
      if (dgt !== 0 || i === cols.length - 1) leading = false;
      c.querySelector(".odo-strip").style.transform = `translateY(${-dgt * 1.1}em)`;
      if (hideLead) c.style.width = leading ? "0" : "";
    });
    if (hideLead) el.setAttribute("aria-label", String(+value.replace(/\D/g, "")));
  }
  $$(".odo").forEach(buildOdo);
  $$(".stats .odo").forEach((o) => setOdo(o, o.dataset.value.replace(/\d/g, "0")));
  if (reduced) $$(".stats .odo").forEach((o) => setOdo(o, o.dataset.value));

  /* Rotating hero word (after 21st.dev text-rotate) */
  (function rotate() {
    const rot = $(".rot"); if (!rot) return;
    const track = $(".rot-track", rot), list = rot.dataset.words.split(",");
    const els = list.map((w, i) => { const s = document.createElement("span"); s.className = "rot-word" + (i === 0 ? " on" : ""); s.textContent = w; track.append(s); return s; });
    const fit = (i) => { rot.style.width = els[i].offsetWidth + "px"; };
    let i = 0;
    document.fonts.ready.then(() => fit(0));
    if (reduced) return;
    setInterval(() => {
      const prev = els[i]; i = (i + 1) % els.length;
      prev.classList.remove("on"); prev.classList.add("out");
      els[i].classList.remove("out"); els[i].classList.add("on"); fit(i);
      setTimeout(() => prev.classList.remove("out"), 750);
    }, 2600);
  })();

  /* ---------- Card art: generative dot illustrations ---------- */
  const NS = "http://www.w3.org/2000/svg";
  function dot(svg, x, y, r, fill, op = 1) { const c = document.createElementNS(NS, "circle"); c.setAttribute("cx", x.toFixed(1)); c.setAttribute("cy", y.toFixed(1)); c.setAttribute("r", r); c.setAttribute("fill", fill); if (op < 1) c.setAttribute("opacity", op); svg.append(c); return c; }
  function line(svg, x1, y1, x2, y2, stroke, w = 1, op = 1) { const l = document.createElementNS(NS, "line"); Object.entries({ x1, y1, x2, y2, stroke, "stroke-width": w, opacity: op }).forEach(([k, v]) => l.setAttribute(k, v)); svg.append(l); }
  const ART = {
    route(svg) { // a winding tour with stops
      svg.setAttribute("viewBox", "0 0 400 400");
      const pts = [];
      for (let i = 0; i <= 90; i++) { const t = i / 90; pts.push([40 + t * 320, 200 + Math.sin(t * Math.PI * 2.2) * 110 * (1 - t * 0.3)]); }
      pts.forEach(([x, y], i) => dot(svg, x, y, 1.6, "#161138", 0.55 + (i % 3) * 0.15));
      [0, 18, 36, 54, 72, 90].forEach((i, k) => { const [x, y] = pts[i]; dot(svg, x, y, k === 0 ? 9 : 6, "#161138"); dot(svg, x, y, k === 0 ? 16 : 12, "none").setAttribute("stroke", "#161138"); });
    },
    circuit(svg) { // a dot grid with lit traces
      svg.setAttribute("viewBox", "0 0 400 400");
      const n = 11, s = 30, o = 50;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) dot(svg, o + i * s, o + j * s, 2, "#161138", 0.3);
      const walk = [[1, 1], [1, 4], [4, 4], [4, 2], [7, 2], [7, 6], [9, 6], [9, 9], [5, 9], [5, 7], [2, 7]];
      for (let k = 0; k < walk.length - 1; k++) line(svg, o + walk[k][0] * s, o + walk[k][1] * s, o + walk[k + 1][0] * s, o + walk[k + 1][1] * s, "#161138", 2.4);
      walk.forEach(([i, j], k) => dot(svg, o + i * s, o + j * s, k % 3 === 0 ? 7 : 4.5, "#161138"));
    },
    rings(svg) { // concentric assembly of dots: many people, one circle
      svg.setAttribute("viewBox", "0 0 400 400");
      [[40, 10], [80, 20], [120, 30], [160, 40]].forEach(([r, n], k) => {
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + k * 0.2; dot(svg, 200 + Math.cos(a) * r, 200 + Math.sin(a) * r, 3.2 - k * 0.4, k % 2 ? "#04B19A" : "#F2B630", 0.95 - k * 0.12); }
      });
      dot(svg, 200, 200, 10, "#F2B630");
    },
    lab(svg) { // sparse, planned: dotted isometric frame
      svg.setAttribute("viewBox", "0 0 400 400");
      const P = (x, y, z) => [200 + (x - y) * 0.87 * 110, 210 + (x + y) * 0.5 * 110 - z * 120];
      const edges = [[[-1, -1, 0], [1, -1, 0]], [[1, -1, 0], [1, 1, 0]], [[1, 1, 0], [-1, 1, 0]], [[-1, 1, 0], [-1, -1, 0]], [[-1, -1, 1], [1, -1, 1]], [[1, -1, 1], [1, 1, 1]], [[1, 1, 1], [-1, 1, 1]], [[-1, 1, 1], [-1, -1, 1]], [[-1, -1, 0], [-1, -1, 1]], [[1, -1, 0], [1, -1, 1]], [[1, 1, 0], [1, 1, 1]], [[-1, 1, 0], [-1, 1, 1]]];
      edges.forEach(([a, b]) => { for (let i = 0; i <= 14; i++) { const t = i / 14; const [x, y] = P(lerp(a[0], b[0], t) * 0.5, lerp(a[1], b[1], t) * 0.5, lerp(a[2], b[2], t)); dot(svg, x, y, 2.2, "#4F4B6B", 0.55); } });
      dot(svg, ...P(0, 0, 0.5), 7, "#04B19A");
    },
  };
  $$(".card-art").forEach((svg) => ART[svg.dataset.art]?.(svg));

  // Footer mark: Ghana in night-coloured dots on teal
  (function footerMark() {
    const svg = $(".footer-mark"); svg.setAttribute("viewBox", "0 0 734 1000");
    sample(22).forEach(([x, y]) => { const c = dot(svg, x, y, 4.2, "#161138"); c.style.setProperty("--d", Math.round((1000 - y) * 0.9 + Math.random() * 120)); c.style.setProperty("--o", 0.85); });
    const hub = dot(svg, HUB.x, HUB.y, 13, "#F2B630"); hub.style.setProperty("--d", 1100); hub.style.setProperty("--o", 1);
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { svg.classList.add("in"); o.disconnect(); } }, { threshold: 0.25 }).observe(svg);
  })();

  /* ---------- Mobile nav ---------- */
  const menuBtn = $(".menu-btn"), mnav = $("#mobile-nav");
  $$("a", mnav).forEach((a, i) => a.style.setProperty("--d", i));
  menuBtn.addEventListener("click", () => {
    const open = menuBtn.getAttribute("aria-expanded") !== "true";
    menuBtn.setAttribute("aria-expanded", String(open)); mnav.hidden = !open;
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (open) lenis?.stop(); else lenis?.start();
  });
  $$("a", mnav).forEach((a) => a.addEventListener("click", () => { menuBtn.click(); }));

  /* ---------- Prototype type switch ---------- */
  $$(".proto-bar button").forEach((b) => b.addEventListener("click", () => {
    document.documentElement.dataset.type = b.dataset.set;
    $$(".proto-bar button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }));

  /* ---------- Smooth scroll (Lenis, as on Stillmind) ---------- */
  let lenis = null;
  function startLenis() {
    if (reduced || !window.Lenis) return;
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
    $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      const id = a.getAttribute("href"); const el = id.length > 1 && $(id);
      if (!el) return; e.preventDefault(); lenis.scrollTo(el, { offset: 0, duration: 1.4 });
    }));
  }

  /* ---------- Loop ---------- */
  let storyVisible = true;
  new IntersectionObserver(([e]) => (storyVisible = e.isIntersecting)).observe(story);
  addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  addEventListener("pointerleave", () => { mouse.x = mouse.y = -1e4; });
  addEventListener("resize", () => { resize(); });

  function frame(now) {
    lenis?.raf(now);
    if (storyVisible) draw(now);
    updateFill(); updateCards(); updateHeader(); updateSteps();
    requestAnimationFrame(frame);
  }

  /* ---------- Boot: loader → map assembles ---------- */
  function boot() {
    startLenis();
    resize();
    const root = document.documentElement;
    if (reduced || scrollY > innerHeight * 0.5) { root.classList.remove("is-intro"); armReveals(); requestAnimationFrame(frame); return; }
    const fontReady = document.fonts.load("500 48px Geist").catch(() => {});
    Promise.race([fontReady, new Promise((r) => setTimeout(r, 1200))]).then(() => {
      seedIntro();
      introStart = performance.now();
      setTimeout(() => { root.classList.remove("is-intro"); armReveals(); }, 2300);
      requestAnimationFrame(frame);
    });
  }
  if (document.readyState === "complete") boot(); else addEventListener("load", boot);
})();

/* ---------- Partners: scatter list (after 21st.dev reacthive/scatter-list) ----------
   Dealt from the centre on arrival; reshuffles as the page scrolls past (no wheel capture),
   or on a tap of the empty field. The List switch flies every name into ordered columns. */
(() => {
  const field = document.querySelector("[data-scatter]");
  if (!field) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const entries = [...field.querySelectorAll("[data-entry]")];
  const btns = [...field.querySelectorAll(".scatter-switch button")];
  let mode = "scatter", busy = false, arrived = false, lastShuffleY = 0;
  const grid = (w) => (w >= 1024 ? [4, 4] : w >= 640 ? [3, 5] : [2, 7]);
  const shuffleArr = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function deal() {
    const W = field.clientWidth, H = field.clientHeight;
    const [cols, rows] = grid(W);
    const padX = W * 0.03, top = H * (W < 640 ? 0.3 : 0.26), bottom = H * (W < 640 ? 0.1 : 0.05);
    const cw = (W - padX * 2) / cols, ch = (H - top - bottom) / rows;
    const cells = shuffleArr([...Array(cols * rows).keys()]);
    return entries.map((el, i) => {
      const c = cells[i % cells.length];
      const room = Math.max(0, cw - el.offsetWidth - 12), roomY = Math.max(0, ch - el.offsetHeight - 8);
      return [padX + (c % cols) * cw + Math.random() * room, top + Math.floor(c / cols) * ch + Math.random() * roomY];
    });
  }
  function ordered() {
    const W = field.clientWidth, H = field.clientHeight;
    const cols = W >= 1024 ? 4 : W >= 640 ? 3 : 2;
    const rows = Math.ceil(entries.length / cols);
    const padX = W * 0.03, top = H * (W < 640 ? 0.3 : 0.3);
    const cw = (W - padX * 2) / cols;
    const step = Math.max(64, (H * 0.92 - top) / rows);
    return entries.map((_, i) => [padX + (i % cols) * cw, top + Math.floor(i / cols) * step]);
  }
  function place(spots, { stagger = 15, dur = 1000 } = {}) {
    busy = true;
    entries.forEach((el, i) => {
      el.style.setProperty("--d", reduced ? 0 : i * stagger);
      el.style.setProperty("--dur", reduced ? "0s" : dur + "ms");
      if (!reduced) { el.classList.add("moving"); setTimeout(() => el.classList.remove("moving"), i * stagger + dur * 0.55); }
      el.style.transform = `translate3d(${spots[i][0].toFixed(1)}px, ${spots[i][1].toFixed(1)}px, 0)`;
    });
    setTimeout(() => (busy = false), reduced ? 0 : entries.length * stagger + dur);
  }
  function setMode(m) {
    mode = m;
    btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
  }
  function arrive() {
    arrived = true;
    const W = field.clientWidth, H = field.clientHeight;
    entries.forEach((el) => { el.style.setProperty("--dur", "0s"); el.style.transform = `translate3d(${W / 2 - el.offsetWidth / 2}px, ${H * 0.55}px, 0)`; });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      entries.forEach((el, i) => setTimeout(() => el.classList.add("shown"), reduced ? 0 : 200 + i * 70));
      place(deal(), { stagger: 70, dur: 1300 });
    }));
  }
  function shuffle() { if (busy) return; if (mode === "list") setMode("scatter"); place(deal()); }

  new IntersectionObserver(([e]) => { if (e.isIntersecting && !arrived) arrive(); }, { threshold: 0.35 }).observe(field);
  addEventListener("scroll", () => {
    if (!arrived || mode === "list" || reduced) return;
    const r = field.getBoundingClientRect();
    if (r.top > innerHeight * 0.5 || r.bottom < innerHeight * 0.5) return;
    if (Math.abs(scrollY - lastShuffleY) > 260) { lastShuffleY = scrollY; shuffle(); }
  }, { passive: true });
  field.addEventListener("click", (e) => { if (!e.target.closest("[data-entry], .scatter-switch")) shuffle(); });
  btns.forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.mode === mode) return;
    if (b.dataset.mode === "list") { setMode("list"); place(ordered(), { stagger: 35, dur: 1250 }); } else shuffle();
  }));
  new ResizeObserver(() => { if (arrived) place(mode === "list" ? ordered() : deal(), { stagger: 0, dur: 0 }); }).observe(field);
})();
