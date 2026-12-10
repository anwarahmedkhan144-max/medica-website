/* Aesthetics motion (aesthetics.html): scroll progress bar, hero light motes and photo tilt, the sticky treatment
   showcase (photo wipe, rolling counter, step bars, line-art swap), word-by-word headings, the timeline fill,
   the call-to-action glow and scroll reveals. Styles: aesthetics-motion.css */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var IO = 'IntersectionObserver' in window;

  /* ---------- hero photo stage: gentle 3D tilt towards the pointer ---------- */
  var stage = $('[data-ae-stage]');
  if (stage && fine && !reduce) {
    stage.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      stage.style.transform = 'perspective(1100px) rotateY(' + (x * 7).toFixed(2) + 'deg) rotateX(' + (-y * 7).toFixed(2) + 'deg)';
    });
    stage.addEventListener('pointerleave', function () { stage.style.transform = ''; });
  }

  /* ---------- hero light motes: soft glowing particles drifting upwards, only while the hero is on screen ---------- */
  var cv = $('[data-ae-motes]');
  if (cv && !reduce && cv.getContext) {
    var ctx = cv.getContext('2d'), motes = [], W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2), moteOn = false, moteRaf = 0;
    var sizeMotes = function () {
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(60, W / 24)); motes = [];
      for (var i = 0; i < n; i++) motes.push({ x: Math.random() * W, y: Math.random() * H, r: .6 + Math.random() * 2.2, v: .12 + Math.random() * .35, p: Math.random() * 6.28, s: .01 + Math.random() * .02 });
    };
    var drawMotes = function () {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i]; m.y -= m.v; m.p += m.s; m.x += Math.sin(m.p) * .25;
        if (m.y < -10) { m.y = H + 10; m.x = Math.random() * W; }
        var a = .25 + .45 * (.5 + .5 * Math.sin(m.p * 1.7));
        var g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 4);
        g.addColorStop(0, 'rgba(191,232,251,' + a + ')'); g.addColorStop(1, 'rgba(76,192,242,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 4, 0, 6.283); ctx.fill();
      }
      if (moteOn) moteRaf = requestAnimationFrame(drawMotes);
    };
    sizeMotes(); addEventListener('resize', sizeMotes);
    if (IO) new IntersectionObserver(function (es) {
      moteOn = es[0].isIntersecting; cancelAnimationFrame(moteRaf); if (moteOn) moteRaf = requestAnimationFrame(drawMotes);
    }).observe(cv);
  }

  /* ---------- treatments showcase: the text in view drives the sticky photo, counter, step bars and graphic ---------- */
  var items = $$('[data-ae-item]'), media = $('[data-ae-media]');
  var slides = media ? $$('.ae-slide', media) : [], minis = media ? $$('.ae-mini', media) : [], steps = media ? $$('.ae-show__steps a', media) : [];
  var reels = media ? $$('[data-ae-reel]', media) : [], chip = media && $('.ae-show__chip', media), chipText = media && $('[data-ae-chip]', media);
  var chipNames = ['SkinPen® · DermaPen®', 'PRP for hair', 'Non-surgical', 'Face & neck'];
  var cur = 0, chipT = 0;
  var setActive = function (n) {
    if (n === cur) return;
    slides.forEach(function (s, i) { s.classList.remove('was-on'); if (i === cur) s.classList.add('was-on'); s.classList.toggle('is-on', i === n); });
    minis.forEach(function (m, i) { m.classList.toggle('is-on', i === n); });
    items.forEach(function (it, i) { it.classList.toggle('is-on', i === n); });
    reels.forEach(function (r) { r.style.transform = 'translateY(' + (-25 * n) + '%)'; });
    if (chip) { chip.classList.add('is-swap'); clearTimeout(chipT); chipT = setTimeout(function () { chipText.textContent = chipNames[n]; chip.classList.remove('is-swap'); }, 300); }
    cur = n;
  };
  var showScroll = function () {
    if (!items.length) return;
    var line = innerHeight * .55, n = 0;
    items.forEach(function (it, i) {
      var r = it.getBoundingClientRect();
      if (r.top < line) n = i;
      if (steps[i]) steps[i].firstElementChild.style.setProperty('--p', Math.max(0, Math.min(1, (line - r.top) / r.height)).toFixed(3));
    });
    setActive(n);
  };

  /* ---------- page scroll progress bar ---------- */
  var bar = $('[data-ae-progress]');
  var progress = function () {
    if (!bar) return;
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
  };

  var ticking = false;
  var onScroll = function () { showScroll(); progress(); };
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- headings that rise in word by word ---------- */
  var splits = $$('[data-ae-split]');
  splits.forEach(function (h) {
    var k = 0;
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span'), inner = document.createElement('span');
            w.className = 'ae-w'; inner.textContent = part; inner.style.setProperty('--w', k++); w.appendChild(inner); frag.appendChild(w);
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    };
    walk(h);
  });
  if (reduce || !IO) splits.forEach(function (h) { h.classList.add('is-split-in'); });
  else {
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-split-in'); sio.unobserve(e.target); } });
    }, { threshold: .4 });
    splits.forEach(function (h) { sio.observe(h); });
  }

  /* ---------- timeline line fills (and its comet starts) when it comes into view ---------- */
  var time = $('[data-ae-time]');
  if (time) {
    if (reduce || !IO) time.classList.add('is-on');
    else new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { time.classList.add('is-on'); o.disconnect(); } }, { threshold: .3 }).observe(time);
  }

  /* ---------- closing call to action: the glow follows the pointer ---------- */
  var cta = $('.ae-cta__box');
  if (cta && fine && !reduce) cta.addEventListener('pointermove', function (e) {
    var r = cta.getBoundingClientRect();
    cta.style.setProperty('--mx', (e.clientX - r.left) + 'px'); cta.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });

  /* ---------- reveals ---------- */
  var rv = $$('.ae-rv');
  if (reduce || !IO) rv.forEach(function (el) { el.classList.add('is-in'); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    rv.forEach(function (el) { io.observe(el); });
  }
})();
