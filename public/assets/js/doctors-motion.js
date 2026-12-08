/* Doctors page (doctors.html). Styles: assets/css/doctors-motion.css (prefix dr-). Data: MEDICA.doctors in data.js.
   - hero: the team orbits a glowing core (hover pauses, click opens the profile), counters
   - team grid with a specialty filter (sliding pill), tilt + cursor glow, experience rings
   - experience bars, consultation steps that draw in, CTA faces
   - profile drawer: full bio, qualifications, previous / next doctor, Esc / scrim to close, focus kept inside */
(function () {
  "use strict";
  var M = window.MEDICA; if (!M || !M.doctors) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var D = M.doctors;
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  // specialty groups, keyed by photo file name
  var GROUPS = { rahman: "ortho regen", shaalan: "ortho regen", aglan: "pain regen", elamin: "pain regen", abbas: "ortho regen", ali: "ortho", wodzislawski: "ortho" };
  var key = function (d) { return (d.img.match(/([a-z]+)\.\w+$/) || [])[1] || ""; };
  var groups = function (d) { return GROUPS[key(d)] || "ortho"; };
  var short = function (d) { return d.name.replace(/^Dr\s+/, "Dr "); };

  /* ---------- hero orbit ---------- */
  var list = $("[data-dr-orbit-list]"), tip = $("[data-dr-tip]");
  if (list) {
    list.innerHTML = D.map(function (d, i) {
      return '<li style="--a:' + (i * 360 / D.length) + 'deg"><button type="button" data-dr-open="' + i + '" aria-label="' + esc(d.name) + ', ' + esc(d.role) + '"><span class="dr-av"><img src="' + d.img + '" alt="" loading="eager" decoding="async"></span><i>' + d.exp + '+</i></button></li>';
    }).join("");
    list.addEventListener("pointerover", function (e) { var b = e.target.closest("[data-dr-open]"); if (b) showTip(+b.dataset.drOpen); });
    list.addEventListener("focusin", function (e) { var b = e.target.closest("[data-dr-open]"); if (b) showTip(+b.dataset.drOpen); });
    list.addEventListener("pointerleave", function () { tip.classList.remove("is-on"); });
    list.addEventListener("focusout", function () { tip.classList.remove("is-on"); });
  }
  function showTip(i) { if (!tip) return; tip.textContent = D[i].name + " · " + D[i].exp + "+ years"; tip.classList.add("is-on"); }

  /* ---------- counters ---------- */
  var counted = false;
  function count() {
    if (counted) return; counted = true;
    $$("[data-dr-count]").forEach(function (el) {
      var to = +el.dataset.drCount, t0 = null;
      if (reduce) { el.textContent = to; return; }
      var step = function (t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1600); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
      el.textContent = "0"; requestAnimationFrame(step);
    });
  }
  setTimeout(count, 700);

  /* ---------- team grid ---------- */
  var grid = $("[data-dr-grid]");
  if (grid) {
    grid.innerHTML = D.map(function (d, i) {
      var p = Math.min(100, Math.round(+d.exp / 40 * 100));
      return '<button type="button" class="dr-card" style="--k:' + i + ';--p:' + p + '" data-dr-open="' + i + '" data-g="' + groups(d) + '" aria-label="Read about ' + esc(d.name) + '">' +
        '<span class="dr-card__img"><img src="' + d.img + '" alt="' + esc(d.name) + '" loading="lazy" decoding="async" width="1080" height="1350">' +
        '<span class="dr-card__exp"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="18" pathLength="100"/></svg>' + d.exp + '+ years</span></span>' +
        '<span class="dr-card__body"><h3>' + esc(d.name) + '</h3><p>' + esc(d.role) + '</p>' +
        '<span class="dr-card__more"><div><ul class="dr-card__creds">' + d.creds.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + '</ul>' +
        '<span class="dr-card__go">View full profile' + ARROW + '</span></div></span></span></button>';
    }).join("") +
      '<a class="dr-help" href="book-appointment.html" style="--k:' + D.length + '" data-g="ortho regen pain"><div><small>Need a hand?</small><b>Not sure who to see?</b><p>Tell us about your joint and we will match you with the right specialist.</p></div><span>' + ARROW + '</span></a>';

    // rings fill when a card is first seen
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-seen"); io.unobserve(en.target); } }); }, { threshold: .3 });
      $$(".dr-card", grid).forEach(function (c) { io.observe(c); });
    } else $$(".dr-card", grid).forEach(function (c) { c.classList.add("is-seen"); });

    // tilt + spotlight (mouse only)
    if (!reduce && matchMedia("(hover: hover)").matches) {
      grid.addEventListener("pointermove", function (e) {
        var c = e.target.closest(".dr-card"); if (!c) return;
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty("--ry", (x - .5) * 7 + "deg"); c.style.setProperty("--rx", -(y - .5) * 7 + "deg");
        c.style.setProperty("--mx", x * 100 + "%"); c.style.setProperty("--my", y * 100 + "%");
      });
      grid.addEventListener("pointerout", function (e) {
        var c = e.target.closest(".dr-card"); if (!c || c.contains(e.relatedTarget)) return;
        c.style.setProperty("--ry", "0deg"); c.style.setProperty("--rx", "0deg");
      });
    }
  }

  /* ---------- filter ---------- */
  var filter = $("[data-dr-filter]");
  if (filter && grid) {
    var pill = $(".dr-filter__pill", filter), btns = $$("button", filter);
    btns.forEach(function (b) {
      var f = b.dataset.f, n = f === "all" ? D.length : D.filter(function (d) { return groups(d).indexOf(f) > -1; }).length;
      $("small", b).textContent = n;
    });
    var place = function () { var on = $('[aria-pressed="true"]', filter); pill.style.width = on.offsetWidth + "px"; pill.style.transform = "translateX(" + on.offsetLeft + "px)"; pill.style.top = on.offsetTop + "px"; pill.style.height = on.offsetHeight + "px"; };
    filter.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      place();
      var f = b.dataset.f, k = 0;
      $$("[data-g]", grid).forEach(function (c) {
        var show = f === "all" || c.dataset.g.split(" ").indexOf(f) > -1;
        c.hidden = !show;
        if (show) { c.style.setProperty("--k", k++); c.style.animation = "none"; c.offsetWidth; c.style.animation = ""; }
      });
    });
    place(); addEventListener("resize", place);
    if (document.fonts) document.fonts.ready.then(place);
  }

  /* ---------- experience bars ---------- */
  var bars = $("[data-dr-bars]");
  if (bars) {
    var order = D.map(function (d, i) { return i; }).sort(function (a, b) { return D[b].exp - D[a].exp; });
    bars.innerHTML = order.map(function (i, k) {
      var d = D[i];
      return '<button type="button" class="dr-bar" style="--k:' + k + ';--w:' + Math.round(+d.exp / 40 * 100) + '%" data-dr-open="' + i + '" aria-label="' + esc(d.name) + ': ' + d.exp + '+ ' + esc(d.expLabel) + '">' +
        '<span class="dr-bar__av"><img src="' + d.img + '" alt="" loading="lazy" decoding="async"></span>' +
        '<span class="dr-bar__main"><b>' + esc(d.name) + '</b><span class="dr-bar__track"><i></i></span></span>' +
        '<span class="dr-bar__n">' + d.exp + '<small>yrs</small></span></button>';
    }).join("");
  }

  /* ---------- consultation steps ---------- */
  var steps = $("[data-dr-steps]");
  if (steps) {
    if ("IntersectionObserver" in window && !reduce) {
      var so = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { steps.classList.add("is-in"); so.disconnect(); } }, { threshold: .25 });
      so.observe(steps);
    } else steps.classList.add("is-in");
  }

  /* ---------- CTA faces ---------- */
  var faces = $("[data-dr-faces]");
  if (faces) faces.innerHTML = D.map(function (d) { return '<span><img src="' + d.img + '" alt="" loading="lazy" decoding="async"></span>'; }).join("");

  /* ---------- profile drawer ---------- */
  var dr = $("[data-dr-drawer]"); if (!dr) return;
  var panel = $(".dr-drawer__panel", dr), img = $("[data-dr-d-img]", dr), cur = 0, lastFocus = null, closeT = 0;
  function fill(i) {
    var d = D[i]; cur = i;
    img.classList.remove("is-shown");
    img.onload = function () { requestAnimationFrame(function () { img.classList.add("is-shown"); }); };
    img.src = d.img; img.alt = d.name;
    if (img.complete) requestAnimationFrame(function () { img.classList.add("is-shown"); });
    $("[data-dr-d-exp]", dr).textContent = d.exp + "+";
    var ring = $("[data-dr-d-ring]", dr); ring.style.strokeDashoffset = 100;
    setTimeout(function () { ring.style.strokeDashoffset = 100 - Math.min(100, +d.exp / 40 * 100); }, 60);
    $("[data-dr-d-label]", dr).textContent = d.exp + "+ " + d.expLabel;
    $("[data-dr-d-name]", dr).textContent = d.name;
    $("[data-dr-d-role]", dr).textContent = d.role;
    $("[data-dr-d-creds]", dr).innerHTML = d.creds.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("");
    $("[data-dr-d-bio]", dr).innerHTML = d.bio.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
    $("[data-dr-prev]", dr).textContent = short(D[(i - 1 + D.length) % D.length]);
    $("[data-dr-next]", dr).textContent = short(D[(i + 1) % D.length]);
    $(".dr-drawer__body", dr).scrollTop = 0; panel.scrollTop = 0;
  }
  function open(i) {
    clearTimeout(closeT);
    lastFocus = document.activeElement;
    fill(i);
    dr.hidden = false; document.documentElement.classList.add("dr-lock");
    requestAnimationFrame(function () { requestAnimationFrame(function () { dr.classList.add("is-open"); panel.focus({ preventScroll: true }); }); });
  }
  function close() {
    if (dr.hidden) return;
    dr.classList.remove("is-open"); document.documentElement.classList.remove("dr-lock");
    closeT = setTimeout(function () { dr.hidden = true; }, reduce ? 0 : 600);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function swap(step) {
    var i = (cur + step + D.length) % D.length;
    if (reduce) return fill(i);
    dr.classList.add("is-swap");
    setTimeout(function () { fill(i); dr.classList.remove("is-swap"); }, 200);
  }
  document.addEventListener("click", function (e) {
    var o = e.target.closest("[data-dr-open]"); if (o) { e.preventDefault(); open(+o.dataset.drOpen); return; }
    if (e.target.closest("[data-dr-close]")) close();
    var s = e.target.closest("[data-dr-step]"); if (s) swap(+s.dataset.drStep);
  });
  document.addEventListener("keydown", function (e) {
    if (dr.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight" && !/INPUT|TEXTAREA/.test(e.target.tagName)) swap(1);
    else if (e.key === "ArrowLeft" && !/INPUT|TEXTAREA/.test(e.target.tagName)) swap(-1);
    else if (e.key === "Tab") {
      var f = $$('button, a[href]', panel).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === panel)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  // deep link: doctors.html#rahman opens that profile
  var h = location.hash.slice(1);
  if (h) D.forEach(function (d, i) { if (key(d) === h) setTimeout(function () { open(i); }, 500); });
})();
