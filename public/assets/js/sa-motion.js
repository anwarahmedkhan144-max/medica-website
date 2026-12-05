/* hip-surgery-alternative motion graphics (styles: assets/css/sa-motion.css)
   - [data-sa-split]   a range input over the panel drives --x (drag, click or arrow keys); a short "peek" sweep plays the first
                       time it comes into view; hovering a row highlights the matching row on the other side
   - [data-sa-sphere]  words on a turning 3D sphere (it leans towards the pointer); hover / focus / tap a word to show its card
   - [data-sa-stack]   sticky cards: as each card is covered by the next, it shrinks and dims a little; .is-on on cards in view */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- two paths ---------- */
  document.querySelectorAll('[data-sa-split]').forEach(function (root) {
    var range = root.querySelector('.sa-range'), rowsA = root.querySelectorAll('.sa-side--a .sa-rows li'), rowsB = root.querySelectorAll('.sa-side--b .sa-rows li');
    var set = function (v) { root.style.setProperty('--x', v + '%'); range.value = v; range.setAttribute('aria-valuetext', v < 35 ? 'Showing mostly regenerative care' : v > 65 ? 'Showing mostly surgery' : 'Both paths side by side'); };
    range.addEventListener('input', function () { touched = true; set(+range.value); });
    range.addEventListener('pointerdown', function () { root.classList.add('is-drag'); });
    addEventListener('pointerup', function () { root.classList.remove('is-drag'); });
    // rows: the range covers the panel, so find the row under the pointer by position
    var hl = function (k) { [rowsA, rowsB].forEach(function (rs) { rs.forEach(function (r, i) { r.classList.toggle('is-hl', i === k); }); }); };
    range.addEventListener('pointermove', function (e) {
      var k = -1; rowsA.forEach(function (r, i) { var b = r.getBoundingClientRect(); if (e.clientY >= b.top && e.clientY <= b.bottom) k = i; });
      if (k < 0) rowsB.forEach(function (r, i) { var b = r.getBoundingClientRect(); if (e.clientY >= b.top && e.clientY <= b.bottom) k = i; });
      hl(k);
    });
    range.addEventListener('pointerleave', function () { hl(-1); });
    var touched = false; set(50);
    if (reduce || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; io.disconnect();
      var t0 = performance.now(), keys = [[0, 50], [900, 22], [2000, 78], [3000, 50]];
      var step = function (now) {
        if (touched) return;
        var t = now - t0, k = 1; while (k < keys.length - 1 && t > keys[k][0]) k++;
        var a = keys[k - 1], b = keys[k], u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); u = u * u * (3 - 2 * u);
        set(Math.round(a[1] + (b[1] - a[1]) * u));
        if (t < keys[keys.length - 1][0]) requestAnimationFrame(step);
      };
      setTimeout(function () { requestAnimationFrame(function (n) { t0 = n; step(n); }); }, 400);
    }, { threshold: .5 });
    io.observe(root);
  });

  /* ---------- condition sphere ---------- */
  document.querySelectorAll('[data-sa-sphere]').forEach(function (root) {
    var sphere = root.querySelector('.sa-sphere'), words = [].slice.call(root.querySelectorAll('.sa-word'));
    var card = root.querySelector('.sa-cond__card'), cT = card.querySelector('h3'), cP = card.querySelector('p'), cA = card.querySelector('a');
    var n = words.length, pts = words.map(function (w, i) {           // even spread over the sphere (Fibonacci)
      var y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996; return [Math.cos(th) * r, y, Math.sin(th) * r];
    });
    var ax = .25, ay = 0, vx = 0, vy = .0035, paused = false, R = 160, active = -1;
    var size = function () { R = sphere.clientWidth * (sphere.clientWidth < 420 ? .27 : .36); };
    size(); addEventListener('resize', size, { passive: true });
    var show = function (i) {
      active = i; sphere.dataset.spot = words[i].getAttribute('data-spot') || ''; words.forEach(function (w, k) { w.classList.toggle('is-on', k === i); });
      var w = words[i]; cT.textContent = w.textContent; cP.textContent = w.getAttribute('data-def');
      var href = w.getAttribute('data-href'); if (href) { cA.hidden = false; cA.href = href; cA.textContent = 'Read about ' + w.textContent.toLowerCase() + ' →'; } else cA.hidden = true;
      card.style.setProperty('--k', ((i + 1) / n).toFixed(3));
      card.classList.remove('is-swap'); void card.offsetWidth; card.classList.add('is-swap');
    };
    var draw = function () {
      sphere._saAng = { ax: ax, ay: ay };                   // read by assets/js/hip-sphere-3d.js so the bones turn with the words
      var cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
      for (var i = 0; i < n; i++) {
        var p = pts[i], x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy, y = p[1] * cx - z * sx; z = p[1] * sx + z * cx;
        var s = .62 + .38 * (z + 1) / 2, o = .35 + .65 * (z + 1) / 2;
        var w = words[i];
        w.style.transform = 'translate(-50%,-50%) translate3d(' + (x * R).toFixed(1) + 'px,' + (y * R).toFixed(1) + 'px,0) scale(' + (i === active ? Math.max(s, 1) : s).toFixed(3) + ')';
        w.style.opacity = (i === active ? 1 : o).toFixed(2); w.style.zIndex = i === active ? '200' : String(Math.round((z + 1) * 50));
      }
    };
    words.forEach(function (w, i) {
      w.addEventListener('pointerenter', function () { paused = true; show(i); });
      w.addEventListener('pointerleave', function () { paused = false; });
      w.addEventListener('focus', function () { paused = true; show(i); });
      w.addEventListener('blur', function () { paused = false; });
      w.addEventListener('click', function () { show(i); });
    });
    sphere.addEventListener('pointermove', function (e) {
      var b = sphere.getBoundingClientRect(); vy = ((e.clientX - b.left) / b.width - .5) * .012; vx = -((e.clientY - b.top) / b.height - .5) * .008;
    });
    sphere.addEventListener('pointerleave', function () { vy = .0035; vx = 0; });
    show(0); draw();
    if (reduce) return;
    var raf = 0, vis = false;
    var tick = function () { raf = 0; if (!vis) return; if (!paused) { ay += vy; ax = clamp(ax + vx, -.9, .9); } draw(); raf = requestAnimationFrame(tick); };
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !raf) raf = requestAnimationFrame(tick); }).observe(sphere);
    else { vis = true; tick(); }
  });

  /* ---------- dark bento: each card's glow follows the pointer ---------- */
  document.querySelectorAll('[data-sa-ov] .sa-ov__card, [data-sa-ov] .sa-ov__core').forEach(function (c) {
    c.addEventListener('pointermove', function (e) { var b = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - b.left).toFixed(0) + 'px'); c.style.setProperty('--my', (e.clientY - b.top).toFixed(0) + 'px'); });
  });

  /* ---------- stacking benefits ---------- */
  document.querySelectorAll('[data-sa-stack]').forEach(function (root) {
    var cards = [].slice.call(root.querySelectorAll('.sa-card'));
    var tick = false;
    var upd = function () {
      tick = false;
      cards.forEach(function (c, i) {
        var b = c.getBoundingClientRect(), on = b.top < innerHeight && b.bottom > 0;
        c.classList.toggle('is-on', on);
        if (reduce) return;
        // how far the next cards have slid over this one (0..n)
        var cover = 0;
        for (var k = i + 1; k < cards.length; k++) { var nb = cards[k].getBoundingClientRect(); cover += clamp((b.bottom - nb.top) / b.height, 0, 1); }
        c.style.setProperty('--s', (1 - Math.min(cover, 3) * .04).toFixed(3));
        c.style.setProperty('--dim', Math.min(cover, 1).toFixed(3));
      });
    };
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener('resize', upd, { passive: true });
    upd();
  });
})();
