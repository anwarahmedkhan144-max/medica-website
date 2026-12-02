/* Medica Stem Cells — site content.
   All copy below is drawn from medicastemcells.com (Nov 2026) and lightly edited for length. */
window.MEDICA = {
  phone: { ie: '+353 (0) 1 298 8000', ieHref: '+35312988000', uk: '+44 (0) 20 8168 2000', ukHref: '+442081682000' },
  email: 'info@medicastemcells.com',
  hours: 'Mon – Sat · 9am – 6pm',

  nav: [
    { label: 'Treatments', href: 'treatments.html', key: 'treatments' },
    { label: 'Our approach', href: 'approach.html', key: 'approach' },
    { label: 'Doctors', href: 'doctors.html', key: 'doctors' },
    { label: 'Results', href: 'results.html', key: 'results' },
    { label: 'Clinics', href: 'clinics.html', key: 'clinics' },
    { label: 'FAQ', href: 'faq.html', key: 'faq' }
  ],

  areas: [
    {
      key: 'knee', name: 'Knee', img: 'assets/img/area-knee.webp', x: 44.3, y: 67.6,
      blurb: 'From worn cartilage to meniscus and ligament injuries, the knee is the joint we are asked about most. Each plan is tailored to the individual after a full assessment.',
      conditions: [
        ['Knee surgery alternative', 'For people exploring options before committing to a knee replacement or arthroscopy.', 'knee-surgery-alternative.html'],
        ['Arthritis & osteoarthritis', 'Injection-based care aimed at inflammation, pain and day-to-day function.', 'knee-arthritis-osteoarthritis.html'],
        ['Meniscus tears', 'Support for the knee\'s shock-absorbing cartilage after a tear or gradual wear.', 'knee-meniscus-treatment.html'],
        ['ACL tears', 'Assessment of partial ligament injuries and whether biologic treatment may be suitable.', 'acl-injury-treatment-without-surgery.html']
      ]
    },
    {
      key: 'hip', name: 'Hip', img: 'assets/img/area-hip.webp', x: 55.4, y: 48.6,
      blurb: 'Regenerative therapies to address hip pain and help restore mobility — so sleeping, driving and walking feel normal again.',
      conditions: [
        ['Hip surgery alternative', 'Non-surgical options to consider before a hip replacement.', 'hip-surgery-alternative.html'],
        ['Arthritis & osteoarthritis', 'Targeting the inflammation and stiffness of a wearing joint.', 'osteoarthritis-treatment.html'],
        ['Labrum tears', 'Care for the cartilage ring that stabilises the hip socket.', 'hip-labrum-tear.html'],
        ['Tendon tears', 'Support for gluteal and hip-flexor tendon injuries.', 'hip-tendon-tears.html'],
        ['Hip bursitis', 'Calming the irritated bursa that causes outer-hip pain.', 'hip-bursitis-treatment.html']
      ]
    },
    {
      key: 'shoulder', name: 'Shoulder', img: 'assets/img/area-shoulder.webp', x: 38.4, y: 26.4,
      blurb: 'State-of-the-art regenerative therapies to relieve shoulder pain and restore function — reaching, lifting and sleeping on your side.',
      conditions: [
        ['Shoulder surgery alternative', 'Options to explore before or instead of a surgical repair.', 'shoulder-surgery-alternative.html'],
        ['Rotator cuff tear', 'Biologic support for partial tears and tendinopathy.', 'rotator-cuff-tear.html'],
        ['Labrum (SLAP) tear', 'Care for the cartilage rim that deepens the shoulder socket.', 'shoulder-labrum-slap-tear.html'],
        ['Shoulder impingement', 'Addressing pinched, inflamed tendons under the shoulder blade.', 'shoulder-impingement.html'],
        ['Frozen shoulder', 'Helping a stiff, painful capsule regain its range of movement.', 'frozen-shoulder.html'],
        ['Shoulder arthritis', 'Managing pain and stiffness in a wearing shoulder joint.', 'shoulder-arthritis-treatment.html']
      ]
    },
    {
      key: 'elbow', name: 'Elbow', img: 'assets/img/area-elbow.webp', x: 65.1, y: 39.2,
      blurb: 'Advanced elbow treatments for overuse injuries and joint wear, whether it started on the court, the course or at a desk.',
      conditions: [
        ['Elbow surgery alternative', 'Non-surgical routes to consider first.', 'elbow-pain-treatment.html'],
        ['Tennis & golfer\'s elbow', 'PRP is widely studied for these stubborn tendon conditions.', 'tennis-and-golfers-elbow.html'],
        ['Elbow bursitis', 'Settling the swollen bursa at the point of the elbow.', 'elbow-bursitis.html'],
        ['Arthritis & osteoarthritis', 'Easing pain and stiffness in the elbow joint.', 'elbow-arthritis-osteoarthritis.html']
      ]
    },
    {
      key: 'hand', name: 'Hand & wrist', img: 'assets/img/area-hand.webp', x: 29.9, y: 50.2,
      blurb: 'Customised plans for the small joints and tendons that do an enormous amount of daily work.',
      conditions: [
        ['Thumb osteoarthritis', 'For pain at the base of the thumb when gripping or pinching.', 'thumb-osteoarthritis.html'],
        ['Trigger thumb / finger', 'When a finger catches or locks as it bends.', 'trigger-thumb-finger.html'],
        ['De Quervain\'s tenosynovitis', 'Inflamed tendons on the thumb side of the wrist.', 'de-quervains-tenosynovitis.html'],
        ['Radial tenosynovitis / gamer\'s thumb', 'Repetitive-strain pain from phones, controllers and keyboards.', 'radial-tenosynovitis.html']
      ]
    },
    {
      key: 'foot', name: 'Foot & ankle', img: 'assets/img/area-foot.webp', x: 55.8, y: 88.6,
      blurb: 'Therapies for foot and ankle pain that avoid invasive procedures, helping you get back on your feet with confidence.',
      conditions: [
        ['Plantar fasciitis', 'Heel pain that is worst with the first steps of the morning.', 'plantar-fasciitis.html'],
        ['Ankle ligament tears', 'Support for sprains that never quite recovered.', 'ankle-ligament-tears.html'],
        ['Ankle tendon tears', 'Achilles and peroneal tendon injuries.', 'ankle-tendon-tears.html'],
        ['Arthritis & osteoarthritis', 'Managing a stiff, aching ankle or big-toe joint.', 'arthritis-osteoarthritis.html']
      ]
    },
    {
      key: 'back', name: 'Back', img: 'assets/img/area-back.webp', x: 50, y: 40,
      blurb: 'Non-surgical regenerative treatments to relieve back pain, restore mobility and support long-term spinal health.',
      conditions: [
        ['Lower back pain', 'Assessment-led care for persistent, mechanical back pain.', 'back-pain-treatment.html'],
        ['Sciatica', 'Pain travelling from the back into the leg, managed by our pain specialists.', 'back-pain-treatment.html'],
        ['Spinal joint pain', 'Interventional options for facet and sacroiliac joint pain.', 'back-pain-treatment.html']
      ]
    }
  ],

  therapies: [
    { name: 'Non-surgical regenerative therapy', tag: 'Core treatment', href: 'https://medicastemcells.com/regenerative-therapy-non-surgical/', text: 'Biologic material harvested from your own body — from fat tissue or bone marrow — is concentrated and injected into the painful area to support the body\'s natural healing process.' },
    { name: 'Platelet-rich plasma (PRP)', tag: 'Core treatment', href: 'https://medicastemcells.com/platelet-rich-plasma-prp-therapy/', text: 'A portion of your own blood with a platelet concentration five to ten times above baseline, used to promote healing of injured tendons, ligaments, muscles and joints.' },
    { name: 'Back pain treatment', tag: 'Pain management', text: 'Advanced, non-surgical treatment from consultants in pain management and anaesthesia to relieve back pain and restore mobility.' },
    { name: 'Sports injury treatment', tag: 'Sports medicine', text: 'For athletes and active people who want to return to sport without the downtime of surgery.' },
    { name: 'Joint preservation', tag: 'Prevention', text: 'Early, proactive care for joints that are starting to wear — before pain decides what you can and cannot do.' },
    { name: 'Physiotherapy', tag: 'Rehabilitation', href: 'https://medicastemcells.com/physiotherapy/', text: 'Chartered physiotherapists guide your recovery with structured rehabilitation, included in the full treatment package at Irish clinics.' },
    { name: 'Aesthetics', tag: 'Regenerative aesthetics', href: 'https://medicastemcells.com/aesthetics/', text: 'Microneedling, facial rejuvenation, wrinkle and hair-loss treatments built on the same regenerative science.' }
  ],

  doctors: [
    { name: 'Dr Masud Ur Rahman', role: 'Regenerative Orthopaedics & Sports Medicine', img: 'assets/img/doctors/rahman.jpg', exp: '35', expLabel: 'years in practice', creds: ['MBBS', 'FRCS (Glasgow)', 'ABRM Fellow', 'Irish Medical Council'],
      bio: ['Dr Masud Ur Rahman is a distinguished Orthopaedic Surgeon specialising in Regenerative Orthopaedics and Sports Medicine. With a career spanning over 35 years, he has practised in leading hospitals across the United Kingdom, Ireland, Pakistan, Saudi Arabia, the UAE and Australia.', 'An alumnus of Dow Medical College, he holds a Fellowship from the Royal College of Physicians and Surgeons of Glasgow and a fellowship from the American Board of Regenerative Medicine. He is an active researcher, author, tutor and lecturer.', 'Registered with the Irish Medical Council, Dr Rahman prioritises attentive listening, thorough assessment and meticulous treatment planning, so that every procedure is tailored to the individual patient.'] },
    { name: 'Dr Mohamed Shaalan', role: 'Regenerative Orthopaedics & Sports Medicine', img: 'assets/img/doctors/shaalan.jpg', exp: '24', expLabel: 'years in practice', creds: ['MD Orthopaedic Surgery', 'FEBOT', 'MRCS', 'IMC · GMC'],
      bio: ['Dr Mohamed Shaalan is a highly accomplished Orthopaedic Surgeon with over 24 years of experience in orthopaedics, trauma and pain management across Egypt, Saudi Arabia and Ireland.', 'He holds an MD in Orthopaedic Surgery, is a Fellow of the European Board of Orthopaedics and Traumatology, and holds memberships with the Royal College of Surgeons of Edinburgh and the Royal College of Surgeons in Ireland.', 'He combines traditional methods with regenerative treatments to address chronic joint and back pain as well as acute musculoskeletal injuries, and is registered with the Irish Medical Council and the UK General Medical Council.'] },
    { name: 'Dr Madgy Aglan', role: 'Pain Management & Anaesthesia', img: 'assets/img/doctors/aglan.jpg', exp: '40', expLabel: 'years in practice', creds: ['FFARCSI', 'FRCA', 'FIPP', 'DEAA'],
      bio: ['Dr Aglan is a Consultant in Pain Management and Anaesthesia with a career spanning four continents and over four decades, including a tenure as visiting professor at the University of California, Irvine.', 'For the past 13 years he has dedicated his practice exclusively to pain management, serving as a Consultant for the East Lancashire NHS Trust. His fellowships include the Royal College of Surgeons in Ireland, the Royal College of Anaesthetists and the World Institute of Pain.', 'He provides advanced treatments for back pain, sciatica, neuropathic pain and persistent joint pain, and uses PRP and regenerative therapy for sports injuries of the shoulder, hip and knee.'] },
    { name: 'Dr Elamin', role: 'Musculoskeletal, Spinal Pain & Regenerative Therapies', img: 'assets/img/doctors/elamin.jpg', exp: '30', expLabel: 'years in practice', creds: ['MBBS', 'FCPS', 'MRCS', 'FRCEM'],
      bio: ['Dr Elamin is a highly experienced physician with more than three decades of clinical practice across both the NHS and private healthcare.', 'His early postgraduate training was in Orthopaedics and Trauma. He is experienced in advanced interventional techniques, including radiofrequency ablation for back pain.', 'He has undertaken specialist training in regenerative medicine, including PRP, micro-fragmented adipose tissue (MFAT) and bone marrow aspirate concentrate (BMAC), and is an active clinical and educational supervisor.'] },
    { name: 'Dr Syed Nadeem Abbas', role: 'Orthopaedics, Regenerative & Aesthetic Medicine', img: 'assets/img/doctors/abbas.jpg', exp: '25', expLabel: 'years in practice', creds: ['Trauma & Orthopaedics', 'MSc Aesthetic Plastic Surgery (Distinction)'],
      bio: ['Dr Syed Nadeem Abbas brings over 25 years of medical experience, with a career built on high-level clinical practice in Trauma and Orthopaedics.', 'He spent over six years within major NHS hospitals including Cambridge and Oxford University Hospitals, and completed a Master\'s degree in Aesthetic Plastic Surgery at Queen Mary University of London with Distinction.', 'Today he combines surgical-level anatomical knowledge with regenerative science to help patients feel better, move better and regain confidence.'] },
    { name: 'Dr Abdul Qader Ali', role: 'Orthopaedics & Trauma Surgery', img: 'assets/img/doctors/ali.jpg', exp: '20', expLabel: 'years in practice', creds: ['MSc Orthopaedics', 'ATLS', 'AO Trauma'],
      bio: ['Dr Abdul Qader Ali is an experienced Orthopaedic Specialist with over twenty years of clinical practice across Egypt, Saudi Arabia and Oman.', 'He has led outpatient clinics, performed complex trauma surgeries and contributed to major orthopaedic procedures including joint arthroplasty and limb reconstruction.', 'His practice combines surgical precision with patient-centred care to ensure optimal functional recovery.'] },
    { name: 'Dr Wojciech Wodzisławski', role: 'Senior Consultant, Orthopaedics & Traumatology', img: 'assets/img/doctors/wodzislawski.jpg', exp: '40', expLabel: 'years at Wrocław Military Hospital', creds: ['Doctorate in medical sciences', 'Former Head of Clinic 1992–2013'],
      bio: ['A distinguished leader in orthopaedics and traumatology, Dr Wojciech has been a cornerstone of the 4th Military Clinical Hospital in Wrocław since 1983.', 'As former Head of the Orthopaedics and Traumatology Clinic (1992–2013), he is credited with founding modern orthopaedic practice at the Military Hospital.', 'He has mentored two generations of surgeons and has been honoured with the "Merito de Wratislavia" and the "Meritorious for Polish Orthopaedics and Traumatology" medal.'] }
  ],

  testimonials: [
    { quote: 'I went from 7 or 8 painkillers a day to not taking any now. I am getting in and out of my car easier, walking up hills and back to gardening.', name: 'S. O Hanlon', area: 'Both knees', date: 'August 2023' },
    { quote: 'I can now drive and lift my leg into the bed without having to lift it with my hands. I can sleep on my injured hip.', name: 'D. Finn', area: 'Hip', date: 'August 2023' },
    { quote: 'Being able to hike, do yoga, and take the stairs two at a time… magic compared to where I had been with my knee before the treatment.', name: 'A. Troy', area: 'Knee', date: 'July 2023' },
    { quote: 'Since having the treatment I have much better movement in my arm and shoulder and I don\'t need to take painkillers anymore. I feel like I have got back to my old self.', name: 'M. McQuillan', area: 'Shoulder', date: 'August 2026' },
    { quote: 'I walked in on crutches and after my treatment I was off them. I found them so friendly and so helpful and they always settled me down while being so nervous.', name: 'T. Humphries', area: 'Joint treatment', date: 'September 2023' },
    { quote: 'My pain has disappeared, my movement has returned, and I can use my shoulder freely again. Everyday life feels normal, my sleep has returned to normal.', name: 'Dave', area: 'Shoulder tendon tear', date: 'March 2026' },
    { quote: 'I can see that I am being free for the first time in about four years. It was taking a toll on my life, social life and work life in every way possible.', name: 'A. Griffin', area: 'Knee osteoarthritis', date: 'October 2020' },
    { quote: 'After the treatment for my knee, I can now walk easier, and I am not as tired in the evening.', name: 'J. Brady', area: 'Knee', date: 'August 2023' },
    { quote: 'Excellent care and service. My issue has been resolved with perfect results. I\'m very happy.', name: 'N. Foran', area: 'Joint treatment', date: 'September 2023' }
  ],

  // img: the publication's cover card (assets/img/publications/), shown as a hover preview beside the list (site.js lists())
  publications: [
    { title: 'Platelet-rich plasma therapy for shoulder tendinopathy: a systematic review', type: 'Systematic review', href: 'https://medicastemcells.com/the-effect-of-platelet-rich-plasma-therapy-on-the-rotator-cuff-tendinopathy/', img: 'assets/img/publications/prp-shoulder-tendinopathy-review.jpg' },
    { title: 'BMAC and adipose-derived MSCs treatment for knee osteoarthritis: a systematic review', type: 'Systematic review', href: 'https://medicastemcells.com/bone-marrow-aspirate-concentrate-and-adipose-derived-mscs-treatment-for-knee-osteoarthritis-a-systematic-review/', img: 'assets/img/publications/bmac-adipose-knee-oa-review.webp' },
    { title: 'Effect of PRP therapy in conjunction with physical therapy for rotator cuff tendinopathy', type: 'Clinical study', href: 'https://medicastemcells.com/effect-of-prp-therapy-in-conjunction-with-physical-therapy-for-rotator-cuff-tendinopathy/', img: 'assets/img/publications/prp-physio-rotator-cuff-case.jpg' },
    { title: 'Efficacy and safety of regenerative treatment in knee osteoarthritis patients after COVID-19 vaccination', type: 'Clinical study', href: 'https://medicastemcells.com/efficacy-and-safety-of-regenerative-treatment-in-knee-osteoarthritis-patients-after-covid-19-vaccination/', img: 'assets/img/publications/knee-oa-covid-vaccination-study.webp' }
  ],

  articles: [
    { img: 'assets/img/articles/meniscus-knee-physio.webp', alt: 'A physiotherapist examining a patient\'s knee, with the knee joint highlighted', cat: 'Expert insights', title: 'Managing meniscus tears: why regenerative care is changing the game', text: 'A meniscus tear can turn simple movements like climbing stairs or twisting to grab a seatbelt into a source of pain.', href: 'https://medicastemcells.com/meniscus-tear-treatment-stem-cell-therapy/' },
    { img: 'assets/img/articles/rotator-cuff-shoulder-pain.webp', alt: 'An older woman holding her painful shoulder, with the shoulder joint highlighted', cat: 'Sports medicine', title: 'The athlete\'s guide to rotator cuff recovery without surgery', text: 'Rotator cuff injuries are among the most common shoulder problems seen in athletes, particularly in overhead and throwing sports.', href: 'https://medicastemcells.com/rotator-cuff-recovery-without-surgery/' },
    { img: 'assets/img/articles/chronic-knee-pain-sofa.webp', alt: 'A man on a sofa holding his aching knee, with the knee joint highlighted', cat: 'Health & wellness', title: 'Why "wait and see" isn\'t your only option for chronic joint pain', text: 'If your joints have ached for months, it is tempting to hope the problem will simply settle on its own.', href: 'https://medicastemcells.com/chronic-joint-pain-treatment-options/' }
  ],

  clinics: [
    { city: 'Dublin', country: 'Ireland', flagship: true, addr: 'Suite 8, The Orange Mall, Beacon Court Medical Campus, Bracken Rd, Sandyford Business Park, Dublin 18, D18 AK68', phone: '+353 (0) 1 298 8000' },
    { city: 'Cork', country: 'Ireland', addr: 'Suite 2, Ardfallen Medical Centre, Douglas Road, Ballinlough, Cork, T12 D57T', phone: '+353 (0) 21 464 8000' },
    { city: 'Mullingar', country: 'Ireland', addr: 'Ballinderry Clinic, Suite 3, First Floor, Ballinderry, Mullingar, Co. Westmeath, N91 WR82', phone: '+353 (0) 44 931 1011' },
    { city: 'Belfast', country: 'United Kingdom', addr: 'Suite 4, Bellsbridge Park, 100 Ladas Drive, Belfast BT6 9FH', phone: '+44 (0) 28 9620 5000' },
    { city: 'London', sub: 'Wimpole Street', country: 'United Kingdom', addr: '48 Wimpole St, London W1G 8SF', phone: '+44 (0) 20 8168 2000' },
    { city: 'London', sub: 'Harley Street', country: 'United Kingdom', addr: '104 Harley St, London W1G 7JD', phone: '+44 (0) 20 8168 2000' },
    { city: 'Manchester', country: 'United Kingdom', addr: 'Suite 9, Link 665 Business Centre, Haslingden, Rossendale, Lancashire BB4 5HU', phone: '+44 (0) 161 401 2000' },
    { city: 'Wrocław', country: 'Continental Europe', addr: 'Ul. Kukuczki 5/6, 50-570 Wrocław, Poland', phone: '+48 71 707 9000' },
    { city: 'Brig', sub: 'Affidea', country: 'Continental Europe', addr: 'Belalpstrasse 5, 3900 Brig, Valais, Switzerland', phone: '+41 27 552 0620' },
    { city: 'Dubai', sub: 'Olivia Medical Centre', country: 'Others', addr: 'Villa 1114, Al Wasl Road, Umm Suqeim 2, Dubai, UAE', phone: '+971 (0) 4 348 6616' },
    { city: 'Dubai', sub: 'Armada Hospital', country: 'Others', addr: 'Armada Tower 2, Jumeirah Lake Towers, Sheikh Zayed Road, Dubai, UAE', phone: '+971 (0) 4 348 6616' },
    { city: 'Cincinnati', country: 'Others', addr: '7655 Five Mile Rd, Suite 117, Cincinnati, USA', phone: '+1 (513) 866 4111' },
    { city: 'Ahmedabad', country: 'Others', addr: 'Swati Trinity Applewood, B-319, near Shantipura Circle, Shela, Ahmedabad, Gujarat 380054, India', phone: '+91 91069 89409' }
  ],

  faqs: [
    { cat: 'The treatment', q: 'What is regenerative therapy?', a: 'Regenerative therapy uses biologic material harvested directly from the patient\'s own body to help heal disease and injury. It is a minimally invasive, non-surgical, same-day procedure. Your consultant will decide which line of therapy is most suited to your case — options include platelet-rich plasma (PRP), adipose-derived cell therapy, mesenchymal cell therapy, prolotherapy, GOLDIC treatment and IV cell therapy. Some treatments may not be available at every clinic.' },
    { cat: 'The treatment', q: 'How does the treatment work?', a: 'The procedure is performed in an outpatient setting and takes up to two hours. Enhanced PRP and cell concentrates are obtained from your body and prepared for injection. Once injected, cells follow inflammatory signals from damaged tissue, inducing the production of natural anti-inflammatories and kick-starting healing. The anti-inflammatory effect lasts two to three months, followed by continued gradual improvement.' },
    { cat: 'The treatment', q: 'Where do the cells for the treatment come from?', a: 'The cells are harvested from your own body. They are obtained from adipose (fat) tissue in your abdominal region or thigh, and bone marrow aspirate is taken from the hip bone. The procedure is performed under local anaesthetic and is usually no more unpleasant than a visit to the dentist.' },
    { cat: 'The treatment', q: 'What is the difference between autologous and allogeneic cells?', a: 'Autologous cells come from the same patient — your own body. Allogeneic cells are donated, such as cord blood or placenta, and come from a donor. At Medica Stem Cells clinics, we only use autologous cells.' },
    { cat: 'The treatment', q: 'Is the procedure painful?', a: 'Different procedures are used depending on each case, but a local anaesthetic is given to numb any pain. You will be fully awake during all procedures in our clinic.' },
    { cat: 'The treatment', q: 'Can you treat more than one area at a time?', a: 'It is possible to treat more than one area in the same session, on the advice of the doctor and based on your unique case. The doctor considers factors such as age, lifestyle, existing conditions and comorbidities.' },
    { cat: 'The treatment', q: 'Will I be hospitalised?', a: 'No. Each treatment session is a day procedure.' },
    { cat: 'Suitability', q: 'Does my age make a difference?', a: 'Regenerative therapy has no age limit. Research has shown that older age does not adversely impact the outcome.' },
    { cat: 'Suitability', q: 'Do I need a GP referral?', a: 'No, you do not need a GP referral or referral letter. Our team includes orthopaedic consultants and surgeons, pain management experts, GPs and chartered physiotherapists. All our doctors are registered with the IMC in Ireland and the GMC in the UK.' },
    { cat: 'Suitability', q: 'Do aspirin and NSAIDs affect PRP treatment?', a: 'Yes. Aspirin and non-steroidal anti-inflammatory medication suppress the initial healing response that is important in PRP therapy. It is best to discontinue NSAIDs two weeks before and after the procedure — but always discuss with your doctor before stopping any medication.' },
    { cat: 'Suitability', q: 'Who will my consultation be with, and what should I expect?', a: 'You will see one of our expert orthopaedic surgeons and consultants. They will discuss your medical history, examine the problem joint and identify the source of pain and any mobility issues. A diagnostic investigation, usually an MRI, will be arranged if required. The consultant will then discuss all treatment options with their potential benefits and risks.' },
    { cat: 'Recovery & results', q: 'What is the recovery time?', a: 'It varies with the condition being treated. Following injections it is advisable to take it easy for about two weeks and avoid long walks or standing for long periods, especially after knee or hip treatment. If you work in an office or as a driver, it is possible to return to work immediately. Full instructions are given on the day.' },
    { cat: 'Recovery & results', q: 'When can I expect to see results?', a: 'The time it takes is individual to every patient. Generally you could start to see noticeable improvement after 30 days, and many patients report marked improvement within one to three months. You should not expect to see the full effect earlier than six months, especially for joint interventions.' },
    { cat: 'Recovery & results', q: 'How long will it last?', a: 'The effects may last many years, but this is individual and cannot be guaranteed — it depends on your lifestyle, general health, and the condition and its severity. Because it is your own body doing the healing, treatment can be repeated if necessary, unlike surgery.' },
    { cat: 'Recovery & results', q: 'Are results guaranteed?', a: 'As with any medical procedure, outcomes vary from one patient to another and cannot be guaranteed. Results depend on the type and severity of the condition, age, lifestyle, general health and other factors. In a small percentage of patients, cellular injections will not be effective.' },
    { cat: 'Safety & evidence', q: 'Is regenerative therapy safe?', a: 'There is no requirement for general anaesthesia, and because we use your own cells there is no risk of rejection or transmission of communicable disease. Like any procedure there is a slight risk of infection at the injection site, so treatment is carried out under strict sterile conditions.' },
    { cat: 'Safety & evidence', q: 'What are the advantages compared with surgery?', a: 'No general anaesthetic — only local anaesthesia is used. Reduced downtime, with a much shorter recovery than surgery. Fewer risks, with none of the complications associated with general anaesthesia. No wounds or scars, as treatment is injection-based. And no risk of rejection, as your own cells are used.' },
    { cat: 'Safety & evidence', q: 'What research is behind regenerative treatments?', a: 'Regenerative treatments have been used in clinical practice to treat degenerative knees, hips and shoulders for many years. A variety of clinical trials on cell therapy for chronic pain are published and openly available, for example on PubMed. You can also read our own publications in the research section.' },
    { cat: 'Booking', q: 'What are the next steps if I\'m interested?', a: 'Call us from Ireland on +353 (0) 1 298 8000 or from the UK on +44 (0) 20 8168 2000, or book a consultation or request a callback online. We will arrange an appointment at the clinic that suits you.' },
    { cat: 'Booking', q: 'What is included in the full treatment package?', a: 'The full treatment package is available at Medica Stem Cells clinics in Ireland and includes regenerative treatment and physiotherapy support. Personalised post-treatment care is also part of the package, including detailed instruction manuals and orthotic assessment if required.' },
    { cat: 'Booking', q: 'What is the cancellation policy?', a: 'If you are unable to keep your appointment for any reason, please notify us at least 48 hours in advance to avoid any cancellation charges.' }
  ]
};
