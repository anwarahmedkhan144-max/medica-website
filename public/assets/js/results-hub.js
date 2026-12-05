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
      : '<iframe src="https://www.youtube-nocookie.com/embed/' + item.id + '?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="' + esc(item.name) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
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

  /* ---------- read: story rail ---------- */
  var rail = document.querySelector("[data-rh-rail]");
  if (rail && STORIES.length) {
    var picks = STORIES.filter(function (s) { return s.q.length >= 110 && s.q.length <= 300; }).slice(0, 12);
    rail.innerHTML = '<div class="rh-rail__track">' + picks.map(function (s, i) {
      return '<figure class="rh-story' + (i % 4 === 1 ? " rh-story--ink" : i % 4 === 3 ? " rh-story--mint" : "") + '" style="--i:' + i + '">' + QM +
        "<blockquote>" + esc(s.q) + "</blockquote>" +
        '<figcaption><i class="rh-av">' + esc(initials(s.n)) + "</i><span><b>" + esc(s.n) + "</b><small>" + esc((s.area ? s.area + " · " : "") + s.d) + "</small></span></figcaption></figure>";
    }).join("") + '<a class="rh-story rh-story--all" href="patient-stories.html"><span>Read all</span><b>' + STORIES.length + '</b><span>patient stories</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg></a></div>';
    var bar = document.querySelector("[data-rh-progress]");
    var prog = function () { var max = rail.scrollWidth - rail.clientWidth; if (bar) bar.style.transform = "scaleX(" + (max > 0 ? Math.max(.08, rail.scrollLeft / max) : 1) + ")"; };
    rail.addEventListener("scroll", prog, { passive: true }); prog();
    var step = function (dir) { var c = rail.querySelector(".rh-story"); var w = c ? c.getBoundingClientRect().width + 20 : 340; rail.scrollBy({ left: dir * w, behavior: reduce ? "auto" : "smooth" }); };
    var pv = document.querySelector("[data-rh-prev]"), nx = document.querySelector("[data-rh-next]");
    if (pv) pv.addEventListener("click", function () { step(-1); });
    if (nx) nx.addEventListener("click", function () { step(1); });
    // drag to scroll with a mouse
    var down = false, sx = 0, sl = 0, moved = false;
    rail.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; rail.classList.add("is-drag"); });
    window.addEventListener("pointermove", function (e) { if (!down) return; var dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; rail.scrollLeft = sl - dx; });
    window.addEventListener("pointerup", function () { down = false; rail.classList.remove("is-drag"); });
    rail.addEventListener("click", function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
    rail.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { e.preventDefault(); step(1); } if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); } });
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

  /* ---------- listen: record sleeves ---------- */
  var sleeves = document.querySelector("[data-rh-podcasts]");
  if (sleeves && PODS.length) {
    sleeves.innerHTML = PODS.slice(0, 4).map(function (p, i) {
      return '<button type="button" class="rh-sleeve reveal" data-p="' + i + '" style="--d:' + (i * 0.08).toFixed(2) + 's" aria-label="Play podcast episode ' + p.ep + " with " + esc(p.name) + '">' +
        '<span class="rh-sleeve__art"><span class="rh-sleeve__disc"><i></i></span>' +
        '<span class="rh-sleeve__cover"><img src="' + esc(p.cover) + '" alt="" loading="lazy" referrerpolicy="no-referrer"' + (p.id ? ' data-yt="' + p.id + '"' : "") + '><span class="rh-play">' + PLAY + "</span></span></span>" +
        '<span class="rh-sleeve__meta"><small>EP ' + (p.ep < 10 ? "0" : "") + p.ep + "</small><b>" + esc(p.name) + "</b><span>" + esc(p.area) + "</span></span></button>";
    }).join("");
    sleeves.addEventListener("click", function (e) { var b = e.target.closest("[data-p]"); if (b) openPlayer(PODS[+b.getAttribute("data-p")]); });
    // these were added after site.js looked for .reveal, so watch them here
    var els = sleeves.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && !reduce) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }); }, { threshold: .2 });
      els.forEach(function (el) { io.observe(el); });
    } else els.forEach(function (el) { el.classList.add("is-in"); });
  }
})();
