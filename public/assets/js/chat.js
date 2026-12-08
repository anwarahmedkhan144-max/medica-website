/* Medica website: chat widget with two panels.
   1) "Chat"  — a guided assistant that answers from the site content in data.js (window.MEDICA):
                FAQs, body areas, clinics, doctors and contact details. No server or AI service needed.
   2) "Request a callback" — a short enquiry form. PROTOTYPE: like book-appointment.html it shows a thank-you
                message but does not send anything yet (connect it to email / a form service before going live).
   Load after data.js. Works on the static site and on WordPress (wp-chat.js). */
(() => {
  "use strict";
  const M = window.MEDICA;
  if (!M || document.querySelector(".mchat")) return;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s).toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9ąćęłńóśźż\s]/g, " ").replace(/\s+/g, " ").trim();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const I = {
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    send: '<path d="M4 12h15M13 6l6 6-6 6"/>',
    phone: '<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    pin: '<path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    form: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    check: '<path d="M5 12l5 5L20 7"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>'
  };
  const svg = (k, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;

  /* ---------- markup ---------- */
  const root = document.createElement("div");
  root.className = "mchat";
  root.innerHTML = `
    <button class="mchat__launch" type="button" aria-expanded="false" aria-controls="mchat-panel">
      <span class="mchat__launch-icon">${svg("chat", "is-chat")}${svg("close", "is-close")}</span>
      <span class="mchat__launch-label">Questions? Chat with us</span>
      <i class="mchat__badge" aria-hidden="true">1</i>
    </button>
    <section class="mchat__panel" id="mchat-panel" role="dialog" aria-modal="false" aria-labelledby="mchat-title" hidden>
      <header class="mchat__head">
        <div class="mchat__who">
          <span class="mchat__avatar" aria-hidden="true">${svg("spark")}</span>
          <div><b id="mchat-title">Medica Assistant</b><small><i></i>Patient team · ${esc(M.hours || "Mon – Sat")}</small></div>
        </div>
        <button class="mchat__x" type="button" aria-label="Close chat">${svg("close")}</button>
      </header>
      <div class="mchat__tabs" role="tablist" aria-label="Chat options">
        <button class="mchat__tab is-active" role="tab" id="mchat-tab-chat" aria-controls="mchat-chat" aria-selected="true" data-tab="chat">${svg("chat")} Chat</button>
        <button class="mchat__tab" role="tab" id="mchat-tab-form" aria-controls="mchat-form" aria-selected="false" tabindex="-1" data-tab="form">${svg("form")} Request a callback</button>
        <span class="mchat__tab-ink" aria-hidden="true"></span>
      </div>

      <div class="mchat__body is-active" id="mchat-chat" role="tabpanel" aria-labelledby="mchat-tab-chat">
        <div class="mchat__log" aria-live="polite"></div>
        <div class="mchat__chips" aria-label="Suggested questions"></div>
        <form class="mchat__input" autocomplete="off">
          <label class="sr-only" for="mchat-q">Type your question</label>
          <input id="mchat-q" type="text" placeholder="Type your question…" maxlength="300">
          <button type="submit" aria-label="Send">${svg("send")}</button>
        </form>
        <p class="mchat__note">General information only — not medical advice. Suitability is confirmed at a consultation.</p>
      </div>

      <div class="mchat__body" id="mchat-form" role="tabpanel" aria-labelledby="mchat-tab-form" hidden>
        <form class="mchat__form" novalidate>
          <p class="mchat__intro">Leave your details and a member of our patient team will call you back, usually within one working day.</p>
          <div class="mchat__field"><label for="mc-name">Full name</label><input id="mc-name" name="name" required autocomplete="name"></div>
          <div class="mchat__row">
            <div class="mchat__field"><label for="mc-phone">Phone</label><input id="mc-phone" name="phone" type="tel" required autocomplete="tel" placeholder="+353 …"></div>
            <div class="mchat__field"><label for="mc-country">Country</label>
              <select id="mc-country" name="country"><option>Ireland</option><option>United Kingdom</option><option>Other</option></select></div>
          </div>
          <div class="mchat__field"><label for="mc-email">Email <span>(optional)</span></label><input id="mc-email" name="email" type="email" autocomplete="email"></div>
          <fieldset class="mchat__field"><legend>Where is the pain? <span>(choose all that apply)</span></legend>
            <div class="mchat__picks">${M.areas.map((a) => `<label class="mchat__pick"><input type="checkbox" name="area" value="${esc(a.name)}"><span>${esc(a.name)}</span></label>`).join("")}<label class="mchat__pick"><input type="checkbox" name="area" value="Other"><span>Other</span></label></div>
          </fieldset>
          <fieldset class="mchat__field"><legend>Best time to call</legend>
            <div class="mchat__picks">${["Morning", "Afternoon", "Evening", "Any time"].map((t, i) => `<label class="mchat__pick"><input type="radio" name="time" value="${t}"${i === 3 ? " checked" : ""}><span>${t}</span></label>`).join("")}</div>
          </fieldset>
          <div class="mchat__field"><label for="mc-msg">Message <span>(optional)</span></label><textarea id="mc-msg" name="message" rows="3" placeholder="Anything we should know?"></textarea></div>
          <label class="mchat__consent"><input type="checkbox" name="consent" required><span>I agree to be contacted about my enquiry.</span></label>
          <p class="mchat__err" role="alert" hidden></p>
          <div class="mchat__submit-bar"><button class="mchat__submit" type="submit"><span>Request my callback</span>${svg("send")}</button></div>
        </form>
        <div class="mchat__done" hidden>
          <span class="mchat__done-tick">${svg("check")}</span>
          <h3>Thank you<span data-done-name></span>.</h3>
          <p>We have your request and will call you back soon. If it is urgent, call us now:</p>
          <div class="mchat__calls">
            <a href="tel:${M.phone.ieHref}">${svg("phone")} Ireland ${esc(M.phone.ie)}</a>
            <a href="tel:${M.phone.ukHref}">${svg("phone")} UK ${esc(M.phone.uk)}</a>
          </div>
          <button class="btn btn--ghost btn--sm" type="button" data-back-chat>Back to chat</button>
        </div>
      </div>
    </section>`;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const launch = $(".mchat__launch"), panel = $(".mchat__panel"), log = $(".mchat__log"), chips = $(".mchat__chips");
  const input = $("#mchat-q");

  /* ---------- open / close / tabs ---------- */
  let started = false;
  const open = (tab) => {
    panel.hidden = false;
    requestAnimationFrame(() => root.classList.add("is-open"));
    launch.setAttribute("aria-expanded", "true");
    $(".mchat__badge").hidden = true;
    if (!started) { started = true; greet(); }
    if (tab) setTab(tab);
    setTimeout(() => (current === "chat" ? input : $("#mc-name")).focus({ preventScroll: true }), 250);
  };
  const close = () => {
    root.classList.remove("is-open");
    launch.setAttribute("aria-expanded", "false");
    setTimeout(() => { if (!root.classList.contains("is-open")) panel.hidden = true; }, reduced ? 0 : 320);
    launch.focus({ preventScroll: true });
  };
  let current = "chat";
  const setTab = (t) => {
    current = t;
    $$(".mchat__tab").forEach((b) => { const on = b.dataset.tab === t; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
    $$(".mchat__body").forEach((p) => { const on = p.id === "mchat-" + t; p.classList.toggle("is-active", on); p.hidden = !on; });
    root.dataset.tab = t;
  };
  launch.addEventListener("click", () => (root.classList.contains("is-open") ? close() : open()));
  $(".mchat__x").addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("is-open")) close(); });
  $(".mchat__tabs").addEventListener("click", (e) => { const b = e.target.closest(".mchat__tab"); if (b) setTab(b.dataset.tab); });
  $(".mchat__tabs").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const t = current === "chat" ? "form" : "chat"; setTab(t); $(`.mchat__tab[data-tab="${t}"]`).focus();
  });
  // any link on the page to "#callback" opens the form panel
  document.addEventListener("click", (e) => { const a = e.target.closest('a[href="#callback"]'); if (a) { e.preventDefault(); open("form"); } });

  /* ---------- chat log ---------- */
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  const addMsg = (who, html) => {
    const m = document.createElement("div");
    m.className = "mchat__msg mchat__msg--" + who;
    m.innerHTML = html;
    log.appendChild(m);
    scroll();
    return m;
  };
  const setChips = (list) => {
    chips.innerHTML = list.map((c) => `<button type="button" class="mchat__chip" data-say="${esc(c)}">${esc(c)}</button>`).join("");
  };
  let busy = false;
  const botSay = (reply) => {
    busy = true;
    const typing = addMsg("bot", '<span class="mchat__typing"><i></i><i></i><i></i></span>');
    const wait = reduced ? 0 : Math.min(1200, 450 + reply.html.replace(/<[^>]+>/g, "").length * 4);
    setTimeout(() => {
      typing.innerHTML = reply.html;
      setChips(reply.chips || DEFAULT_CHIPS);
      busy = false;
      scroll();
    }, wait);
  };
  const userSay = (text) => {
    if (busy || !text.trim()) return;
    addMsg("user", esc(text.trim()));
    botSay(answer(text));
  };
  $(".mchat__input").addEventListener("submit", (e) => { e.preventDefault(); userSay(input.value); input.value = ""; });
  chips.addEventListener("click", (e) => { const c = e.target.closest("[data-say]"); if (c) userSay(c.dataset.say); });
  log.addEventListener("click", (e) => {
    const t = e.target.closest("[data-open-form]"); if (t) { e.preventDefault(); setTab("form"); $("#mc-name").focus(); return; }
    const s = e.target.closest("[data-say]"); if (s) userSay(s.dataset.say);
  });

  /* ---------- answers (from data.js) ---------- */
  const DEFAULT_CHIPS = ["What do you treat?", "Find a clinic", "Am I suitable?", "Recovery time", "Talk to a person"];
  const callbackBtn = '<button type="button" class="mchat__cta" data-open-form>Request a callback</button>';
  const contactHtml = `<div class="mchat__card">
      <a href="tel:${M.phone.ieHref}">${svg("phone")}<span><small>Ireland</small>${esc(M.phone.ie)}</span></a>
      <a href="tel:${M.phone.ukHref}">${svg("phone")}<span><small>United Kingdom</small>${esc(M.phone.uk)}</span></a>
    </div><p class="mchat__meta">${esc(M.hours)} · <a href="mailto:${esc(M.email)}">${esc(M.email)}</a></p>`;
  const clinicHtml = (c) => `<div class="mchat__clinic">${svg("pin")}<div><b>${esc(c.city)}${c.sub ? " · " + esc(c.sub) : ""}</b><span>${esc(c.addr)}</span><a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${esc(c.phone)}</a></div></div>`;
  const countries = [...new Set(M.clinics.map((c) => c.country))];
  const countryChip = (c) => (c === "Others" ? "Other clinics" : `Clinics in ${c}`);

  const AREA_WORDS = { knee: ["knee", "knees", "meniscus", "acl", "kneecap"], hip: ["hip", "hips", "labrum", "groin"], shoulder: ["shoulder", "shoulders", "rotator", "cuff", "frozen"], elbow: ["elbow", "elbows", "tennis", "golfers"], hand: ["hand", "hands", "wrist", "wrists", "thumb", "finger", "fingers", "carpal"], foot: ["foot", "feet", "ankle", "ankles", "heel", "achilles", "plantar", "toe"], back: ["back", "spine", "spinal", "sciatica", "disc", "lumbar", "neck"] };
  const STOP = new Set("a an the is are am i me my you your we our to of in on for and or do does can could would should will what how when where who which with be it its this that there have has had any about at from as by if not".split(" "));

  function greet() {
    addMsg("bot", `<p>Hello 👋 I'm the Medica assistant.</p><p>I can answer questions about our non-surgical treatments, clinics and what to expect — or arrange a callback from our patient team.</p>`);
    setChips(DEFAULT_CHIPS);
  }

  function reply(raw) {
    const q = norm(raw), words = q.split(" "), has = (...w) => w.some((x) => words.includes(x)), phrase = (re) => re.test(q);

    if (phrase(/^(hi|hello|hey|hiya|good (morning|afternoon|evening))\b/) && words.length <= 4)
      return { html: "<p>Hi there! What would you like to know? You can pick a topic below or type your question.</p>" };
    if (has("thanks", "thank", "cheers"))
      return { html: "<p>You're very welcome. Is there anything else I can help with?</p>" };

    // talk to a person / contact details
    if (phrase(/talk to (a )?(person|human|someone)|speak to|real person|phone number|contact|call (you|us)|opening hours|\bhours\b|email/))
      return { html: `<p>Our patient team would be happy to talk to you:</p>${contactHtml}<p>Or leave your number and we will call you.</p>${callbackBtn}`, chips: ["Find a clinic", "Do I need a GP referral?", "What do you treat?"] };

    // booking / callback
    if (has("book", "booking", "appointment", "callback", "consultation", "consult") || phrase(/call me|call back/))
      return { html: `<p>You can book a consultation online, or I can arrange for our team to call you back at a time that suits.</p><div class="mchat__actions"><a class="mchat__cta" href="book-appointment.html">Book online</a>${callbackBtn.replace("mchat__cta", "mchat__cta mchat__cta--ghost")}</div><p class="mchat__meta">No GP referral needed.</p>`, chips: ["What happens at the consultation?", "Find a clinic", "Talk to a person"] };

    // price
    if (has("price", "prices", "cost", "costs", "fee", "fees", "expensive", "insurance", "pay", "payment") || phrase(/how much/))
      return { html: `<p>The cost depends on the area treated and the type of therapy your consultant recommends, so we confirm it after your assessment. Our team can talk you through consultation fees and options on the phone.</p>${callbackBtn}`, chips: ["What is included in the package?", "Talk to a person", "Find a clinic"] };

    // clinics
    const city = M.clinics.filter((c) => q.includes(norm(c.city)) || (c.sub && q.includes(norm(c.sub))));
    const country = countries.find((c) => q.includes(norm(c)) || (c === "United Kingdom" && has("uk", "england", "britain", "scotland", "wales", "northern")) || (c === "Ireland" && has("irish", "roi")) || (c === "Continental Europe" && has("europe", "european", "poland", "switzerland", "swiss")) || (c === "Others" && has("other", "others", "worldwide", "international", "abroad", "usa", "america", "uae", "india")));
    if (city.length)
      return { html: `<p>Here are the details for ${esc(city[0].city)}:</p>${city.map(clinicHtml).join("")}`, chips: ["Book a consultation", "Request a callback", "Find another clinic"] };
    if (has("clinic", "clinics", "location", "locations", "address", "near", "nearest", "where") && !Object.values(AREA_WORDS).flat().some((w) => words.includes(w)) || country && has("clinic", "clinics", "in"))
      return country
        ? { html: `<p>Our clinics in ${esc(country === "Others" ? "the rest of the world" : country === "United Kingdom" ? "the United Kingdom" : country)}:</p>${M.clinics.filter((c) => c.country === country).map(clinicHtml).join("")}<p><a class="mchat__link" href="clinics.html">See all clinics on the map</a></p>`, chips: countries.filter((c) => c !== country).map(countryChip).concat("Book a consultation") }
        : { html: `<p>We have ${M.clinics.length} clinics across Ireland, the UK, Europe and worldwide. Which region suits you?</p>`, chips: countries.map(countryChip) };

    // body areas
    const area = M.areas.find((a) => (AREA_WORDS[a.key] || [norm(a.name)]).some((w) => words.includes(w)));
    if (area)
      return { html: `<p><b>${esc(area.name)}</b> — ${esc(area.blurb)}</p><p>Conditions our doctors assess include:</p><ul class="mchat__list">${area.conditions.map((c) => `<li>${esc(c[0])}</li>`).join("")}</ul><p><a class="mchat__link" href="treatments.html#${esc(area.key)}">Read about ${esc(area.name.toLowerCase())} treatment</a></p>`, chips: [`Book a ${area.name.toLowerCase()} assessment`, "Is the procedure painful?", "Recovery time", "Am I suitable?"] };

    // what do you treat
    if (phrase(/what (do|can) you treat|treatments?\b|therap(y|ies)|conditions|services/) && !phrase(/regenerative therapy|how does the treatment/))
      return { html: `<p>Our doctors offer non-surgical, injection-based treatments using your own cells, including:</p><ul class="mchat__list">${M.therapies.slice(0, 5).map((t) => `<li><b>${esc(t.name)}</b></li>`).join("")}</ul><p>We treat the ${M.areas.map((a) => a.name.toLowerCase()).join(", ").replace(/, ([^,]*)$/, " and $1")}. Which area are you asking about?</p>`, chips: M.areas.map((a) => a.name) };

    // doctors
    if (has("doctor", "doctors", "consultant", "consultants", "surgeon", "surgeons", "specialist", "specialists", "team"))
      return { html: `<p>Our team includes orthopaedic surgeons, pain-management consultants and physiotherapists, all registered with the IMC (Ireland) and GMC (UK):</p><ul class="mchat__list">${M.doctors.slice(0, 4).map((d) => `<li><b>${esc(d.name)}</b><br><span>${esc(d.role)}</span></li>`).join("")}</ul><p><a class="mchat__link" href="doctors.html">Meet all our doctors</a></p>`, chips: ["What happens at the consultation?", "Book a consultation"] };

    // suitability shortcut
    if (phrase(/am i (a )?(suitable|candidate)|suitab|eligible|right for me/))
      return { html: `<p>Suitability depends on your condition, history and any scans, so it is always confirmed by a doctor at a consultation. There is no age limit, and you do not need a GP referral.</p><p>You can also try our quick 4-question check on the homepage.</p><div class="mchat__actions"><a class="mchat__cta" href="index.html#candidate">Take the 1-minute check</a>${callbackBtn.replace("mchat__cta", "mchat__cta mchat__cta--ghost")}</div>`, chips: ["Does my age make a difference?", "What happens at the consultation?", "Talk to a person"] };

    // FAQ match
    const terms = words.filter((w) => w.length > 2 && !STOP.has(w));
    const syn = { recovery: ["recovery", "recover", "downtime", "off", "work"], results: ["results", "result", "work", "improvement", "effect"], pain: ["painful", "pain", "hurt", "hurts", "sore"], gp: ["gp", "referral", "refer"], safe: ["safe", "safety", "risk", "risks", "side"] };
    const expand = terms.flatMap((t) => Object.values(syn).find((g) => g.includes(t)) || [t]);
    let best = null, bestScore = 0;
    M.faqs.forEach((f) => {
      const fq = norm(f.q), fa = norm(f.a);
      const s = expand.reduce((t, w) => t + (fq.split(" ").includes(w) ? 3 : fq.includes(w) ? 2 : fa.split(" ").includes(w) ? 0.5 : 0), 0);
      if (s > bestScore) { bestScore = s; best = f; }
    });
    if (best && bestScore >= 2) {
      const related = M.faqs.filter((f) => f.cat === best.cat && f !== best).slice(0, 2).map((f) => f.q);
      return { html: `<p class="mchat__q">${esc(best.q)}</p><p>${esc(best.a)}</p>`, chips: related.concat("Talk to a person") };
    }

    return { html: `<p>I'm sorry, I don't have an answer for that one. Our patient team can help — leave your number and they will call you, or call us directly.</p>${callbackBtn}${contactHtml}`, chips: DEFAULT_CHIPS };
  }

  // chips that map to a fixed phrase
  const CHIP_ALIAS = { "Find another clinic": "find a clinic", "Request a callback": "callback", "Recovery time": "What is the recovery time?" };
  function answer(raw) {
    if (raw === "Request a callback") { setTimeout(() => setTab("form"), 900); return { html: "<p>Of course — I've opened the callback form for you.</p>" }; }
    return reply(CHIP_ALIAS[raw] || raw);
  }

  /* ---------- callback form (prototype) ---------- */
  const form = $(".mchat__form"), err = $(".mchat__err");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const problems = [];
    if (!String(d.get("name") || "").trim()) problems.push("your name");
    if (String(d.get("phone") || "").replace(/\D/g, "").length < 7) problems.push("a valid phone number");
    const email = String(d.get("email") || "").trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push("a valid email (or leave it blank)");
    if (!d.get("consent")) problems.push("your consent to be contacted");
    $$(".mchat__form [aria-invalid]").forEach((x) => x.removeAttribute("aria-invalid"));
    if (problems.length) {
      err.textContent = "Please add " + problems.join(", ").replace(/, ([^,]*)$/, " and $1") + ".";
      err.hidden = false;
      const first = !String(d.get("name") || "").trim() ? "#mc-name" : String(d.get("phone") || "").replace(/\D/g, "").length < 7 ? "#mc-phone" : email && problems.some((p) => p.includes("email")) ? "#mc-email" : null;
      if (first) { $(first).setAttribute("aria-invalid", "true"); $(first).focus(); }
      return;
    }
    err.hidden = true;
    // TODO: send `Object.fromEntries(d)` + d.getAll("area") to the clinic's email / CRM / form service here.
    form.hidden = true;
    $(".mchat__done").hidden = false;
    $("[data-done-name]").textContent = ", " + String(d.get("name")).trim().split(" ")[0];
  });
  $("[data-back-chat]").addEventListener("click", () => {
    form.reset(); form.hidden = false; $(".mchat__done").hidden = true; setTab("chat");
    addMsg("bot", "<p>Your callback request is with our team. Anything else I can help with in the meantime?</p>");
  });

  // gentle nudge: show the label for a few seconds after the visitor has looked around
  setTimeout(() => { if (!started) root.classList.add("is-nudge"); }, 9000);
  setTimeout(() => root.classList.remove("is-nudge"), 17000);
})();
