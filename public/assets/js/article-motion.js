/* Article pages (one per post). Built by .claude/build-articles.cjs. Styles: assets/css/article-motion.css (prefix at-).
   - reading progress bar, "On this page" list that follows the reader (+ minutes left), share / copy link (live address)
   - FAQ accordion, featured image tilt, blocks fade up as they come into view */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var art = $("[data-at-article]");
  if (!art) return;
  var mins = +art.dataset.min || 5;

  /* progress + minutes left + contents */
  var bar = $("[data-at-progress]"), left = $("[data-at-left]"), ring = $("[data-at-ring]"), pct = $("[data-at-pct]");
  var top = $("[data-at-top]");
  if (top) top.addEventListener("click", function () { scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
  var links = $$(".at-toc a"), heads = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  var tocBar = $(".at-toc__bar"), list = $(".at-toc ol");
  var tick = function () {
    var r = art.getBoundingClientRect(), vh = innerHeight;
    var p = Math.min(1, Math.max(0, (vh * .35 - r.top) / Math.max(1, r.height - vh * .5)));
    if (bar) bar.style.transform = "scaleX(" + p + ")";
    if (left) { var m = Math.ceil(mins * (1 - p)); left.textContent = p >= .98 ? "Finished" : m + " min left"; }
    if (ring) ring.style.strokeDashoffset = 100 - p * 100;
    if (pct) pct.textContent = Math.round(p * 100) + "%";
    if (!heads.length) return;
    var cur = -1;
    heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top < vh * .3) cur = i; });
    links.forEach(function (a, i) { var li = a.parentNode; li.classList.toggle("is-on", i === cur); li.classList.toggle("is-read", i < cur); });
    if (tocBar) {
      var on = cur >= 0 ? links[cur].parentNode : null;
      tocBar.style.height = on ? (on.offsetTop + on.offsetHeight / 2 - 6) + "px" : "0px";
      // keep the current entry visible when the list scrolls
      if (on && list.scrollHeight > list.clientHeight) { var t = on.offsetTop - list.clientHeight / 2; if (Math.abs(list.scrollTop - t) > 40) list.scrollTop = t; }
    }
  };
  var queued = false;
  addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; tick(); }); } }, { passive: true });
  addEventListener("resize", tick);
  tick();

  /* share: the post's address on medicastemcells.com */
  var live = art.dataset.url || location.href, title = document.title.replace(/\s*[|—].*$/, "");
  $$("[data-at-share]").forEach(function (a) {
    var u = encodeURIComponent(live), t = encodeURIComponent(title);
    a.href = { linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + u, facebook: "https://www.facebook.com/sharer/sharer.php?u=" + u,
      x: "https://twitter.com/intent/tweet?url=" + u + "&text=" + t, whatsapp: "https://wa.me/?text=" + t + "%20" + u, email: "mailto:?subject=" + t + "&body=" + u }[a.dataset.atShare];
  });
  var copy = $("[data-at-copy]");
  if (copy) copy.addEventListener("click", function () {
    var done = function () { copy.setAttribute("data-copied", ""); setTimeout(function () { copy.removeAttribute("data-copied"); }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(live).then(done, done); else done();
  });

  /* FAQ */
  $$(".at-faq").forEach(function (faq) {
    faq.addEventListener("click", function (e) {
      var b = e.target.closest("button[aria-expanded]"); if (!b) return;
      var q = b.closest(".at-q"), on = !q.classList.contains("is-open");
      $$(".at-q", faq).forEach(function (x) { x.classList.remove("is-open"); $("button", x).setAttribute("aria-expanded", "false"); });
      q.classList.toggle("is-open", on); b.setAttribute("aria-expanded", on);
    });
  });

  /* featured image tilt */
  var vis = $(".at-visual"), frame = $(".at-frame");
  if (vis && frame && !reduce && matchMedia("(hover: hover)").matches) {
    vis.addEventListener("pointermove", function (e) { var r = vis.getBoundingClientRect(); frame.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 8 + "deg"); frame.style.setProperty("--rx", -((e.clientY - r.top) / r.height - .5) * 8 + "deg"); });
    vis.addEventListener("pointerleave", function () { frame.style.setProperty("--ry", "0deg"); frame.style.setProperty("--rx", "0deg"); });
  }

  /* blocks + heading rules come in as they are reached */
  var items = $$("h2, .at-fig, .at-cards, ul.at-ticks, blockquote, .at-table", art);
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (x) { io.observe(x); });
  } else items.forEach(function (x) { x.classList.add("is-in"); });
})();
