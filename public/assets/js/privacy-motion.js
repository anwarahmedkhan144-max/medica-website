/* Privacy policy motion (privacy-policy.html): shield tilt, cookie-lifetime bars, chapter nav with reading
   progress, section cards with icons. Styles: privacy-motion.css */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var ICONS = {
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>',
    cookie: '<path d="M12 3a9 9 0 1 0 9 9 4 4 0 0 1-5-4 4 4 0 0 1-4-5z"/><circle cx="8.5" cy="11" r="1"/><circle cx="12" cy="16" r="1"/><circle cx="16" cy="14" r="1"/>',
    embed: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    send: '<path d="M21 3L3 10l7 3 3 7z"/><path d="M10 13l11-10"/>'
  };

  /* ---------- hero: shield tilt, section count and reading time ---------- */
  var cards = $$('.pv-card');
  var cnt = $('[data-pv-count]'); if (cnt) cnt.textContent = cards.length;
  var mins = $('[data-pv-mins]');
  if (mins) { var words = cards.reduce(function (s, c) { return s + c.textContent.trim().split(/\s+/).length; }, 0); mins.textContent = Math.max(1, Math.round(words / 220)) + ' min'; }
  var shield = $('[data-pv-shield]');
  if (shield && fine && !reduce) {
    var svg = $('.pv-shield__svg', shield);
    shield.parentNode.addEventListener('pointermove', function (e) {
      var r = shield.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      svg.style.setProperty('--ry', (x * 16).toFixed(2) + 'deg'); svg.style.setProperty('--rx', (-y * 16).toFixed(2) + 'deg');
    });
    shield.parentNode.addEventListener('pointerleave', function () { svg.style.setProperty('--ry', '0deg'); svg.style.setProperty('--rx', '0deg'); });
  }

  /* ---------- cookie-lifetime bars ---------- */
  var life = $('[data-pv-life]');
  if (life) $$('li', life).forEach(function (li, k) { li.style.setProperty('--k', k); });

  /* ---------- section cards: icon + number, and the chapter nav ---------- */
  var list = $('[data-pv-links]');
  cards.forEach(function (c, i) {
    var ico = document.createElement('span');
    ico.className = 'pv-card__ico'; ico.setAttribute('aria-hidden', 'true');
    ico.innerHTML = '<svg viewBox="0 0 24 24">' + (ICONS[c.dataset.pvIco] || ICONS.shield) + '</svg>';
    var n = document.createElement('span');
    n.className = 'pv-card__n'; n.setAttribute('aria-hidden', 'true'); n.textContent = pad(i + 1);
    c.insertBefore(n, c.firstChild); c.insertBefore(ico, c.firstChild);
    if (list) list.insertAdjacentHTML('beforeend', '<li><a href="#' + c.id + '"><span>' + pad(i + 1) + '</span>' + $('h2', c).textContent + '</a></li>');
  });
  var links = list ? $$('a', list) : [];

  /* scroll-in */
  var watch = cards.slice(); if (life) watch.push(life);
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
    watch.forEach(function (el) { io.observe(el); });
  } else watch.forEach(function (el) { el.classList.add('is-in'); });

  /* active section + reading progress ring */
  var ring = $('[data-pv-ring]'), pct = $('[data-pv-pct]'), host = $('[data-pv-sections]');
  var cur = -1, busy = false;
  var update = function () {
    busy = false;
    if (!host) return;
    var line = innerHeight * .35, i = -1;
    cards.forEach(function (c, k) { if (c.getBoundingClientRect().top <= line) i = k; });
    if (i !== cur) {
      cur = i;
      cards.forEach(function (c, k) { c.classList.toggle('is-on', k === i); });
      links.forEach(function (a, k) { a.classList.toggle('is-on', k === i); a.classList.toggle('is-read', k < i); if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    var r = host.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, (innerHeight * .35 - r.top) / Math.max(1, r.height - innerHeight * .4)));
    if (ring) ring.style.strokeDashoffset = String(100 - p * 100);
    if (pct) pct.textContent = Math.round(p * 100) + '% read';
  };
  addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update);
  addEventListener('load', update);
  update();

  /* a hash link to a card: make sure it is visible straight away */
  var showHash = function () {
    var t = location.hash && document.getElementById(location.hash.slice(1));
    if (t && t.classList.contains('pv-card')) t.classList.add('is-in');
  };
  showHash(); addEventListener('hashchange', showHash);
  links.forEach(function (a) { a.addEventListener('click', function () { var t = document.getElementById(a.getAttribute('href').slice(1)); if (t) t.classList.add('is-in'); }); });
})();

/* closing panel: soft light follows the pointer */
(function () {
  var end = document.querySelector('[data-pv-end]');
  if (!end || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  end.addEventListener('pointermove', function (e) {
    var r = end.getBoundingClientRect();
    end.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    end.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
})();
