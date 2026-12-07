/* Video testimonials page (markup: src/site/pages/video-testimonials.html; styles: assets/css/video-testimonials.css;
   data: assets/js/video-data.js). Videos are only loaded from YouTube (privacy-enhanced youtube-nocookie.com) when a
   visitor presses play.
   - [data-vt-reel]      hero: three slowly drifting columns of video thumbnails
   - [data-vt-count]     filled with the number of videos (optionally data-vt-count="knee" for one area)
   - [data-vt-featured]  the newest story as a large player, with an "up next" list beside it
   - [data-vt-library]   all videos: area filters with a sliding indicator, all videos shown at once
   - lightbox            opens from any card; previous / next (buttons, arrow keys), Esc or the backdrop closes it */
(function () {
  'use strict';
  var RAW = window.MEDICA_VIDEOS || [];
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var UP = 'https://medicastemcells.com/wp-content/uploads/';
  var LABEL = { knee: 'Knee', hip: 'Hip', shoulder: 'Shoulder', back: 'Back', ankle: 'Ankle', foot: 'Foot & leg', hand: 'Hand & wrist', wrist: 'Hand & wrist', elbow: 'Elbow' };
  var ORDER = ['knee', 'hip', 'shoulder', 'back', 'ankle', 'foot', 'hand', 'elbow'];
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  // the patient's name, where the clinic's designed thumbnail file is named after them (e.g. 2025/09/Hugh-O-Connor-26.08.2025-Thumbnail-scaled.jpg)
  var nameFrom = function (p) {
    if (/^https?:/.test(p) || /whatsapp|chatgpt/i.test(p)) return '';
    var f = p.split('/').pop().replace(/\.[a-z]+$/i, '').replace(/-scaled$/i, '').replace(/-?thumbnail(-design)?(-\d+)?/ig, '')
      .replace(/-\d{2}\.\d{2}\.\d{4}/g, '').replace(/-\d+$/, '').replace(/^-+|-+$/g, '');
    if (!f) return '';
    return f.split('-').join(' ').replace(/\bO (?=[A-Z])/g, 'O’');
  };
  var cap = function (s) { s = String(s).toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); };
  var V = RAW.map(function (r, i) {
    var a = r[1].split(' ').filter(Boolean);
    return { id: r[0], areas: a, title: cap(r[2]).replace(/\(india\)/, '(India)').replace(/\bpad\b/, 'PAD').replace(/darach honan/, 'Darach Honan').replace(/^clare/, 'Clare'),
      name: nameFrom(r[3]), thumb: /^https?:/.test(r[3]) ? r[3] : UP + r[3], yt: 'https://i.ytimg.com/vi/' + r[0] + '/hqdefault.jpg', i: i };
  });
  var has = function (v, k) { return k === 'all' || v.areas.indexOf(k) >= 0 || (k === 'hand' && v.areas.indexOf('wrist') >= 0); };
  var count = function (k) { return V.filter(function (v) { return has(v, k); }).length; };
  var img = function (v, cls, eager) {
    return '<img class="' + cls + '" src="' + esc(v.thumb) + '" data-yt="' + esc(v.yt) + '" alt="" ' + (eager ? '' : 'loading="lazy" ') + 'decoding="async" referrerpolicy="no-referrer" width="640" height="360">';
  };
  // a designed thumbnail that fails to load falls back to YouTube's own
  document.addEventListener('error', function (e) { var t = e.target; if (t.tagName === 'IMG' && t.dataset.yt && t.src !== t.dataset.yt) t.src = t.dataset.yt; }, true);
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
  var label = function (v) { return v.name ? v.name + ' · ' + v.title : v.title; };
  var areaTxt = function (v) { var s = []; v.areas.forEach(function (a) { var l = LABEL[a]; if (l && s.indexOf(l) < 0) s.push(l); }); return s.join(' · '); };

  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: .1 }) : null;
  var watch = function (el) { if (!io || reduce) el.classList.add('is-in'); else io.observe(el); };

  /* ---------- counts ---------- */
  document.querySelectorAll('[data-vt-count]').forEach(function (el) { var k = el.getAttribute('data-vt-count') || 'all'; el.textContent = count(k); el.setAttribute('data-count', count(k)); });

  /* ---------- lightbox ---------- */
  var box = document.createElement('div');
  box.className = 'vt-box'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Video testimonial');
  box.innerHTML = '<div class="vt-box__bg" data-close></div><div class="vt-box__in"><div class="vt-box__frame"><div class="vt-box__player"></div></div>' +
    '<div class="vt-box__bar"><div class="vt-box__meta"><b></b><span></span></div><div class="vt-box__nav">' +
    '<button type="button" class="vt-box__btn" data-prev aria-label="Previous video"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
    '<span class="vt-box__pos"></span>' +
    '<button type="button" class="vt-box__btn" data-next aria-label="Next video"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></div>' +
    '<button type="button" class="vt-box__close" data-close aria-label="Close video"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
  document.body.appendChild(box);
  var list = V, at = 0, opener = null;
  var embed = function (v) { return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) + '?autoplay=1&rel=0&modestbranding=1&playsinline=1&cc_load_policy=0&enablejsapi=1'; };
  var load = function () {
    var v = list[at];
    box.querySelector('.vt-box__player').innerHTML = '<iframe src="' + embed(v) + '" title="' + esc(label(v)) + ' — video testimonial" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    if (window.mscNoCaptions) window.mscNoCaptions(box.querySelector('.vt-box__player iframe'));   // hide YouTube auto-subtitles
    box.querySelector('.vt-box__meta b').textContent = v.name || v.title;
    box.querySelector('.vt-box__meta span').textContent = v.name ? v.title : areaTxt(v);
    box.querySelector('.vt-box__pos').textContent = (at + 1) + ' / ' + list.length;
  };
  var open = function (l, i, from) {
    list = l; at = i; opener = from || document.activeElement; load();
    box.hidden = false; document.documentElement.classList.add('vt-lock');
    requestAnimationFrame(function () { box.classList.add('is-open'); box.querySelector('.vt-box__close').focus(); });
  };
  var close = function () {
    box.classList.remove('is-open'); document.documentElement.classList.remove('vt-lock');
    setTimeout(function () { box.hidden = true; box.querySelector('.vt-box__player').innerHTML = ''; }, reduce ? 0 : 300);
    if (opener && opener.focus) opener.focus();
  };
  var step = function (d) { at = (at + d + list.length) % list.length; load(); };
  box.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) close();
    else if (e.target.closest('[data-prev]')) step(-1);
    else if (e.target.closest('[data-next]')) step(1);
  });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'Tab') {                       // keep focus inside the player
      var f = [].slice.call(box.querySelectorAll('button, iframe')), a = f.indexOf(document.activeElement);
      if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- hero reel ---------- */
  document.querySelectorAll('[data-vt-reel]').forEach(function (root) {
    var picks = V.slice(0, 24);   // YouTube's small 16:9 frames: light enough for a decorative wall
    var cols = [[], [], []]; picks.forEach(function (v, i) { cols[i % 3].push(v); });
    root.innerHTML = cols.map(function (c, ci) {
      var h = c.map(function (v) { return '<span class="vt-reel__tile"><img src="https://i.ytimg.com/vi/' + encodeURIComponent(v.id) + '/mqdefault.jpg" alt="" decoding="async" width="320" height="180"><i></i></span>'; }).join('');
      return '<div class="vt-reel__col' + (ci === 1 ? ' is-rev' : '') + '"><div class="vt-reel__track" style="--dur:' + (46 + ci * 8) + 's">' + h + h + '</div></div>';
    }).join('');
  });
  document.querySelectorAll('[data-vt-play-latest]').forEach(function (b) { b.addEventListener('click', function () { open(V, 0, b); }); });

  /* ---------- featured ---------- */
  document.querySelectorAll('[data-vt-featured]').forEach(function (root) {
    var picks = V.slice(0, 5), cur = 0;
    var main = root.querySelector('.vt-feat__main'), next = root.querySelector('.vt-feat__list');
    var draw = function () {
      var v = picks[cur];
      main.innerHTML = '<button type="button" class="vt-feat__stage" aria-label="Play: ' + esc(label(v)) + '">' + img(v, 'vt-feat__img', true) +
        '<span class="vt-feat__shade"></span><span class="vt-play vt-play--xl">' + PLAY + '<i></i><i></i></span>' +
        '<span class="vt-feat__cap"><em>Latest stories</em><b>' + esc(v.name || v.title) + '</b><small>' + esc(v.name ? v.title : areaTxt(v)) + '</small></span></button>';
      main.querySelector('.vt-feat__stage').addEventListener('click', function (e) { open(picks, cur, e.currentTarget); });
      next.querySelectorAll('.vt-feat__item').forEach(function (b, i) { b.classList.toggle('is-on', i === cur); b.setAttribute('aria-pressed', i === cur); });
      main.classList.remove('is-swap'); void main.offsetWidth; main.classList.add('is-swap');
    };
    next.innerHTML = picks.map(function (v, i) {
      return '<button type="button" class="vt-feat__item" aria-pressed="false" style="--i:' + i + '"><span class="vt-feat__thumb">' + img(v, '', i < 3) + '<span class="vt-play vt-play--sm">' + PLAY + '</span></span>' +
        '<span class="vt-feat__txt"><b>' + esc(v.name || v.title) + '</b><small>' + esc(v.name ? v.title : areaTxt(v)) + '</small></span><span class="vt-feat__bar"></span></button>';
    }).join('');
    next.querySelectorAll('.vt-feat__item').forEach(function (b, i) { b.addEventListener('click', function () { cur = i; draw(); restart(); }); });
    draw();
    // the list advances on its own (a thin bar fills on the current item) until the visitor picks one
    var timer = 0, paused = false;
    var restart = function () { clearInterval(timer); root.classList.remove('is-auto'); if (reduce) return; void root.offsetWidth; root.classList.add('is-auto'); timer = setInterval(function () { if (!paused && !document.hidden) { cur = (cur + 1) % picks.length; draw(); } }, 7000); };
    root.addEventListener('pointerenter', function () { paused = true; root.classList.add('is-paused'); });
    root.addEventListener('pointerleave', function () { paused = false; root.classList.remove('is-paused'); });
    restart();
  });

  /* ---------- library ---------- */
  document.querySelectorAll('[data-vt-library]').forEach(function (root) {
    var PAGE = 12, filter = 'all', shown = Infinity; // show every video (no "Show more" button)
    var keys = ['all'].concat(ORDER.filter(function (k) { return count(k); }));
    root.innerHTML = '<div class="vt-lib__bar"><div class="vt-chips" role="group" aria-label="Filter videos by area">' + keys.map(function (k) {
      return '<button type="button" class="vt-chip' + (k === 'all' ? ' is-active' : '') + '" data-f="' + k + '" aria-pressed="' + (k === 'all') + '">' + (k === 'all' ? 'All videos' : LABEL[k]) + ' <span>' + count(k) + '</span></button>';
    }).join('') + '<span class="vt-chips__ind" aria-hidden="true"></span></div><p class="vt-lib__count" aria-live="polite"></p></div>' +
      '<div class="vt-grid"></div>';
    var grid = root.querySelector('.vt-grid'), chips = root.querySelector('.vt-chips'), ind = root.querySelector('.vt-chips__ind'), cnt = root.querySelector('.vt-lib__count');
    var cur = function () { return V.filter(function (v) { return has(v, filter); }); };
    var WAVE = '<span class="vt-card__wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';
    var card = function (v, k) {
      var area = areaTxt(v) || 'Patient story';
      return '<button type="button" class="vt-card" data-ix="' + k + '" style="--k:' + (k % 4) + '" aria-label="Play: ' + esc(label(v)) + '">' +
        '<span class="vt-card__frame">' +
          '<span class="vt-card__media">' + img(v, 'vt-card__img') + '<span class="vt-card__shade"></span>' +
            '<span class="vt-card__tag" aria-hidden="true"><i></i>' + esc(area) + '</span>' +
            '<span class="vt-card__sheen"></span></span>' +
          '<span class="vt-card__body"><span class="vt-card__txt"><b>' + esc(v.name || v.title) + '</b><small>' + esc(v.name ? v.title : area) + '</small></span>' + WAVE + '<span class="vt-card__cta" aria-hidden="true"><span class="vt-play">' + PLAY + '<i></i></span></span></span>' +
        '</span></button>';
    };
    // cards fade and rise in as they scroll into view (a few at a time, so 188 cards never animate at once)
    var seen = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); seen.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: .08 }) : null;
    var render = function (append) {
      var l = cur(), from = append ? grid.children.length : 0;
      if (!append) grid.innerHTML = '';
      grid.insertAdjacentHTML('beforeend', l.slice(from, shown).map(function (v, j) { return card(v, from + j); }).join(''));
      [].slice.call(grid.children).slice(from).forEach(function (c) { if (seen) { c.classList.add('vt-enter'); seen.observe(c); } });
      cnt.textContent = 'Showing all ' + l.length + ' videos';
    };
    var moveInd = function () {
      var a = chips.querySelector('.vt-chip.is-active'); if (!a) return;
      ind.style.width = a.offsetWidth + 'px'; ind.style.height = a.offsetHeight + 'px'; ind.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
    };
    chips.addEventListener('click', function (e) {
      var c = e.target.closest('.vt-chip'); if (!c) return;
      filter = c.dataset.f; shown = Infinity;
      chips.querySelectorAll('.vt-chip').forEach(function (x) { var on = x === c; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', on); });
      moveInd(); render(false);
    });
    grid.addEventListener('click', function (e) { var c = e.target.closest('.vt-card'); if (c) open(cur(), +c.dataset.ix, c); });
    grid.addEventListener('pointermove', function (e) {
      var c = e.target.closest('.vt-card'); if (!c) return;
      var b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      if (!reduce && e.pointerType === 'mouse') { c.style.setProperty('--ry', ((x - .5) * 8).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 6).toFixed(2) + 'deg'); }
    });
    grid.addEventListener('pointerout', function (e) {
      var c = e.target.closest('.vt-card'); if (!c || c.contains(e.relatedTarget)) return;
      c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg');
    });
    addEventListener('resize', moveInd, { passive: true });
    render(false); moveInd(); setTimeout(moveInd, 500);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInd);
  });

  document.querySelectorAll('.vt-io').forEach(watch);
})();
