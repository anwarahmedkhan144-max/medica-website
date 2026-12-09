/* Treatments page motion (treatments.html). Builds the hero ticker, the conditions-by-area stage,
   the therapy cards and the sports recovery strip from window.MEDICA. Styles: treatments-motion.css */
(function () {
  'use strict';
  var M = window.MEDICA || {};
  var areas = M.areas || [], therapies = M.therapies || [];
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  /* ---------- hero: counters, area orbit, same-day card, conditions ticker ---------- */
  var total = areas.reduce(function (s, a) { return s + a.conditions.length; }, 0);
  $$('[data-tr-count]').forEach(function (el) {
    var to = el.dataset.trCount === '30' && total ? total : +el.dataset.trCount;
    if (reduce) { el.textContent = to; return; }
    el.textContent = '0';
    var t0 = null;
    setTimeout(function () {
      requestAnimationFrame(function step(t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / 1600);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      });
    }, 900);
  });

  /* hero orbit: the seven areas sit round a living cell; a beam picks one at a time, hover or focus takes over */
  var orbit = $('[data-tr-orbit]');
  if (orbit && areas.length) {
    var nodesEl = $('[data-tr-nodes]', orbit), beam = $('[data-tr-beam]', orbit), beamG = $('[data-tr-beam-g]', orbit);
    var oname = $('[data-tr-oname]', orbit), ocount = $('[data-tr-ocount]', orbit), core = $('.tr-orbit__core', orbit);
    var R = 44, pts = [];
    nodesEl.innerHTML = areas.map(function (a, i) {
      var ang = -Math.PI / 2 + i / areas.length * Math.PI * 2, x = 50 + Math.cos(ang) * R, y = 50 + Math.sin(ang) * R;
      pts.push([x, y]);
      return '<a class="tr-node" href="#' + esc(a.key) + '" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%;--k:' + i + '"><i></i><span>' + esc(a.name) + '</span></a>';
    }).join('');
    var nodes = $$('.tr-node', nodesEl), on = -1, hold = false, timer = null;
    var pick = function (i) {
      if (i === on) return;
      on = i;
      nodes.forEach(function (n, k) { n.classList.toggle('is-on', k === i); });
      var p = pts[i];
      beam.setAttribute('x2', p[0]); beam.setAttribute('y2', p[1]); beamG.setAttribute('x2', p[0]); beamG.setAttribute('y2', p[1]);
      var svg = beam.ownerSVGElement;
      svg.classList.remove('is-fire'); void svg.getBoundingClientRect(); svg.classList.add('is-fire');
      var a = areas[i], n = a.conditions.length, read = oname.parentNode;
      read.classList.remove('is-swap'); void read.offsetWidth; read.classList.add('is-swap');
      oname.textContent = a.name; ocount.textContent = n + (n === 1 ? ' condition we treat' : ' conditions we treat');
    };
    pick(0);
    var tick = function () { if (!hold) pick((on + 1) % nodes.length); };
    if (!reduce) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { clearInterval(timer); if (e.isIntersecting) timer = setInterval(tick, 2400); });
      }).observe(orbit);
    }
    nodes.forEach(function (n, k) {
      var go = function () { hold = true; pick(k); };
      n.addEventListener('pointerenter', go); n.addEventListener('focus', go);
      n.addEventListener('pointerleave', function () { hold = false; }); n.addEventListener('blur', function () { hold = false; });
    });
    if (fine && !reduce) {
      orbit.parentNode.addEventListener('pointermove', function (e) {
        var r = orbit.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        core.style.setProperty('--ry', (x * 16).toFixed(2) + 'deg'); core.style.setProperty('--rx', (-y * 16).toFixed(2) + 'deg');
      });
      orbit.parentNode.addEventListener('pointerleave', function () { core.style.setProperty('--ry', '0deg'); core.style.setProperty('--rx', '0deg'); });
    }
  }

  /* same-day card: steps light up in turn along a progress bar, then it starts again */
  var day = $('[data-tr-day]');
  if (day) {
    var steps = $$('li', day), dbar = $('[data-tr-daybar]', day), ds = -1, dtimer = null;
    var stepTo = function (i) {
      ds = i;
      steps.forEach(function (s, k) { s.classList.toggle('is-done', k < i); s.classList.toggle('is-on', k === i); });
      dbar.style.width = ((i + 1) / steps.length * 100) + '%';
    };
    if (reduce) stepTo(steps.length - 1);
    else {
      stepTo(0);
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { clearInterval(dtimer); if (e.isIntersecting) dtimer = setInterval(function () { stepTo(ds >= steps.length - 1 ? 0 : ds + 1); }, 1800); });
      }).observe(day);
    }
  }

  var ticker = $('[data-tr-ticker]');
  if (ticker && areas.length) {
    var items = [];
    areas.forEach(function (a) {
      a.conditions.forEach(function (c) {
        items.push('<a href="' + (c[2] || '#' + a.key) + '"><small>' + esc(a.name) + '</small>' + esc(c[0]) + '</a>');
      });
    });
    var row = items.join('');
    // the second copy is only there so the loop is seamless; keep it out of the tab order and screen readers
    ticker.innerHTML = '<div class="tr-ticker__track"><div style="display:flex">' + row + '</div><div style="display:flex" aria-hidden="true">' + row.replace(/<a /g, '<a tabindex="-1" ') + '</div></div>';
  }

  /* ---------- conditions by area: sticky stage + pill nav ---------- */
  var host = $('[data-tr-areas]'), nav = $('[data-tr-anav]');
  if (host && areas.length) {
    var n = areas.length;
    nav.innerHTML = areas.map(function (a, i) { return '<a href="#' + a.key + '" data-i="' + i + '"><small>' + pad(i + 1) + '</small>' + esc(a.name) + '</a>'; }).join('');
    host.innerHTML =
      '<div class="tr-stage" aria-hidden="true">' +
        areas.map(function (a, i) { return '<img src="' + a.img + '" alt="" loading="' + (i ? 'lazy' : 'eager') + '" decoding="async" width="900" height="1118">'; }).join('') +
        '<span class="tr-stage__corner tr-stage__corner--tl"></span><span class="tr-stage__corner tr-stage__corner--tr"></span>' +
        '<div class="tr-stage__bars">' + areas.map(function () { return '<i></i>'; }).join('') + '</div>' +
        '<div class="tr-stage__info"><span class="tr-stage__num" data-tr-num>01<small>/ ' + pad(n) + '</small></span><span class="tr-stage__name"><small data-tr-cnt></small><b data-tr-name></b></span></div>' +
      '</div>' +
      '<div class="tr-blocks">' + areas.map(function (a, i) {
        return '<article class="tr-block" id="' + a.key + '" data-i="' + i + '">' +
          '<div class="tr-block__img"><img src="' + a.img + '" alt="' + esc(a.name) + ' treatment" loading="lazy" decoding="async" width="900" height="1118"><b>' + esc(a.name) + '</b></div>' +
          '<div class="tr-block__top"><span>' + pad(i + 1) + '</span><small>' + a.conditions.length + ' conditions</small></div>' +
          '<h3>' + esc(a.name) + '</h3><p>' + esc(a.blurb) + '</p>' +
          '<ul class="tr-conds">' + a.conditions.map(function (c, k) {
            var inner = '<span class="tr-cond__n">' + pad(k + 1) + '</span><span><b>' + esc(c[0]) + '</b><span>' + esc(c[1]) + '</span></span><span class="tr-cond__go">' + ARROW + '</span>';
            var href = c[2] || 'book-appointment.html?area=' + encodeURIComponent(a.name);
            return '<li><a class="tr-cond" href="' + href + '"' + (c[2] ? '' : ' aria-label="' + esc(c[0]) + ': book a ' + esc(a.name.toLowerCase()) + ' assessment"') + '>' + inner + '</a></li>';
          }).join('') + '</ul>' +
          '<a class="tr-btn tr-btn--ink" href="book-appointment.html?area=' + encodeURIComponent(a.name) + '">Book a ' + esc(a.name.toLowerCase()) + ' assessment' + ARROW + '</a>' +
        '</article>';
      }).join('') + '</div>';

    var imgs = $$('.tr-stage img', host), bars = $$('.tr-stage__bars i', host), blocks = $$('.tr-block', host), pills = $$('a', nav);
    var num = $('[data-tr-num]', host), nm = $('[data-tr-name]', host), cnt = $('[data-tr-cnt]', host);
    var cur = -1;
    var setArea = function (i) {
      if (i === cur) return;
      var prev = cur; cur = i;
      imgs.forEach(function (im, k) { im.classList.toggle('is-on', k === i); im.classList.toggle('is-out', k === prev); });
      bars.forEach(function (b, k) { b.classList.toggle('is-on', k === i); b.classList.toggle('is-done', k < i); });
      blocks.forEach(function (b, k) { b.classList.toggle('is-on', k === i); });
      pills.forEach(function (p, k) { p.classList.toggle('is-on', k === i); if (k === i) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); });
      num.innerHTML = pad(i + 1) + '<small>/ ' + pad(n) + '</small>';
      nm.textContent = areas[i].name;
      cnt.textContent = areas[i].conditions.length + ' conditions';
      // keep the active pill visible when the nav scrolls sideways on narrow screens
      var p = pills[i];
      if (p && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: p.offsetLeft - nav.clientWidth / 2 + p.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
    };
    setArea(0);
    // the active block is the one crossing a line 40% down the viewport
    var pick = function () {
      var line = innerHeight * .4, best = 0;
      blocks.forEach(function (b, k) { if (b.getBoundingClientRect().top <= line) best = k; });
      setArea(best);
    };
    var ticking = false;
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; pick(); }); } }, { passive: true });
    addEventListener('resize', pick);
  }

  /* ---------- therapies ---------- */
  var LOCAL = {
    'Platelet-rich plasma (PRP)': 'platelet-rich-plasma-prp.html',
    'Back pain treatment': 'back-pain-treatment.html',
    'Sports injury treatment': 'sports-injury-treatment.html',
    'Joint preservation': 'joint-preservation-treatment.html',
    'Physiotherapy': 'physiotherapy.html'
  };
  var ICON = {
    'Back pain treatment': '<path d="M12 3v18"/><path d="M8 6h8M7 10h10M8 14h8M9 18h6"/>',
    'Sports injury treatment': '<circle cx="12" cy="12" r="9"/><path d="M12 3a14 14 0 0 1 0 18M3 12h18M5.6 5.6c3.5 2.5 9.3 2.5 12.8 0M5.6 18.4c3.5-2.5 9.3-2.5 12.8 0"/>',
    'Joint preservation': '<path d="M12 3l7 3v6c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
    'Physiotherapy': '<circle cx="12" cy="5" r="2"/><path d="M12 7v6l-4 7M12 13l4 7M7 10h10"/>',
    'Aesthetics': '<path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/><path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>'
  };
  var linkOf = function (t) { return LOCAL[t.name] || t.href || 'approach.html'; };
  var ext = function (h) { return /^https?:/.test(h) ? ' target="_blank" rel="noopener"' : ''; };

  var core = $('[data-tr-core]'), more = $('[data-tr-more]');
  if (core && therapies.length) {
    var art1 = '<div class="tr-art" aria-hidden="true"><span class="tr-art__ring"></span><span class="tr-art__ring"></span><span class="tr-art__core"></span>' +
      [0, 1, 2, 3, 4, 5, 6].map(function (k) { return '<i class="tr-art__cell" style="--k:' + k + ';--a:' + (k * 51) + 'deg"></i>'; }).join('') + '</div>';
    var art2 = '<div class="tr-tube-wrap" aria-hidden="true"><div class="tr-tube"><i></i><i></i><i></i>' + [0, 1, 2, 3, 4].map(function (k) { return '<b style="--k:' + k + '"></b>'; }).join('') +
      '</div><small>Plasma</small><small>Platelets</small><small>Red cells</small></div>';
    core.innerHTML = therapies.slice(0, 2).map(function (t, i) {
      var h = linkOf(t);
      return '<a class="tr-big tr-rv" style="--d:' + (i * .12) + 's" href="' + h + '"' + ext(h) + '><div><span class="tr-big__tag">' + esc(t.tag) + '</span><h3>' + esc(t.name) + '</h3><p>' + esc(t.text) + '</p><span class="tr-big__go">Learn more' + ARROW + '</span></div>' + (i ? art2 : art1) + '</a>';
    }).join('');
    more.innerHTML = therapies.slice(2).map(function (t, i) {
      var h = linkOf(t);
      return '<a class="tr-card tr-rv" style="--d:' + (i * .07) + 's" href="' + h + '"' + ext(h) + (t.name === 'Joint preservation' ? ' id="joint"' : '') + '>' +
        '<span class="tr-card__ico"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[t.name] || ICON['Joint preservation']) + '</svg></span>' +
        '<small>' + esc(t.tag) + '</small><b>' + esc(t.name) + '</b><p>' + esc(t.text) + '</p><span class="tr-card__go">Learn more' + ARROW + '</span></a>';
    }).join('');

    if (fine && !reduce) {
      $$('.tr-big', core).forEach(function (c) {
        c.addEventListener('pointermove', function (e) {
          var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          c.style.setProperty('--mx', (x * 100) + '%'); c.style.setProperty('--my', (y * 100) + '%');
          c.style.setProperty('--ry', ((x - .5) * 6).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 6).toFixed(2) + 'deg');
        });
        c.addEventListener('pointerleave', function () { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
      });
    }
  }

  /* ---------- scroll-in for script-made cards and the sports recovery strip ---------- */
  var watch = $$('.tr-rv').concat($$('[data-tr-back]'));
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: .2, rootMargin: '0px 0px -8% 0px' });
    watch.forEach(function (el) { io.observe(el); });
  } else watch.forEach(function (el) { el.classList.add('is-in'); });

  /* ---------- sports photo parallax ---------- */
  var sport = $('[data-tr-sport]');
  if (sport && !reduce) {
    var img = $('.tr-sport__img', sport), busy = false;
    var par = function () {
      busy = false;
      var r = sport.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      var p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      img.style.setProperty('--py', (p * -24).toFixed(1) + 'px');
    };
    addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(par); } }, { passive: true });
    par();
  }

  /* ---------- deep links: #joint flashes its card; area hashes are real ids already ---------- */
  var flash = function () {
    if (location.hash !== '#joint') return;
    var c = document.getElementById('joint');
    if (!c) return;
    c.classList.add('is-in');
    setTimeout(function () { c.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); c.classList.add('is-flash'); }, 300);
    setTimeout(function () { c.classList.remove('is-flash'); }, 2600);
  };
  // the area blocks and cards are created after the browser has tried to jump to the hash, so jump again now
  if (location.hash && location.hash.length > 1) {
    var target = document.getElementById(location.hash.slice(1));
    if (target && location.hash !== '#joint') setTimeout(function () { target.scrollIntoView({ block: 'start' }); }, 60);
    flash();
  }
  addEventListener('hashchange', flash);
})();
