/* Results landing page (hub) — markup: src/site/pages/results.html (rh- sections); styles: assets/css/results-hub.css.
   Uses MEDICA_WRITTEN (testimonials.js), MEDICA_VIDEOS (video-data.js) and MEDICA_PODCASTS (podcast-data.js). */
(function () {
  "use strict";
  var UP = "https://medicastemcells.com/wp-content/uploads/";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LABEL = { knee: "Knee", hip: "Hip", shoulder: "Shoulder", back: "Back", elbow: "Elbow", hand: "Hand & wrist", wrist: "Hand & wrist", foot: "Foot & ankle", ankle: "Ankle" };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function clean(q) { return String(q).replace(/^\s*[“"]\s*/, "").replace(/\s*[”"]\s*$/, ""); }
  function initials(n) { var p = String(n).replace(/[^A-Za-z .'-]/g, "").split(/[\s.]+/).filter(Boolean); return ((p[0] || "?")[0] + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); }
  function areaOf(a) { var k = String(a || "").split(" ").filter(Boolean)[0]; return k && LABEL[k] ? LABEL[k] : ""; }
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
  var QM = '<svg class="rh-qm" viewBox="0 0 48 36" aria-hidden="true"><path d="M19 2C9 5 2 13 2 23c0 7 4 11 10 11 5 0 9-4 9-9s-4-8-8-8h-2c1-6 5-10 9-12zM45 2c-10 3-17 11-17 21 0 7 4 11 10 11 5 0 9-4 9-9s-4-8-8-8h-2c1-6 5-10 9-12z"/></svg>';

  /* ---------- data ---------- */
  var STORIES = (window.MEDICA_WRITTEN || []).map(function (t) { return { q: clean(t.q), n: t.n, d: t.d, area: areaOf(t.a) }; });
  function vidName(path) {
    var f = String(path || "").split("/").pop().replace(/\.(jpe?g|png|webp)$/i, "");
    if (/whatsapp|chatgpt|ytimg|^maxres|^hq/i.test(f)) return "";
    f = f.replace(/-scaled$/i, "").replace(/-?thumbnail.*$/i, "").replace(/-?\d{1,2}\.\d{1,2}\.\d{2,4}/g, "").replace(/-\d+$/, "");
    return f.split("-").filter(Boolean).join(" ").replace(/\bO ([A-Z])/g, "O’$1");
  }
  var VIDEOS = (window.MEDICA_VIDEOS || []).map(function (v) {
    var thumb = /^https?:/.test(v[3]) ? v[3] : UP + v[3];
    return { kind: "video", id: v[0], area: areaOf(v[1]) || String(v[2] || "").replace(/ Pain$/i, ""), name: vidName(v[3]) || "Patient story", thumb: thumb };
  });
  var PODS = (window.MEDICA_PODCASTS || []).map(function (e, i, all) {
    return { kind: "podcast", id: e[0], name: e[1], area: e[2], cover: UP + e[4], mp4: e[5] ? UP + e[5] : "", ep: all.length - i };
  });
  var N = { written: STORIES.length, videos: VIDEOS.length, podcasts: PODS.length };
  document.querySelectorAll("[data-rh-n]").forEach(function (el) {
    var v = N[el.getAttribute("data-rh-n")]; if (!v) return;
    if (el.hasAttribute("data-count")) el.setAttribute("data-count", v);
    el.textContent = v;
  });
  function yt(id, q) { return "https://i.ytimg.com/vi/" + id + "/" + (q || "hqdefault") + ".jpg"; }
  // designed thumbnails come from the clinic's site; fall back to YouTube's own picture if one fails
  document.addEventListener("error", function (ev) {
    var img = ev.target;
    if (!img || img.tagName !== "IMG" || !img.getAttribute("data-yt") || img.getAttribute("data-fb")) return;
    img.setAttribute("data-fb", "1"); img.src = yt(img.getAttribute("data-yt"));
  }, true);

  /* ---------- player ---------- */
  var box = document.querySelector("[data-rh-box]"), media = box && box.querySelector("[data-rh-media]"), cap = box && box.querySelector("[data-rh-cap]"), lastFocus = null;
  function openPlayer(item) {
    if (!box) return;
    lastFocus = document.activeElement;
    media.innerHTML = item.mp4
      ? '<video src="' + item.mp4 + '" controls autoplay playsinline></video>'
      : '<iframe src="https://www.youtube-nocookie.com/embed/' + item.id + '?autoplay=1&rel=0&modestbranding=1&playsinline=1&cc_load_policy=0&enablejsapi=1" title="' + esc(item.name) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    if (window.mscNoCaptions) window.mscNoCaptions(media.querySelector("iframe"));   // hide YouTube auto-subtitles
    cap.innerHTML = (item.kind === "podcast" ? '<span class="rh-chip">Podcast · EP ' + item.ep + "</span>" : '<span class="rh-chip">Video story</span>') + "<b>" + esc(item.name) + "</b>" + (item.area ? " · " + esc(item.area) : "");
    box.hidden = false; document.documentElement.classList.add("rh-lock");
    requestAnimationFrame(function () { box.classList.add("is-open"); });
    box.querySelector(".rh-box__close").focus();
  }
  function closePlayer() {
    if (!box || box.hidden) return;
    box.classList.remove("is-open"); document.documentElement.classList.remove("rh-lock");
    setTimeout(function () { box.hidden = true; media.innerHTML = ""; }, reduce ? 0 : 280);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (box) {
    box.addEventListener("click", function (e) { if (e.target.closest("[data-rh-close]")) closePlayer(); });
    document.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "Escape") closePlayer();
      if (e.key === "Tab") { e.preventDefault(); box.querySelector(".rh-box__close").focus(); }
    });
  }

  /* ---------- hero deck ---------- */
  var deck = document.querySelector("[data-rh-deck]");
  if (deck && STORIES.length && VIDEOS.length && PODS.length) {
    var quotes = STORIES.filter(function (s) { return s.q.length >= 60 && s.q.length <= 150; });
    var qi = 0, vi = 0, pi = 0;
    var readCard = function () { var s = quotes[qi % quotes.length]; return '<span class="rh-dcard__tag">Patient story</span>' + QM + '<p class="rh-dcard__q">' + esc(s.q) + '</p><span class="rh-dcard__by"><i class="rh-av">' + esc(initials(s.n)) + "</i><b>" + esc(s.n) + "</b>" + (s.area ? "<small>" + esc(s.area) + "</small>" : "") + "</span>"; };
    var watchCard = function () { var v = VIDEOS[vi % 6]; return '<img src="' + esc(v.thumb) + '" alt="" data-yt="' + v.id + '" referrerpolicy="no-referrer"><span class="rh-dcard__shade"></span><span class="rh-dcard__tag">Video story</span><span class="rh-play">' + PLAY + "<i></i></span>" + '<span class="rh-dcard__by"><b>' + esc(v.name) + "</b><small>" + esc(v.area) + "</small></span>"; };
    var listenCard = function () { var p = PODS[pi % 6]; return '<span class="rh-dcard__tag">Podcast · EP ' + p.ep + '</span><span class="rh-mini-disc"><i></i></span><span class="rh-bars">' + new Array(28).join("<i></i>") + '<i></i></span><span class="rh-dcard__by"><b>' + esc(p.name) + "</b><small>" + esc(p.area) + "</small></span>"; };
    deck.innerHTML =
      '<button type="button" class="rh-dcard rh-dcard--read" data-k="read"></button>' +
      '<button type="button" class="rh-dcard rh-dcard--watch" data-k="watch"></button>' +
      '<button type="button" class="rh-dcard rh-dcard--listen" data-k="listen"></button>';
    var cards = [].slice.call(deck.children), order = [0, 1, 2];
    var fill = function (c) {
      var k = c.getAttribute("data-k");
      c.innerHTML = k === "read" ? readCard() : k === "watch" ? watchCard() : listenCard();
      c.setAttribute("aria-label", k === "read" ? "Read patient stories" : k === "watch" ? "Play this video story" : "Play this podcast episode");
    };
    cards.forEach(fill);
    var place = function () { order.forEach(function (ci, pos) { cards[ci].setAttribute("data-pos", pos); cards[ci].tabIndex = pos === 0 ? 0 : -1; }); };
    place();
    var shuffle = function () {
      var front = cards[order[0]], k = front.getAttribute("data-k");
      front.classList.add("is-leaving");
      setTimeout(function () {
        front.classList.remove("is-leaving");
        if (k === "read") qi++; else if (k === "watch") vi++; else pi++;
        fill(front);
        order.push(order.shift()); place();
      }, reduce ? 0 : 420);
    };
    var timer = null, start = function () { if (!reduce && !timer) timer = setInterval(shuffle, 4200); }, stop = function () { clearInterval(timer); timer = null; };
    start();
    deck.addEventListener("mouseenter", stop); deck.addEventListener("mouseleave", start);
    deck.addEventListener("focusin", stop); deck.addEventListener("focusout", start);
    deck.addEventListener("click", function (e) {
      var c = e.target.closest(".rh-dcard"); if (!c) return;
      if (c.getAttribute("data-pos") !== "0") { var ci = cards.indexOf(c); order = [ci].concat(order.filter(function (x) { return x !== ci; })); place(); return; }
      var k = c.getAttribute("data-k");
      if (k === "read") location.href = "patient-stories.html";
      else if (k === "watch") openPlayer(VIDEOS[vi % 6]);
      else openPlayer(PODS[pi % 6]);
    });
  }

  /* ---------- read: story rail ----------
     Drifts sideways on its own (an endless loop: the set of cards is rendered twice and the scroll
     position wraps by one set width). It pauses while the pointer is over it, while it has focus,
     while someone drags / swipes it, when it is off screen and when the pause button is pressed.
     Drag with a mouse (grab hand), swipe on touch, or use the arrow buttons / arrow keys. */
  var rail = document.querySelector("[data-rh-rail]");
  if (rail && STORIES.length) {
    var picks = STORIES.filter(function (s) { return s.q.length >= 110 && s.q.length <= 300; }).slice(0, 12);
    var set = function (copy) {
      return picks.map(function (s, i) {
        return '<figure class="rh-story' + (i % 4 === 1 ? " rh-story--ink" : i % 4 === 3 ? " rh-story--mint" : "") + '"' + (copy ? ' aria-hidden="true"' : "") + ">" + QM +
          "<blockquote>" + esc(s.q) + "</blockquote>" +
          '<figcaption><i class="rh-av">' + esc(initials(s.n)) + "</i><span><b>" + esc(s.n) + "</b><small>" + esc((s.area ? s.area + " · " : "") + s.d) + "</small></span></figcaption></figure>";
      }).join("") + '<a class="rh-story rh-story--all" href="patient-stories.html"' + (copy ? ' aria-hidden="true" tabindex="-1"' : "") + '><span>Read all</span><b>' + STORIES.length + '</b><span>patient stories</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg></a>';
    };
    rail.innerHTML = '<div class="rh-rail__track">' + set(false) + set(true) + "</div>";
    var track = rail.firstChild, cardsN = picks.length + 1;
    var setW = 0, measure = function () { var n = track.children[cardsN]; setW = n ? n.offsetLeft - track.children[0].offsetLeft : 0; };
    measure(); window.addEventListener("resize", measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    var wrap = function () { if (!setW) return; if (rail.scrollLeft >= setW) rail.scrollLeft -= setW; else if (rail.scrollLeft <= 0) rail.scrollLeft += setW; };
    var bar = document.querySelector("[data-rh-progress]");
    var prog = function () { if (bar && setW) bar.style.transform = "scaleX(" + Math.max(.04, (rail.scrollLeft % setW) / setW) + ")"; };

    // auto drift
    var pos = 0, last = 0, hover = false, focus = false, held = false, seen = true, paused = reduce, idleUntil = 0, auto = false;
    var SPEED = 38; // px per second
    rail.addEventListener("scroll", function () { if (!auto) wrap(); prog(); }, { passive: true });
    var tick = function (t) {
      var dt = last ? Math.min(250, t - last) : 0; last = t;
      var run = !paused && !hover && !focus && !held && seen && t > idleUntil && setW;
      if (run) {
        if (!auto) { pos = rail.scrollLeft; auto = true; rail.classList.add("is-auto"); }
        pos += SPEED * dt / 1000;
        if (pos >= setW) pos -= setW;
        rail.scrollLeft = pos;
      } else if (auto) { auto = false; rail.classList.remove("is-auto"); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    var nudge = function (ms) { idleUntil = performance.now() + (ms || 2500); };
    rail.addEventListener("mouseenter", function () { hover = true; });
    rail.addEventListener("mouseleave", function () { hover = false; });
    rail.addEventListener("focusin", function () { focus = true; });
    rail.addEventListener("focusout", function () { focus = false; });
    rail.addEventListener("touchstart", function () { held = true; }, { passive: true });
    rail.addEventListener("touchend", function () { held = false; nudge(3000); }, { passive: true });
    rail.addEventListener("wheel", function () { nudge(2500); }, { passive: true });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { seen = en[0].isIntersecting; }).observe(rail);

    // pause / play button
    var pz = document.querySelector("[data-rh-pause]");
    var syncPause = function () { if (!pz) return; pz.setAttribute("aria-pressed", paused ? "true" : "false"); pz.setAttribute("aria-label", paused ? "Play the moving stories" : "Pause the moving stories"); pz.classList.toggle("is-paused", paused); };
    if (pz) { pz.addEventListener("click", function () { paused = !paused; syncPause(); }); syncPause(); }

    // arrows
    var step = function (dir) { var n = rail.querySelector(".rh-story"); var w = n ? n.getBoundingClientRect().width + 20 : 340; nudge(2600); rail.scrollBy({ left: dir * w, behavior: reduce ? "auto" : "smooth" }); };
    var pv = document.querySelector("[data-rh-prev]"), nx = document.querySelector("[data-rh-next]");
    if (pv) pv.addEventListener("click", function () { step(-1); });
    if (nx) nx.addEventListener("click", function () { step(1); });
    rail.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { e.preventDefault(); step(1); } if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); } });

    // drag with a mouse (grab hand)
    var sx = 0, sl = 0, moved = false, dragging = false;
    rail.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse" || e.button !== 0) return; dragging = held = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; rail.classList.add("is-drag"); e.preventDefault(); });
    window.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true;
      var x = sl - dx;
      if (setW) { if (x >= setW) { x -= setW; sl -= setW; } else if (x <= 0) { x += setW; sl += setW; } }
      rail.scrollLeft = x;
    });
    window.addEventListener("pointerup", function () { if (!dragging) return; dragging = held = false; rail.classList.remove("is-drag"); nudge(1800); });
    rail.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  }

  /* ---------- watch: video mosaic ---------- */
  var mosaic = document.querySelector("[data-rh-videos]");
  if (mosaic && VIDEOS.length) {
    mosaic.innerHTML = VIDEOS.slice(0, 5).map(function (v, i) {
      return '<button type="button" class="rh-vid' + (i === 0 ? " rh-vid--lead" : "") + '" data-v="' + i + '" style="--i:' + i + '" aria-label="Play the video story from ' + esc(v.name) + '">' +
        '<img src="' + esc(v.thumb) + '" alt="" loading="lazy" data-yt="' + v.id + '" referrerpolicy="no-referrer">' +
        '<span class="rh-vid__shade"></span><span class="rh-play' + (i === 0 ? " rh-play--lg" : "") + '">' + PLAY + "<i></i><i></i></span>" +
        '<span class="rh-vid__meta">' + (i === 0 ? '<span class="rh-chip rh-chip--live"><i></i>Newest story</span>' : "") + "<b>" + esc(v.name) + "</b><small>" + esc(v.area) + "</small></span></button>";
    }).join("");
    mosaic.addEventListener("click", function (e) { var b = e.target.closest("[data-v]"); if (b) openPlayer(VIDEOS[+b.getAttribute("data-v")]); });
    mosaic.addEventListener("pointermove", function (e) {
      var b = e.target.closest(".rh-vid"); if (!b) return;
      var r = b.getBoundingClientRect(); b.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%"); b.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    });
  }

  /* ---------- listen: podcast studio ----------
     Left: the newest episode as a large "featured" card with a live waveform and a play button.
     Right: the next five episodes as a list; each row plays its episode in the same player. */
  var pods = document.querySelector("[data-rh-podcasts]");
  if (pods && PODS.length) {
    var two = function (n) { return (n < 10 ? "0" : "") + n; };
    var wave = function (seed, n) {
      var h = 0, s = String(seed), out = "";
      for (var k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) >>> 0;
      for (var j = 0; j < n; j++) { h = (h * 1103515245 + 12345) >>> 0; var v = 22 + (h % 78); out += '<i style="--h:' + v + "%;--w:" + (j * 0.045).toFixed(2) + 's"></i>'; }
      return out;
    };
    var img = function (p) { return '<img src="' + esc(p.cover) + '" alt="" loading="lazy" referrerpolicy="no-referrer"' + (p.id ? ' data-yt="' + p.id + '"' : "") + ">"; };
    var f = PODS[0], rest = PODS.slice(1, 6);
    pods.innerHTML =
      '<button type="button" class="rh-pod-feat reveal" data-p="0" aria-label="Play podcast episode ' + f.ep + " with " + esc(f.name) + '">' +
        '<span class="rh-pod-feat__media">' + img(f) + '<span class="rh-pod-feat__glare"></span>' +
          '<span class="rh-chip rh-chip--live"><i></i>Latest episode</span></span>' +
        '<span class="rh-pod-feat__body">' +
          '<span class="rh-pod-feat__ep">Episode ' + two(f.ep) + "</span>" +
          "<b>" + esc(f.name) + "</b><small>" + esc(f.area) + " · patient conversation</small>" +
          '<span class="rh-wave" aria-hidden="true">' + wave(f.name, 54) + "</span>" +
          '<span class="rh-pod-feat__go"><span class="rh-play">' + PLAY + '<i></i></span>Play episode</span>' +
        "</span></button>" +
      '<ol class="rh-pod-list">' + rest.map(function (p, i) {
        return '<li class="reveal" style="--d:' + (0.08 + i * 0.07).toFixed(2) + 's"><button type="button" class="rh-pod-row" data-p="' + (i + 1) + '" aria-label="Play podcast episode ' + p.ep + " with " + esc(p.name) + '">' +
          '<span class="rh-pod-row__n">' + two(p.ep) + "</span>" +
          '<span class="rh-pod-row__thumb">' + img(p) + "</span>" +
          '<span class="rh-pod-row__txt"><b>' + esc(p.name) + "</b><small>" + esc(p.area) + "</small></span>" +
          '<span class="rh-pod-row__eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
          '<span class="rh-pod-row__play" aria-hidden="true">' + PLAY + "</span></button></li>";
      }).join("") + "</ol>";
    pods.addEventListener("click", function (e) { var t = e.target.closest("[data-p]"); if (t) openPlayer(PODS[+t.getAttribute("data-p")]); });
    // these were added after site.js looked for .reveal, so watch them here
    var els = pods.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && !reduce) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }); }, { threshold: .15 });
      els.forEach(function (el) { io.observe(el); });
    } else els.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- shared: reveal + count-up for content built here (site.js only sees what exists when it runs) ---------- */
  var M = window.MEDICA || {};
  function revealIn(root) {
    var els = root.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && !reduce) {
      var o = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); o.unobserve(en.target); } }); }, { threshold: .15 });
      els.forEach(function (el) { o.observe(el); });
    } else els.forEach(function (el) { el.classList.add("is-in"); });
  }
  function countUp(root) {
    var els = root.querySelectorAll("[data-rh-up]");
    var run = function (el) {
      var to = +el.getAttribute("data-rh-up"), t0 = 0;
      if (reduce) { el.textContent = to; return; }
      var f = function (t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    };
    if (!("IntersectionObserver" in window)) { els.forEach(run); return; }
    var o = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { run(en.target); o.unobserve(en.target); } }); }, { threshold: .5 });
    els.forEach(function (el) { el.textContent = "0"; o.observe(el); });
  }
  function mentions(re) { return STORIES.filter(function (s) { return re.test(s.q); }); }
  function quoteFor(list) {
    var q = list.filter(function (s) { return s.q.length >= 50 && s.q.length <= 170; })[0] || list[0];
    return q ? q : null;
  }

  /* ---------- life: moments with a crossfading photo stage ---------- */
  var momentsEl = document.querySelector("[data-rh-moments]"), stage = document.querySelector("[data-rh-stage]");
  if (momentsEl && stage && STORIES.length) {
    var MOMENTS = [
      { t: "Back in the garden", s: "Walking further, kneeling and getting about outdoors", re: /\b(walk|walking|garden|gardening|outdoors|hike|hiking)\b/i,
        ico: '<svg viewBox="0 0 40 40"><path class="stem" d="M20 34V18"/><path class="leaf l1" d="M20 24c-6 0-9-4-9-9 6 0 9 4 9 9z"/><path class="leaf l2" d="M20 20c0-6 4-9 9-9 0 6-4 9-9 9z"/><path d="M10 34h20"/></svg>' },
      { t: "Back to sport", s: "Golf, tennis, the gym and the hobbies they had stopped", re: /\b(golf|tennis|sport|sports|gym|running|run|swim|swimming|cycling|football|hurling|dance|dancing)\b/i,
        ico: '<svg viewBox="0 0 40 40"><circle class="ball" cx="27" cy="12" r="4"/><path d="M8 33l14-14"/><path d="M21 20l3 3"/><path class="arc" d="M27 12C18 6 9 12 6 20" stroke-dasharray="2 4"/></svg>' },
      { t: "Time with family", s: "Down on the floor with the grandchildren again", re: /\b(grand\w*|family|children|kids|daughter|son|husband|wife)\b/i,
        ico: '<svg viewBox="0 0 40 40"><circle cx="14" cy="11" r="4"/><circle cx="27" cy="16" r="3"/><path d="M7 33v-8a7 7 0 0 1 14 0v8"/><path d="M21 33v-5a6 6 0 0 1 12 0v5"/><path class="heart" d="M20 6.5c1-2 4-2 4 .5 0 2-4 4.5-4 4.5s-4-2.5-4-4.5c0-2.5 3-2.5 4-.5z"/></svg>' }
    ];
    momentsEl.innerHTML = MOMENTS.map(function (m, i) {
      var list = mentions(m.re), q = quoteFor(list);
      return '<li class="reveal" style="--d:' + (0.1 + i * 0.08).toFixed(2) + 's"><button type="button" class="rh-moment' + (i === 0 ? " is-on" : "") + '" data-k="' + i + '" aria-pressed="' + (i === 0) + '">' +
        '<span class="rh-moment__ico" aria-hidden="true">' + m.ico + "</span>" +
        '<span class="rh-moment__txt"><b>' + m.t + "</b><small>" + m.s + "</small>" +
        (q ? '<span class="rh-moment__q">“' + esc(q.q) + "” <cite>" + esc(q.n) + "</cite></span>" : "") + "</span>" +
        '<span class="rh-moment__n"><b data-rh-up="' + list.length + '">' + list.length + "</b><small>stories</small></span>" +
        '<span class="rh-moment__bar" aria-hidden="true"><i></i></span></button></li>';
    }).join("");
    var minis = document.querySelector("[data-rh-minis]");
    if (minis) {
      var MINI = [["Sleeping through the night", /\b(sleep|sleeping|slept|night)\b/i], ["Fewer painkillers", /\b(painkillers?|pain killers?|tablets|medication|pills)\b/i], ["Climbing stairs again", /\bstairs?\b/i]];
      minis.innerHTML = MINI.map(function (m, i) { return '<span class="rh-mini reveal" style="--d:' + (0.3 + i * 0.07).toFixed(2) + 's"><b data-rh-up="' + mentions(m[1]).length + '">' + mentions(m[1]).length + "</b>" + m[0] + "</span>"; }).join("");
      countUp(minis);
    }
    countUp(momentsEl); revealIn(momentsEl); if (minis) revealIn(minis);
    var btns = [].slice.call(momentsEl.querySelectorAll(".rh-moment")), imgs = [].slice.call(stage.querySelectorAll("img")), tag = document.querySelector("[data-rh-stagetag]");
    var cur = 0, show = function (k) {
      cur = k;
      btns.forEach(function (x, i) { x.classList.toggle("is-on", i === k); x.setAttribute("aria-pressed", i === k ? "true" : "false"); });
      imgs.forEach(function (im, i) { im.classList.toggle("is-on", i === k); });
      if (tag) { tag.classList.remove("is-swap"); void tag.offsetWidth; tag.textContent = MOMENTS[k].t; tag.classList.add("is-swap"); }
    };
    var hold = false, seenLife = false;
    btns.forEach(function (x, i) {
      x.addEventListener("click", function () { show(i); });
      x.addEventListener("mouseenter", function () { hold = true; show(i); });
      x.addEventListener("mouseleave", function () { hold = false; });
      x.addEventListener("focus", function () { hold = true; show(i); });
      x.addEventListener("blur", function () { hold = false; });
    });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { seenLife = es[0].isIntersecting; }).observe(stage);
    if (!reduce) setInterval(function () { if (!hold && seenLife && !document.hidden) show((cur + 1) % MOMENTS.length); }, 5200);
    // gentle parallax on the photo stage
    if (!reduce) stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      stage.style.setProperty("--px", ((e.clientX - r.left) / r.width - .5).toFixed(3));
      stage.style.setProperty("--py", ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
  }

  /* ---------- research: tilting paper cards ---------- */
  var papers = document.querySelector("[data-rh-papers]");
  if (papers && (M.publications || []).length) {
    var P = M.publications;
    papers.innerHTML = P.map(function (p, i) {
      return '<a class="rh-paper reveal" style="--d:' + (i * 0.08).toFixed(2) + 's" href="' + esc(p.href) + '" target="_blank" rel="noopener">' +
        '<span class="rh-paper__in">' +
          '<span class="rh-paper__cover">' + (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy" width="720" height="720">' : "") + '<span class="rh-paper__shine"></span></span>' +
          '<span class="rh-paper__body"><span class="rh-paper__meta"><span class="rh-paper__type">' + esc(p.type) + '</span><span class="rh-paper__no">0' + (i + 1) + "</span></span>" +
          '<span class="rh-paper__title">' + esc(p.title) + "</span>" +
          '<span class="rh-paper__go">Read the paper <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg></span></span>' +
        "</span></a>";
    }).join("");
    var types = {}; P.forEach(function (p) { types[p.type] = (types[p.type] || 0) + 1; });
    var stats = document.querySelector("[data-rh-labstats]");
    if (stats) {
      stats.innerHTML = '<div><dt>Publications</dt><dd data-rh-up="' + P.length + '">' + P.length + "</dd></div>" + Object.keys(types).map(function (k) {
        return "<div><dt>" + esc(types[k] > 1 ? k.replace(/y$/, "ie") + "s" : k) + '</dt><dd data-rh-up="' + types[k] + '">' + types[k] + "</dd></div>";
      }).join("") + '<div><dt>Areas studied</dt><dd>Knee &amp; shoulder</dd></div>';
      countUp(stats);
    }
    revealIn(papers);
    if (!reduce && window.matchMedia("(hover: hover)").matches) {
      papers.addEventListener("pointermove", function (e) {
        var a = e.target.closest(".rh-paper"); if (!a) return;
        var r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        a.style.setProperty("--rx", (-y * 10).toFixed(2) + "deg"); a.style.setProperty("--ry", (x * 12).toFixed(2) + "deg");
        a.style.setProperty("--gx", ((x + .5) * 100).toFixed(1) + "%"); a.style.setProperty("--gy", ((y + .5) * 100).toFixed(1) + "%");
      });
      papers.addEventListener("pointerout", function (e) {
        var a = e.target.closest(".rh-paper"); if (!a || a.contains(e.relatedTarget)) return;
        a.style.setProperty("--rx", "0deg"); a.style.setProperty("--ry", "0deg");
      });
    }
  }

  /* ---------- articles: magazine layout ---------- */
  var mag = document.querySelector("[data-rh-mag]");
  if (mag && (M.articles || []).length) {
    var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>';
    mag.innerHTML = M.articles.slice(0, 3).map(function (a, i) {
      return '<a class="rh-art' + (i === 0 ? " rh-art--lead" : "") + ' reveal" style="--d:' + (i * 0.1).toFixed(2) + 's" href="' + esc(a.href) + '"' + (/^https?:/.test(a.href) ? ' target="_blank" rel="noopener"' : '') + '>' +
        '<span class="rh-art__img">' + (a.img ? '<img src="' + esc(a.img) + '" alt="' + esc(a.alt || "") + '" loading="lazy" width="900" height="600">' : "") + "</span>" +
        '<span class="rh-art__body"><span class="rh-art__cat">' + esc(a.cat) + "</span>" +
        '<span class="rh-art__title">' + esc(a.title) + "</span>" +
        (i === 0 ? '<span class="rh-art__text">' + esc(a.text) + "</span>" : "") +
        '<span class="rh-art__go"><span>Read article</span><i>' + ARROW + "</i></span></span></a>";
    }).join("");
    revealIn(mag);
  }

  /* ---------- video testimonials: 3D carousel ----------
     Cards sit on a curved track; the front one (offset 0) is large and playable, the rest turn away behind it.
     Moves on its own every 4.6s (paused on hover / focus / off screen), arrows, swipe, arrow keys and cDots. */
  var cine = document.querySelector("[data-rh-cine]");
  if (cine && VIDEOS.length) {
    var CV = VIDEOS.slice(0, 9), act = 0, nC = CV.length;
    cine.innerHTML = '<div class="rh-cine__track">' + CV.map(function (v, i) {
      return '<button type="button" class="rh-cine__card" data-i="' + i + '" aria-label="Video story from ' + esc(v.name) + (v.area ? ", " + esc(v.area) : "") + '">' +
        '<img src="' + esc(v.thumb) + '" alt="" loading="lazy" data-yt="' + v.id + '" referrerpolicy="no-referrer">' +
        '<span class="rh-cine__shade"></span><span class="rh-play rh-play--lg">' + PLAY + "<i></i><i></i></span>" +
        '<span class="rh-cine__meta"><b>' + esc(v.name) + "</b><small>" + esc(v.area) + "</small></span></button>";
    }).join("") + "</div>";
    var cCards = [].slice.call(cine.querySelectorAll(".rh-cine__card"));
    var amb = document.querySelector("[data-rh-cineamb]"), cineCap = document.querySelector("[data-rh-cinecap]"), cDotsEl = document.querySelector("[data-rh-cinedots]");
    if (cDotsEl) cDotsEl.innerHTML = CV.map(function () { return "<i></i>"; }).join("");
    var cDots = cDotsEl ? [].slice.call(cDotsEl.children) : [];
    var placeC = function () {
      cCards.forEach(function (card, i) {
        var d = i - act; if (d > nC / 2) d -= nC; if (d < -nC / 2) d += nC;
        card.style.setProperty("--d", d); card.style.setProperty("--ad", Math.abs(d));
        card.classList.toggle("is-front", d === 0); card.classList.toggle("is-far", Math.abs(d) > 2);
        card.tabIndex = d === 0 ? 0 : -1; card.setAttribute("aria-hidden", Math.abs(d) > 2 ? "true" : "false");
      });
      cDots.forEach(function (dt, i) { dt.classList.toggle("is-on", i === act); });
      var v = CV[act];
      if (cineCap) cineCap.innerHTML = '<span class="rh-chip">Video ' + (act + 1) + " / " + nC + "</span><b>" + esc(v.name) + "</b>" + (v.area ? "<span>" + esc(v.area) + "</span>" : "");
      if (amb) amb.style.backgroundImage = 'url("' + v.thumb.replace(/"/g, "") + '")';
    };
    var cGo = function (k) { act = (k + nC) % nC; placeC(); };
    placeC();
    cine.addEventListener("click", function (e) {
      var card = e.target.closest(".rh-cine__card"); if (!card || cineMoved) return;
      var i = +card.getAttribute("data-i");
      if (i === act) openPlayer(CV[i]); else cGo(i);
    });
    var cp = document.querySelector("[data-rh-cprev]"), cn = document.querySelector("[data-rh-cnext]");
    if (cp) cp.addEventListener("click", function () { cGo(act - 1); });
    if (cn) cn.addEventListener("click", function () { cGo(act + 1); });
    cine.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") { e.preventDefault(); cGo(act - 1); cCards[act].focus(); } if (e.key === "ArrowRight") { e.preventDefault(); cGo(act + 1); cCards[act].focus(); } });
    // swipe / drag
    var cx = null, cineMoved = false;
    cine.addEventListener("pointerdown", function (e) { cx = e.clientX; cineMoved = false; });
    cine.addEventListener("pointermove", function (e) { if (cx !== null && Math.abs(e.clientX - cx) > 10) cineMoved = true; });
    cine.addEventListener("pointerup", function (e) { if (cx === null) return; var dx = e.clientX - cx; cx = null; if (Math.abs(dx) > 40) cGo(act + (dx < 0 ? 1 : -1)); setTimeout(function () { cineMoved = false; }, 0); });
    cine.addEventListener("pointercancel", function () { cx = null; });
    // auto advance
    var cHold = false, cSeen = false;
    cine.addEventListener("mouseenter", function () { cHold = true; }); cine.addEventListener("mouseleave", function () { cHold = false; });
    cine.addEventListener("focusin", function () { cHold = true; }); cine.addEventListener("focusout", function () { cHold = false; });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { cSeen = es[0].isIntersecting; }).observe(cine);
    if (!reduce) setInterval(function () { if (!cHold && cSeen && !document.hidden && (!box || box.hidden)) cGo(act + 1); }, 4600);
  }

  /* ---------- podcast testimonials: episode cards ---------- */
  var epsEl = document.querySelector("[data-rh-eps]");
  if (epsEl && PODS.length) {
    var bars = function (seed) {
      var h = 7, s = String(seed), out = "";
      for (var k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) >>> 0;
      for (var j = 0; j < 22; j++) { h = (h * 1103515245 + 12345) >>> 0; out += '<i style="--h:' + (25 + h % 75) + "%;--w:" + (j * 0.05).toFixed(2) + 's"></i>'; }
      return out;
    };
    epsEl.innerHTML = PODS.slice(0, 4).map(function (p, i) {
      return '<button type="button" class="rh-ep reveal" data-p="' + i + '" style="--d:' + (i * 0.09).toFixed(2) + 's" aria-label="Play podcast episode ' + p.ep + " with " + esc(p.name) + '">' +
        '<span class="rh-ep__in">' +
          '<span class="rh-ep__cover"><img src="' + esc(p.cover) + '" alt="" loading="lazy" referrerpolicy="no-referrer"' + (p.id ? ' data-yt="' + p.id + '"' : "") + ">" +
            '<span class="rh-ep__no">EP ' + (p.ep < 10 ? "0" : "") + p.ep + "</span>" + (i === 0 ? '<span class="rh-chip rh-chip--live"><i></i>New</span>' : "") + "</span>" +
          '<span class="rh-ep__body"><b>' + esc(p.name) + "</b><small>" + esc(p.area) + "</small>" +
            '<span class="rh-ep__row"><span class="rh-ep__btn" aria-hidden="true"><svg class="rh-ep__ring" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22"/></svg>' + PLAY + "</span>" +
            '<span class="rh-ep__bars" aria-hidden="true">' + bars(p.name) + "</span></span></span>" +
        "</span></button>";
    }).join("");
    epsEl.addEventListener("click", function (e) { var t = e.target.closest("[data-p]"); if (t) openPlayer(PODS[+t.getAttribute("data-p")]); });
    revealIn(epsEl);
  }
})();
