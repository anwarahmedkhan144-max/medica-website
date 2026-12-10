/* Physiotherapy motion (physiotherapy.html): hero photo tilt, merging circles driven by scroll, the staircase
   climber, the monitoring panel, bento spotlights, the road that draws as you scroll, and reveals.
   Styles: physio-motion.css */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var IO = 'IntersectionObserver' in window;
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var onView = function (el, cb, opts) {
    if (!el) return;
    if (!IO) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, opts || { threshold: .25 }).observe(el);
  };

  /* ---------- hero photo: gentle 3D tilt towards the pointer ---------- */
  var tilt = $('[data-ph-tilt]');
  if (tilt && fine && !reduce) {
    tilt.addEventListener('pointermove', function (e) {
      var r = tilt.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      tilt.style.transform = 'perspective(1100px) rotateY(' + (x * 6).toFixed(2) + 'deg) rotateX(' + (-y * 6).toFixed(2) + 'deg)';
    });
    tilt.addEventListener('pointerleave', function () { tilt.style.transform = ''; });
  }

  /* ---------- scroll-driven pieces: the merging circles and the road ---------- */
  var venn = $('[data-ph-venn]'), road = $('[data-ph-road]');
  var roadPath = road && $('.ph-map__line', road), roadDot = road && $('.ph-map__dot', road), pins = road ? $$('.ph-pin', road) : [];
  var roadLen = roadPath && roadPath.getTotalLength ? roadPath.getTotalLength() : 0;
  var progressOf = function (el, start, end) {
    var r = el.getBoundingClientRect(), vh = innerHeight;
    return clamp((vh * start - r.top) / (r.height + vh * (start - end)));
  };
  var scrollParts = function () {
    if (venn) venn.style.setProperty('--p', reduce ? 1 : clamp(progressOf(venn, .95, .45) * 1.35).toFixed(3));
    if (road && roadLen) {
      var p = reduce ? 1 : clamp(progressOf(road, .85, .35) * 1.15);
      road.style.setProperty('--p', p.toFixed(3));
      var pt = roadPath.getPointAtLength(p * roadLen);
      roadDot.setAttribute('cx', pt.x); roadDot.setAttribute('cy', pt.y);
      pins.forEach(function (pin) { pin.classList.toggle('is-on', p >= parseFloat(getComputedStyle(pin).getPropertyValue('--t'))); });
    }
  };
  var ticking = false;
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; scrollParts(); }); } }, { passive: true });
  addEventListener('resize', scrollParts);
  scrollParts();

  /* ---------- programme staircase: bars rise, then a marker hops up the steps ---------- */
  var stairs = $('[data-ph-stairs]');
  if (stairs) {
    var steps = $$('li:not(.ph-stairs__climber)', stairs), climber = $('.ph-stairs__climber', stairs), k = -1, hopT = 0, inView = false;
    var place = function (i, jump) {
      var s = steps[i];
      climber.classList.toggle('is-jump', !!jump);
      climber.style.transform = 'translate(' + (s.offsetLeft + s.offsetWidth / 2).toFixed(1) + 'px,' + (s.offsetTop - 12).toFixed(1) + 'px)';
      steps.forEach(function (st, j) { st.classList.toggle('is-lit', j === i); });
    };
    var hop = function () {
      if (!inView || getComputedStyle(climber).display === 'none') { hopT = setTimeout(hop, 1200); return; }
      k = (k + 1) % steps.length;
      place(k, k === 0);
      hopT = setTimeout(hop, k === steps.length - 1 ? 2200 : 1100);
    };
    onView(stairs, function (v) {
      inView = v;
      if (v && !stairs.classList.contains('is-in')) { stairs.classList.add('is-in'); if (!reduce) hopT = setTimeout(hop, 1300); }
    }, { threshold: .3 });
    addEventListener('resize', function () { if (k >= 0) place(k, true); });
  }

  /* ---------- monitoring panel: bars fill and the trace starts when seen ---------- */
  var mon = $('[data-ph-mon]');
  onView(mon, function (v) { if (v) mon.classList.add('is-on'); }, { threshold: .4 });

  /* ---------- benefits bento: icons only animate on screen; a spotlight follows the pointer ---------- */
  var bento = $('[data-ph-bento]');
  onView(bento, function (v) { bento.classList.toggle('is-play', v); }, { threshold: .1 });
  if (bento && fine && !reduce) $$('.ph-card', bento).forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- reveals ---------- */
  var rv = $$('.ph-rv');
  if (reduce || !IO) rv.forEach(function (el) { el.classList.add('is-in'); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    rv.forEach(function (el) { io.observe(el); });
  }
})();
