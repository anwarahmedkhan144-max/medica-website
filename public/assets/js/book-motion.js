/* Book an appointment (book-appointment.html). Prefix bk-. Styles: assets/css/book-motion.css.
   - booking concierge: request type, clinic (region tabs), a scrolling strip of days + time windows, details, confirm, thank-you
     with an .ics "Add to calendar" file. Prefills ?clinic=Dublin and ?area=Knee (as other pages link here).
   - Design prototype like the rest of the site's forms: nothing is sent (see .proto-note).
   - below: journey line drawn on scroll, "open now" status (Dublin time), clinic-city ribbon, booking FAQs from MEDICA.faqs.
   Uses window.mscPhones (site.js) for the phone field with its country picker. */
(function () {
  "use strict";
  var M = window.MEDICA || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var params = new URLSearchParams(location.search);

  /* ---------- dates: tomorrow onwards, Monday to Saturday ---------- */
  var days = [], d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1);
  while (days.length < 24) { if (d.getDay() !== 0) days.push(new Date(d)); d.setDate(d.getDate() + 1); }
  var longDate = function (x) { return x.toLocaleDateString("en-IE", { weekday: "long", day: "numeric", month: "long" }); };
  var first = $("[data-bk-first]");
  if (first) first.textContent = days[0].toLocaleDateString("en-IE", { weekday: "short", day: "numeric", month: "short" });

  var SLOTS = [["Morning", "09:00 – 11:00", 9], ["Late morning", "11:00 – 13:00", 11], ["Early afternoon", "13:00 – 15:00", 13], ["Afternoon", "15:00 – 17:00", 15], ["Evening", "17:00 – 19:00", 17]];
  var REGIONS = [["Ireland", "Ireland"], ["United Kingdom", "UK"], ["Continental Europe", "Europe"], ["Others", "Worldwide"]];

  var root = $("[data-bk]");
  if (root && M.clinics) {
    if (window.mscPhones) window.mscPhones(root);
    var state = { type: "Consultation", clinic: null, day: null, slot: null, areas: [] }, cur = 0;
    var form = $("[data-bk-form]", root), steps = $$(".bk-step", root), dots = $$("[data-bk-dot]", root);
    var bar = $("[data-bk-bar]", root), nextT = $("[data-bk-next-t]", root), backBtn = $("[data-bk-back]", form);
    var cid = function (c) { return c.city + (c.sub ? " — " + c.sub : ""); };

    /* radio groups (type, clinics, days, slots): click + arrow keys */
    var radios = function (box, onPick) {
      box.addEventListener("click", function (e) { var b = e.target.closest("[role=radio]"); if (b && box.contains(b)) pick(b); });
      box.addEventListener("keydown", function (e) {
        var k = e.key, list = $$("[role=radio]", box), i = list.indexOf(document.activeElement);
        if (i < 0 || ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].indexOf(k) < 0) return;
        e.preventDefault(); var n = list[(i + (k === "ArrowRight" || k === "ArrowDown" ? 1 : list.length - 1)) % list.length]; n.focus(); pick(n);
      });
      var pick = function (b) {
        $$("[role=radio]", box).forEach(function (x) { var on = x === b; x.setAttribute("aria-checked", on); x.classList.toggle("is-on", on); x.tabIndex = on ? 0 : -1; });
        onPick(b);
      };
      return pick;
    };

    /* live summary chips */
    var live = function () {
      var set = function (k, v) { var el = $("[data-bk-live-k=" + k + "]", root); el.classList.toggle("is-set", !!v); $("em", el).textContent = v || { clinic: "Clinic", date: "Day", time: "Time" }[k]; };
      set("clinic", state.clinic && cid(state.clinic));
      var mail = state.type === "Brochure";
      set("date", mail ? "By email" : state.day && state.day.toLocaleDateString("en-IE", { weekday: "short", day: "numeric", month: "short" }));
      set("time", mail ? "No time needed" : state.slot && state.slot[1]);
    };

    /* step 1: type */
    radios($("[data-bk-types]", root), function (b) {
      state.type = b.dataset.v; live();
      var two = $("[data-bk-dot='1'] span", root); two.textContent = state.type === "Brochure" ? "Skipped" : "Date & time";
      $("[data-bk-dot='1']", root).classList.toggle("is-skip", state.type === "Brochure");
      $("[data-bk-when-hint]", root).textContent = state.type === "Call back" ? "Pick the day and the time window that suit you best for a call." : "Pick a preferred day and time. Our team will call to confirm the exact appointment.";
    });
    $$("[data-bk-types] [role=radio]", root).forEach(function (b, i) { b.tabIndex = i ? -1 : 0; });

    /* step 1: clinics by region */
    var tabs = $("[data-bk-tabs]", root), grid = $("[data-bk-clinics]", root), region = 0;
    tabs.innerHTML = REGIONS.map(function (r, i) {
      var n = M.clinics.filter(function (c) { return c.country === r[0]; }).length;
      return '<button type="button" role="tab" aria-selected="' + (i ? "false" : "true") + '"' + (i ? ' tabindex="-1"' : "") + ' data-r="' + i + '">' + r[1] + "<sup>" + n + "</sup></button>";
    }).join("") + '<span class="bk-tabs__ink" aria-hidden="true"></span>';
    var ink = $(".bk-tabs__ink", tabs);
    var moveInk = function () { var t = $("[aria-selected=true]", tabs); if (!t) return; ink.style.width = t.offsetWidth + "px"; ink.style.transform = "translateX(" + t.offsetLeft + "px)"; };
    var pickClinic;
    var drawClinics = function () {
      var list = M.clinics.filter(function (c) { return c.country === REGIONS[region][0]; });
      grid.innerHTML = list.map(function (c, i) {
        var on = state.clinic === c;
        return '<button type="button" role="radio" aria-checked="' + on + '" class="bk-clinic' + (on ? " is-on" : "") + '" style="--k:' + i + '" data-i="' + M.clinics.indexOf(c) + '"' + (on || (!state.clinic && !i) ? "" : ' tabindex="-1"') + ">" +
          '<span class="bk-clinic__pin" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></span>' +
          "<b>" + esc(c.city) + "</b><small>" + esc(c.sub || c.addr.split(",").slice(-2).join(",").trim()) + "</small>" +
          '<span class="bk-clinic__tick" aria-hidden="true"></span></button>';
      }).join("");
      grid.classList.remove("is-in"); void grid.offsetWidth; grid.classList.add("is-in");
    };
    pickClinic = radios(grid, function (b) { state.clinic = M.clinics[+b.dataset.i]; $("[data-bk-err='0']", root).textContent = ""; live(); });
    var setRegion = function (i, focus) {
      region = i;
      $$("[role=tab]", tabs).forEach(function (t, k) { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; if (k === i && focus) t.focus(); });
      moveInk(); drawClinics();
    };
    tabs.addEventListener("click", function (e) { var t = e.target.closest("[role=tab]"); if (t) setRegion(+t.dataset.r); });
    tabs.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return; e.preventDefault();
      setRegion((region + (e.key === "ArrowRight" ? 1 : REGIONS.length - 1)) % REGIONS.length, true);
    });
    window.addEventListener("resize", moveInk);
    // ?clinic=London → that region, clinic preselected
    var want = (params.get("clinic") || "").toLowerCase();
    var pre = want && M.clinics.filter(function (c) { return cid(c).toLowerCase().indexOf(want) === 0 || c.city.toLowerCase() === want; })[0];
    if (pre) { state.clinic = pre; region = Math.max(0, REGIONS.map(function (r) { return r[0]; }).indexOf(pre.country)); }
    setRegion(region);
    requestAnimationFrame(moveInk);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInk);

    /* step 2: days strip + slots */
    var dayBox = $("[data-bk-days]", root), slotBox = $("[data-bk-slots]", root), monthEl = $("[data-bk-month]", root);
    dayBox.innerHTML = days.map(function (x, i) {
      return '<button type="button" role="radio" aria-checked="false" class="bk-day' + (x.getDay() === 6 ? " is-sat" : "") + '" data-i="' + i + '"' + (i ? ' tabindex="-1"' : "") + ' aria-label="' + longDate(x) + '">' +
        "<small>" + x.toLocaleDateString("en-IE", { weekday: "short" }) + "</small><b>" + x.getDate() + "</b><em>" + x.toLocaleDateString("en-IE", { month: "short" }) + "</em>" + (i ? "" : '<i class="bk-day__first">First</i>') + "</button>";
    }).join("");
    slotBox.innerHTML = SLOTS.map(function (s, i) {
      return '<button type="button" role="radio" aria-checked="false" class="bk-slot" data-i="' + i + '"' + (i ? ' tabindex="-1"' : "") + ">" +
        '<span class="bk-slot__sun" aria-hidden="true" style="--h:' + i + '"></span><small>' + s[0] + "</small><b>" + s[1] + "</b></button>";
    }).join("");
    radios(dayBox, function (b) { state.day = days[+b.dataset.i]; $("[data-bk-err='1']", root).textContent = ""; live(); b.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduce ? "auto" : "smooth" }); });
    radios(slotBox, function (b) { state.slot = SLOTS[+b.dataset.i]; $("[data-bk-err='1']", root).textContent = ""; live(); });
    var month = function () {
      var r = dayBox.getBoundingClientRect(), vis = $$(".bk-day", dayBox).filter(function (b) { var q = b.getBoundingClientRect(); return q.right > r.left + 10 && q.left < r.right - 10; });
      if (!vis.length) return;
      var a = days[+vis[0].dataset.i], z = days[+vis[vis.length - 1].dataset.i], f = function (x) { return x.toLocaleDateString("en-IE", { month: "long" }); };
      monthEl.textContent = f(a) === f(z) ? f(a) + " " + a.getFullYear() : f(a) + " – " + f(z);
    };
    dayBox.addEventListener("scroll", function () { requestAnimationFrame(month); }, { passive: true });
    $$("[data-bk-scroll]", root).forEach(function (b) { b.addEventListener("click", function () { dayBox.scrollBy({ left: +b.dataset.bkScroll * dayBox.clientWidth * .8, behavior: reduce ? "auto" : "smooth" }); }); });

    /* step 3: areas (multi) */
    var areaBox = $("[data-bk-areas]", root), names = (M.areas || []).map(function (a) { return a.name; }).concat(["Somewhere else"]);
    areaBox.innerHTML = names.map(function (n) { return '<button type="button" class="bk-area" aria-pressed="false" data-v="' + esc(n) + '">' + esc(n) + "</button>"; }).join("");
    var paintAreas = function () { $$(".bk-area", areaBox).forEach(function (b) { var on = state.areas.indexOf(b.dataset.v) >= 0; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); }); };
    areaBox.addEventListener("click", function (e) {
      var b = e.target.closest(".bk-area"); if (!b) return;
      var i = state.areas.indexOf(b.dataset.v); if (i >= 0) state.areas.splice(i, 1); else state.areas.push(b.dataset.v); paintAreas();
    });
    (params.get("area") || "").split(",").forEach(function (w) {
      w = w.trim().toLowerCase().replace(/s$/, ""); if (!w) return;
      names.forEach(function (n) { if (n.toLowerCase().indexOf(w) === 0 && state.areas.indexOf(n) < 0) state.areas.push(n); });
    });
    paintAreas();

    /* validation */
    var fieldOk = function (i) {
      var ok = !!i.value.trim() && i.checkValidity();
      if (i.type === "email") ok = ok && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(i.value.trim());
      var f = i.closest(".field"); if (f && i.type !== "tel") f.classList.toggle("is-error", !ok);
      return ok;
    };
    var check = function (n) {
      if (n === 0) {
        if (!state.clinic) { $("[data-bk-err='0']", root).textContent = "Please choose the clinic that suits you."; ($(".bk-clinic[tabindex='0']", grid) || $(".bk-clinic", grid)).focus(); shake(); return false; }
        return true;
      }
      if (n === 1) {
        if (state.type === "Brochure") return true;
        if (!state.day || !state.slot) { $("[data-bk-err='1']", root).textContent = !state.day ? "Please pick a day." : "Please pick a time window."; (!state.day ? $(".bk-day[tabindex='0']", dayBox) : $(".bk-slot[tabindex='0']", slotBox)).focus(); shake(); return false; }
        return true;
      }
      if (n === 2) {
        var bad = null, tel = $("#bk-phone", root);
        $$("#bk-name, #bk-email", root).forEach(function (i) { if (!fieldOk(i) && !bad) bad = i; });
        // the phone helper validates on blur; trigger it and read its result
        tel.dispatchEvent(new Event("blur")); var tf = tel.closest(".field");
        if (!tel.value.trim()) { tf.classList.add("is-error"); var er = $(".field__err", tf); if (er && !er.textContent) er.textContent = "Please enter your phone number."; }
        if (tf.classList.contains("is-error") && !bad) bad = tel;
        if (bad) { bad.focus(); shake(); return false; }
        return true;
      }
      return true;
    };
    var shake = function () { if (!reduce && root.animate) $("[data-bk-next]", form).animate([{ transform: "translateX(0)" }, { transform: "translateX(-7px)" }, { transform: "translateX(7px)" }, { transform: "translateX(0)" }], { duration: 320 }); };
    $$("#bk-name, #bk-email", root).forEach(function (i) { i.addEventListener("blur", function () { if (i.value.trim()) fieldOk(i); }); i.addEventListener("input", function () { if (i.closest(".field").classList.contains("is-error")) fieldOk(i); }); });

    /* summary */
    var rows = function () {
      var r = [["Request", state.type], ["Clinic", state.clinic ? cid(state.clinic) : ""]];
      if (state.type !== "Brochure") { r.push(["Day", state.day ? longDate(state.day) : ""]); r.push(["Time", state.slot ? state.slot[1] + " (" + state.slot[0].toLowerCase() + ")" : ""]); }
      r.push(["Name", $("#bk-name", root).value.trim()]);
      var tel = $("#bk-phone", root); r.push(["Phone", tel.dataset.display || tel.value.trim()]);
      r.push(["Email", $("#bk-email", root).value.trim()]);
      if (state.areas.length) r.push(["Area", state.areas.join(", ")]);
      var m = $("#bk-msg", root).value.trim(); if (m) r.push(["Note", m.length > 120 ? m.slice(0, 118) + "…" : m]);
      return r.map(function (x) { return "<div><dt>" + esc(x[0]) + "</dt><dd>" + esc(x[1]) + "</dd></div>"; }).join("");
    };

    /* step change */
    var go = function (n, dir) {
      if (n === 1 && state.type === "Brochure") n = dir < 0 ? 0 : 2;
      cur = Math.max(0, Math.min(3, n));
      steps.forEach(function (s, i) { s.classList.toggle("is-on", i === cur); s.classList.toggle("is-back", dir < 0); s.disabled = i !== cur; });
      dots.forEach(function (li, i) { li.classList.toggle("is-on", i <= cur); li.classList.toggle("is-done", i < cur); if (i === cur) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
      bar.style.transform = "scaleX(" + (cur / 3) + ")";
      backBtn.classList.toggle("is-hidden", cur === 0);
      nextT.textContent = cur === 3 ? (state.type === "Brochure" ? "Send me the brochure" : state.type === "Call back" ? "Request my call" : "Confirm booking") : "Continue";
      root.classList.toggle("is-final", cur === 3);
      if (cur === 3) $("[data-bk-sum]", root).innerHTML = rows();
      if (cur === 1) requestAnimationFrame(month);
      var q = $(".bk-step__q", steps[cur]);
      if (root.getBoundingClientRect().top < 70) root.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      setTimeout(function () { q.focus({ preventScroll: true }); }, 60);
    };
    steps.forEach(function (s, i) { s.disabled = i !== 0; });
    backBtn.classList.add("is-hidden");

    var done = $("[data-bk-done]", root);
    var finish = function () {
      $("[data-bk-first-name]", root).textContent = $("#bk-name", root).value.trim().split(/\s+/)[0];
      $("[data-bk-sum2]", root).innerHTML = rows();
      $("[data-bk-ics]", root).hidden = state.type === "Brochure";
      form.hidden = true; $("[data-bk-live]", root).hidden = true; done.hidden = false; root.classList.add("is-done");
      dots.forEach(function (li) { li.classList.add("is-on", "is-done"); li.removeAttribute("aria-current"); }); bar.style.transform = "scaleX(1)";
      var burst = $(".bk-burst", root); burst.innerHTML = "";
      for (var i = 0; i < 18; i++) { var p = document.createElement("i"); p.style.setProperty("--a", (i * 20) + "deg"); p.style.setProperty("--r", (60 + (i % 3) * 18) + "px"); burst.appendChild(p); }
      setTimeout(function () { $(".bk-done__h", root).focus({ preventScroll: true }); }, 80);
      if (root.getBoundingClientRect().top < 70) root.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    };
    $("[data-bk-next]", form).addEventListener("click", function () { if (!check(cur)) return; if (cur === 3) finish(); else go(cur + 1, 1); });
    backBtn.addEventListener("click", function () { go(cur - 1, -1); });
    dots.forEach(function (li, i) { li.addEventListener("click", function () { if (i < cur && !root.classList.contains("is-done")) go(i, -1); }); });
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    form.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); $("[data-bk-next]", form).click(); } });

    /* .ics for the chosen day + window */
    $("[data-bk-ics]", root).addEventListener("click", function () {
      if (!state.day || !state.slot) return;
      var p = function (n) { return (n < 10 ? "0" : "") + n; };
      var stamp = function (x, h) { return x.getFullYear() + p(x.getMonth() + 1) + p(x.getDate()) + "T" + p(h) + "0000"; };
      var now = new Date(), c = state.clinic;
      var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Medica Stem Cells//Booking//EN", "BEGIN:VEVENT",
        "UID:" + now.getTime() + "@medicastemcells.com", "DTSTAMP:" + now.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
        "DTSTART:" + stamp(state.day, state.slot[2]), "DTEND:" + stamp(state.day, state.slot[2] + 2),
        "SUMMARY:Medica Stem Cells — " + (state.type === "Call back" ? "call back window" : "consultation (to be confirmed)"),
        "LOCATION:" + (c.addr || "").replace(/,/g, "\\,"), "DESCRIPTION:Our team will call you to confirm the exact time. Clinic phone: " + c.phone,
        "END:VEVENT", "END:VCALENDAR"].join("\r\n");
      var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "medica-appointment.ics";
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    });

    /* card glow follows the pointer */
    root.addEventListener("pointermove", function (e) { var r = root.getBoundingClientRect(); root.style.setProperty("--gx", (e.clientX - r.left) + "px"); root.style.setProperty("--gy", (e.clientY - r.top) + "px"); });
    live();
  }

  /* ---------- journey line ---------- */
  var journey = $("[data-bk-journey]");
  if (journey) {
    if ("IntersectionObserver" in window && !reduce) {
      var jo = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { journey.classList.add("is-in"); jo.disconnect(); } }); }, { threshold: .3 });
      jo.observe(journey);
    } else journey.classList.add("is-in");
  }

  /* ---------- open now (Dublin time, Mon–Sat 9–18) ---------- */
  var open = $("[data-bk-open]");
  if (open) {
    try {
      var parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Dublin", weekday: "short", hour: "numeric", hour12: false }).formatToParts(new Date());
      var wd = parts.filter(function (p) { return p.type === "weekday"; })[0].value, hr = +parts.filter(function (p) { return p.type === "hour"; })[0].value;
      var isOpen = wd !== "Sun" && hr >= 9 && hr < 18;
      open.classList.add(isOpen ? "is-open" : "is-closed");
      $("span", open).textContent = (isOpen ? "Open now · " : "Closed now · ") + "Monday to Saturday, 9am – 6pm";
    } catch (e) { /* keep the plain hours */ }
  }

  /* ---------- clinic ribbon ---------- */
  var rib = $("[data-bk-ribbon]");
  if (rib && M.clinics) {
    var seen = {}, cities = M.clinics.filter(function (c) { if (seen[c.city]) return false; seen[c.city] = 1; return true; });
    var one = cities.map(function (c) { return "<span>" + esc(c.city) + "<i></i></span>"; }).join("");
    rib.innerHTML = one + one;
  }

  /* ---------- FAQs ---------- */
  var faq = $("[data-bk-faq]");
  if (faq && M.faqs) {
    var PICK = ["Do I need a GP referral", "Who will my consultation be with", "What are the next steps", "What is the cancellation policy", "Does my age make a difference"];
    var list = PICK.map(function (p) { return M.faqs.filter(function (f) { return f.q.indexOf(p) === 0; })[0]; }).filter(Boolean);
    faq.innerHTML = list.map(function (f, i) {
      return '<div class="bk-q' + (i ? "" : " is-open") + '" style="--k:' + i + '"><h3><button type="button" aria-expanded="' + (i ? "false" : "true") + '" aria-controls="bk-q' + i + '" id="bk-qb' + i + '">' +
        '<span class="bk-q__n">0' + (i + 1) + "</span><span>" + esc(f.q) + '</span><i aria-hidden="true"></i></button></h3>' +
        '<div class="bk-q__a" id="bk-q' + i + '" role="region" aria-labelledby="bk-qb' + i + '"><div><p>' + esc(f.a) + "</p></div></div></div>";
    }).join("");
    faq.addEventListener("click", function (e) {
      var b = e.target.closest("button[aria-expanded]"); if (!b) return;
      var q = b.closest(".bk-q"), on = !q.classList.contains("is-open");
      $$(".bk-q", faq).forEach(function (x) { x.classList.remove("is-open"); $("button", x).setAttribute("aria-expanded", "false"); });
      q.classList.toggle("is-open", on); b.setAttribute("aria-expanded", on);
    });
  }
})();
