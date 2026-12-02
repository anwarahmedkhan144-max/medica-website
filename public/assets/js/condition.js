/* Condition pages: sticky "on this page" bar with scroll-spy, and the interactive anatomy figure.
   Load after site.js on pages that use assets/css/condition.css. */
(() => {
  "use strict";
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- on this page ---------- */
  const toc = document.querySelector(".cd-toc");
  if (toc) {
    const links = $$("a[href^='#']", toc);
    const secs = links.map((a) => document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
    const setActive = (id) => links.forEach((a) => {
      const on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("is-active", on);
      if (on) {
        const bar = a.parentElement;
        if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: a.offsetLeft - 24, behavior: "smooth" });
      }
    });
    // the active link is the last section whose top has passed the line just under the sticky bar
    let current = null;
    const spy = () => {
      const line = toc.getBoundingClientRect().bottom + 40;
      let id = null;
      secs.forEach((s) => { if (s.getBoundingClientRect().top <= line) id = s.id; });
      if (id !== current) { current = id; setActive(id); }
    };
    addEventListener("scroll", spy, { passive: true }); // only a handful of sections, so checking on every scroll is cheap
    addEventListener("resize", spy);
    spy();
  }

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- hero: 3D knee tilts towards the pointer ---------- */
  $$("[data-tilt]").forEach((el) => {
    const stage = el.querySelector(".cd-knee3d__stage");
    const area = el.closest("section") || el;
    if (!stage || reduced || !matchMedia("(hover: hover)").matches) return;
    area.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / r.width, y = (e.clientY - (r.top + r.height / 2)) / r.height;
      stage.style.setProperty("--ry", (-14 + x * 26).toFixed(1) + "deg");
      stage.style.setProperty("--rx", (6 - y * 16).toFixed(1) + "deg");
    });
    area.addEventListener("pointerleave", () => { stage.style.removeProperty("--ry"); stage.style.removeProperty("--rx"); });
  });

  /* ---------- anatomy figure: real photo turns into an X-ray as it scrolls up the screen ---------- */
  $$("[data-xray]").forEach((fig) => {
    const update = () => {
      let p = 1;
      if (!fig.classList.contains("has-focus")) { // a selected part always shows the inside view
        const r = fig.getBoundingClientRect(), vh = innerHeight || 1;
        p = (vh * 0.85 - r.top) / (r.height * 0.75); // starts when the top enters, complete before the bottom is reached
      }
      p = Math.max(0, Math.min(1, p));
      fig.style.setProperty("--p", p.toFixed(3));
      fig.classList.toggle("is-ray", p > 0.5);
    };
    fig._xray = update;
    if (reduced) { fig.style.setProperty("--p", "1"); fig.classList.add("is-ray"); return; }
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
  });

  /* ---------- treatment flow: steps light up one after another; hovering a step jumps to it ---------- */
  $$("[data-flow]").forEach((flow) => {
    const steps = $$(".cd-flow__step", flow);
    let k = 0, timer = null, visible = false, paused = false;
    const set = (i) => {
      k = i; flow.style.setProperty("--k", i);
      steps.forEach((s, j) => { s.classList.toggle("is-active", j === i); s.classList.toggle("is-done", j < i); });
    };
    const start = () => { stop(); if (!reduced && visible && !paused) timer = setInterval(() => set((k + 1) % steps.length), 2600); };
    const stop = () => { clearInterval(timer); timer = null; };
    steps.forEach((s, i) => {
      s.addEventListener("mouseenter", () => { paused = true; stop(); set(i); });
      s.addEventListener("mouseleave", () => { paused = false; start(); });
    });
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; visible ? start() : stop(); }, { threshold: .35 }).observe(flow);
    set(0);
  });

  /* ---------- R.I.C.E. cards: hovered / focused / tapped card becomes active (shows its photo); first is active by default ---------- */
  $$("[data-rice]").forEach((root) => {
    const cards = $$("article", root);
    const set = (c) => cards.forEach((x) => x.classList.toggle("is-active", x === c));
    cards.forEach((c) => {
      c.addEventListener("mouseenter", () => set(c));
      c.addEventListener("focus", () => set(c));
      c.addEventListener("click", () => set(c));
    });
    if (!cards.some((c) => c.classList.contains("is-active")) && cards[0]) set(cards[0]);
  });

  /* ---------- page-specific FAQ accordion ([data-cd-faq]: questions written in the page HTML) ---------- */
  $$("[data-cd-faq]").forEach((root) => {
    const items = $$(".acc__item", root);
    const toggle = (it, open) => { it.classList.toggle("is-open", open); const q = it.querySelector(".acc__q"); if (q) q.setAttribute("aria-expanded", open); };
    root.addEventListener("click", (e) => { const q = e.target.closest(".acc__q"); if (q) toggle(q.parentElement, !q.parentElement.classList.contains("is-open")); });
    if (items[0]) toggle(items[0], true);
  });

  /* ---------- "Bends and straightens": lazy 3D (real leg + bones). The photo stays if 3D can't run. ---------- */
  $$("[data-bend3d], [data-wear3d]").forEach((el) => {
    const nav = navigator, conn = nav.connection || {};
    const low = conn.saveData || /2g/.test(conn.effectiveType || "") || (nav.deviceMemory && nav.deviceMemory < 3) || (nav.hardwareConcurrency && nav.hardwareConcurrency < 4);
    const gl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })();
    if (low || !gl || !("IntersectionObserver" in window)) return;
    const load = () => import(new URL(el.getAttribute("data-module"), document.baseURI).href)
      .then((m) => m.mount(el))
      .catch((err) => { if (window.console) console.warn("[knee-bend] 3D unavailable, keeping the photo:", err); });
    const io = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      (window.requestIdleCallback || ((f) => setTimeout(f, 150)))(load, { timeout: 2000 });
    }, { rootMargin: "400px 0px" });
    const arm = () => io.observe(el);
    if (document.readyState === "complete") arm(); else addEventListener("load", arm, { once: true });
  });

  /* ---------- "Bends and straightens" gauge ([data-kneegauge]): the lower leg swings 0° → 135° and back around the
     knee at (250,150); the arc, degree readout and activity list follow. Reduced motion: holds still at 110°. ---------- */
  $$("[data-kneegauge]").forEach((el) => {
    const shin = el.querySelector(".cd-gauge__shin"), arc = el.querySelector(".cd-gauge__arc"), dot = el.querySelector(".cd-gauge__dot");
    const glow = el.querySelector(".cd-gauge__glow"), deg = el.querySelector("[data-deg]"), acts = $$("[data-at]", el);
    const K = [250, 150], R = 92;
    // phones: the readout sits above the drawing, so crop away the space kept free for it and centre the leg
    const svg = el.querySelector("svg"), narrow = matchMedia("(max-width: 560px)");
    const fit = () => svg.setAttribute("viewBox", narrow.matches ? "135 0 280 340" : "0 0 420 340");
    fit(); narrow.addEventListener ? narrow.addEventListener("change", fit) : narrow.addListener(fit);
    const set = (a) => {
      const r = a * Math.PI / 180, x = (K[0] + R * Math.sin(r)).toFixed(2), y = (K[1] + R * Math.cos(r)).toFixed(2);
      shin.setAttribute("transform", "rotate(" + (-a).toFixed(2) + " " + K[0] + " " + K[1] + ")");
      arc.setAttribute("d", a < .5 ? "M250 242" : "M250 242 A" + R + " " + R + " 0 0 0 " + x + " " + y);
      dot.setAttribute("cx", x); dot.setAttribute("cy", y);
      glow.style.opacity = (.35 + .65 * a / 135).toFixed(2);
      deg.textContent = Math.round(a);
      acts.forEach((li) => li.classList.toggle("is-on", a >= +li.dataset.at - 1));
      el._deg = a;   // the 3D leg (knee-gauge-3d.js) bends to this angle
    };
    // real 3D leg (glass skin, CT bones, muscles) in place of the drawing, loaded when the card comes near;
    // the drawing stays if WebGL is missing or the module fails
    if (el.getAttribute("data-module") && "IntersectionObserver" in window) {
      const gl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })();
      if (gl) {
        const io3 = new IntersectionObserver((es) => {
          if (!es[0].isIntersecting) return; io3.disconnect();
          import(new URL(el.getAttribute("data-module"), document.baseURI).href).then((m) => m.mount(el))
            .catch((err) => { if (window.console) console.warn("[gauge-3d] keeping the drawing:", err); });
        }, { rootMargin: "500px 0px" });
        io3.observe(el);
      }
    }
    if (reduced) { set(110); return; }
    // one cycle: rest straight, bend to 135°, hold, straighten (smooth ease in-out)
    const T = [0.7, 2.6, 0.9, 2.4], total = T.reduce((s, v) => s + v, 0);
    const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const at = (t) => { t %= total; if (t < T[0]) return 0; t -= T[0]; if (t < T[1]) return 135 * ease(t / T[1]); t -= T[1]; if (t < T[2]) return 135; t -= T[2]; return 135 * (1 - ease(t / T[3])); };
    let raf = 0, t0 = 0, run = false;
    const tick = (now) => { if (!t0) t0 = now; set(at((now - t0) / 1000)); raf = run ? requestAnimationFrame(tick) : 0; };
    set(0);
    new IntersectionObserver((es) => { run = es[0].isIntersecting; if (run && !raf) raf = requestAnimationFrame(tick); }, { threshold: .15 }).observe(el);
  });

  /* ---------- modern pages: glass-body 3D ([data-glass3d], assets/js/glass-knee-3d.js). The images stay if 3D can't run,
     on low-power / data-saver devices, or with reduced motion. ---------- */
  $$("[data-glass3d]").forEach((el) => {
    const nav = navigator, conn = nav.connection || {};
    const low = conn.saveData || /2g/.test(conn.effectiveType || "") || (nav.deviceMemory && nav.deviceMemory < 3) || (nav.hardwareConcurrency && nav.hardwareConcurrency < 4);
    const gl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })();
    const off = () => el.classList.add("glass-off");   // show the still images instead
    if (reduced || low || !gl) { off(); return; }
    const load = () => import(new URL(el.getAttribute("data-module"), document.baseURI).href)
      .then((m) => m.mount(el))
      .catch((err) => { off(); if (window.console) console.warn("[glass-3d] 3D unavailable, keeping the images:", err); });
    // the stills stay hidden while the 3D loads (condition-modern.css); start fetching straight away, and fall back to the
    // stills if the 3D still is not ready after 10 s (slow connection)
    load();
    setTimeout(() => { if (!el.classList.contains("is-3d")) off(); }, 10000);
  });

  /* ---------- anatomy: cards <-> figure ---------- */
  $$("[data-anatomy]").forEach((root) => {
    const fig = root.querySelector(".cd-figure");
    const cards = $$("[data-part]", root.querySelector(".cd-parts"));
    let pinned = null;
    const show = (part) => {
      fig.classList.toggle("has-focus", !!part);
      if (part) fig.dataset.focus = part; else delete fig.dataset.focus; // lets CSS light up the X-ray bones for "Bones"
      $$(".ka-part, .ka-dot", fig).forEach((el) => el.classList.toggle("is-on", !!part && el.dataset.part === part));
      cards.forEach((c) => { const on = c.dataset.part === part; c.classList.toggle("is-on", on); c.setAttribute("aria-pressed", on); });
      if (fig._xray) fig._xray(); // photo figure: switch to the inside view while a part is selected
    };
    const hover = (part) => show(part || pinned);
    cards.forEach((c) => {
      c.addEventListener("mouseenter", () => hover(c.dataset.part));
      c.addEventListener("focus", () => hover(c.dataset.part));
      c.addEventListener("click", () => { pinned = pinned === c.dataset.part ? null : c.dataset.part; show(pinned); });
    });
    root.querySelector(".cd-parts").addEventListener("mouseleave", () => hover(null));
    $$(".ka-dot", fig).forEach((d) => {
      d.addEventListener("mouseenter", () => hover(d.dataset.part));
      d.addEventListener("mouseleave", () => hover(null));
      d.addEventListener("click", () => { pinned = pinned === d.dataset.part ? null : d.dataset.part; show(pinned); });
    });
  });
})();
