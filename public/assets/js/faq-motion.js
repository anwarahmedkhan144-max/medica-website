/* FAQ page (faq.html) — builds and animates everything from window.MEDICA_FAQS / MEDICA_FAQ_TOPICS (assets/js/faq-data.js).
   - hero orbit: popular questions float on turning rings; clicking one opens that answer
   - live search: filters as you type, highlights the matching words, "/" focuses the box
   - quick facts: five short facts from the answers, each opening the question it comes from
   - questions: grouped by topic, smooth open/close, copy-link, deep links (#q-...), "open all"
   - sticky rail: topic links with counts (scroll-spy), and a progress ring of how many answers you have opened
   Styles: assets/css/faq-motion.css (prefix fq-). */
(function () {
  "use strict";
  var FAQ = window.MEDICA_FAQS || [], TOPICS = window.MEDICA_FAQ_TOPICS || [];
  var groups = document.querySelector("[data-fq-groups]"); if (!groups || !FAQ.length) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var slug = function (s) { return "q-" + s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60); };
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  FAQ.forEach(function (f, i) { f.i = i; f.id = slug(f.q); });

  /* ---------- text: [link](href) + search highlight ---------- */
  var query = "";
  var mark = function (t) {
    var s = esc(t); if (!query) return s;
    var q = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return s.replace(new RegExp("(" + esc(q) + ")", "gi"), "<mark>$1</mark>");
  };
  var rich = function (t) {
    var out = "", re = /\[([^\]]+)\]\(([^)]+)\)/g, last = 0, m;
    while ((m = re.exec(t))) {
      out += mark(t.slice(last, m.index));
      var ext = /^https?:/.test(m[2]);
      out += '<a href="' + esc(m[2]) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + mark(m[1]) + "</a>";
      last = re.lastIndex;
    }
    return out + mark(t.slice(last));
  };
  var plain = function (t) { return t.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"); };
  var answer = function (f) {
    var html = "", list = [];
    var flush = function () { if (list.length) { html += '<ul class="fq-list">' + list.map(function (l) { return "<li>" + rich(l) + "</li>"; }).join("") + "</ul>"; list = []; } };
    f.a.forEach(function (b) { if (b.indexOf("• ") === 0) list.push(b.slice(2)); else { flush(); html += "<p>" + rich(b) + "</p>"; } });
    flush(); return html;
  };

  /* ---------- build the groups ---------- */
  var ICON = {
    treatment: '<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v6.5L5 18a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-8.5V3"/><path d="M7.5 14h9"/></svg>',
    safety: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    results: '<svg viewBox="0 0 24 24"><path d="M4 19h16"/><path d="M6 15l4-4 3 3 5-6"/><path d="M15 8h3v3"/></svg>',
    visit: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/><path d="M9 14.5l2 2 4-4"/></svg>'
  };
  var count = groups.querySelector("[data-fq-count]");
  var num = 0, items = [];
  TOPICS.forEach(function (tp, ti) {
    var list = FAQ.filter(function (f) { return f.t === tp.key; });
    var sec = document.createElement("section");
    sec.className = "fq-group"; sec.id = "topic-" + tp.key; sec.setAttribute("aria-labelledby", "fq-h-" + tp.key);
    sec.innerHTML = '<header class="fq-group__head"><span class="fq-group__ic" aria-hidden="true">' + ICON[tp.key] + '</span><div><span class="fq-group__no">Topic ' + pad(ti + 1) + '</span>' +
      '<h2 class="fq-group__title" id="fq-h-' + tp.key + '">' + esc(tp.name) + '</h2><p>' + esc(tp.blurb) + '</p></div><span class="fq-group__n" data-fq-gn>' + list.length + '</span></header><div class="fq-items"></div>';
    var box = sec.querySelector(".fq-items");
    list.forEach(function (f) {
      num++;
      var el = document.createElement("article");
      el.className = "fq-item"; el.id = f.id; el.dataset.i = f.i; el.style.setProperty("--k", (num % 8));
      el.innerHTML = '<h3 class="fq-item__h"><button type="button" class="fq-item__q" aria-expanded="false" aria-controls="' + f.id + '-a">' +
        '<span class="fq-item__no">' + pad(num) + '</span><span class="fq-item__t"></span><span class="fq-item__ic" aria-hidden="true"><i></i><i></i></span></button></h3>' +
        '<div class="fq-item__a" id="' + f.id + '-a" role="region" aria-labelledby="' + f.id + '"><div class="fq-item__clip"><div class="fq-item__body"></div>' +
        '<div class="fq-item__foot"><span class="fq-item__tag">' + esc(tp.name) + '</span><button type="button" class="fq-item__copy" data-fq-copy>Copy link to this answer</button></div></div></div>';
      box.appendChild(el);
      f.el = el; f.tEl = el.querySelector(".fq-item__t"); f.bEl = el.querySelector(".fq-item__body"); f.btn = el.querySelector(".fq-item__q");
      items.push(f);
    });
    groups.appendChild(sec);
  });
  var empty = document.createElement("div"); empty.className = "fq-empty"; empty.hidden = true;
  empty.innerHTML = '<b>No answers match “<span data-fq-term></span>”.</b><p>Try a shorter word, or call us on <a href="tel:+35312988000">+353 (0) 1 298 8000</a> and we will be happy to help.</p>';
  groups.appendChild(empty);
  document.querySelectorAll("[data-fq-total]").forEach(function (e) { e.textContent = FAQ.length; });

  var paint = function () { items.forEach(function (f) { f.tEl.innerHTML = mark(f.q); f.bEl.innerHTML = answer(f); }); };
  paint();

  /* ---------- open / close ---------- */
  var read = {};
  try { read = JSON.parse(sessionStorage.getItem("fq-read") || "{}"); } catch (e) {}
  var ring = document.querySelector("[data-fq-ring]"), readN = document.querySelector("[data-fq-read]");
  var progress = function () {
    var n = Object.keys(read).filter(function (k) { return FAQ.some(function (f) { return f.id === k; }); }).length;
    if (readN) readN.textContent = n;
    if (ring) ring.style.strokeDashoffset = (119.4 * (1 - n / FAQ.length)).toFixed(1);
    try { sessionStorage.setItem("fq-read", JSON.stringify(read)); } catch (e) {}
  };
  var setOpen = function (f, on) {
    f.el.classList.toggle("is-open", on); f.btn.setAttribute("aria-expanded", on);
    if (on && !read[f.id]) { read[f.id] = 1; progress(); }
  };
  groups.addEventListener("click", function (e) {
    var b = e.target.closest(".fq-item__q");
    if (b) { var f = FAQ[+b.closest(".fq-item").dataset.i]; setOpen(f, !f.el.classList.contains("is-open")); return; }
    var c = e.target.closest("[data-fq-copy]");
    if (c) {
      var id = c.closest(".fq-item").id, url = location.href.split("#")[0] + "#" + id;
      var done = function () { c.textContent = "Link copied"; c.classList.add("is-done"); setTimeout(function () { c.textContent = "Copy link to this answer"; c.classList.remove("is-done"); }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
      if (history.replaceState) history.replaceState(null, "", "#" + id);
    }
  });
  var openAndGo = function (f) {
    if (query) { search.value = ""; runSearch(""); }
    setOpen(f, true);
    var top = f.el.getBoundingClientRect().top + scrollY - 120;
    window.scrollTo({ top: top, behavior: reduce ? "auto" : "smooth" });
    f.el.classList.remove("is-flash"); void f.el.offsetWidth; f.el.classList.add("is-flash");
    setTimeout(function () { f.btn.focus({ preventScroll: true }); }, reduce ? 0 : 600);
  };
  var byQ = function (start) { return FAQ.filter(function (f) { return f.q.indexOf(start) === 0; })[0]; };

  /* ---------- open all ---------- */
  var expand = document.querySelector("[data-fq-expand]");
  if (expand) expand.addEventListener("click", function () {
    var on = expand.getAttribute("aria-pressed") !== "true";
    items.forEach(function (f) { if (!f.el.hidden) setOpen(f, on); });
    expand.setAttribute("aria-pressed", on); expand.textContent = on ? "Close all answers" : "Open all answers";
  });

  /* ---------- topic rail ---------- */
  var nav = document.querySelector("[data-fq-topics]");
  if (nav) {
    nav.innerHTML = TOPICS.map(function (tp) {
      return '<a href="#topic-' + tp.key + '" data-fq-topic="' + tp.key + '"><span class="fq-topics__ic" aria-hidden="true">' + ICON[tp.key] + '</span><span>' + esc(tp.name) + '</span><small data-fq-tn>' + FAQ.filter(function (f) { return f.t === tp.key; }).length + '</small></a>';
    }).join("");
    nav.addEventListener("click", function (e) {
      var a = e.target.closest("a"); if (!a) return; e.preventDefault();
      var g = document.getElementById(a.getAttribute("href").slice(1)); if (!g || g.hidden) return;
      window.scrollTo({ top: g.getBoundingClientRect().top + scrollY - 110, behavior: reduce ? "auto" : "smooth" });
    });
    var spy = function () {
      var cur = null;
      document.querySelectorAll(".fq-group").forEach(function (g) { if (!g.hidden && g.getBoundingClientRect().top < innerHeight * .4) cur = g.id.slice(6); });
      nav.querySelectorAll("a").forEach(function (a) { a.classList.toggle("is-on", a.dataset.fqTopic === cur); });
    };
    addEventListener("scroll", spy, { passive: true }); spy();
  }

  /* ---------- search ---------- */
  var search = document.querySelector("[data-fq-search]"), timer = 0;
  var runSearch = function (v) {
    query = v.trim(); var q = query.toLowerCase(), shown = 0;
    paint();
    items.forEach(function (f) {
      var hit = !q || f.q.toLowerCase().indexOf(q) >= 0 || f.a.some(function (b) { return plain(b).toLowerCase().indexOf(q) >= 0; });
      f.el.hidden = !hit; if (hit) shown++;
      if (q && hit && f.a.some(function (b) { return plain(b).toLowerCase().indexOf(q) >= 0; })) setOpen(f, true);
    });
    document.querySelectorAll(".fq-group").forEach(function (g) {
      var n = g.querySelectorAll(".fq-item:not([hidden])").length; g.hidden = !n;
      g.querySelector("[data-fq-gn]").textContent = n;
      var a = nav && nav.querySelector('[data-fq-topic="' + g.id.slice(6) + '"]');
      if (a) { a.querySelector("[data-fq-tn]").textContent = n; a.classList.toggle("is-empty", !n); }
    });
    empty.hidden = shown > 0; empty.querySelector("[data-fq-term]").textContent = query;
    count.textContent = q ? (shown ? shown + (shown === 1 ? " answer matches" : " answers match") + " “" + query + "”" : "") : "";
    groups.classList.toggle("is-searching", !!q);
  };
  if (search && matchMedia("(max-width: 600px)").matches) search.placeholder = "Search 21 answers";
  if (search) {
    search.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { runSearch(search.value); }, 120); });
    search.form.addEventListener("submit", function (e) {
      e.preventDefault(); runSearch(search.value);
      var first = items.filter(function (f) { return !f.el.hidden; })[0];
      if (first) window.scrollTo({ top: groups.getBoundingClientRect().top + scrollY - 110, behavior: reduce ? "auto" : "smooth" });
    });
    addEventListener("keydown", function (e) {
      if (e.key === "/" && !/input|textarea|select/i.test((document.activeElement || {}).tagName || "")) { e.preventDefault(); search.focus(); }
    });
  }

  /* ---------- popular chips + orbit bubbles ---------- */
  var POP = [["Is it painful?", "Is the procedure painful?"], ["GP referral?", "Do I need a GP referral"], ["Recovery time", "What is the recovery time?"], ["When will I see results?", "When can I expect"]];
  var pop = document.querySelector("[data-fq-popular]");
  if (pop) POP.forEach(function (p) {
    var f = byQ(p[1]); if (!f) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "fq-chip"; b.textContent = p[0];
    b.addEventListener("click", function () { openAndGo(f); }); pop.appendChild(b);
  });
  /* bubbles sit at fixed spots around the core (radius as % of the orbit, angle clockwise from the top) and float gently;
     the rings behind them keep turning. Fixed spots mean bubbles never run into each other. */
  var ORB = [
    [44, 10, "When will I see results?", "When can I expect"], [32, 60, "Is it painful?", "Is the procedure painful?"],
    [40, 100, "Do I need a GP referral?", "Do I need a GP referral"], [34, 150, "Is it safe?", "Is Regenerative therapy safe?"],
    [44, 195, "Where do the cells come from?", "Where do the cells"], [34, 235, "Will I be hospitalised?", "Will I be hospitalised?"],
    [42, 280, "How long will it last?", "How long will it last?"], [32, 320, "Is there an age limit?", "Does my age"]
  ];
  var orbit = document.querySelector("[data-fq-orbit]");
  if (orbit) ORB.forEach(function (o, i) {
    var f = byQ(o[3]); if (!f) return;
    var rad = o[1] * Math.PI / 180;
    var b = document.createElement("button"); b.type = "button"; b.className = "fq-bubble"; b.textContent = o[2];
    b.style.left = (50 + o[0] * Math.sin(rad)).toFixed(2) + "%"; b.style.top = (50 - o[0] * Math.cos(rad)).toFixed(2) + "%";
    b.style.setProperty("--i", i);
    b.setAttribute("aria-label", "Open the answer: " + f.q);
    b.addEventListener("click", function () { openAndGo(f); });
    orbit.appendChild(b);
  });
  /* slight parallax: the bubbles drift with the pointer */
  if (orbit && !reduce) orbit.addEventListener("pointermove", function (e) {
    var r = orbit.getBoundingClientRect();
    orbit.style.setProperty("--px", ((e.clientX - r.left) / r.width - .5).toFixed(3));
    orbit.style.setProperty("--py", ((e.clientY - r.top) / r.height - .5).toFixed(3));
  });
  if (orbit) orbit.addEventListener("pointerleave", function () { orbit.style.setProperty("--px", 0); orbit.style.setProperty("--py", 0); });

  /* ---------- quick facts ---------- */
  var FACTS = [
    ["day", "Day procedure", "No hospital stay", "Will I be hospitalised?"],
    ["clock", "Up to 2 hours", "Outpatient setting", "How does the treatment work?"],
    ["drop", "Local anaesthetic", "You stay fully awake", "Is the procedure painful?"],
    ["cell", "Your own cells", "Autologous only", "What is the difference between"],
    ["doc", "No GP referral", "Book directly", "Do I need a GP referral"]
  ];
  var FICON = {
    day: '<svg viewBox="0 0 40 40"><circle class="sun" cx="20" cy="20" r="7"/><g class="rays"><path d="M20 5v4M20 31v4M5 20h4M31 20h4M9.4 9.4l2.8 2.8M27.8 27.8l2.8 2.8M9.4 30.6l2.8-2.8M27.8 12.2l2.8-2.8"/></g></svg>',
    clock: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14"/><path class="hand-m" d="M20 20V10"/><path class="hand-h" d="M20 20h7"/><circle cx="20" cy="20" r="1.6" class="dot"/></svg>',
    drop: '<svg viewBox="0 0 40 40"><path class="drop" d="M20 6c6 8 10 13 10 18a10 10 0 0 1-20 0c0-5 4-10 10-18z"/><path class="shine" d="M15 25a5 5 0 0 0 4 5"/></svg>',
    cell: '<svg viewBox="0 0 40 40"><circle class="memb" cx="20" cy="20" r="13"/><circle class="nuc" cx="20" cy="20" r="5"/><circle class="org o1" cx="12" cy="16" r="1.6"/><circle class="org o2" cx="27" cy="26" r="1.6"/><circle class="org o3" cx="26" cy="13" r="1.2"/></svg>',
    doc: '<svg viewBox="0 0 40 40"><rect x="9" y="6" width="22" height="28" rx="4"/><path d="M14 14h12M14 19h8"/><path class="tick" d="M14 26l3 3 7-7"/></svg>'
  };
  var facts = document.querySelector("[data-fq-facts]");
  if (facts) {
    FACTS.forEach(function (x, i) {
      var f = byQ(x[3]); if (!f) return;
      var li = document.createElement("li"); li.className = "fq-fact"; li.style.setProperty("--i", i);
      li.innerHTML = '<button type="button"><span class="fq-fact__ic fq-ic--' + x[0] + '" aria-hidden="true">' + FICON[x[0]] + '</span><b>' + x[1] + '</b><span>' + x[2] + '</span><em>Why? <i aria-hidden="true">→</i></em></button>';
      li.querySelector("button").addEventListener("click", function () { openAndGo(f); });
      li.querySelector("button").setAttribute("aria-label", x[1] + ". " + x[2] + ". Open the answer: " + f.q);
      facts.appendChild(li);
    });
    if ("IntersectionObserver" in window && !reduce) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { facts.classList.add("is-on"); io.disconnect(); } }, { threshold: .2 }); io.observe(facts);
    } else facts.classList.add("is-on");
  }

  /* ---------- pointer glow on cards ---------- */
  document.addEventListener("pointermove", function (e) {
    var c = e.target.closest && e.target.closest(".fq-item, .fq-fact button"); if (!c) return;
    var b = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - b.left).toFixed(0) + "px"); c.style.setProperty("--my", (e.clientY - b.top).toFixed(0) + "px");
  }, { passive: true });

  /* ---------- entrance + deep link ---------- */
  if ("IntersectionObserver" in window && !reduce) {
    var io2 = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io2.unobserve(en.target); } }); }, { threshold: .08, rootMargin: "0px 0px -5% 0px" });
    document.querySelectorAll(".fq-item, .fq-group__head").forEach(function (el) { io2.observe(el); });
  } else document.querySelectorAll(".fq-item, .fq-group__head").forEach(function (el) { el.classList.add("is-in"); });
  progress();
  var openHash = function () {
    var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    var f = FAQ.filter(function (x) { return x.id === id; })[0]; if (f) { f.el.classList.add("is-in"); setTimeout(function () { openAndGo(f); }, 300); }
  };
  addEventListener("hashchange", openHash); openHash();
})();
