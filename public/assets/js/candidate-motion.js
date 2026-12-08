/* Am I a candidate? (am-i-candidate.html) — the candidate form from medicastemcells.com/candidate-form/ as a three-step assessment.
   Fields match the live form: full name, phone (with country), email (required), clinic, condition (required); the body map,
   pain level and "how long" are extra context and are added to the summary.
   - step 1: body map + chips (book-appointment.html-style ?area=Knee pre-selects); step 2: pain slider, duration, condition text; step 3: details + clinic cards
   - checks each step before moving on; on send shows a thank-you with a summary (design prototype: nothing is sent yet)
   - below: "what happens next" line drawn on scroll, area cards from MEDICA.areas, three FAQs from faq-data.js
   Uses window.mscPhones (site.js) for the phone field. Styles: assets/css/candidate-motion.css (prefix ac-). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var M = window.MEDICA || {};
  var CLINICS = [["Dublin", "Ireland"], ["Cork", "Ireland"], ["Mullingar", "Ireland"], ["Belfast", "UK"], ["London", "UK"], ["Manchester", "UK"],
    ["Wrocław", "Poland"], ["Ahmedabad", "India"], ["Dubai", "UAE"], ["Cincinnati", "USA"]];

  var root = $("[data-ac]");
  if (root) {
    var form = $("[data-ac-form]", root), steps = $$(".ac-step", root), dots = $$("[data-ac-dot]", root), line = $("[data-ac-line]", root);
    var done = $("[data-ac-done]", root), body = $("[data-ac-body]", root);
    var state = { areas: [], pain: 5, long: "", clinic: "" }, cur = 0;

    /* clinic cards */
    var cbox = $("[data-ac-clinics]", root);
    cbox.innerHTML = CLINICS.map(function (c, i) {
      return '<button type="button" role="radio" aria-checked="false" data-v="' + esc(c[0] + " Clinic - " + c[1]) + '"' + (i ? ' tabindex="-1"' : "") + '><b>' + esc(c[0]) + "</b><span>" + esc(c[1]) + "</span></button>";
    }).join("");
    if (window.mscPhones) window.mscPhones(root);

    /* radio groups (duration + clinic): click, and arrow keys move the choice */
    var radios = function (box, key) {
      var set = function (b) {
        state[key] = b.dataset.v;
        $$("[role=radio]", box).forEach(function (x) { var on = x === b; x.setAttribute("aria-checked", on); x.tabIndex = on ? 0 : -1; x.classList.toggle("is-on", on); });
      };
      box.addEventListener("click", function (e) { var b = e.target.closest("[role=radio]"); if (b) set(b); });
      box.addEventListener("keydown", function (e) {
        var all = $$("[role=radio]", box), i = all.indexOf(document.activeElement); if (i < 0) return;
        var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
        e.preventDefault(); var n = all[(i + d + all.length) % all.length]; n.focus(); set(n);
      });
      return set;
    };
    var setLong = radios($("[data-ac-long]", root), "long");
    var setClinic = radios(cbox, "clinic");
    $$("[data-ac-long] [role=radio]", root).forEach(function (b, i) { if (i) b.tabIndex = -1; });

    /* areas: chips + body map hotspots stay in step */
    var areaBox = $("[data-ac-areas]", root);
    var paintAreas = function () {
      $$(".ac-chip", areaBox).forEach(function (c) { var on = state.areas.indexOf(c.dataset.v) >= 0; c.setAttribute("aria-pressed", on); c.classList.toggle("is-on", on); });
      $$(".ac-spot", body).forEach(function (s) { s.classList.toggle("is-on", state.areas.indexOf(s.dataset.acSpot) >= 0); });
      body.classList.toggle("has-pick", state.areas.length > 0);
      if (state.areas.length) $("[data-ac-err='0']", root).textContent = "";
    };
    var toggle = function (v) { var i = state.areas.indexOf(v); if (i >= 0) state.areas.splice(i, 1); else state.areas.push(v); paintAreas(); };
    areaBox.addEventListener("click", function (e) { var c = e.target.closest(".ac-chip"); if (c) toggle(c.dataset.v); });
    body.addEventListener("click", function (e) { var s = e.target.closest(".ac-spot"); if (s) toggle(s.dataset.acSpot); });
    // ?area=Knees (as the homepage quiz sends to book-appointment.html) pre-selects matching areas
    var want = (new URLSearchParams(location.search).get("area") || "").toLowerCase();
    if (want) $$(".ac-chip", areaBox).forEach(function (c) { var v = c.dataset.v.toLowerCase(); if (want.indexOf(v.split(" ")[0].replace(/s$/, "")) >= 0) state.areas.push(c.dataset.v); });
    paintAreas();

    /* pain slider */
    var range = $("[data-ac-pain]", root), out = $("[data-ac-pain-out]", root);
    var WORD = ["No pain", "Very mild", "Mild", "Mild", "Moderate", "Moderate", "Moderate", "Severe", "Severe", "Very severe", "Worst imaginable"];
    var paintPain = function () {
      var v = +range.value; state.pain = v;
      out.innerHTML = "<b>" + v + "</b><span>" + WORD[v] + "</span>";
      range.style.setProperty("--p", v / 10); range.setAttribute("aria-valuetext", v + " out of 10, " + WORD[v]);
      root.style.setProperty("--heat", v / 10);
    };
    range.addEventListener("input", paintPain); paintPain();

    /* condition counter */
    var cond = $("[data-ac-cond]", root), count = $("[data-ac-count]", root);
    cond.addEventListener("input", function () { count.textContent = cond.value.length; if (cond.value.trim()) cond.closest(".field").classList.remove("is-error"); });

    /* steps */
    var go = function (n, focus) {
      cur = n;
      steps.forEach(function (s, i) { s.classList.toggle("is-on", i === n); s.classList.toggle("is-past", i < n); });
      dots.forEach(function (d, i) { d.classList.toggle("is-on", i <= n); d.classList.toggle("is-done", i < n); if (i === n) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); });
      line.style.transform = "scaleX(" + n / (dots.length - 1) + ")";
      if (focus !== false) { var q = $(".ac-step__q", steps[n]); q.setAttribute("tabindex", "-1"); q.focus({ preventScroll: true }); }
      var top = root.getBoundingClientRect().top; if (top < 70) window.scrollBy({ top: top - 90, behavior: reduce ? "auto" : "smooth" });
    };
    var fieldOk = function (inp) {
      var good = inp.checkValidity() && (!inp.required || inp.value.trim());
      var f = inp.closest(".field"); if (f) f.classList.toggle("is-error", !good);
      return good;
    };
    var check = function (n) {
      if (n === 0) {
        if (!state.areas.length) { $("[data-ac-err='0']", root).textContent = "Please choose at least one area, or “Somewhere else”."; $(".ac-chip", areaBox).focus(); return false; }
        return true;
      }
      if (n === 1) { if (!fieldOk(cond)) { cond.focus(); return false; } return true; }
      var bad = null;
      $$("input:not([type=hidden]):not([type=range])", steps[2]).forEach(function (i) { if (!fieldOk(i) && !bad) bad = i; });
      var tel = $("#ac-phone", root), telField = tel && tel.closest(".field");
      if (telField && telField.classList.contains("is-error") && !bad) bad = tel;
      if (bad) { bad.focus(); return false; }
      return true;
    };
    root.addEventListener("click", function (e) {
      if (e.target.closest("[data-ac-next]")) { if (check(cur)) go(cur + 1); }
      else if (e.target.closest("[data-ac-back]") && !e.target.closest("[data-ac-done]")) go(cur - 1);
      else if (e.target.closest("[data-ac-restart]")) {
        form.reset(); state.areas = []; state.long = ""; state.clinic = ""; paintAreas(); range.value = 5; paintPain(); count.textContent = 0;
        $$("[role=radio]", root).forEach(function (x) { x.setAttribute("aria-checked", "false"); x.classList.remove("is-on"); });
        $$(".is-error", form).forEach(function (x) { x.classList.remove("is-error"); });
        done.hidden = true; form.hidden = false; root.classList.remove("is-done"); go(0);
      }
    });
    $$("input", steps[2]).forEach(function (i) { i.addEventListener("blur", function () { if (i.value.trim() && i.type !== "tel") fieldOk(i); }); });
    form.addEventListener("keydown", function (e) {
      // Enter in a text field moves on rather than sending the whole form early
      if (e.key === "Enter" && e.target.tagName === "INPUT" && cur < 2) { e.preventDefault(); if (check(cur)) go(cur + 1); }
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!check(0)) return go(0); if (!check(1)) return go(1); if (!check(2)) return;
      var name = $("#ac-name", root).value.trim(), tel = $("#ac-phone", root).value.trim();
      $("[data-ac-first]", root).textContent = name.split(/\s+/)[0];
      var rows = [["Where", state.areas.join(", ")], ["Pain", state.pain + " / 10 — " + WORD[state.pain]]];
      if (state.long) rows.push(["How long", state.long]);
      rows.push(["Condition", cond.value.trim().length > 140 ? cond.value.trim().slice(0, 138) + "…" : cond.value.trim()]);
      rows.push(["Email", $("#ac-email", root).value.trim()]);
      if (tel) rows.push(["Phone", tel]);
      if (state.clinic) rows.push(["Clinic", state.clinic]);
      $("[data-ac-sum]", root).innerHTML = rows.map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("");
      $("[data-ac-book]", root).href = "book-appointment.html?area=" + encodeURIComponent(state.areas.join(", "));
      form.hidden = true; done.hidden = false; root.classList.add("is-done");
      dots.forEach(function (d) { d.classList.add("is-on", "is-done"); }); line.style.transform = "scaleX(1)";
      done.focus({ preventScroll: true });
      var top = root.getBoundingClientRect().top; if (top < 70) window.scrollBy({ top: top - 90, behavior: reduce ? "auto" : "smooth" });
    });
    go(0, false);

    /* card: soft light follows the pointer */
    root.addEventListener("pointermove", function (e) {
      var r = root.getBoundingClientRect(); root.style.setProperty("--mx", (e.clientX - r.left) + "px"); root.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  }

  /* what happens next: line draws with scroll, steps light up */
  var path = $("[data-ac-path]");
  if (path) {
    var pline = $("[data-ac-path-line]", path), items = $$("li", path);
    var upd = function () {
      var r = path.getBoundingClientRect(), vh = innerHeight;
      var p = Math.max(0, Math.min(1, (vh * .78 - r.top) / (r.height + vh * .2)));
      if (reduce) p = 1;
      pline.style.transform = (matchMedia("(max-width: 900px)").matches ? "scaleY(" : "scaleX(") + p + ")";
      items.forEach(function (li, i) { li.classList.toggle("is-on", p >= (i + .35) / items.length || p >= .999); });
    };
    addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd, { passive: true }); upd();
  }

  /* area cards */
  var grid = $("[data-ac-areas-grid]");
  if (grid && M.areas) {
    var pad = function (n) { return (n < 9 ? "0" : "") + (n + 1); };
    grid.innerHTML = M.areas.map(function (a, i) {
      var first = a.conditions && a.conditions[0], id = "ac-pan-" + a.key;
      return '<article class="ac-pan' + (i ? "" : " is-open") + '" style="--k:' + i + '" data-ac-pan>' +
        '<span class="ac-pan__img"><img src="' + a.img + '" alt="" loading="lazy" decoding="async"></span>' +
        '<button type="button" class="ac-pan__tab" aria-expanded="' + (i ? "false" : "true") + '" aria-controls="' + id + '">' +
          '<span class="ac-pan__num">' + pad(i) + '</span><span class="ac-pan__name">' + esc(a.name) + '</span>' +
          '<span class="ac-pan__plus" aria-hidden="true"></span></button>' +
        '<div class="ac-pan__body" id="' + id + '">' +
          '<span class="ac-pan__meta"><b>' + pad(i) + '</b>' + a.conditions.length + ' conditions</span>' +
          '<h3>' + esc(a.name) + '</h3>' +
          (a.blurb ? '<p>' + esc(a.blurb) + '</p>' : "") +
          '<ul>' + a.conditions.map(function (c) { return '<li><a href="' + c[2] + '">' + esc(c[0]) + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg></a></li>'; }).join("") + '</ul>' +
          '<a class="ac-pan__cta" href="' + (first ? first[2] : "treatments.html") + '">Explore ' + esc(a.name.toLowerCase()) + ' care<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>' +
        '</div></article>';
    }).join("");
    var pans = $$("[data-ac-pan]", grid);
    var openPan = function (p) {
      pans.forEach(function (q) { var on = q === p; q.classList.toggle("is-open", on); $(".ac-pan__tab", q).setAttribute("aria-expanded", on); });
    };
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches, hoverT;
    pans.forEach(function (p) {
      $(".ac-pan__tab", p).addEventListener("click", function () { openPan(p); });
      $(".ac-pan__tab", p).addEventListener("focus", function () { openPan(p); });
      if (fine) {
        p.addEventListener("mouseenter", function () { clearTimeout(hoverT); hoverT = setTimeout(function () { openPan(p); }, 120); });
        p.addEventListener("mouseleave", function () { clearTimeout(hoverT); });
      }
      p.addEventListener("pointermove", function (e) { var r = p.getBoundingClientRect(); p.style.setProperty("--mx", (e.clientX - r.left) + "px"); p.style.setProperty("--my", (e.clientY - r.top) + "px"); });
    });
    var io = "IntersectionObserver" in window && !reduce ? new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { grid.classList.add("is-in"); io.disconnect(); } }); }, { threshold: .12 }) : null;
    if (io) io.observe(grid); else grid.classList.add("is-in");
  }

  /* three FAQs */
  var fq = $("[data-ac-faq]"), F = window.MEDICA_FAQS || [];
  if (fq && F.length) {
    var md = function (s) { return esc(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>'); };
    var pick = ["Do I need a GP referral", "Is the procedure painful", "Does my age make a difference", "Who will my consultation be with"];
    var list = pick.map(function (p) { return F.filter(function (f) { return f.q.indexOf(p) === 0; })[0]; }).filter(Boolean);
    fq.innerHTML = list.map(function (f, i) {
      var html = "", ul = false;
      f.a.slice(0, 3).forEach(function (b) {
        if (/^•/.test(b)) { if (!ul) { html += "<ul>"; ul = true; } html += "<li>" + md(b.replace(/^•\s*/, "")) + "</li>"; }
        else { if (ul) { html += "</ul>"; ul = false; } html += "<p>" + md(b) + "</p>"; }
      });
      if (ul) html += "</ul>";
      return '<div class="ac-q reveal" style="--d:' + (i * .08) + 's"><h3><button type="button" aria-expanded="false" aria-controls="ac-qa-' + i + '"><span>' + esc(f.q) +
        '</span><i aria-hidden="true"></i></button></h3><div class="ac-q__a" id="ac-qa-' + i + '"><div>' + html + "</div></div></div>";
    }).join("");
    fq.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var q = b.closest(".ac-q"), open = !q.classList.contains("is-open");
      q.classList.toggle("is-open", open); b.setAttribute("aria-expanded", open);
    });
    // site.js reveals .reveal elements present at load; these were added after, so reveal them here
    var io2 = "IntersectionObserver" in window && !reduce ? new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in", "in", "is-visible"); io2.unobserve(en.target); } }); }, { threshold: .1 }) : null;
    $$(".ac-q", fq).forEach(function (q) { if (io2) io2.observe(q); else q.classList.add("is-in", "in", "is-visible"); });
  }
})();
