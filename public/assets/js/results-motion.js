/* Results page motion graphics (styles: assets/css/results-motion.css). Runs after site.js and testimonials.js.
   - [data-rs-live]     hero: a stack of short patient quotes; every few seconds the front card lifts away and the next comes forward
   - [data-rs-marquee]  two rows of short quotes drifting in opposite directions (pauses on hover; still with reduced motion)
   - [data-rs-stories]  testimonial grid: a sliding indicator under the active filter, initials on each card, staggered entrance,
                        a soft glow that follows the pointer
   - [data-rs-pubs]     the publications as cover cards (cover image, type, title)
   - .rs-io             adds .is-in when the element comes into view (for elements built here, after site.js's own reveal pass)
   Quotes come from window.MEDICA_WRITTEN (assets/js/testimonials.js) and are shown unedited. */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DATA = window.MEDICA_WRITTEN || [], M = window.MEDICA || {};
  var LABEL = { knee: 'Knee', hip: 'Hip', shoulder: 'Shoulder', back: 'Back', elbow: 'Elbow', hand: 'Hand & wrist', foot: 'Foot & ankle' };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var initials = function (n) { return String(n).replace(/[^A-Za-z. ]/g, '').split(/[ .]+/).filter(Boolean).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); };
  var area = function (t) { var k = (t.a || '').split(' ').filter(Boolean)[0]; return k ? LABEL[k] : ''; };
  // a proper typographic opening quote, drawn as a badge (the text itself is shown without the straight/curly marks around it)
  var QM = '<span class="rs-qm" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M13.6 7.2C8.2 9.3 4.8 13.7 4.8 19.3c0 3.6 2.3 5.9 5.2 5.9 2.7 0 4.7-2 4.7-4.6 0-2.5-1.8-4.3-4.2-4.3-.4 0-.9.1-1.1.2.5-3 3.1-5.9 5.9-7.3zm13.6 0c-5.4 2.1-8.8 6.5-8.8 12.1 0 3.6 2.3 5.9 5.2 5.9 2.7 0 4.7-2 4.7-4.6 0-2.5-1.8-4.3-4.2-4.3-.4 0-.9.1-1.1.2.5-3 3.1-5.9 5.9-7.3z"/></svg></span>';
  var short = function (max) { return DATA.filter(function (t) { return t.q.length <= max && t.q.length > 40; }); };

  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: .15 }) : null;
  var watch = function (el) { if (!io || reduce) el.classList.add('is-in'); else io.observe(el); };

  /* ---------- hero: live quote stack ---------- */
  document.querySelectorAll('[data-rs-live]').forEach(function (root) {
    var picks = short(170).slice(0, 9);
    if (!picks.length) return;
    root.innerHTML = '<span class="rs-live__label"><i></i>Patients, in their own words</span><div class="rs-live__stack">' + picks.map(function (t) {
      var a = area(t);
      return '<figure class="rs-live__card">' + QM + '<p>' + esc(t.q) + '</p><footer><span class="rs-av">' + esc(initials(t.n)) + '</span><b>' + esc(t.n) + '</b>' +
        (a ? '<em>' + esc(a) + '</em>' : '') + '</footer></figure>';
    }).join('') + '</div><div class="rs-live__dots">' + picks.map(function () { return '<i></i>'; }).join('') + '</div>';
    var cards = [].slice.call(root.querySelectorAll('.rs-live__card')), dots = [].slice.call(root.querySelectorAll('.rs-live__dots i')), n = cards.length, top = 0;
    var place = function () {
      cards.forEach(function (c, i) { var p = (i - top + n) % n; c.dataset.pos = p < 3 ? p : 'x'; });
      dots.forEach(function (d, i) { d.classList.toggle('is-on', i === top); });
    };
    place();
    if (reduce) return;
    var timer = 0, hover = false, vis = true;
    var next = function () {
      if (hover || !vis || document.hidden) return;
      var c = cards[top]; c.dataset.pos = 'out';
      top = (top + 1) % n;
      setTimeout(place, 420);
    };
    timer = setInterval(next, 4600);
    root.addEventListener('pointerenter', function () { hover = true; });
    root.addEventListener('pointerleave', function () { hover = false; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }).observe(root);
  });

  /* ---------- quote band ---------- */
  document.querySelectorAll('[data-rs-marquee]').forEach(function (root) {
    var l = short(110), half = Math.ceil(l.length / 2), rows = [l.slice(0, half), l.slice(half)];
    var pill = function (t) { return '<span class="rs-pill"><span class="rs-av">' + esc(initials(t.n)) + '</span><span class="rs-pill__q">“' + esc(t.q) + '”</span><b>' + esc(t.n) + '</b></span>'; };
    root.innerHTML = rows.map(function (r, i) {
      var h = r.map(pill).join('');
      return '<div class="rs-band__row' + (i ? ' is-rev' : '') + '"><div class="rs-band__track" style="--dur:' + (r.length * 7) + 's">' + h + h + '</div></div>';
    }).join('');
  });

  /* ---------- testimonials grid ---------- */
  document.querySelectorAll('[data-rs-stories]').forEach(function (sec) {
    var root = sec.querySelector('[data-testimonials]'); if (!root) return;
    var chips = root.querySelector('.ts-chips'), grid = root.querySelector('.ts-grid');
    if (chips) {
      var ind = document.createElement('span'); ind.className = 'rs-ind'; ind.setAttribute('aria-hidden', 'true'); chips.appendChild(ind);
      var move = function () {
        var a = chips.querySelector('.chip.is-active'); if (!a) return;
        ind.style.width = a.offsetWidth + 'px'; ind.style.height = a.offsetHeight + 'px';
        ind.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
      };
      chips.addEventListener('click', function () { requestAnimationFrame(move); });
      addEventListener('resize', move, { passive: true });
      move(); setTimeout(move, 600);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(move);
    }
    var dress = function () {
      var k = 0;
      grid.querySelectorAll('.ts-card').forEach(function (c) {
        if (c.dataset.rs) return; c.dataset.rs = '1';
        var p = c.querySelector('p'); if (p) p.textContent = p.textContent.replace(/^\s*[“"]\s*/, '').replace(/\s*[”"]\s*$/, '');
        c.insertAdjacentHTML('afterbegin', QM);
        var f = c.querySelector('footer'); if (!f) return;
        var name = f.firstChild ? f.firstChild.textContent : '';
        var av = document.createElement('span'); av.className = 'rs-av'; av.setAttribute('aria-hidden', 'true'); av.textContent = initials(name);
        f.insertBefore(av, f.firstChild);
        c.style.setProperty('--k', Math.min(k++, 11));
        if (!reduce) { c.classList.add('rs-enter'); }
      });
    };
    // slider: the cards sit in one row that scrolls sideways (snap, arrow buttons, mouse drag, keyboard arrows); a progress
    // bar and counter show where you are. Reaching the end loads the next batch through testimonials.js's own "Show more"
    // button (hidden), keeping the scroll position.
    var mo = null, keep = null, total = 0;
    var ARR = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (d < 0 ? 'M20 12H4M10 6l-6 6 6 6' : 'M4 12h16M14 6l6 6-6 6') + '"/></svg>'; };
    var wrap, prog, cnt, prev, next, moreBtn, moreBox;
    var build = function () {
      wrap = document.createElement('div'); wrap.className = 'rs-slider';
      grid.parentNode.insertBefore(wrap, grid); wrap.appendChild(grid);
      grid.classList.add('rs-track'); grid.setAttribute('tabindex', '0'); grid.setAttribute('role', 'region'); grid.setAttribute('aria-label', 'Patient testimonials, scroll sideways');
      wrap.insertAdjacentHTML('beforeend', '<div class="rs-sl-ui"><button type="button" class="rs-sl-btn" data-dir="-1" aria-label="Previous testimonials">' + ARR(-1) + '</button>' +
        '<div class="rs-sl-prog" aria-hidden="true"><i></i></div><span class="rs-sl-count" aria-hidden="true"></span>' +
        '<button type="button" class="rs-sl-btn" data-dir="1" aria-label="Next testimonials">' + ARR(1) + '</button></div>');
      prog = wrap.querySelector('.rs-sl-prog i'); cnt = wrap.querySelector('.rs-sl-count');
      prev = wrap.querySelector('[data-dir="-1"]'); next = wrap.querySelector('[data-dir="1"]');
      moreBox = root.querySelector('.ts-more'); moreBtn = moreBox && moreBox.querySelector('.btn');
    };
    var cards = function () { return grid.querySelectorAll('.ts-card'); };
    var step = function () { var c = cards()[0]; return c ? c.offsetWidth + parseFloat(getComputedStyle(grid).columnGap || 24) : grid.clientWidth; };
    var update = function () {
      var max = grid.scrollWidth - grid.clientWidth, s = step(), x = grid.scrollLeft;
      var m = (root.querySelector('.ts-count') || {}).textContent || ''; var mm = m.match(/of\s+([\d,]+)/); total = mm ? +mm[1].replace(/,/g, '') : cards().length;
      var per = Math.max(1, Math.round(grid.clientWidth / s)), first = Math.round(x / s) + 1, last = Math.min(cards().length, first + per - 1);
      cnt.textContent = (per > 1 ? first + '–' + last : first) + ' / ' + total;
      prog.style.transform = 'scaleX(' + Math.max(.04, Math.min(1, last / Math.max(1, total))).toFixed(3) + ')';
      prev.disabled = x < 4; next.disabled = x > max - 4 && (!moreBox || moreBox.hidden);
      if (x > max - s * 1.5 && moreBox && !moreBox.hidden && keep === null) { keep = x; moreBtn.click(); }
    };
    var onRender = function () {
      [].slice.call(grid.children).forEach(function (c, i) { if (c.classList.contains('ts-card')) c.dataset.ix = i; });
      dress();
      cards().forEach(function (c, i) { c.classList.toggle('rs-navy', i % 3 === 0); });
      grid.scrollLeft = keep !== null ? keep : 0; keep = null;
      update();
    };
    if (grid) {
      build(); onRender();
      if ('MutationObserver' in window) { mo = new MutationObserver(function () { if (grid.querySelector(':scope > .ts-card:not([data-rs])')) onRender(); }); mo.observe(grid, { childList: true }); }
      grid.addEventListener('scroll', update, { passive: true });
      addEventListener('resize', update, { passive: true });
      wrap.addEventListener('click', function (e) {
        var b = e.target.closest('.rs-sl-btn'); if (!b) return;
        var per = Math.max(1, Math.floor(grid.clientWidth / step()));
        grid.scrollBy({ left: +b.dataset.dir * step() * per, behavior: reduce ? 'auto' : 'smooth' });
      });
      // mouse drag (touch already scrolls natively); a drag never counts as a click on "Read more"
      var dx = null, sx = 0, moved = 0;
      grid.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; dx = e.clientX; sx = grid.scrollLeft; moved = 0; });
      addEventListener('pointermove', function (e) {
        if (dx === null) return; var d = e.clientX - dx; moved = Math.max(moved, Math.abs(d));
        if (moved > 5) { grid.classList.add('is-drag'); grid.scrollLeft = sx - d; }
      });
      addEventListener('pointerup', function () {
        if (dx === null) return; dx = null;
        if (grid.classList.contains('is-drag')) { var s = step(), x = grid.scrollLeft; grid.classList.remove('is-drag'); grid.scrollTo({ left: Math.round(x / s) * s, behavior: reduce ? 'auto' : 'smooth' }); }
      });
      grid.addEventListener('click', function (e) { if (moved > 5) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
      // closing a long card: if its top has scrolled out of view, bring the card back to the top of the screen
      root.addEventListener('click', function (e) {
        var btn = e.target.closest('.ts-read'); if (!btn) return;
        var c = btn.closest('.ts-card'), closing = c.classList.contains('is-open');
        if (!closing) return;
        requestAnimationFrame(function () {
          var t = c.getBoundingClientRect().top;
          if (t < 90) window.scrollTo({ top: scrollY + t - 110, behavior: 'instant' });
        });
      }, true);
    }
    sec.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest('.ts-card'); if (!c) return;
      var b = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - b.left).toFixed(0) + 'px'); c.style.setProperty('--my', (e.clientY - b.top).toFixed(0) + 'px');
    });
  });

  /* ---------- research cover cards ---------- */
  document.querySelectorAll('[data-rs-pubs]').forEach(function (root) {
    var P = M.publications || [];
    root.innerHTML = P.map(function (p, i) {
      return '<a class="rs-pub rs-io" style="--i:' + i + '" href="' + esc(p.href) + '" target="_blank" rel="noopener">' +
        '<span class="rs-pub__cover">' + (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy" width="720" height="720">' : '') + '<span class="rs-pub__shine"></span></span>' +
        '<span class="rs-pub__body"><span class="rs-pub__type">' + esc(p.type) + '</span><span class="rs-pub__title">' + p.title + '</span>' +
        '<span class="rs-pub__go">Read the paper <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg></span></span></a>';
    }).join('');
    var types = {}; P.forEach(function (p) { types[p.type] = (types[p.type] || 0) + 1; });
    var strip = document.querySelector('[data-rs-pubcount]');
    if (strip) strip.innerHTML = '<span><b>' + P.length + '</b> publications</span>' + Object.keys(types).map(function (k) { return '<span><b>' + types[k] + '</b> ' + esc(types[k] > 1 ? k.toLowerCase().replace(/y$/, 'ie') + 's' : k.toLowerCase()) + '</span>'; }).join('');
  });

  document.querySelectorAll('.rs-io').forEach(watch);
})();
