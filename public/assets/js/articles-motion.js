/* Articles page (articles.html) — built from window.MEDICA_BLOG / MEDICA_BLOG_TOPICS (assets/js/articles-data.js).
   - hero: drifting topic words behind; a 3D deck of the four latest articles that shuffles every few seconds (pauses on hover/focus)
   - topic ribbon: all topics gliding past; clicking one filters the library
   - library: topic chips with a sliding indicator, newest/oldest sort, live search with highlights, all articles shown at once
     in a magazine grid (the first result is a wide feature card); cards wipe in as they scroll into view
   Articles open in full on medicastemcells.com. Styles: assets/css/articles-motion.css (prefix ar-). */
(function () {
  "use strict";
  var B = window.MEDICA_BLOG || [], T = window.MEDICA_BLOG_TOPICS || [];
  if (!B.length) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SITE = "https://medicastemcells.com/";
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var date = function (d) { var p = d.split("-"); return +p[2] + " " + MON[+p[1] - 1] + " " + p[0]; };
  var NAME = {}; T.forEach(function (t) { NAME[t.key] = t.name; });
  var short = function (k) { return { cells: "Regenerative", hipback: "Hip & back", hands: "Hand & foot", health: "Joint health", sports: "Sports" }[k] || NAME[k]; };
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var url = function (a) { return a.s + ".html"; };   // each article has its own page (built by .claude/build-articles.cjs)
  var count = function (k) { return k === "all" ? B.length : B.filter(function (a) { return a.k === k; }).length; };

  /* ---------- counters ---------- */
  var set = function (sel, v) { document.querySelectorAll(sel).forEach(function (e) { e.textContent = v; }); };
  set("[data-ar-total]", B.length);
  set("[data-ar-topics]", T.length - 1);
  set("[data-ar-avg]", Math.round(B.reduce(function (s, a) { return s + a.m; }, 0) / B.length));

  /* ---------- hero: drifting words ---------- */
  var words = document.querySelector("[data-ar-words]");
  if (words) {
    ["Knee", "PRP", "Recovery", "Cartilage", "Shoulder", "Stem cells", "Sports", "Arthritis", "Tendons", "Hip", "Healing", "Meniscus"].forEach(function (w, i) {
      var s = document.createElement("span"); s.textContent = w;
      s.style.cssText = "--x:" + ((i * 37) % 92 + 2) + "%;--y:" + ((i * 53) % 84 + 6) + "%;--d:" + (-i * 2.3) + "s;--s:" + (0.7 + (i % 4) * 0.22);
      words.appendChild(s);
    });
  }

  /* ---------- hero: deck of the latest articles ---------- */
  var deck = document.querySelector("[data-ar-deck]");
  if (deck) {
    var cards = deck.querySelector("[data-ar-deck-cards]"), dots = deck.querySelector("[data-ar-deck-dots]"), latest = B.slice(0, 4), front = 0, timer = 0, paused = false;
    cards.innerHTML = latest.map(function (a, i) {
      return '<a class="ar-dcard" href="' + url(a) + '" data-i="' + i + '">' +
        '<span class="ar-dcard__img"><img src="' + a.i + '" alt="" width="720" height="480" decoding="async"' + (i ? ' loading="lazy"' : "") + '></span>' +
        '<span class="ar-dcard__body"><span class="ar-dcard__meta"><b>' + esc(short(a.k)) + '</b>' + date(a.d) + ' · ' + a.m + ' min read</span>' +
        '<span class="ar-dcard__title">' + esc(a.t) + '</span><span class="ar-dcard__go">Read the article ' + ARROW + '</span></span>' +
        '<span class="ar-dcard__timer"><i></i></span></a>';
    }).join("");
    dots.innerHTML = latest.map(function (a, i) { return '<button type="button" aria-label="Show: ' + esc(a.t) + '"><i></i></button>'; }).join("");
    var place = function () {
      [].forEach.call(cards.children, function (c, i) {
        var pos = (i - front + latest.length) % latest.length;
        c.style.setProperty("--pos", pos); c.classList.toggle("is-front", pos === 0);
        c.setAttribute("tabindex", pos === 0 ? "0" : "-1"); c.setAttribute("aria-hidden", pos === 0 ? "false" : "true");
      });
      [].forEach.call(dots.children, function (d, i) { d.classList.toggle("is-on", i === front); d.setAttribute("aria-pressed", i === front); });
      deck.classList.remove("is-tick"); void deck.offsetWidth; deck.classList.add("is-tick");
    };
    var go = function (i) { front = (i + latest.length) % latest.length; place(); };
    var run = function () { clearInterval(timer); if (!reduce) timer = setInterval(function () { if (!paused && !document.hidden) go(front + 1); }, 5200); };
    dots.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { go([].indexOf.call(dots.children, b)); run(); } });
    // a click on a card behind the front one brings it forward instead of opening it
    cards.addEventListener("click", function (e) { var c = e.target.closest(".ar-dcard"); if (c && !c.classList.contains("is-front")) { e.preventDefault(); go(+c.dataset.i); run(); } });
    ["pointerenter", "focusin"].forEach(function (ev) { deck.addEventListener(ev, function () { paused = true; deck.classList.add("is-paused"); }); });
    ["pointerleave", "focusout"].forEach(function (ev) { deck.addEventListener(ev, function () { paused = false; deck.classList.remove("is-paused"); }); });
    place(); run();
  }

  /* ---------- library ---------- */
  var grid = document.querySelector("[data-ar-grid]"), chips = document.querySelector("[data-ar-chips]"), cnt = document.querySelector("[data-ar-count]");
  var sortBtn = document.querySelector("[data-ar-sort]"), empty = document.querySelector("[data-ar-empty]"), search = document.querySelector("[data-ar-search]");
  var filter = "all", query = "", newest = true;
  var mark = function (s) {
    s = esc(s); if (!query) return s;
    return s.replace(new RegExp("(" + esc(query).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>");
  };
  var seen = "IntersectionObserver" in window && !reduce ? new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); seen.unobserve(en.target); } });
  }, { threshold: .08, rootMargin: "0px 0px -4% 0px" }) : null;
  var card = function (a, i) {
    var ring = Math.min(1, a.m / 15);
    return '<a class="ar-card ar-t--' + a.k + (i === 0 ? " ar-card--lead" : "") + (seen ? " ar-enter" : "") + '" href="' + url(a) + '" style="--k:' + (i % 3) + '">' +
      '<span class="ar-card__media"><img src="' + a.i + '" alt="' + esc(a.alt) + '" width="720" height="480" loading="lazy" decoding="async"><span class="ar-card__shade"></span>' +
      '<span class="ar-card__topic">' + esc(short(a.k)) + '</span></span>' +
      '<span class="ar-card__body"><span class="ar-card__meta"><time datetime="' + a.d + '">' + date(a.d) + '</time>' +
      '<span class="ar-card__time"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/><circle class="is-fill" cx="10" cy="10" r="8" style="--r:' + ring.toFixed(2) + '"/></svg>' + a.m + ' min read</span></span>' +
      '<span class="ar-card__title"><span>' + mark(a.t) + '</span></span><span class="ar-card__ex">' + mark(a.x) + '</span>' +
      '<span class="ar-card__go">Read article ' + ARROW + '<span class="sr-only"> (opens medicastemcells.com in a new tab)</span></span></span></a>';
  };
  var render = function () {
    var q = query.toLowerCase();
    var list = B.filter(function (a) { return (filter === "all" || a.k === filter) && (!q || a.t.toLowerCase().indexOf(q) >= 0 || a.x.toLowerCase().indexOf(q) >= 0); });
    if (!newest) list = list.slice().reverse();
    grid.innerHTML = list.map(card).join("");
    if (seen) grid.querySelectorAll(".ar-card").forEach(function (c) { seen.observe(c); });
    empty.hidden = list.length > 0; empty.querySelector("[data-ar-term]").textContent = query;
    cnt.textContent = list.length === B.length ? "Showing all " + B.length + " articles" : "Showing " + list.length + " of " + B.length + " articles";
  };
  var moveInd = function () {
    var ind = chips.querySelector(".ar-chips__ind"), a = chips.querySelector(".ar-chip.is-active"); if (!a) return;
    ind.style.width = a.offsetWidth + "px"; ind.style.height = a.offsetHeight + "px"; ind.style.transform = "translate(" + a.offsetLeft + "px," + a.offsetTop + "px)";
  };
  var setFilter = function (k) {
    filter = k;
    chips.querySelectorAll(".ar-chip").forEach(function (x) { var on = x.dataset.f === k; x.classList.toggle("is-active", on); x.setAttribute("aria-pressed", on); if (on && x.scrollIntoView && chips.scrollWidth > chips.clientWidth) chips.scrollLeft = x.offsetLeft - 20; });
    moveInd(); render();
  };
  if (grid && chips) {
    T.forEach(function (t) {
      var n = count(t.key); if (!n) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "ar-chip" + (t.key === "all" ? " is-active" : ""); b.dataset.f = t.key;
      b.setAttribute("aria-pressed", t.key === "all"); b.innerHTML = esc(t.name) + " <span>" + n + "</span>";
      chips.appendChild(b);
    });
    chips.addEventListener("click", function (e) { var c = e.target.closest(".ar-chip"); if (c) setFilter(c.dataset.f); });
    // articles.html?topic=knee (the topic link on each article page) opens with that topic chosen
    var askT = new URLSearchParams(location.search).get("topic");
    if (askT && T.some(function (t) { return t.key === askT; })) requestAnimationFrame(function () { setFilter(askT); });
    sortBtn.addEventListener("click", function () {
      newest = !newest; sortBtn.classList.toggle("is-old", !newest);
      sortBtn.querySelector("span").textContent = newest ? "Newest first" : "Oldest first";
      sortBtn.setAttribute("aria-label", "Sort: " + (newest ? "newest" : "oldest") + " first");
      render();
    });
    grid.addEventListener("pointermove", function (e) {
      var c = e.target.closest(".ar-card"); if (!c) return;
      var r = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
    addEventListener("resize", moveInd, { passive: true });
    render(); moveInd(); setTimeout(moveInd, 500);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd);
  }

  /* ---------- search ---------- */
  if (search) {
    if (matchMedia("(max-width: 600px)").matches) search.placeholder = "Search " + B.length + " articles";
    var t0 = 0, lib = document.getElementById("library");
    search.addEventListener("input", function () { clearTimeout(t0); t0 = setTimeout(function () { query = search.value.trim(); render(); }, 140); });
    search.form.addEventListener("submit", function (e) {
      e.preventDefault(); query = search.value.trim(); render();
      if (lib) window.scrollTo({ top: lib.getBoundingClientRect().top + scrollY - 60, behavior: reduce ? "auto" : "smooth" });
    });
    addEventListener("keydown", function (e) {
      if (e.key === "/" && !/input|textarea|select/i.test((document.activeElement || {}).tagName || "")) { e.preventDefault(); search.focus(); }
    });
  }

  /* ---------- topic ribbon ---------- */
  var ribbon = document.querySelector("[data-ar-ribbon]");
  if (ribbon) {
    var items = T.filter(function (t) { return t.key !== "all" && count(t.key); });
    var one = items.map(function (t) { return '<button type="button" data-f="' + t.key + '" class="ar-t--' + t.key + '"><i></i>' + esc(t.name) + ' <span>' + count(t.key) + '</span></button>'; }).join("");
    ribbon.innerHTML = '<div class="ar-ribbon__set">' + one + '</div><div class="ar-ribbon__set" aria-hidden="true">' + one.replace(/<button /g, '<button tabindex="-1" ') + '</div>';
    ribbon.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (search && query) { search.value = ""; query = ""; }
      setFilter(b.dataset.f);
      var lib2 = document.getElementById("library");
      if (lib2) window.scrollTo({ top: lib2.getBoundingClientRect().top + scrollY - 60, behavior: reduce ? "auto" : "smooth" });
    });
  }
})();
