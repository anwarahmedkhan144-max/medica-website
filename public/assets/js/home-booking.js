/* Homepage booking section (#candidate on index.html): next-available chip, scroll reveals for the
   left-hand cards, and a soft light that follows the pointer over the booking card. Styles: home-booking.css */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* next available day: the booking calendar opens from tomorrow, Monday to Saturday (same rule as site.js booking()) */
  var next = $('[data-hb-next]');
  if (next) {
    var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 1);
    if (d.getDay() === 0) d.setDate(d.getDate() + 1);
    $('[data-hb-next-day]', next).textContent = d.toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'long' });
    next.hidden = false;
  }

  /* step labels arrive from site.js as "1 · Date"; the number now sits in the dot, so keep just the word */
  $$('#candidate .form__steps li span').forEach(function (s) { s.textContent = s.textContent.replace(/^\s*·\s*/, ''); });

  var rv = $$('.hb-rv');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach(function (el) { el.classList.add('is-in'); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { threshold: .15 });
    rv.forEach(function (el) { io.observe(el); });
  }

  var card = $('[data-hb-card]');
  if (card && fine && !reduce) {
    card.addEventListener('pointermove', function (e) {
      var form = $('.form', card); if (!form) return;
      var r = form.getBoundingClientRect();
      form.style.setProperty('--mx', (e.clientX - r.left) + 'px'); form.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  }
})();
