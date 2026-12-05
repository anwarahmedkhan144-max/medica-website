/* hip-labrum-tear motion graphics (styles: assets/css/labrum-motion.css)
   - [data-lm-seal]  healthy ⇄ torn toggle; flips by itself every few seconds while on screen, until the visitor picks one
   - .lm-sig__card   3D tilt + spotlight following the pointer (mouse / trackpad only)
   - [data-lm-cause] tabs (click, arrow keys); auto-advance while on screen, paused on hover, stops once the visitor picks one */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var watch = function (el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }, { threshold: .35 }).observe(el);
  };

  /* ---------- seal ---------- */
  document.querySelectorAll('[data-lm-seal]').forEach(function (root) {
    var btns = root.querySelectorAll('[data-lm-state]'), timer = 0, auto = !reduce, seen = false;
    var set = function (st) {
      root.setAttribute('data-state', st);
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lm-state') === st)); });
    };
    var loop = function () {
      clearTimeout(timer);
      if (!auto || !seen) return;
      timer = setTimeout(function () { set(root.getAttribute('data-state') === 'torn' ? 'healthy' : 'torn'); loop(); }, 4600);
    };
    btns.forEach(function (b) { b.addEventListener('click', function () { auto = false; clearTimeout(timer); set(b.getAttribute('data-lm-state')); }); });
    watch(root, function (on) { seen = on; loop(); });
  });

  /* ---------- symptom cards ---------- */
  document.querySelectorAll('.lm-sig__card').forEach(function (c) {
    if (!fine || reduce) return;
    var raf = 0;
    c.addEventListener('pointermove', function (e) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        c.style.setProperty('--ry', ((x - .5) * 10).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((.5 - y) * 10).toFixed(2) + 'deg');
      });
    });
    c.addEventListener('pointerleave', function () { cancelAnimationFrame(raf); c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- cause explorer ---------- */
  document.querySelectorAll('[data-lm-cause]').forEach(function (root) {
    var tabs = [].slice.call(root.querySelectorAll('[role="tab"]')), stage = root.querySelector('.lm-stage');
    var i = 0, timer = 0, seen = false, hover = false, DUR = 5500;
    var auto = !reduce;
    root.classList.toggle('is-auto', auto);
    root.style.setProperty('--dur', DUR / 1000 + 's');
    var go = function (n, focus) {
      i = (n + tabs.length) % tabs.length;
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      stage.setAttribute('data-c', tabs[i].getAttribute('data-c'));
      stage.setAttribute('aria-labelledby', tabs[i].id);
      if (focus) tabs[i].focus();
    };
    var loop = function () {
      clearTimeout(timer);
      if (!auto || !seen || hover) return;
      timer = setTimeout(function () { go(i + 1); loop(); }, DUR);
    };
    var stop = function () { auto = false; clearTimeout(timer); root.classList.remove('is-auto'); };
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { stop(); go(k); });
      t.addEventListener('keydown', function (e) {
        var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (e.key === 'Home') d = -i; else if (e.key === 'End') d = tabs.length - 1 - i;
        if (d === undefined) return;
        e.preventDefault(); stop(); go(i + d, true);
      });
    });
    // hover pauses the timer; the bar animation pauses in CSS, so restart the step fresh on leave
    root.addEventListener('pointerenter', function () { hover = true; clearTimeout(timer); });
    root.addEventListener('pointerleave', function () { hover = false; if (auto) { go(i); var t = tabs[i].querySelector('.lm-tab__bar'); t.style.display = 'none'; void t.offsetWidth; t.style.display = ''; loop(); } });
    go(0);
    watch(root, function (on) { seen = on; loop(); });
  });
})();
