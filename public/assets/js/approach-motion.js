/* Our approach page motion (approach.html): hero orbit cycling through the five stages, scroll-driven step dial,
   downtime bars, and the self-drawing healing curve. Styles: approach-motion.css */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var onScroll = function (fn) {
    var busy = false;
    addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(function () { busy = false; fn(); }); } }, { passive: true });
    addEventListener('resize', fn);
    fn();
  };

  /* ---------- hero orbit: the highlight walks round the five stages while the hero is on screen ---------- */
  var orbit = $('[data-ap-orbit]');
  if (orbit) {
    var nodes = $$('[data-ap-nodes] li', orbit), arc = $('[data-ap-arc]', orbit), core = $('.ap-orbit__core', orbit);
    var coreN = $('[data-ap-core-n]', orbit), coreT = $('[data-ap-core-t]', orbit);
    var k = 0, timer = null;
    var set = function (i) {
      nodes.forEach(function (n, j) { n.classList.toggle('is-on', j === i); n.classList.toggle('is-done', j < i); });
      arc.style.strokeDashoffset = String(100 - (i + 1) * 20);
      coreN.textContent = 'Step ' + pad(i + 1);
      coreT.textContent = nodes[i].textContent;
      core.classList.remove('is-swap'); void core.offsetWidth; core.classList.add('is-swap');
    };
    set(0);
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          clearInterval(timer);
          if (e.isIntersecting) timer = setInterval(function () { k = (k + 1) % nodes.length; set(k); }, 2000);
        });
      }).observe(orbit);
    }
  }

  /* ---------- five steps: the card crossing 45% of the viewport is the active one ---------- */
  var plan = $('[data-ap-plan]');
  if (plan) {
    var steps = $$('[data-ap-step]', plan), dial = $('[data-ap-dial]', plan), dn = $('[data-ap-dial-n]', plan), dt = $('[data-ap-dial-t]', plan), dots = $$('.ap-dial__dots li', plan);
    var cur = -1;
    onScroll(function () {
      var line = innerHeight * .45, i = 0;
      steps.forEach(function (s, j) { if (s.getBoundingClientRect().top <= line) i = j; });
      if (i === cur) return;
      cur = i;
      steps.forEach(function (s, j) { s.classList.toggle('is-on', j === i); s.classList.toggle('is-done', j < i); });
      dots.forEach(function (d, j) { d.classList.toggle('is-on', j === i); d.classList.toggle('is-done', j < i); });
      dial.style.strokeDashoffset = String(100 - (i + 1) * 20);
      dn.textContent = pad(i + 1);
      dt.textContent = $('h3', steps[i]).textContent;
    });
  }

  /* ---------- downtime bars grow once seen ---------- */
  var bars = $('[data-ap-bars]');
  if (bars) {
    if (reduce || !('IntersectionObserver' in window)) bars.classList.add('is-in');
    else {
      var bio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { bars.classList.add('is-in'); bio.disconnect(); } }); }, { threshold: .4 });
      bio.observe(bars);
    }
  }

  /* ---------- healing curve: draws left to right with scroll, each point and card appears as the line reaches it ---------- */
  var curve = $('[data-ap-curve]');
  if (curve) {
    var clip = $('[data-ap-clip]', curve), pts = $$('.ap-curve__pt', curve), cards = $$('.ap-curve__cards li', curve);
    var XS = [.1, .3, .5, .7, .9];
    var max = 0;
    var draw = function (p) {
      clip.setAttribute('width', String(Math.round(p * 1000)));
      XS.forEach(function (x, j) { var on = p >= x - .02; pts[j].classList.toggle('is-on', on); if (on) cards[j].classList.add('is-on'); });
    };
    if (reduce) draw(1);
    else onScroll(function () {
      var r = curve.getBoundingClientRect();
      // starts when the chart's top reaches 90% of the viewport, complete by the time it reaches 45%
      var p = Math.min(1, Math.max(0, (innerHeight * .9 - r.top) / (innerHeight * .45)));
      if (p > max) { max = p; draw(p); }
    });
  }
})();
