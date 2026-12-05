/* osteoarthritis-treatment motion graphics (styles: assets/css/oa-motion.css)
   - [data-oa-day]    the dial's hand follows the scroll (6 am → 6 am as the block passes through the screen)
   - [data-oa-orbit]  risk factors: hover / focus / tap picks one; auto-advance while on screen until the visitor picks one
   - [data-oa-cells]  canvas loop (~10 s): cells drift into a cracked cartilage surface, the red inflammation fades and the
                      surface smooths; steps light up in time. Illustrative only. */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var sm = function (a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  var watch = function (el, cb, th) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }, { threshold: th || .3 }).observe(el);
  };

  /* ---------- day dial ---------- */
  document.querySelectorAll('[data-oa-day]').forEach(function (root) {
    var dial = root.querySelector('.oa-dial'), timeEl = root.querySelector('.oa-dial__time');
    var states = [].slice.call(root.querySelectorAll('.oa-dial__state span'));
    var cards = [].slice.call(root.querySelectorAll('.oa-moment')), marks = [].slice.call(root.querySelectorAll('.oa-dial__mk'));
    // the moment that applies at each hour (index into cards): night ache 0–5, stiff 5–9, eases 9–16, sore 16–22, night 22–24
    var at = function (h) { h = (h + 24) % 24; return h < 5 ? 3 : h < 9.5 ? 0 : h < 16 ? 1 : h < 22 ? 2 : 3; };
    var last = -1;
    var size = function () { dial.style.setProperty('--r', (dial.clientWidth * .43 - 11).toFixed(1) + 'px'); };
    var draw = function (p) {
      var h = 6 + 24 * p;                                   // 6 am → 6 am
      dial.style.setProperty('--a', (h * 15).toFixed(2) + 'deg');
      dial.style.setProperty('--sweep', (p * 360).toFixed(2) + 'deg');
      var hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 4) * 15;
      timeEl.textContent = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
      var k = p <= 0 ? -1 : at(h);
      if (k !== last) {
        last = k;
        cards.forEach(function (c, i) { c.classList.toggle('is-on', i === k); });
        marks.forEach(function (m, i) { m.classList.toggle('is-on', i === k); });
        states.forEach(function (s, i) { s.classList.toggle('is-on', i === (k < 0 ? 4 : k)); });
      }
    };
    size(); addEventListener('resize', size, { passive: true });
    if (reduce) { draw(.06); dial.style.setProperty('--sweep', '360deg'); return; }
    var ticking = false;
    var onScroll = function () {
      ticking = false;
      var r = root.getBoundingClientRect(), vh = innerHeight;
      draw(clamp((vh * .85 - r.top) / (vh * .85 + r.height * .3), 0, 1));
    };
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
    // hovering a moment card shows its time on the dial
    cards.forEach(function (c) {
      c.addEventListener('pointerenter', function () { var h = +c.getAttribute('data-h'); draw(((h - 6 + 24) % 24) / 24 + .001); });
      c.addEventListener('pointerleave', onScroll);
    });
  });

  /* ---------- risk orbit ---------- */
  document.querySelectorAll('[data-oa-orbit]').forEach(function (root) {
    var orbit = root.querySelector('.oa-orbit'), arms = [].slice.call(root.querySelectorAll('.oa-orbit__arm'));
    var items = [].slice.call(root.querySelectorAll('.oa-risk__item')), dots = [].slice.call(root.querySelectorAll('.oa-risk__dots span'));
    var i = 0, timer = 0, seen = false, hover = false, auto = !reduce, DUR = 4200;
    root.classList.toggle('is-auto', auto); root.style.setProperty('--dur', DUR / 1000 + 's');
    var size = function () { orbit.style.setProperty('--rpx', (orbit.clientWidth * .41).toFixed(1) + 'px'); };
    size(); addEventListener('resize', size, { passive: true });
    var go = function (n) {
      i = (n + arms.length) % arms.length;
      arms.forEach(function (a, k) { a.classList.toggle('is-on', k === i); a.querySelector('button').setAttribute('aria-pressed', String(k === i)); });
      items.forEach(function (it, k) { it.classList.toggle('is-on', k === i); });
      dots.forEach(function (d, k) { d.classList.remove('is-on'); if (k === i) { void d.offsetWidth; d.classList.add('is-on'); } });
    };
    var loop = function () { clearTimeout(timer); if (auto && seen && !hover) timer = setTimeout(function () { go(i + 1); loop(); }, DUR); };
    var stop = function () { auto = false; clearTimeout(timer); root.classList.remove('is-auto'); };
    arms.forEach(function (a, k) {
      var b = a.querySelector('button');
      b.addEventListener('click', function () { stop(); go(k); });
      b.addEventListener('focus', function () { stop(); go(k); });
      b.addEventListener('pointerenter', function () { if (matchMedia('(hover: hover)').matches) go(k); });
    });
    orbit.addEventListener('pointerenter', function () { hover = true; clearTimeout(timer); });
    orbit.addEventListener('pointerleave', function () { hover = false; loop(); });
    go(0);
    watch(root, function (on) { seen = on; loop(); });
  });

  /* ---------- cells at work ---------- */
  document.querySelectorAll('[data-oa-cells]').forEach(function (root) {
    var cv = root.querySelector('canvas'), ctx = cv.getContext('2d'), steps = [].slice.call(root.querySelectorAll('.oa-step'));
    if (!ctx) return;
    var W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2), LOOP = 10.5;
    var CR = [.14, .31, .5, .68, .86];                      // crack positions (fraction of width)
    var rnd = (function () { var s = 7; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
    var cells = [], sig = [], fl = [];
    for (var c = 0; c < 26; c++) cells.push({ x0: rnd(), tx: CR[c % 5] + (rnd() - .5) * .05, d: rnd() * 1.4, r: 5 + rnd() * 4, w: rnd() * 6.28 });
    for (var s = 0; s < 40; s++) sig.push({ c: s % 26, d: rnd(), a: rnd() * 6.28 });
    for (var f = 0; f < 70; f++) fl.push({ x: rnd(), y: rnd(), r: .6 + rnd() * 1.6, v: .2 + rnd() * .5 });
    var size = function () {
      var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === W && h === H)) return;
      W = w; H = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    var surfY = function (x, heal) {                        // cartilage surface height at x (px)
      var base = H * .66, fx = x / W, y = base;
      y += (Math.sin(fx * 47) * 5 + Math.sin(fx * 113 + 1) * 3) * (1 - heal);
      for (var k = 0; k < CR.length; k++) { var d = Math.abs(fx - CR[k]) * W; if (d < 16) y += (1 - d / 16) * 34 * (1 - heal); }
      return y;
    };
    var phaseEl = -1;
    function frame(t) {
      var u = t % LOOP;
      var arrive = sm(.3, 3.6, u), calm = sm(3.6, 6.2, u), heal = sm(5.8, 8.6, u), out = sm(9.8, 10.5, u);
      ctx.clearRect(0, 0, W, H);
      // joint fluid specks
      for (var i = 0; i < fl.length; i++) {
        var p = fl[i], fy = ((p.y + t * p.v * .05) % 1) * H * .62;
        ctx.fillStyle = 'rgba(160,220,255,' + (.12 + .1 * Math.sin(t + i)) + ')';
        ctx.beginPath(); ctx.arc(p.x * W, fy, p.r, 0, 6.283); ctx.fill();
      }
      // bone + cartilage
      ctx.fillStyle = '#16324c'; ctx.fillRect(0, H * .84, W, H * .16);
      for (var b = 0; b < 30; b++) { ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.beginPath(); ctx.arc((b * 97 % 100) / 100 * W, H * (.87 + (b * 37 % 10) / 80), 3 + b % 4, 0, 6.283); ctx.fill(); }
      var g = ctx.createLinearGradient(0, H * .6, 0, H * .86);
      g.addColorStop(0, 'rgb(' + Math.round(196 + 30 * heal) + ',' + Math.round(214 + 22 * heal) + ',' + Math.round(228 + 20 * heal) + ')'); g.addColorStop(1, '#5d86a8');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H * .86);
      for (var x = 0; x <= W; x += 4) ctx.lineTo(x, surfY(x, heal));
      ctx.lineTo(W, H * .86); ctx.closePath(); ctx.fill();
      // glossy surface line once healed
      ctx.strokeStyle = 'rgba(160,230,255,' + (.25 + .6 * heal) + ')'; ctx.lineWidth = 2; ctx.beginPath();
      for (x = 0; x <= W; x += 4) { if (x === 0) ctx.moveTo(x, surfY(x, heal)); else ctx.lineTo(x, surfY(x, heal)); }
      ctx.stroke();
      if (heal > .05) { var sx = ((u - 5.8) / 3) * W * 1.4 - W * .2, sg = ctx.createRadialGradient(sx, H * .66, 0, sx, H * .66, 90); sg.addColorStop(0, 'rgba(200,245,255,' + .5 * heal * (1 - out) + ')'); sg.addColorStop(1, 'rgba(200,245,255,0)'); ctx.fillStyle = sg; ctx.fillRect(sx - 90, H * .5, 180, H * .3); }
      // inflammation in the cracks
      var infl = 1 - calm * .85 - heal * .15;
      for (var k = 0; k < CR.length; k++) {
        var cx = CR[k] * W, cy = H * .66 + 24 * (1 - heal), rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 46);
        rg.addColorStop(0, 'rgba(255,90,70,' + (.75 * infl * (.75 + .25 * Math.sin(t * 4 + k))) + ')'); rg.addColorStop(1, 'rgba(255,90,70,0)');
        ctx.fillStyle = rg; ctx.fillRect(cx - 46, cy - 46, 92, 92);
      }
      // cells
      var settled = [];
      for (i = 0; i < cells.length; i++) {
        var cl = cells[i], k2 = sm(cl.d * .5, cl.d * .5 + 2.4, u - .3) * (1 - out);
        var tx = cl.tx * W, ty = surfY(tx, heal) - cl.r - 1;
        var px = cl.x0 * W + (tx - cl.x0 * W) * k2 + Math.sin(t * 1.3 + cl.w) * 6 * (1 - k2);
        var py = -20 + (ty + 20) * k2;
        var a = Math.min(1, k2 * 3) * (1 - out);
        if (a <= 0) continue;
        settled.push([px, py, k2]);
        var cg = ctx.createRadialGradient(px, py, 0, px, py, cl.r * 2.6);
        cg.addColorStop(0, 'rgba(127,211,247,' + .55 * a + ')'); cg.addColorStop(1, 'rgba(127,211,247,0)');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(px, py, cl.r * 2.6, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(220,245,255,' + .9 * a + ')'; ctx.beginPath(); ctx.arc(px, py, cl.r, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(0,121,181,' + .8 * a + ')'; ctx.beginPath(); ctx.arc(px + cl.r * .2, py - cl.r * .15, cl.r * .42, 0, 6.283); ctx.fill();
      }
      // calming signals rising from the settled cells
      if (calm > 0 && calm < 1 || (u > 3.6 && u < 7.5)) {
        for (i = 0; i < sig.length; i++) {
          var sp = sig[i], cs = settled[sp.c % Math.max(1, settled.length)]; if (!cs || cs[2] < .95) continue;
          var q = (u * .6 + sp.d) % 1, al = Math.sin(q * 3.14) * sm(3.6, 4.2, u) * (1 - sm(7, 7.5, u));
          ctx.fillStyle = 'rgba(127,240,200,' + .8 * al + ')';
          ctx.beginPath(); ctx.arc(cs[0] + Math.cos(sp.a) * 22 * q, cs[1] - 40 * q, 2, 0, 6.283); ctx.fill();
        }
      }
      // steps
      var ph = u < 3.6 ? 0 : u < 6.2 ? 1 : 2, prog = ph === 0 ? u / 3.6 : ph === 1 ? (u - 3.6) / 2.6 : Math.min(1, (u - 6.2) / 3.6);
      if (ph !== phaseEl) { phaseEl = ph; steps.forEach(function (s, j) { s.classList.toggle('is-on', j === ph); }); }
      if (steps[ph]) steps[ph].style.setProperty('--p', prog.toFixed(3));
    }
    var raf = 0, t0 = 0, vis = false, tt = 0, last = 0;
    var tick = function (now) { raf = 0; if (!vis || document.hidden) return; tt += Math.min(.1, (now - last) / 1000 || 0); last = now; size(); frame(tt); raf = requestAnimationFrame(tick); };
    var start = function () { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    if ('ResizeObserver' in window) new ResizeObserver(function () { size(); if (reduce) frame(9.2); }).observe(cv);
    size();
    if (reduce) { frame(9.2); return; }
    frame(0);
    watch(cv, function (on) { vis = on; if (on) start(); }, .1);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && vis) start(); });
    if (/[?&]msc-debug\b/.test(location.search)) window.__oaCellsAt = function (u) { size(); frame(u); };
  });
})();
