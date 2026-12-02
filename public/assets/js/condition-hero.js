/* Medica — scroll-driven hero for the generated condition pages (hip, shoulder, elbow, hand, foot, back, sport, joints).
   Same three steps and styles as the knee hero (assets/knee-hero/knee-hero.css):
   (1) the body-area photo; (2) a scan line sweeps down and turns it into an X-ray style view;
   (3) the view zooms into the joint and the parts are named.
   Markup: section.msc-knee.cd-hx[data-cd-hero][data-parts='[{"k":"labrum","at":[450,425]}, …]'] — points are in the
   photo's own pixels (900 x 1118). No dependencies; only transform / opacity / clip-path change while scrolling. */
(function () {
  "use strict";
  var root = document.querySelector("[data-cd-hero]");
  if (!root || root._cdh) return;
  root._cdh = true;

  var cta = function (e) { var b = document.getElementById("bpopup-button"); if (b) { e.preventDefault(); b.click(); } };
  [].forEach.call(root.querySelectorAll("[data-msc-candidate]"), function (a) { a.addEventListener("click", cta); });
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { root.classList.add("msc-knee--static"); return; }

  root.classList.add("msc-knee--js");
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var seg = function (p, a, b) { return ease(clamp((p - a) / (b - a))); };
  var stations = [].slice.call(root.querySelectorAll(".msc-knee__station"));
  var fadeEls = [].slice.call(root.querySelectorAll(".msc-knee__trust, .msc-knee__cue"));
  var rail = [].slice.call(root.querySelectorAll(".msc-knee__rail li"));
  var RAIL = [0, .3, .68], E = .035;
  var pin = root.querySelector(".msc-knee__pin") || root;
  var FRAME = root.querySelector(".cd-hx__frame"), XRAY = root.querySelector(".cd-hx__xray"), SCAN = root.querySelector(".cd-hx__scan");
  var FW = 900, FH = 1118;

  var PARTS = []; try { PARTS = JSON.parse(root.getAttribute("data-parts") || "[]"); } catch (e) {}
  var NS = "http://www.w3.org/2000/svg", svg = root.querySelector(".msc-knee__lines");
  var fx = 0, fy = 0;
  PARTS.forEach(function (pt) {
    fx += pt.at[0] / PARTS.length; fy += pt.at[1] / PARTS.length;
    pt.tag = root.querySelector('[data-msc-label="' + pt.k + '"]');
    if (svg && pt.tag) {
      pt.line = document.createElementNS(NS, "line"); svg.appendChild(pt.line);
      pt.dot = document.createElementNS(NS, "circle"); pt.dot.setAttribute("r", "3.5"); svg.appendChild(pt.dot);
    }
  });
  if (!PARTS.length) { fx = FW / 2; fy = FH / 2; }

  var W = 1, H = 1, mobile = false, base = 1, V = {};
  function layout() {
    W = pin.clientWidth || innerWidth; H = pin.clientHeight || innerHeight; mobile = W <= 820;
    base = (mobile ? .42 : .8) * H / FH;      // phones: a smaller photo in the top half, the text below it
    V.home = { cx: FW / 2, cy: FH / 2, z: 1, ax: mobile ? .5 : .7, ay: mobile ? .3 : .54 };
    V.zoom = { cx: fx, cy: fy, z: mobile ? 2.2 : 2.2, ax: mobile ? .5 : .7, ay: mobile ? .3 : .5 };
    PARTS.forEach(function (pt) { if (pt.tag) { pt.tw = pt.tag.offsetWidth; pt.th = pt.tag.offsetHeight; } });
    if (svg) svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  }
  function mix(a, b, t) {
    return { cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t, z: a.z * Math.pow(b.z / a.z, t), ax: a.ax + (b.ax - a.ax) * t, ay: a.ay + (b.ay - a.ay) * t };
  }
  function camera(p) { return p < .6 ? V.home : p < .74 ? mix(V.home, V.zoom, seg(p, .6, .74)) : V.zoom; }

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
    if (FRAME) FRAME.style.transform = "translate3d(" + ox.toFixed(1) + "px," + oy.toFixed(1) + "px,0) scale(" + c.toFixed(4) + ")";
    // step 1 -> 2: the scan line sweeps down the photo; above it the X-ray view, below it the photo
    var r = seg(p, .27, .47);
    if (XRAY) { XRAY.style.visibility = r <= 0 ? "hidden" : "visible"; XRAY.style.clipPath = "inset(0 0 " + ((1 - r) * 100).toFixed(2) + "% 0)"; }
    if (SCAN) { SCAN.style.opacity = r > 0 && r < 1 ? "1" : "0"; SCAN.style.top = (r * 100).toFixed(2) + "%"; }

    // step 3: labels appear one after another; leader lines run from the point on the joint to the label
    var placed = { l: [], r: [] };
    for (var q = 0; q < PARTS.length; q++) {
      var pt = PARTS[q]; if (!pt.tag) continue;
      var lo = seg(p, .74 + q * .015, .78 + q * .015);
      pt.tag.style.opacity = lo.toFixed(3);
      if (pt.line) { pt.line.style.opacity = lo.toFixed(3); pt.dot.style.opacity = lo.toFixed(3); }
      if (lo <= 0) continue;
      var px = pt.at[0] * c + ox, py = pt.at[1] * c + oy;
      var left = pt.side ? pt.side === "l" : pt.at[0] < fx;
      var gap = mobile ? 34 : 70;
      if (left && !mobile && px - gap - pt.tw < W * .47) left = false; // keep labels off the text column
      var tx = left ? px - gap - pt.tw : px + gap;
      tx = Math.max(8, Math.min(W - pt.tw - 8, tx));
      var ty = py - pt.th / 2, list = placed[left ? "l" : "r"];
      for (var m = 0; m < list.length; m++) if (Math.abs(list[m] - ty) < pt.th + 8) ty = list[m] + pt.th + 8;
      list.push(ty);
      pt.tag.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0)";
      if (pt.line) {
        var lx = left ? tx + pt.tw : tx;
        pt.line.setAttribute("x1", px.toFixed(1)); pt.line.setAttribute("y1", py.toFixed(1));
        pt.line.setAttribute("x2", lx.toFixed(1)); pt.line.setAttribute("y2", (ty + pt.th / 2).toFixed(1));
        pt.dot.setAttribute("cx", px.toFixed(1)); pt.dot.setAttribute("cy", py.toFixed(1));
      }
    }
  }

  var target = 0, sp = 0, last = 0, inView = false, raf = 0;
  var readTarget = function () { var r = root.getBoundingClientRect(), total = r.height - (window.innerHeight || 1); target = total > 0 ? clamp(-r.top / total) : 0; };
  function frame(t) {
    raf = 0; if (!inView) return;
    readTarget();
    var dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    sp += (target - sp) * Math.min(1, dt * 16);
    if (Math.abs(target - sp) < .0004) sp = target;
    apply(sp);
    if (sp !== target) raf = requestAnimationFrame(frame);
  }
  var start = function () { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) start(); }, { rootMargin: "100px 0px" }).observe(root);
  else { inView = true; start(); }
  addEventListener("scroll", function () { if (inView) start(); }, { passive: true });
  addEventListener("resize", function () { layout(); readTarget(); apply(sp); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); apply(sp); });
  layout(); readTarget(); sp = target; apply(sp);
})();
