// Mythborn Astrology Platform — Natal Chart Page
import { ASTROLOGY_LOCALES, ZODIAC_SIGNS } from '../i18n.js';
import { getRouteHref } from '../layout.js';
import { calculatePlanetaryPositions, calculateAnglesAndHouses, calculateAspects, lookupCity, ENGINE_METADATA } from '../data-core.js';
import { renderNatalWheelSvg } from '../natal-wheel.js';
import { render24hTimePicker } from '../time-picker.js';
import { getSignCompendium } from '../zodiac-compendium.js';
import { getToolSeo } from '../seo-content.js';
import { localToUtc } from '../../astrology.js';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

const natalCopy = {
  tr: { invalid: 'Geçerli bir tarih ve 24 saat biçiminde doğum saati girin.', city: 'Şehri doğrulayamadık. Listeden bir şehir seçin veya şehir ve ülke kodunu yazın.', clock: 'Bu yerel saat, saat değişikliği nedeniyle yok veya iki kez yaşandı. Saati doğrulayın ya da “doğum saatimi bilmiyorum” seçeneğini kullanın.', approximate: 'Yaklaşık harita: yerel öğle saati esas alındı. Ay, yükselen ve evler gösterilmez.', utc: 'Hesaplama zamanı (UTC)' },
  en: { invalid: 'Enter a valid date and birth time in 24-hour format.', city: 'We could not match that city. Select a suggested city or enter a city and country code.', clock: 'This local time was skipped or repeated during a clock change. Verify the time or use the unknown birth time option.', approximate: 'Approximate chart using local noon. The Moon, Ascendant and houses are omitted.', utc: 'Calculation time (UTC)' },
  el: { invalid: 'Εισαγάγετε έγκυρη ημερομηνία και ώρα γέννησης σε 24ωρη μορφή.', city: 'Δεν βρέθηκε η πόλη. Επιλέξτε μια προτεινόμενη πόλη ή εισαγάγετε πόλη και κωδικό χώρας.', clock: 'Η τοπική ώρα παραλείφθηκε ή επαναλήφθηκε λόγω αλλαγής ώρας. Ελέγξτε την ώρα ή επιλέξτε άγνωστη ώρα γέννησης.', approximate: 'Προσεγγιστικός χάρτης με βάση το τοπικό μεσημέρι. Η Σελήνη, ο ωροσκόπος και οι οίκοι παραλείπονται.', utc: 'Ώρα υπολογισμού (UTC)' },
  es: { invalid: 'Introduce una fecha y una hora de nacimiento válidas en formato de 24 horas.', city: 'No encontramos la ciudad. Selecciona una ciudad sugerida o introduce la ciudad y el código del país.', clock: 'Esta hora local se omitió o se repitió por un cambio de hora. Comprueba la hora o indica que no la conoces.', approximate: 'Carta aproximada basada en el mediodía local. Se omiten la Luna, el Ascendente y las casas.', utc: 'Hora de cálculo (UTC)' },
  ar: { invalid: 'أدخل تاريخًا صحيحًا ووقت الميلاد بنظام 24 ساعة.', city: 'تعذر تحديد المدينة. اختر مدينة مقترحة أو أدخل اسم المدينة ورمز البلد.', clock: 'هذا الوقت المحلي غير موجود أو تكرر بسبب تغيير الساعة. تحقق منه أو اختر أن وقت الميلاد غير معروف.', approximate: 'خريطة تقريبية تستند إلى الظهر المحلي. لا يُعرض القمر أو الطالع أو البيوت.', utc: 'وقت الحساب (UTC)' }
};

export const renderNatalChartView = ({ locale = 'tr', searchParams = {}, submitted = false }) => {
  const t = ASTROLOGY_LOCALES[locale] || ASTROLOGY_LOCALES.tr;
  const isRtl = t.dir === 'rtl';
  const arrow = isRtl ? '←' : '→';
  const loc = locale === 'gr' ? 'el' : ['tr', 'en', 'el', 'es', 'ar'].includes(locale) ? locale : 'tr';

  const birthDate = searchParams.date || searchParams.birthDate || '';
  const birthTime = searchParams.time || searchParams.birthTime || '';
  const birthCity = String(searchParams.city || searchParams.birthPlace || '').trim().slice(0, 120);
  const copy = natalCopy[loc];
  const unknownTime = searchParams.unknown_time === '1' || searchParams.timeUnknown === 'true' || searchParams.timeUnknown === '1';

  let chartResult = null;
  let chartError = null;

  if (submitted || birthDate) {
    const inputTime = unknownTime ? '12:00' : birthTime;
    const isoDay = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) ? new Date(birthDate + 'T00:00:00Z') : null;
    const validDate = isoDay && Number.isFinite(isoDay.getTime()) && isoDay.toISOString().slice(0, 10) === birthDate
      && Number(birthDate.slice(0, 4)) >= 100;
    try {
      if (!validDate || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(inputTime)) throw new Error(copy.invalid);
      const cityData = lookupCity(birthCity, { exact: true });
      if (!cityData?.timezone) throw new Error(copy.city);
      let instantUtc;
      try {
        instantUtc = localToUtc(birthDate, inputTime, cityData.timezone, { rejectAmbiguous: !unknownTime });
      } catch {
        throw new Error(copy.clock);
      }
      const calculated = calculatePlanetaryPositions(instantUtc, locale);
      const planets = unknownTime ? calculated.filter(planet => planet.id !== 'moon') : calculated;
      const anglesAndHouses = unknownTime
        ? { angles: null, houses: [], note: t.quickNatal.unknownTime }
        : calculateAnglesAndHouses(instantUtc, cityData.lat, cityData.lng, locale);
      const aspects = calculateAspects(planets);

      const sun = planets.find(p => p.id === 'sun');
      const moon = planets.find(p => p.id === 'moon');
      const asc = anglesAndHouses.angles?.ascendant;

      chartResult = {
        birthDate,
        birthTime: unknownTime ? null : birthTime,
        unknownTime,
        city: cityData.name,
        instantUtc: instantUtc.toISOString(),
        sun,
        moon,
        asc,
        planets,
        angles: anglesAndHouses.angles,
        houses: anglesAndHouses.houses,
        aspects: aspects.slice(0, 12),
        note: anglesAndHouses.note
      };
    } catch (err) {
      chartError = err.message;
    }
  }

  const resultHtml = chartResult ? `
    <div class="astro-chart-result">
      ${chartResult.unknownTime ? `<p class="astro-muted">${copy.approximate}</p>` : ''}
      <p class="astro-muted">${copy.utc}: <time datetime="${chartResult.instantUtc}">${chartResult.instantUtc.slice(0, 16).replace('T', ' ')} UTC</time></p>
      <!-- Big Three Triad -->
      <div class="big-three-grid" style="margin-bottom:32px">
        <article class="big-three-card" style="border-color:var(--gold)">
          <span class="big-three-glyph" aria-hidden="true">☉</span>
          <h3>${locale === 'tr' ? 'Güneş Burcu' : locale === 'en' ? 'Sun Sign' : locale === 'el' ? 'Ήλιος' : locale === 'es' ? 'Signo Solar' : 'برج الشمس'}</h3>
          <p style="font-size:20px; font-weight:600; color:#fff">${chartResult.sun?.symbol} ${chartResult.sun?.sign}</p>
          <small style="color:var(--gold-bright)">${chartResult.sun?.formatted} (${chartResult.sun?.element?.toUpperCase()})</small>
        </article>
        <article class="big-three-card" style="border-color:var(--gold)">
          <span class="big-three-glyph" aria-hidden="true">☽</span>
          <h3>${locale === 'tr' ? 'Ay Burcu' : locale === 'en' ? 'Moon Sign' : locale === 'el' ? 'Σελήνη' : locale === 'es' ? 'Signo Lunar' : 'برج القمر'}</h3>
          <p style="font-size:20px; font-weight:600; color:#fff">${chartResult.moon ? chartResult.moon.symbol + ' ' + chartResult.moon.sign : '—'}</p>
          <small style="color:var(--gold-bright)">${chartResult.moon ? chartResult.moon.formatted + ' (' + chartResult.moon.element.toUpperCase() + ')' : ''}</small>
        </article>
        <article class="big-three-card" style="border-color:var(--gold)">
          <span class="big-three-glyph" aria-hidden="true">↑</span>
          <h3>${locale === 'tr' ? 'Yükselen Burç' : locale === 'en' ? 'Ascendant (Rising)' : locale === 'el' ? 'Ωροσκόπος' : locale === 'es' ? 'Ascendente' : 'الطالع'}</h3>
          <p style="font-size:20px; font-weight:600; color:#fff">${chartResult.asc ? `${chartResult.asc.symbol} ${chartResult.asc.sign}` : '—'}</p>
          <small style="color:var(--gold-bright)">${chartResult.asc ? chartResult.asc.formatted : ({tr:'Doğum saati bilinmiyor',en:'Unknown birth time',el:'Άγνωστη ώρα γέννησης',es:'Hora de nacimiento desconocida',ar:'وقت الميلاد غير معروف'}[locale] || 'Unknown birth time')}</small>
        </article>
      </div>

      <!-- Kişisel Büyük Üçlü Ruhsal Analiz Raporu -->
      <div class="natal-interpretation-dossier" style="margin-bottom:32px; padding:28px 30px; background:linear-gradient(165deg, rgba(14,18,34,0.92) 0%, rgba(6,8,16,0.98) 100%); border:1px solid rgba(212,175,55,0.35); border-radius:20px; box-shadow:0 20px 50px rgba(0,0,0,0.7)">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:16px; margin-bottom:24px; flex-wrap:wrap; gap:12px">
          <div>
            <span class="astro-card-tag">✦ ${{tr:'KİŞİYE ÖZEL KOZMİK PORTRE',en:'PERSONAL COSMIC PORTRAIT',el:'ΕΞΑΤΟΜΙΚΕΥΜΕΝΟ ΚΟΣΜΙΚΟ ΠΟΡΤΡΕΤΟ',es:'RETRATO CÓSMICO PERSONAL',ar:'صورة كونية مخصصة'}[locale] || 'PERSONAL COSMIC PORTRAIT'}</span>
            <h3 style="font-family:var(--font-serif); font-size:24px; color:#fff; margin:4px 0 0">${{tr:'Büyük Üçlü Ruhsal Analiz Raporunuz',en:'Your Big Three Archetypal Synthesis',el:'Αρχετυπική Σύνθεση Μεγάλης Τριάδας',es:'Síntesis Arquetípica de los Tres Grandes',ar:'تقرير التوليف الروحي للثلاثي الأكبر'}[locale] || 'Your Big Three Archetypal Synthesis'}</h3>
          </div>
          <span style="font-size:12.5px; color:var(--gold-bright)">${escapeHtml(birthDate)} · ${escapeHtml(chartResult.city)}</span>
        </div>

        <div style="display:flex; flex-direction:column; gap:20px">
          <!-- Güneş -->
          <div style="padding:18px 22px; background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.06); border-radius:12px">
            <h4 style="font-family:var(--font-serif); font-size:17.5px; color:var(--gold); margin:0 0 8px; display:flex; align-items:center; gap:8px">
              <span>☉</span>
              <span>${locale === 'tr' ? `Güneş ${chartResult.sun.sign} Burcunda: Öz Benliğiniz ve Yaşam Amacınız` : locale === 'el' ? `Ήλιος στον/στην ${chartResult.sun.sign}: Πυρήνας Ύπαρξης και Σκοπός` : locale === 'es' ? `Sol en ${chartResult.sun.sign}: Esencia y Propósito Vital` : locale === 'ar' ? `الشمس في برج ${chartResult.sun.sign}: جوهر الذات والغاية` : `Sun in ${chartResult.sun.sign}: Core Purpose`}</span>
            </h4>
            <p style="font-size:14px; color:rgba(248,246,240,0.88); line-height:1.7; margin:0 0 10px">${getSignCompendium(chartResult.sun?.signId).soulEssence[loc] || getSignCompendium(chartResult.sun?.signId).soulEssence.tr}</p>
            <p style="font-size:13px; color:var(--gold-bright); margin:0"><strong>✦ ${{tr:'Kozmik Rolünüz',en:'Cosmic Role',el:'Κοσμικός Ρόλος',es:'Rol Cósmico',ar:'دورك الكوني'}[locale] || 'Cosmic Role'}:</strong> ${getSignCompendium(chartResult.sun?.signId).inBigThree.sun}</p>
          </div>

          <!-- Ay -->
          ${chartResult.moon ? `<div style="padding:18px 22px; background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.06); border-radius:12px">
            <h4 style="font-family:var(--font-serif); font-size:17.5px; color:var(--gold); margin:0 0 8px; display:flex; align-items:center; gap:8px">
              <span>☽</span>
              <span>${locale === 'tr' ? `Ay ${chartResult.moon.sign} Burcunda: Duygusal Güvenlik ve İçsel Dünyanız` : locale === 'el' ? `Σελήνη στον/στην ${chartResult.moon.sign}: Συναισθηματική Ασφάλεια` : locale === 'es' ? `Luna en ${chartResult.moon.sign}: Seguridad Emocional` : locale === 'ar' ? `القمر في برج ${chartResult.moon.sign}: الأمان العاطفي والعالم الداخلي` : `Moon in ${chartResult.moon.sign}: Emotional Core`}</span>
            </h4>
            <p style="font-size:14px; color:rgba(248,246,240,0.88); line-height:1.7; margin:0 0 10px">${getSignCompendium(chartResult.moon?.signId).soulEssence[loc] || getSignCompendium(chartResult.moon?.signId).soulEssence.tr}</p>
            <p style="font-size:13px; color:var(--gold-bright); margin:0"><strong>✦ ${{tr:'Duygusal Beslenme İhtiyacınız',en:'Emotional Need',el:'Συναισθηματική Ανάγκη',es:'Necesidad Emocional',ar:'الاحتياج العاطفي'}[locale] || 'Emotional Need'}:</strong> ${getSignCompendium(chartResult.moon?.signId).inBigThree.moon}</p>
          </div>

          ` : ''}

          <!-- Yükselen -->
          ${chartResult.asc ? `
            <div style="padding:18px 22px; background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.06); border-radius:12px">
              <h4 style="font-family:var(--font-serif); font-size:17.5px; color:var(--gold); margin:0 0 8px; display:flex; align-items:center; gap:8px">
                <span>↑</span>
                <span>${locale === 'tr' ? `Yükselen ${chartResult.asc.sign} Burcunda: Dünyaya Açılan Maskeniz ve Yaşam Rotanız` : locale === 'el' ? `Ωροσκόπος στον/στην ${chartResult.asc.sign}: Η Μάσκα προς τον Κόσμο` : locale === 'es' ? `Ascendente en ${chartResult.asc.sign}: Máscara Externa y Aura` : locale === 'ar' ? `الطالع في برج ${chartResult.asc.sign}: القناع الاجتماعي وهالة الحضور` : `Ascendant in ${chartResult.asc.sign}: Outer Mask & Aura`}</span>
              </h4>
              <p style="font-size:14px; color:rgba(248,246,240,0.88); line-height:1.7; margin:0 0 10px">${getSignCompendium(chartResult.asc?.signId).soulEssence[loc] || getSignCompendium(chartResult.asc?.signId).soulEssence.tr}</p>
              <p style="font-size:13px; color:var(--gold-bright); margin:0"><strong>✦ ${{tr:'Dış Dünyadaki Auranız',en:'Outer Aura',el:'Εξωτερική Αύρα',es:'Aura Externa',ar:'هالة الحضور الخارجي'}[locale] || 'Outer Aura'}:</strong> ${getSignCompendium(chartResult.asc?.signId).inBigThree.rising}</p>
            </div>
          ` : `
            <div style="padding:14px 18px; background:rgba(255,255,255,0.02); border:1px solid rgba(255,255,255,0.05); border-radius:10px; font-size:13px; color:var(--muted)">
              ${{tr:'Doğum saati girilmediği için Yükselen burç (ASC) ve ev yerleşimleri hesaplanmadı. Tam saat bilindiğinde dünyaya açılan pencereli analiz aktifleşir.',en:'Birth time was omitted; Ascendant and house cusps are omitted.',el:'Δεν εισήχθη ώρα γέννησης· ο ωροσκόπος και οι ακμές των οίκων παραλείφθηκαν.',es:'Hora de nacimiento no indicada; se omiten el Ascendente y las casas.',ar:'لم يتم إدخال وقت الميلاد، لذلك تم استثناء الطالع والبيوت الفلكية.'}[locale] || 'Birth time was omitted.'}
            </div>
          `}
        </div>
      </div>

      <!-- Zodyak Çarkı Görseli & Gezegen Tablosu -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:24px; align-items:start">
        <div style="padding:24px; background:rgba(255,255,255,0.02); border:1px solid var(--border); border-radius:16px; text-align:center">
          <h4 style="font-family:var(--font-serif); font-size:18px; color:var(--gold); margin-bottom:16px">
            ✦ ${locale === 'tr' ? 'Matematiksel Zodyak Çarkı & Açılar' : locale === 'en' ? 'Mathematical Zodiac Wheel & Aspects' : locale === 'el' ? 'Ζωδιακός Κύκλος & Όψεις' : locale === 'es' ? 'Rueda Zodiacal y Aspectos' : 'عجلة الأبراج والاتصالات'}
          </h4>
          <div style="max-width:360px; margin:0 auto">
            ${renderNatalWheelSvg({ planets: chartResult.planets, angles: chartResult.angles, aspects: chartResult.aspects, size: 360 })}
          </div>
          <p style="font-size:12px; color:var(--muted); margin-top:16px">
            ${ENGINE_METADATA.precision} · ${ENGINE_METADATA.houseSystem}
          </p>
        </div>

        <div style="padding:24px; background:rgba(255,255,255,0.02); border:1px solid var(--border); border-radius:16px">
          <h4 style="font-family:var(--font-serif); font-size:18px; color:#fff; margin-bottom:16px">
            🪐 ${locale === 'tr' ? 'Gezegen Yerleşimleri' : locale === 'en' ? 'Planetary Placements' : locale === 'el' ? 'Πλανητικές Θέσεις' : locale === 'es' ? 'Posiciones Planetarias' : 'مواقع الكواكب'}
          </h4>
          <div style="display:flex; flex-direction:column; gap:8px">
            ${chartResult.planets.map(p => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid rgba(255,255,255,0.04); font-size:13px">
                <span style="display:flex; align-items:center; gap:8px">
                  <span style="color:var(--gold); font-size:16px">${p.symbol}</span>
                  <span style="color:#fff">${p.name}</span>
                  ${p.isRetrograde ? '<span style="color:#f87171; font-size:10px; padding:1px 4px; border:1px solid #f87171; border-radius:4px">Rx</span>' : ''}
                </span>
                <span style="color:var(--muted)">${p.sign} ${p.formatted}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Açı Dinamikleri -->
      ${chartResult.aspects.length > 0 ? `
        <div style="margin-top:24px; padding:24px; background:rgba(255,255,255,0.02); border:1px solid var(--border); border-radius:16px">
          <h4 style="font-family:var(--font-serif); font-size:18px; color:#fff; margin-bottom:16px">
            △ ${locale === 'tr' ? 'Temel Gezegen Açıları' : locale === 'en' ? 'Major Planetary Aspects' : locale === 'el' ? 'Κύριες Όψεις' : locale === 'es' ? 'Aspectos Planetarios' : 'الاتصالات الفلكية الرئيسية'}
          </h4>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:10px">
            ${chartResult.aspects.map(a => `
              <div style="padding:10px 14px; background:rgba(0,0,0,0.3); border-radius:8px; border:1px solid rgba(255,255,255,0.05); font-size:12px; display:flex; justify-content:space-between; align-items:center">
                <span><strong>${a.from}</strong> ${a.type} <strong>${a.to}</strong></span>
                <span style="color:${a.nature === 'harmonious' ? '#4ade80' : a.nature === 'challenging' ? '#fb923c' : 'var(--gold)'}; font-size:11px">
                  ${a.actualAngle}° (±${a.orb}°)
                </span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div style="margin-top:24px; text-align:center">
        <p style="font-size:12px; color:var(--dim); max-width:600px; margin:0 auto">
          ${t.disclaimer}
        </p>
      </div>
    </div>
  ` : '';

  const titleMap = {
    tr: 'Doğum Haritası Hesaplama ve Yükselen Analizi',
    en: 'Birth Chart Calculation & Ascendant Synthesis',
    el: 'Υπολογισμός Γενέθλιου Χάρτη & Ανάλυση Ωροσκόπου',
    es: 'Cálculo de Carta Natal y Análisis del Ascendente',
    ar: 'حساب خريطة الميلاد وتحليل الطالع الفلكي'
  };

  const eyebrowMap = {
    tr: '✦ ASTRONOMY ENGINE KORUMALI MATEMATİKSEL DOĞUM HARİTASI',
    en: '✦ ASTRONOMY ENGINE VERIFIED CELESTIAL NATAL CHART',
    el: '✦ ΜΑΘΗΜΑΤΙΚΟΣ ΓΕΝΕΘΛΙΟΣ ΧΑΡΤΗΣ ΜΕ ASTRONOMY ENGINE',
    es: '✦ CARTA NATAL MATEMÁTICA CON ASTRONOMY ENGINE',
    ar: '✦ خريطة ميلاد فلكية دقيقة مدعومة بمحرك الفلك'
  };

  const standardsMap = {
    tr: 'Europe/Istanbul (TSİ) referanslı · Katı 24 saat formatı · Açık kaynaklı efemeris algoritmaları',
    en: 'Local timezone & UTC referenced · Strict 24-hour format · Open-source ephemeris algorithms',
    el: 'Αναφορά τοπικής ώρας & UTC · Αυστηρή 24ωρη μορφή · Αλγόριθμοι εφημερίδων ανοιχτού κώδικα',
    es: 'Referencia horaria local y UTC · Formato estricto de 24 horas · Algoritmos de efemérides abiertas',
    ar: 'مرجع التوقيت المحلي وUTC · نظام 24 ساعة صارم · خوارزميات فلكية مفتوحة المصدر'
  };

  const boxTagMap = {
    tr: '✦ MATEMATİKSEL ENSTRÜMAN',
    en: '✦ MATHEMATICAL INSTRUMENT',
    el: '✦ ΜΑΘΗΜΑΤΙΚΟ ΕΡΓΑΛΕΙΟ',
    es: '✦ INSTRUMENTO MATEMÁTICO',
    ar: '✦ أداة فلكية رياضية'
  };

  const cityHelperMap = {
    tr: '81 İl ve Dünya Koordinat Eşlemesi',
    en: 'Global coordinate & timezone lookup',
    el: 'Αυτόματη εύρεση συντεταγμένων & ζώνης ώρας',
    es: 'Búsqueda global de coordenadas y huso horario',
    ar: 'مطابقة تلقائية للإحداثيات والمنطقة الزمنية عالمياً'
  };

  const cityQuickPicks = {
    tr: [
      ['Istanbul', 'İstanbul'],
      ['Ankara', 'Ankara'],
      ['Izmir', 'İzmir'],
      ['London', 'London'],
      ['Athens', 'Athens']
    ],
    en: [
      ['London', 'London'],
      ['New York', 'New York'],
      ['Los Angeles', 'Los Angeles'],
      ['Paris', 'Paris'],
      ['Sydney', 'Sydney']
    ],
    el: [
      ['Athens', 'Αθήνα'],
      ['Thessaloniki', 'Θεσσαλονίκη'],
      ['Nicosia', 'Λευκωσία'],
      ['Heraklion', 'Ηράκλειο'],
      ['London', 'London']
    ],
    es: [
      ['Madrid', 'Madrid'],
      ['Barcelona', 'Barcelona'],
      ['Buenos Aires', 'Buenos Aires'],
      ['Ciudad de Mexico', 'Ciudad de México'],
      ['Bogota', 'Bogotá']
    ],
    ar: [
      ['Riyadh', 'الرياض'],
      ['Dubai', 'دبي'],
      ['Cairo', 'القاهرة'],
      ['Baghdad', 'بغداد'],
      ['Istanbul', 'إسطنبول']
    ]
  };

  const currentCities = cityQuickPicks[loc] || cityQuickPicks.tr;
  const seo = getToolSeo({
    locale: loc,
    type: 'natal',
    t,
    routeHref: (routeKey) => getRouteHref(locale, routeKey)
  });

  return `
    <!-- Integrated Full-Viewport Console: Editorial Identity + Astrolabe Form in 1 Clean Viewport -->
    <section class="natal-stage-viewport">
      <div class="astro-container">
        <div class="natal-console-grid">
          <!-- Editorial Side -->
          <div class="natal-editorial-side">
            <span class="astro-hero-eyebrow">${eyebrowMap[loc] || eyebrowMap.tr}</span>
            <h1 class="natal-main-title">${titleMap[loc] || titleMap.tr}</h1>
            <p class="natal-main-lead">${t.hero.lead}</p>

            <div class="natal-triad-pills">
              <div class="natal-triad-pill">
                <span class="pill-glyph" aria-hidden="true">☉</span>
                <div>
                  <strong>${loc === 'tr' ? 'Güneş' : loc === 'en' ? 'Sun' : loc === 'el' ? 'Ήλιος' : loc === 'es' ? 'Sol' : 'الشمس'}</strong>
                  <small>${loc === 'tr' ? 'Bilinç & İrade' : loc === 'en' ? 'Conscious Will' : loc === 'el' ? 'Συνείδηση' : loc === 'es' ? 'Voluntad' : 'الوعي والإرادة'}</small>
                </div>
              </div>
              <div class="natal-triad-pill">
                <span class="pill-glyph" aria-hidden="true">☽</span>
                <div>
                  <strong>${loc === 'tr' ? 'Ay' : loc === 'en' ? 'Moon' : loc === 'el' ? 'Σελήνη' : loc === 'es' ? 'Luna' : 'القمر'}</strong>
                  <small>${loc === 'tr' ? 'Duygu & Hafıza' : loc === 'en' ? 'Emotion & Memory' : loc === 'el' ? 'Συναίσθημα' : loc === 'es' ? 'Emoción' : 'العاطفة والذاكرة'}</small>
                </div>
              </div>
              <div class="natal-triad-pill">
                <span class="pill-glyph" aria-hidden="true">↑</span>
                <div>
                  <strong>${loc === 'tr' ? 'Yükselen' : loc === 'en' ? 'Ascendant' : loc === 'el' ? 'Ωροσκόπος' : loc === 'es' ? 'Ascendente' : 'الطالع'}</strong>
                  <small>${loc === 'tr' ? 'Dünyayla Arayüz' : loc === 'en' ? 'Outer Persona' : loc === 'el' ? 'Εξωτερική Εικόνα' : loc === 'es' ? 'Interfaz Externa' : 'الواجهة الخارجية'}</small>
                </div>
              </div>
            </div>

            <div class="natal-standards-box">
              <span style="color:var(--gold-bright)">✦</span>
              <span>${standardsMap[loc] || standardsMap.tr}</span>
            </div>
          </div>

          <!-- Astrolabe Calculation Console Side -->
          <div class="natal-instrument-side">
            <div class="natal-astrolabe-box">
              <div class="natal-box-head">
                <div>
                  <span class="natal-box-tag">${boxTagMap[loc] || boxTagMap.tr}</span>
                  <h2 class="natal-box-title">${t.quickNatal.title}</h2>
                </div>
                <span class="natal-box-badge">24h</span>
              </div>

              <form action="${getRouteHref(locale, 'natal')}" method="post" class="natal-form-inner" autocomplete="off">
                <div class="natal-form-row">
                  <div class="natal-form-field">
                    <label for="birth-date">${t.quickNatal.labelDate} *</label>
                    <input type="date" id="birth-date" name="date" required value="${escapeHtml(birthDate || '1995-03-21')}">
                  </div>

                  <div class="natal-form-field">
                    <label for="birth-hour">${t.quickNatal.labelTime} (24h) *</label>
                    ${render24hTimePicker({ idPrefix: 'birth', name: 'time', defaultValue: /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(birthTime) ? birthTime : '14:30', locale: loc, ariaLabelHour: t.quickNatal.labelTime })}
                  </div>
                </div>

                <div class="natal-form-field">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px">
                    <label for="birth-place" style="margin:0">${t.quickNatal.labelCity} *</label>
                    <span style="font-size:11px; color:var(--dim)">${cityHelperMap[loc] || cityHelperMap.tr}</span>
                  </div>
                  <input type="text" id="birth-place" name="city" placeholder="${loc === 'tr' ? 'İstanbul, Ankara, İzmir...' : loc === 'en' ? 'London, New York, Paris...' : loc === 'el' ? 'Αθήνα, Θεσσαλονίκη, London...' : loc === 'es' ? 'Madrid, Barcelona, Buenos Aires...' : 'الرياض، دبي، القاهرة...'}" required value="${escapeHtml(birthCity || (currentCities[0] && currentCities[0][0]) || 'Istanbul')}" autocomplete="off">
                  <div class="natal-city-quick-picks">
                    ${currentCities.map(([val, label]) => `<button type="button" onclick="document.getElementById('birth-place').value='${val}'">${label}</button>`).join('')}
                  </div>
                </div>

                <div class="natal-options-row">
                  <label class="natal-check-label">
                    <input type="checkbox" id="time-unknown" name="unknown_time" value="1" ${unknownTime ? 'checked' : ''} onchange="var h=document.getElementById('birth-hour'),m=document.getElementById('birth-min');if(h&&m){h.disabled=this.checked;m.disabled=this.checked;}">
                    <span>${t.quickNatal.unknownTime}</span>
                  </label>
                </div>

                ${chartError ? `<p role="alert" class="astro-muted">${escapeHtml(chartError)}</p>` : ''}
                <button type="submit" class="natal-submit-btn">
                  <span>${t.quickNatal.submitBtn}</span>
                  <span aria-hidden="true">${arrow}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Results Section (If calculated) -->
    ${chartResult ? `
      <section class="astro-section astro-section-viewport" id="natal-results">
        <div class="astro-container">
          ${resultHtml}
        </div>
      </section>
    ` : ''}
    <section class="astro-section" id="natal-seo-content">
      <div class="astro-container">${seo.html}</div>
    </section>
  `;
};
