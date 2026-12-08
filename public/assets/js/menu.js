/* Medica website: header menu + page links.
   1) links between the Version A pages (index.html, treatments.html, ...) go to their WordPress pages
      (window.MEDICA_WP.pages, printed by the page template); anything not in WordPress goes to medicastemcells.com,
   2) the flat header links are replaced with the dropdown / mega menu from the animated landing design,
      built from the same content the Version A pages use. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const M = window.MEDICA || {};
  const WP = (window.MEDICA_WP && window.MEDICA_WP.pages) || {};
  const STATIC = !!(window.MEDICA_WP && window.MEDICA_WP.static);
  const SITE = "https://medicastemcells.com";
  const FALLBACK = { "index.html": "/", "book-appointment.html": "/book-appointment/", "approach.html": "/our-approach/", "doctors.html": "/doctors/", "results.html": "/testimonials/", "clinics.html": "/contact-us/", "faq.html": "/faq/", "publications.html": "/publications/", "articles.html": "/articles/", "am-i-candidate.html": "/candidate-form/", "treatments.html": "/regenerative-therapy-non-surgical/", "knee-surgery-alternative.html": "/knee-surgery-alternative/" };
  // condition pages built by .claude/build-conditions.ps1 (same names as the live pages on medicastemcells.com)
  const CONDITION_PAGES = ["knee-arthritis-osteoarthritis", "knee-meniscus-treatment", "acl-injury-treatment-without-surgery", "hip-surgery-alternative",
    "osteoarthritis-treatment", "hip-bursitis-treatment", "shoulder-surgery-alternative", "rotator-cuff-tear", "shoulder-labrum-slap-tear", "shoulder-impingement",
    "frozen-shoulder", "shoulder-arthritis-treatment", "elbow-pain-treatment", "tennis-and-golfers-elbow", "elbow-bursitis", "elbow-arthritis-osteoarthritis",
    "thumb-osteoarthritis", "trigger-thumb-finger", "de-quervains-tenosynovitis", "plantar-fasciitis", "ankle-ligament-tears", "ankle-tendon-tears",
    "arthritis-osteoarthritis", "back-pain-treatment", "sports-injury-treatment", "joint-preservation-treatment"];
  // pages that have no live page of their own yet: point WordPress links at the closest live page
  const LIVE_NAME = { "hip-labrum-tear": "hip-surgery-alternative", "hip-tendon-tears": "hip-surgery-alternative", "radial-tenosynovitis": "de-quervains-tenosynovitis" };
  // static site: pages are compared by file name; WordPress: by URL path
  const here = STATIC ? (location.pathname.split("/").pop() || "index.html") : location.pathname.replace(/\/?$/, "/");
  const chev = '<svg class="mx-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const out = '<svg class="mx-out" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>';

  /* ---------- 1. link resolution ---------- */
  function mapHref(h) {
    const m = /^(?:\.\/)?([a-z0-9-]+\.html)(\?[^#]*)?(#.*)?$/.exec(h || "");
    if (!m) return null;
    const [, file, query = "", hash = ""] = m; // keep ?query (e.g. book-appointment.html?area=Knees pre-fills the form)
    // static site: every page is a sibling .html file, so any page name links to itself (new pages need no setup)
    if (STATIC) return file === here && hash && !query ? hash : file + query + hash;
    if (WP[file]) return WP[file] === here && hash && !query ? hash : WP[file] + query + hash;
    if (file === "results.html" && hash === "#research") return SITE + "/publications/";
    if (FALLBACK[file]) return SITE + FALLBACK[file];
    // condition pages are named after their page on medicastemcells.com (hip-surgery-alternative.html -> /hip-surgery-alternative/)
    const slug = file.replace(/\.html$/, "");
    if (LIVE_NAME[slug]) return SITE + "/" + LIVE_NAME[slug] + "/" + hash;
    if (CONDITION_PAGES.includes(slug)) return SITE + "/" + slug + "/" + hash;
    // article pages (built by .claude/build-articles.cjs) share their name with the live post: /<slug>/
    if (/^[a-z0-9]+(-[a-z0-9]+){2,}$/.test(slug)) return SITE + "/" + slug + "/" + hash;
    return null;
  }
  const url = (h) => mapHref(h) || (/^https?:|^#/.test(h) ? h : SITE + "/" + String(h).replace(/^\/+/, ""));
  // only write when the address changes (writing the same value would re-trigger the observer forever)
  const fixLink = (a) => { const h = a.getAttribute("href"), to = mapHref(h); if (to && to !== h) a.setAttribute("href", to); };
  $$("a[href]").forEach(fixLink);
  new MutationObserver((list) => {
    for (const r of list) {
      if (r.type === "attributes" && r.target.tagName === "A") fixLink(r.target);
      r.addedNodes && r.addedNodes.forEach((n) => { if (n.nodeType !== 1) return; if (n.tagName === "A") fixLink(n); $$("a[href]", n).forEach(fixLink); });
    }
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["href"] });

  // anchors the menu points at (sections that have no id in the Version A markup)
  [["[data-therapies]", "therapies"], ["[data-prp]", "prp"], ["[data-quote-grid]", "stories"], ["[data-articles]", "articles"]].forEach(([sel, id]) => {
    const el = $(sel); if (!el || document.getElementById(id)) return;
    (el.closest("section") || el).id = id;
  });
  if (location.hash) setTimeout(() => { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }, 120);

  /* ---------- menu content (from the same data as the pages) ---------- */
  const CONDITIONS = (M.areas || []).map((a) => ({ g: a.name, href: "treatments.html#" + a.key, links: a.conditions.map((c) => [c[0], c[2] || "treatments.html#" + a.key]) }));
  // phone menu: the same two extra groups as the desktop mega menu (no "Therapies" group)
  const SPORT_PG = "sports-injury-treatment.html", JOINT_PG = "joint-preservation-treatment.html";
  CONDITIONS.push({ g: "Sport", href: SPORT_PG, links: [["Sports injury treatment", SPORT_PG]] });
  CONDITIONS.push({ g: "Joint preservation", href: JOINT_PG, links: [["Joint preservation treatment", JOINT_PG]] });  const IC = {
    grid: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    steps: '<path d="M4 18h4v-4h4v-4h4V6h4"/>',
    vial: '<path d="M9 3h6M10 3v13a2 2 0 0 0 4 0V3M10 10h4"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 5v16M9 7h6"/>',
    doc: '<path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.7c0 1.8-2.4 2.3-2.4 3.8M12 17h.01"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 10"/>',
    cal: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    quote: '<path d="M7 7h4v5c0 2.5-1.5 4-4 5M14 7h4v5c0 2.5-1.5 4-4 5"/>',
    play: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>',
    pin: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    move: '<circle cx="13" cy="4" r="2"/><path d="M8 21l3-7 3 3v4M7 12l3-4h4l3 4"/>',
  };
  const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || IC.grid}</svg>`;
  const MENU = [
    { label: "Conditions Treated", mega: true },
    { label: "Procedures", href: "treatments.html#therapies", children: [
      ["Non-surgical Regenerative Therapy", "https://medicastemcells.com/regenerative-therapy-non-surgical/", "Your own cells to support natural healing", "drop"],
      ["Platelet Rich Plasma Therapy", "https://medicastemcells.com/platelet-rich-plasma-prp-therapy/", "Concentrated platelets from your own blood", "vial"],
      ["Aesthetics", "https://medicastemcells.com/aesthetics/", "Regenerative skin and hair treatments", "spark"],
      ["Physiotherapy", "https://medicastemcells.com/physiotherapy/", "Guided rehabilitation and recovery", "move"]] },
    { label: "Treatments", href: "treatments.html", children: [
      ["All treatments", "treatments.html", "Every condition we treat, by body area", "grid"],
      ["Therapies we offer", "treatments.html#therapies", "PRP, regenerative therapy, physio and more", "drop"],
      ["Our approach", "approach.html", "Our five-step, joined-up treatment plan", "steps"],
      ["How PRP works", "approach.html#prp", "Draw, spin, concentrate, inject", "vial"]] },
    { label: "Results", href: "results.html", children: [
      ["Patient stories", "patient-stories.html", "Real feedback from people we have treated", "heart"],
      ["Video Testimonials", "video-testimonials.html", "Watch patients share their treatment stories", "play"],
      ["Podcast Testimonials", "podcast-testimonials.html", "Listen to patients talk about their recovery", "mic"]] },
    { label: "Resources", href: "resources.html", children: [
      ["FAQs", "faq.html", "Straight answers before you decide", "help"],
      ["Research & studies", "publications.html", "Published studies behind our treatments", "book"],
      ["Articles & insights", "articles.html", "Expert guides and practical tips", "doc"]] },
    { label: "Clinics", href: "clinics.html", children: [
      ["Our clinics", "clinics.html", "Locations across Ireland and the UK", "pin"],
      ["Am I a candidate?", "am-i-candidate.html", "Four quick questions, instant guidance", "check"],
      ["Book a consultation", "book-appointment.html", "Pick a clinic and a time that suits you", "cal"]] },
    { label: "Doctors", href: "doctors.html" },
  ];
  const pathOf = (h) => { const r = url(h); return r.startsWith("#") ? here : r.split("#")[0]; };
  const isCurrent = (m) => [m.href, ...(m.children || []).map((c) => c[1])].filter(Boolean).some((h) => pathOf(h) === here && !/^index\.html/.test(h))
    || (m.mega && pathOf("treatments.html") === here);

  /* ---------- 2. desktop dropdowns + mega menu ---------- */
  const header = $(".site-header");
  const nav = header && $(".main-nav", header);
  if (nav) {
    const arrowR = '<svg class="mx-arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    const chevR = '<svg class="mx-area__chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    nav.classList.add("mx-nav");
    nav.innerHTML = MENU.map((m) => {
      const cur = isCurrent(m) ? " is-current" : "", aria = cur && !m.mega ? ' aria-current="page"' : "";
      if (m.mega) return `<div class="mx-item${cur}" data-mega><button type="button" class="mx-link" aria-expanded="false" aria-controls="mx-mega">${m.label}${chev}</button></div>`;
      if (m.children) return `<div class="mx-item${cur}"><a class="mx-link" href="${url(m.href)}" aria-haspopup="true"${aria}>${m.label}${chev}</a>
        <div class="mx-dd"><div class="mx-dd__card">${m.children.map(([t, h, d, ic]) => `<a class="mx-dd__item" href="${url(h)}"><span class="mx-ico">${icon(ic)}</span><span class="mx-dd__txt"><b>${t}</b><small>${d || ""}</small></span>${arrowR}</a>`).join("")}</div></div></div>`;
      return `<div class="mx-item${cur}"><a class="mx-link" href="${url(m.href)}"${aria}>${m.label}</a></div>`;
    }).join("");

    // mega menu data: body areas (+ therapies) with their conditions and a photo
    const imgBase = ((M.areas && M.areas[0] && M.areas[0].img) || "").replace(/[^/]*$/, "");
    const AREAS = (M.areas || []).map((a) => ({ k: a.key, name: a.name, blurb: a.blurb, img: a.img, href: "treatments.html#" + a.key, items: a.conditions.map((c) => [c[0], c[1], c[2]]) }));
    // extra entries in the left list: Sports and Joint (pages: sports injury treatment, joint preservation treatment on medicastemcells.com)
    const SPORT = "sports-injury-treatment.html", JOINT = "joint-preservation-treatment.html";
    AREAS.push({ k: "sport", name: "Sports", kicker: "Sports injury treatment", img: imgBase + "hero-poster.webp", href: SPORT,
      blurb: "Non-surgical care for sprains, strains and overuse injuries in active people, from football and hurling to golf, running and the gym.",
      items: [
        ["Shoulder injuries", "Rotator cuff injury, impingement and frozen shoulder.", SPORT],
        ["Elbow injuries", "Tennis, golfer's and pitcher's elbow.", SPORT],
        ["Knee injuries", "Runner's knee and pain from meniscal tears.", SPORT],
        ["Leg injuries", "Groin pull and hamstring strain.", SPORT],
        ["Ankle & foot injuries", "Ankle sprain, Achilles tendinitis and plantar fasciitis.", SPORT],
        ["Bursitis & tendinitis", "Inflamed bursae and tendons from repeated strain.", SPORT]] });
    AREAS.push({ k: "joint", name: "Joint", kicker: "Joint preservation treatment", img: imgBase + "life-garden.webp", href: JOINT,
      blurb: "Early, proactive care that aims to protect your natural joints, slow wear and delay the need for joint replacement.",
      items: [
        ["What is joint preservation?", "Protecting your natural joints for life.", JOINT],
        ["Early arthritis prevention", "Why acting early on joint wear matters.", JOINT],
        ["Who can benefit", "Active people, early arthritis and past joint injuries.", JOINT],
        ["Physiotherapy & movement correction", "Strength, alignment and lifestyle-based strategies.", JOINT],
        ["PRP, BMAC & Lipogems", "Regenerative medicine for joint health.", JOINT],
        ["Preventing joint replacement", "Options to consider before surgery.", JOINT]] });    const first = (s) => (s || "").split(/(?<=\.)\s/)[0];
    const phone = (M.phone && M.phone.ie) || "";

    const mega = document.createElement("div");
    mega.className = "mx-mega"; mega.id = "mx-mega";
    mega.innerHTML = `<div class="mx-mega__card">
      <div class="mx-areas" role="tablist" aria-label="Body areas" aria-orientation="vertical"><span class="mx-areas__ind" aria-hidden="true"></span>
        ${AREAS.map((a, i) => `<button type="button" role="tab" class="mx-area${i ? "" : " is-active"}" data-k="${a.k}" aria-selected="${!i}"><span class="mx-area__no">${String(i + 1).padStart(2, "0")}</span><span class="mx-area__name">${a.name}</span><span class="mx-area__count">${a.items.length}</span>${chevR}</button>`).join("")}
        <a class="mx-areas__all" href="${url("treatments.html")}">All treatments ${arrowR}</a>
      </div>
      <div class="mx-panes">${AREAS.map((a, i) => `
        <div class="mx-pane${i ? "" : " is-active"}" data-k="${a.k}" role="tabpanel">
          <div class="mx-pane__head"><div><span class="mx-kicker">${a.kicker || (a.k === "therapies" ? "What we offer" : "Conditions we treat")}</span><h4>${a.name}</h4><p>${first(a.blurb)}</p></div>
            <a class="mx-pane__all" href="${url(a.href)}">Explore ${a.name.toLowerCase()} ${arrowR}</a></div>
          <div class="mx-conds">${a.items.map(([t, d, h], j) => `<a class="mx-cond" href="${url(h || a.href)}" style="--j:${j}"><span class="mx-cond__txt"><b>${t}</b><small>${d}</small></span>${arrowR}</a>`).join("")}</div>
        </div>`).join("")}
      </div>
      <aside class="mx-promo">
        <div class="mx-promo__imgs">${AREAS.map((a, i) => `<img src="${a.img}" alt="" loading="lazy" data-k="${a.k}"${i ? "" : ' class="is-active"'}>`).join("")}</div>
        <div class="mx-promo__body"><span class="mx-kicker">Not sure where to start?</span><h4>Find out if regenerative treatment is right for you</h4>
          <a class="mx-promo__btn" href="${url("am-i-candidate.html")}">Am I a candidate? ${arrowR}</a>
          ${phone ? `<a class="mx-promo__tel" href="tel:${phone.replace(/\(0\)/g, "").replace(/[^+\d]/g, "")}">or call ${phone}</a>` : ""}</div>
      </aside>
    </div>`;
    header.appendChild(mega);

    // switch body area: list highlight slides, pane and photo cross-fade
    const areaBtns = $$(".mx-area", mega), ind = $(".mx-areas__ind", mega);
    const moveInd = (b) => { ind.style.transform = `translateY(${b.offsetTop}px)`; ind.style.height = b.offsetHeight + "px"; };
    const showArea = (k) => {
      areaBtns.forEach((b) => { const on = b.dataset.k === k; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", on); if (on) moveInd(b); });
      $$(".mx-pane", mega).forEach((p) => p.classList.toggle("is-active", p.dataset.k === k));
      $$(".mx-promo__imgs img", mega).forEach((im) => im.classList.toggle("is-active", im.dataset.k === k));
    };
    let hov;
    areaBtns.forEach((b, i) => {
      b.addEventListener("mouseenter", () => { clearTimeout(hov); hov = setTimeout(() => showArea(b.dataset.k), 70); });
      b.addEventListener("click", () => showArea(b.dataset.k));
      b.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0; if (!d) return;
        e.preventDefault(); const n = areaBtns[(i + d + areaBtns.length) % areaBtns.length]; n.focus(); showArea(n.dataset.k);
      });
    });
    $(".mx-areas", mega).addEventListener("mouseleave", () => clearTimeout(hov));

    const megaItem = $("[data-mega]", nav), megaBtn = $(".mx-link", megaItem);
    let t;
    const closeAll = () => { $$(".mx-item.is-open", nav).forEach((i) => i.classList.remove("is-open")); mega.classList.remove("is-open"); header.classList.remove("mx-open"); megaBtn.setAttribute("aria-expanded", "false"); };
    const openMega = () => { closeAll(); mega.classList.add("is-open"); megaItem.classList.add("is-open"); header.classList.add("mx-open"); megaBtn.setAttribute("aria-expanded", "true"); requestAnimationFrame(() => moveInd($(".mx-area.is-active", mega))); };
    $$(".mx-item", nav).forEach((item) => {
      const isMega = item === megaItem, hasDD = isMega || $(".mx-dd", item);
      if (!hasDD) return;
      item.addEventListener("mouseenter", () => { clearTimeout(t); if (isMega) openMega(); else { closeAll(); item.classList.add("is-open"); header.classList.add("mx-open"); } });
      item.addEventListener("mouseleave", () => { t = setTimeout(closeAll, 200); });
      if (!isMega) item.addEventListener("focusin", () => { closeAll(); item.classList.add("is-open"); header.classList.add("mx-open"); });
    });
    megaBtn.addEventListener("click", () => (mega.classList.contains("is-open") ? closeAll() : openMega()));
    mega.addEventListener("mouseenter", () => clearTimeout(t));
    mega.addEventListener("mouseleave", () => { t = setTimeout(closeAll, 200); });
    mega.addEventListener("click", (e) => { if (e.target.closest("a")) closeAll(); });
    document.addEventListener("click", (e) => { if (!e.target.closest(".mx-item, .mx-mega")) closeAll(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
  }

  /* ---------- 3. mobile menu: expandable groups ---------- */
  const mnav = $(".mobile-menu nav");
  if (mnav) {
    let i = 0;
    const group = (title, inner) => `<div class="mx-mgroup" style="--i:${i++}"><button type="button" class="mx-mhead" aria-expanded="false">${title}${chev}</button><div class="mx-msub"><div>${inner}</div></div></div>`;
    const link = (label, href) => `<a href="${url(href)}" style="--i:${i++}">${label}<small>${out}</small></a>`;
    mnav.innerHTML =
      group("Conditions Treated", CONDITIONS.map((c) => `<h6>${c.g}</h6>${c.links.map(([t, h]) => `<a href="${url(h)}">${t}</a>`).join("")}`).join("")) +
      MENU.filter((m) => m.children).map((m) => group(m.label, m.children.map(([t, h]) => `<a href="${url(h)}">${t}</a>`).join(""))).join("") +
      MENU.filter((m) => !m.children && !m.mega).map((m) => link(m.label, m.href)).join("");
    $$(".mx-mhead", mnav).forEach((b) => b.addEventListener("click", () => {
      const g = b.parentElement, open = !g.classList.contains("is-open");
      $$(".mx-mgroup.is-open", mnav).forEach((x) => { x.classList.remove("is-open"); $(".mx-mhead", x).setAttribute("aria-expanded", "false"); });
      g.classList.toggle("is-open", open); b.setAttribute("aria-expanded", open);
    }));
    // close the mobile menu after following a link (incl. in-page anchors)
    mnav.addEventListener("click", (e) => {
      if (!e.target.closest(".mx-msub a, nav > a")) return;
      document.documentElement.classList.remove("menu-open"); document.body.style.overflow = "";
      const burger = $(".burger"); if (burger) burger.setAttribute("aria-expanded", "false");
    });
  }
})();
