/* Patient stories page (markup: src/site/pages/patient-stories.html; styles: assets/css/patient-stories.css). Prefix ps-.
   Stories are window.MEDICA_WRITTEN (assets/js/testimonials.js, copied from https://medicastemcells.com/written-testimonials/),
   shown with their wording unchanged. Each entry: { q: text, n: name, d: date, a: space-separated areas }. */
(function () {
  "use strict";
  var DATA = (window.MEDICA_WRITTEN || []).map(function (t, i) { return { q: t.q, n: t.n, d: t.d, a: (t.a || "").trim(), ix: i }; });
  if (!DATA.length) return;
  var LABEL = { knee: "Knee", hip: "Hip", shoulder: "Shoulder", back: "Back", elbow: "Elbow", hand: "Hand & wrist", foot: "Foot & ankle" };
  var THEMES = [
    ["Less pain, or pain free", /pain[- ]?free|no (more )?pain|less pain|pain (has |is )?(gone|reduced|eased)|without (any )?pain|pain relief/i],
    ["Walking", /\bwalk/i],
    ["Would recommend it", /recommend/i],
    ["Staff and care", /\bstaff\b|friendly|professional|looked after|at ease/i],
    ["Sleep", /\bsleep|\bslept/i],
    ["Surgery or a replacement", /surgery|operation|replacement/i],
    ["Fewer painkillers", /pain ?killers|tablets|medication/i],
    ["Sport and hobbies", /golf|\bgym\b|running|hik(e|ing)|tennis|football|cycl|garden|danc|swim/i],
    ["Stairs", /stairs/i]
  ];
  var PAGE = 12, CLAMP = 300;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function clean(q) { return q.replace(/^\s*[“"]\s*/, "").replace(/\s*[”"]\s*$/, ""); }
  function initials(n) { var p = n.replace(/[^A-Za-zÀ-ɏ .'-]/g, "").split(/[\s.]+/).filter(Boolean); return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); }
  function has(t, k) { return (" " + t.a + " ").indexOf(" " + k + " ") >= 0; }
  function areas(t) { return t.a.split(" ").filter(function (k) { return LABEL[k]; }).map(function (k) { return LABEL[k]; }); }
  function count(k) { return k === "all" ? DATA.length : DATA.filter(function (t) { return has(t, k); }).length; }
  // split a story into its opening sentence (the "lede") and the rest
  function split(q) {
    var m = q.match(/^(.{30,190}?[.!?])(\s+|$)/);
    if (m) return [m[1], q.slice(m[0].length)];
    if (q.length <= 170) return [q, ""];
    var cut = q.lastIndexOf(" ", 140); if (cut < 60) cut = 140; // no early full stop: break at a word, the text carries on below
    return [q.slice(0, cut), q.slice(cut + 1)];
  }

  /* ---------- library ---------- */
  var lib = document.querySelector("[data-ps-library]");
  var state = { area: "all", re: null, q: "", shown: PAGE };
  var SEARCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>';
  function matches(t) { return (state.area === "all" || has(t, state.area)) && (!state.re || state.re.test(t.q)); }
  function mark(text) {
    var h = esc(text);
    if (!state.re) return h;
    var src = state.re.source, re = new RegExp("(" + src + ")", "gi");
    return esc(text).replace(re, "<mark>$1</mark>");
  }
  function card(t, k) {
    var c = clean(t.q), parts = split(c), long = c.length > CLAMP, ar = areas(t);
    var open = !!state.re; // when searching, show the whole story so the match is visible
    return '<article class="ps-card' + (k % 5 === 2 ? " ps-card--ink" : "") + (long ? " is-long" : "") + (open ? " is-open" : "") + '" style="--k:' + (k % PAGE) + '">' +
      '<span class="ps-card__qm" aria-hidden="true">“</span>' +
      '<header class="ps-card__top">' + (ar.length ? ar.map(function (a) { return '<span class="ps-tag">' + esc(a) + "</span>"; }).join("") : '<span class="ps-tag ps-tag--soft">Patient feedback</span>') +
        '<time>' + esc(t.d) + "</time></header>" +
      '<p class="ps-card__lede">' + mark(parts[0]) + "</p>" +
      (parts[1] ? '<div class="ps-card__rest"><p>' + mark(parts[1]) + "</p></div>" : "") +
      (long ? '<button type="button" class="ps-card__more" aria-expanded="' + open + '"><span>' + (open ? "Show less" : "Read the full story") + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' : "") +
      '<footer class="ps-card__by"><span class="ps-av">' + esc(initials(t.n)) + "</span><b>" + esc(t.n) + "</b></footer></article>";
  }
  function render() {
    var list = DATA.filter(matches);
    var grid = lib.querySelector(".ps-grid");
    grid.innerHTML = list.length ? list.slice(0, state.shown).map(card).join("")
      : '<div class="ps-empty"><b>No stories match that yet.</b><span>Try a different word, or clear the search.</span></div>';
    lib.querySelector(".ps-count").textContent = list.length
      ? "Showing " + Math.min(state.shown, list.length) + " of " + list.length + (list.length === 1 ? " story" : " stories")
      : "";
    lib.querySelector(".ps-more-btn").hidden = state.shown >= list.length;
    equalise();
  }
  // every closed card gets the height of the tallest closed card, so all the boxes match; an opened story can grow on its own
  function equalise() {
    var grid = lib.querySelector(".ps-grid");
    grid.style.removeProperty("--ps-h");
    var max = 0;
    grid.querySelectorAll(".ps-card:not(.is-open)").forEach(function (c) { max = Math.max(max, c.offsetHeight); });
    if (max) grid.style.setProperty("--ps-h", max + "px");
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (lib) equalise(); });
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (lib) equalise(); }, 150); });
  function chips() {
    var ks = ["all"].concat(Object.keys(LABEL).filter(function (k) { return count(k); }));
    return ks.map(function (k) {
      var on = k === state.area;
      return '<button type="button" class="ps-chip' + (on ? " is-on" : "") + '" data-ps-area="' + k + '" aria-pressed="' + on + '">' + (k === "all" ? "All stories" : LABEL[k]) + " <small>" + count(k) + "</small></button>";
    }).join("");
  }
  function setQuery(text, re) {
    state.q = text; state.re = re || (text.trim() ? new RegExp(text.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null);
    state.shown = PAGE;
    var inp = lib.querySelector(".ps-search input"); if (inp && inp.value !== text) inp.value = text;
    lib.querySelector(".ps-search").classList.toggle("has-q", !!text);
    render();
  }
  if (lib) {
    lib.innerHTML =
      '<div class="ps-tools">' +
        '<label class="ps-search">' + SEARCH + '<span class="sr-only">Search the stories</span><input type="search" placeholder="Search stories, e.g. stairs, sleep, golf" autocomplete="off"><button type="button" class="ps-search__clear" aria-label="Clear search">×</button></label>' +
        '<div class="ps-chips" role="group" aria-label="Filter stories by area">' + chips() + "</div>" +
      "</div>" +
      '<p class="ps-count" aria-live="polite"></p>' +
      '<div class="ps-grid"></div>' +
      '<div class="ps-morewrap"><button type="button" class="btn btn--light ps-more-btn">Show more stories</button></div>';
    var timer;
    lib.querySelector(".ps-search input").addEventListener("input", function (e) {
      var v = e.target.value; clearTimeout(timer); timer = setTimeout(function () { setQuery(v); }, 180);
    });
    lib.addEventListener("click", function (e) {
      var c = e.target.closest("[data-ps-area]");
      if (c) { state.area = c.getAttribute("data-ps-area"); state.shown = PAGE; lib.querySelector(".ps-chips").innerHTML = chips(); render(); return; }
      if (e.target.closest(".ps-search__clear")) { setQuery(""); lib.querySelector(".ps-search input").focus(); return; }
      if (e.target.closest(".ps-more-btn")) { state.shown += PAGE; render(); return; }
      var m = e.target.closest(".ps-card__more");
      if (m) {
        var cd = m.closest(".ps-card"), open = !cd.classList.contains("is-open");
        cd.classList.toggle("is-open", open); m.setAttribute("aria-expanded", open);
        m.querySelector("span").textContent = open ? "Show less" : "Read the full story";
        if (!open) { var top = cd.getBoundingClientRect().top; if (top < 90) window.scrollTo({ top: window.scrollY + top - 110, behavior: "instant" }); }
      }
    });
    lib.addEventListener("pointermove", function (e) {
      var cd = e.target.closest(".ps-card"); if (!cd) return;
      var r = cd.getBoundingClientRect(); cd.style.setProperty("--mx", (e.clientX - r.left) + "px"); cd.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
    render();
  }

  /* ---------- themes: phrase bars ---------- */
  var bars = document.querySelector("[data-ps-bars]");
  if (bars) {
    var rows = THEMES.map(function (th) { return { label: th[0], re: th[1], n: DATA.filter(function (t) { return th[1].test(t.q); }).length }; })
      .filter(function (r) { return r.n > 0; }).sort(function (a, b) { return b.n - a.n; });
    var max = rows[0] ? rows[0].n : 1;
    bars.innerHTML = rows.map(function (r, i) {
      return '<li style="--i:' + i + ";--p:" + (r.n / max * 100).toFixed(1) + '%"><button type="button" data-ps-theme="' + i + '">' +
        '<span class="ps-bar__label">' + esc(r.label) + "</span>" +
        '<span class="ps-bar__track"><span class="ps-bar__fill"></span></span>' +
        '<span class="ps-bar__n"><b data-to="' + r.n + '">0</b> stories</span>' +
        '<svg class="ps-bar__go" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg></button></li>';
    }).join("");
    var run = function () {
      bars.classList.add("is-in");
      bars.querySelectorAll("[data-to]").forEach(function (b, i) {
        var to = +b.getAttribute("data-to");
        if (reduce) { b.textContent = to; return; }
        var t0 = null, dur = 1200;
        var step = function (ts) { if (!t0) t0 = ts + i * 80; var p = Math.max(0, Math.min(1, (ts - t0) / dur)); b.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    };
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); run(); } }, { threshold: .25 });
      io.observe(bars);
    } else run();
    bars.addEventListener("click", function (e) {
      var b = e.target.closest("[data-ps-theme]"); if (!b || !lib) return;
      var r = rows[+b.getAttribute("data-ps-theme")];
      state.area = "all"; lib.querySelector(".ps-chips").innerHTML = chips();
      setQuery(r.label.toLowerCase(), r.re);
      var sec = document.getElementById("stories");
      window.scrollTo({ top: sec.getBoundingClientRect().top + window.scrollY - 70, behavior: reduce ? "auto" : "smooth" });
    });
  }
})();
