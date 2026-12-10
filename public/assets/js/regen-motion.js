/* Non-surgical regenerative therapy motion (regenerative-therapy-non-surgical.html): the hero regeneration cycle,
   benefit-card spotlight, procedure rail fill, recovery curve draw and scroll reveals. Styles: regen-motion.css */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- hero: Assess, Harvest, Inject, Heal; particles flow round the ring ---------- */
  var cyc = $('[data-rt-cycle]');
  if (cyc) {
    var STEPS = [
      ['Assess', 'Your consultant reviews your case, records, blood tests and scans.'],
      ['Harvest', 'Biologic material is taken directly from your own body.'],
      ['Inject', 'A same-day injection, with no general anaesthesia.'],
      ['Heal', 'Your body’s self-healing cycle gets to work.']
    ];
    var nodes = $$('.rt-node', cyc), arc = $('[data-rt-arc]', cyc), read = $('.rt-cycle__read', cyc);
    var stepEl = $('[data-rt-step]', cyc), nameEl = $('[data-rt-name]', cyc), textEl = $('[data-rt-text]', cyc);
    var on = -1, timer = null, seen = false, hold = false;
    var show = function (i) {
      if (i === on) return;
      on = i;
      nodes.forEach(function (n, k) { n.classList.toggle('is-on', k === i); n.classList.toggle('is-done', k < i); });
      arc.style.setProperty('--off', String(100 - (i + 1) * 25));
      stepEl.textContent = 'Step 0' + (i + 1); nameEl.textContent = STEPS[i][0]; textEl.textContent = STEPS[i][1];
      read.classList.remove('is-swap'); void read.offsetWidth; read.classList.add('is-swap');
    };
    show(0);
    var run = function () { clearInterval(timer); timer = null; if (seen && !hold && !reduce) timer = setInterval(function () { show((on + 1) % STEPS.length); }, 2600); };
    nodes.forEach(function (n) {
      n.addEventListener('click', function () { show(+n.dataset.i); run(); });
      n.addEventListener('mouseenter', function () { hold = true; show(+n.dataset.i); run(); });
      n.addEventListener('mouseleave', function () { hold = false; run(); });
      n.addEventListener('focus', function () { hold = true; show(+n.dataset.i); run(); });
      n.addEventListener('blur', function () { hold = false; run(); });
    });

    // particles: outer ring clockwise, inner ring the other way
    var g = $('[data-rt-dots]', cyc), NS = 'http://www.w3.org/2000/svg', dots = [];
    var add = function (r, n, speed, size, op) {
      for (var k = 0; k < n; k++) {
        var c = document.createElementNS(NS, 'circle');
        c.setAttribute('r', size); c.setAttribute('opacity', op);
        g.appendChild(c);
        dots.push({ el: c, r: r, a: (k / n) * Math.PI * 2 + Math.random() * .3, s: speed * (.8 + Math.random() * .4) });
      }
    };
    add(150, 14, .28, 2.2, .9); add(104, 9, -.4, 1.6, .55); add(176, 6, .14, 1.4, .45);
    var place = function () { dots.forEach(function (d) { d.el.setAttribute('cx', (200 + Math.cos(d.a) * d.r).toFixed(1)); d.el.setAttribute('cy', (200 + Math.sin(d.a) * d.r).toFixed(1)); }); };
    place();
    var raf = 0, last = 0;
    var frame = function (t) {
      raf = 0;
      var dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
      dots.forEach(function (d) { d.a += d.s * dt; });
      place();
      if (seen) raf = requestAnimationFrame(frame); else last = 0;
    };
    new IntersectionObserver(function (es) {
      seen = es[0].isIntersecting; run();
      if (seen && !reduce && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    }).observe(cyc);

    if (fine && !reduce) {
      var host = cyc.parentNode;
      host.addEventListener('pointermove', function (e) {
        var r = cyc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        cyc.style.transform = 'perspective(1000px) rotateY(' + (x * 8).toFixed(2) + 'deg) rotateX(' + (-y * 8).toFixed(2) + 'deg)';
      });
      host.addEventListener('pointerleave', function () { cyc.style.transform = ''; });
    }
  }

  /* ---------- benefit cards: light follows the pointer ---------- */
  if (fine) $$('.rt-b').forEach(function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- benefits: expanding panels that advance on their own ---------- */
  var pw = $('[data-rt-panels]');
  if (pw) {
    var pans = $$('.rt-pan', pw), wideP = matchMedia('(min-width: 861px)');
    var size = function () {
      if (!wideP.matches) { pw.style.removeProperty('--panels-h'); return; }
      var cs = getComputedStyle(pw), gap = parseFloat(cs.getPropertyValue('--gap')) || 12, tab = parseFloat(cs.getPropertyValue('--tab')) || 92;
      var openW = pw.clientWidth - (pans.length - 1) * (tab + gap);
      pw.style.setProperty('--open-w', openW + 'px'); pw.style.setProperty('--panels-h', '0px'); pw.classList.add('is-measuring');
      var hMax = 0; pans.forEach(function (p) { hMax = Math.max(hMax, $('.rt-pan__body', p).scrollHeight); });
      pw.classList.remove('is-measuring');
      pw.style.setProperty('--panels-h', Math.max(480, Math.ceil(hMax) + 2) + 'px');
    };
    var openPan = function (i) {
      pans.forEach(function (p, k) { var on = k === i; p.classList.toggle('is-on', on); $('.rt-pan__tab', p).setAttribute('aria-expanded', on ? 'true' : 'false'); });
    };
    var current = function () { return pans.findIndex(function (p) { return p.classList.contains('is-on'); }); };
    pans.forEach(function (p, i) {
      var tabBtn = $('.rt-pan__tab', p), hov;
      tabBtn.addEventListener('click', function () { openPan(i); });
      tabBtn.addEventListener('focus', function () { openPan(i); });
      p.addEventListener('mouseenter', function () { clearTimeout(hov); hov = setTimeout(function () { if (wideP.matches) openPan(i); }, 160); });
      p.addEventListener('mouseleave', function () { clearTimeout(hov); });
      $('.rt-pan__bar', p).addEventListener('animationend', function () { if (p.classList.contains('is-on')) openPan((i + 1) % pans.length); });
    });
    size(); addEventListener('resize', size, { passive: true }); addEventListener('load', size);
    if (document.fonts) document.fonts.ready.then(size);
    if (!reduce && 'IntersectionObserver' in window) {
      pw.classList.add('is-auto', 'is-paused');
      var seenP = false, hoverP = false, focusP = false;
      var sync = function () { pw.classList.toggle('is-paused', !seenP || hoverP || focusP); };
      new IntersectionObserver(function (es) { seenP = es[0].isIntersecting; sync(); }, { threshold: .35 }).observe(pw);
      pw.addEventListener('mouseenter', function () { hoverP = true; sync(); });
      pw.addEventListener('mouseleave', function () { hoverP = false; sync(); });
      pw.addEventListener('focusin', function () { focusP = true; sync(); });
      pw.addEventListener('focusout', function () { focusP = false; sync(); });
    }
  }

  /* ---------- procedure journey: spotlight follows the pointer on each step card ---------- */
  $$('[data-rt-spot]').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- recovery chart: markers, guides, a pulse travelling the curve, cards lit in turn ---------- */
  var curve = $('[data-rt-curve]'), pts = $('[data-rt-pts]'), pulse = $('[data-rt-pulse]'), miles = $$('[data-rt-miles] > li');
  if (curve && pts) {
    var line = $('.rt-curve__line', curve), total = line.getTotalLength(), VW = 1000, VH = 260;
    var xs = [100, 300, 500, 700, 900], labels = ['Day 1–2', '30 days', '2–3 months', '3–6 months', '6 months'], marks = [], guides = [];
    var at = function (x) { var lo = 0, hi = total; for (var k = 0; k < 24; k++) { var m = (lo + hi) / 2; if (line.getPointAtLength(m).x < x) lo = m; else hi = m; } return line.getPointAtLength(lo); };
    xs.forEach(function (x, i) {
      var p = at(x), g = document.createElement('span'), el = document.createElement('span'), t = (0.5 + i * 0.38).toFixed(2) + 's';
      g.className = 'rt-pt__g'; el.className = 'rt-pt';
      [g, el].forEach(function (n) { n.style.setProperty('--x', (p.x / VW * 100) + '%'); n.style.setProperty('--y', (p.y / VH * 100) + '%'); n.style.setProperty('--t', t); });
      el.innerHTML = '<i></i><b>' + labels[i] + '</b>';
      pts.appendChild(g); pts.appendChild(el); guides.push(g); marks.push(el);
    });
    var mark = function (cls, i) { [marks, guides, miles].forEach(function (arr) { arr.forEach(function (n, k) { n.classList.toggle(cls, k === i); }); }); };
    [miles, marks].forEach(function (arr) {
      arr.forEach(function (n, i) {
        n.addEventListener('mouseenter', function () { mark('is-hot', i); });
        n.addEventListener('mouseleave', function () { mark('is-hot', -1); });
      });
    });
    if (!reduce && pulse && 'IntersectionObserver' in window) {
      var live = false, t0 = 0, cur = -2, first = true, DUR = 7000, REST = 1400;
      var tick = function (now) {
        if (!live) return;
        if (!t0) t0 = now;
        var k = Math.min(1, ((now - t0) % (DUR + REST)) / DUR);
        var p = line.getPointAtLength(k * total);
        pulse.style.transform = 'translate(' + (p.x / VW * curve.clientWidth).toFixed(1) + 'px,' + (p.y / VH * curve.clientHeight).toFixed(1) + 'px)';
        var idx = -1; xs.forEach(function (x, i) { if (p.x >= x - 4) idx = i; });
        if (idx !== cur) { cur = idx; mark('is-cur', idx); }
        requestAnimationFrame(tick);
      };
      var start = function () { if (live) return; live = true; t0 = 0; curve.classList.add('is-live'); requestAnimationFrame(tick); };
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { if (first) { first = false; setTimeout(start, 2600); } else start(); }
        else { live = false; curve.classList.remove('is-live'); }
      }, { threshold: .25 }).observe(curve);
    }
  }

  /* ---------- FAQ: one answer open at a time; on desktop one always stays open (it fills the answer pane) ---------- */
  var acc = $('[data-rt-acc]'), wide = matchMedia('(min-width: 961px)');
  if (acc) {
    acc.addEventListener('click', function (e) {
      var b = e.target.closest('.rt-q__btn'); if (!b) return;
      var q = b.closest('.rt-q'), open = !q.classList.contains('is-open');
      if (!open && wide.matches) return;
      $$('.rt-q', acc).forEach(function (x) { x.classList.remove('is-open'); $('.rt-q__btn', x).setAttribute('aria-expanded', 'false'); });
      if (open) { q.classList.add('is-open'); b.setAttribute('aria-expanded', 'true'); }
    });
    var keepOne = function () { if (wide.matches && !$('.rt-q.is-open', acc)) { var q = $('.rt-q', acc); q.classList.add('is-open'); $('.rt-q__btn', q).setAttribute('aria-expanded', 'true'); } };
    if (wide.addEventListener) wide.addEventListener('change', keepOne);
  }

  /* ---------- reveals ---------- */
  var rv = $$('.rt-rv');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach(function (el) { el.classList.add('is-in'); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    rv.forEach(function (el) { io.observe(el); });
  }
})();
