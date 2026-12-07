/* Podcast testimonials page (markup: src/site/pages/podcast-testimonials.html; styles: assets/css/podcast-testimonials.css). Prefix pc-.
   Episodes: window.MEDICA_PODCASTS (assets/js/podcast-data.js). */
(function () {
  "use strict";
  var UP = "https://medicastemcells.com/wp-content/uploads/";
  var EPS = (window.MEDICA_PODCASTS || []).map(function (e, i, all) {
    return { id: e[0], name: e[1], area: e[2], group: e[3], cover: UP + e[4], mp4: e[5] ? UP + e[5] : "", ep: all.length - i, ix: i };
  });
  var GROUPS = [["all", "All episodes"], ["knee", "Knee"], ["hip", "Hip"], ["shoulder", "Shoulder"], ["hand", "Hand & wrist"], ["foot", "Foot & ankle"], ["elbow", "Elbow"]];
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function small(e) { return e.id ? "https://i.ytimg.com/vi/" + e.id + "/mqdefault.jpg" : e.cover; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function count(g) { return g === "all" ? EPS.length : EPS.filter(function (e) { return e.group === g; }).length; }
  // a repeatable "waveform" for each episode, seeded from its id
  function wave(e, n) {
    var s = 0, k = e.id || e.name, out = "";
    for (var i = 0; i < k.length; i++) s = (s * 31 + k.charCodeAt(i)) >>> 0;
    for (var j = 0; j < n; j++) {
      s = (s * 1103515245 + 12345) >>> 0;
      var h = 22 + (s % 70) * (0.55 + 0.45 * Math.sin(j / n * Math.PI));
      out += '<i style="--h:' + Math.round(h) + '%;--j:' + j + '"></i>';
    }
    return out;
  }
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
  var PREV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M19 5.5v13L9 12z"/></svg>';
  var NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M5 5.5v13L15 12z"/></svg>';

  document.querySelectorAll("[data-pc-count]").forEach(function (el) { el.textContent = count(el.getAttribute("data-pc-count")); });

  /* ---------- the episode player + guide ---------- */
  var player = document.querySelector("[data-pc-player]");
  var list = document.querySelector("[data-pc-list]");
  var chips = document.querySelector("[data-pc-chips]");
  var cur = EPS[0], filter = "all";

  function visible() { return EPS.filter(function (e) { return filter === "all" || e.group === filter; }); }

  function renderPlayer(e, play) {
    if (!player) return;
    var media = play
      ? (e.mp4
        ? '<video src="' + e.mp4 + '" poster="' + esc(e.cover) + '" controls autoplay playsinline></video>'
        : '<iframe src="https://www.youtube-nocookie.com/embed/' + e.id + '?autoplay=1&rel=0&modestbranding=1&playsinline=1&cc_load_policy=0&enablejsapi=1" title="Podcast episode ' + e.ep + ' with ' + esc(e.name) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>')
      : '<button type="button" class="pc-player__cover" data-pc-go aria-label="Play episode ' + e.ep + ' with ' + esc(e.name) + '">' +
        '<img src="' + esc(e.cover) + '" alt="" referrerpolicy="no-referrer" data-yt="' + e.id + '">' +
        '<span class="pc-player__btn">' + PLAY + '<i></i><i></i></span></button>';
    player.innerHTML =
      '<div class="pc-player__card' + (play ? " is-playing" : "") + '">' +
        '<div class="pc-player__media">' + media + '</div>' +
        '<div class="pc-player__body">' +
          '<div class="pc-player__meta"><span class="pc-player__ep">EP ' + pad(e.ep) + '</span><span class="pc-player__area">' + esc(e.area) + '</span></div>' +
          '<h3 class="pc-player__name">' + esc(e.name) + '</h3>' +
          '<div class="pc-wave' + (play ? " is-live" : "") + '" aria-hidden="true">' + wave(e, 64) + '</div>' +
          '<div class="pc-player__ctrl">' +
            '<button type="button" class="pc-ctrl" data-pc-step="-1" aria-label="Previous episode">' + PREV + '</button>' +
            '<button type="button" class="pc-ctrl pc-ctrl--main" data-pc-go aria-label="' + (play ? "Playing" : "Play") + ' episode ' + e.ep + '">' + PLAY + '</button>' +
            '<button type="button" class="pc-ctrl" data-pc-step="1" aria-label="Next episode">' + NEXT + '</button>' +
            '<span class="pc-player__status">' + (play ? '<i class="pc-eq"><b></b><b></b><b></b><b></b></i>Now playing' : "Ready to play") + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    if (window.mscNoCaptions) window.mscNoCaptions(player.querySelector("iframe"));   // hide YouTube auto-subtitles
    player.classList.remove("is-swap"); void player.offsetWidth; player.classList.add("is-swap");
  }

  function mark() {
    if (!list) return;
    list.querySelectorAll(".pc-ep").forEach(function (li) {
      var on = +li.getAttribute("data-ix") === cur.ix;
      li.classList.toggle("is-current", on);
      var b = li.querySelector("button"); if (b) b.setAttribute("aria-current", on ? "true" : "false");
    });
  }

  function select(e, play, scroll) {
    cur = e; renderPlayer(e, play); mark();
    if (scroll && window.matchMedia("(max-width: 980px)").matches) {
      var top = player.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: top, behavior: reduce ? "auto" : "smooth" });
    }
  }

  function renderList() {
    if (!list) return;
    list.innerHTML = visible().map(function (e, k) {
      return '<li class="pc-ep" data-ix="' + e.ix + '" style="--k:' + k + '">' +
        '<button type="button" data-pc-pick="' + e.ix + '">' +
          '<span class="pc-ep__no">' + pad(e.ep) + '</span>' +
          '<span class="pc-ep__thumb"><img src="' + esc(e.cover) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-yt="' + e.id + '"><span class="pc-ep__play">' + PLAY + '</span></span>' +
          '<span class="pc-ep__txt"><b>' + esc(e.name) + '</b><span>' + esc(e.area) + '</span></span>' +
          '<span class="pc-ep__wave" aria-hidden="true">' + wave(e, 22) + '</span>' +
          '<span class="pc-ep__eq" aria-hidden="true"><i class="pc-eq"><b></b><b></b><b></b><b></b></i></span>' +
        '</button></li>';
    }).join("");
    mark();
  }

  function renderChips() {
    if (!chips) return;
    chips.innerHTML = GROUPS.map(function (g) {
      return '<button type="button" class="pc-chip' + (g[0] === filter ? " is-on" : "") + '" data-pc-filter="' + g[0] + '" aria-pressed="' + (g[0] === filter) + '">' + g[1] + ' <small>' + count(g[0]) + '</small></button>';
    }).join("");
  }

  if (player && list) {
    renderChips(); renderList(); renderPlayer(cur, false);
    chips.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-pc-filter]"); if (!b) return;
      filter = b.getAttribute("data-pc-filter"); renderChips(); renderList();
    });
    list.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-pc-pick]"); if (!b) return;
      select(EPS[+b.getAttribute("data-pc-pick")], true, true);
    });
    player.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-pc-go]")) { if (!player.querySelector("iframe, video")) select(cur, true, false); return; }
      var s = ev.target.closest("[data-pc-step]"); if (!s) return;
      var v = visible(), i = v.indexOf(cur); if (i < 0) i = 0;
      var n = v[(i + +s.getAttribute("data-pc-step") + v.length) % v.length];
      select(n, !!player.querySelector("iframe, video"), false);
    });
  }
  // if a designed cover fails, use YouTube's own picture
  document.addEventListener("error", function (ev) {
    var img = ev.target;
    if (!img || img.tagName !== "IMG" || !img.getAttribute("data-yt") || img.getAttribute("data-fb")) return;
    img.setAttribute("data-fb", "1"); img.src = "https://i.ytimg.com/vi/" + img.getAttribute("data-yt") + "/hqdefault.jpg";
  }, true);

  function playFromTop(e) {
    select(e, true, false);
    var sec = document.getElementById("episodes");
    if (sec) window.scrollTo({ top: player.getBoundingClientRect().top + window.scrollY - 110, behavior: reduce ? "auto" : "smooth" });
  }

  /* ---------- hero deck: audio ring, disc label and the "now featuring" card ---------- */
  var ring = document.querySelector("[data-pc-ring]");
  if (ring) {
    var n = 84, html = "";
    for (var i = 0; i < n; i++) {
      var r = (Math.sin(i * 1.7) + Math.sin(i * .63) + 2) / 4; // 0..1
      html += '<i style="--a:' + (i * 360 / n).toFixed(2) + 'deg;--s:' + (0.35 + r * 0.65).toFixed(2) + ';--d:' + (-(i % 12) * 0.11).toFixed(2) + 's"></i>';
    }
    ring.innerHTML = html;
  }
  var deck = document.querySelector("[data-pc-deck]");
  var feat = 0;
  function setFeat(k, anim) {
    var e = EPS[k];
    var set = function (sel, v) { var el = document.querySelector(sel); if (el) el.textContent = v; };
    var apply = function () {
      set("[data-pc-disc-ep]", "EP " + pad(e.ep)); set("[data-pc-disc-name]", e.name.split(" ")[0]); set("[data-pc-disc-area]", e.area);
      set("[data-pc-now-name]", e.name); set("[data-pc-now-area]", "Episode " + e.ep + " · " + e.area);
      var im = document.querySelector("[data-pc-now-img]"); if (im) im.src = small(e);
    };
    if (!anim || !deck) return apply();
    deck.classList.add("is-flip");
    setTimeout(function () { apply(); deck.classList.remove("is-flip"); }, 380);
  }
  if (deck) {
    setFeat(0, false);
    setTimeout(function () { deck.classList.add("is-on"); }, 900);
    var timer = null;
    var start = function () { if (!reduce && !timer) timer = setInterval(function () { feat = (feat + 1) % 8; setFeat(feat, true); }, 4200); };
    var stop = function () { clearInterval(timer); timer = null; };
    start();
    deck.addEventListener("mouseenter", stop); deck.addEventListener("mouseleave", start);
    deck.addEventListener("focusin", stop); deck.addEventListener("focusout", start);
    var disc = document.querySelector("[data-pc-disc]");
    if (disc) disc.addEventListener("click", function () { playFromTop(EPS[feat]); });
  }
  var latest = document.querySelector("[data-pc-play-latest]");
  if (latest) latest.addEventListener("click", function () { playFromTop(EPS[0]); });

  /* ---------- guest band ---------- */
  var band = document.querySelector("[data-pc-band]");
  if (band) {
    var names = EPS.filter(function (e) { return e.name.indexOf("patient") < 0; }).map(function (e) { return e.name.split(" ")[0]; });
    var seen = {}; names = names.filter(function (x) { return seen[x] ? false : (seen[x] = true); });
    var mic = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
    var run = names.map(function (x, i) { return '<span class="' + (i % 3 === 1 ? "is-fill" : "") + '">' + esc(x) + '</span>' + mic; }).join("");
    band.innerHTML = '<div class="pc-band__track">' + run + run + '</div>';
  }

  /* ---------- CTA waveform ---------- */
  var cw = document.querySelector("[data-pc-ctawave]");
  if (cw) cw.innerHTML = wave({ id: "medica-on-air", name: "" }, 90);
})();
