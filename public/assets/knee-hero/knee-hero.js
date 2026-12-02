/* Medica — scroll-driven knee hero: controller (no dependencies).
   - Turns the static hero into a pinned scroll sequence (adds .msc-knee--js), unless reduced motion is on.
   - Three steps: (1) the original jogger photo (hero-person.webp, facing left); (2) a scan line sweeps down the body,
     showing the X-ray photo (hero-person-xray.webp) above it and the original below it, so only one figure is ever
     visible; (3) the view zooms into the knee and the parts are named.
   - Only transform / opacity / clip-path change while scrolling, and progress follows the scroll closely. */
(function () {
  "use strict";
  var root = document.querySelector("[data-msc-knee]");
  if (!root || root._msc) return;
  root._msc = true;

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sbw = function () { root.style.setProperty("--msc-sbw", Math.max(0, window.innerWidth - document.documentElement.clientWidth) + "px"); };
  if (root.classList.contains("msc-knee--bleed")) { sbw(); addEventListener("resize", sbw); }
  var cta = function (e) { // "Am I a candidate?" opens the site's existing popup when there is one
    var b = document.getElementById("bpopup-button");
    if (b) { e.preventDefault(); b.click(); }
  };
  [].forEach.call(root.querySelectorAll("[data-msc-candidate]"), function (a) { a.addEventListener("click", cta); });
  if (reduce) { root.classList.add("msc-knee--static"); return; } // stacked static layout with the photo

  root.classList.add("msc-knee--js");
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var seg = function (p, a, b) { return ease(clamp((p - a) / (b - a))); };
  var stations = [].slice.call(root.querySelectorAll(".msc-knee__station"));
  var fadeEls = [].slice.call(root.querySelectorAll(".msc-knee__trust, .msc-knee__cue"));
  var rail = [].slice.call(root.querySelectorAll(".msc-knee__rail li"));
  var RAIL = [0, .3, .68];   // three steps: photo, X-ray, knee anatomy
  var E = .035; // text fade width (in progress units)
  var pin = root.querySelector(".msc-knee__pin") || root;

  /* ---------- the scene ----------
     World units = pixels of hero-person-xray.webp (1024 x 1535, facing left). Points below are measured on it.
     hero-person.webp is the original jogger photo (a separate render), shown first; a scan line sweeping down the
     body swaps it for the X-ray photo. It is placed at (7.5, -25.7) x1.02 (head, torso and height matched). */
  var XRAY = root.querySelector(".msc-knee__img--xray");            // the X-ray photo, shown above the scan line
  var PHOTO = root.querySelector(".msc-knee__img--photo");          // the original jogger photo — what you see first
  var ANAT = root.querySelector(".msc-knee__anat");                // soft tissue drawing (muscle, tendons, ligaments, cartilage)
  var LAYERS = [{ el: XRAY, x: 0, y: 0 }, { el: PHOTO, x: 7.5, y: -25.7, s: 1.02 }, { el: ANAT, x: 180, y: 800 }].filter(function (l) { return l.el; });
  LAYERS.forEach(function (l) { l.el.style.width = l.el.getAttribute("width") + "px"; l.el.style.height = l.el.getAttribute("height") + "px"; });
  var PATCH = { x: 180, y: 840, w: 260, h: 460 };
  var KNEE = [304, 1045], JOINT = [300, 1047];

  // knee parts (as in the knee anatomy diagram): point on the photo, label position on the photo, side of the label.
  // Labels are placed in photo coordinates so they zoom with the knee; the matching soft-tissue drawing fades in with them.
  var PARTS = [
    { k: "muscle", at: [326, 900], lab: [212, 872], side: "l" },
    { k: "femur", at: [344, 936], lab: [384, 896], side: "r" },   // on the thigh bone above the knee, at the edge of the muscle
    { k: "tendon", at: [279, 997], lab: [206, 952], side: "l" },
    { k: "patella", at: [258, 1030], lab: [200, 1014], side: "l" },
    { k: "cartilage", at: [331, 1038], lab: [386, 960], side: "r" },
    { k: "cruciate", at: [301, 1041], lab: [390, 1010], side: "r" },
    { k: "meniscus", at: [333, 1051], lab: [390, 1060], side: "r" },
    { k: "lcl", at: [329, 1062], lab: [388, 1110], side: "r" },
    { k: "patlig", at: [265, 1070], lab: [200, 1080], side: "l" },
    { k: "tibia", at: [285, 1168], lab: [212, 1166], side: "l" },
    { k: "fibula", at: [321, 1160], lab: [380, 1168], side: "r" }
  ];
  var NS = "http://www.w3.org/2000/svg", svg = root.querySelector(".msc-knee__lines");
  PARTS.forEach(function (pt) {
    pt.tag = root.querySelector('[data-msc-label="' + pt.k + '"]');
    pt.g = ANAT && ANAT.querySelector('[data-a="' + pt.k + '"]');
    if (svg && pt.tag) {
      pt.line = document.createElementNS(NS, "line"); svg.appendChild(pt.line);
      pt.dot = document.createElementNS(NS, "circle"); pt.dot.setAttribute("r", "3.5"); svg.appendChild(pt.dot);
    }
  });
  var scan = root.querySelector(".msc-knee__scan"), glow = root.querySelector(".msc-knee__glow");

  var W = 1, H = 1, mobile = false, base = 1, V = {};
  function layout() {
    W = pin.clientWidth || innerWidth; H = pin.clientHeight || innerHeight; mobile = W <= 820;
    base = (mobile ? .62 : .86) * H / 1509;                       // the person's height on screen at the start
    V.home = { cx: 511, cy: 761, z: 1, ax: mobile ? .5 : .68, ay: mobile ? .37 : .55 };
    // phones / tablets: the fixed header covers the top of the banner, so the figure starts just below it
    // (otherwise the head was cut off under the logo bar); 761 = the figure's centre, in photo pixels from the top
    if (mobile) {
      var hdrEl = document.querySelector("[data-site-header]"), hdr = hdrEl ? hdrEl.offsetHeight : 72;
      V.home.ay = Math.max(V.home.ay, (hdr + 14 + base * 761) / H);
    }
    V.knee = { cx: KNEE[0], cy: KNEE[1], z: mobile ? 2.7 : 3.1, ax: mobile ? .5 : .71, ay: mobile ? .36 : .52 };
    PARTS.forEach(function (pt) { if (pt.tag) { pt.tw = pt.tag.offsetWidth; pt.th = pt.tag.offsetHeight; } });
    if (svg) svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  }
  function mix(a, b, t) {
    return { cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t, z: a.z * Math.pow(b.z / a.z, t),
      ax: a.ax + (b.ax - a.ax) * t, ay: a.ay + (b.ay - a.ay) * t };
  }
  function camera(p) {
    // step 1 (0 - .26): the photo; step 2 (.26 - .6): the X-ray, full body; step 3 (.6 - 1): zoom into the knee + parts
    if (p < .6) return V.home;
    if (p < .74) return mix(V.home, V.knee, seg(p, .6, .74));
    return V.knee;
  }

  function apply(p) {
    root.style.setProperty("--msc-p", p.toFixed(4));
    for (var i = 0; i < stations.length; i++) {
      var s = stations[i], from = +s.getAttribute("data-from"), to = +s.getAttribute("data-to");
      var o = clamp((p - from) / E) * clamp((to - p) / E);
      s.style.setProperty("--o", o.toFixed(3));
      s.classList.toggle("is-on", o > .01);
      if (i === 0) for (var j = 0; j < fadeEls.length; j++) fadeEls[j].style.setProperty("--o", o.toFixed(3));
    }
    for (var k = 0; k < rail.length; k++) rail[k].classList.toggle("is-on", p >= RAIL[k] && (k === rail.length - 1 || p < RAIL[k + 1]));

    var cam = camera(p), c = base * cam.z, ox = cam.ax * W - cam.cx * c, oy = cam.ay * H - cam.cy * c;
    var sx = function (wx) { return wx * c + ox; }, sy = function (wy) { return wy * c + oy; };
    for (var n = 0; n < LAYERS.length; n++) {
      var L = LAYERS[n];
      L.el.style.transform = "translate3d(" + sx(L.x).toFixed(1) + "px," + sy(L.y).toFixed(1) + "px,0) scale(" + (c * (L.s || 1)).toFixed(4) + ")";
    }
    // step 1 -> 2: one scan line sweeps down the whole body. Above it the X-ray photo, below it the original photo,
    // so only one figure is ever visible (no crossfade, no ghost legs).
    var r = seg(p, .27, .47), yb = -30 + r * 1580;                   // scan line, in world (X-ray photo) pixels
    if (PHOTO) {
      PHOTO.style.visibility = r >= 1 ? "hidden" : "visible";
      PHOTO.style.opacity = "1";
      var pTop = (yb + 25.7) / 1.02 / 15.36;                           // the same line in the photo's own pixels, as %
      PHOTO.style.clipPath = r <= 0 ? "none" : "inset(" + Math.max(0, Math.min(100, pTop)).toFixed(2) + "% 0 0 0)";
    }
    if (XRAY) {
      XRAY.style.visibility = r <= 0 ? "hidden" : "visible";
      XRAY.style.clipPath = r >= 1 ? "none" : "inset(0 0 " + Math.max(0, Math.min(100, 100 - yb / 15.35)).toFixed(2) + "% 0)";
    }
    if (scan) {
      var on = r > 0 && r < 1;
      scan.style.opacity = on ? "1" : "0";
      if (on) {
        scan.style.width = (960 * c).toFixed(1) + "px";
        scan.style.transform = "translate3d(" + sx(30).toFixed(1) + "px," + sy(yb).toFixed(1) + "px,0)";
      }
    }

    // healing glow on the joint during the treatment stations
    if (glow) {
      var g = 0; // no treatment glow in the three-step version
      glow.style.opacity = g.toFixed(3);
      if (g > 0) glow.style.transform = "translate3d(" + sx(JOINT[0]).toFixed(1) + "px," + sy(JOINT[1]).toFixed(1) + "px,0) scale(" + (c / 1.6).toFixed(3) + ")";
    }

    // inner parts: each piece of soft tissue + its label appear one after another, then all fade before the zoom out
    if (ANAT) ANAT.style.visibility = p > .72 ? "visible" : "hidden";
    for (var q = 0; q < PARTS.length; q++) {
      var pt = PARTS[q]; if (!pt.tag) continue;
      var lo = seg(p, .74 + q * .01, .78 + q * .01);
      pt.tag.style.opacity = lo.toFixed(3);
      if (pt.g) pt.g.style.opacity = lo.toFixed(3);
      if (pt.line) { pt.line.style.opacity = lo.toFixed(3); pt.dot.style.opacity = lo.toFixed(3); }
      if (lo <= 0) continue;
      var px = sx(pt.at[0]), py = sy(pt.at[1]), ex = sx(pt.lab[0]), ey = sy(pt.lab[1]);
      var left = pt.side === "l";
      var tx = left ? ex - pt.tw : ex;
      tx = Math.max(8, Math.min(W - pt.tw - 8, tx));
      pt.tag.style.transform = "translate3d(" + tx.toFixed(1) + "px," + (ey - pt.th / 2).toFixed(1) + "px,0)";
      if (pt.line) {
        var lx = left ? tx + pt.tw : tx;
        pt.line.setAttribute("x1", px.toFixed(1)); pt.line.setAttribute("y1", py.toFixed(1));
        pt.line.setAttribute("x2", lx.toFixed(1)); pt.line.setAttribute("y2", ey.toFixed(1));
        pt.dot.setAttribute("cx", px.toFixed(1)); pt.dot.setAttribute("cy", py.toFixed(1));
      }
    }
  }

  /* ---------- scroll progress (follows the scroll closely, with a light touch of smoothing) ---------- */
  var target = 0, sp = 0, last = 0, inView = false, raf = 0;
  var readTarget = function () {
    var r = root.getBoundingClientRect(), total = r.height - (window.innerHeight || 1);
    target = total > 0 ? clamp(-r.top / total) : 0;
  };
  function frame(t) {
    raf = 0;
    if (!inView) return;
    readTarget();
    var dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    sp += (target - sp) * Math.min(1, dt * 16);
    if (Math.abs(target - sp) < .0004) sp = target;
    apply(sp);
    if (sp !== target) raf = requestAnimationFrame(frame);
  }
  var start = function () { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) start(); }, { rootMargin: "100px 0px" }).observe(root);
  } else { inView = true; start(); }
  addEventListener("scroll", function () { if (inView) start(); }, { passive: true });
  addEventListener("resize", function () { layout(); readTarget(); apply(sp); });

  /* ---------- one scroll = one step (wheel, keyboard and touch) ----------
     The banner has three steps that rest at progress 0, .5 and 1. While it is pinned, one mouse-wheel notch / trackpad
     flick, one key press (arrows, Page Up/Down, Space) or one swipe glides smoothly to the next / previous step instead of
     scrolling freely through it, so three scrolls take you through the banner. Scrolling on from the last step (or back
     from the first) scrolls the page normally. Trackpad momentum is absorbed while a step glides, so one flick = one step.
     A scroll that stops between two steps (e.g. dragging the scrollbar) settles on the nearest one. */
  var STEPS = [0, .5, 1], tween = 0, gesture = null, lockUntil = 0, glideEnd = 0, GLIDE = 650;
  var small = function () { return innerWidth <= 1000; };
  var geo = function () {
    var r = root.getBoundingClientRect(), total = r.height - innerHeight;
    return { top: r.top + scrollY, total: total, pinned: total > 0 && r.top <= 1 && r.bottom >= innerHeight - 1 };
  };
  var progressNow = function (g) { return clamp((scrollY - g.top) / g.total); };
  var stepNow = function (g) {
    var p = progressNow(g), best = 0;
    for (var i = 1; i < STEPS.length; i++) if (Math.abs(STEPS[i] - p) < Math.abs(STEPS[best] - p)) best = i;
    return best;
  };
  var glide = function (y) {   // smooth scroll to y (ease in-out)
    cancelAnimationFrame(tween);
    var y0 = scrollY, d = y - y0, t0 = 0;
    if (Math.abs(d) < 2) return;
    glideEnd = performance.now() + GLIDE;
    var stepF = function (t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / GLIDE);
      // behavior "instant": the site sets html { scroll-behavior: smooth }, which would turn every frame of the glide
      // into its own native smooth-scroll animation (the glide would stutter or stall)
      window.scrollTo({ top: y0 + d * ease(k), behavior: "instant" });
      tween = k < 1 ? requestAnimationFrame(stepF) : 0;
    };
    tween = requestAnimationFrame(stepF);
  };
  var goStep = function (i) { var g = geo(); glide(Math.round(g.top + STEPS[i] * g.total)); };
  // next step in a direction from where the page is now (also from between two steps)
  var nextStep = function (g, dir) {
    var p = progressNow(g);
    if (dir > 0) { for (var i = 0; i < STEPS.length; i++) if (STEPS[i] > p + .02) return i; return -1; }
    for (var k = STEPS.length - 1; k >= 0; k--) if (STEPS[k] < p - .02) return k; return -1;
  };
  // one wheel notch / key press: true if the banner handled it (page held still), false to let the page scroll
  var stepBy = function (dir) {
    var g = geo(); if (!g.pinned) return false;
    var now = performance.now();
    if (now < lockUntil) { if (now > glideEnd) lockUntil = now + 170; return true; }   // still gliding, or momentum tail
    var i = nextStep(g, dir);
    if (i < 0) return false;                                  // past the last step / before the first: normal scrolling
    lockUntil = now + GLIDE + 200; goStep(i); return true;
  };
  addEventListener("wheel", function (e) {
    if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX) || Math.abs(e.deltaY) < 1) return;   // pinch-zoom / sideways
    if (stepBy(e.deltaY > 0 ? 1 : -1)) e.preventDefault();
  }, { passive: false });
  addEventListener("keydown", function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target && e.target.tagName) || "";
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable)) return;
    var k = e.key, dir = (k === "ArrowDown" || k === "PageDown" || (k === " " && !e.shiftKey)) ? 1 : (k === "ArrowUp" || k === "PageUp" || (k === " " && e.shiftKey)) ? -1 : 0;
    if (dir && stepBy(dir)) e.preventDefault();
  });
  if ("ontouchstart" in window) {
    addEventListener("touchstart", function (e) {
      gesture = null;
      if (!small() || e.touches.length !== 1) return;
      var g = geo(); if (!g.pinned) return;
      if (tween) { cancelAnimationFrame(tween); tween = 0; }
      gesture = { y: e.touches[0].clientY, step: stepNow(g), mode: 0 };   // mode: 0 undecided, 1 ours, -1 native
    }, { passive: true });
    addEventListener("touchmove", function (e) {
      if (!gesture || gesture.mode === -1) return;
      var dy = gesture.y - e.touches[0].clientY;                           // > 0: moving down the page
      if (gesture.mode === 0) {
        if (Math.abs(dy) < 6) { e.preventDefault(); return; }
        var leaving = (dy > 0 && gesture.step === STEPS.length - 1) || (dy < 0 && gesture.step === 0);
        gesture.mode = leaving ? -1 : 1;
        if (leaving) return;
      }
      e.preventDefault();                                                  // hold the page still; the step glides on release
      gesture.dy = dy;
    }, { passive: false });
    addEventListener("touchend", function () {
      if (!gesture || gesture.mode !== 1) { gesture = null; return; }
      var dy = gesture.dy || 0, i = gesture.step;
      if (dy > 24) i = Math.min(STEPS.length - 1, i + 1); else if (dy < -24) i = Math.max(0, i - 1);
      gesture = null; goStep(i);
    }, { passive: true });
    // the browser took the gesture over (e.g. a system swipe): settle on the step we were on
    addEventListener("touchcancel", function () {
      if (gesture && gesture.mode === 1) goStep(gesture.step);
      gesture = null;
    }, { passive: true });
  }
  // a scroll that stops inside the banner, between steps (momentum, scrollbar drag): settle on the nearest step
  var settleT = 0;
  addEventListener("scroll", function () {
    if (tween || gesture) return;
    clearTimeout(settleT);
    settleT = setTimeout(function () {
      var g = geo(); if (!g.pinned || tween || gesture) return;
      var p = progressNow(g);
      if (p > .02 && p < .98) goStep(stepNow(g));
    }, 160);
  }, { passive: true });  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); apply(sp); }); // label widths
  layout(); readTarget(); sp = target; apply(sp);
  if (/[?&]msc-debug\b/.test(location.search)) window.__mscKnee = { apply: apply, layout: layout };
})();
