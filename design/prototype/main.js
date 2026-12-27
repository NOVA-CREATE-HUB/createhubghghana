/* CREATE Hub Ghana · prototype v6 — orbit hero, featured carousel, dot-grid Ghana map */
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const G = window.GHANA;
  const page = document.body.dataset.page || "home";
  const NS = "http://www.w3.org/2000/svg";
  const ARROW = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const BTN = (label, attrs = "", variant = "") => `<button class="btn ${variant}" type="button" ${attrs}><span class="bi" aria-hidden="true">${ARROW}</span><span class="bl">${label}</span></button>`;
  const EMAIL = "info@createhubghana.org", PHONE = "+233 59 484 9077", TEL = "+233594849077";
  const C = { night: "#161138", teal: "#04B19A", tealDeep: "#03705F", gold: "#F2B630" };

  const project = (lat, lng) => ({
    x: G.scale * (lng * Math.PI / 180) + G.tx,
    y: G.ty - G.scale * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI / 180) / 2)),
  });
  const HOME = { ...project(6.4636, -2.3194), name: "Bibiani", note: "CREATE Hub home" };
  const STOPS = [["Kumasi", 6.6885, -1.6244], ["Tamale", 9.4008, -0.8393], ["Ho", 6.6008, 0.4713], ["Accra", 5.6037, -0.187], ["Cape Coast", 5.1053, -1.2466], ["Takoradi", 4.8845, -1.7554]]
    .map(([name, a, b]) => ({ ...project(a, b), name, note: "Sample tour stop" }));
  const ROUTE = [HOME, ...STOPS, HOME];
  const outline = new Path2D(G.path);
  const probe = document.createElement("canvas").getContext("2d");
  const inGhana = (x, y) => probe.isPointInPath(outline, x, y);

  /* ---------- Shared header ---------- */
  const NAV = [["home", "index.html", "Home"], ["programmes", "programmes.html", "Programmes"], ["about", "about.html", "About"], ["partners", "partners.html", "Partners"]];
  const navLinks = NAV.map(([k, href, label]) => `<a href="${href}"${k === page ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  document.body.insertAdjacentHTML("afterbegin", `
    <a class="skip" href="#main">Skip to content</a>
    <header class="site-header">
      <div class="wrap header-row">
        <a class="brand" href="index.html"><img src="assets/logo.webp" width="219" height="320" alt="CREATE Hub Ghana, home"></a>
        <nav class="nav" aria-label="Main"><div class="nav-links">${navLinks}<span class="nav-line" aria-hidden="true"></span></div></nav>
        <button class="btn-plain header-cta" type="button" data-contact>Contact us</button>
        <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-nav">Menu</button>
      </div>
      <nav class="mobile-nav" id="mobile-nav" aria-label="Mobile" hidden>${navLinks}<button class="btn-plain" type="button" data-contact>Contact us</button></nav>
    </header>`);

  /* ---------- Shared footer ---------- */
  document.body.insertAdjacentHTML("beforeend", `
    <footer class="site-footer">
      <div class="footer-panel">
        <svg class="footer-ghana" viewBox="0 0 734 1000" aria-hidden="true"></svg>
        <div class="wrap">
          <div class="footer-cta">
            <div>
              <h2>Bring CREATE Hub to <span class="hl">your school.</span></h2>
              <p>Headteachers can book a CHSSET visit. Companies and funders can sponsor a programme.</p>
            </div>
            <div class="actions">
              ${BTN("Book a school visit", 'data-contact="school"', "btn-gold btn-on-dark")}
              ${BTN("Partner with us", 'data-contact="partner"', "btn-on-dark")}
            </div>
          </div>
          <div class="footer-grid">
            <div class="f-brand-col"><div class="f-brand"><img src="assets/logo.webp" width="219" height="320" alt="CREATE Hub Ghana"><p>Career Readiness through Education, Applications, Technology and Empowerment.</p></div></div>
            <div><h3>Explore</h3><ul><li><a href="index.html">Home</a></li><li><a href="programmes.html">Programmes</a></li><li><a href="about.html">About us</a></li><li><a href="partners.html">Partners</a></li></ul></div>
            <div><h3>Programmes</h3><ul><li><a href="programmes.html#chsset">CHSSET</a></li><li><a href="programmes.html#stemeep">STEMeep</a></li><li><a href="programmes.html#rau-pam">RAU-PAM</a></li><li><a href="programmes.html#create-labs">CREATE Labs</a></li></ul></div>
            <div><h3>Contact</h3><ul><li><a href="mailto:${EMAIL}">${EMAIL}</a></li><li><a href="tel:${TEL}">${PHONE}</a></li><li>Dk Koranye Avenue<br>Bibiani, Western North</li></ul></div>
          </div>
          <div class="footer-base"><span>© 2026 CREATE Hub Ghana</span><button type="button" data-contact>Send us a message</button></div>
        </div>
      </div>
    </footer>`);

  /* ---------- Contact dialog ---------- */
  const ICON = {
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z"/><circle cx="12" cy="9" r="2.5"/></svg>',
    x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13"/></svg>',
  };
  const TOPICS = [["school", "Book a school visit"], ["partner", "Partner or sponsor"], ["join", "Join a programme"], ["other", "Something else"]];
  document.body.insertAdjacentHTML("beforeend", `
    <div class="contact-layer" hidden>
      <div class="contact-backdrop" data-close></div>
      <div class="contact-panel" role="dialog" aria-modal="true" aria-labelledby="contact-title">
        <div class="contact-skin" aria-hidden="true"></div>
        <div class="contact-side">
          <h2 id="contact-title">Talk to us</h2>
          <p class="contact-intro">Tell us what you need and we'll reply by email.</p>
          <ul>
            <li>${ICON.mail}<a href="mailto:${EMAIL}">${EMAIL}</a></li>
            <li>${ICON.phone}<a href="tel:${TEL}">${PHONE}</a></li>
            <li class="addr">${ICON.pin}<span>Dk Koranye Avenue, Bibiani</span></li>
          </ul>
        </div>
        <div class="contact-main">
          <form class="contact-form" novalidate>
            <fieldset class="topics" aria-describedby="err-topic"><legend>What's it about?</legend><div class="topic-row">
              ${TOPICS.map(([v, l]) => `<label class="topic"><input type="radio" name="topic" value="${v}"><span>${l}</span></label>`).join("")}
            </div><span class="err" id="err-topic"></span></fieldset>
            <div class="field-row">
              <label class="field">Your name<input name="name" autocomplete="name" required aria-describedby="err-name"><span class="err" id="err-name"></span></label>
              <label class="field">Email<input name="email" type="email" autocomplete="email" required aria-describedby="err-email"><span class="err" id="err-email"></span></label>
            </div>
            <div class="field-row">
              <label class="field"><span>School or organisation <span class="opt">(optional)</span></span><input name="org" autocomplete="organization"></label>
              <label class="field school-only"><span>Town or region <span class="opt">(optional)</span></span><input name="region" autocomplete="address-level2"></label>
            </div>
            <label class="field">Message<textarea name="message" rows="4" required aria-describedby="err-message"></textarea><span class="err" id="err-message"></span></label>
            <div class="form-foot">
              <button class="btn" type="submit"><span class="bi" aria-hidden="true">${ARROW}</span><span class="bl">Send message</span></button>
            </div>
          </form>
          <div class="contact-done" hidden role="status">
            <svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27" fill="#04B19A" opacity=".14"/><path d="M18 29l7 7 13-15" fill="none" stroke="#03705F" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <h3>Thanks, <span data-name></span>.</h3>
            <p>Your message is with the team. They'll reply to <b data-email></b>.</p>
            <button class="btn-ghost" type="button" data-close>Close</button>
          </div>
        </div>
        <button class="contact-close" type="button" data-close aria-label="Close">${ICON.x}</button>
      </div>
    </div>`);

  /* ---------- Header: scrolled state, sliding indicator, mobile menu ---------- */
  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  const navBox = document.querySelector(".nav-links");
  const line = navBox.querySelector(".nav-line");
  const links = [...navBox.querySelectorAll("a")];
  const current = navBox.querySelector('[aria-current="page"]');
  function moveLine(a, instant) {
    if (!a) { line.style.width = "0"; return; }
    if (instant) line.style.transition = "none";
    line.style.left = a.offsetLeft + 14 + "px"; line.style.width = a.offsetWidth - 28 + "px";
    line.classList.toggle("hovering", a !== current);
    if (instant) { void line.offsetWidth; line.style.transition = ""; }
  }
  links.forEach((a) => { a.addEventListener("pointerenter", () => moveLine(a)); a.addEventListener("focus", () => moveLine(a)); });
  navBox.addEventListener("pointerleave", () => moveLine(current));
  navBox.addEventListener("focusout", (e) => { if (!navBox.contains(e.relatedTarget)) moveLine(current); });
  const placeLine = () => moveLine(current, true);
  placeLine(); addEventListener("resize", placeLine);
  if (document.fonts) document.fonts.ready.then(placeLine);

  const menuBtn = document.querySelector(".menu-btn"), mobileNav = document.getElementById("mobile-nav");
  const setMenu = (open, refocus) => {
    if (mobileNav.hidden === !open) return;
    mobileNav.hidden = !open; menuBtn.setAttribute("aria-expanded", String(open)); menuBtn.textContent = open ? "Close" : "Menu";
    if (!open && refocus) menuBtn.focus();
  };
  menuBtn.addEventListener("click", () => setMenu(mobileNav.hidden));

  /* ---------- Contact morph ---------- */
  const layer = document.querySelector(".contact-layer");
  const panel = layer.querySelector(".contact-panel");
  const skin = layer.querySelector(".contact-skin");
  const backdrop = layer.querySelector(".contact-backdrop");
  const form = layer.querySelector(".contact-form");
  const done = layer.querySelector(".contact-done");
  const syncTopic = () => form.classList.toggle("is-school", form.elements.topic.value === "school");
  form.addEventListener("change", syncTopic);
  let trigger = null;
  const EASE = "cubic-bezier(.22,1,.36,1)";
  const visibleEl = (el) => el && el.offsetParent !== null;
  function fromRect(el) {
    const to = panel.getBoundingClientRect(), from = el.getBoundingClientRect();
    return [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`, borderRadius: "999px" }, { transform: "none", borderRadius: getComputedStyle(panel).borderRadius }];
  }
  function openContact(el, topic) {
    const fromMenu = mobileNav.contains(el);
    trigger = fromMenu ? menuBtn : el;
    setMenu(false);
    form.reset(); form.hidden = false; done.hidden = true;
    form.querySelectorAll("[aria-invalid]").forEach((n) => n.removeAttribute("aria-invalid"));
    form.querySelectorAll(".err").forEach((n) => (n.textContent = ""));
    if (topic) form.querySelector(`input[name=topic][value="${topic}"]`).checked = true; // header "Contact us" leaves the choice to the visitor
    syncTopic();
    layer.hidden = false; document.body.classList.add("locked");
    if (!reduced && visibleEl(el)) {
      const bi = el.querySelector(".bi"); skin.style.background = bi ? getComputedStyle(bi).backgroundColor : getComputedStyle(el).backgroundColor;
      panel.animate(fromRect(el), { duration: 560, easing: EASE });
      skin.animate([{ opacity: 1 }, { opacity: 1, offset: .35 }, { opacity: 0 }], { duration: 560, easing: "ease-out" });
      backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
    }
    setTimeout(() => form.elements.name.focus({ preventScroll: true }), reduced ? 0 : 420);
  }
  function closeContact() {
    if (layer.hidden) return;
    const finish = () => { layer.hidden = true; document.body.classList.remove("locked"); (visibleEl(trigger) ? trigger : menuBtn).focus({ preventScroll: true }); };
    if (reduced || !visibleEl(trigger)) return finish();
    const [a, b] = fromRect(trigger);
    panel.animate([b, a], { duration: 420, easing: EASE });
    skin.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-in" });
    backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420 }).onfinish = finish;
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-contact]");
    if (t) { e.preventDefault(); openContact(t, t.dataset.contact); return; }
    if (e.target.closest("[data-close]") && !layer.hidden) closeContact();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (!layer.hidden) closeContact(); else setMenu(false, true); }
    if (e.key === "Tab" && !layer.hidden) {
      const f = [...panel.querySelectorAll("a[href], button, input, textarea")].filter((n) => !n.closest("[hidden]") && n.offsetParent !== null && !(n.type === "radio" && !n.checked));
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const checks = [["name", (v) => v.trim() ? "" : "Enter your name."], ["email", (v) => /^\S+@\S+\.\S+$/.test(v) ? "" : "Enter an email address like name@school.edu.gh."], ["message", (v) => v.trim().length >= 10 ? "" : "Write a short message (at least 10 characters)."]];
    let firstBad = null;
    const topicMsg = form.elements.topic.value ? "" : "Choose what your message is about.";
    document.getElementById("err-topic").textContent = topicMsg;
    if (topicMsg) firstBad = form.querySelector("input[name=topic]");
    for (const [n, test] of checks) {
      const el = form.elements[n], msg = test(el.value);
      el.setAttribute("aria-invalid", msg ? "true" : "false");
      document.getElementById("err-" + n).textContent = msg;
      if (msg && !firstBad) firstBad = el;
    }
    if (firstBad) { firstBad.focus(); return; }
    done.querySelector("[data-name]").textContent = form.elements.name.value.trim().split(/\s+/)[0];
    done.querySelector("[data-email]").textContent = form.elements.email.value.trim();
    form.hidden = true; done.hidden = false; done.querySelector("button").focus();
  });

  /* ---------- Reveal (one-off fade) ---------- */
  const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => {
    const sib = el.parentElement ? [...el.parentElement.children].filter((c) => c.classList.contains("reveal")) : [];
    if (sib.length > 1) el.style.transitionDelay = Math.min(sib.indexOf(el), 5) * 60 + "ms";
    io.observe(el);
  });

  /* ---------- Card spotlight ---------- */
  document.querySelectorAll(".card").forEach((c) => c.addEventListener("pointermove", (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", e.clientX - r.left + "px"); c.style.setProperty("--my", e.clientY - r.top + "px");
  }));

  /* =====================================================================
     Dot-grid illustration system: every visual uses the same 16px grid,
     night ink, teal and gold nodes. On hover, lit dots replay once.
     ===================================================================== */
  const VW = 320, VH = 200, GS = 16;
  const el = (tag, a) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); return n; };
  const dot = (g, x, y, r, fill, op = 1, delay) => {
    const c = el("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r, fill, opacity: op });
    if (delay != null) { c.classList.add("lit"); c.style.setProperty("--d", Math.round(delay) + "ms"); }
    g.appendChild(c); return c;
  };
  function grid(svg, op = 0.14, skip) {
    const g = el("g", {});
    for (let y = 8; y < VH; y += GS) for (let x = 8; x < VW; x += GS) if (!skip || !skip(x, y)) dot(g, x, y, 1.3, C.night, op);
    svg.appendChild(g);
  }
  const segDist = (px, py, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l));
    return [Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy)), t];
  };
  function along(points, x, y, tol) { // distance to polyline and progress (0..1)
    let best = [Infinity, 0], acc = 0, total = 0;
    const lens = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
    total = lens.reduce((s, v) => s + v, 0);
    points.slice(1).forEach((b, i) => {
      const [d, t] = segDist(x, y, points[i], b);
      if (d < best[0]) best = [d, (acc + t * lens[i]) / total];
      acc += lens[i];
    });
    return best[0] <= tol ? best[1] : null;
  }
  const fit = (pts, pad) => {
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const s = Math.min((VW - pad * 2) / (maxX - minX), (VH - pad * 2) / (maxY - minY));
    const ox = (VW - (maxX - minX) * s) / 2, oy = (VH - (maxY - minY) * s) / 2;
    return (p) => ({ ...p, x: ox + (p.x - minX) * s, y: oy + (p.y - minY) * s });
  };
  const label = (svg, x, y, text, anchor = "start") => {
    const t = el("text", { x, y, "text-anchor": anchor, class: "v-text" }); t.textContent = text; svg.appendChild(t);
  };

  const VISUALS = {
    chsset(svg) { // the tour route itself: evenly spaced dots, stops as nodes
      const f = fit(ROUTE, 16), pts = ROUTE.map(f);
      grid(svg, 0.12);
      const g = el("g", {});
      const lens = pts.slice(1).map((b, i) => Math.hypot(b.x - pts[i].x, b.y - pts[i].y));
      const total = lens.reduce((s, v) => s + v, 0);
      let acc = 0;
      pts.slice(1).forEach((b, i) => {
        const a = pts[i], n = Math.max(1, Math.round(lens[i] / 9));
        for (let k = 1; k < n; k++) dot(g, a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, 1.9, C.gold, 0.85, ((acc + lens[i] * k / n) / total) * 1100);
        acc += lens[i];
      });
      svg.appendChild(g);
      let run = 0;
      pts.slice(1, -1).forEach((p, i) => { run += lens[i]; dot(svg, p.x, p.y, 7, "#fff"); dot(svg, p.x, p.y, 4.8, C.gold, 1, (run / total) * 1100); });
      dot(svg, pts[0].x, pts[0].y, 9.5, "#fff"); dot(svg, pts[0].x, pts[0].y, 6.5, C.teal, 1, 0);
      label(svg, pts[0].x - 13, pts[0].y + 4, "Bibiani", "end");
    },
    stemeep(svg) { // turtle-style robot path snapping across the grid
      const moves = [[2, 9], [6, 9], [6, 6], [10, 6], [10, 8], [14, 8], [14, 3], [17, 3]];
      const pts = moves.map(([i, j]) => ({ x: 8 + i * GS, y: 8 + j * GS }));
      grid(svg, 0.12);
      svg.appendChild(el("polyline", { points: pts.map((p) => `${p.x},${p.y}`).join(" "), fill: "none", stroke: C.night, "stroke-opacity": ".22", "stroke-width": "1.2" }));
      const g = el("g", {}); let step = 0;
      pts.slice(1).forEach((b, i) => {
        const a = pts[i], n = Math.round(Math.hypot(b.x - a.x, b.y - a.y) / GS);
        for (let k = 0; k <= n; k++) dot(g, a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, k === 0 && i > 0 ? 3.6 : 2.4, C.teal, 0.95, (step + k) * 45);
        step += n;
      });
      svg.appendChild(g);
      dot(svg, pts[0].x, pts[0].y, 5, C.gold);
      const end = pts[pts.length - 1];
      const bot = el("g", { class: "lit", style: `--d:${step * 45}ms` });
      bot.appendChild(el("rect", { x: end.x - 11, y: end.y - 11, width: 22, height: 22, rx: 6, fill: C.night }));
      bot.appendChild(el("circle", { cx: end.x - 4, cy: end.y - 1, r: 2.4, fill: "#5FE3CF" }));
      bot.appendChild(el("circle", { cx: end.x + 4, cy: end.y - 1, r: 2.4, fill: "#5FE3CF" }));
      bot.appendChild(el("rect", { x: end.x - 1, y: end.y - 17, width: 2, height: 6, fill: C.night }));
      svg.appendChild(bot);
    },
    raupam(svg) { // dotted Africa, Ghana linking out to the continent
      const AF = [[20, 8], [30, 3], [48, 2], [58, 8], [75, 6], [80, 10], [86, 26], [100, 38], [92, 48], [84, 58], [82, 70], [78, 80], [70, 92], [55, 99], [48, 92], [44, 80], [42, 66], [40, 54], [44, 48], [36, 44], [24, 42], [12, 32], [8, 24], [14, 14]];
      const S = 1.78, ox = VW / 2 - 50 * S, oy = 6;
      const P = new Path2D(); AF.forEach(([x, y], i) => (i ? P.lineTo : P.moveTo).call(P, ox + x * S, oy + y * S)); P.closePath();
      const inAf = (x, y) => probe.isPointInPath(P, x, y);
      grid(svg, 0.1, inAf);
      const g = el("g", {});
      for (let y = 4; y < VH; y += 8) for (let x = 4; x < VW; x += 8) if (inAf(x, y)) dot(g, x, y, 1.6, C.night, 0.32);
      svg.appendChild(g);
      const gh = { x: ox + 33 * S, y: oy + 41 * S };
      const hubs = [[10, 28], [76, 12], [88, 56], [60, 90], [44, 70]].map(([x, y]) => ({ x: ox + x * S, y: oy + y * S }));
      hubs.forEach((h, i) => {
        const mx = (gh.x + h.x) / 2, my = (gh.y + h.y) / 2 - 22;
        const p = el("path", { d: `M${gh.x},${gh.y} Q${mx},${my} ${h.x},${h.y}`, fill: "none", stroke: C.tealDeep, "stroke-width": "1.6", "stroke-linecap": "round", pathLength: "1", class: "draw", style: `--d:${i * 120}ms` });
        svg.appendChild(p);
        dot(svg, h.x, h.y, 4, C.gold, 1, 500 + i * 120);
      });
      dot(svg, gh.x, gh.y, 8, "#fff"); dot(svg, gh.x, gh.y, 5.5, C.teal, 1, 0);
      label(svg, gh.x - 6, gh.y + 19, "Ghana", "end");
    },
    invest(svg) { // columns of dots rising to a gold cedi node
      grid(svg, 0.12);
      const heights = [2, 3, 3, 5, 6, 8, 10];
      const g = el("g", {});
      heights.forEach((h, c) => {
        const x = 8 + (3 + c * 2) * GS;
        for (let k = 0; k < h; k++) dot(g, x, 8 + (11 - k) * GS, 3, c === heights.length - 1 ? C.tealDeep : C.night, c === heights.length - 1 ? 1 : 0.55, c * 90 + k * 40);
      });
      svg.appendChild(g);
      const top = { x: 8 + 15 * GS, y: 8 + (11 - 10) * GS - 6 };
      const coin = el("g", { class: "lit", style: "--d:900ms" });
      coin.appendChild(el("circle", { cx: top.x + 30, cy: top.y + 2, r: 14, fill: C.gold }));
      const t = el("text", { x: top.x + 30, y: top.y + 7.5, "text-anchor": "middle", class: "v-coin" }); t.textContent = "₵";
      coin.appendChild(t); svg.appendChild(coin);
    },
    labs(svg) { // planned network: dashed nodes clustered around Bibiani
      grid(svg, 0.12);
      const c = { x: 8 + 10 * GS, y: 8 + 6 * GS };
      const nodes = [[6, 3], [14, 3], [4, 7], [16, 8], [8, 10], [13, 10], [10, 2]].map(([i, j]) => ({ x: 8 + i * GS, y: 8 + j * GS }));
      nodes.forEach((n, i) => {
        svg.appendChild(el("line", { x1: c.x, y1: c.y, x2: n.x, y2: n.y, stroke: C.night, "stroke-opacity": ".3", "stroke-width": "1.2", "stroke-dasharray": "3 4" }));
      });
      [[0, 6], [1, 3], [2, 4], [4, 5]].forEach(([a, b]) => svg.appendChild(el("line", { x1: nodes[a].x, y1: nodes[a].y, x2: nodes[b].x, y2: nodes[b].y, stroke: C.night, "stroke-opacity": ".18", "stroke-width": "1", "stroke-dasharray": "3 4" })));
      nodes.forEach((n, i) => {
        svg.appendChild(el("circle", { cx: n.x, cy: n.y, r: 8, fill: "#fff", stroke: C.night, "stroke-opacity": ".45", "stroke-width": "1.3", "stroke-dasharray": "2.5 2.5" }));
        dot(svg, n.x, n.y, 3, i % 3 === 0 ? C.gold : C.teal, 0.9, 200 + i * 110);
      });
      dot(svg, c.x, c.y, 13, "#fff"); dot(svg, c.x, c.y, 9, C.night, 1, 0);
      dot(svg, c.x, c.y, 3.5, "#5FE3CF");
    },
  };
  document.querySelectorAll("[data-visual]").forEach((svg) => {
    svg.setAttribute("viewBox", `0 0 ${VW} ${VH}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    VISUALS[svg.dataset.visual]?.(svg);
  });
  // replay once on hover/focus of the owning card or accordion
  document.querySelectorAll(".card, .prog").forEach((host) => {
    const v = host.querySelector(".dot-visual");
    if (!v || reduced) return;
    const replay = () => { v.classList.remove("replay"); void v.getBoundingClientRect(); v.classList.add("replay"); };
    host.addEventListener("pointerenter", replay);
    host.addEventListener("focusin", replay);
  });

  /* ---------- Ghana dot SVGs: footer + about crop ---------- */
  function ghanaDots(svg, { step, r, color, south, opacity, box = [0, 0, 734, 1000] }) {
    svg.setAttribute("viewBox", box.join(" "));
    let s = "";
    for (let y = step / 2; y < 1000; y += step) for (let x = step / 2; x < 734; x += step) {
      if (x < box[0] || x > box[0] + box[2] || y < box[1] || y > box[1] + box[3] || !inGhana(x, y)) continue;
      const lower = y > 560;
      s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${lower && south ? south : color}" opacity="${opacity}"/>`;
    }
    svg.insertAdjacentHTML("afterbegin", s);
  }
  const fg = document.querySelector(".footer-ghana");
  if (fg) ghanaDots(fg, { step: 30, r: 5.5, color: "#FFFFFF", south: C.teal, opacity: 0.16 });
  const about = document.querySelector("[data-ghana-crop]");
  if (about) {
    ghanaDots(about, { step: 14, r: 3.2, color: C.night, opacity: 0.28, box: [40, 560, 320, 300] });
    about.insertAdjacentHTML("beforeend", `<circle cx="${HOME.x}" cy="${HOME.y}" r="40" fill="${C.teal}" opacity=".14"/><circle cx="${HOME.x}" cy="${HOME.y}" r="13" fill="#fff"/><circle cx="${HOME.x}" cy="${HOME.y}" r="9" fill="${C.teal}"/><text x="${HOME.x + 22}" y="${HOME.y + 7}" class="crop-label">Bibiani</text><text x="${HOME.x + 22}" y="${HOME.y + 27}" class="crop-sub">Western North</text>`);
  }

  /* ---------- Home: full Ghana map with Bibiani + sample tour stops ---------- */
  const gmap = document.querySelector("[data-ghana-full]");
  if (gmap) {
    ghanaDots(gmap, { step: 18, r: 4.2, color: C.night, south: C.teal, opacity: 0.22 });
    const pts = ROUTE.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    gmap.insertAdjacentHTML("beforeend", `<polyline points="${pts}" fill="none" stroke="${C.gold}" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>` +
      STOPS.map((s) => `<circle cx="${s.x}" cy="${s.y}" r="9" fill="${C.night}"/><circle cx="${s.x}" cy="${s.y}" r="5.5" fill="${C.gold}"/>`).join("") +
      `<circle cx="${HOME.x}" cy="${HOME.y}" r="34" fill="${C.teal}" opacity=".18"/><circle cx="${HOME.x}" cy="${HOME.y}" r="13" fill="${C.night}"/><circle cx="${HOME.x}" cy="${HOME.y}" r="8" fill="#5FE3CF"/>` +
      `<text x="${HOME.x - 26}" y="${HOME.y + 2}" text-anchor="end" class="map-label" style="font-size:30px">Bibiani</text><text x="${HOME.x - 26}" y="${HOME.y + 30}" text-anchor="end" class="map-sub" style="font-size:22px">Head office</text>`);
  }

  /* ---------- Featured programmes: manual carousel (no autoplay) ---------- */
  const fs = document.querySelector(".featured");
  if (fs) {
    const slides = [...fs.querySelectorAll(".fs-slide")], n = slides.length;
    const count = fs.querySelector("[data-fs-i]"), bar = fs.querySelector(".fs-progress span");
    let i = 0;
    const go = (to) => {
      i = (to + n) % n;
      slides.forEach((s, k) => { s.hidden = k !== i; s.classList.toggle("is-on", k === i); });
      count.textContent = String(i + 1).padStart(2, "0");
      bar.style.width = ((i + 1) / n) * 100 + "%";
    };
    fs.querySelectorAll("[data-fs]").forEach((b) => b.addEventListener("click", () => go(i + Number(b.dataset.fs))));
    fs.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") go(i + 1); if (e.key === "ArrowLeft") go(i - 1); });
    let x0 = null;
    fs.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") x0 = e.clientX; });
    fs.addEventListener("pointerup", (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) go(i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
    go(0);
  }

  /* ---------- Hero orbit: programme cards circle the student's head (CSS 3D, one slow turn per 48 s) ---------- */
  const oh = document.querySelector(".oh");
  if (!oh) return;
  const box = oh.querySelector(".oh-box"), stage = oh.querySelector(".oh-stage"), spin = oh.querySelector(".oh-spin");
  const IC = {
    bus: '<path d="M4 5h16v10H4zM4 11h16M7 18v2M17 18v2M4 15v3h16v-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    chip: '<path d="M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    globe: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    chart: '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 15h9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  };
  const PANELS = [
    { t: "CHSSET", s: "Summit &amp; exhibition tour", i: "bus", c: "" },
    { img: "classroom-laptop-sm" },
    { t: "STEMeep", s: "Robotics and coding", i: "chip", c: "g" },
    { img: "labs-drone-sm" },
    { t: "RAU-PAM", s: "Pan-African leadership", i: "globe", c: "n" },
    { t: "Investment Tour", s: "Money and enterprise", i: "chart", c: "g" },
    { img: "raupam-students-sm" },
    { t: "CREATE Labs", s: "Planned innovation labs", i: "flask", c: "" },
  ];
  const R = 268, DY = [-6, 22, -26, 10, -14, 26, -22, 4];
  spin.innerHTML = PANELS.map((p, k) => {
    const a = (360 / PANELS.length) * k;
    const front = p.img
      ? `<div class="f ph"><img src="assets/photos/${p.img}.webp" alt=""></div>`
      : `<div class="f"><span class="ic ${p.c}"><svg viewBox="0 0 24 24">${IC[p.i]}</svg></span><span><b>${p.t}</b><small>${p.s}</small></span></div>`;
    return `<div class="oh-p" style="transform:rotateY(${a}deg) translateZ(${R}px) translateY(${DY[k]}px)">${front}<div class="b"></div></div>`;
  }).join("");
  const fitStage = () => {
    const w = box.clientWidth;
    stage.style.setProperty("--s", (w / 760).toFixed(4));
  };
  new ResizeObserver(fitStage).observe(box); fitStage();
  // WCAG 2.2.2: the ring turns for longer than 5 s, so it gets a pause toggle
  if (!reduced) {
    box.insertAdjacentHTML("beforeend", `<button class="motion-toggle" type="button" aria-pressed="false"><span class="sr-only">Pause hero animation</span><svg class="i-pause" viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="3" width="2.6" height="10" rx="1"/><rect x="9.4" y="3" width="2.6" height="10" rx="1"/></svg><svg class="i-play" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.4-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5Z"/></svg></button>`);
    const tg = box.querySelector(".motion-toggle");
    tg.addEventListener("click", () => { const p = !oh.classList.contains("paused"); oh.classList.toggle("paused", p); tg.setAttribute("aria-pressed", String(p)); tg.querySelector(".sr-only").textContent = p ? "Play hero animation" : "Pause hero animation"; });
    // stop the ring while the hero is off screen
    new IntersectionObserver(([en]) => oh.classList.toggle("offscreen", !en.isIntersecting)).observe(oh);
  }
})();


/* ---------- Programmes accordion (programmes page) ---------- */
(() => {
  const items = [...document.querySelectorAll(".prog")];
  if (!items.length) return;
  const set = (it, open) => {
    it.classList.toggle("open", open);
    it.querySelector(".prog-btn").setAttribute("aria-expanded", String(open));
    it.querySelector(".prog-body").inert = !open;
  };
  items.forEach((it) => it.querySelector(".prog-btn").addEventListener("click", () => set(it, !it.classList.contains("open"))));
  const fromHash = () => {
    const target = location.hash && document.getElementById(location.hash.slice(1));
    const match = target && target.classList.contains("prog") ? target : items[0];
    items.forEach((it) => set(it, it === match));
    if (target && match === target) requestAnimationFrame(() => target.scrollIntoView({ block: "start" }));
  };
  fromHash(); addEventListener("hashchange", fromHash);
})();
