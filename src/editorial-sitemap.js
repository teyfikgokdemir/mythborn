// Only reviewed, public editorial routes. No Arabic journal currently exists.
// Newly published pages need an explicit editorial review before inclusion.
export const JOURNAL_LOCALES = [['tr', ''], ['en', '/en'], ['el', '/gr'], ['es', '/es']];
export const REVIEWED_JOURNAL_SLUGS = [
  'mars-retrosu-2027-basak-aslan',
  '2027-astroloji-takvimi-retrolar-tutulmalar',
  'venus-retrosu-2026-yukselene-gore',
  'venus-retrosu-2026-akrep-terazi',
  'merkur-retrosu-2026-ekim-kasim-akrep',
  'eylul-2026-astroloji-ve-gezegen-gecisleri',
  'saturn-retrosu-2026',
  'jupiter-aslanda-2026',
  'uranus-ikizlerde-teknoloji-yapay-zeka',
  'sinastri-nedir',
  'saturn-donusu-rehberi',
  'astrokartografi-nedir',
  'travma-bilincli-astroloji',
  'yapay-zeka-tarot-etik',
  'tarot-ve-astrolojiyi-birlikte-okumak',
  'dogum-saatini-bilmiyorum',
  'sinastri-nasil-okunur',
  'uc-kart-tarot-nasil-okunur',
];

export function generateEditorialSitemapEntries(origin) {
  return ['/blog', ...REVIEWED_JOURNAL_SLUGS.map(slug => '/blog/' + slug)]
    .map(route => {
      const alternatives = JOURNAL_LOCALES.map(([lang, prefix]) =>
        `<xhtml:link rel="alternate" hreflang="${lang}" href="${origin}${prefix}${route}"/>`
      ).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${origin}${route}"/>`;
      return JOURNAL_LOCALES.map(([, prefix]) =>
        `<url><loc>${origin}${prefix}${route}</loc>${alternatives}</url>`
      ).join('');
    }).join('');
}
