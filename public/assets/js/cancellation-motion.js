/* Booking, cancellation & refund policy motion (booking-cancellation-refund-policy.html):
   hero countdown card, key-dates track, section pills, ladders and counters. Styles: cancellation-motion.css */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var seen = function (els, fn, opts) {
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(fn); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } }); }, opts || { threshold: .2 });
    els.forEach(function (el) { io.observe(el); });
  };

  /* ---------- counters ---------- */
  seen($$('[data-cp-count]'), function (el) {
    var to = +el.dataset.cpCount;
    if (reduce) { el.textContent = to; return; }
    var t0 = null;
    el.textContent = '0';
    requestAnimationFrame(function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / 1400);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    });
  }, { threshold: .6 });

  /* ---------- hero card: dial ticks, 48h countdown loop, tilt ---------- */
  var appt = $('[data-cp-appt]');
  if (appt) {
    var ticks = $('.cp-appt__ticks', appt), ns = 'http://www.w3.org/2000/svg';
    for (var k = 0; k < 48; k++) {
      var a = k / 48 * Math.PI * 2, r1 = k % 6 ? 70 : 66, l = document.createElementNS(ns, 'line');
      l.setAttribute('x1', 100 + Math.sin(a) * r1); l.setAttribute('y1', 100 - Math.cos(a) * r1);
      l.setAttribute('x2', 100 + Math.sin(a) * 73); l.setAttribute('y2', 100 - Math.cos(a) * 73);
      ticks.appendChild(l);
    }
    var arc = $('[data-cp-arc]', appt), bar = $('[data-cp-bar]', appt), days = $$('[data-cp-days] li', appt);
    // one loop: the ring fills round the 48-hour notice period, then holds and restarts
    var set = function (p) {
      arc.style.strokeDashoffset = String(100 - p * 100);
      bar.style.width = (p * 100) + '%';
      days[1].classList.toggle('is-warn', p > .02); days[2].classList.toggle('is-warn', p > .5);
    };
    if (reduce) set(1);
    else {
      var start = null, run = false;
      var loop = function (t) {
        if (!run) return;
        if (!start) start = t;
        var e = (t - start) % 7000, p = Math.min(1, e / 4800);
        set(1 - Math.pow(1 - p, 2));
        requestAnimationFrame(loop);
      };
      new IntersectionObserver(function (es) { es.forEach(function (e) { run = e.isIntersecting; if (run) { start = null; requestAnimationFrame(loop); } }); }).observe(appt);
    }
    if (fine && !reduce) {
      var card = $('.cp-appt__card', appt);
      appt.parentNode.addEventListener('pointermove', function (e) {
        var r = appt.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        card.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg'); card.style.setProperty('--rx', (-y * 14).toFixed(2) + 'deg');
      });
      appt.parentNode.addEventListener('pointerleave', function () { card.style.setProperty('--ry', '0deg'); card.style.setProperty('--rx', '0deg'); });
    }
  }

  /* ---------- key-dates track: line fills with scroll, stops light up as it reaches them ---------- */
  var track = $('[data-cp-track]');
  if (track) {
    var stops = $$('li', track), line = $('.cp-track__line', track);
    var max = 0;
    var draw = function (p) {
      track.style.setProperty('--p', p.toFixed(3));
      if (line) line.firstElementChild.style.setProperty('--p', p.toFixed(3));
      stops.forEach(function (s, i) { s.classList.toggle('is-on', p >= i / (stops.length - 1) - .01); });
    };
    if (reduce) draw(1);
    else {
      var upd = function () {
        var r = track.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (innerHeight * .45)));
        if (p > max) { max = p; draw(p); }
      };
      addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    }
  }

  /* ---------- scroll-in cards, ladders, six-month bar ---------- */
  seen($$('.cp-rv'), function (el) { el.classList.add('is-in'); }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  seen($$('[data-cp-ladder]').concat($$('[data-cp-months]')), function (el) {
    $$('li', el).forEach(function (li, i) { li.style.setProperty('--k', i); });
    el.classList.add('is-in');
  }, { threshold: .4 });

  /* ---------- section pills follow the reader ---------- */
  var pills = $$('[data-cp-pills] a'), parts = $$('[data-cp-part]'), nav = $('[data-cp-pills]');
  if (pills.length) {
    var cur = -1, busy = false;
    var pick = function () {
      busy = false;
      var line = innerHeight * .35, i = -1;
      parts.forEach(function (p, k) { if (p.getBoundingClientRect().top <= line) i = k; });
      if (i === cur) return;
      cur = i;
      pills.forEach(function (a, k) {
        a.classList.toggle('is-on', k === i);
        if (k === i) { a.setAttribute('aria-current', 'true'); if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' }); }
        else a.removeAttribute('aria-current');
      });
    };
    addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(pick); } }, { passive: true });
    pick();
  }

  /* a link straight to a part: show its cards at once */
  var reveal = function () {
    var t = location.hash && document.getElementById(location.hash.slice(1));
    if (t) $$('.cp-rv', t).concat(t.classList.contains('cp-rv') ? [t] : []).forEach(function (el) { el.classList.add('is-in'); });
  };
  reveal(); addEventListener('hashchange', reveal);
})();
