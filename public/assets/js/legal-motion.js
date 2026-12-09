/* Legal statement motion (legal-statement.html): hero document scan and seal,
   bento spotlight, clause rail progress, scroll reveals. Styles: legal-motion.css */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- hero: lines write in, a scan beam passes each clause, then it is sealed; loops ---------- */
  var doc = $('[data-lg-doc]');
  if (doc) {
    var lines = $$('[data-lg-lines] li', doc), paper = $('.lg-doc__paper', doc);
    if (reduce) { lines.forEach(function (l) { l.classList.add('is-on'); }); doc.classList.add('is-sealed'); }
    else {
      var timers = [], running = false;
      var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
      var cycle = function () {
        timers.forEach(clearTimeout); timers = [];
        doc.classList.remove('is-sealed');
        lines.forEach(function (l) { l.classList.remove('is-on', 'is-hot'); });
        paper.style.setProperty('--scan-o', '1');
        lines.forEach(function (l, i) {
          later(function () {
            lines.forEach(function (x) { x.classList.remove('is-hot'); });
            l.classList.add('is-on', 'is-hot');
            paper.style.setProperty('--scan', (l.offsetTop + l.offsetHeight - 50) + 'px');
          }, 400 + i * 650);
        });
        later(function () { lines.forEach(function (x) { x.classList.remove('is-hot'); }); paper.style.setProperty('--scan-o', '0'); doc.classList.add('is-sealed'); }, 400 + lines.length * 650 + 200);
        later(function () { if (running) cycle(); }, 400 + lines.length * 650 + 3600);
      };
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { var was = running; running = e.isIntersecting; if (running && !was) cycle(); if (!running) { timers.forEach(clearTimeout); timers = []; } });
      }).observe(doc);
    }
    if (fine && !reduce) {
      var host = doc.parentNode;
      host.addEventListener('pointermove', function (e) {
        var r = doc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        paper.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg'); paper.style.setProperty('--rx', (-y * 12).toFixed(2) + 'deg');
      });
      host.addEventListener('pointerleave', function () { paper.style.setProperty('--ry', '0deg'); paper.style.setProperty('--rx', '0deg'); });
    }
  }

  /* ---------- bento tiles: spotlight follows the pointer ---------- */
  if (fine) $$('.lg-tile').forEach(function (t) {
    t.addEventListener('pointermove', function (e) {
      var r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- scroll reveals (also draws the shield ticks) ---------- */
  var rv = $$('.lg-rv');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach(function (el) { el.classList.add('is-in'); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  }

  /* ---------- clause rail: active part + reading progress ---------- */
  var rail = $('[data-lg-rail]'), parts = $$('[data-lg-part]');
  if (rail && parts.length) {
    var links = $$('a', rail), fill = $('[data-lg-fill]', rail), body = $('.lg-body'), cur = -1, busy = false;
    var update = function () {
      busy = false;
      var line = innerHeight * .35, i = -1;
      parts.forEach(function (p, k) { if (p.getBoundingClientRect().top <= line) i = k; });
      var r = body.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height - innerHeight * .4)));
      if (fill) fill.style.setProperty('--p', p.toFixed(3));
      if (i === cur) return;
      cur = i;
      links.forEach(function (a, k) {
        a.classList.toggle('is-on', k === i);
        if (k === i) {
          a.setAttribute('aria-current', 'true');
          if (rail.scrollWidth > rail.clientWidth + 2) rail.scrollTo({ left: a.offsetLeft - rail.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
        } else a.removeAttribute('aria-current');
      });
    };
    addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update); addEventListener('load', update); update();
  }

  /* a link straight to a part: show its cards at once */
  var reveal = function () {
    var t = location.hash && document.getElementById(location.hash.slice(1));
    if (t) $$('.lg-rv', t).forEach(function (el) { el.classList.add('is-in'); });
  };
  reveal(); addEventListener('hashchange', reveal);
})();
