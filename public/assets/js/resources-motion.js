/* Resources landing page (resources.html). Reads the same data as the three resource pages:
   MEDICA_FAQS / MEDICA_FAQ_TOPICS (faq-data.js), MEDICA_PUBS (pub-data.js), MEDICA_BLOG / MEDICA_BLOG_TOPICS (articles-data.js).
   - hero: one search across all FAQs, papers and articles (grouped results, arrow keys + Enter), quick "try" chips, live counts on the orb
   - doors: FAQ card types out questions in turn; research card fans the paper covers; articles card runs a feed of the latest posts
   - articles bento (latest five), research findings that count up + a draggable shelf of papers, FAQ topic tabs with an accordion
   Links go deep: faq.html#q-..., publications.html#paper-N, articles open on medicastemcells.com. Styles: resources-motion.css (prefix rs-). */
(function () {
  "use strict";
  var FAQ = window.MEDICA_FAQS || [], FT = window.MEDICA_FAQ_TOPICS || [], PUB = window.MEDICA_PUBS || [], BLOG = window.MEDICA_BLOG || [], BT = window.MEDICA_BLOG_TOPICS || [];
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var date = function (d) { var p = d.split("-"); return +p[2] + " " + MON[+p[1] - 1] + " " + p[0]; };
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var OUT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>';
  // same ids as faq-motion.js, so faq.html#<id> opens that question
  var fid = function (q) { return "q-" + q.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60); };
  var plain = function (s) { return String(s).replace(/^•\s*/, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"); };
  var md = function (s) { return esc(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (m, t, h) { return '<a href="' + h + '">' + t + "</a>"; }); };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var PIMG = function (p) { return p.img || "assets/img/publications/paper-" + pad(p.n) + ".webp"; };
  var BURL = function (a) { return "https://medicastemcells.com/" + a.s + "/"; };
  var BNAME = {}; BT.forEach(function (t) { BNAME[t.key] = t.name; });
  var bshort = function (k) { return { cells: "Regenerative", hipback: "Hip & back", hands: "Hand & foot", health: "Joint health", sports: "Sports" }[k] || BNAME[k] || k; };
  var seenIO = function (cb, opts) { return "IntersectionObserver" in window ? new IntersectionObserver(function (es, o) { es.forEach(function (en) { if (en.isIntersecting) { cb(en.target); o.unobserve(en.target); } }); }, opts || { threshold: .15 }) : null; };

  /* ---------- live counts ---------- */
  var N = { faq: FAQ.length, pub: PUB.length, art: BLOG.length };
  $$("[data-rs-n]").forEach(function (e) { if (N[e.dataset.rsN]) e.textContent = N[e.dataset.rsN]; });

  /* ---------- orb: parallax with the pointer ---------- */
  var orb = $("[data-rs-orb]");
  if (orb && !reduce && matchMedia("(pointer: fine)").matches) {
    var hero = $(".rs-hero");
    hero.addEventListener("pointermove", function (e) {
      var r = orb.getBoundingClientRect();
      orb.style.setProperty("--px", ((e.clientX - r.left) / r.width - .5).toFixed(3));
      orb.style.setProperty("--py", ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
    hero.addEventListener("pointerleave", function () { orb.style.setProperty("--px", 0); orb.style.setProperty("--py", 0); });
  }

  /* ---------- search across everything ---------- */
  var INDEX = [];
  FAQ.forEach(function (f) { INDEX.push({ g: "faq", t: f.q, sub: plain(f.a[0] || ""), hay: (f.q + " " + f.a.map(plain).join(" ")).toLowerCase(), href: "faq.html#" + fid(f.q) }); });
  PUB.forEach(function (p) { INDEX.push({ g: "pub", t: p.title, sub: p.type + (p.journal ? " · " + p.journal : ""), hay: (p.title + " " + (p.tags || []).join(" ") + " " + (p.keys || []).join(" ") + " " + p.type).toLowerCase(), href: "publications.html#paper-" + p.n }); });
  BLOG.forEach(function (a) { INDEX.push({ g: "art", t: a.t, sub: date(a.d) + " · " + a.m + " min read", hay: (a.t + " " + a.x + " " + (BNAME[a.k] || "")).toLowerCase(), href: BURL(a), ext: true }); });
  var GROUP = { faq: "Questions", pub: "Research", art: "Articles" };
  var input = $("[data-rs-search]"), box = $("[data-rs-results]"), find = $("[data-rs-find]"), active = -1, hits = [];
  var hl = function (s, words) {
    s = esc(s); words.forEach(function (w) { s = s.replace(new RegExp("(" + esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>"); }); return s;
  };
  var close = function () { box.hidden = true; input.setAttribute("aria-expanded", "false"); find.classList.remove("is-open"); active = -1; };
  var paint = function () {
    $$(".rs-hit", box).forEach(function (h, i) { h.classList.toggle("is-on", i === active); h.setAttribute("aria-selected", i === active); });
    if (active >= 0) { var on = $$(".rs-hit", box)[active]; input.setAttribute("aria-activedescendant", on.id); on.scrollIntoView({ block: "nearest" }); } else input.removeAttribute("aria-activedescendant");
  };
  var search = function () {
    var q = input.value.trim().toLowerCase(); if (q.length < 2) { close(); return; }
    var words = q.split(/\s+/).filter(Boolean);
    var res = { faq: [], pub: [], art: [] };
    INDEX.forEach(function (it) { if (words.every(function (w) { return it.hay.indexOf(w) >= 0; })) res[it.g].push(it); });
    ["faq", "pub", "art"].forEach(function (g) { res[g].sort(function (a, b) { return (b.t.toLowerCase().indexOf(words[0]) >= 0) - (a.t.toLowerCase().indexOf(words[0]) >= 0); }); });
    hits = []; var html = "", total = res.faq.length + res.pub.length + res.art.length;
    ["faq", "pub", "art"].forEach(function (g) {
      if (!res[g].length) return;
      html += '<div class="rs-grp rs-grp--' + g + '"><p class="rs-grp__h">' + GROUP[g] + " <span>" + res[g].length + "</span></p>";
      res[g].slice(0, 4).forEach(function (it) {
        var i = hits.push(it) - 1;
        html += '<a class="rs-hit" role="option" id="rs-hit-' + i + '" href="' + it.href + '"' + (it.ext ? ' target="_blank" rel="noopener"' : "") + '><b>' + hl(it.t, words) + "</b><small>" + esc(it.sub.length > 110 ? it.sub.slice(0, 108) + "…" : it.sub) + "</small></a>";
      });
      html += "</div>";
    });
    box.innerHTML = total ? '<p class="rs-results__n">' + total + " result" + (total === 1 ? "" : "s") + "</p>" + html
      : '<p class="rs-results__none">Nothing matches “' + esc(input.value.trim()) + '”. Try a shorter word, or <a href="book.html">ask our team directly</a>.</p>';
    box.hidden = false; input.setAttribute("aria-expanded", "true"); find.classList.add("is-open"); active = -1; paint();
  };
  if (input) {
    if (matchMedia("(max-width: 600px)").matches) input.placeholder = "Search all resources";
    var t0 = 0;
    input.addEventListener("input", function () { clearTimeout(t0); t0 = setTimeout(search, 120); });
    input.addEventListener("focus", function () { if (input.value.trim().length > 1) search(); });
    input.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "ArrowDown") { e.preventDefault(); active = Math.min(hits.length - 1, active + 1); paint(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); active = Math.max(-1, active - 1); paint(); }
      else if (e.key === "Escape") { close(); }
    });
    input.form.addEventListener("submit", function (e) {
      e.preventDefault(); var go = $$(".rs-hit", box)[active < 0 ? 0 : active]; if (go) go.click();
    });
    document.addEventListener("pointerdown", function (e) { if (!find.contains(e.target)) close(); });
    find.addEventListener("focusout", function () { setTimeout(function () { if (!find.contains(document.activeElement)) close(); }, 0); });
    addEventListener("keydown", function (e) {
      if (e.key === "/" && !/input|textarea|select/i.test((document.activeElement || {}).tagName || "")) { e.preventDefault(); input.focus(); }
    });
    var tryBox = $("[data-rs-try]");
    ["Is it painful?", "Recovery time", "PRP", "Knee", "Shoulder"].forEach(function (w) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = w;
      b.addEventListener("click", function () { input.value = w.replace(/\?$/, ""); input.focus(); search(); });
      tryBox.appendChild(b);
    });
  }

  /* ---------- door 1: questions typed out in turn ---------- */
  var qEl = $("[data-rs-qa-q]"), aEl = $("[data-rs-qa-a]");
  if (qEl && FAQ.length) {
    var picks = FAQ.filter(function (f) { return f.q.length < 52 && f.q.slice(-1) === "?"; }), qi = 0, typing = 0, door1 = qEl.closest(".rs-door"), hold = false;
    door1.addEventListener("pointerenter", function () { hold = true; }); door1.addEventListener("pointerleave", function () { hold = false; });
    var showQ = function () {
      var f = picks[qi % picks.length], txt = f.q, n = 0, ans = plain(f.a[0]); qi++;
      aEl.classList.remove("is-on"); aEl.textContent = ans.length > 120 ? ans.slice(0, ans.lastIndexOf(" ", 118)) + "…" : ans;
      if (reduce) { qEl.textContent = txt; aEl.classList.add("is-on"); return; }
      clearInterval(typing); qEl.textContent = ""; qEl.classList.add("is-typing");
      typing = setInterval(function () {
        qEl.textContent = txt.slice(0, ++n);
        if (n >= txt.length) { clearInterval(typing); qEl.classList.remove("is-typing"); setTimeout(function () { aEl.classList.add("is-on"); }, 200); }
      }, 34);
    };
    showQ();
    if (!reduce) setInterval(function () { if (!hold && !document.hidden) showQ(); }, 5600);
  }

  /* ---------- door 2: fanned paper covers ---------- */
  var fan = $("[data-rs-fan]");
  if (fan) fan.innerHTML = PUB.slice(0, 5).map(function (p, i) { return '<img src="' + PIMG(p) + '" alt="" width="768" height="768" loading="lazy" decoding="async" style="--i:' + (i - 2) + '">'; }).join("");

  /* ---------- door 3: feed of the latest articles ---------- */
  var feed = $("[data-rs-feed]");
  if (feed) {
    var row = BLOG.slice(0, 8).map(function (a) { return '<span class="rs-feed__item"><img src="' + a.i + '" alt="" width="720" height="480" loading="lazy" decoding="async"><span><b>' + esc(a.t) + "</b><small>" + bshort(a.k) + " · " + a.m + " min</small></span></span>"; }).join("");
    feed.innerHTML = row + row;
  }

  /* doors: rise in, and a light that follows the pointer */
  var doors = $("[data-rs-doors]");
  if (doors) {
    $$(".rs-door", doors).forEach(function (d) {
      d.addEventListener("pointermove", function (e) {
        var r = d.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        d.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); d.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        if (e.pointerType === "mouse" && !reduce) { d.style.setProperty("--rx", ((.5 - y) * 6).toFixed(2) + "deg"); d.style.setProperty("--ry", ((x - .5) * 8).toFixed(2) + "deg"); }
      });
      d.addEventListener("pointerleave", function () { d.style.setProperty("--rx", "0deg"); d.style.setProperty("--ry", "0deg"); });
    });
    var io0 = seenIO(function () { doors.classList.add("is-in"); }, { threshold: .1 });
    if (io0 && !reduce) io0.observe(doors); else doors.classList.add("is-in");
  }

  /* ---------- articles bento ---------- */
  var bento = $("[data-rs-bento]");
  if (bento) {
    bento.innerHTML = BLOG.slice(0, 5).map(function (a, i) {
      return '<a class="rs-post' + (i === 0 ? " rs-post--big" : "") + ' ar-t--' + a.k + '" href="' + BURL(a) + '" target="_blank" rel="noopener" style="--k:' + i + '">' +
        '<span class="rs-post__img"><img src="' + a.i + '" alt="' + esc(a.alt || "") + '" width="720" height="480" loading="lazy" decoding="async"></span>' +
        '<span class="rs-post__body"><span class="rs-post__meta"><i>' + esc(bshort(a.k)) + "</i>" + date(a.d) + " · " + a.m + " min read</span>" +
        '<span class="rs-post__title">' + esc(a.t) + "</span>" + (i === 0 ? '<span class="rs-post__ex">' + esc(a.x) + "</span>" : "") +
        '<span class="rs-post__go">Read article ' + OUT + '<span class="sr-only"> (opens medicastemcells.com in a new tab)</span></span></span></a>';
    }).join("");
    var io1 = seenIO(function () { bento.classList.add("is-in"); }, { threshold: .1 });
    if (io1 && !reduce) io1.observe(bento); else bento.classList.add("is-in");
  }
  var topics = $("[data-rs-topics]");
  if (topics) {
    BT.filter(function (t) { return t.key !== "all"; }).map(function (t) { return { t: t, n: BLOG.filter(function (a) { return a.k === t.key; }).length }; })
      .filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; }).forEach(function (x) {
        var a = document.createElement("a"); a.href = "articles.html"; a.className = "ar-t--" + x.t.key;
        a.innerHTML = "<i></i>" + esc(x.t.name) + " <span>" + x.n + "</span>"; topics.appendChild(a);
      });
  }

  /* ---------- research: findings that count up + shelf of papers ---------- */
  var stats = $("[data-rs-stats]");
  if (stats) {
    var withStat = PUB.filter(function (p) { return p.stat; }).slice(0, 3);
    stats.innerHTML = withStat.map(function (p, i) {
      var m = /^([\d.]+)(.*)$/.exec(p.stat[0]) || [0, p.stat[0], ""];
      return '<li style="--k:' + i + '"><a href="publications.html#paper-' + p.n + '"><b><span data-to="' + m[1] + '">' + (reduce ? m[1] : "0") + "</span>" + esc(m[2]) + "</b><span>" + esc(p.stat[1]) + '</span><small>' + esc(p.title) + "</small></a></li>";
    }).join("");
    var countUp = function () {
      stats.classList.add("is-in");
      $$("[data-to]", stats).forEach(function (el) {
        var to = parseFloat(el.dataset.to), t1 = performance.now(), dur = 1600;
        if (reduce) { el.textContent = to; return; }
        (function step(now) { var k = Math.min(1, (now - t1) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t1);
      });
    };
    var io2 = seenIO(countUp, { threshold: .4 });
    if (io2) io2.observe(stats); else countUp();
  }
  var shelf = $("[data-rs-shelf]"), bar = $("[data-rs-shelf-bar]");
  if (shelf) {
    shelf.innerHTML = PUB.map(function (p, i) {
      return '<a class="rs-paper" href="publications.html#paper-' + p.n + '" style="--k:' + i + '"><span class="rs-paper__img"><img src="' + PIMG(p) + '" alt="" width="768" height="768" loading="lazy" decoding="async"></span>' +
        '<span class="rs-paper__no">' + pad(p.n) + '</span><span class="rs-paper__type">' + esc(p.type) + '</span><span class="rs-paper__title">' + esc(p.title) + '</span><span class="rs-paper__go">Read the abstract ' + ARROW + "</span></a>";
    }).join("");
    var upd = function () { var max = shelf.scrollWidth - shelf.clientWidth; bar.style.transform = "scaleX(" + (max > 0 ? Math.max(.08, (shelf.scrollLeft + shelf.clientWidth) / shelf.scrollWidth) : 1) + ")"; };
    shelf.addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd, { passive: true }); upd();
    $$("[data-rs-shelf-step]").forEach(function (b) { b.addEventListener("click", function () { shelf.scrollBy({ left: +b.dataset.rsShelfStep * shelf.clientWidth * .8, behavior: reduce ? "auto" : "smooth" }); }); });
    // drag to scroll with a mouse (touch scrolls natively); a drag does not count as a click
    var down = false, sx = 0, sl = 0, moved = false;
    shelf.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = e.clientX; sl = shelf.scrollLeft; shelf.classList.add("is-drag"); });
    addEventListener("pointermove", function (e) { if (!down) return; var dx = e.clientX - sx; if (Math.abs(dx) > 5) moved = true; shelf.scrollLeft = sl - dx; });
    addEventListener("pointerup", function () { down = false; shelf.classList.remove("is-drag"); });
    shelf.addEventListener("click", function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
    shelf.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  /* ---------- FAQ tabs + accordion ---------- */
  var tabs = $("[data-rs-tabs]"), acc = $("[data-rs-acc]");
  if (tabs && acc) {
    var cur = FT[0] && FT[0].key;
    var moveInd = function () {
      var ind = $(".rs-tabs__ind", tabs), a = $(".rs-tab.is-on", tabs); if (!a) return;
      ind.style.width = a.offsetWidth + "px"; ind.style.height = a.offsetHeight + "px"; ind.style.transform = "translate(" + a.offsetLeft + "px," + a.offsetTop + "px)";
    };
    var renderAcc = function () {
      var list = FAQ.filter(function (f) { return f.t === cur; });
      acc.innerHTML = list.map(function (f, i) {
        var id = "rs-a-" + i, blocks = f.a.slice(0, 3), html = "", inList = false;
        blocks.forEach(function (b) {
          if (/^•/.test(b)) { if (!inList) { html += "<ul>"; inList = true; } html += "<li>" + md(b.replace(/^•\s*/, "")) + "</li>"; }
          else { if (inList) { html += "</ul>"; inList = false; } html += "<p>" + md(b) + "</p>"; }
        });
        if (inList) html += "</ul>";
        return '<div class="rs-q" style="--k:' + i + '"><h3><button type="button" aria-expanded="false" aria-controls="' + id + '"><span class="rs-q__n">' + pad(i + 1) + "</span><span class=\"rs-q__t\">" + esc(f.q) +
          '</span><span class="rs-q__pm" aria-hidden="true"></span></button></h3><div class="rs-q__a" id="' + id + '"><div class="rs-q__in">' + html +
          '<a class="rs-q__more" href="faq.html#' + fid(f.q) + '">Read the full answer ' + ARROW + "</a></div></div></div>";
      }).join("");
      acc.classList.remove("is-in"); void acc.offsetWidth; acc.classList.add("is-in");
    };
    FT.forEach(function (t, i) {
      var n = FAQ.filter(function (f) { return f.t === t.key; }).length; if (!n) return;
      var b = document.createElement("button"); b.type = "button"; b.className = "rs-tab" + (i === 0 ? " is-on" : ""); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", i === 0);
      b.dataset.k = t.key; b.innerHTML = esc(t.name) + " <span>" + n + "</span>"; tabs.appendChild(b);
    });
    tabs.addEventListener("click", function (e) {
      var b = e.target.closest(".rs-tab"); if (!b || b.dataset.k === cur) return; cur = b.dataset.k;
      $$(".rs-tab", tabs).forEach(function (x) { x.classList.toggle("is-on", x === b); x.setAttribute("aria-selected", x === b); });
      moveInd(); renderAcc();
    });
    acc.addEventListener("click", function (e) {
      var b = e.target.closest(".rs-q button"); if (!b) return;
      var q = b.closest(".rs-q"), open = !q.classList.contains("is-open");
      $$(".rs-q.is-open", acc).forEach(function (o) { if (o !== q) { o.classList.remove("is-open"); $("button", o).setAttribute("aria-expanded", "false"); } });
      q.classList.toggle("is-open", open); b.setAttribute("aria-expanded", open);
    });
    renderAcc(); moveInd(); setTimeout(moveInd, 500); addEventListener("resize", moveInd, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd);
  }
})();
