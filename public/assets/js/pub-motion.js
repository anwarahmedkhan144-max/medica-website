/* Publications page (publications.html) — built from window.MEDICA_PUBS / MEDICA_PUB_TOPICS (assets/js/pub-data.js).
   - hero stack: the first three papers' own publication graphics as floating 3D sheets that fan out with the pointer
   - key findings: three headline numbers that count up, each opening its paper
   - library: topic chips with a sliding indicator; paper cards with a generated animated cover, tilt and spotlight
   - reader: side panel with the full abstract, reading progress, links to the paper, previous / next, Esc to close,
     deep links (publications.html#paper-4)
   Styles: assets/css/pub-motion.css (prefix pb-). */
(function () {
  "use strict";
  var P = window.MEDICA_PUBS || [], T = window.MEDICA_PUB_TOPICS || [];
  if (!P.length) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var PDF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';
  var EXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  // each paper's cover look comes from its first topic
  var LOOK = function (p) { return p.look || p.topics[0]; };
  // each paper's own publication graphic from medicastemcells.com/publications (assets/img/publications/paper-NN.webp)
  var IMG = function (p) { return p.img || "assets/img/publications/paper-" + pad(p.n) + ".webp"; };

  /* ---------- generated cover art: a small animated scene per topic ---------- */
  var cover = function (p, k) {
    k = k || LOOK(p); var dots = "";
    if (k === "prp") { // platelets drifting up a test tube
      for (var i = 0; i < 9; i++) dots += '<circle class="pb-pl" cx="' + (46 + (i * 37) % 28) + '" cy="' + (30 + (i * 23) % 52) + '" r="' + (2 + i % 3) + '" style="--i:' + i + '"/>';
      return '<svg viewBox="0 0 120 100"><rect class="pb-tube" x="40" y="10" width="40" height="80" rx="20"/><path class="pb-fill" d="M40 58h40v12a20 20 0 0 1-40 0z"/>' + dots + '</svg>';
    }
    if (k === "cells") { // cells that pulse and divide
      return '<svg viewBox="0 0 120 100"><g class="pb-cell pb-cell--a"><circle cx="44" cy="50" r="20"/><circle class="pb-nuc" cx="44" cy="50" r="7"/></g>' +
        '<g class="pb-cell pb-cell--b"><circle cx="80" cy="44" r="14"/><circle class="pb-nuc" cx="80" cy="44" r="5"/></g><g class="pb-cell pb-cell--c"><circle cx="82" cy="74" r="9"/><circle class="pb-nuc" cx="82" cy="74" r="3"/></g></svg>';
    }
    if (k === "shoulder") { // shoulder joint: ball and socket with a turning arc
      return '<svg viewBox="0 0 120 100"><path class="pb-bone" d="M20 30c14-8 34-10 46-2"/><circle class="pb-ball" cx="66" cy="48" r="16"/><path class="pb-bone" d="M70 64l18 30"/><path class="pb-arc" d="M40 48a26 26 0 0 1 52 0"/></svg>';
    }
    if (k === "knee") { // knee joint: two bones with a glowing gap
      return '<svg viewBox="0 0 120 100"><path class="pb-bone" d="M52 4v30c0 6 4 10 8 10s8-4 8-10V4"/><path class="pb-bone" d="M52 96V64c0-6 4-10 8-10s8 4 8 10v32"/><ellipse class="pb-gap" cx="60" cy="49" rx="18" ry="3.5"/></svg>';
    }
    // osteoarthritis / other: concentric rings around a joint
    return '<svg viewBox="0 0 120 100"><circle class="pb-ring" cx="60" cy="50" r="12"/><circle class="pb-ring pb-ring--2" cx="60" cy="50" r="24"/><circle class="pb-ring pb-ring--3" cx="60" cy="50" r="36"/><circle class="pb-core" cx="60" cy="50" r="5"/></svg>';
  };

  /* ---------- hero: 3D stack of sheets ---------- */
  var stack = document.querySelector("[data-pb-stack]");
  if (stack) {
    P.slice(0, 3).reverse().forEach(function (p, i) {
      var s = document.createElement("div");
      s.className = "pb-sheet pb-sheet--" + (3 - i) + " pb-look--" + LOOK(p);
      s.innerHTML = '<img src="' + IMG(p) + '" alt="" width="768" height="768" decoding="async"><span class="pb-sheet__shine"></span>';
      stack.appendChild(s);
    });
    var lens = document.createElement("span"); lens.className = "pb-stack__lens"; stack.appendChild(lens);
    if (!reduce) {
      var hero = stack.closest(".pb-hero") || document;
      hero.addEventListener("pointermove", function (e) {
        var r = stack.getBoundingClientRect();
        stack.style.setProperty("--px", ((e.clientX - r.left) / r.width - .5).toFixed(3));
        stack.style.setProperty("--py", ((e.clientY - r.top) / r.height - .5).toFixed(3));
      });
      hero.addEventListener("pointerleave", function () { stack.style.setProperty("--px", 0); stack.style.setProperty("--py", 0); });
    }
  }

  /* ---------- reader ---------- */
  var box = document.querySelector("[data-pb-reader]"), list = P.slice(), at = 0, lastFocus = null;
  var $ = function (sel) { return box.querySelector(sel); };
  var fill = function () {
    var p = list[at];
    $("[data-pb-r-no]").textContent = "Publication " + pad(p.n);
    $("[data-pb-r-type]").textContent = p.type;
    $("[data-pb-r-title]").textContent = p.title;
    var fig = $("[data-pb-r-fig]");
    fig.innerHTML = '<a href="' + esc(p.pdf) + '" target="_blank" rel="noopener" aria-label="Open the full paper (PDF)"><img src="' + IMG(p) + '" alt="First page of the publication: ' + esc(p.title) + '" width="768" height="768"></a>';
    $("[data-pb-r-tags]").innerHTML = p.tags.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("");
    var h = "";
    if (p.journal) h += '<p class="pb-cite"><b>Citation</b>' + esc(p.journal) + "</p>";
    p.s.forEach(function (s, i) {
      h += '<section class="pb-sec' + (s[0] ? "" : " pb-sec--cont") + '" style="--i:' + i + '">' + (s[0] ? "<h3>" + esc(s[0]) + "</h3>" : "") + "<p>" + esc(s[1]) + "</p></section>";
    });
    if (p.keys) h += '<div class="pb-keys"><h3>Keywords</h3><div>' + p.keys.map(function (k) { return "<span>" + esc(k) + "</span>"; }).join("") + "</div></div>";
    $("[data-pb-r-body]").innerHTML = h;
    $("[data-pb-r-links]").innerHTML =
      '<a class="btn btn--plasma" href="' + esc(p.pdf) + '" target="_blank" rel="noopener">' + PDF.replace("<svg", '<svg class="pb-ic"') + "Read the full paper (PDF)</a>" +
      (p.web ? '<a class="btn btn--ghost" href="' + esc(p.web) + '" target="_blank" rel="noopener">View on the journal site' + EXT.replace("<svg", '<svg class="pb-ic"') + "</a>" : "");
    $("[data-pb-pos]").textContent = (at + 1) + " / " + list.length;
    box.querySelector('[data-pb-step="-1"]').disabled = at === 0;
    box.querySelector('[data-pb-step="1"]').disabled = at === list.length - 1;
    var sc = $("[data-pb-scroll]"); sc.scrollTop = 0; progress();
    var body = $("[data-pb-r-body]"); body.classList.remove("is-in"); void body.offsetWidth; body.classList.add("is-in");
    if (history.replaceState) history.replaceState(null, "", "#paper-" + p.n);
  };
  var progress = function () {
    var sc = $("[data-pb-scroll]"), max = sc.scrollHeight - sc.clientHeight;
    $("[data-pb-progress]").style.transform = "scaleX(" + (max > 0 ? sc.scrollTop / max : 1).toFixed(3) + ")";
  };
  var openPaper = function (n, from) {
    var i = -1; list.forEach(function (p, j) { if (p.n === n) i = j; });
    if (i < 0) { list = P.slice(); list.forEach(function (p, j) { if (p.n === n) i = j; }); }
    if (i < 0) return;
    at = i; lastFocus = from || document.activeElement; fill();
    box.hidden = false; document.documentElement.classList.add("pb-locked");
    requestAnimationFrame(function () { box.classList.add("is-open"); });
    setTimeout(function () { box.querySelector(".pb-reader__close").focus({ preventScroll: true }); }, 60);
  };
  var close = function () {
    box.classList.remove("is-open"); document.documentElement.classList.remove("pb-locked");
    setTimeout(function () { box.hidden = true; }, reduce ? 0 : 450);
    if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };
  if (box) {
    $("[data-pb-scroll]").addEventListener("scroll", progress, { passive: true });
    box.addEventListener("click", function (e) {
      if (e.target.closest("[data-pb-close]")) close();
      var st = e.target.closest("[data-pb-step]");
      if (st && !st.disabled) { at = Math.max(0, Math.min(list.length - 1, at + +st.dataset.pbStep)); fill(); }
    });
    document.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight" && at < list.length - 1) { at++; fill(); }
      else if (e.key === "ArrowLeft" && at > 0) { at--; fill(); }
      else if (e.key === "Tab") { // keep focus inside the panel
        var f = [].slice.call(box.querySelectorAll("button:not([disabled]), a[href]")), a = f.indexOf(document.activeElement);
        if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* ---------- key findings ---------- */
  var fwrap = document.querySelector("[data-pb-findings]");
  if (fwrap) {
    P.filter(function (p) { return p.stat; }).forEach(function (p, i) {
      var fl = p.findLook || LOOK(p);
      var li = document.createElement("li"); li.className = "pb-find pb-look--" + fl; li.style.setProperty("--i", i);
      var num = parseFloat(p.stat[0]), suf = p.stat[0].replace(/[0-9.]/g, "");
      li.innerHTML = '<button type="button"><span class="pb-find__art" aria-hidden="true">' + cover(p, fl) + '</span>' +
        '<b class="pb-find__num"><span data-pb-num="' + num + '">0</span>' + esc(suf) + '</b><span class="pb-find__lbl">' + esc(p.stat[1]) + '</span>' +
        '<span class="pb-find__src">Publication ' + pad(p.n) + ' · ' + esc(p.type) + '</span><span class="pb-find__go">Read the abstract ' + ARROW + '</span></button>';
      li.querySelector("button").setAttribute("aria-label", p.stat[0] + " " + p.stat[1] + ". Open publication " + p.n + ": " + p.title);
      li.querySelector("button").addEventListener("click", function () { openPaper(p.n, this); });
      fwrap.appendChild(li);
    });
    var countUp = function () {
      fwrap.classList.add("is-on");
      fwrap.querySelectorAll("[data-pb-num]").forEach(function (el) {
        var to = +el.dataset.pbNum, t0 = performance.now(), dur = 1600;
        if (reduce) { el.textContent = to; return; }
        var tick = function (t) { var k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
        setTimeout(function () { el.textContent = to; }, dur + 400); // final value even if frames are throttled
      });
    };
    if ("IntersectionObserver" in window) {
      var fo = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { countUp(); fo.disconnect(); } }, { threshold: .25 }); fo.observe(fwrap);
    } else countUp();
  }

  /* ---------- library ---------- */
  var grid = document.querySelector("[data-pb-grid]"), chips = document.querySelector("[data-pb-chips]"), cnt = document.querySelector("[data-pb-count]");
  var filter = "all";
  var seen = "IntersectionObserver" in window && !reduce ? new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); seen.unobserve(en.target); } });
  }, { threshold: .1, rootMargin: "0px 0px -5% 0px" }) : null;
  var card = function (p, i) {
    return '<article class="pb-card pb-look--' + LOOK(p) + (seen ? " pb-enter" : "") + '" style="--k:' + (i % 3) + '" data-n="' + p.n + '">' +
      '<button type="button" class="pb-card__open" aria-label="Read the abstract: ' + esc(p.title) + '"></button>' +
      '<div class="pb-card__cover" aria-hidden="true"><span class="pb-card__art">' + cover(p) + '</span><span class="pb-card__no">' + pad(p.n) + '</span>' +
      '<span class="pb-card__paper"><img src="' + IMG(p) + '" alt="" width="768" height="768" loading="lazy" decoding="async"></span><span class="pb-card__fold"></span></div>' +
      '<div class="pb-card__body"><span class="pb-card__type"><i></i>' + esc(p.type) + '</span>' +
      '<h3 class="pb-card__title">' + esc(p.title) + '</h3>' +
      '<p class="pb-card__ex">' + esc(p.s[p.s.length > 1 && /Conclusion/.test(p.s[p.s.length - 1][0]) ? p.s.length - 1 : 0][1]) + '</p>' +
      '<div class="pb-card__tags">' + p.tags.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + '</div></div>' +
      '<div class="pb-card__foot"><span class="pb-card__read">Read abstract ' + ARROW + '</span>' +
      '<a class="pb-card__pdf" href="' + esc(p.pdf) + '" target="_blank" rel="noopener" aria-label="Full paper (PDF): ' + esc(p.title) + '">' + PDF + 'PDF</a></div></article>';
  };
  var render = function () {
    list = P.filter(function (p) { return filter === "all" || p.topics.indexOf(filter) >= 0; });
    grid.innerHTML = list.map(card).join("");
    if (seen) grid.querySelectorAll(".pb-card").forEach(function (c) { seen.observe(c); });
    cnt.textContent = list.length === P.length ? "Showing all " + P.length + " papers" : "Showing " + list.length + " of " + P.length + " papers";
  };
  if (grid && chips) {
    var ind = chips.querySelector(".pb-chips__ind");
    T.forEach(function (t) {
      var n = t.key === "all" ? P.length : P.filter(function (p) { return p.topics.indexOf(t.key) >= 0; }).length;
      var b = document.createElement("button"); b.type = "button"; b.className = "pb-chip" + (t.key === "all" ? " is-active" : ""); b.dataset.f = t.key;
      b.setAttribute("aria-pressed", t.key === "all"); b.innerHTML = esc(t.name) + " <span>" + n + "</span>";
      chips.appendChild(b);
    });
    var moveInd = function () {
      var a = chips.querySelector(".pb-chip.is-active"); if (!a) return;
      ind.style.width = a.offsetWidth + "px"; ind.style.height = a.offsetHeight + "px"; ind.style.transform = "translate(" + a.offsetLeft + "px," + a.offsetTop + "px)";
    };
    chips.addEventListener("click", function (e) {
      var c = e.target.closest(".pb-chip"); if (!c) return;
      filter = c.dataset.f;
      chips.querySelectorAll(".pb-chip").forEach(function (x) { var on = x === c; x.classList.toggle("is-active", on); x.setAttribute("aria-pressed", on); });
      moveInd(); render();
    });
    grid.addEventListener("click", function (e) {
      if (e.target.closest(".pb-card__pdf")) return;
      var c = e.target.closest(".pb-card"); if (c) openPaper(+c.dataset.n, c.querySelector(".pb-card__open"));
    });
    grid.addEventListener("pointermove", function (e) {
      var c = e.target.closest(".pb-card"); if (!c) return;
      var b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      c.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      if (!reduce && e.pointerType === "mouse") { c.style.setProperty("--ry", ((x - .5) * 7).toFixed(2) + "deg"); c.style.setProperty("--rx", ((.5 - y) * 5).toFixed(2) + "deg"); }
    });
    grid.addEventListener("pointerout", function (e) {
      var c = e.target.closest(".pb-card"); if (!c || c.contains(e.relatedTarget)) return;
      c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg");
    });
    addEventListener("resize", moveInd, { passive: true });
    render(); moveInd(); setTimeout(moveInd, 500);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd);
  }

  /* ---------- deep link: publications.html#paper-4 opens that paper ---------- */
  var fromHash = function () { var m = /^#paper-(\d+)$/.exec(location.hash); if (m) openPaper(+m[1]); };
  addEventListener("hashchange", fromHash); fromHash();
})();
