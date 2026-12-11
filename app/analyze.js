/* Mouad Vision — reads a client's message (Darija / Arabic / French) and pulls out what the calculator needs.
   Keyword rules only (no AI, nothing leaves the device). Every guess comes with the word that triggered it, so it can be checked. */
(function () {
  const norm = s => String(s || '')
    .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0)
    .replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  // [id, keywords]: first match in this order wins, so the more specific come first.
  const SVC = [
    ['engage', ['خطوبه', 'خطبه', 'الخطبه', 'حنه', 'الحنه', 'عقيقه', 'fiancailles', 'fiancaille', 'khotba', 'henna']],
    ['wedding', ['عرس', 'اعراس', 'العرس', 'زواج', 'الزواج', 'زفاف', 'عروس', 'mariage', 'wedding', '3ers']],
    ['birthday', ['عيد ميلاد', 'عيد الميلاد', 'anniversaire', 'birthday']],
    ['grad', ['تخرج', 'التخرج', 'soutenance', 'graduation', 'diplome', 'ماستر', 'ليسانس', 'مذكره', 'دكتوراه']],
    ['maternity', ['حمل', 'مولود', 'بيبي', 'رضيع', 'bebe', 'naissance', 'newborn', 'grossesse']],
    ['fashion', ['ازياء', 'لوك بوك', 'لوكبوك', 'lookbook', 'fashion', 'mode', 'تشكيله', 'collection']],
    ['realestate', ['عقار', 'شقه', 'فيلا', 'ديكور', 'immobilier', 'appartement', 'villa', 'deco']],
    ['tourism', ['فندق', 'سياحه', 'سياحي', 'hotel', 'tourisme', 'maison d hote']],
    ['drone', ['درون', 'drone', 'جوي']],
    ['music', ['كليب', 'اغنيه', 'clip', 'music video']],
    ['podcast', ['بودكاست', 'مقابله', 'حوار', 'podcast', 'interview']],
    ['cinema', ['وثائقي', 'فيلم قصير', 'documentaire', 'court metrage', 'court-metrage']],
    ['recap', ['ريكاب', 'recap', 'aftermovie', 'after movie']],
    ['sport', ['مباراه', 'بطوله', 'رياضه', 'رياضي', 'match', 'sport', 'tournoi']],
    ['event', ['مؤتمر', 'ملتقى', 'معرض', 'تظاهره', 'افتتاح', 'evenement', 'conference', 'salon', 'seminaire', 'inauguration']],
    ['monthly', ['شهري', 'كل شهر', 'اشتراك', 'mensuel', 'monthly', 'par mois']],
    ['corporate', ['فيلم تعريفي', 'فيديو تعريفي', 'ترويجي', 'تعريفي', 'corporate', 'presentation', 'promotionnel']],
    ['ad', ['اعلان', 'اشهار', 'اشهاري', 'pub', 'publicite', 'publicitaire', 'spot', 'advertising']],
    ['reel', ['ريلز', 'ريل', 'تيك توك', 'تيكتوك', 'reel', 'reels', 'tiktok', 'story', 'ستوري']],
    ['brand', ['هويه بصريه', 'branding', 'identite visuelle']],
    ['product', ['منتجات', 'منتوج', 'منتج', 'سلعه', 'اكل', 'اطباق', 'produit', 'produits', 'product', 'packshot', 'plats', 'food']],
    ['family', ['عائلي', 'عائليه', 'famille', 'family']],
    ['portrait', ['بورتريه', 'portrait', 'صور شخصيه', 'جلسه تصوير', 'شوتينغ', 'shooting', 'photoshoot', 'seance photo']]
  ];
  const CT = [
    ['student', ['طالب', 'طالبه', 'طلبه', 'جامعه', 'etudiant', 'etudiante']],
    ['couple', ['عروسين', 'خطيبي', 'خطيبتي', 'نتزوج', 'زواجي', 'عرسي', 'maries']],
    ['agency', ['وكاله اشهار', 'agence de pub', 'agence de communication', 'marque']],
    ['realestate', ['وكاله عقاريه', 'مرقي', 'promoteur', 'agence immobiliere']],
    ['hotel', ['فندق', 'وكاله سياحيه', 'وكاله اسفار', 'hotel', 'agence de voyage']],
    ['clinic', ['عياده', 'طبيب', 'دكتور', 'محامي', 'موثق', 'clinique', 'cabinet', 'docteur']],
    ['shop', ['محل', 'مطعم', 'مقهى', 'كافي', 'حلويات', 'بيتزيريا', 'restaurant', 'cafe', 'boutique', 'magasin', 'patisserie']],
    ['school', ['مدرسه', 'مركز تكوين', 'اكاديميه', 'ecole', 'academie', 'centre de formation']],
    ['ngo', ['جمعيه', 'association', 'ong']],
    ['public', ['بلديه', 'مديريه', 'ولايه', 'مؤسسه عموميه', 'mairie', 'apc', 'direction', 'wilaya']],
    ['corp', ['شركه كبيره', 'مجمع', 'groupe']],
    ['sme', ['شركه', 'مؤسسه', 'مصنع', 'entreprise', 'societe', 'sarl', 'eurl']],
    ['artist', ['فنان', 'مغني', 'فرقه', 'chanteur', 'artiste', 'groupe musical']],
    ['creator', ['مؤثر', 'يوتيوب', 'صفحتي', 'influenceur', 'influenceuse', 'youtube', 'createur de contenu']],
    ['family', ['عائلتي', 'ولادي', 'ma famille']]
  ];
  const US = [['tv', ['تلفزيون', 'لوحات اشهاريه', 'television', 'tv', 'panneau']], ['excl', ['حصري', 'exclusif']],
    ['ads', ['ممول', 'سبونسور', 'sponsor', 'sponsorise', 'ads', 'publicite payante']], ['social', ['سوشيال', 'صفحه', 'انستغرام', 'فيسبوك', 'instagram', 'facebook', 'reseaux sociaux']]];
  const RU = [['urgent', ['عاجل جدا', 'tres urgent']], ['rush', ['مستعجل', 'عاجل', 'urgent', 'في اقرب وقت', 'غدوه', 'غدا', 'demain', 'ضروري', 'asap']], ['fast', ['بسرعه', 'rapidement', 'vite']]];

  // Approximate one-way road distance from Laghouat (km).
  const PLACES = [['الأغواط', 'laghouat', 0], ['أفلو', 'aflou', 110], ['حاسي الرمل', 'hassi r', 120], ['عين ماضي', 'ain madhi', 70], ['قصر الحيران', 'ksar el hirane', 30], ['تاجموت', 'tadjemout', 45],
    ['الجلفة', 'djelfa', 110], ['غرداية', 'ghardaia', 200], ['تيارت', 'tiaret', 200], ['البيض', 'el bayadh', 230], ['بوسعادة', 'bou saada', 290], ['المسيلة', 'msila', 330],
    ['المدية', 'medea', 320], ['البليدة', 'blida', 380], ['الجزائر', 'alger', 400], ['العاصمة', 'algiers', 400], ['تيبازة', 'tipaza', 430], ['بومرداس', 'boumerdes', 440],
    ['ورقلة', 'ouargla', 380], ['بسكرة', 'biskra', 330], ['الوادي', 'el oued', 520], ['تقرت', 'touggourt', 430], ['سطيف', 'setif', 500], ['باتنة', 'batna', 430],
    ['قسنطينة', 'constantine', 600], ['وهران', 'oran', 560], ['سيدي بلعباس', 'sidi bel abbes', 480], ['تلمسان', 'tlemcen', 620], ['معسكر', 'mascara', 420],
    ['الشلف', 'chlef', 400], ['تيسمسيلت', 'tissemsilt', 270], ['عين الدفلى', 'ain defla', 330], ['تيزي وزو', 'tizi ouzou', 500], ['بجاية', 'bejaia', 560],
    ['عنابة', 'annaba', 760], ['بشار', 'bechar', 680], ['تمنراست', 'tamanrasset', 1500], ['أدرار', 'adrar', 1100], ['النعامة', 'naama', 400], ['سعيدة', 'saida', 330]];

  const MONTHS = [['جانفي', 'يناير', 'janvier', 'jan'], ['فيفري', 'فبراير', 'fevrier', 'fev'], ['مارس', 'مارس', 'mars', 'mar'], ['افريل', 'ابريل', 'avril', 'avr'], ['ماي', 'مايو', 'mai', 'mai'],
    ['جوان', 'يونيو', 'juin', 'juin'], ['جويليه', 'يوليو', 'juillet', 'juil'], ['اوت', 'اغسطس', 'aout', 'aout'], ['سبتمبر', 'سبتمبر', 'septembre', 'sept'], ['اكتوبر', 'اكتوبر', 'octobre', 'oct'],
    ['نوفمبر', 'نوفمبر', 'novembre', 'nov'], ['ديسمبر', 'ديسمبر', 'decembre', 'dec']];
  const DAYS = [['الاحد', 'لحد', 'dimanche'], ['الاثنين', 'لاثنين', 'lundi'], ['الثلاثاء', 'الثلاثا', 'mardi'], ['الاربعاء', 'لاربعا', 'mercredi'], ['الخميس', 'لخميس', 'jeudi'], ['الجمعه', 'جمعه', 'vendredi'], ['السبت', 'سبت', 'samedi']];

  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Whole-word match (Arabic prefixes و/ف/ب/ل/ال allowed before the word).
  function hit(t, kw) { const k = norm(kw); const re = new RegExp('(^|[^\\p{L}])(?:و|ف|ب|ل|ال|لل|بال|وال)?' + esc(k) + '(?=$|[^\\p{L}])', 'u'); return re.test(t); }
  function pick(t, table) { for (const [id, kws] of table) for (const k of kws) if (hit(t, k)) return { id, by: k }; return null; }
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  function findDate(t, now) {
    let m = t.match(/(?:^|\D)(\d{1,2})\s*[\/\-.]\s*(\d{1,2})(?:\s*[\/\-.]\s*(\d{2,4}))?(?!\d)/);
    if (m) { const d = +m[1], mo = +m[2]; let y = m[3] ? +m[3] : now.getFullYear(); if (y < 100) y += 2000;
      if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) { let x = new Date(y, mo - 1, d); if (!m[3] && x < now) x = new Date(y + 1, mo - 1, d); return { v: iso(x), by: m[0].trim() }; } }
    for (let i = 0; i < 12; i++) for (const name of MONTHS[i]) { if (name.length < 3) continue;
      const r = new RegExp('(\\d{1,2})\\s*(?:من\\s*)?(?:شهر\\s*)?' + esc(norm(name)) + '(?=$|[^\\p{L}])', 'u'), mm = t.match(r);
      if (mm) { const d = +mm[1]; if (d >= 1 && d <= 31) { let x = new Date(now.getFullYear(), i, d); if (x < now) x = new Date(now.getFullYear() + 1, i, d); return { v: iso(x), by: mm[0] }; } } }
    if (hit(t, 'بعد غدوه') || hit(t, 'بعد غدا') || hit(t, 'apres-demain') || hit(t, 'apres demain')) { const x = new Date(now); x.setDate(x.getDate() + 2); return { v: iso(x), by: 'بعد غدوة' }; }
    if (hit(t, 'غدوه') || hit(t, 'غدا') || hit(t, 'demain')) { const x = new Date(now); x.setDate(x.getDate() + 1); return { v: iso(x), by: 'غدوة' }; }
    for (let i = 0; i < 7; i++) for (const name of DAYS[i]) if (hit(t, name)) {
      const x = new Date(now); x.setDate(x.getDate() + ((i - x.getDay() + 7) % 7 || 7)); return { v: iso(x), by: name }; }
    if (/(الاسبوع|السيمانه|الجمعه) (الجاي|القادم)|semaine prochaine/.test(t)) { const x = new Date(now); x.setDate(x.getDate() + 7); return { v: iso(x), by: 'الأسبوع الجاي', approx: true }; }
    return null;
  }
  function findBudget(t) {
    const W = { 'مليون': 1, 'مليونين': 2, 'ثلاث ملايين': 3, 'خمس ملايين': 5 };
    for (const k in W) if (new RegExp('(^|[^\\p{L}\\d])' + esc(k) + '(?=$|[^\\p{L}])', 'u').test(t) && !/\d\s*(مليون|ملاين|ملايين)/.test(t)) return { v: W[k] * 10000, by: k };
    let m = t.match(/(\d+(?:[.,]\d+)?)\s*(مليون|ملاين|ملايين|ملاين|million|millions)(?=$|[^\p{L}])/u);
    if (m) return { v: Math.round(parseFloat(m[1].replace(',', '.')) * 10000), by: m[0] };
    m = t.match(/(\d[\d\s.,]{2,})\s*(دج|دينار|da|dzd|dinars?)(?=$|[^\p{L}])/u);
    if (m) return { v: +m[1].replace(/[\s.,]/g, ''), by: m[0] };
    m = t.match(/(\d+)\s*(الف|الاف|alf|mille)(?=$|[^\p{L}])/u);
    if (m) return { v: +m[1] * 1000, by: m[0] };
    m = t.match(/(ميزانيه|ميزانيتي|budget|بـ?حوالي|في حدود)\D{0,12}(\d[\d\s.,]{3,})/u);
    if (m) return { v: +m[2].replace(/[\s.,]/g, ''), by: m[0] };
    return null;
  }

  window.MVAnalyze = function (raw, now = new Date()) {
    const t = norm(raw), R = { why: {} }, set = (k, v, by) => { if (v == null || v === '') return; R[k] = v; if (by) R.why[k] = by; };
    const sv = pick(t, SVC); if (sv) set('sv', sv.id, sv.by);
    const ct = pick(t, CT); if (ct) set('ct', ct.id, ct.by);
    const us = pick(t, US); if (us) set('us', us.id, us.by);
    const ru = pick(t, RU); if (ru) set('ru', ru.id, ru.by);
    const dt = findDate(t, now); if (dt) set('dt', dt.v, dt.by);
    for (const [ar, fr, km] of PLACES) if (hit(t, ar) || hit(t, fr)) { set('place', ar, ar); R.km = km * 2; R.out = km > 60; R.nights = km >= 350 ? 1 : 0; break; }
    const bd = findBudget(t); if (bd && bd.v >= 1000) set('budget', bd.v, bd.by);
    let m = t.match(/(\d+)\s*(صوره|صور|تصويره|photos?|pics?)(?=$|[^\p{L}])/u); if (m) set('photos', +m[1], m[0]);
    m = t.match(/(\d+)\s*(ثانيه|ثواني|seconde?s?|sec|s)(?=$|[^\p{L}])/u) || t.match(/(\d+)\s*(دقيقه|دقايق|دقائق|minutes?|min)(?=$|[^\p{L}])/u); if (m) set('video', m[0], m[0]);
    m = t.match(/(\d+)\s*(اشخاص|شخص|افراد|personnes?)(?=$|[^\p{L}])/u); if (m) set('people', +m[1], m[0]);
    m = String(raw).match(/(?:^|\s)@([A-Za-z0-9._]{2,30})/); if (m) set('ig', m[1], '@' + m[1]);
    m = String(raw).replace(/[\s.-]/g, '').match(/(?:\+?213|0)([567]\d{8})/); if (m) set('phone', '0' + m[1], '0' + m[1]);
    m = String(raw).match(/(?:معاك|معاكم|انا|أنا|اسمي|c'est|je suis|moi c'est)\s+([^\s،,.!؟?]{2,20}(?:\s+[^\s،,.!؟?]{2,20})?)/i);
    if (m && !/^(حاب|نحب|نحوس|بغيت|طالب|طالبه|نسقسي|من|في|je|un|une)$/i.test(m[1].split(/\s+/)[0])) { const w = m[1].replace(/^(السيد|السيدة|السيده|الأخ|الاخ|الأخت|الاخت)\s+/, '').split(/\s+/); set('name', /^[A-Z]/.test(w[0]) && w[1] && /^[A-Z]/.test(w[1]) ? w[0] + ' ' + w[1] : w[0], m[0]); }
    const urls = String(raw).match(/https?:\/\/\S+/g); if (urls) set('refs', urls.join(' '), 'رابط');
    return R;
  };
})();
