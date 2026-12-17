// Mythborn Astrology Platform — Synastry & Relationship Dynamics
import { ASTROLOGY_LOCALES } from '../i18n.js';
import { getRouteHref } from '../layout.js';
import { calculatePlanetaryPositions, lookupCity, MAJOR_ASPECTS, normalizeLongitude, ENGINE_METADATA } from '../data-core.js';
import { localToUtc } from '../../astrology.js';

export const renderSynastryView = ({ locale = 'tr', searchParams = {} }) => {
  const t = ASTROLOGY_LOCALES[locale] || ASTROLOGY_LOCALES.tr;
  const isRtl = t.dir === 'rtl';
  const arrow = isRtl ? '←' : '→';
  const loc = locale === 'gr' ? 'el' : ['tr', 'en', 'el', 'es', 'ar'].includes(locale) ? locale : 'tr';

  const [flow, ease, growth, tension, lights, solar, interactions, caution, aspects, timing] = {
    tr:['Uyumlu Açılar','Üçgen ve sekstil temaslar','Gelişim ve gerilim','Kare ve karşıt temaslar','Işıklar uyumu','Güneş burcu dinamikleri','İki harita arasındaki belirgin açılar','Açılar semboliktir. İlişkinin geleceğini belirlemez.', ['Kavuşum','Sekstil','Kare','Üçgen','Karşıt'],'Saat girilmezse karşılaştırma 12.00 UTC üzerinden yapılır.'],
    en:['Harmonious aspects','Trines and sextiles','Growth and tension','Squares and oppositions','Luminaries','Sun signs','Major aspects between charts','Symbolic aspects cannot predict the outcome of a relationship.', ['Conjunction','Sextile','Square','Trine','Opposition'],'Without a time, the comparison uses 12:00 UTC.'],
    el:['Αρμονικές όψεις','Τρίγωνα και εξάγωνα','Ανάπτυξη και ένταση','Τετράγωνα και αντιθέσεις','Φώτα','Ηλιακά ζώδια','Κύριες όψεις μεταξύ των χαρτών','Οι συμβολικές όψεις δεν προβλέπουν την πορεία της σχέσης.', ['Σύνοδος','Εξάγωνο','Τετράγωνο','Τρίγωνο','Αντίθεση'],'Χωρίς ώρα η σύγκριση γίνεται στις 12:00 UTC.'],
    es:['Aspectos armónicos','Trígonos y sextiles','Crecimiento y tensión','Cuadraturas y oposiciones','Luminarias','Signos solares','Aspectos principales entre cartas','Los aspectos son simbólicos y no predicen el futuro de la relación.', ['Conjunción','Sextil','Cuadratura','Trígono','Oposición'],'Si no indicas una hora, se usan las 12:00 UTC.'],
    ar:['الجوانب المتناغمة','التثليث والتسديس','النمو والتوتر','التربيع والمقابلة','النيران','الأبراج الشمسية','أبرز الزوايا بين الخريطتين','الزوايا رمزية ولا تحدد مستقبل العلاقة.', ['اقتران','تسديس','تربيع','تثليث','مقابلة'],'عند غياب الوقت نعتمد الساعة 12:00 بالتوقيت العالمي.']
  }[loc];
  const safeValue = text => String(text).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const p1Date = searchParams.p1_date || '';
  const p1City = searchParams.p1_city || 'Istanbul';
  const p2Date = searchParams.p2_date || '';
  const p2City = searchParams.p2_city || 'Istanbul';

  let synastryResult = null;
  let timeError = '';
  const localTime = {tr:'Yerel doğum saati', en:'Local birth time',el:'Τοπική ώρα γέννησης',es:'Hora local de nacimiento',ar:'وقت الميلاد المحلي'}[loc];
  const instant = (date, city, time) => {
    if (!time) return new Date(date + 'T12:00:00Z');
    const zone = lookupCity(city, {exact:true})?.timezone;
    if (!zone) throw new Error('city');
    return localToUtc(date,time,zone,{rejectAmbiguous:true});
  };

  if (p1Date && p2Date && /^\d{4}-\d{2}-\d{2}$/.test(p1Date) && /^\d{4}-\d{2}-\d{2}$/.test(p2Date)) {
    try {
      const p1Instant = instant(p1Date, p1City, searchParams.p1_time);
      const p2Instant = instant(p2Date, p2City, searchParams.p2_time);

      const p1Planets = calculatePlanetaryPositions(p1Instant, locale);
      const p2Planets = calculatePlanetaryPositions(p2Instant, locale);

      const crossAspects = [];
      for (const a of p1Planets) {
        for (const b of p2Planets) {
          const rawDist = Math.abs(normalizeLongitude(a.longitude) - normalizeLongitude(b.longitude));
          const dist = rawDist > 180 ? 360 - rawDist : rawDist;

          for (const asp of MAJOR_ASPECTS) {
            const delta = Math.abs(dist - asp.angle);
            if (delta <= asp.orb) {
              crossAspects.push({
                p1: a.name,
                p1Sign: a.sign,
                p2: b.name,
                p2Sign: b.sign,
                type: aspects[MAJOR_ASPECTS.indexOf(asp)],
                angle: asp.angle,
                dist: Number(dist.toFixed(2)),
                orb: Number(delta.toFixed(2)),
                nature: asp.nature
              });
              break;
            }
          }
        }
      }

      const harmonious = crossAspects.filter(x => x.nature === 'harmonious').length;
      const challenging = crossAspects.filter(x => x.nature === 'challenging').length;

      synastryResult = {
        p1Sun: p1Planets.find(p => p.id === 'sun'),
        p1Moon: p1Planets.find(p => p.id === 'moon'),
        p2Sun: p2Planets.find(p => p.id === 'sun'),
        p2Moon: p2Planets.find(p => p.id === 'moon'),
        aspects: crossAspects.sort((a, b) => a.orb - b.orb).slice(0, 15),
        counts: { harmonious, challenging, total: crossAspects.length }
      };
    } catch {
      timeError = {tr:'Şehir ve doğum saatini kontrol et.',en:'Check the city and birth time.',el:'Έλεγξε την πόλη και την ώρα.',es:'Revisa la ciudad y la hora.',ar:'تحقق من المدينة ووقت الميلاد.'}[loc];
    }
  }

  const synHero = {
    tr: {
      eyebrow: '✦ İKİ DOĞUM HARİTASI ARASI AÇISAL ETKİLEŞİM',
      title: `${t.menu.synastry} ve İlişki Dinamikleri`,
      lead: 'İki doğum haritası arasındaki gezegen temasları, iletişim eşikleri, çekim ve gelişim alanlarını matematiksel olarak karşılaştırın.'
    },
    en: {
      eyebrow: '✦ ANGULAR INTERACTION BETWEEN TWO BIRTH CHARTS',
      title: `${t.menu.synastry} & Relationship Dynamics`,
      lead: 'Compare planetary aspects, communication thresholds, resonance and growth dynamics between two natal charts.'
    },
    el: {
      eyebrow: '✦ ΓΩΝΙΑΚΗ ΑΛΛΗΛΕΠΙΔΡΑΣΗ ΔΥΟ ΓΕΝΕΘΛΙΩΝ ΧΑΡΤΩΝ',
      title: `${t.menu.synastry} & Δυναμική Σχέσεων`,
      lead: 'Συγκρίνετε πλανητικές όψεις, επικοινωνία, συντονισμό και πεδία εξέλιξης ανάμεσα σε δύο γενέθλιους χάρτες.'
    },
    es: {
      eyebrow: '✦ INTERACCIÓN ANGULAR ENTRE DOS CARTAS NATALES',
      title: `${t.menu.synastry} y Dinámicas de Relación`,
      lead: 'Compara aspectos planetarios, comunicación, resonancia y áreas de crecimiento entre dos cartas natales.'
    },
    ar: {
      eyebrow: '✦ التفاعل الزاوي بين خريطتي ميلاد',
      title: `${t.menu.synastry} وديناميكيات العلاقة`,
      lead: 'قارن الجوانب الكوكبية وحدود التواصل والرنين ومجالات النمو بين خريطتي ميلاد بدقة فلكية.'
    }
  }[loc] || {
    eyebrow: '✦ ANGULAR INTERACTION BETWEEN TWO BIRTH CHARTS',
    title: `${t.menu.synastry} & Relationship Dynamics`,
    lead: 'Compare planetary aspects, communication thresholds, resonance and growth dynamics between two natal charts.'
  };

  return `
    <section class="astro-hero">
      <div class="astro-container">
        <span class="astro-hero-eyebrow">${synHero.eyebrow}</span>
        <h1>${synHero.title}</h1>
        <p class="astro-hero-lead">${synHero.lead}</p>
      </div>
    </section>

    <section class="astro-section">
      <div class="astro-container">
        <div class="astro-form-card" style="max-width:880px; margin:0 auto">
          <p style="text-align:center">${timing}</p>
          ${timeError ? '<p role="alert">'+timeError+'</p>' : ''}
          <form action="${getRouteHref(locale, 'synastry')}" method="post" autocomplete="off">
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%,320px), 1fr)); gap:24px">
              <!-- 1. Kişi -->
              <div class="synastry-person-card">
                <div class="synastry-person-head">
                  <h3 class="synastry-person-title">
                    <span>✦</span>
                    <span>${locale === 'tr' ? '1. Kişinin Bilgileri' : locale === 'en' ? 'Person 1 Details' : locale === 'el' ? '1ο Άτομο' : locale === 'es' ? 'Persona 1' : 'بيانات الطرف الأول'}</span>
                  </h3>
                  <span class="synastry-person-badge">${locale === 'tr' ? 'Referans' : locale === 'en' ? 'Reference' : locale === 'el' ? 'Αναφορά' : locale === 'es' ? 'Referencia' : 'مرجع'}</span>
                </div>
                <div class="astro-form-group">
                  <label for="p1-date">${locale === 'tr' ? 'Doğum Tarihi *' : locale === 'en' ? 'Date of Birth *' : locale === 'el' ? 'Ημερομηνία Γέννησης *' : locale === 'es' ? 'Fecha de Nacimiento *' : 'تاريخ الميلاد *'}</label>
                  <input type="date" id="p1-date" name="p1_date" required value="${safeValue(p1Date) || '1992-05-14'}" autocomplete="off">
                  <label for="p1-time">${localTime}</label>
                  <input id="p1-time" type="time" name="p1_time" value="${safeValue(searchParams.p1_time || '')}">
                </div>
                <div class="astro-form-group">
                  <label for="p1-city">${locale === 'tr' ? 'Doğum Şehri *' : locale === 'en' ? 'City of Birth *' : locale === 'el' ? 'Πόλη Γέννησης *' : locale === 'es' ? 'Ciudad de Nacimiento *' : 'مدينة الميلاد *'}</label>
                  <input type="text" id="p1-city" name="p1_city" required value="${safeValue(p1City) || 'Istanbul'}" placeholder="${{tr:'İstanbul, Ankara, İzmir...',en:'London, New York, Paris...',el:'Αθήνα, Θεσσαλονίκη, Πάτρα...',es:'Madrid, Barcelona, Buenos Aires...',ar:'القاهرة، الرياض، دبي...'}[locale] || 'London, New York, Paris...'}" autocomplete="off">
                  <div class="natal-city-quick-picks" style="margin-top:6px">
                    <button type="button" onclick="document.getElementById('p1-city').value='Istanbul'">İstanbul</button>
                    <button type="button" onclick="document.getElementById('p1-city').value='Ankara'">Ankara</button>
                    <button type="button" onclick="document.getElementById('p1-city').value='Izmir'">İzmir</button>
                    <button type="button" onclick="document.getElementById('p1-city').value='London'">London</button>
                  </div>
                </div>
              </div>

              <!-- 2. Kişi -->
              <div class="synastry-person-card">
                <div class="synastry-person-head">
                  <h3 class="synastry-person-title">
                    <span>✦</span>
                    <span>${locale === 'tr' ? '2. Kişinin Bilgileri' : locale === 'en' ? 'Person 2 Details' : locale === 'el' ? '2ο Άτομο' : locale === 'es' ? 'Persona 2' : 'بيانات الطرف الثاني'}</span>
                  </h3>
                  <span class="synastry-person-badge">${locale === 'tr' ? 'Partner / Çift' : locale === 'en' ? 'Partner' : locale === 'el' ? 'Σύντροφος' : locale === 'es' ? 'Pareja' : 'الشريك'}</span>
                </div>
                <div class="astro-form-group">
                  <label for="p2-date">${locale === 'tr' ? 'Doğum Tarihi *' : locale === 'en' ? 'Date of Birth *' : locale === 'el' ? 'Ημερομηνία Γέννησης *' : locale === 'es' ? 'Fecha de Nacimiento *' : 'تاريخ الميلاد *'}</label>
                  <input type="date" id="p2-date" name="p2_date" required value="${safeValue(p2Date) || '1994-09-23'}" autocomplete="off">
                  <label for="p2-time">${localTime}</label>
                  <input id="p2-time" type="time" name="p2_time" value="${safeValue(searchParams.p2_time || '')}">
                </div>
                <div class="astro-form-group">
                  <label for="p2-city">${locale === 'tr' ? 'Doğum Şehri *' : locale === 'en' ? 'City of Birth *' : locale === 'el' ? 'Πόλη Γέννησης *' : locale === 'es' ? 'Ciudad de Nacimiento *' : 'مدينة الميلاد *'}</label>
                  <input type="text" id="p2-city" name="p2_city" required value="${safeValue(p2City) || 'Ankara'}" placeholder="${{tr:'Ankara, İstanbul, İzmir...',en:'Paris, Rome, Athens...',el:'Θεσσαλονίκη, Αθήνα, Ηράκλειο...',es:'Barcelona, Madrid, Bogotá...',ar:'دبي، القاهرة، بيروت...'}[locale] || 'Paris, Rome, Athens...'}" autocomplete="off">
                  <div class="natal-city-quick-picks" style="margin-top:6px">
                    <button type="button" onclick="document.getElementById('p2-city').value='Ankara'">Ankara</button>
                    <button type="button" onclick="document.getElementById('p2-city').value='Istanbul'">İstanbul</button>
                    <button type="button" onclick="document.getElementById('p2-city').value='Izmir'">İzmir</button>
                    <button type="button" onclick="document.getElementById('p2-city').value='Athens'">Athens</button>
                  </div>
                </div>
              </div>
            </div>

            <div style="margin-top:24px">
              <button type="submit" class="astro-btn-primary" style="width:100%; justify-content:center">
                <span>${locale === 'tr' ? 'Sinastri Haritasını Karşılaştır' : locale === 'en' ? 'Compare Synastry Charts' : locale === 'el' ? 'Σύγκριση Συναστρίας' : locale === 'es' ? 'Comparar Sinastría' : 'مقارنة التوافق الفلكي'}</span>
                <span aria-hidden="true">${arrow}</span>
              </button>
            </div>
          </form>
        </div>

        ${synastryResult ? `
          <div style="margin-top:40px">
            <!-- Özet Dengesi -->
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:16px; margin-bottom:28px">
              <div style="padding:18px; background:rgba(74,222,128,0.06); border:1px solid rgba(74,222,128,0.3); border-radius:12px; text-align:center">
                <span style="font-size:24px; color:#4ade80">△</span>
                <h4 style="margin:6px 0; color:#fff">${flow}</h4>
                <strong style="font-size:22px; color:#4ade80">${synastryResult.counts.harmonious}</strong>
                <p style="font-size:12px; color:var(--muted); margin:4px 0 0">${ease}</p>
              </div>
              <div style="padding:18px; background:rgba(251,146,60,0.06); border:1px solid rgba(251,146,60,0.3); border-radius:12px; text-align:center">
                <span style="font-size:24px; color:#fb923c">□</span>
                <h4 style="margin:6px 0; color:#fff">${growth}</h4>
                <strong style="font-size:22px; color:#fb923c">${synastryResult.counts.challenging}</strong>
                <p style="font-size:12px; color:var(--muted); margin:4px 0 0">${tension}</p>
              </div>
              <div style="padding:18px; background:rgba(255,255,255,0.02); border:1px solid var(--border); border-radius:12px; text-align:center">
                <span style="font-size:24px; color:var(--gold)">☉☽</span>
                <h4 style="margin:6px 0; color:#fff">${lights}</h4>
                <strong style="font-size:14px; color:#fff">${synastryResult.p1Sun.sign} & ${synastryResult.p2Sun.sign}</strong>
                <p style="font-size:12px; color:var(--muted); margin:4px 0 0">${solar}</p>
              </div>
            </div>

            <!-- Derinlemesine İlişki ve Uyum Analiz Raporu -->
            <div style="margin-bottom:28px; padding:28px 30px; background:linear-gradient(165deg, rgba(14,18,34,0.92) 0%, rgba(6,8,16,0.98) 100%); border:1px solid rgba(212,175,55,0.35); border-radius:18px; box-shadow:0 18px 45px rgba(0,0,0,0.65)">
              <div style="border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:14px; margin-bottom:20px">
                <span class="astro-card-tag">✦ ${{tr:'ARKETİPSEL İLİŞKİ SENTEZİ',en:'ARCHETYPAL RELATIONSHIP SYNTHESIS',el:'ΑΡΧΕΤΥΠΙΚΗ ΣΥΝΘΕΣΗ ΣΧΕΣΗΣ',es:'SÍNTESIS RELACIONAL ARQUETÍPICA',ar:'التوليف الرمزي للعلاقة'}[locale] || 'ARCHETYPAL RELATIONSHIP SYNTHESIS'}</span>
                <h3 style="font-family:var(--font-serif); font-size:22px; color:#fff; margin:4px 0 0">
                  ${{tr:`${synastryResult.p1Sun.sign} & ${synastryResult.p2Sun.sign} Arasındaki Ruhsal Çekim ve Büyüme Alanları`,en:`${synastryResult.p1Sun.sign} & ${synastryResult.p2Sun.sign} Relational Synthesis`,el:`Ψυχική Έλξη & Τομείς Ανάπτυξης ανάμεσα σε ${synastryResult.p1Sun.sign} & ${synastryResult.p2Sun.sign}`,es:`Atracción Espiritual y Crecimiento entre ${synastryResult.p1Sun.sign} y ${synastryResult.p2Sun.sign}`,ar:`التجاذب الروحي ومسارات النضج بين ${synastryResult.p1Sun.sign} و ${synastryResult.p2Sun.sign}`}[locale] || `${synastryResult.p1Sun.sign} & ${synastryResult.p2Sun.sign} Relational Synthesis`}
                </h3>
              </div>

              <div style="display:flex; flex-direction:column; gap:16px">
                <div style="padding:16px 20px; background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.06); border-radius:12px">
                  <h4 style="font-family:var(--font-serif); font-size:16px; color:var(--gold); margin:0 0 6px">
                    ☉☉ ${{tr:'Yaşam Amaçları & İrade Uyumu',en:'Core Life Purpose & Will',el:'Σκοπός Ζωής & Αρμονία Βούλησης',es:'Propósito Vital y Voluntad Compartida',ar:'أهداف الحياة وتوافق الإرادة'}[locale] || 'Core Life Purpose & Will'}
                  </h4>
                  <p style="font-size:13.5px; color:rgba(248,246,240,0.85); line-height:1.7; margin:0">
                    ${{
                      tr: `1. Kişi (${synastryResult.p1Sun.sign}) ile 2. Kişi (${synastryResult.p2Sun.sign}) arasındaki enerjiler birbirini tamamlayan iki farklı pencere sunar. Birbirinizi değiştirmeye çalışmak yerine özgün kimliklere saygı duymak ilişkinin en sağlam omurgasıdır.`,
                      en: `The synthesis of ${synastryResult.p1Sun.sign} and ${synastryResult.p2Sun.sign} bridges distinct modes of expression, requiring mutual celebration of autonomy rather than projection.`,
                      el: `Η σύνθεση του/της ${synastryResult.p1Sun.sign} και του/της ${synastryResult.p2Sun.sign} γεφυρώνει διαφορετικούς τρόπους έκφρασης, απαιτώντας σεβασμό της προσωπικής αυτονομίας χωρίς προβολές.`,
                      es: `La síntesis de ${synastryResult.p1Sun.sign} y ${synastryResult.p2Sun.sign} une dos formas de autoexpresión que florecen cuando se respeta la autonomía mutua sin proyecciones.`,
                      ar: `يمثل التفاعل بين ${synastryResult.p1Sun.sign} و ${synastryResult.p2Sun.sign} جسراً بين نمطين أصيلين للتعبير، حيث يزدهر التوافق باحترام استقلالية كل طرف دون محاولة التغيير القسري.`
                    }[locale] || `The synthesis of ${synastryResult.p1Sun.sign} and ${synastryResult.p2Sun.sign} bridges distinct modes of expression.`}
                  </p>
                </div>

                <div style="padding:16px 20px; background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.06); border-radius:12px">
                  <h4 style="font-family:var(--font-serif); font-size:16px; color:var(--gold); margin:0 0 6px">
                    ☽☽ ${{tr:'Duygusal Dil & Mahremiyet Sığınakları',en:'Emotional Intimacy & Soul Sanctuary',el:'Συναισθηματική Γλώσσα & Καταφύγιο Οικειότητας',es:'Lenguaje Emocional e Intimidad',ar:'اللغة العاطفية وملاذ الحميمية'}[locale] || 'Emotional Intimacy & Soul Sanctuary'}
                  </h4>
                  <p style="font-size:13.5px; color:rgba(248,246,240,0.85); line-height:1.7; margin:0">
                    ${{
                      tr: `Ay burçları (${synastryResult.p1Moon.sign} ve ${synastryResult.p2Moon.sign}), kriz anlarında nasıl tepki verdiğinizi ve şefkati nasıl aradığınızı fısıldar. Biri içine kapanırken diğeri konuşmak isteyebilir. Farklılıkları kusur değil, birbirinizi besleyecek zenginlikler olarak kabul ettiğinizde sarsılmaz bir duygusal liman inşa edilir.`,
                      en: `The Moon placements (${synastryResult.p1Moon.sign} and ${synastryResult.p2Moon.sign}) reveal your private attachment styles and vulnerability rhythms. Honoring differences turns emotional friction into a resilient haven.`,
                      el: `Οι θέσεις της Σελήνης (${synastryResult.p1Moon.sign} και ${synastryResult.p2Moon.sign}) αποκαλύπτουν τους προσωπικούς ρυθμούς οικειότητας και ευαλωτότητας. Η αποδοχή των διαφορών χτίζει ασφαλές συναισθηματικό καταφύγιο.`,
                      es: `Las posiciones lunares (${synastryResult.p1Moon.sign} y ${synastryResult.p2Moon.sign}) reflejan sus estilos de apego y vulnerabilidad íntima. Comprender sus ritmos afectivos afianza un puerto seguro.`,
                      ar: `تكشف مواقع القمر (${synastryResult.p1Moon.sign} و ${synastryResult.p2Moon.sign}) عن أساليب الارتباط وإيقاع الأمان الداخلي لدى كل طرف؛ واحتواء الفروق يبني ملاذاً عاطفياً آمناً.`
                    }[locale] || `The Moon placements reveal your private attachment styles and vulnerability rhythms.`}
                  </p>
                </div>

                <div style="padding:16px 20px; background:rgba(212,175,55,0.04); border:1px solid rgba(212,175,55,0.22); border-radius:12px">
                  <h4 style="font-family:var(--font-serif); font-size:16px; color:var(--gold-bright); margin:0 0 6px">
                    ✦ ${{tr:'Kozmik İlişki Pusulası',en:'Cosmic Compass for the Couple',el:'Κοσμική Πυξίδα Σχέσης',es:'Brújula Cósmica de la Pareja',ar:'البوصلة الكونية للشريكين'}[locale] || 'Cosmic Compass for the Couple'}
                  </h4>
                  <p style="font-size:13.5px; color:#f8f6f0; line-height:1.7; margin:0">
                    ${{
                      tr: `Haritanızdaki ${synastryResult.counts.harmonious} uyumlu açı akışı kolaylaştırırken, ${synastryResult.counts.challenging} gelişim açısı ilişkinin büyüme motorudur. Gerilim açıları bir ayrılık fermanı değil; olgunlaşmak, dinlemeyi öğrenmek ve birbirinizi yüceltmek için kozmik bir davettir.`,
                      en: `Harmonious aspects (${synastryResult.counts.harmonious}) provide organic ease, while growth aspects (${synastryResult.counts.challenging}) supply the evolutionary fuel that matures mutual devotion.`,
                      el: `Οι αρμονικές όψεις (${synastryResult.counts.harmonious}) προσφέρουν φυσική ροή, ενώ οι όψεις εξέλιξης (${synastryResult.counts.challenging}) τροφοδοτούν τη συναισθηματική ωρίμανση του ζευγαριού.`,
                      es: `Los aspectos armónicos (${synastryResult.counts.harmonious}) brindan fluidez natural, mientras que los de crecimiento (${synastryResult.counts.challenging}) nutren la madurez y la evolución del vínculo.`,
                      ar: `تمنح الاتصالات المتناغمة (${synastryResult.counts.harmonious}) تدفقاً عفوياً، بينما تشكل اتصالات التحدي (${synastryResult.counts.challenging}) وقود النضج والتطور الواعي بين الشريكين.`
                    }[locale] || `Harmonious aspects provide ease, while growth aspects mature the bond.`}
                  </p>
                </div>
              </div>
            </div>

            <!-- Çapraz Açı Tablosu -->
            <div style="padding:24px; background:rgba(255,255,255,0.02); border:1px solid var(--border); border-radius:16px">
              <h4 style="font-family:var(--font-serif); font-size:18px; color:#fff; margin-bottom:16px">
                ✦ ${interactions}
              </h4>
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px">
                ${synastryResult.aspects.map(a => `
                  <div style="padding:12px 16px; background:rgba(0,0,0,0.4); border-radius:8px; border:1px solid rgba(255,255,255,0.06); font-size:13px; display:flex; justify-content:space-between; align-items:center">
                    <div>
                      <strong style="color:var(--gold)">1. ${a.p1}</strong>
                      <span style="color:var(--muted); margin:0 4px">${a.type}</span>
                      <strong style="color:#fff">2. ${a.p2}</strong>
                    </div>
                    <span style="font-size:11px; color:${a.nature === 'harmonious' ? '#4ade80' : a.nature === 'challenging' ? '#fb923c' : 'var(--gold)'}">
                      ${a.dist}° (±${a.orb}°)
                    </span>
                  </div>
                `).join('')}
              </div>
            </div>

            <div style="margin-top:24px; text-align:center">
              <p style="font-size:12px; color:var(--dim); max-width:620px; margin:0 auto">
                ${caution}
              </p>
            </div>
          </div>
        ` : ''}
      </div>
    </section>
  `;
};
