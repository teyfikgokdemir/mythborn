// Mythborn Astrology Platform — 12 Zodiac Signs Guide & In-Depth Archetypal Compendium
import { ASTROLOGY_LOCALES, ZODIAC_SIGNS, ZODIAC_LOCALIZED } from '../i18n.js';
import { getRouteHref } from '../layout.js';
import { ZODIAC_COMPENDIUM } from '../zodiac-compendium.js';
import { getToolSeo } from '../seo-content.js';

const credits = [
  [
    "Jwanamaker",
    "3.0",
    "New_Mexico_Bighorn_Sheep.JPG"
  ],
  [
    "Philip Halling / Geograph",
    "2.0",
    "A_Friesian_Bull%2C_Llandeilo_Graban_-_geograph.org.uk_-_579885.jpg"
  ],
  [
    "William A. Macis",
    "",
    "Mauch_Twins.jpg"
  ],
  [
    "© Hans Hillewaert",
    "4.0",
    "Cancer_pagurus.jpg"
  ],
  [
    "Giles Laurent",
    "4.0",
    "020_The_lion_king_Snyggve_in_the_Serengeti_National_Park_Photo_by_Giles_Laurent.jpg"
  ],
  [
    "kallerna",
    "4.0",
    "Vehn%C3%A4pelto_6.jpg"
  ],
  [
    "Poussin jean",
    "3.0",
    "Balance_%C3%A0_tabac_1850.JPG"
  ],
  [
    "Shantanu Kuveskar",
    "4.0",
    "Scorpion_Photograph_By_Shantanu_Kuveskar.jpg"
  ],
  [
    "RX-Guru / Saibo",
    "3.0",
    "ArcheryGermanyEarly1980s-2.jpg"
  ],
  [
    "Giles Laurent",
    "4.0",
    "003_Wild_Alpine_Ibex_Sunset_Creux_du_Van_Mont_Racine_Photo_by_Giles_Laurent.jpg"
  ],
  [
    "Diego Delso, delso.photo",
    "4.0",
    "Cascada_Dynjandi%2C_Vestfir%C3%B0ir%2C_Islandia%2C_2014-08-14%2C_DD_136-138_HDR.JPG"
  ],
  [
    "Asturio Cantabrio",
    "4.0",
    "Ojiya_Nishikigoi_no_Sato_ac_%283%29.jpg"
  ]
];

export const renderZodiacIndexView = ({ locale = 'tr', searchParams = {} }) => {
  const t = ASTROLOGY_LOCALES[locale] || ASTROLOGY_LOCALES.tr;
  const isRtl = t.dir === 'rtl';
  const arrow = isRtl ? '←' : '→';

  const requestedSign = searchParams.sign || 'koc';
  const activeSlug = ZODIAC_COMPENDIUM[requestedSign] ? requestedSign : 'koc';
  const photoIndex = Math.max(0,ZODIAC_SIGNS.findIndex(s => s.slug === activeSlug));
  const [author,license,file] = credits[photoIndex];
  const activeData = ZODIAC_COMPENDIUM[activeSlug];
  const activeSignMeta = ZODIAC_SIGNS.find(s => s.slug === activeSlug) || ZODIAC_SIGNS[0];

  const loc = locale === 'gr' ? 'el' : ['tr', 'en', 'el', 'es', 'ar'].includes(locale) ? locale : 'tr';

  const activeSignName = activeData.names[loc] || activeData.names.tr;
  const activeArchetype = activeData.archetypeTitle[loc] || activeData.archetypeTitle.tr;
  const activeSoul = activeData.soulEssence[loc] || activeData.soulEssence.tr;
  const activeStrengths = activeData.strengths[loc] || activeData.strengths.tr;
  const activeShadows = activeData.shadows[loc] || activeData.shadows.tr;
  const activeLove = activeData.loveStyle[loc] || activeData.loveStyle.tr;
  const activeCareer = activeData.careerVocation[loc] || activeData.careerVocation.tr;
  const activeLesson = activeData.lifeLesson[loc] || activeData.lifeLesson.tr;
  const roles = {
    en: ['Identity and purpose', 'Emotional needs', 'First impressions', 'All twelve signs', 'Explore the twelve archetypes', 'Select a sign to open its full profile.'],
    el: ['Ταυτότητα και σκοπός','Συναισθηματικές ανάγκες','Πρώτες εντυπώσεις','Όλα τα ζώδια','Τα δώδεκα αρχέτυπα','Επίλεξε ζώδιο για να δεις το προφίλ του.'],
    es: ['Identidad y propósito','Necesidades emocionales','Primeras impresiones','Todos los signos','Los doce arquetipos','Elige un signo para abrir su perfil completo.'],
    ar: ['الهوية والغاية','الاحتياجات العاطفية','الانطباع الأول','جميع الأبراج','النماذج الاثنا عشر','اختر برجاً للاطلاع على تفاصيله.'],
    tr: ['', '', '', 'Tüm burçlar', 'Zodyakın 12 Arketipi', 'Bir burç seçerek ayrıntılı dosyasını aç.']
  }[loc];
  const activeInBigThree = loc === 'tr' ? activeData.inBigThree : {
    sun: roles[0] + ' · ' + activeArchetype,
    moon: roles[1] + ' · ' + activeLove,
    rising: roles[2] + ' · ' + activeStrengths.join(', ')
  };
  const seo = getToolSeo({
    locale: loc,
    type: 'zodiac',
    t,
    routeHref: (routeKey) => getRouteHref(locale, routeKey)
  });

  const elementLabel = (ZODIAC_LOCALIZED.elements[activeData.element] && ZODIAC_LOCALIZED.elements[activeData.element][loc]) || activeData.element;
  const qualityLabel = (ZODIAC_LOCALIZED.qualities[activeData.quality] && ZODIAC_LOCALIZED.qualities[activeData.quality][loc]) || activeData.quality;
  const rulerLabel = (ZODIAC_LOCALIZED.rulers[activeSignMeta.ruler] && ZODIAC_LOCALIZED.rulers[activeSignMeta.ruler][loc]) || activeSignMeta.ruler;
  const datesLabel = (ZODIAC_LOCALIZED.dates[activeSlug] && ZODIAC_LOCALIZED.dates[activeSlug][loc]) || activeSignMeta.dates;

  // 12 sign selector pills
  const selectorHtml = ZODIAC_SIGNS.map(s => {
    const isCur = s.slug === activeSlug;
    const sName = s[loc] || s.tr;
    return `
      <a href="${getRouteHref(locale, 'zodiac')}?sign=${s.slug}#dossier" class="zodiac-pill-item ${isCur ? 'is-active' : ''}">
        <span class="zodiac-pill-glyph" aria-hidden="true">${s.symbol}</span>
        <span class="zodiac-pill-label">${sName}</span>
      </a>
    `;
  }).join('');

  // 12 cards grid
  const cardsHtml = ZODIAC_SIGNS.map((sign) => {
    const signName = sign[loc] || sign.tr;
    const comp = ZODIAC_COMPENDIUM[sign.slug] || {};
    const signArchetype = comp.archetypeTitle?.[loc] || comp.archetypeTitle?.tr || '';
    const signSoul = comp.soulEssence?.[loc] || comp.soulEssence?.tr || '';

    const signElementLabel = (ZODIAC_LOCALIZED.elements[sign.element] && ZODIAC_LOCALIZED.elements[sign.element][loc]) || sign.element;
    const signQualityLabel = (ZODIAC_LOCALIZED.qualities[sign.quality] && ZODIAC_LOCALIZED.qualities[sign.quality][loc]) || sign.quality;
    const signRulerLabel = (ZODIAC_LOCALIZED.rulers[sign.ruler] && ZODIAC_LOCALIZED.rulers[sign.ruler][loc]) || sign.ruler;
    const signDatesLabel = (ZODIAC_LOCALIZED.dates[sign.slug] && ZODIAC_LOCALIZED.dates[sign.slug][loc]) || sign.dates;

    const naturalTitle = locale === 'tr' ? `${signName} Burcu`
      : locale === 'en' ? `${signName} Archetype`
      : locale === 'el' ? `Ζώδιο ${signName}`
      : locale === 'es' ? `Signo ${signName}`
      : `برج ${signName}`;

    const isFeatured = sign.slug === activeSlug;

    const upperElement = loc === 'tr' ? signElementLabel.replace(/i/g, 'İ').toUpperCase() : signElementLabel.toUpperCase();

    return `
      <article id="${sign.slug}" class="zodiac-natural-card ${isFeatured ? 'is-featured-border' : ''}">
        <div class="zodiac-natural-header">
          <div class="zodiac-icon-badge" aria-hidden="true">
            <span class="zodiac-glyph-mark">${sign.symbol}</span>
          </div>
          <span class="zodiac-element-tag element-${sign.element}">${upperElement}</span>
        </div>

        <h3 class="zodiac-natural-title">${naturalTitle}</h3>
        <p class="zodiac-archetype-subtitle">✦ ${signArchetype}</p>
        <p class="zodiac-natural-ruler">🪐 ${signRulerLabel} · ${signQualityLabel}</p>
        <div class="zodiac-natural-dates">${signDatesLabel}</div>

        <p class="zodiac-card-desc">
          ${signSoul}
        </p>

        <div class="zodiac-card-footer">
          <a href="${getRouteHref(locale, 'zodiac')}?sign=${sign.slug}#dossier" class="zodiac-deep-link">
            <span>${locale === 'tr' ? 'Detaylı Dosyayı Aç' : locale === 'en' ? 'Open Deep Dossier' : locale === 'el' ? 'Πλήρης Οδηγός' : locale === 'es' ? 'Ver Dossier Profundo' : 'فتح الدليل المفصل'}</span>
            <span aria-hidden="true">${arrow}</span>
          </a>
        </div>
      </article>
    `;
  }).join('');

  return `
    <section class="astro-hero" style="padding-bottom:20px">
      <div class="astro-container">
        <span class="astro-hero-eyebrow">✦ ${{tr:'12 BURÇ ARKETİPİ, DERİN PSİKOLOJİ & KOZMİK MİZAÇ',en:'12 ZODIAC ARCHETYPES, DEPTH PSYCHOLOGY & COSMIC TEMPERAMENT',el:'12 ΖΩΔΙΑΚΑ ΑΡΧΕΤΥΠΑ, ΨΥΧΟΛΟΓΙΑ ΤΟΥ ΒΑΘΟΥΣ & ΚΟΣΜΙΚΗ ΙΔΙΟΣΥΓΚΡΑΣΙΑ',es:'12 ARQUETIPOS ZODIACALES, PSICOLOGÍA PROFUNDA Y TEMPERAMENTO CÓSMICO',ar:'النماذج الأصلية للأبراج الـ 12 وعلم نفس الأعماق والمزاج الكوني'}[locale] || '12 ZODIAC ARCHETYPES'}</span>
        <h1>${t.sections.zodiacTitle}</h1>
        <p class="astro-hero-lead">${{tr:'Her burç; yaşamın farklı bir arzusunu, ışığını ve gölgesini temsil eden kadim bir arketiptir. Kendinizi, partnerinizi ve sevdiklerinizi yüzeysel genellemelerle değil, derin psikolojik boyutlarıyla keşfedin.',en:'Each sign is a timeless archetype carrying distinct light, shadow and soul desires. Explore psychological depths rather than superficial stereotypes.',el:'Κάθε ζώδιο είναι ένα διαχρονικό αρχέτυπο που φέρει φως, σκιά και βαθύτερες επιθυμίες.',es:'Cada signo es un arquetipo atemporal con luz, sombra y aspiraciones esenciales.',ar:'كل برج هو نموذج أصيل خالد يحمل النور والظل والدوافع النفسية العميقة.'}[locale] || t.sections.zodiacSub}</p>

        <!-- 12 Burç Hızlı Gezinti Çubuğu -->
        <div class="zodiac-selector-scroll">
          ${selectorHtml}
        </div>
      </div>
    </section>

    <!-- Seçili Burcun Derinlemesine Arketip Dosyası (Deep-Dive Dossier) -->
    <section class="astro-section" id="dossier" style="padding-top:20px; padding-bottom:40px">
      <div class="astro-container">
        <div class="zodiac-dossier-card">
          <!-- Dosya Başlığı -->
          <div class="zodiac-dossier-hero">
            <div style="display:flex; align-items:center; gap:20px; flex-wrap:wrap">
              <figure class="zodiac-photo">
                <img src="/atelier/z${photoIndex}.webp" alt="${activeSignName}">
                <figcaption dir="ltr" class="photo-credit"><a href="https://commons.wikimedia.org/wiki/File:${file}">${author}</a> · ${license?`<a href="https://creativecommons.org/licenses/by-sa/${license}/">CC BY-SA ${license}</a>`:'Public domain'} · Wikimedia Commons · WebP / crop</figcaption>
              </figure>
              <div>
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:6px">
                  <span class="zodiac-element-tag element-${activeData.element}">${elementLabel.toUpperCase()}</span>
                  <span class="zodiac-quality-tag">${qualityLabel.toUpperCase()}</span>
                  <span class="zodiac-ruler-tag">🪐 ${rulerLabel}</span>
                </div>
                <h2 class="zodiac-dossier-title">${activeSignName} ${{tr:'Burcu',en:'Archetype',el:'Ζώδιο',es:'Signo',ar:'برج'}[locale] || 'Sign'}: ${activeArchetype}</h2>
                <span class="zodiac-dossier-dates">${datesLabel}</span>
              </div>
            </div>
            <a href="${getRouteHref(locale, 'natal')}" class="astro-cta-gold" style="margin-left:auto">
              <span>${{tr:`${activeSignName} Haritanı Çıkar`,en:`Generate ${activeSignName} Chart`,el:`Γενέθλιος Χάρτης για ${activeSignName}`,es:`Generar Carta de ${activeSignName}`,ar:`استخرج خريطة ${activeSignName}`}[locale] || t.menu.ctaQuick}</span>
              <span aria-hidden="true">${arrow}</span>
            </a>
          </div>

          <!-- 1. Ruhsal Öz & Çekirdek Portre -->
          <div class="zodiac-dossier-block">
            <h4 class="zodiac-dossier-block-title">✦ ${{tr:'Ruhsal Çekirdek & Yaşam Motivasyonu',en:'Soul Essence & Core Drive',el:'Πυρήνας Ύπαρξης & Κινητήριος Δύναμη',es:'Esencia Espiritual y Motivación Vital',ar:'الجوهر الروحي والدافع الأساسي'}[locale] || 'Soul Essence & Core Drive'}</h4>
            <p class="zodiac-dossier-lead-text">${activeSoul}</p>
          </div>

          <!-- 2. Işık ve Gölge (2 Sütun Yan Yana: İnsanın Kendini Bulduğu Alan) -->
          <div class="zodiac-light-shadow-grid">
            <div class="zodiac-light-box">
              <h4 class="zodiac-light-title">
                <span style="color:#4ade80">✦</span>
                <span>${{tr:'Işık & Doğuştan Gelen Üstün Yetenekler',en:'Radiance & Natural Gifts',el:'Φως & Έμφυτα Χαρίσματα',es:'Luz y Talentos Innatos',ar:'النور والمواهب الفطرية'}[locale] || 'Radiance & Natural Gifts'}</span>
              </h4>
              <ul class="zodiac-bullet-list">
                ${activeStrengths.map(s => `<li>${s}</li>`).join('')}
              </ul>
            </div>

            <div class="zodiac-shadow-box">
              <h4 class="zodiac-shadow-title">
                <span style="color:#f87171">✦</span>
                <span>${{tr:'Gölge Yönler & Kendini Sabote Ettiği Kör Noktalar',en:'Shadows & Blind Spots',el:'Σκιές & Τυφλά Σημεία',es:'Sombras y Puntos Ciegos',ar:'الظلال ونقاط التعطيل الذاتي'}[locale] || 'Shadows & Blind Spots'}</span>
              </h4>
              <ul class="zodiac-bullet-list">
                ${activeShadows.map(s => `<li>${s}</li>`).join('')}
              </ul>
            </div>
          </div>

          <!-- 3. Aşk, İlişkiler ve Kariyer (2 Sütun) -->
          <div class="zodiac-light-shadow-grid" style="margin-top:20px">
            <div class="zodiac-theme-box">
              <h4 class="zodiac-theme-title">
                <span>❤️</span>
                <span>${{tr:'Aşk, Bağlanma ve Sevgi Dili',en:'Love & Relational Dynamics',el:'Αγάπη, Δεσμός & Γλώσσα Συναισθήματος',es:'Amor, Vínculo y Lenguaje Afectivo',ar:'الحب والارتباط ولغة المشاعر'}[locale] || 'Love & Relational Dynamics'}</span>
              </h4>
              <p class="zodiac-theme-text">${activeLove}</p>
            </div>

            <div class="zodiac-theme-box">
              <h4 class="zodiac-theme-title">
                <span>⚡</span>
                <span>${{tr:'Kariyer, Üretkenlik ve Başarı Alanı',en:'Vocation, Drive & Mastery',el:'Σταδιοδρομία, Παραγωγικότητα & Κατάκτηση',es:'Vocación, Productividad y Logro',ar:'المسار المهني والإنتاجية والإنجاز'}[locale] || 'Vocation, Drive & Mastery'}</span>
              </h4>
              <p class="zodiac-theme-text">${activeCareer}</p>
            </div>
          </div>

          <!-- 4. Ruhsal Tekamül & Yaşam Dersi -->
          <div class="zodiac-dossier-block" style="margin-top:20px; background:rgba(212,175,55,0.04); border-color:rgba(212,175,55,0.2)">
            <h4 class="zodiac-dossier-block-title" style="color:var(--gold-bright)">✦ ${{tr:'Kozmik Yaşam Dersi & Ruhsal Denge',en:'Evolutionary Life Lesson',el:'Εξελικτικό Μάθημα Ζωής & Ισορροπία',es:'Lección de Vida Evolutiva y Equilibrio',ar:'الدرس التطوري للحياة والتوازن الروحي'}[locale] || 'Evolutionary Life Lesson'}</h4>
            <p class="zodiac-dossier-lead-text" style="color:#f8f6f0">${activeLesson}</p>
          </div>

          <!-- 5. Büyük Üçlüdeki Yeri -->
          <div class="zodiac-big3-role-box">
            <h4 class="zodiac-dossier-block-title">✦ ${{tr:`${activeSignName} Burcunun Büyük Üçlüdeki Rolü`,en:`${activeSignName} in the Cosmic Big Three`,el:`Ο ρόλος του/της ${activeSignName} στη Μεγάλη Τριάδα`,es:`Rol de ${activeSignName} en los Tres Grandes`,ar:`دور ${activeSignName} في الثلاثي الأكبر`}[locale] || `${activeSignName} in the Big Three`}</h4>
            <div class="zodiac-big3-grid">
              <div class="zodiac-big3-col">
                <strong style="color:var(--gold)">☉ ${{tr:'Güneş Bu Burçtaysa',en:'If Sun is Here',el:'Αν ο Ήλιος είναι εδώ',es:'Si el Sol está aquí',ar:'إذا كانت الشمس هنا'}[locale] || 'If Sun is Here'}:</strong>
                <p>${activeInBigThree.sun}</p>
              </div>
              <div class="zodiac-big3-col">
                <strong style="color:var(--gold)">☽ ${{tr:'Ay Bu Burçtaysa',en:'If Moon is Here',el:'Αν η Σελήνη είναι εδώ',es:'Si la Luna está aquí',ar:'إذا كان القمر هنا'}[locale] || 'If Moon is Here'}:</strong>
                <p>${activeInBigThree.moon}</p>
              </div>
              <div class="zodiac-big3-col">
                <strong style="color:var(--gold)">↑ ${{tr:'Yükselen Bu Burçtaysa',en:'If Ascendant is Here',el:'Αν ο Ωροσκόπος είναι εδώ',es:'Si el Ascendente está aquí',ar:'إذا كان الطالع هنا'}[locale] || 'If Ascendant is Here'}:</strong>
                <p>${activeInBigThree.rising}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 12 Burcun Tamamını İnceleme Galerisi -->
    <section class="astro-section" style="border-top:1px solid var(--border)">
      <div class="astro-container">
        <div class="astro-section-head" style="margin-bottom:32px">
          <span class="astro-card-tag">✦ ${roles[3]}</span>
          <h2>${roles[4]}</h2>
          <p>${roles[5]}</p>
        </div>

        <div class="astro-grid-3">
          ${cardsHtml}
        </div>
      </div>
    </section>
    <section class="astro-section" id="zodiac-seo-content">
      <div class="astro-container">${seo.html}</div>
    </section>
  `;
};
