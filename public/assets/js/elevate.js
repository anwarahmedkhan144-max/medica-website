/* "Elevate" layer (pages with body.pg-elevate, e.g. hip-surgery-alternative): extra hover and scroll effects on top of the
   modern condition-page theme. Styles: assets/css/elevate.css.
   - reading-progress bar at the top of the page
   - cards: a soft glow follows the pointer (a .ev-spot layer added to each card; --mx / --my in px)
   - bento cards and photos: gentle 3D tilt towards the pointer (max ~5deg), back to flat on leave
   Mouse / trackpad only for the hover effects; nothing at all with prefers-reduced-motion except the progress bar. */
// runs after the page has loaded, so the blocks site.js draws (articles, insurers, PRP …) are there to enhance
function evInit() {
  if (!document.body.classList.contains('pg-elevate')) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // reading progress
  var bar = document.createElement('div');
  bar.className = 'ev-progress'; bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  var ticking = false;
  function prog() {
    ticking = false;
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0).toFixed(4) + ')';
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(prog); } }, { passive: true });
  addEventListener('resize', prog, { passive: true });
  prog();

  if (reduce || !fine) return;

  // pointer glow on cards
  var CARDS = '.cd-part, .cd-problem, .cd-option, .cd-bx, .acc__item, .cd-recovery__step, .cd-recovery__stat, .cd-rice__item, ' +
              '.art-card, .article-card, .cd-insure__logos li, .cd-evidence__card, .cd-cmp, .cd-candidate .form, [data-articles] > *';
  document.querySelectorAll(CARDS).forEach(function (el) {
    if (el.querySelector(':scope > .ev-spot')) return;
    var s = document.createElement('span'); s.className = 'ev-spot'; s.setAttribute('aria-hidden', 'true');
    el.classList.add('ev-card'); el.appendChild(s);
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
    });
  });

  // 3D tilt (bento cards + photo frames). Uses the separate CSS `rotate` property (an axis + angle in --ev-rot), so it
  // never fights the element's own `transform` (scroll reveal, hover lift); the parent gets a perspective for depth
  var TILT = '.cd-bx, .cd-story__media .img-reveal, .cd-optvisual, .cd-figure';
  document.querySelectorAll(TILT).forEach(function (el) {
    el.classList.add('ev-tilt');
    if (el.parentElement && !el.parentElement.style.perspective) el.parentElement.style.perspective = '1400px';
    var raf = 0, rx = 0, ry = 0;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      rx = ((e.clientY - r.top) / r.height - .5) * -2;   // degrees, tilt top/bottom towards the pointer
      ry = ((e.clientX - r.left) / r.width - .5) * 2;    // degrees, tilt left/right
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0;
        var a = Math.sqrt(rx * rx + ry * ry) * 2.2;      // up to ~3deg
        el.style.setProperty('--ev-rot', a < .01 ? '0 0 1 0deg' : rx.toFixed(3) + ' ' + ry.toFixed(3) + ' 0 ' + a.toFixed(2) + 'deg');
      });
    });
    el.addEventListener('pointerleave', function () { el.style.setProperty('--ev-rot', '0 0 1 0deg'); });
  });
}
if (document.readyState === 'complete') evInit(); else addEventListener('load', evInit);
