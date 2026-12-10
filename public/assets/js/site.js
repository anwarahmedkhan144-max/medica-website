/* YouTube embeds: switch off the auto-generated subtitles. The embed URL asks for no captions (cc_load_policy=0) and, because
   some viewers have captions on by default, the captions module is also unloaded through the player API once it has started.
   Visitors can still turn subtitles on with the CC button. */
window.mscNoCaptions = function (f) {
  if (!f) return;
  var send = function () { try { ["captions", "cc"].forEach(function (m) { f.contentWindow.postMessage(JSON.stringify({ event: "command", func: "unloadModule", args: [m] }), "*"); }); } catch (e) {} };
  f.addEventListener("load", function () { [400, 1200, 2500, 4500, 8000].forEach(function (t) { setTimeout(send, t); }); });
};
/* Medica Stem Cells — site behaviour, chrome and motion */
(() => {
  const M = window.MEDICA;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const page = document.body.dataset.page || '';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const ICON = {
    arrow: '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    phone: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
  };
  window.MEDICA_ICON = ICON;
  const tel = (p) => 'tel:' + p.replace(/\(0\)/g, '').replace(/[^+\d]/g, '');

  /* ---------------- Chrome: header, mobile menu, footer ---------------- */
  function chrome() {
    const header = $('[data-site-header]');
    if (header) {
      header.className = 'site-header';
      header.innerHTML = `
        <div class="site-header__bar">
          <a class="brand" href="index.html" aria-label="Medica Stem Cells — home"><img src="assets/img/logo-original.png" alt="Medica Stem Cells" width="469" height="127"></a>
          <nav class="main-nav" aria-label="Primary">
            ${M.nav.map(n => `<a href="${n.href}" ${n.key === page ? 'aria-current="page"' : ''}>${n.label}</a>`).join('')}
          </nav>
          <div class="header-cta">
            <a class="header-phone" href="tel:${M.phone.ieHref}"><span>${M.hours}</span>${M.phone.ie}</a>
            <a class="btn btn--plasma btn--sm" href="book-appointment.html">Book consultation ${ICON.arrow}</a>
            <button class="burger" aria-label="Menu" aria-expanded="false"><i></i><i></i></button>
          </div>
        </div>`;
      const menu = document.createElement('div');
      menu.className = 'mobile-menu';
      menu.innerHTML = `
        <nav aria-label="Mobile">
          ${[{ label: 'Home', href: 'index.html' }, ...M.nav].map((n, i) => `<a href="${n.href}" style="--i:${i}">${n.label}<small>0${i + 1}</small></a>`).join('')}
        </nav>
        <div class="mobile-menu__foot">
          <a class="btn btn--plasma btn--block" href="book-appointment.html">Book a consultation ${ICON.arrow}</a>
          <a class="btn btn--ghost btn--block" href="tel:${M.phone.ieHref}">${ICON.phone} ${M.phone.ie}</a>
          <p class="small">${M.hours} · No GP referral needed</p>
        </div>`;
      document.body.appendChild(menu);
      const burger = $('.burger', header);
      burger.addEventListener('click', () => {
        const open = document.documentElement.classList.toggle('menu-open');
        burger.setAttribute('aria-expanded', open);
        document.body.style.overflow = open ? 'hidden' : '';
      });

      let last = 0;
      // pages with the scroll banner (knee pages, [data-msc-knee]): on phones / tablets the header stays transparent over
      // the whole banner and only turns white once the banner has scrolled away underneath it
      // (a dark intro band straight after the banner counts as part of it)
      let banner = document.querySelector('[data-msc-knee]');
      const small = matchMedia('(max-width: 1000px)');
      if (banner && banner.nextElementSibling && banner.nextElementSibling.classList.contains('cd-introband')) banner = banner.nextElementSibling;
      const onScroll = () => {
        const y = scrollY;
        const solid = banner && small.matches ? banner.getBoundingClientRect().bottom <= header.offsetHeight + 1 : y > 40;
        header.classList.toggle('is-solid', solid);
        // still over the dark banner but scrolled: a navy frosted bar, so the banner's text doesn't show through the clear header
        header.classList.toggle('is-glass', !!banner && small.matches && !solid && y > 8);
        last = y;
        const sticky = $('.sticky-cta');
        if (sticky) sticky.classList.toggle('is-on', y > 500);
      };
      addEventListener('scroll', onScroll, { passive: true });
      addEventListener('resize', onScroll, { passive: true });
      onScroll();
    }

    const footer = $('[data-site-footer]');
    if (footer) {
      footer.className = 'site-footer';
      footer.innerHTML = `
        <div class="container">
          <div class="footer-top">
            <div class="footer-brand">
              <img src="assets/img/logo-original.png" alt="Medica Stem Cells" width="469" height="127">
              <p>Non-surgical treatment options for selected joint, musculoskeletal and pain conditions, delivered by registered doctors across Ireland, the UK and worldwide.</p>
              <div class="socials">
                <a href="https://medicastemcells.com" aria-label="Facebook"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 9V7c0-1 .3-1.6 1.7-1.6H17V2.2C16.7 2.1 15.7 2 14.600 2 12 2 10.400 3.500 10.400 6.400V9H8v3.500h2.400V22H14v-9.500h2.700L17 9z"/></svg></a>
                <a href="https://medicastemcells.com" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.500" cy="6.500" r="1" fill="currentColor" stroke="none"/></svg></a>
                <a href="https://medicastemcells.com" aria-label="YouTube"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 8.200a3 3 0 0 0-2.100-2.100C18 5.600 12 5.600 12 5.600s-6 0-7.900.500A3 3 0 0 0 2 8.200 31 31 0 0 0 1.500 12 31 31 0 0 0 2 15.800a3 3 0 0 0 2.100 2.100c1.900.500 7.900.500 7.900.500s6 0 7.900-.500a3 3 0 0 0 2.100-2.100A31 31 0 0 0 22.500 12 31 31 0 0 0 22 8.200zM10 15V9l5.200 3z"/></svg></a>
                <a href="https://medicastemcells.com" aria-label="LinkedIn"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.500 3.500a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM3 9h3v12H3zM9 9h2.900v1.700h.1c.400-.800 1.500-1.900 3.300-1.900 3.500 0 4.200 2.300 4.200 5.300V21h-3v-6.100c0-1.500 0-3.300-2-3.300s-2.300 1.600-2.300 3.200V21H9z"/></svg></a>
              </div>
            </div>
            <div>
              <h4>Explore</h4>
              <ul>${M.nav.map(n => `<li><a href="${n.href}">${n.label}</a></li>`).join('')}<li><a href="book-appointment.html">Book a consultation</a></li></ul>
            </div>
            <div>
              <h4>Treatments</h4>
              <ul>${M.areas.map(a => `<li><a href="treatments.html#${a.key}">${a.name}</a></li>`).join('')}</ul>
            </div>
            <div class="footer-phones">
              <h4>Talk to us</h4>
              <small>Ireland</small><a href="tel:${M.phone.ieHref}">${M.phone.ie}</a>
              <small>United Kingdom</small><a href="tel:${M.phone.ukHref}">${M.phone.uk}</a>
              <small>Email</small><a href="mailto:${M.email}" style="font-size:1.05rem">${M.email}</a>
            </div>
          </div>
          <div class="footer-word" aria-hidden="true">Move freely again.</div>
          <div class="footer-bottom">
            <p>Treatment availability depends on location and clinical suitability. Individual results vary and cannot be guaranteed. The information on this site does not replace a medical consultation.</p>
            <div class="footer-bottom__end">
              <p>© ${new Date().getFullYear()} Medica Stem Cells · <a href="legal-statement.html">Legal</a> · <a href="privacy-policy.html">Privacy</a> · <a href="booking-cancellation-refund-policy.html">Cancellation policy</a></p>
              <a class="to-top" href="#top" data-to-top>Back to top <i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></i></a>
            </div>
          </div>
        </div>`;
      // "Move freely again." always fits the container on one line
      const word = $('.footer-word', footer);
      const fitWord = () => {
        word.style.fontSize = '';
        const room = word.clientWidth, need = word.scrollWidth;
        if (need > room) word.style.fontSize = (parseFloat(getComputedStyle(word).fontSize) * room / need * 0.98) + 'px';
      };
      fitWord();
      addEventListener('resize', fitWord);
      if (document.fonts) document.fonts.ready.then(fitWord);
      // light sweep across the line when it scrolls into view
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { word.classList.add('is-in'); io.disconnect(); } }), { threshold: .4 });
        io.observe(word);
      } else word.classList.add('is-in');
      $('[data-to-top]', footer).addEventListener('click', e => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
      const sticky = document.createElement('div');
      sticky.className = 'sticky-cta';
      sticky.innerHTML = `<a class="btn btn--ghost on-dark" style="color:#fff;border-color:rgba(255,255,255,.3)" href="tel:${M.phone.ieHref}">${ICON.phone} Call</a><a class="btn btn--plasma" href="book-appointment.html">Book consultation</a>`;
      if (page !== 'book') document.body.appendChild(sticky);
    }
  }

  /* ---------------- Renderers ---------------- */
  function marquee() {
    $$('[data-marquee]').forEach(el => {
      const cities = [...new Set(M.clinics.map(c => c.city))];
      const group = `<div class="marquee__group">${cities.map(c => `<span>${c}</span>`).join('')}</div>`;
      el.innerHTML = `<div class="marquee__track">${group}${group}</div>`;
    });
  }

  function bodymap() {
    $$('[data-bodymap]').forEach(root => {
      const n = M.areas.length;
      const points = (a) => a.key === 'back' ? [[a.x, a.y]] : [[a.x, a.y], [100 - a.x, a.y]];
      root.innerHTML = `
        <div class="section-head">
          <div class="reveal"><span class="eyebrow">Conditions we treat</span><h2 class="h2">Where does <em>it hurt?</em></h2></div>
          <p class="lead reveal" style="--d:.1s">Choose an area of the body to see the conditions our doctors assess and treat without surgery.</p>
        </div>
        <div class="explorer reveal">
          <svg class="explorer__lead" aria-hidden="true"><path pathLength="1"/><circle r="3.5"/></svg>
          <div class="explorer__index" role="tablist" aria-label="Body areas">
            ${M.areas.map((a, i) => `<button class="explorer__item" role="tab" data-area="${a.key}"><i>0${i + 1}</i><b>${a.name}</b></button>`).join('')}
          </div>
          <div class="explorer__figure">
            <div class="explorer__ring"></div>
            <div class="explorer__body">
              <img src="assets/img/body-figure.webp" alt="Illustration of the human body with treatable joints marked" loading="lazy" width="1400" height="1867">
              ${M.areas.map(a => points(a).map((p, k) => `<button class="hotspot" data-area="${a.key}" style="left:${p[0]}%;top:${p[1]}%" aria-label="${a.name}"${k ? ' tabindex="-1"' : ''}></button>`).join('')).join('')}
            </div>
            <span class="explorer__hint">Select a joint</span>
          </div>
          <div class="explorer__detail">
            ${M.areas.map((a, i) => `
              <article class="explorer__panel" role="tabpanel" data-panel="${a.key}">
                <span class="explorer__meta" style="--k:0">0${i + 1} / 0${n} &nbsp;·&nbsp; ${a.conditions.length} conditions</span>
                <h3 class="h3" style="--k:1">${a.name}</h3>
                <p style="--k:2">${a.blurb}</p>
                <ul class="explorer__conds" style="--k:3">${a.conditions.map(c => `<li>${c[2] ? `<a href="${c[2]}">${c[0]}</a>` : c[0]}</li>`).join('')}</ul>
                <div class="explorer__cta" style="--k:4"><a class="btn btn--plasma btn--sm" href="treatments.html#${a.key}">Explore ${a.name.toLowerCase()} treatment ${ICON.arrow}</a><a class="link" href="book-appointment.html?area=${encodeURIComponent(a.name)}">Book an assessment</a></div>
              </article>`).join('')}
          </div>
        </div>`;
      const explorer = $('.explorer', root), index = $('.explorer__index', root), lead = $('.explorer__lead', root);
      let current = null, tour = null, toured = false, intent = null;
      // position inside the explorer, from layout offsets (unaffected by the reveal / panel transforms)
      const pos = (el) => { let x = 0, y = 0; while (el && el !== explorer) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return [x, y]; };
      const drawLead = () => {
        if (!current || getComputedStyle(lead).display === 'none') return;
        // start from the joint nearest the text, run level, then turn up to the heading with rounded corners
        const spot = $$(`.hotspot[data-area="${current}"]`, root).reduce((a, b) => (b.offsetLeft > a.offsetLeft ? b : a));
        const title = $(`[data-panel="${current}"] h3`, root);
        const [sx, sy] = pos(spot), [tx, ty] = pos(title);
        const x1 = sx + spot.offsetWidth / 2 + 12, y1 = sy + spot.offsetHeight / 2, x2 = tx - 18, y2 = ty + title.offsetHeight / 2;
        const xm = x2 - 30, dir = y2 < y1 ? -1 : 1, r = Math.min(12, Math.abs(y2 - y1) / 2);
        $('path', lead).setAttribute('d', `M${x1} ${y1} H${xm - r} Q${xm} ${y1} ${xm} ${y1 + dir * r} V${y2 - dir * r} Q${xm} ${y2} ${xm + r} ${y2} H${x2}`);
        $('circle', lead).setAttribute('cx', x2); $('circle', lead).setAttribute('cy', y2);
      };
      const select = (key) => {
        if (key === current) return;
        current = key;
        $$('[data-area]', root).forEach(b => { const on = b.dataset.area === key; b.classList.toggle('is-active', on); if (b.getAttribute('role') === 'tab') b.setAttribute('aria-selected', on); });
        $$('[data-panel]', root).forEach(p => p.classList.toggle('is-active', p.dataset.panel === key));
        lead.classList.remove('is-on'); drawLead(); void lead.getBoundingClientRect(); lead.classList.add('is-on');
        if (index.scrollWidth > index.clientWidth) { const it = $(`.explorer__item[data-area="${key}"]`, index); index.scrollTo({ left: it.offsetLeft - (index.clientWidth - it.offsetWidth) / 2, behavior: 'smooth' }); }
      };
      const stopTour = () => { toured = true; clearInterval(tour); };
      root.addEventListener('click', e => { const b = e.target.closest('[data-area]'); if (b) { stopTour(); select(b.dataset.area); } });
      // hover selects after a short pause, so sweeping the mouse across the list does not flicker
      root.addEventListener('pointerover', e => {
        if (e.pointerType !== 'mouse') return;
        const b = e.target.closest('[data-area]'); if (!b) return;
        clearTimeout(intent); intent = setTimeout(() => select(b.dataset.area), 110);
      });
      root.addEventListener('pointerout', () => clearTimeout(intent));
      explorer.addEventListener('pointerenter', stopTour);
      explorer.addEventListener('focusin', stopTour);
      select('knee');
      if ('ResizeObserver' in window) new ResizeObserver(drawLead).observe(explorer);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawLead);
      if (!reduced) new IntersectionObserver(([en]) => {
        clearInterval(tour);
        if (en.isIntersecting && !toured) tour = setInterval(() => { const i = M.areas.findIndex(x => x.key === current); select(M.areas[(i + 1) % n].key); }, 4600);
      }, { threshold: .45 }).observe(explorer);
    });
  }

  function prp() {
    const steps = [
      ['Draw', 'A small sample of your own blood — or cells from fat tissue or bone marrow — is taken under local anaesthetic.', 'Your own biology'],
      ['Spin', 'The sample is spun in a centrifuge so its components separate by density.', 'Separated in minutes'],
      ['Concentrate', 'Platelets and their growth factors are concentrated to five to ten times the level found in untreated blood.', '5–10× platelets'],
      ['Inject', 'The concentrate is injected precisely into the painful joint, tendon or ligament to support the body\'s natural healing response.', 'Precisely placed']
    ];
    // data-prp="knee": knee-specific text + a knee joint in the final scene (knee-surgery-alternative.html)
    const KNEE = {
      title: 'Your own biology, <em>delivered to the knee.</em>',
      lead: 'For knee pain, healing material from your own body is concentrated and placed inside the knee joint. No donor cells, no general anaesthetic, no hospital stay. Most people go home the same day.',
      inject: ['Inject', 'The concentrate is injected precisely into the knee joint, where worn cartilage, a torn meniscus or strained ligaments are causing pain, aiming to support the body\'s natural healing response.', 'Into the knee joint']
    };
    $$('[data-prp]').forEach(root => {
      root.classList.add('prp');
      const knee = root.dataset.prp === 'knee';
      const S = knee ? [...steps.slice(0, 3), KNEE.inject] : steps;
      const bone = 'fill="rgba(255,255,255,.1)" stroke="rgba(255,255,255,.55)" stroke-width="2"';
      // side view of a knee (facing right): femur, tibia, fibula, patella, menisci, cartilage; joint space centred on 280,262
      const kneeScene = `
              <text x="96" y="84" fill="rgba(255,255,255,.55)" font-size="13" font-weight="700" letter-spacing="2">KNEE JOINT</text>
              <path d="M302 150C318 170 342 196 346 214" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="7" stroke-linecap="round"/>
              <path d="M350 262C344 286 330 300 318 312" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="7" stroke-linecap="round"/>
              <path d="M252 60H300V168C300 182 336 196 336 222C336 244 316 254 296 252C288 251 284 246 278 246C270 246 264 252 252 253C232 254 222 240 222 224C222 200 252 186 252 168Z" ${bone}/>
              <path d="M226 276C240 270 320 270 334 276C338 290 322 302 306 310V450H258V310C242 302 222 292 226 276Z" ${bone}/>
              <rect x="206" y="298" width="14" height="150" rx="7" ${bone}/>
              <ellipse cx="354" cy="238" rx="13" ry="22" transform="rotate(-12 354 238)" ${bone}/>
              <path d="M226 236C234 252 262 252 278 247C292 252 322 252 332 236" fill="none" stroke="#7fd3f7" stroke-width="3" stroke-linecap="round" opacity=".85"/>
              <path d="M230 274C248 269 314 269 330 274" fill="none" stroke="#7fd3f7" stroke-width="3" stroke-linecap="round" opacity=".85"/>
              <path d="M228 272L252 258L260 271Z" fill="rgba(0,142,207,.55)" stroke="#7fd3f7" stroke-width="1.5"/>
              <path d="M332 272L308 258L300 271Z" fill="rgba(0,142,207,.55)" stroke="#7fd3f7" stroke-width="1.5"/>
              <g fill="rgba(255,255,255,.62)" font-size="12.5" font-weight="700">
                <text x="242" y="104" text-anchor="end">Femur</text><text x="372" y="270">Patella</text>
                <text x="214" y="262" text-anchor="end">Meniscus</text><text x="318" y="410">Tibia</text>
              </g>`;
      root.innerHTML = `
        <div class="prp__stage reveal reveal--scale" aria-hidden="true">
          <svg viewBox="0 0 560 560">
            <defs>
              <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7cf7a"/><stop offset="1" stop-color="#e09a2b"/></linearGradient>
              <linearGradient id="red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d1463f"/><stop offset="1" stop-color="#8f1f24"/></linearGradient>
              <clipPath id="tube"><path d="M175 110h90v250a45 45 0 0 1-90 0z"/></clipPath>
            </defs>
            <g transform="translate(280 250) scale(1.2) translate(-280 -250)">
            <g class="prp__scene" data-scene="0" transform="translate(0 30)">
              <g class="a-plunger"><rect x="275" y="120" width="10" height="150" rx="3" fill="rgba(255,255,255,.7)"/><rect x="250" y="110" width="60" height="12" rx="6" fill="#fff"/><rect x="254" y="268" width="52" height="12" rx="3" fill="#fff"/></g>
              <rect class="a-fill" x="256" y="196" width="48" height="84" fill="url(#red)"/>
              <rect x="250" y="150" width="60" height="140" rx="8" fill="rgba(255,255,255,.06)" stroke="#fff" stroke-width="2.500"/>
              <g stroke="rgba(255,255,255,.5)" stroke-width="2"><path d="M250 180h14M250 205h10M250 230h14M250 255h10"/></g>
              <path d="M272 290h16l-4 14h-8z" fill="#fff"/><path d="M280 304v66" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>
              <path d="M120 392c60-26 110-30 160-22s100 12 160-8" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-dasharray="3 8" stroke-linecap="round"/>
            </g>
            <g class="prp__scene" data-scene="1">
              <g class="a-speed" fill="none" stroke="#008ecf" stroke-width="3" stroke-linecap="round"><path d="M280 88a162 162 0 0 1 140 81"/><path d="M280 412a162 162 0 0 1-140-81"/><path d="M118 250a162 162 0 0 1 40-106" opacity=".5"/><path d="M442 250a162 162 0 0 1-40 106" opacity=".5"/></g>
              <circle cx="280" cy="250" r="132" fill="rgba(255,255,255,.05)" stroke="#fff" stroke-width="2.500"/>
              <g class="a-rotor">
                ${[0, 60, 120, 180, 240, 300].map((d, i) => `<g transform="rotate(${d} 280 250)"><rect x="268" y="140" width="24" height="58" rx="12" fill="${i % 2 ? 'url(#gold)' : 'url(#red)'}" stroke="#fff" stroke-width="1.500"/></g>`).join('')}
                <circle cx="280" cy="250" r="30" fill="#0b2a45" stroke="#fff" stroke-width="2.500"/><path d="M280 232v36M262 250h36" stroke="#008ecf" stroke-width="3" stroke-linecap="round"/>
              </g>
            </g>
            <g class="prp__scene" data-scene="2">
              <g clip-path="url(#tube)"><rect x="175" y="130" width="90" height="280" fill="url(#red)"/><g class="a-sep-gold"><rect x="175" y="130" width="90" height="150" fill="url(#gold)"/><rect x="175" y="278" width="90" height="9" fill="#fff4dc"/></g></g>
              <path d="M175 110h90v250a45 45 0 0 1-90 0z" fill="none" stroke="#fff" stroke-width="2.500"/><path d="M165 110h110" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>
              <path d="M192 140v190" stroke="rgba(255,255,255,.35)" stroke-width="4" stroke-linecap="round"/>
              <g class="a-sep-label" fill="#fff" font-size="15" font-weight="700">
                <PATH D="M275 200H40" STROKE="#E5A43A" STROKE-WIDTH="2"/><CIRCLE CX="275" CY="200" R="4" FILL="#E5A43A"/><text x="325" y="197">Platelet-rich plasma</text><text x="325" y="217" font-weight="500" fill="rgba(255,255,255,.6)" font-size="13">growth factors</text>
                <path d="M275 283h40" stroke="#fff4dc" stroke-width="2"/><circle cx="275" cy="283" r="4" fill="#fff4dc"/><text x="325" y="288">Buffy coat</text>
                <path d="M275 345h40" stroke="#d1463f" stroke-width="2"/><circle cx="275" cy="345" r="4" fill="#d1463f"/><text x="325" y="350">Red cells</text>
              </g>
            </g>
            <g class="prp__scene" data-scene="3">
              ${knee ? kneeScene : `<path d="M256 70h48v120c22 6 40 22 40 40 0 20-28 30-64 30s-64-10-64-30c0-18 18-34 40-40z" ${bone}/>
              <path d="M256 440h48V318c22-4 40-14 40-28 0-16-28-22-64-22s-64 6-64 22c0 14 18 24 40 28z" ${bone}/>`}
              <circle class="a-ripple" cx="280" cy="264" r="34" fill="none" stroke="#008ecf" stroke-width="2"/><circle class="a-ripple r2" cx="280" cy="264" r="34" fill="none" stroke="#008ecf" stroke-width="2"/><circle class="a-ripple r3" cx="280" cy="264" r="34" fill="none" stroke="#008ecf" stroke-width="2"/>
              <circle class="a-drop" cx="286" cy="262" r="6" fill="url(#gold)" style="--tx:-46px;--ty:4px"/><circle class="a-drop d2" cx="286" cy="262" r="5" fill="url(#gold)" style="--tx:-22px;--ty:-6px"/><circle class="a-drop d3" cx="286" cy="262" r="4" fill="url(#gold)" style="--tx:-64px;--ty:-2px"/>
              <g class="a-needle"><path d="M292 260l92-72" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/><g transform="rotate(-38 384 188)"><rect x="384" y="176" width="78" height="24" rx="5" fill="rgba(255,255,255,.08)" stroke="#fff" stroke-width="2.500"/><rect x="388" y="180" width="44" height="16" fill="url(#gold)"/><path d="M462 188h30M492 174v28" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/></g></g>
            </g>
            </g>
          </svg>
          <div class="prp__caption"><div><span data-prp-n>Step 1 of 4</span><b data-prp-t>Draw</b></div><span data-prp-c>Your own biology</span></div>
        </div>
        <div class="reveal" style="--d:.15s">
          <span class="eyebrow">How it works</span>
          <h2 class="h2" style="margin-top:18px">${knee ? KNEE.title : 'Your own biology, <em>concentrated.</em>'}</h2>
          <p class="lead" style="margin-top:20px">${knee ? KNEE.lead : 'Regenerative treatment uses material from your own body to support its natural healing process. No donor cells, no general anaesthetic, no hospital stay.'}</p>
          <div class="prp__steps">${S.map((s, i) => `<button class="prp__step" data-i="${i}"><i>${i + 1}</i><span><b>${s[0]}</b><p>${s[1]}</p></span></button>`).join('')}</div>
        </div>`;
      const DUR = 5200;
      let i = -1, timer = null, visible = false;
      const go = (n) => {
        i = (n + S.length) % S.length;
        $$('.prp__scene', root).forEach((s, k) => s.classList.toggle('is-active', k === i));
        $$('.prp__step', root).forEach((s, k) => { s.classList.remove('is-active'); if (k === i) { void s.offsetWidth; s.classList.add('is-active'); s.style.setProperty('--dur', DUR + 'ms'); } });
        $('[data-prp-n]', root).textContent = `Step ${i + 1} of 4`;
        $('[data-prp-t]', root).textContent = S[i][0];
        $('[data-prp-c]', root).textContent = S[i][2];
        clearTimeout(timer);
        if (visible && !reduced) timer = setTimeout(() => go(i + 1), DUR);
      };
      root.addEventListener('click', e => { const b = e.target.closest('.prp__step'); if (b) go(+b.dataset.i); });
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) go(i < 0 ? 0 : i); else clearTimeout(timer); }, { threshold: .3 }).observe(root);
      go(0);
    });
  }

  function doctors() {
    const card = (d, i) => `
      <button class="doc-card reveal" style="--d:${(i % 4) * .08}s" data-doc="${i}" aria-label="Read about ${d.name}">
        <div class="doc-card__img"><img src="${d.img}" alt="${d.name}" loading="lazy" width="1080" height="1350"><span class="doc-card__exp"><b>${d.exp}+</b>${d.expLabel}</span><span class="doc-card__plus">${ICON.plus}</span></div>
        <h3 class="h3">${d.name}</h3><p>${d.role}</p>
      </button>`;
    $$('[data-doctors]').forEach(el => {
      el.classList.add(el.dataset.doctors === 'rail' ? 'rail' : 'doc-grid');
      el.innerHTML = M.doctors.map(card).join('');
      if (el.dataset.doctors === 'rail') { el.dataset.cursor = 'Drag'; dragRail(el); autoRail(el); }
    });
    if (!$('[data-doctors]')) return;
    const dlg = document.createElement('div');
    dlg.className = 'dialog'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true');
    dlg.innerHTML = `<div class="dialog__box"><button class="round-btn dialog__close" aria-label="Close">${ICON.close}</button><div class="dialog__img"></div><div class="dialog__body"></div></div>`;
    document.body.appendChild(dlg);
    const close = () => { dlg.classList.remove('is-open'); document.body.style.overflow = ''; };
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.dialog__close')) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-doc]'); if (!b) return;
      const d = M.doctors[+b.dataset.doc];
      $('.dialog__img', dlg).innerHTML = `<img src="${d.img}" alt="${d.name}">`;
      $('.dialog__body', dlg).innerHTML = `
        <span class="eyebrow">${d.exp}+ ${d.expLabel}</span>
        <h2 class="h2" style="font-size:clamp(1.9rem,3.4vw,2.7rem);margin-top:14px">${d.name}</h2>
        <p style="color:var(--ink);font-weight:700;margin-top:8px">${d.role}</p>
        <div class="tags">${d.creds.map(c => `<span class="tag">${c}</span>`).join('')}</div>
        ${d.bio.map(p => `<p>${p}</p>`).join('')}
        <a class="btn btn--plasma" style="margin-top:28px" href="book-appointment.html">Book a consultation ${ICON.arrow}</a>`;
      dlg.classList.add('is-open'); document.body.style.overflow = 'hidden';
      $('.dialog__box', dlg).scrollTop = 0;
    });
  }

  // doctors rail: glides slowly and endlessly (the cards are repeated once, hidden from screen readers, so the loop is seamless).
  // Pauses on hover, drag, touch, wheel, the arrow buttons and keyboard focus, and while off screen; picks up again ~3 s later.
  // Off for prefers-reduced-motion (the rail stays a normal draggable / swipeable row)
  function autoRail(el) {
    if (reduced) return;
    const originals = [...el.children];
    if (originals.length < 2) return;
    // copies: still clickable (they open the same doctor), but skipped by screen readers and the Tab key; shown at once (no fade-in)
    originals.forEach(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.tabIndex = -1; k.classList.add('is-clone', 'is-in'); el.appendChild(k); });
    el.classList.add('rail--auto');
    const SPEED = 34;   // px per second
    let pos = el.scrollLeft, last = 0, raf = 0, hold = 0, hover = false, seen = true;
    // width of one full set of cards; measured once (and again after a resize), not on every frame, which forced a layout each frame
    let lw = 0;
    const loopW = () => lw || (lw = el.children[originals.length].offsetLeft - el.children[0].offsetLeft);
    addEventListener('resize', () => { lw = 0; }, { passive: true });
    if (document.fonts) document.fonts.ready.then(() => { lw = 0; });
    const frame = (t) => {
      raf = 0;
      const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
      if (hover || !seen || document.hidden || Date.now() < hold) { last = 0; if (seen) raf = requestAnimationFrame(frame); return; }
      if (Math.abs(el.scrollLeft - pos) > 2) pos = el.scrollLeft;   // the user moved it: carry on from there
      pos += SPEED * dt;
      const w = loopW();
      if (w > 0 && pos >= w) pos -= w;
      el.scrollLeft = pos;
      raf = requestAnimationFrame(frame);
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const pause = (ms = 3200) => { hold = Date.now() + ms; };
    el.addEventListener('mouseenter', () => { hover = true; });
    el.addEventListener('mouseleave', () => { hover = false; pause(600); });
    ['pointerdown', 'touchstart', 'wheel'].forEach(ev => el.addEventListener(ev, () => pause(), { passive: true }));
    el.addEventListener('focusin', () => pause(8000));
    const nav = document.querySelector(`[data-rail-nav="${el.id}"]`);
    if (nav) nav.addEventListener('click', () => pause(4500));
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[0].isIntersecting; if (seen) go(); }).observe(el);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });
    go();
  }

  function dragRail(el) {
    let down = false, sx = 0, sl = 0, moved = false;
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = el.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 6) { moved = true; el.classList.add('is-drag'); } el.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { if (!down) return; down = false; setTimeout(() => el.classList.remove('is-drag'), 0); });
    el.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    const nav = document.querySelector(`[data-rail-nav="${el.id}"]`);
    if (nav) nav.addEventListener('click', e => { const b = e.target.closest('button'); if (b) el.scrollBy({ left: (b.dataset.dir === 'next' ? 1 : -1) * Math.min(el.clientWidth * .8, 680), behavior: 'smooth' }); });
  }

  function quotes() {
    $$('[data-quotes]').forEach(root => {
      const list = M.testimonials.slice(0, 6);
      root.innerHTML = `
        <div class="quote-slider">${list.map((t, i) => `
          <figure class="quote${i ? '' : ' is-active'}">
            <blockquote>${t.quote}</blockquote>
            <footer><i>${t.name[0]}</i><div>${t.name}<br><span>${t.area} · ${t.date}</span></div></footer>
          </figure>`).join('')}</div>
        <div class="slider-ctrl">
          <button class="round-btn" data-dir="-1" aria-label="Previous testimonial">${ICON.left}</button>
          <button class="round-btn" data-dir="1" aria-label="Next testimonial">${ICON.right}</button>
          <span class="slider-count">01 / 0${list.length}</span>
          <div class="slider-progress"><i></i></div>
        </div>`;
      const slides = $$('.quote', root), prog = $('.slider-progress', root), count = $('.slider-count', root);
      let i = 0, timer = null, visible = false;
      const go = (n) => {
        i = (n + slides.length) % slides.length;
        slides.forEach((s, k) => s.classList.toggle('is-active', k === i));
        count.textContent = `0${i + 1} / 0${slides.length}`;
        prog.classList.remove('is-run'); void prog.offsetWidth;
        clearTimeout(timer);
        if (visible && !reduced) { prog.classList.add('is-run'); timer = setTimeout(() => go(i + 1), 7000); }
      };
      root.addEventListener('click', e => { const b = e.target.closest('[data-dir]'); if (b) go(i + +b.dataset.dir); });
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; go(i); }, { threshold: .3 }).observe(root);
    });
    $$('[data-quote-grid]').forEach(el => {
      el.classList.add('quote-grid');
      el.innerHTML = M.testimonials.map((t, i) => `<figure class="quote-card reveal" style="--d:${(i % 3) * .08}s"><p>“${t.quote}”</p><footer>${t.name}<span>${t.area} · ${t.date}</span></footer></figure>`).join('');
    });
  }

  // publications list: hovering a row shows that publication's cover card, floating beside the pointer (styles: site.css .pub-preview).
  // The card glides after the pointer, tilts a little with its speed and cross-fades between covers; mouse / trackpad only
  function pubPreview(list) {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const pubs = M.publications, rows = $$('[data-pub-img]', list);
    if (!rows.length) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const box = document.createElement('div');
    box.className = 'pub-preview'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<div class="pub-preview__card">' + pubs.map((p) => p.img ? `<img data-src="${p.img}" alt="" width="720" height="720" decoding="async">` : '<i></i>').join('') + '</div><span class="pub-preview__ring"></span>';
    document.body.appendChild(box);
    const imgs = $$('.pub-preview__card > *', box), W = () => box.firstElementChild.offsetWidth || 300;
    // the cover images are only downloaded when the pointer (or keyboard) first reaches the list, not with the page
    let fetched = false;
    const fetchCovers = () => { if (fetched) return; fetched = true; imgs.forEach((im) => { if (im.dataset.src) im.src = im.dataset.src; }); };
    list.addEventListener('pointerenter', fetchCovers); list.addEventListener('focusin', fetchCovers);
    let tx = 0, ty = 0, x = 0, y = 0, vx = 0, raf = 0, on = false, cur = -1;
    const place = () => {
      const w = W(), gap = 36, flip = tx + gap + w > innerWidth - 16;
      const left = flip ? tx - gap - w : tx + gap, top = Math.max(16, Math.min(innerHeight - w - 16, ty - w / 2));
      return [left, top];
    };
    const tick = () => {
      raf = 0;
      const [gx, gy] = place(), k = reduce ? 1 : .16;
      const nx = x + (gx - x) * k; vx = nx - x; x = nx; y += (gy - y) * k;
      box.style.setProperty('--x', x.toFixed(1) + 'px'); box.style.setProperty('--y', y.toFixed(1) + 'px');
      box.style.setProperty('--rx', tx.toFixed(1) + 'px'); box.style.setProperty('--ry', ty.toFixed(1) + 'px');
      box.style.setProperty('--tilt', Math.max(-8, Math.min(8, vx * .6)).toFixed(2) + 'deg');
      if (on || Math.abs(gx - x) > .5 || Math.abs(gy - y) > .5) raf = requestAnimationFrame(tick);
    };
    const go = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const show = (i) => {
      if (i === cur) return;
      imgs.forEach((im, j) => im.classList.toggle('is-on', j === i));
      cur = i;
    };
    rows.forEach((row) => {
      row.addEventListener('mouseenter', (e) => {
        tx = e.clientX; ty = e.clientY;
        if (!on) { const [gx, gy] = place(); x = gx; y = gy; }
        on = true; box.classList.add('is-on'); show(+row.dataset.pubImg); go();
      });
      row.addEventListener('mousemove', (e) => {
        tx = e.clientX; ty = e.clientY;
        if (!on) { on = true; box.classList.add('is-on'); }   // after a scroll hid the card
        show(+row.dataset.pubImg); go();
      });
      row.addEventListener('focus', () => {   // keyboard: the card sits beside the focused row
        const r = row.getBoundingClientRect(); tx = r.left + r.width * .6; ty = r.top + r.height / 2;
        const [gx, gy] = place(); x = gx; y = gy; on = true; box.classList.add('is-on', 'is-kb'); show(+row.dataset.pubImg); go();
      });
      row.addEventListener('blur', () => { on = false; cur = -1; box.classList.remove('is-on', 'is-kb'); });
    });
    list.addEventListener('mouseleave', () => { on = false; cur = -1; box.classList.remove('is-on'); });
    addEventListener('scroll', () => { if (on && !box.classList.contains('is-kb')) { on = false; cur = -1; box.classList.remove('is-on'); } }, { passive: true });
  }

  function lists() {
    $$('[data-pubs]').forEach(el => {
      el.classList.add('row-list');
      el.innerHTML = M.publications.map((p, i) => `<a class="row-item reveal" style="--d:${i * .06}s" href="${p.href}" target="_blank" rel="noopener"${p.img ? ` data-pub-img="${i}"` : ''}><span class="row-item__type">${p.type}</span><span class="row-item__title">${p.title}</span><span class="round-btn">${ICON.right}</span></a>`).join('');
      pubPreview(el);
    });
    $$('[data-articles]').forEach(el => {
      // data-articles="feature": one large lead article + two side cards (styles in custom.css); default: 3 equal cards
      const feature = el.dataset.articles === 'feature';
      el.classList.add(feature ? 'articles-feature' : 'cards-3');
      el.innerHTML = M.articles.map((a, i) => `<a class="article${a.img ? ' article--img' : ''} reveal" style="--d:${i * .1}s" href="${a.href}"${/^https?:/.test(a.href) ? ' target="_blank" rel="noopener"' : ''}>${a.img ? `<span class="article__img"><img src="${a.img}" alt="${a.alt || ''}" loading="lazy" width="900" height="600"></span>` : ''}<span class="tag tag--plasma" style="align-self:flex-start">${a.cat}</span><h3 class="h3">${a.title}</h3><p>${a.text}</p><span class="link">Read article ${ICON.right}</span>${feature ? `<span class="article__go" aria-hidden="true">${ICON.right}</span>` : ''}</a>`).join('');
    });
    $$('[data-therapies]').forEach(el => {
      el.classList.add('therapy-grid');
      el.innerHTML = M.therapies.map((t, i) => `<article class="therapy reveal" style="--d:${(i % 3) * .08}s"><span class="tag">${t.tag}</span><h3 class="h3">${t.name}</h3><p>${t.text}</p></article>`).join('');
    });
    $$('[data-areas]').forEach(el => {
      el.innerHTML = M.areas.map((a, i) => `
        <section class="area" id="${a.key}">
          <div class="area__media"><span class="area__index">0${i + 1} / 0${M.areas.length}</span><div class="img-reveal" data-reveal><img src="${a.img}" alt="${a.name} treatment" loading="lazy"></div></div>
          <div class="reveal">
            <span class="eyebrow">${a.conditions.length} conditions</span>
            <h2 class="h2">${a.name}</h2>
            <p class="lead">${a.blurb}</p>
            <div class="cond-rows">${a.conditions.map(c => c[2] ? `<a class="cond-row cond-row--link" href="${c[2]}"><b>${c[0]}</b><span>${c[1]} <em class="cond-row__more">Read more →</em></span></a>` : `<div class="cond-row"><b>${c[0]}</b><span>${c[1]}</span></div>`).join('')}</div>
            <a class="btn" href="book-appointment.html?area=${encodeURIComponent(a.name)}">Book a ${a.name.toLowerCase()} assessment ${ICON.arrow}</a>
          </div>
        </section>`).join('');
    });
  }

  function clinics() {
    const order = ['Ireland', 'United Kingdom', 'Continental Europe', 'Others'];
    $$('[data-clinic-groups]').forEach(el => {
      el.classList.add('clinic-groups');
      el.innerHTML = order.map((g, i) => `<div class="clinic-group reveal" style="--d:${i * .08}s"><h3>${g}</h3>${M.clinics.filter(c => c.country === g).map(c => `<div class="clinic-line"><b>${c.city}${c.sub ? `<small>${c.sub}</small>` : ''}</b><a href="${tel(c.phone)}">${c.phone}</a></div>`).join('')}</div>`).join('');
    });
    $$('[data-clinic-grid]').forEach(el => {
      el.innerHTML = `
        <div class="chips" style="margin-top:0">${['All', ...order].map((g, i) => `<button class="chip${i ? '' : ' is-active'}" data-filter="${g}">${g}</button>`).join('')}</div>
        <div class="clinic-grid">${M.clinics.map((c, i) => `
          <article class="clinic-card${c.flagship ? ' clinic-card--flag' : ''} reveal" style="--d:${(i % 3) * .07}s" data-country="${c.country}">
            <span class="tag${c.flagship ? ' tag--plasma' : ''}" style="align-self:flex-start">${c.flagship ? 'Head clinic · ' : ''}${c.country}</span>
            <h3 class="h3">${c.city}${c.sub ? `<small>${c.sub}</small>` : ''}</h3>
            <address>${c.addr}</address>
            <div class="clinic-card__foot"><a class="clinic-card__phone" href="${tel(c.phone)}">${c.phone}</a><a class="link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Medica Stem Cells ' + c.addr)}" target="_blank" rel="noopener">Directions ${ICON.right}</a></div>
          </article>`).join('')}</div>`;
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-filter]'); if (!b) return;
        $$('[data-filter]', el).forEach(x => x.classList.toggle('is-active', x === b));
        $$('.clinic-card', el).forEach(c => { const show = b.dataset.filter === 'All' || c.dataset.country === b.dataset.filter; c.classList.toggle('is-hidden', !show); if (show) { c.classList.remove('is-in'); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('is-in'))); } });
      });
    });
  }

  function faq() {
    $$('[data-faq]').forEach(root => {
      const cats = ['All', ...new Set(M.faqs.map(f => f.cat))];
      const limit = +root.dataset.limit || 0;
      const items = limit ? M.faqs.filter(f => ['What is regenerative therapy?', 'Do I need a GP referral?', 'Is the procedure painful?', 'When can I expect to see results?', 'Are results guaranteed?'].includes(f.q)) : M.faqs;
      const acc = `<div class="acc">${items.map((f, i) => `<div class="acc__item" data-cat="${f.cat}"><button class="acc__q" aria-expanded="false">${f.q}<i></i></button><div class="acc__a"><div><p>${f.a}</p></div></div></div>`).join('')}</div><p class="faq-empty">No questions match your search. Call us on ${M.phone.ie} and we will be happy to help.</p>`;
      // data-faq-static: the questions are written in the page's HTML (page-specific FAQs) — keep them, just wire up the accordion
      if (!root.hasAttribute('data-faq-static')) root.innerHTML = limit ? acc : `
        <div class="faq-layout">
          <aside class="faq-side reveal">
            <label class="search">${ICON.search}<input type="search" placeholder="Search questions" aria-label="Search questions"></label>
            <div class="faq-cats">${cats.map((c, i) => `<button class="${i ? '' : 'is-active'}" data-cat="${c}">${c}</button>`).join('')}</div>
          </aside>
          <div class="reveal" style="--d:.1s">${acc}</div>
        </div>`;
      let cat = 'All', term = '';
      const apply = () => {
        let n = 0;
        $$('.acc__item', root).forEach(it => { const ok = (cat === 'All' || it.dataset.cat === cat) && (!term || it.textContent.toLowerCase().includes(term)); it.classList.toggle('is-hidden', !ok); if (ok) n++; });
        const empty = $('.faq-empty', root); if (empty) empty.style.display = n ? 'none' : 'block';
      };
      root.addEventListener('click', e => {
        const q = e.target.closest('.acc__q');
        if (q) { const it = q.parentElement; const open = it.classList.toggle('is-open'); q.setAttribute('aria-expanded', open); return; }
        const c = e.target.closest('.faq-cats button');
        if (c) { cat = c.dataset.cat; $$('.faq-cats button', root).forEach(b => b.classList.toggle('is-active', b === c)); apply(); }
      });
      const input = $('input[type=search]', root);
      if (input) input.addEventListener('input', () => { term = input.value.trim().toLowerCase(); apply(); });
      const first = $('.acc__item', root); if (first) { first.classList.add('is-open'); $('.acc__q', first).setAttribute('aria-expanded', 'true'); }
    });
  }

  // "Am I a candidate?" popup: any [data-candidate-open] (homepage hero button) opens a dialog holding the quiz with a
  // call-back form under the result. Must run before quiz(), which renders the [data-quiz] it adds. The link keeps its
  // href, so without JavaScript it still goes to the page section.
  // ---- phone fields: country picker with flags + per-country number check ([data-phone] on an input[type=tel]) ----
  // The visible input holds the local number; a hidden input with the field's name gets the full international number (+353871234567).
  const FLAG = (() => {
    const v = (a, b, c) => `<rect width="10" height="20" fill="${a}"/><rect x="10" width="10" height="20" fill="${b}"/><rect x="20" width="10" height="20" fill="${c}"/>`;
    const h = (a, b, c) => `<rect width="30" height="6.67" fill="${a}"/><rect y="6.67" width="30" height="6.67" fill="${b}"/><rect y="13.33" width="30" height="6.67" fill="${c}"/>`;
    const us = () => { let s = '<rect width="30" height="20" fill="#B22234"/>'; for (let i = 1; i < 13; i += 2) s += `<rect y="${(i * 20 / 13).toFixed(2)}" width="30" height="${(20 / 13).toFixed(2)}" fill="#fff"/>`; s += '<rect width="12" height="10.77" fill="#3C3B6E"/>'; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) s += `<circle cx="${1.4 + c * 2.3}" cy="${1.5 + r * 2.6}" r=".55" fill="#fff"/>`; return s; };
    return {
      IE: v('#169B62', '#fff', '#FF883E'),
      GB: '<rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" stroke-width="1.4"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/><path d="M15 0v20M0 10h30" stroke="#C8102E" stroke-width="3.4"/>',
      BE: v('#000', '#FDDA24', '#EF3340'),
      FR: v('#0055A4', '#fff', '#EF4135'),
      DE: h('#000', '#DD0000', '#FFCE00'),
      IN: h('#FF9933', '#fff', '#138808') + '<circle cx="15" cy="10" r="2.5" fill="none" stroke="#000080" stroke-width=".8"/>',
      IT: v('#009246', '#fff', '#CE2B37'),
      NL: h('#AE1C28', '#fff', '#21468B'),
      PL: '<rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#DC143C"/>',
      PT: '<rect width="30" height="20" fill="#FF0000"/><rect width="12" height="20" fill="#006600"/><circle cx="12" cy="10" r="3.6" fill="#FFCC00"/><circle cx="12" cy="10" r="2.3" fill="#FF0000"/>',
      ES: '<rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/>',
      CH: '<rect width="30" height="20" fill="#DA291C"/><path d="M13 4h4v4h4v4h-4v4h-4v-4H9V8h4z" fill="#fff"/>',
      AE: h('#00732F', '#fff', '#000') + '<rect width="8" height="20" fill="#FF0000"/>',
      US: us(),
      XX: '<rect width="30" height="20" fill="#e1edf5"/><g fill="none" stroke="#4d6479" stroke-width="1.2"><circle cx="15" cy="10" r="6.5"/><ellipse cx="15" cy="10" rx="2.8" ry="6.5"/><path d="M8.5 10h13"/></g>'
    };
  })();
  // re = the national number once spaces and the leading 0 are removed (trunk:false keeps the 0, as in Italy)
  const COUNTRIES = [
    { c: 'IE', name: 'Ireland', adj: 'Irish', code: '353', re: /^(8[35679]\d{7}|[1-9]\d{6,8})$/, ex: '087 123 4567' },
    { c: 'GB', name: 'United Kingdom', adj: 'UK', code: '44', re: /^[1-9]\d{8,9}$/, ex: '07700 900123' },
    { c: 'BE', name: 'Belgium', adj: 'Belgian', code: '32', re: /^[1-9]\d{7,8}$/, ex: '0470 12 34 56' },
    { c: 'FR', name: 'France', adj: 'French', code: '33', re: /^[1-9]\d{8}$/, ex: '06 12 34 56 78' },
    { c: 'DE', name: 'Germany', adj: 'German', code: '49', re: /^[1-9]\d{6,10}$/, ex: '0151 23456789' },
    { c: 'IN', name: 'India', adj: 'Indian', code: '91', re: /^[6-9]\d{9}$/, ex: '98765 43210' },
    { c: 'IT', name: 'Italy', adj: 'Italian', code: '39', re: /^(3\d{8,9}|0\d{5,10})$/, ex: '312 345 6789', trunk: false },
    { c: 'NL', name: 'Netherlands', adj: 'Dutch', code: '31', re: /^[1-9]\d{8}$/, ex: '06 12345678' },
    { c: 'PL', name: 'Poland', adj: 'Polish', code: '48', re: /^[1-9]\d{8}$/, ex: '512 345 678' },
    { c: 'PT', name: 'Portugal', adj: 'Portuguese', code: '351', re: /^[29]\d{8}$/, ex: '912 345 678' },
    { c: 'ES', name: 'Spain', adj: 'Spanish', code: '34', re: /^[6-9]\d{8}$/, ex: '612 34 56 78' },
    { c: 'CH', name: 'Switzerland', adj: 'Swiss', code: '41', re: /^[1-9]\d{8}$/, ex: '078 123 45 67' },
    { c: 'AE', name: 'United Arab Emirates', adj: 'UAE', code: '971', re: /^[1-9]\d{7,8}$/, ex: '050 123 4567' },
    { c: 'US', name: 'United States / Canada', adj: 'US or Canadian', code: '1', re: /^[2-9]\d{2}[2-9]\d{6}$/, ex: '(201) 555-0123' },
    { c: 'XX', name: 'Other country', code: '', ex: '+971 50 123 4567' }
  ];
  const flag = (c) => `<svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${FLAG[c]}</svg>`;
  let phoneN = 0;
  function phoneField(input) {
    if (input.dataset.phoneReady) return; input.dataset.phoneReady = '1';
    const field = input.closest('.field'), id = 'tel' + (++phoneN), form = input.form;
    const hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = input.name; input.name = input.name + '_local';
    input.removeAttribute('placeholder'); input.setAttribute('inputmode', 'tel'); input.setAttribute('autocomplete', 'tel-national');
    const wrap = document.createElement('div'); wrap.className = 'tel';
    wrap.innerHTML = `<button type="button" class="tel__cc" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-list"><span class="tel__flag"></span><span class="tel__code"></span><svg class="tel__chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <ul class="tel__list" id="${id}-list" role="listbox" tabindex="-1" aria-label="Country code" hidden>${COUNTRIES.map((k, i) => `<li role="option" id="${id}-o${i}" data-i="${i}" aria-selected="false">${flag(k.c)}<span>${k.name}</span><em>${k.code ? '+' + k.code : ''}</em></li>`).join('')}</ul>`;
    input.parentNode.insertBefore(wrap, input); wrap.appendChild(input); wrap.after(hidden);
    const err = document.createElement('p'); err.className = 'field__err'; err.id = id + '-err'; err.setAttribute('aria-live', 'polite'); hidden.after(err);
    input.setAttribute('aria-describedby', err.id);
    const btn = $('.tel__cc', wrap), list = $('.tel__list', wrap), opts = $$('li', list);
    let cur = COUNTRIES[0], active = 0, shown = false;
    const pick = (k) => {
      cur = k; const i = COUNTRIES.indexOf(k);
      $('.tel__flag', btn).innerHTML = flag(k.c); $('.tel__code', btn).textContent = k.code ? '+' + k.code : '+';
      btn.setAttribute('aria-label', `Country code: ${k.name}${k.code ? ' +' + k.code : ''}`);
      opts.forEach((o, j) => o.setAttribute('aria-selected', j === i));
      input.placeholder = k.ex;
    };
    const check = (loud) => {
      const raw = input.value.trim(); let msg = '', intl = '', shownNum = '';
      if (!raw) msg = input.required ? 'Please enter your phone number.' : '';
      else if (!cur.code) {
        const d = raw.replace(/\D/g, '').replace(/^00/, '');
        if (!/^(\+|00)/.test(raw) || d.length < 8 || d.length > 15) msg = 'Please enter your full number with the country code, e.g. +971 50 123 4567.';
        else { intl = '+' + d; shownNum = raw; }
      } else {
        let d = raw.replace(/\D/g, ''); if (cur.trunk !== false) d = d.replace(/^0+/, '');
        if (!cur.re.test(d)) msg = `Please enter a valid ${cur.adj} number, e.g. ${cur.ex}.`;
        else { intl = '+' + cur.code + d; shownNum = '+' + cur.code + ' ' + raw.replace(/^0(?=\d)/, cur.trunk === false ? '0' : ''); }
      }
      input.setCustomValidity(msg); hidden.value = intl; hidden.dataset.display = shownNum;
      if (loud) { err.textContent = msg; field.classList.toggle('is-error', !!msg); }
      return !msg;
    };
    // typing or pasting a number that starts with +code / 00code switches the country to match
    const sniff = () => {
      const v = input.value.replace(/[^\d\s()+\-.]/g, '').replace(/(?!^)\+/g, '');
      if (v !== input.value) input.value = v;
      const m = v.match(/^\s*(?:\+|00)\s*(\d[\d\s]*)$/); if (!m) return;
      const d = m[1].replace(/\D/g, '');
      const hit = COUNTRIES.filter(k => k.code && d.startsWith(k.code) && d.length > k.code.length).sort((a, b) => b.code.length - a.code.length)[0];
      if (hit) { pick(hit); let n = hit.code.length, i = 0; while (n && i < m[1].length) { if (/\d/.test(m[1][i])) n--; i++; } input.value = m[1].slice(i).trim(); }
      else if (d.length >= 4) pick(COUNTRIES[COUNTRIES.length - 1]);
    };
    const move = (i) => { active = (i + opts.length) % opts.length; opts.forEach((o, j) => o.classList.toggle('is-active', j === active)); list.setAttribute('aria-activedescendant', opts[active].id); opts[active].scrollIntoView({ block: 'nearest' }); };
    const open = () => { if (shown) return; shown = true; list.hidden = false; btn.setAttribute('aria-expanded', 'true'); wrap.classList.add('is-open'); move(COUNTRIES.indexOf(cur)); list.focus(); };
    const shut = (focusTo) => { if (!shown) return; shown = false; list.hidden = true; btn.setAttribute('aria-expanded', 'false'); wrap.classList.remove('is-open'); if (focusTo) focusTo.focus(); };
    const choose = (i) => {
      const prev = cur; pick(COUNTRIES[i]); shut(input);
      if (!cur.code && prev.code && input.value && !/^(\+|00)/.test(input.value.trim())) input.value = '+' + prev.code + ' ' + input.value.trim().replace(/^0/, '');
      if (input.value.trim()) check(true); else check(false);
    };
    btn.addEventListener('click', () => shown ? shut(btn) : open());
    btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
    list.addEventListener('click', e => { const o = e.target.closest('li'); if (o) choose(+o.dataset.i); });
    list.addEventListener('mousemove', e => { const o = e.target.closest('li'); if (o && +o.dataset.i !== active) move(+o.dataset.i); });
    list.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(active - 1); }
      else if (e.key === 'Home') { e.preventDefault(); move(0); }
      else if (e.key === 'End') { e.preventDefault(); move(opts.length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(btn); }
      else if (e.key === 'Tab') shut();
      else if (/^[a-z]$/i.test(e.key)) { const k = e.key.toLowerCase(); const from = active + 1; for (let j = 0; j < opts.length; j++) { const n = (from + j) % opts.length; if (COUNTRIES[n].name.toLowerCase().startsWith(k)) { move(n); break; } } }
    });
    list.addEventListener('focusout', e => { if (!wrap.contains(e.relatedTarget)) shut(); });
    document.addEventListener('pointerdown', e => { if (shown && !wrap.contains(e.target)) shut(); });
    input.addEventListener('input', () => { sniff(); check(field.classList.contains('is-error')); });
    input.addEventListener('blur', () => { if (input.value.trim()) check(true); });
    input.addEventListener('invalid', () => check(true));
    if (form) form.addEventListener('reset', () => setTimeout(() => { pick(COUNTRIES[0]); check(false); err.textContent = ''; field.classList.remove('is-error'); }));
    pick(COUNTRIES[0]); check(false);
  }
  const phones = (scope) => $$('input[type=tel][data-phone]', scope).forEach(phoneField);
  window.mscPhones = phones; // page scripts (e.g. am-i-candidate.html) use the same phone field with its country picker

  function candidate() {
    const openers = $$('[data-candidate-open]'); if (!openers.length) return;
    const dlg = document.createElement('div');
    dlg.className = 'dialog dialog--cand'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'cand-title');
    dlg.innerHTML = `<div class="dialog__box"><button class="round-btn dialog__close" type="button" aria-label="Close">${ICON.close}</button>
      <div class="cand__head"><span class="eyebrow">Am I a candidate?</span><h2 class="h2" id="cand-title">Find out in <em>four quick questions.</em></h2>
        <p>Tell us a little about your pain. It takes under a minute, and you can ask us to call you afterwards.</p></div>
      <div data-quiz data-quiz-lead></div></div>`;
    document.body.appendChild(dlg);
    let last = null;
    const close = () => { if (!dlg.classList.contains('is-open')) return; dlg.classList.remove('is-open'); document.body.style.overflow = ''; if (last) last.focus(); };
    openers.forEach(b => b.addEventListener('click', e => {
      e.preventDefault(); last = b;
      dlg.classList.add('is-open'); document.body.style.overflow = 'hidden'; $('.dialog__box', dlg).scrollTop = 0;
      setTimeout(() => $('.dialog__close', dlg).focus(), 60);
    }));
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.dialog__close')) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  }

  function quiz() {
    const Q = [
      { q: 'Where do you feel the pain?', multi: true, opts: ['Knees', 'Hips', 'Shoulders', 'Hands or wrists', 'Back', 'Somewhere else'] },
      { q: 'How would you describe your pain right now?', opts: ['None', 'Mild', 'Moderate', 'Severe'], score: [0, 1, 2, 3] },
      { q: 'How long have you had this issue?', opts: ['Days', 'Weeks', 'Months', 'Years'], score: [0, 1, 2, 3] },
      { q: 'What have you already tried?', multi: true, none: 3, opts: ['Medications', 'Physical therapy', 'Injections', 'Nothing yet'], score: [1, 1, 1, 0] }
    ];
    $$('[data-quiz]').forEach(root => {
      const lead = root.hasAttribute('data-quiz-lead');   // the homepage popup: a call-back form under the result
      root.classList.add('quiz');
      root.innerHTML = `
        <div class="quiz__bar"><i></i></div>
        ${Q.map((s, i) => `
          <div class="quiz__step${i ? '' : ' is-active'}" data-step="${i}">
            <span class="small">Question ${i + 1} of ${Q.length}${s.multi ? ' · choose all that apply' : ''}</span>
            <h3 class="quiz__q">${s.q}</h3>
            <div class="quiz__opts${s.multi ? ' quiz__opts--multi' : ''}"${s.multi ? ' role="group"' : ''}>${s.opts.map((o, k) => `<button class="opt" data-k="${k}"${s.multi ? ' aria-pressed="false"' : ''}>${o}</button>`).join('')}</div>
            <div class="quiz__nav">${i ? '<button class="quiz__back">← Back</button>' : '<span></span>'}${s.multi ? `<button class="btn btn--sm" data-next disabled>${i === Q.length - 1 ? 'See my result' : 'Next'} ${ICON.arrow}</button>` : ''}</div>
          </div>`).join('')}
        <div class="quiz__step" data-step="${Q.length}">
          <div class="quiz__result">
            <div class="ring"><svg viewBox="0 0 150 150"><circle class="track" cx="75" cy="75" r="65"/><circle class="bar" cx="75" cy="75" r="65"/></svg><b data-r-label></b></div>
            <div>
              <span class="eyebrow">Your result</span>
              <h3 class="quiz__q" style="margin:12px 0 10px" data-r-title></h3>
              <p style="color:var(--muted)" data-r-text></p>
              ${lead ? '<button class="quiz__back" style="margin-top:14px" data-restart>↻ Start again</button>' : `<div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:22px"><a class="btn btn--plasma" data-r-cta href="book-appointment.html">Book a consultation ${ICON.arrow}</a><button class="btn btn--ghost" data-restart>Start again</button></div>`}
              <p class="small" style="margin-top:16px">This is a guide, not a diagnosis. Suitability for treatment is only confirmed at a clinical consultation.</p>
            </div>
          </div>
          ${lead ? `
          <form class="cand-lead" novalidate>
            <h4>Request a call back</h4>
            <p class="small">A member of our team will call you to talk through your result and answer your questions.</p>
            <div class="field-row"><div class="field"><label for="cl-name">Full name</label><input id="cl-name" name="name" autocomplete="name" required><p class="field__err">Please enter your name.</p></div><div class="field"><label for="cl-phone">Phone number</label><input id="cl-phone" name="phone" type="tel" autocomplete="tel" required data-phone></div></div>
            <div class="field"><label for="cl-email">Email (optional)</label><input id="cl-email" name="email" type="email" autocomplete="email"><p class="field__err">Please enter a valid email address.</p></div>
            <div class="cand-lead__act"><button class="btn btn--plasma" type="submit">Request a call back ${ICON.arrow}</button><a class="link" data-r-cta href="book-appointment.html">Or book online</a></div>
            <p class="proto-note">Design prototype — this form is not yet connected, so nothing is sent.</p>
          </form>
          <div class="success cand-done" hidden>
            <svg class="success__tick" viewBox="0 0 92 92"><circle cx="46" cy="46" r="41"/><path d="M29 47l12 12 23-25"/></svg>
            <h3 class="quiz__q" style="margin:0">Thank you, <span data-first></span>.</h3>
            <p class="small" style="max-width:42ch;margin:0">Your request has been received. A member of our team will call you to talk through your result.</p>
            <button class="btn btn--ghost" type="button" data-close-dlg>Close</button>
          </div>` : ''}
        </div>`;
      phones(root);
      const ans = Q.map(() => []);
      let step = 0;
      const show = (n) => {
        step = n;
        $$('.quiz__step', root).forEach(s => s.classList.toggle('is-active', +s.dataset.step === n));
        $('.quiz__bar i', root).style.setProperty('--p', (n + 1) / (Q.length + 1));
        if (n === Q.length) result();
      };
      const result = () => {
        const score = Q.reduce((t, s, i) => t + (s.score ? ans[i].reduce((a, k) => a + s.score[k], 0) : 0), 0);
        const area = ans[0].map(k => Q[0].opts[k]).join(', ') || 'joint';
        const tier = score <= 2 ? 0 : score <= 5 ? 1 : 2;
        const copy = [
          ['Keep an eye on it', 'Mild or recent symptoms often settle with rest and physiotherapy. If yours persist or start to limit what you do, our team can advise on next steps.', 'One to watch'],
          ['Worth a conversation', 'Symptoms that have lasted weeks or months are worth having properly assessed. A consultation will establish the cause and whether non-surgical treatment may be suitable for you.', 'Worth a conversation'],
          ['An assessment is a sensible next step', 'Persistent pain that has not responded to other treatments is exactly what our doctors assess every day. They will review your history and any scans, and explain every option with its benefits and risks.', 'Book an assessment']
        ][tier];
        $('[data-r-title]', root).textContent = copy[0];
        $('[data-r-text]', root).textContent = copy[1];
        $('[data-r-label]', root).textContent = copy[2];
        $('[data-r-cta]', root).href = 'book-appointment.html?area=' + encodeURIComponent(area);
        const bar = $('.ring .bar', root); bar.style.strokeDashoffset = 408;
        requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.strokeDashoffset = 408 - 408 * [.38, .68, .94][tier]; }));
      };
      root.addEventListener('click', e => {
        const o = e.target.closest('.opt');
        if (o) {
          const s = Q[step], k = +o.dataset.k;
          if (s.multi) {
            // `none` (e.g. "Nothing yet") clears the other picks; any other option toggles on/off
            const none = s.none;
            if (none !== undefined && k === none) ans[step] = ans[step].includes(none) ? [] : [none];
            else { ans[step] = ans[step].filter(x => x !== none); ans[step] = ans[step].includes(k) ? ans[step].filter(x => x !== k) : [...ans[step], k]; }
            $$('.opt', o.parentElement).forEach(b => { const on = ans[step].includes(+b.dataset.k); b.classList.toggle('is-picked', on); b.setAttribute('aria-pressed', on); });
            const next = $('[data-next]', o.closest('.quiz__step')); if (next) next.disabled = !ans[step].length;
          } else {
            ans[step] = [k];
            $$('.opt', o.parentElement).forEach(b => b.classList.toggle('is-picked', b === o));
            setTimeout(() => show(step + 1), 320);
          }
          return;
        }
        if (e.target.closest('[data-next]')) return show(step + 1);
        if (e.target.closest('.quiz__back')) return show(step - 1);
        if (e.target.closest('[data-close-dlg]')) { const d = root.closest('.dialog'); if (d) $('.dialog__close', d).click(); return; }
        if (e.target.closest('[data-restart]')) { if (lead) { const f = $('.cand-lead', root); f.reset(); f.hidden = false; $('.cand-done', root).hidden = true; $$('.is-error', f).forEach(x => x.classList.remove('is-error')); }
          ans.forEach((a, i) => ans[i] = []); $$('.opt', root).forEach(b => { b.classList.remove('is-picked'); if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', 'false'); }); $$('[data-next]', root).forEach(b => b.disabled = true); preselect(); show(0); }
      });
      // call-back form (popup only): check the required fields, then show the thank-you (prototype: nothing is sent)
      if (lead) root.addEventListener('submit', e => {
        e.preventDefault();
        const f = e.target; let ok = true;
        $$('input:not([type=hidden])', f).forEach(i => { const good = i.checkValidity() && (!i.required || i.value.trim()); i.closest('.field').classList.toggle('is-error', !good); if (!good) ok = false; });
        if (!ok) { const bad = $('.is-error input', f); if (bad) bad.focus(); return; }
        $('[data-first]', root).textContent = $('#cl-name', f).value.trim().split(' ')[0];
        f.hidden = true; $('.cand-done', root).hidden = false; $('[data-close-dlg]', root).focus();
      });
      // data-quiz-default="Knees" (comma-separated) pre-ticks those answers on question 1, e.g. on the knee page
      const preselect = () => {
        const want = (root.dataset.quizDefault || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
        if (!want.length || !Q[0].multi) return;
        ans[0] = Q[0].opts.map((o, k) => want.includes(o.toLowerCase()) ? k : -1).filter(k => k >= 0);
        const s0 = $('[data-step="0"]', root);
        $$('.opt', s0).forEach(b => { const on = ans[0].includes(+b.dataset.k); b.classList.toggle('is-picked', on); b.setAttribute('aria-pressed', on); });
        const nx = $('[data-next]', s0); if (nx) nx.disabled = !ans[0].length;
      };
      preselect();
      show(0);
    });
  }

  function booking() {
    $$('[data-booking]').forEach(root => {
      const params = new URLSearchParams(location.search);
      const state = { intent: 'Consultation', clinic: '', date: '', time: '', area: params.get('area') || '' };
      // data-booking="calendar" (homepage): one thing per step — a month calendar (picking a day moves on), then the time slots
      // (picking one moves on), then the clinic, details and confirm; plain data-booking (book-appointment.html): clinic, then a 14-day strip + times
      const cal = root.dataset.booking === 'calendar';
      const order = cal ? ['date', 'time', 'clinic', 'details', 'confirm'] : ['clinic', 'when', 'details', 'confirm'];
      const labels = cal ? ['Date', 'Time', 'Clinic', 'Your details', 'Confirm'] : ['Clinic', 'Date & time', 'Your details', 'Confirm'];
      const CONFIRM = order.length - 1, DONE = order.length;
      const days = []; const d = new Date(); d.setDate(d.getDate() + 1);
      while (days.length < 14) { if (d.getDay() !== 0) days.push(new Date(d)); d.setDate(d.getDate() + 1); }
      const times = ['09:00 – 11:00', '11:00 – 13:00', '13:00 – 15:00', '15:00 – 17:00', '17:00 – 19:00'];
      const fmt = (x) => x.toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'long' });
      // calendar: bookable from tomorrow for 60 days, Monday to Saturday (clinics are closed on Sundays)
      const first = new Date(); first.setHours(0, 0, 0, 0); first.setDate(first.getDate() + 1);
      const last = new Date(first); last.setDate(last.getDate() + 59);
      let view = new Date(first.getFullYear(), first.getMonth(), 1), picked = null;
      const calHTML = () => {
        const y = view.getFullYear(), m = view.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
        const canPrev = new Date(y, m, 0) >= first, canNext = new Date(y, m + 1, 1) <= last;
        let cells = '';
        for (let i = 0; i < lead; i++) cells += '<span class="cal__gap"></span>';
        for (let k = 1; k <= n; k++) {
          const x = new Date(y, m, k), off = x < first || x > last || x.getDay() === 0, on = picked && +x === +picked;
          cells += `<button type="button" class="cal__day${on ? ' is-picked' : ''}${+x === +first ? ' is-first' : ''}${x.getDay() === 0 ? ' is-sun' : ''}" data-cal-day="${+x}"${off ? ' disabled' : ''} aria-label="${fmt(x)}${off ? ' (not available)' : ''}"${on ? ' aria-pressed="true"' : ''}><span>${k}</span></button>`;
        }
        const chev = (dir) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${dir < 0 ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'}"/></svg>`;
        return `<div class="cal__head">
            <p class="cal__title" aria-live="polite"><b>${view.toLocaleDateString('en-IE', { month: 'long' })}</b><span>${y}</span></p>
            <div class="cal__navs"><button type="button" class="cal__nav" data-cal-nav="-1"${canPrev ? '' : ' disabled'} aria-label="Previous month">${chev(-1)}</button>
            <button type="button" class="cal__nav" data-cal-nav="1"${canNext ? '' : ' disabled'} aria-label="Next month">${chev(1)}</button></div></div>
          <div class="cal__week" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(w => `<span>${w}</span>`).join('')}</div>
          <div class="cal__grid">${cells}</div>
          <p class="cal__key" aria-hidden="true"><span><i class="is-first"></i>First available</span><span><i class="is-picked"></i>Your choice</span><span><i class="is-off"></i>Closed</span></p>`;
      };
      // time slots: part of the day + the 2-hour window
      const slotName = (t) => ({ '09': 'Morning', '11': 'Late morning', '13': 'Early afternoon', '15': 'Afternoon', '17': 'Evening' })[t.slice(0, 2)] || '';
      const PANES = {
        clinic: `
          <h2>${cal ? 'Which clinic?' : 'How can we help?'}</h2><p class="hint">${cal ? 'Choose what you would like and your nearest clinic.' : 'Choose what you would like, then your nearest clinic.'}</p>
          <div class="chips" style="margin:0 0 24px">${['Consultation', 'Call back', 'Brochure'].map((x, i) => `<button type="button" class="chip${i ? '' : ' is-active'}" data-intent="${x}">${x}</button>`).join('')}</div>
          <div class="pick-grid">${M.clinics.map(c => `<button type="button" class="pick" data-clinic="${c.city}${c.sub ? ' — ' + c.sub : ''}"><b>${c.city}</b><span>${c.sub || c.country}</span></button>`).join('')}</div>`,
        date: `
          <h2>Pick a day</h2><p class="hint">Choose the day that suits you best. Appointments run Monday to Saturday.</p>
          <div class="cal" data-cal>${calHTML()}</div>`,
        time: `
          <h2>Pick a time</h2><p class="hint">The best time for us to reach you. Our team will confirm the exact appointment.</p>
          <div class="cal-chosen"><span class="cal-chosen__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 11h18"/></svg></span>
            <span class="cal-chosen__text"><small>Your day</small><b data-cal-label></b></span><button type="button" class="cal-chosen__edit" data-cal-change>Change</button></div>
          <div class="cal-times__list">${times.map(t => `<button type="button" class="pick cal-slot" data-time="${t}"><small>${slotName(t)}</small><b>${t}</b></button>`).join('')}</div>`,
        when: `
          <h2>When suits you?</h2><p class="hint">Pick a preferred day and the best time for us to reach you. Our team will confirm the exact appointment.</p>
          <div class="days">${days.map(x => `<button type="button" class="day" data-date="${fmt(x)}"><small>${x.toLocaleDateString('en-IE', { weekday: 'short' })}</small><b>${x.getDate()}</b><em>${x.toLocaleDateString('en-IE', { month: 'short' })}</em></button>`).join('')}</div>
          <div class="pick-grid">${times.map(t => `<button type="button" class="pick" data-time="${t}"><b>${t}</b><span>Mon – Sat</span></button>`).join('')}</div>`,
        details: `
          <h2>Your details</h2><p class="hint">No GP referral needed. We will only use these details to arrange your appointment.</p>
          <div class="field-row"><div class="field"><label for="bk-name">Full name</label><input id="bk-name" name="name" autocomplete="name" required><p class="field__err">Please enter your name.</p></div><div class="field"><label for="bk-phone">Phone number</label><input id="bk-phone" name="phone" type="tel" autocomplete="tel" required data-phone></div></div>
          <div class="field"><label for="bk-email">Email</label><input id="bk-email" name="email" type="email" autocomplete="email" required><p class="field__err">Please enter a valid email address.</p></div>
          <div class="field"><label for="bk-msg">Anything we should know? (optional)</label><textarea id="bk-msg" name="message" placeholder="Where is the pain, and how long have you had it?">${state.area ? 'Area of concern: ' + state.area : ''}</textarea></div>`,
        confirm: `
          <h2>Check and confirm</h2><p class="hint">We will call you to confirm your appointment. Please give at least 48 hours' notice if you need to cancel.</p>
          <div class="summary" data-summary></div>
          <p class="proto-note">Design prototype — this form is not yet connected, so nothing is sent when you confirm.</p>`
      };
      root.classList.add('form');
      if (cal) root.classList.add('form--cal');
      root.innerHTML = `
        <ol class="form__steps">${labels.map((l, i) => `<li data-s="${i}">${i + 1}<span> · ${l}</span></li>`).join('')}</ol>
        ${order.map((k, i) => `<div class="form__pane" data-pane="${i}" data-key="${k}">${PANES[k]}
        </div>`).join('')}
        <div class="form__pane" data-pane="${DONE}">
          <div class="success">
            <svg class="success__tick" viewBox="0 0 92 92"><circle cx="46" cy="46" r="41"/><path d="M29 47l12 12 23-25"/></svg>
            <h2>Thank you, <span data-first></span>.</h2>
            <p class="hint" style="max-width:44ch;margin:0">Your request has been received. A member of our team will call you during your chosen time window to confirm the details.</p>
            <div class="summary" data-summary style="width:100%;text-align:left"></div>
            <a class="btn btn--ghost" href="index.html">Back to home</a>
          </div>
        </div>
        <div class="form__nav"><button type="button" class="quiz__back" data-prev>← Back</button><button type="button" class="btn btn--plasma" data-next>Continue ${ICON.arrow}</button></div>`;
      phones(root);
      let pane = 0, auto = 0;
      const nextBtn = $('[data-next]', root), prevBtn = $('[data-prev]', root);
      const summary = () => {
        const rows = [['Request', state.intent], ['Clinic', state.clinic], ['Preferred day', state.date], ['Best time', state.time], ['Name', $('#bk-name', root).value], ['Phone', $('input[name=phone]', root).dataset.display || $('#bk-phone', root).value], ['Email', $('#bk-email', root).value]];
        $$('[data-summary]', root).forEach(s => s.innerHTML = rows.map(r => `<div><span>${r[0]}</span><b>${String(r[1]).replace(/</g, '&lt;')}</b></div>`).join(''));
      };
      const show = (n) => {
        clearTimeout(auto);
        pane = n;
        $$('.form__pane', root).forEach(p => p.classList.toggle('is-active', +p.dataset.pane === n));
        $$('.form__steps li', root).forEach(li => { li.classList.toggle('is-active', +li.dataset.s === n); li.classList.toggle('is-done', +li.dataset.s < n || n === DONE); });
        prevBtn.style.visibility = n > 0 && n < DONE ? 'visible' : 'hidden';
        $('.form__nav', root).style.display = n === DONE ? 'none' : 'flex';
        // calendar steps move on by themselves once something is picked, so no Continue button there (it returns after Back)
        nextBtn.style.display = cal && (order[n] === 'date' && !state.date || order[n] === 'time' && !state.time) ? 'none' : '';
        nextBtn.firstChild.textContent = n === CONFIRM ? 'Confirm request ' : 'Continue ';
        if (n >= CONFIRM) summary();
        if (n === DONE) $('[data-first]', root).textContent = ($('#bk-name', root).value.trim().split(' ')[0] || 'and see you soon');
        if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      const later = (fn) => { clearTimeout(auto); auto = setTimeout(fn, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380); };
      const valid = () => {
        const k = order[pane];
        if (k === 'clinic') return !!state.clinic;
        if (k === 'date') return !!state.date;
        if (k === 'time') return !!state.time;
        if (k === 'when') return state.date && state.time;
        if (k === 'details') { let ok = true; $$('[required]', root).forEach(i => { const good = i.checkValidity() && i.value.trim(); i.closest('.field').classList.toggle('is-error', !good); if (!good) ok = false; }); return ok; }
        return true;
      };
      const nudge = () => { nextBtn.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 320 }); };
      root.addEventListener('click', e => {
        const t = e.target;
        const pickOne = (sel, key, attr) => { const b = t.closest(sel); if (!b) return false; state[key] = b.dataset[attr]; $$(sel, root).forEach(x => x.classList.toggle(sel.startsWith('.chip') ? 'is-active' : 'is-picked', x === b)); return true; };
        if (pickOne('.chip[data-intent]', 'intent', 'intent')) return;
        if (pickOne('.pick[data-clinic]', 'clinic', 'clinic')) return;
        if (pickOne('.day', 'date', 'date')) return;
        const nav = t.closest('[data-cal-nav]');
        if (nav && !nav.disabled) {
          const dir = nav.dataset.calNav; view = new Date(view.getFullYear(), view.getMonth() + +dir, 1); $('[data-cal]', root).innerHTML = calHTML();
          const again = $(`[data-cal-nav="${dir}"]`, root); (again && !again.disabled ? again : $('.cal__day:not([disabled])', root))?.focus();   // keep keyboard focus in the calendar
          return;
        }
        const cd = t.closest('[data-cal-day]');
        if (cd && !cd.disabled) {
          const was = state.date;
          picked = new Date(+cd.dataset.calDay); state.date = fmt(picked);
          if (was !== state.date) { state.time = ''; $$('.cal-slot', root).forEach(x => x.classList.remove('is-picked')); }   // a new day: choose its time again
          $('[data-cal]', root).innerHTML = calHTML();
          $(`[data-cal-day="${+picked}"]`, root)?.focus();
          $('[data-cal-label]', root).textContent = state.date;
          later(() => { show(order.indexOf('time')); $('.cal-slot', root)?.focus({ preventScroll: true }); });
          return;
        }
        if (t.closest('[data-cal-change]')) { show(order.indexOf('date')); return; }
        if (t.closest('.pick[data-time]')) {
          pickOne('.pick[data-time]', 'time', 'time');
          if (cal) later(() => show(order.indexOf('clinic')));
          return;
        }
        if (t.closest('[data-next]')) { if (valid()) show(pane + 1); else nudge(); }
        if (t.closest('[data-prev]')) show(pane - 1);
      });
      show(0);
    });
  }

  /* ---------------- Motion ---------------- */
  function reveals() {
    const els = $$('.reveal, .img-reveal');
    if (reduced || !('IntersectionObserver' in window)) return els.forEach(e => e.classList.add('is-in'));
    const io = new IntersectionObserver(entries => entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(e => io.observe(e));
  }

  function counters() {
    const els = $$('[data-count]');
    const run = (el) => {
      const end = +el.dataset.count, t0 = performance.now(), dur = 1900;
      const tick = (t) => { const p = clamp((t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - p, 4))); el.textContent = v.toLocaleString('en-IE'); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    };
    if (reduced) return els.forEach(el => el.textContent = (+el.dataset.count).toLocaleString('en-IE'));
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } }), { threshold: .5 });
    els.forEach(e => io.observe(e));
  }

  function scrollFx() {
    const words = $$('[data-words]');
    words.forEach(el => { el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' '); });
    const prog = $$('[data-progress]'), par = reduced ? [] : $$('[data-parallax]');
    if (reduced) { $$('.w').forEach(w => w.classList.add('is-on')); }
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = innerHeight;
      if (!reduced) words.forEach(el => {
        const r = el.getBoundingClientRect(), p = clamp((vh * .88 - r.top) / (vh * .55 + r.height * .5));
        const ws = el.children, n = Math.round(p * ws.length);
        for (let i = 0; i < ws.length; i++) ws[i].classList.toggle('is-on', i < n);
      });
      prog.forEach(el => {
        const r = el.getBoundingClientRect();
        const vertical = el.dataset.progress === 'v' || innerWidth <= 860;
        const p = vertical ? clamp((vh * .62 - r.top) / r.height) : clamp((vh * .92 - r.top) / (vh * .5));
        el.style.setProperty('--p', p.toFixed(3));
        const steps = $$('[data-step-on]', el);
        steps.forEach((s, i) => s.classList.toggle('is-on', p >= (vertical ? (s.offsetTop / Math.max(1, el.offsetHeight)) + .02 : (i + .25) / steps.length)));
      });
      par.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        const off = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.parallax || .1);
        el.style.transform = `translate3d(0, ${off.toFixed(1)}px, 0)`;
      });
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
    update();
  }

  function videos() {
    $$('video[data-src]').forEach(v => {
      if (reduced) return v.remove();
      const load = () => { v.src = v.dataset.src; v.addEventListener('canplay', () => { v.classList.add('is-ready'); v.play().catch(() => {}); }, { once: true }); v.load(); };
      if (v.dataset.lazy !== undefined) {
        const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { load(); io.disconnect(); } }, { rootMargin: '300px' });
        io.observe(v);
      } else if (document.readyState === 'complete') load(); else addEventListener('load', load);
    });
  }

  /* Floating cells canvas for dark page heroes */
  function cells() {
    $$('canvas[data-cells]').forEach(cv => {
      const ctx = cv.getContext('2d'); let w, h, dpr, items = [], raf = null, mx = .5, my = .5;
      const size = () => { dpr = Math.min(devicePixelRatio || 1, 1.5); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
      const make = () => { const n = Math.round(clamp(w / 60, 10, 26)); items = Array.from({ length: n }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, r: 14 + Math.random() * Math.random() * 90, vx: (Math.random() - .5) * .22, vy: -.05 - Math.random() * .2, gold: i % 3 !== 0, a: .12 + Math.random() * .35, ph: Math.random() * 6.28, z: .3 + Math.random() })); };
      const draw = (t) => {
        ctx.clearRect(0, 0, w, h);
        for (const c of items) {
          c.x += c.vx; c.y += c.vy; if (c.y < -c.r * 2) { c.y = h + c.r * 2; c.x = Math.random() * w; } if (c.x < -c.r * 2) c.x = w + c.r; if (c.x > w + c.r * 2) c.x = -c.r;
          const px = c.x + (mx - .5) * 40 * c.z, py = c.y + (my - .5) * 24 * c.z + Math.sin(t / 1400 + c.ph) * 6;
          const col = c.gold ? '0,142,207' : '90,165,235';
          const g = ctx.createRadialGradient(px - c.r * .25, py - c.r * .25, c.r * .1, px, py, c.r);
          g.addColorStop(0, `rgba(${col},${c.a * .1})`); g.addColorStop(.72, `rgba(${col},${c.a * .28})`); g.addColorStop(.94, `rgba(${col},${c.a * .9})`); g.addColorStop(1, `rgba(${col},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, c.r, 0, 6.283); ctx.fill();
          ctx.fillStyle = `rgba(${col},${c.a * .5})`; ctx.beginPath(); ctx.arc(px + c.r * .15, py + c.r * .1, c.r * .28, 0, 6.283); ctx.fill();
        }
        raf = requestAnimationFrame(draw);
      };
      size(); make();
      if (reduced) { draw(0); cancelAnimationFrame(raf); return; }
      addEventListener('resize', () => { size(); make(); });
      cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; });
      new IntersectionObserver(([en]) => { cancelAnimationFrame(raf); if (en.isIntersecting) raf = requestAnimationFrame(draw); }).observe(cv);
    });
  }

  /* A label that follows the pointer over draggable / readable areas */
  function cursor() {
    if (reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const el = document.createElement('div'); el.className = 'cursor'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<span></span>';
    document.body.appendChild(el);
    let x = 0, y = 0, tx = 0, ty = 0, raf = null, on = false;
    const loop = () => { x += (tx - x) * .22; y += (ty - y) * .22; el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`; raf = Math.abs(tx - x) + Math.abs(ty - y) > .2 ? requestAnimationFrame(loop) : null; };
    addEventListener('pointermove', e => {
      tx = e.clientX; ty = e.clientY;
      const t = e.target.closest ? e.target.closest('[data-cursor]') : null;
      if (t && !on) { x = tx; y = ty; }
      if (t) el.firstChild.textContent = t.dataset.cursor;
      on = !!t; el.classList.toggle('is-on', on);
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { on = false; el.classList.remove('is-on'); });
    addEventListener('pointerdown', () => el.classList.remove('is-on'));
  }


  /* ---------------- Boot ---------------- */

  chrome(); marquee(); bodymap(); prp(); doctors(); quotes(); lists(); clinics(); faq(); candidate(); quiz(); booking();
  reveals(); counters(); scrollFx(); videos(); cells(); cursor();
  $$('.rail[id]').forEach(el => { if (!el.dataset.doctors) dragRail(el); });
  if (location.hash) setTimeout(() => { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }, 60);
})();
