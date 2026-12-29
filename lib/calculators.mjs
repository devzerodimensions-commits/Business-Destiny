// The free calculators. Each entry lists its inputs and a pure run() that returns
// display blocks, so every page shares one form and one result layout.
import { vimshottari, gunMilan } from '@grahan/vedic';
import {
  calculateBirthChart,
  birthInstant,
  grahas,
  indiaDate,
  nakshatras,
  rashis,
  rashiSanskrit,
  validatedDate,
} from './vedic-astrology.mjs';
import { signLords } from './personal-reading.mjs';
import { planetAt, signChanges, houseFrom } from './gochar.mjs';
import { houseThemes, profiles } from './transit-texts.mjs';
import { calculatorMenu } from './site-menus.mjs';
import * as N from './numerology.mjs';
import {
  babyNames,
  lalKitab,
  nakshatraData,
  nodeAxis,
  rudraksha,
  signSyllables,
  signTraits,
} from './birth-data.mjs';

const yearMs = 365.25 * 86400000;
const sign = (i) => `${rashis[i]} (${rashiSanskrit[i]})`;
const dms = (degree) => {
  const minutes = Math.floor(degree * 60);
  return `${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}′`;
};
const india = (options) => (d) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...options }).format(d);
const month = india({ month: 'short', year: 'numeric' });
const fullDate = india({ day: 'numeric', month: 'short', year: 'numeric' });
// "the Sun" and "the Moon" read naturally inside a sentence; other planets need no article.
const the = (name) => (name === 'Sun' || name === 'Moon' ? 'the ' + name : name);
const title = (value) => value[0].toUpperCase() + value.slice(1);
const ordinal = (n) =>
  n + ((n % 100 > 10 && n % 100 < 14 ? '' : ['', 'st', 'nd', 'rd'][n % 10]) || 'th');
const planet = (chart, id) => chart.grahas.find((g) => g.graha === id);
const birthFields = ['name', 'date', 'time', 'place'];
const facts = (items, title) => ({ type: 'facts', title, items });
const text = (title, body) => ({ type: 'text', title, text: body });
const list = (title, items) => ({ type: 'list', title, items });
const chartOf = (v, prefix = '') =>
  calculateBirthChart(v[prefix + 'date'], v[prefix + 'time'], v[prefix + 'place']);
const need = (value, label) => {
  if (!N.cleanName(value || '')) throw Error(`Please enter ${label} in English letters.`);
};
const dob = (v) => {
  validatedDate(v.date);
  if (v.date > indiaDate()) throw Error('The date of birth cannot be in the future.');
  return v.date;
};
const placements = (chart) => ({
  type: 'table',
  title: 'Planetary positions',
  head: ['Planet', 'Sign', 'Degree', 'House', 'Nakshatra'],
  rows: chart.grahas.map((g) => [
    grahas[g.graha] + (g.retrograde ? ' (R)' : ''),
    rashis[g.rashi],
    dms(g.degreeInRashi),
    g.bhava,
    `${nakshatras[g.nakshatra.index]} · ${g.nakshatra.pada}`,
  ]),
});
export const isManglik = (chart) => [1, 2, 4, 7, 8, 12].includes(planet(chart, 'mars').bhava);
const dashas = (v, chart) =>
  vimshottari(planet(chart, 'moon').longitude, birthInstant(v.date, v.time, v.place)).mahadashas;
const running = (periods, now = new Date()) => periods.find((p) => p.start <= now && now < p.end);
/** Contiguous Saturn stays counted from the Moon sign, around the present day. */
export function saturnPhases(moonSign, now = new Date()) {
  const start = new Date(Math.max(+now - 12 * yearMs, Date.UTC(1901, 0, 1)));
  const end = new Date(Math.min(+now + 33 * yearMs, Date.UTC(2100, 0, 1)));
  const changes = signChanges('saturn', start, end, 15);
  let rashi = planetAt('saturn', start).rashi;
  let from = start;
  return [...changes, { at: end }].map((c) => {
    const stay = { start: from, end: c.at, rashi, house: houseFrom(moonSign, rashi) };
    from = c.at;
    rashi = c.to;
    return stay;
  });
}
const sadeSati = { 12: 'Rising phase', 1: 'Peak phase', 2: 'Setting phase' };
const numberCard = (n) => [
  facts([
    ['Ruling planet', N.numbers[n].planet],
    ['Supportive day', N.numbers[n].day],
    ['Friendly numbers', N.numbers[n].friends.join(', ')],
  ]),
  text('Strengths', N.numbers[n].traits),
  text('Watch for', N.numbers[n].watch),
  text('Suitable fields', N.numbers[n].work),
];
const letterBlock = (title, letters) => ({
  type: 'letters',
  title,
  items: letters.map((l) => [l, N.letterValue(l)]),
});

const definitions = [
  {
    slug: 'kundli',
    fields: birthFields,
    about:
      'A Kundli maps the nine grahas against the sign rising at your birth. This one uses the Lahiri ayanamsa and whole-sign houses.',
    run(v) {
      const chart = chartOf(v);
      const moon = planet(chart, 'moon');
      const maha = running(dashas(v, chart));
      const antar = maha && running(maha.antardashas);
      return {
        label: 'Ascendant (Lagna)',
        headline: sign(chart.lagna.rashi),
        summary: `Your Moon is in ${sign(moon.rashi)}, in ${nakshatras[moon.nakshatra.index]} Nakshatra, pada ${moon.nakshatra.pada}.`,
        blocks: [
          { type: 'chart', title: 'Birth chart (D1)', bhavas: chart.bhavas },
          facts(
            [
              ['Moon sign', rashis[moon.rashi]],
              ['Sun sign (Vedic)', rashis[planet(chart, 'sun').rashi]],
              ['Nakshatra', nakshatras[moon.nakshatra.index]],
              ...(maha && antar
                ? [
                    ['Current Mahadasha', `${grahas[maha.lord]} until ${month(maha.end)}`],
                    ['Current Antardasha', `${grahas[antar.lord]} until ${month(antar.end)}`],
                  ]
                : []),
              [
                'Mangal placement',
                isManglik(chart) ? 'Mars is in a Manglik house' : 'Mars is not in a Manglik house',
              ],
            ],
            'At a glance',
          ),
          placements(chart),
        ],
        link: ['/panchang-janmakshar#janmakshar', 'Open the detailed Janmakshar'],
      };
    },
  },
  {
    slug: 'kundli-matching',
    fields: [
      { heading: 'Groom’s details' },
      { key: 'boy_name', type: 'name', label: 'Groom’s name' },
      { key: 'boy_date', type: 'date' },
      { key: 'boy_time', type: 'time' },
      { key: 'boy_place', type: 'place' },
      { heading: 'Bride’s details' },
      { key: 'girl_name', type: 'name', label: 'Bride’s name' },
      { key: 'girl_date', type: 'date' },
      { key: 'girl_time', type: 'time' },
      { key: 'girl_place', type: 'place' },
    ],
    about:
      'Guna Milan compares the two Moons across eight kootas worth 36 points. Tradition treats 18 as the usual minimum; a full reading also studies both charts.',
    run(v) {
      const boy = chartOf(v, 'boy_');
      const girl = chartOf(v, 'girl_');
      const match = gunMilan(planet(girl, 'moon').longitude, planet(boy, 'moon').longitude);
      const t = match.total;
      const names = {
        varna: 'Varna · outlook',
        vashya: 'Vashya · influence',
        tara: 'Tara · wellbeing',
        yoni: 'Yoni · intimacy',
        grahaMaitri: 'Graha Maitri · friendship',
        gana: 'Gana · temperament',
        bhakoot: 'Bhakoot · family',
        nadi: 'Nadi · constitution',
      };
      const person = (chart) =>
        `${rashis[planet(chart, 'moon').rashi]} Moon · ${isManglik(chart) ? 'Manglik' : 'Not Manglik'}`;
      return {
        label: 'Guna Milan score',
        headline: `${t} / 36`,
        summary:
          t < 18
            ? 'Below the traditional minimum of 18. Ask for a full chart comparison before drawing a conclusion.'
            : t < 25
              ? 'An acceptable match by the traditional count.'
              : t < 33
                ? 'A very good match by the traditional count.'
                : 'An excellent match by the traditional count.',
        blocks: [
          { type: 'meter', value: t, max: 36 },
          {
            type: 'table',
            title: 'The eight kootas',
            head: ['Koota', 'Bride', 'Groom', 'Points'],
            rows: Object.entries(match.kootas).map(([key, k]) => [
              names[key],
              title(k.bride),
              title(k.groom),
              `${k.points} / ${k.maximum}`,
            ]),
          },
          facts(
            [
              [v.boy_name || 'Groom', person(boy)],
              [v.girl_name || 'Bride', person(girl)],
              [
                'Mangal comparison',
                isManglik(boy) === isManglik(girl)
                  ? 'Balanced'
                  : 'Different; discuss with an astrologer',
              ],
            ],
            'Moon signs and Mars',
          ),
        ],
      };
    },
  },
  {
    slug: 'moon-sign',
    fields: birthFields,
    about:
      'Your Moon sign, or Rashi, is the sidereal sign the Moon occupied when you were born.',
    run(v) {
      const moon = planet(chartOf(v), 'moon');
      const [element, nature] = signTraits[moon.rashi];
      return {
        label: 'Your Moon sign',
        headline: sign(moon.rashi),
        summary: nature,
        blocks: [
          facts([
            ['Moon position', dms(moon.degreeInRashi)],
            ['Element', element],
            ['Sign lord', grahas[signLords[moon.rashi]]],
            ['Nakshatra', `${nakshatras[moon.nakshatra.index]}, pada ${moon.nakshatra.pada}`],
            ['Name syllables', signSyllables(moon.rashi).join(', ')],
          ]),
        ],
        link: [
          `/horoscope/daily/${rashis[moon.rashi].toLowerCase()}`,
          `Read today’s ${rashis[moon.rashi]} horoscope`,
        ],
      };
    },
  },
  {
    slug: 'sun-sign',
    fields: birthFields,
    about:
      'The Sun spends about a month in each sign. Vedic astrology measures the signs from the fixed stars, so this can differ from the Western sign.',
    run(v) {
      const chart = chartOf(v);
      const sun = planet(chart, 'sun');
      const [element, nature] = signTraits[sun.rashi];
      const western = Math.floor(((sun.longitude + chart.ayanamsa) % 360) / 30);
      return {
        label: 'Your Vedic Sun sign',
        headline: sign(sun.rashi),
        summary: nature,
        blocks: [
          facts([
            ['Sun position', dms(sun.degreeInRashi)],
            ['Western Sun sign', rashis[western]],
            ['Element', element],
            ['Sign lord', grahas[signLords[sun.rashi]]],
            ['House in your chart', `${ordinal(sun.bhava)} · ${houseThemes[sun.bhava - 1]}`],
          ]),
          text(
            'Why the two signs can differ',
            western === sun.rashi
              ? 'Your Sun is in the same sign in both systems.'
              : `Western astrology counts from the spring equinox and places your Sun in ${rashis[western]}. Vedic astrology counts from the fixed stars, about 24 degrees apart today, and places it in ${rashis[sun.rashi]}.`,
          ),
        ],
        link: ['/calculators/moon-sign', 'Find your Moon sign too'],
      };
    },
  },
  {
    slug: 'ascendant',
    fields: birthFields,
    about:
      'The ascendant, or Lagna, is the sign rising in the east at your birth. It changes about every two hours, so the birth time matters.',
    run(v) {
      const chart = chartOf(v);
      const { rashi } = chart.lagna;
      const [element, nature] = signTraits[rashi];
      const lord = planet(chart, signLords[rashi]);
      const first = chart.grahas.filter((g) => g.bhava === 1).map((g) => grahas[g.graha]);
      return {
        label: 'Your ascendant',
        headline: sign(rashi),
        summary: nature,
        blocks: [
          facts([
            ['Element', element],
            ['Lagna lord', grahas[lord.graha]],
            ['Lagna lord is in', `${rashis[lord.rashi]}, ${ordinal(lord.bhava)} house`],
            ['Planets in the first house', first.length ? first.join(', ') : 'None'],
          ]),
          text(
            'Where your energy goes',
            `The Lagna lord shows where effort flows naturally. Yours is in the ${ordinal(lord.bhava)} house, linked to ${houseThemes[lord.bhava - 1]}.`,
          ),
          { type: 'chart', title: 'Birth chart (D1)', bhavas: chart.bhavas },
        ],
        link: ['/calculators/kundli', 'See your full Kundli'],
      };
    },
  },
  {
    slug: 'mangal-dosha',
    fields: birthFields,
    about:
      'Mangal Dosha is counted when Mars is in the 1st, 2nd, 4th, 7th, 8th or 12th house. Many astrologers also count from the Moon and Venus.',
    run(v) {
      const chart = chartOf(v);
      const mars = planet(chart, 'mars');
      const from = [
        ['Ascendant (Lagna)', chart.lagna.rashi],
        ['Moon', planet(chart, 'moon').rashi],
        ['Venus', planet(chart, 'venus').rashi],
      ].map(([name, rashi]) => {
        const house = houseFrom(rashi, mars.rashi);
        return { name, house, counted: [1, 2, 4, 7, 8, 12].includes(house) };
      });
      const lagna = isManglik(chart);
      const others = from.slice(1).filter((f) => f.counted).map((f) => the(f.name));
      const jupiter = planet(chart, 'jupiter');
      const eased = [
        ...([0, 7].includes(mars.rashi) ? [`Mars is in ${rashis[mars.rashi]}, its own sign.`] : []),
        ...(mars.rashi === 9 ? ['Mars is exalted in Capricorn.'] : []),
        ...(jupiter.rashi === mars.rashi ? ['Jupiter is in the same sign as Mars.'] : []),
        ...([5, 7, 9].includes(houseFrom(jupiter.rashi, mars.rashi)) ? ['Jupiter aspects Mars.'] : []),
      ];
      return {
        label: 'Mangal Dosha',
        headline: lagna ? 'Present from the Lagna' : others.length ? 'Mild indication only' : 'Not present',
        summary: lagna
          ? `Mars is in the ${ordinal(mars.bhava)} house of your birth chart. It is one factor among many in marriage matching.`
          : others.length
            ? `Mars is clear from the Lagna and counted only from ${others.join(' and ')}. Many astrologers treat this as mild.`
            : 'Mars is not in a Manglik house from the Lagna, the Moon or Venus.',
        blocks: [
          {
            type: 'table',
            title: 'Where Mars falls',
            head: ['Counted from', 'House of Mars', 'Dosha'],
            rows: from.map((f) => [f.name, f.house, f.counted ? 'Yes' : 'No']),
          },
          facts([
            ['Mars is in', `${sign(mars.rashi)}, ${dms(mars.degreeInRashi)}`],
            ['Nakshatra', nakshatras[mars.nakshatra.index]],
          ]),
          ...(lagna || others.length
            ? [
                eased.length
                  ? list('Factors said to soften it', eased)
                  : text('Factors said to soften it', 'None of the common softening factors was found. An astrologer can check the rest of the chart.'),
              ]
            : []),
        ],
        link: ['/calculators/kundli-matching', 'Compare two charts'],
      };
    },
  },
  {
    slug: 'nakshatra',
    fields: birthFields,
    about:
      'The zodiac has 27 Nakshatras of 13°20′ each. Your birth star is the one the Moon was passing through.',
    run(v) {
      const moon = planet(chartOf(v), 'moon');
      const data = nakshatraData[moon.nakshatra.index];
      return {
        label: 'Your birth star',
        headline: `${nakshatras[moon.nakshatra.index]} · Pada ${moon.nakshatra.pada}`,
        summary: data.nature + '.',
        blocks: [
          facts([
            ['Ruling planet', data.lord],
            ['Deity', data.deity],
            ['Symbol', data.symbol],
            ['Gana', data.gana],
            ['Moon sign', sign(moon.rashi)],
            ['Syllable for your pada', data.syllables[moon.nakshatra.pada - 1]],
            ['All name syllables', data.syllables.join(', ')],
          ]),
        ],
      };
    },
  },
  {
    slug: 'lagna-navamsa',
    fields: birthFields,
    about:
      'The Navamsa divides each sign into nine parts. A planet in the same sign in both charts is called Vargottama and is considered stronger.',
    run(v) {
      const chart = chartOf(v);
      const lagna = chart.lagna.navamsaRashi;
      const bhavas = Array.from({ length: 12 }, (_, i) => {
        const rashi = (lagna + i) % 12;
        return {
          bhava: i + 1,
          rashi,
          grahas: chart.grahas.filter((g) => g.navamsaRashi === rashi).map((g) => g.graha),
        };
      });
      const strong = chart.grahas
        .filter((g) => g.rashi === g.navamsaRashi)
        .map((g) => grahas[g.graha]);
      const seventh = (lagna + 6) % 12;
      return {
        label: 'Navamsa ascendant',
        headline: sign(lagna),
        summary: `The seventh house of your Navamsa is ${rashis[seventh]}, ruled by ${the(grahas[signLords[seventh]])}.`,
        blocks: [
          { type: 'chart', title: 'Navamsa chart (D9)', bhavas },
          { type: 'chart', title: 'Birth chart (D1)', bhavas: chart.bhavas },
          facts([
            ['Birth ascendant', rashis[chart.lagna.rashi]],
            ['Vargottama', strong.length ? strong.join(', ') : 'None'],
            ['Venus in Navamsa', rashis[planet(chart, 'venus').navamsaRashi]],
            ['Jupiter in Navamsa', rashis[planet(chart, 'jupiter').navamsaRashi]],
          ]),
        ],
      };
    },
  },
  {
    slug: 'sade-sati',
    fields: birthFields,
    about:
      'Sade Sati is Saturn’s passage through the sign before, the sign of, and the sign after your Moon. Retrograde motion can split a phase in two.',
    run(v) {
      const moon = planet(chartOf(v), 'moon');
      const now = new Date();
      const stays = saturnPhases(moon.rashi, now);
      const current = running(stays, now);
      const active = current.house in sadeSati;
      const dhaiya = [4, 8].includes(current.house);
      const inSadeSati = stays.filter((s) => s.house in sadeSati);
      // One cycle lasts about 7½ years and the next starts about 22 years later.
      const anchor = active ? current : inSadeSati.find((s) => s.start > now);
      const cycle = inSadeSati.filter((s) => Math.abs(s.start - anchor.start) < 9 * yearMs);
      return {
        label: 'Sade Sati today',
        headline: active ? `Yes · ${sadeSati[current.house]}` : 'Not running',
        summary: active
          ? 'Saturn rewards patience, clean dealings and routine in this period. Many people build their most durable work in it.'
          : (dhaiya
              ? 'Saturn is in a Dhaiya position (4th or 8th from the Moon), so keep plans steady.'
              : `Saturn is now in house ${current.house} from your Moon.`) +
            ` The next Sade Sati begins around ${month(anchor.start)}.`,
        blocks: [
          facts([
            ['Moon sign', sign(moon.rashi)],
            ['Saturn now', sign(current.rashi)],
            ['Saturn changes sign', fullDate(current.end)],
          ]),
          {
            type: 'periods',
            title: active ? 'Your current cycle' : 'Your next cycle',
            items: cycle.map((s) => ({
              label: sadeSati[s.house],
              range: `${fullDate(s.start)} – ${fullDate(s.end)}`,
              text: `Saturn in ${rashis[s.rashi]}`,
              active: s === current,
            })),
          },
          list('Traditional ways to steady Saturn', [
            'Keep promises to workers, elders and people who depend on you.',
            'Offer service or donate essentials on Saturdays.',
            'Keep fixed hours for sleep, work and exercise.',
          ]),
        ],
        link: ['/transit/saturn', 'See the full Saturn transit'],
      };
    },
  },
  {
    slug: 'rahu-ketu',
    fields: birthFields,
    about:
      'Rahu and Ketu always sit opposite each other. Together they describe what you reach for and what you already know.',
    run(v) {
      const chart = chartOf(v);
      const rahu = planet(chart, 'rahu');
      const ketu = planet(chart, 'ketu');
      const axis = nodeAxis[(rahu.bhava - 1) % 6];
      const [reach, release] = rahu.bhava <= 6 ? axis : [axis[1], axis[0]];
      return {
        label: 'Your nodal axis',
        headline: `Rahu in house ${rahu.bhava} · Ketu in house ${ketu.bhava}`,
        summary: `Growth comes through ${reach}. Ease and past skill lie in ${release}.`,
        blocks: [
          {
            type: 'table',
            title: 'Positions',
            head: ['Node', 'Sign', 'House', 'Nakshatra'],
            rows: [rahu, ketu].map((g) => [
              grahas[g.graha],
              `${rashis[g.rashi]} ${dms(g.degreeInRashi)}`,
              g.bhava,
              `${nakshatras[g.nakshatra.index]} · ${g.nakshatra.pada}`,
            ]),
          },
          text(
            'Rahu: where to stretch',
            `The area of ${reach} attracts and challenges you. Move with curiosity, and check facts before leaping.`,
          ),
          text(
            'Ketu: where to loosen',
            `You may take ${release} for granted. Use the skill, without hiding in it.`,
          ),
        ],
        link: ['/transit/rahu', 'See where Rahu is now'],
      };
    },
  },
  {
    slug: 'lal-kitab',
    fields: birthFields,
    about:
      'Lal Kitab keeps your planets in their houses but counts the first house as Aries for everyone. Its remedies are simple acts of care.',
    run(v) {
      const chart = chartOf(v);
      const care = chart.grahas.filter((g) => [6, 8, 12].includes(g.bhava));
      const chosen = care.length ? care : [planet(chart, 'saturn')];
      return {
        label: 'Planets asking for care',
        headline: chosen.map((g) => grahas[g.graha]).join(', '),
        summary: care.length
          ? `${care.length === 1 ? 'This planet is' : 'These planets are'} in the 6th, 8th or 12th house of your chart.`
          : 'No planet is in the 6th, 8th or 12th house. Saturn’s remedies are a good general practice.',
        blocks: [
          {
            type: 'chart',
            title: 'Lal Kitab chart',
            bhavas: chart.bhavas.map((h) => ({ ...h, rashi: h.bhava - 1 })),
          },
          ...chosen.map((g) =>
            list(`${grahas[g.graha]} · ${ordinal(g.bhava)} house`, lalKitab[g.graha]),
          ),
          {
            type: 'table',
            title: 'All planets',
            head: ['Planet', 'House', 'Area of life'],
            rows: chart.grahas.map((g) => [grahas[g.graha], g.bhava, houseThemes[g.bhava - 1]]),
          },
        ],
      };
    },
  },
  {
    slug: 'pitra-dosh',
    fields: birthFields,
    about:
      'Schools differ on Pitra Dosh. This checks three common indicators: the Sun with Rahu, Ketu or Saturn; those planets in the ninth house; and the ninth lord with a node.',
    run(v) {
      const chart = chartOf(v);
      const sun = planet(chart, 'sun');
      const ninth = (chart.lagna.rashi + 8) % 12;
      const lord = planet(chart, signLords[ninth]);
      const found = [];
      for (const id of ['rahu', 'ketu', 'saturn']) {
        const g = planet(chart, id);
        if (g.rashi === sun.rashi) found.push(`The Sun is in the same sign as ${grahas[id]}.`);
        if (g.bhava === 9) found.push(`${grahas[id]} is in the ninth house.`);
        if (id !== 'saturn' && lord.graha !== 'sun' && g.rashi === lord.rashi)
          found.push(`The ninth lord, ${the(grahas[lord.graha])}, is with ${grahas[id]}.`);
      }
      return {
        label: 'Traditional indicators found',
        headline: found.length ? `${found.length} present` : 'None present',
        summary: found.length
          ? 'An indicator is a reason to look closer, not a verdict. Other placements can soften or cancel it.'
          : 'None of the three common indicators appears in this chart.',
        blocks: [
          ...(found.length ? [list('What was found', found)] : []),
          facts([
            ['Sun', `${rashis[sun.rashi]}, house ${sun.bhava}`],
            ['Ninth house', rashis[ninth]],
            ['Ninth lord', `${grahas[lord.graha]}, house ${lord.bhava}`],
          ]),
          list('Traditional acts of remembrance', [
            'Offer water and prayers for ancestors on Amavasya.',
            'Donate food in their name, especially during Pitru Paksha.',
            'Care for the elders in your family.',
          ]),
        ],
      };
    },
  },
  {
    slug: 'lucky-rudraksha',
    fields: birthFields,
    about:
      'Each Rudraksha mukhi is linked to a graha. This suggests beads for the lord of your ascendant and of your birth star.',
    run(v) {
      const chart = chartOf(v);
      const main = signLords[chart.lagna.rashi];
      const star = nakshatraData[planet(chart, 'moon').nakshatra.index].lord.toLowerCase();
      const row = (id, why) => [grahas[id], rudraksha[id][0], rudraksha[id][1], why];
      return {
        label: 'Your primary Rudraksha',
        headline: rudraksha[main][0],
        summary: `${rudraksha[main][2]}. Linked to ${the(grahas[main])}, the lord of your ${rashis[chart.lagna.rashi]} ascendant.`,
        blocks: [
          {
            type: 'table',
            title: 'Suggested beads',
            head: ['Planet', 'Rudraksha', 'Day to wear', 'Why'],
            rows: [
              row(main, 'Ascendant lord'),
              ...(star === main ? [] : [row(star, 'Birth-star lord')]),
            ],
          },
          list('Before you wear one', [
            'Buy from a seller who provides a lab certificate.',
            'Clean it with water, then begin on the suggested day after prayer.',
            'The 5 Mukhi bead is commonly worn by anyone.',
          ]),
        ],
      };
    },
  },
  {
    slug: 'memorable-period',
    fields: birthFields,
    about:
      'Life is read in Vimshottari Mahadashas. This highlights periods whose planet rules your 1st, 5th, 9th, 10th or 11th house and is not placed in the 6th, 8th or 12th. Rahu and Ketu are judged by placement.',
    run(v) {
      const chart = chartOf(v);
      const born = birthInstant(v.date, v.time, v.place);
      const now = new Date();
      const bright = (lord) => {
        const { bhava } = planet(chart, lord);
        if ([6, 8, 12].includes(bhava)) return false;
        const ruled = chart.bhavas.filter((h) => signLords[h.rashi] === lord);
        return ruled.length
          ? ruled.some((h) => [1, 5, 9, 10, 11].includes(h.bhava))
          : [1, 3, 5, 9, 10, 11].includes(bhava);
      };
      const age = (d) => Math.max(0, Math.floor((d - born) / yearMs));
      const periods = dashas(v, chart).filter((p) => age(p.start) < 100);
      const shining = periods.filter((p) => bright(p.lord));
      const next = shining.find((p) => p.end > now) || shining[0];
      return {
        label: 'A period to make the most of',
        headline: next
          ? `${grahas[next.lord]} · ${month(next.start)} – ${month(next.end)}`
          : 'Read with your full chart',
        summary: next
          ? `${profiles[next.lord].themes}. This Mahadasha covers ages ${age(next.start)} to ${age(next.end)}.`
          : 'No Mahadasha meets every condition used here. An astrologer can study the sub-periods.',
        blocks: [
          {
            type: 'periods',
            title: 'Your Mahadasha timeline',
            items: periods.map((p) => ({
              label: grahas[p.lord],
              range: `${month(p.start)} – ${month(p.end)} · age ${age(p.start)}–${age(p.end)}`,
              text: profiles[p.lord].themes,
              active: p.start <= now && now < p.end,
              bright: bright(p.lord),
            })),
          },
        ],
      };
    },
  },
  {
    slug: 'peak-life-phases',
    fields: ['name', 'date'],
    about:
      'Numerology divides life into four pinnacles. The first ends at 36 minus your destiny number; the next two last nine years each.',
    run(v) {
      const date = dob(v);
      const all = N.pinnacles(date);
      const age = Math.floor((Date.now() - +new Date(date)) / yearMs);
      const current = all.findLast((p) => age >= p.from);
      return {
        label: 'Your current phase',
        headline: `Pinnacle ${current.number} · ${N.numbers[current.number].title}`,
        summary: N.numbers[current.number].traits,
        blocks: [
          {
            type: 'periods',
            title: 'The four pinnacles',
            items: all.map((p, i) => ({
              label: `${['First', 'Second', 'Third', 'Fourth'][i]} · number ${p.number}`,
              range: p.to === null ? `Age ${p.from} onward` : `Age ${p.from} to ${p.to}`,
              text: N.numbers[p.number].work,
              active: p === current,
            })),
          },
        ],
      };
    },
  },
  {
    slug: 'numerology',
    fields: [{ key: 'name', type: 'name', required: true }, 'date'],
    about:
      'Birth numbers come from your date of birth. Name numbers use the Chaldean letter values.',
    run(v) {
      need(v.name, 'your full name');
      const date = dob(v);
      const destiny = N.destinyNumber(date);
      const name = N.reduce(N.nameTotal(v.name));
      const fit = N.relation(N.dayNumber(date), name);
      return {
        label: 'Destiny number',
        headline: `${destiny} · ${N.numbers[destiny].title}`,
        summary: N.numbers[destiny].traits,
        blocks: [
          {
            type: 'table',
            title: 'Your numbers',
            head: ['Number', 'Value', 'Meaning'],
            rows: [
              ['Birth number (Mulank)', N.dayNumber(date), 'How you act day to day'],
              ['Destiny number (Bhagyank)', destiny, 'The direction of your life'],
              ['Name number', name, 'How the world meets you'],
              ['Soul number', N.soulNumber(v.name) || '–', 'What you want inside'],
              [
                'Personality number',
                N.personalityNumber(v.name) || '–',
                'The first impression you make',
              ],
            ],
          },
          facts([
            ['Name and birth number', title(fit)],
            ['Ruling planet', N.numbers[destiny].planet],
          ]),
          text('Suitable fields', N.numbers[destiny].work),
          text('Watch for', N.numbers[destiny].watch),
        ],
      };
    },
  },
  {
    slug: 'name-number',
    fields: [{ key: 'name', type: 'name', required: true }],
    about: 'Each letter has a Chaldean value from 1 to 8. The total is reduced to a single digit.',
    run(v) {
      need(v.name, 'your full name');
      const total = N.nameTotal(v.name);
      const n = N.reduce(total);
      return {
        label: 'Your name number',
        headline: `${n} · ${N.numbers[n].title}`,
        summary: `Compound number ${total}, reduced to ${n}.`,
        blocks: [letterBlock('Letter values', [...N.cleanName(v.name)]), ...numberCard(n)],
      };
    },
  },
  {
    slug: 'mulank',
    fields: ['date'],
    about: 'Add the digits of the day you were born until one digit is left.',
    run(v) {
      const n = N.dayNumber(dob(v));
      return {
        label: 'Your Mulank',
        headline: `${n} · ${N.numbers[n].title}`,
        summary: `Born on the ${ordinal(Number(v.date.slice(8)))}, you carry the number of ${the(N.numbers[n].planet)}.`,
        blocks: numberCard(n),
        link: ['/calculators/destiny-number', 'Find your Bhagyank too'],
      };
    },
  },
  {
    slug: 'lucky-number',
    fields: ['date'],
    about:
      'Your birth number and destiny number each have friendly numbers. The ones they share are considered the most supportive.',
    run(v) {
      const date = dob(v);
      const birth = N.dayNumber(date);
      const destiny = N.destinyNumber(date);
      const friends = N.numbers[birth].friends;
      const shared = friends.filter((n) => N.numbers[destiny].friends.includes(n));
      const best = shared.length ? shared : friends;
      const days = Array.from({ length: 31 }, (_, i) => i + 1).filter((d) => best.includes(N.reduce(d)));
      return {
        label: 'Your lucky numbers',
        headline: best.join(', '),
        summary: shared.length
          ? `These suit both your birth number ${birth} and your destiny number ${destiny}.`
          : `These suit your birth number ${birth}. It shares no friendly number with your destiny number ${destiny}.`,
        blocks: [
          facts([
            ['Birth number (Mulank)', `${birth} · ${N.numbers[birth].planet}`],
            ['Destiny number (Bhagyank)', `${destiny} · ${N.numbers[destiny].planet}`],
            ['Supportive day', N.numbers[birth].day],
            ['Numbers to use less', N.numbers[birth].enemies.join(', ') || 'None'],
          ]),
          text('Dates in any month', days.join(', ')),
        ],
        link: ['/calculators/lucky-dates', 'See them on a calendar'],
      };
    },
  },
  {
    slug: 'destiny-number',
    fields: ['date'],
    about: 'Add every digit of your birth date and reduce the total to one digit.',
    run(v) {
      const n = N.destinyNumber(dob(v));
      const birth = N.dayNumber(v.date);
      return {
        label: 'Your destiny number',
        headline: `${n} · ${N.numbers[n].title}`,
        summary: `Your birth number is ${birth}, ruled by ${the(N.numbers[birth].planet)}.`,
        blocks: numberCard(n),
      };
    },
  },
  {
    slug: 'personal-year',
    fields: ['date', 'year'],
    about:
      'Your birth day and month are added to the chosen year, then reduced to a single digit.',
    run(v) {
      const date = dob(v);
      const year = Number(v.year);
      if (!Number.isInteger(year) || year < 1900 || year > 2100)
        throw Error('Choose a year from 1900 to 2100.');
      const n = N.personalYear(date, year);
      return {
        label: `Personal year for ${year}`,
        headline: `Year ${n}`,
        summary: N.numbers[n].year,
        blocks: [
          facts([
            ['Ruling planet', N.numbers[n].planet],
            ['Supportive day', N.numbers[n].day],
          ]),
          {
            type: 'periods',
            title: 'The years around it',
            items: [year - 1, year, year + 1, year + 2].map((y) => {
              const p = N.personalYear(date, y);
              return { label: `${y} · year ${p}`, text: N.numbers[p].year, active: y === year };
            }),
          },
        ],
      };
    },
  },
  {
    slug: 'lo-shu-grid',
    fields: ['name', 'date', 'gender'],
    about:
      'The grid places the digits of your birth date, with your birth, destiny and Kua numbers.',
    run(v) {
      const date = dob(v);
      const day = Number(date.slice(8));
      const kua = N.kuaNumber(date, v.gender);
      const all = [...date.replace(/\D/g, '')].map(Number).filter(Boolean);
      // A single-digit day, or 10, 20 and 30, already shows its birth number.
      if (day > 9 && day % 10) all.push(N.dayNumber(date));
      all.push(N.destinyNumber(date), kua);
      const missing = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !all.includes(n));
      const planes = N.loShuPlanes.filter(([, set]) => set.every((n) => all.includes(n)));
      return {
        label: 'Your grid',
        headline: missing.length
          ? `${9 - missing.length} of 9 numbers present`
          : 'All nine numbers present',
        summary: `Birth number ${N.dayNumber(date)}, destiny number ${N.destinyNumber(date)}, Kua number ${kua}.`,
        blocks: [
          {
            type: 'grid',
            title: 'Lo Shu grid',
            cells: N.loShuLayout.map((n) => ({
              number: n,
              count: all.filter((x) => x === n).length,
            })),
          },
          planes.length
            ? list(
                'Completed planes',
                planes.map(([name, set, meaning]) => `${name} (${set.join('-')}): ${meaning}`),
              )
            : text(
                'Completed planes',
                'No full plane yet. The suggestions below help to balance the grid.',
              ),
          ...(missing.length
            ? [list('Missing numbers', missing.map((n) => `${n}: ${N.loShuMissing[n]}`))]
            : []),
        ],
      };
    },
  },
  ...['lucky', 'unlucky'].map((kind) => ({
    slug: `${kind}-dates`,
    fields: ['name', 'date', 'month'],
    about:
      'Every date reduces to a root number. The calendar compares it with the friendly and unfriendly numbers of your birth number.',
    run(v) {
      const n = N.dayNumber(dob(v));
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(v.month || '')) throw Error('Please choose a month.');
      const days = N.monthDays(n, v.month);
      const want = kind === 'lucky' ? 'favourable' : 'unfavourable';
      const hits = days.filter((d) => d.relation === want);
      return {
        label: kind === 'lucky' ? 'Supportive dates' : 'Dates to take gently',
        headline: hits.length
          ? hits.map((d) => d.day).join(', ')
          : 'No strongly unfavourable dates',
        summary: `Birth number ${n}, ruled by ${the(N.numbers[n].planet)}. ${
          kind === 'lucky'
            ? `Best weekday: ${N.numbers[n].day}.`
            : hits.length
              ? 'Keep important launches and signings for another day where you can.'
              : 'This birth number has no traditional enemy number.'
        }`,
        blocks: [{ type: 'days', title: 'Month view', month: v.month, days, highlight: want }],
        link:
          kind === 'lucky'
            ? ['/calculators/unlucky-dates', 'Check dates to avoid']
            : ['/calculators/lucky-dates', 'See supportive dates'],
      };
    },
  })),
  ...['lucky', 'unlucky'].map((kind) => ({
    slug: `${kind}-colours`,
    fields: ['name', 'date'],
    about: 'Each birth number has a ruling planet, and each planet has traditional colours.',
    run(v) {
      const n = N.dayNumber(dob(v));
      const info = N.numbers[n];
      const colours = kind === 'lucky' ? info.colours : info.avoid;
      return {
        label: kind === 'lucky' ? 'Your lucky colours' : 'Colours to use sparingly',
        headline: colours.map(([c]) => c).join(', '),
        summary: `Birth number ${n} is ruled by ${the(info.planet)}.`,
        blocks: [
          {
            type: 'colours',
            title: kind === 'lucky' ? 'Use these' : 'Go easy on these',
            items: colours,
          },
          kind === 'lucky'
            ? text(
                'How to use them',
                `Try them in clothing, packaging, a logo accent or a meeting room, especially on ${info.day}.`,
              )
            : { type: 'colours', title: 'Better choices', items: info.colours },
        ],
      };
    },
  })),
  {
    slug: 'lucky-vehicle-number',
    fields: ['name', 'date', 'vehicle'],
    about:
      'The last four digits of the registration are added and compared with your birth number.',
    run(v) {
      const n = N.dayNumber(dob(v));
      if (!/^\d{1,4}$/.test(v.vehicle || '') || !Number(v.vehicle))
        throw Error('Enter the last 1 to 4 digits of the number plate.');
      const total = N.reduce(N.digitSum(v.vehicle));
      return {
        label: `Vehicle number ${v.vehicle} adds to ${total}`,
        headline: {
          favourable: 'A supportive match',
          neutral: 'A neutral match',
          unfavourable: 'Not an ideal match',
        }[N.relation(n, total)],
        summary: `${total} is ruled by ${the(N.numbers[total].planet)}; your birth number ${n} is ruled by ${the(N.numbers[n].planet)}.`,
        blocks: [
          facts([
            ['Totals that suit you', N.numbers[n].friends.join(', ')],
            ['Totals to avoid', N.numbers[n].enemies.join(', ') || 'None'],
            ['Supportive day for delivery', N.numbers[n].day],
          ]),
          { type: 'colours', title: 'Supportive colours', items: N.numbers[n].colours },
          text(
            'Remember',
            'Maintenance, insurance and careful driving matter far more than the number on the plate.',
          ),
        ],
      };
    },
  },
  {
    slug: 'favourable-alphabets-numbers',
    fields: ['name', 'date'],
    about:
      'Letters are grouped by Chaldean value, then matched to the friendly numbers of your birth number.',
    run(v) {
      const n = N.dayNumber(dob(v));
      const by = (r) =>
        [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((l) => N.relation(n, N.letterValue(l)) === r);
      const first = N.cleanName(v.name || '')[0];
      return {
        label: 'Favourable numbers',
        headline: N.numbers[n].friends.join(', '),
        summary: first
          ? `Your name begins with ${first}, which is ${N.relation(n, N.letterValue(first))} for birth number ${n}.`
          : `Based on birth number ${n}, ruled by ${the(N.numbers[n].planet)}.`,
        blocks: [
          letterBlock('Favourable letters', by('favourable')),
          letterBlock('Neutral letters', by('neutral')),
          letterBlock('Letters to avoid at the start of a name', by('unfavourable')),
        ].filter((b) => b.items.length),
      };
    },
  },
  {
    slug: 'love',
    fields: [
      { key: 'name', type: 'name', label: 'Your name', required: true },
      { key: 'partner', type: 'name', label: 'Partner’s name', required: true },
    ],
    about: 'A game based on name numbers and shared letters. It cannot measure a real relationship.',
    run(v) {
      need(v.name, 'your name');
      need(v.partner, 'your partner’s name');
      const s = N.loveScore(v.name, v.partner);
      return {
        label: `${v.name.trim()} & ${v.partner.trim()}`,
        headline: `${s}%`,
        summary:
          s >= 80
            ? 'Easy warmth and plenty of common ground.'
            : s >= 60
              ? 'A promising mix. Curiosity keeps it lively.'
              : 'Different rhythms. Good listening will do more than any number.',
        blocks: [
          { type: 'meter', value: s, max: 100 },
          facts(
            [v.name, v.partner].map((name) => [
              name.trim(),
              `Name number ${N.reduce(N.nameTotal(name))}`,
            ]),
          ),
        ],
        link: ['/calculators/kundli-matching', 'Try full Kundli matching'],
      };
    },
  },
  {
    slug: 'flames',
    fields: [
      { key: 'name', type: 'name', label: 'Your name', required: true },
      { key: 'partner', type: 'name', label: 'Other name', required: true },
    ],
    about:
      'Cancel the letters both names share, count what is left, then strike out F-L-A-M-E-S until one remains. Just for fun.',
    run(v) {
      need(v.name, 'your name');
      need(v.partner, 'the other name');
      const r = N.flames(v.name, v.partner);
      return {
        label: `${v.name.trim()} & ${v.partner.trim()}`,
        headline: r.result,
        summary: r.identical
          ? 'The two names use exactly the same letters, so nothing is left to count.'
          : `${r.count} letter${r.count === 1 ? ' remains' : 's remain'} after cancelling the shared ones.`,
        blocks: [
          text(
            'What it says',
            {
              Friends: 'Easy company and shared jokes.',
              Love: 'A spark worth noticing.',
              Affection: 'Fondness that grows with time.',
              Marriage: 'The game sees a long-term pairing.',
              Enemies: 'Playful rivals. Best settled over tea.',
              Siblings: 'A protective, teasing bond.',
            }[r.result],
          ),
        ],
      };
    },
  },
  {
    slug: 'baby-names',
    fields: ['letter', 'rashi', { key: 'child', type: 'child' }, 'religion'],
    about: 'Choosing a Rashi filters by the syllables traditionally linked to that Moon sign.',
    run(v) {
      const found = babyNames({
        letter: v.letter,
        rashi: v.rashi,
        gender: v.child,
        religion: v.religion,
      });
      return {
        label: 'Name ideas',
        headline: found.length
          ? `${found.length} name${found.length === 1 ? '' : 's'} found`
          : 'No names found',
        summary: v.rashi
          ? `Syllables for ${rashis[Number(v.rashi)]}: ${signSyllables(Number(v.rashi)).join(', ')}.`
          : found.length
            ? 'Choose a Rashi to narrow the list by traditional syllables.'
            : 'Try another letter or remove a filter.',
        blocks: found.length ? [{ type: 'names', items: found }] : [],
        link: ['/calculators/moon-sign', 'Find your baby’s Moon sign'],
      };
    },
  },
];
export const calculators = calculatorMenu.map((entry) => ({
  ...entry,
  ...definitions.find((d) => d.slug === entry.slug),
}));
export const findCalculator = (slug) => calculators.find((c) => c.slug === slug);
