import { packagesPath } from './catalogue.mjs';
// Names shown in the header menus and directory pages. Kept apart from the
// calculation code so the menus do not load the astronomy engine.
export const transitMenu = [
  ['sun', 'Sun', 'Surya Gochar'],
  ['moon', 'Moon', 'Chandra Gochar'],
  ['mars', 'Mars', 'Mangal Gochar'],
  ['mercury', 'Mercury', 'Budh Gochar'],
  ['jupiter', 'Jupiter', 'Guru Gochar'],
  ['venus', 'Venus', 'Shukra Gochar'],
  ['saturn', 'Saturn', 'Shani Gochar'],
  ['rahu', 'Rahu', 'Rahu Gochar'],
  ['ketu', 'Ketu', 'Ketu Gochar'],
].map(([slug, title, sanskrit]) => ({ slug, title, sanskrit }));
/** From October the yearly pages look ahead to the coming year. */
const india = new Date(Date.now() + 5.5 * 3600000);
const year = india.getUTCFullYear() + (india.getUTCMonth() >= 9 ? 1 : 0);
// slug, title, colour of its icon, badge. The first twelve appear in the header menu.
export const horoscopeMenu = [
  ['daily', 'Daily Horoscope', '#c07a1e', ''],
  ['weekly', 'Weekly Horoscope', '#2f6f9f', ''],
  ['monthly', 'Monthly Horoscope', '#2b7a5b', ''],
  ['yearly', `Yearly Horoscope ${year}`, '#6a4c93', 'POPULAR'],
  ['half-yearly', 'Half Yearly Horoscope', '#8a5a2b', ''],
  ['love', 'Weekly Love Horoscope', '#b23a48', ''],
  ['tarot', `Tarot ${year}`, '#3d4f8a', 'NEW'],
  ['numerology', `Numerology ${year}`, '#1f6f78', 'NEW'],
  ['chinese', 'Chinese Yearly Horoscope', '#a63d2f', ''],
  ['sun-sign', 'Sun Sign Yearly Horoscope', '#b8860b', ''],
  ['lal-kitab', 'Lal Kitab Yearly Horoscope', '#8e2f2f', ''],
  ['career', 'Career Horoscope', '#2c4f7c', ''],
  ['finance', 'Finance Horoscope', '#2e7d4f', ''],
  ['health', 'Health Horoscope', '#b04a5a', ''],
  ['education', 'Education Horoscope', '#5b5ea6', ''],
].map(([slug, title, colour, badge]) => ({ slug, title, colour, badge }));
export const calculatorCategories = ['Kundli', 'Numerology', 'Luck', 'Love & family'];
export const calculatorMenu = [
  {
    slug: 'kundli',
    title: 'Free Kundli Calculator',
    short: 'Your birth chart, ascendant, Moon sign and current dasha.',
    category: 'Kundli',
    icon: 'chart',
  },
  {
    slug: 'kundli-matching',
    title: 'Kundli Matching Calculator',
    short: 'Ashtakoota Guna Milan out of 36 for two birth charts.',
    category: 'Love & family',
    icon: 'rings',
  },
  {
    slug: 'moon-sign',
    title: 'Moon Sign Calculator',
    short: 'Find your Rashi, the sign used for Vedic horoscopes.',
    category: 'Kundli',
    icon: 'moon',
  },
  {
    slug: 'sun-sign',
    title: 'Sun Sign Calculator',
    short: 'Your Vedic Sun sign, with the Western one for comparison.',
    category: 'Kundli',
    icon: 'sun',
  },
  {
    slug: 'ascendant',
    title: 'Ascendant (Lagna) Calculator',
    short: 'The sign rising at your birth, its lord and its house.',
    category: 'Kundli',
    icon: 'chart',
  },
  {
    slug: 'mangal-dosha',
    title: 'Mangal Dosha Calculator',
    short: 'Mars checked from Lagna, Moon and Venus, with exceptions.',
    category: 'Kundli',
    icon: 'ring',
  },
  {
    slug: 'nakshatra',
    title: 'Nakshatra Calculator',
    short: 'Your birth star, its deity, symbol and naming syllables.',
    category: 'Kundli',
    icon: 'star',
  },
  {
    slug: 'lagna-navamsa',
    title: 'Lagna Navamsa (D9) Calculator',
    short: 'Your D9 chart, studied for marriage and inner strength.',
    category: 'Kundli',
    icon: 'layers',
  },
  {
    slug: 'sade-sati',
    title: 'Shani Sade Sati Calculator',
    short: 'Check if Saturn’s 7½-year phase is running, with dates.',
    category: 'Kundli',
    icon: 'ring',
  },
  {
    slug: 'rahu-ketu',
    title: 'Rahu Ketu Calculator',
    short: 'The house, sign and Nakshatra of both lunar nodes.',
    category: 'Kundli',
    icon: 'nodes',
  },
  {
    slug: 'lal-kitab',
    title: 'Lal Kitab Calculator',
    short: 'A Lal Kitab style chart with simple household remedies.',
    category: 'Kundli',
    icon: 'book',
  },
  {
    slug: 'pitra-dosh',
    title: 'Pitra Dosh Calculator',
    short: 'Checks the traditional indicators linked to ancestors.',
    category: 'Kundli',
    icon: 'lamp',
  },
  {
    slug: 'lucky-rudraksha',
    title: 'Lucky Rudraksha Calculator',
    short: 'The bead traditionally linked to your ascendant and star.',
    category: 'Luck',
    icon: 'bead',
  },
  {
    slug: 'memorable-period',
    title: 'Memorable Period of Life',
    short: 'Dasha periods connected to fortune, work and gains.',
    category: 'Kundli',
    icon: 'timeline',
  },
  {
    slug: 'peak-life-phases',
    title: 'Peak Life Phases Calculator',
    short: 'Your four numerology pinnacles and the ages they cover.',
    category: 'Numerology',
    icon: 'peaks',
  },
  {
    slug: 'numerology',
    title: 'Numerology Calculator',
    short: 'Birth, destiny, name, soul and personality numbers.',
    category: 'Numerology',
    icon: 'numbers',
  },
  {
    slug: 'name-number',
    title: 'Name Number Calculator',
    short: 'The meaning of your name in Chaldean numerology.',
    category: 'Numerology',
    icon: 'letters',
  },
  {
    slug: 'mulank',
    title: 'Mulank Calculator',
    short: 'Your root number, from the day you were born.',
    category: 'Numerology',
    icon: 'numbers',
  },
  {
    slug: 'destiny-number',
    title: 'Destiny Number Calculator',
    short: 'Your Bhagyank, from the full date of birth.',
    category: 'Numerology',
    icon: 'compass',
  },
  {
    slug: 'personal-year',
    title: 'Personal Year Calculator',
    short: 'The theme of any year in your nine-year cycle.',
    category: 'Numerology',
    icon: 'calendar',
  },
  {
    slug: 'lo-shu-grid',
    title: 'Lo Shu Grid Calculator',
    short: 'The 3×3 grid, missing numbers and completed planes.',
    category: 'Numerology',
    icon: 'grid',
  },
  {
    slug: 'lucky-number',
    title: 'Lucky Number Calculator',
    short: 'Numbers that support your birth and destiny numbers.',
    category: 'Luck',
    icon: 'numbers',
  },
  {
    slug: 'lucky-dates',
    title: 'Lucky Dates Calculator',
    short: 'Supportive dates in any month, from your birth number.',
    category: 'Luck',
    icon: 'calendar',
  },
  {
    slug: 'unlucky-dates',
    title: 'Unlucky Dates Calculator',
    short: 'Dates in any month that clash with your birth number.',
    category: 'Luck',
    icon: 'alert',
  },
  {
    slug: 'lucky-colours',
    title: 'Lucky Colours Calculator',
    short: 'Colours that suit your birth number, for work and wear.',
    category: 'Luck',
    icon: 'palette',
  },
  {
    slug: 'unlucky-colours',
    title: 'Unlucky Colours Calculator',
    short: 'Colours to use sparingly, from your birth number.',
    category: 'Luck',
    icon: 'palette',
  },
  {
    slug: 'lucky-vehicle-number',
    title: 'Lucky Vehicle Number Calculator',
    short: 'Compare a number plate with your birth number.',
    category: 'Luck',
    icon: 'car',
  },
  {
    slug: 'favourable-alphabets-numbers',
    title: 'Favourable Alphabets & Numbers',
    short: 'Letters and numbers that suit you or a brand name.',
    category: 'Luck',
    icon: 'letters',
  },
  {
    slug: 'love',
    title: 'Love Calculator',
    short: 'A light-hearted score from two names.',
    category: 'Love & family',
    icon: 'heart',
  },
  {
    slug: 'flames',
    title: 'FLAMES Calculator',
    short: 'The classic school-day name game.',
    category: 'Love & family',
    icon: 'flame',
  },
  {
    slug: 'baby-names',
    title: 'Baby Name Generator',
    short: 'Name ideas by first letter, Rashi, gender and faith.',
    category: 'Love & family',
    icon: 'baby',
  },
];
/** Site pages the header can link to. All but Instant Results open a menu. */
export const menuTargets = ['/horoscope', '/calculators', '/transit', packagesPath];
export const isMenuRoute = (path) =>
  ['/horoscope', '/calculators', '/transit'].some((target) => path === target || path.startsWith(target + '/'));
/** Pictures live in public/media/calc, one per calculator. */
export const calculatorImage = (slug) =>
  `/media/calc/${slug === 'favourable-alphabets-numbers' ? 'letters' : slug}.webp`;
/** A browser title for one of these pages. */
export function menuTitle(path) {
  const [, area, slug, sign] = path.split('/');
  const name = (value) => value[0].toUpperCase() + value.slice(1);
  if (area === 'calculators')
    return calculatorMenu.find((c) => c.slug === slug)?.title ?? 'Free Astrology Calculators';
  if (area === 'transit') {
    const planet = transitMenu.find((p) => p.slug === slug);
    return planet ? `${planet.title} Transit (${planet.sanskrit})` : 'Planetary Transits (Gochar)';
  }
  const type = horoscopeMenu.find((h) => h.slug === slug);
  return type ? (sign ? name(sign) + ' ' : '') + type.title : 'Horoscope';
}
