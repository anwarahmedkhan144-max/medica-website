/* Platelet rich plasma therapy motion (platelet-rich-plasma-prp-therapy.html): the hero vial whose cells separate
   into plasma, a platelet layer and red cells; the platelet dish that fills as you scroll; benefit highlights;
   tile spotlight and scroll reveals. Styles: prp-motion.css */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var onView = function (el, cb, th) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }, { threshold: th || 0 }).observe(el);
  };
  var fitCanvas = function (cv) {
    var r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    return { w: r.width, h: r.height, dpr: dpr };
  };

  /* ---------- hero vial: whole blood -> spin -> separated, on a loop ---------- */
  var vial = $('[data-pr-vial]'), vc = vial && $('[data-pr-vial-canvas]', vial);
  if (vial && vc) {
    var ctx = vc.getContext('2d'), dim = fitCanvas(vc), phaseEl = $('[data-pr-phase]', vial);
    var parts = [], rnd = Math.random;
    var add = function (n, kind) { for (var i = 0; i < n; i++) parts.push({ k: kind, mx: rnd(), my: rnd(), vx: rnd() - .5, vy: rnd() - .5, tx: 0, ty: 0, d: rnd() * .45, ph: rnd() * 6.28, r: 0 }); };
    add(120, 'red'); add(10, 'white'); add(80, 'plt');
    // sorted targets (fractions of the tube): plasma on top, a thin platelet layer, red cells below
    parts.forEach(function (p) {
      if (p.k === 'red') { p.ty = .56 + rnd() * .4; p.r = 3.4 + rnd() * 1.3; p.d *= .6; }
      else if (p.k === 'white') { p.ty = .5 + rnd() * .05; p.r = 3.6; }
      else { p.ty = .46 + rnd() * .07; p.r = 1.5 + rnd() * .9; p.d = .3 + rnd() * .5; }
      p.tx = .14 + rnd() * .72;
    });
    var fitX = function (x, y) {   // keep a point inside the rounded bottom of the tube
      var w = dim.w, h = dim.h, R = w / 2, px = x * w, py = y * h;
      if (py > h - R) { var dy = py - (h - R), half = Math.sqrt(Math.max(0, R * R - dy * dy)) - 5; px = clamp(px, R - half, R + half); }
      return px;
    };
    var s = 0, phase = 'mix', t0 = 0, running = false;
    var PH = { mix: 2200, spin: 3000, hold: 4800, back: 1600 };
    var setPhase = function (p) {
      phase = p; t0 = performance.now();
      vial.classList.toggle('is-spin', p === 'spin');
      vial.classList.toggle('is-sorted', p === 'hold');
      if (phaseEl) phaseEl.textContent = p === 'spin' ? 'Separating' : p === 'hold' ? 'Separated' : 'Whole blood';
    };
    var draw = function (now) {
      var w = dim.w, h = dim.h;
      ctx.setTransform(dim.dpr, 0, 0, dim.dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      // liquid: murky blue when mixed, layered when separated
      var g = ctx.createLinearGradient(0, 0, 0, h), e = ease(s);
      g.addColorStop(0, 'rgba(14,58,95,' + (.85 - .75 * e) + ')');
      g.addColorStop(.42, 'rgba(20,70,112,' + (.85 - .6 * e) + ')');
      g.addColorStop(.5, 'rgba(76,192,242,' + (.12 + .3 * e) + ')');
      g.addColorStop(.56, 'rgba(11,42,69,' + (.85 + .1 * e) + ')');
      g.addColorStop(1, 'rgba(7,28,48,.95)');
      ctx.fillStyle = g; ctx.fillRect(0, h * .035, w, h);
      if (e > .02) { ctx.fillStyle = 'rgba(191,232,251,' + (.22 * e) + ')'; ctx.fillRect(0, h * .035, w, h * .43); }
      var tm = now / 1000;
      parts.forEach(function (p) {
        p.mx += p.vx * .0009; p.my += p.vy * .0009;
        if (p.mx < .1 || p.mx > .9) p.vx *= -1; if (p.my < .08 || p.my > .96) p.vy *= -1;
        var k = ease(clamp((s - p.d) / (1 - p.d), 0, 1));
        var x = p.mx + (p.tx - p.mx) * k + Math.sin(tm * 1.3 + p.ph) * .008, y = p.my + (p.ty - p.my) * k + Math.cos(tm * 1.1 + p.ph) * .005;
        var px = fitX(x, y), py = y * h;
        ctx.beginPath(); ctx.arc(px, py, p.r, 0, 6.283);
        if (p.k === 'red') { ctx.fillStyle = '#16507f'; ctx.fill(); ctx.strokeStyle = 'rgba(127,211,247,.35)'; ctx.lineWidth = 1; ctx.stroke(); }
        else if (p.k === 'white') { ctx.fillStyle = '#e6f6fd'; ctx.fill(); }
        else { ctx.shadowColor = '#4cc0f2'; ctx.shadowBlur = 8; ctx.fillStyle = '#bfe8fb'; ctx.fill(); ctx.shadowBlur = 0; }
      });
    };
    var tick = function (now) {
      if (!running) return;
      var el = now - t0;
      if (phase === 'mix' && el > PH.mix) setPhase('spin');
      else if (phase === 'spin') { s = clamp(el / PH.spin, 0, 1); if (el > PH.spin) setPhase('hold'); }
      else if (phase === 'hold' && el > PH.hold) setPhase('back');
      else if (phase === 'back') { s = 1 - clamp(el / PH.back, 0, 1); if (el > PH.back) { s = 0; setPhase('mix'); } }
      draw(now); requestAnimationFrame(tick);
    };
    addEventListener('resize', function () { dim = fitCanvas(vc); if (!running) draw(performance.now()); }, { passive: true });
    if (reduce) { s = 1; setPhase('hold'); draw(0); }
    else {
      setPhase('mix'); draw(0);
      onView(vial, function (v) { if (v && !running) { running = true; t0 = performance.now() - (phase === 'mix' ? 0 : 0); requestAnimationFrame(tick); } else if (!v) running = false; });
    }
  }

  /* ---------- how it works: platelets fill the dish as you scroll (1x to 10x) ---------- */
  var dish = $('[data-pr-meter]'), mc = dish && $('[data-pr-meter-canvas]', dish), nEl = dish && $('[data-pr-meter-n]', dish), how = $('.pr-how');
  if (dish && mc) {
    var mctx = mc.getContext('2d'), md = fitCanvas(mc), dots = [], fill = reduce ? 1 : 0, mrun = false;
    for (var i = 0; i < 150; i++) dots.push({ a: Math.random() * 6.283, rr: Math.sqrt(Math.random()) * .44, sp: (Math.random() - .5) * .004, r: 2 + Math.random() * 2.6, w: Math.random() * 6.28, o: i / 150 });
    var paint = function (now) {
      var w = md.w, h = md.h, cx = w / 2, cy = h / 2, R = Math.min(w, h);
      mctx.setTransform(md.dpr, 0, 0, md.dpr, 0, 0); mctx.clearRect(0, 0, w, h);
      var show = .08 + fill * .92, tm = (now || 0) / 1000;
      dots.forEach(function (d) {
        if (d.o > show) return;
        d.a += d.sp;
        var rr = d.rr + Math.sin(tm + d.w) * .01, x = cx + Math.cos(d.a) * rr * R, y = cy + Math.sin(d.a) * rr * R;
        var al = clamp((show - d.o) * 12, 0, 1);
        mctx.beginPath(); mctx.arc(x, y, d.r, 0, 6.283);
        mctx.shadowColor = 'rgba(76,192,242,.9)'; mctx.shadowBlur = 10;
        mctx.fillStyle = 'rgba(76,192,242,' + (.85 * al) + ')'; mctx.fill();
        mctx.shadowBlur = 0; mctx.beginPath(); mctx.arc(x - d.r * .3, y - d.r * .3, d.r * .4, 0, 6.283); mctx.fillStyle = 'rgba(255,255,255,' + (.8 * al) + ')'; mctx.fill();
      });
    };
    var setFill = function () {
      if (reduce || !how) return;
      var r = how.getBoundingClientRect(), vh = innerHeight;
      fill = clamp((vh * .75 - r.top) / (r.height * .6), 0, 1);
      dish.style.setProperty('--fill', fill.toFixed(3));
      if (nEl) nEl.textContent = Math.round(1 + fill * 9) + '×';
    };
    var mloop = function (now) { if (!mrun) return; paint(now); requestAnimationFrame(mloop); };
    if (reduce) { dish.style.setProperty('--fill', '1'); if (nEl) nEl.textContent = '10×'; paint(0); }
    else {
      addEventListener('scroll', setFill, { passive: true }); setFill();
      onView(dish, function (v) { if (v && !mrun) { mrun = true; requestAnimationFrame(mloop); } else if (!v) mrun = false; });
    }
    addEventListener('resize', function () { md = fitCanvas(mc); setFill(); paint(0); }, { passive: true });
  }

  /* ---------- benefits: the highlight beam starts when the stack is on screen ---------- */
  var stack = $('.pr-stack');
  if (stack && !reduce) onView(stack, function (v) { stack.classList.toggle('is-live', v); }, .3);

  /* ---------- condition tiles: light follows the pointer ---------- */
  $$('.pr-tile').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- reveals ---------- */
  var rv = $$('.pr-rv');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach(function (el) { el.classList.add('is-in'); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    rv.forEach(function (el) { io.observe(el); });
  }
})();
