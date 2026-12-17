// Horoscopes assembled from the calculated sky: each reading uses the house a
// planet occupies from the chosen sign on that date.
import { skyAt, planetAt, signChanges, stations, houseFrom, yearRange } from './gochar.mjs';
import { effects, isFavourable, houseThemes, profiles } from './transit-texts.mjs';
import { areas } from './horoscope-texts.mjs';
import { lalKitab, nakshatraData } from './birth-data.mjs';
import { grahas, rashis } from './vedic-astrology.mjs';
const day = 86400000;
const noon = (iso) => new Date(iso + 'T12:00:00+05:30');
const format = (date, options) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...options }).format(date);
const iso = (date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
export const shiftDay = (value, days) => iso(new Date(+noon(value) + days * day));
/** Sunday-to-Saturday week containing a date. */
export function weekOf(value) {
  const start = shiftDay(value, -noon(value).getUTCDay());
  return [start, shiftDay(start, 6)];
}
const monthStart = (value, months = 0) => {
  const [y, m] = value.split('-').map(Number);
  const at = new Date(Date.UTC(y, m - 1 + months, 1));
  return at.toISOString().slice(0, 10);
};
/** The stretch of time each horoscope covers. */
export const periodOf = (slug) =>
  ({ love: 'weekly', 'half-yearly': 'half-yearly', daily: 'daily', weekly: 'weekly', monthly: 'monthly' })[slug] ??
  'yearly';
/** The periods a reader can choose: [value, button label, text on the date plate]. */
export function periodChoices(slug, today) {
  const period = periodOf(slug);
  const short = (d) => format(noon(d), { day: '2-digit', month: 'short' });
  const month = (d) => format(noon(d), { month: 'long' });
  if (period === 'daily')
    return [-1, 0, 1].map((n) => {
      const d = shiftDay(today, n);
      return [d, ['Yesterday', 'Today', 'Tomorrow'][n + 1], d.split('-').reverse().join('/')];
    });
  if (period === 'weekly')
    return [0, 7].map((n) => {
      const [from, to] = weekOf(shiftDay(today, n));
      return [from, n ? 'Next week' : 'This week', `${short(from)} - ${short(to)}`];
    });
  if (period === 'monthly')
    return [0, 1].map((n) => {
      const d = monthStart(today, n);
      return [d, month(d), `${month(d)} Horoscope`];
    });
  const year = Number(today.slice(0, 4));
  if (period === 'half-yearly') {
    const first = `${year}-${today.slice(5, 7) < '07' ? '01' : '07'}-01`;
    return [first, monthStart(first, 6)].map((d) => {
      const name = `${d.slice(5, 7) === '01' ? 'Jan - Jun' : 'Jul - Dec'} ${d.slice(0, 4)}`;
      return [d, name, name];
    });
  }
  return [year, year + 1].map((y) => [`${y}-01-01`, String(y), `${y} Horoscope`]);
}
/** The period a page opens on. Late in the year, people are reading ahead. */
export function defaultPeriod(slug, today) {
  const choices = periodChoices(slug, today);
  if (periodOf(slug) === 'daily') return choices[1][0];
  const month = Number(today.slice(5, 7));
  const ahead =
    (periodOf(slug) === 'yearly' && month >= 10) ||
    (periodOf(slug) === 'half-yearly' && [6, 12].includes(month));
  return choices[ahead ? 1 : 0][0];
}
/** From October onward people look ahead, so yearly pages lead with the coming year. */
export const featuredYear = (value = iso(new Date())) =>
  Number(value.slice(0, 4)) + (Number(value.slice(5, 7)) >= 10 ? 1 : 0);
export function periodRange(period, value) {
  const at = (d) => new Date(d + 'T00:00:00+05:30');
  if (period === 'daily') return [at(value), at(shiftDay(value, 1))];
  if (period === 'weekly') return [at(weekOf(value)[0]), at(shiftDay(weekOf(value)[0], 7))];
  if (period === 'monthly') return [at(monthStart(value)), at(monthStart(value, 1))];
  if (period === 'half-yearly') return [at(value), at(monthStart(value, 6))];
  return yearRange(Number(value.slice(0, 4)));
}
// The planet that leads each part of a reading. Quick movers lead short periods.
const slow = { career: 'saturn', finance: 'jupiter', family: 'rahu', love: 'jupiter', education: 'jupiter', health: 'saturn' };
const leaders = {
  daily: { overview: 'moon', finance: 'moon', career: 'moon', health: 'moon', love: 'moon' },
  weekly: { overview: 'sun', finance: 'mercury', career: 'mars', health: 'sun', love: 'venus' },
  monthly: { overview: 'mars', finance: 'jupiter', career: 'sun', family: 'mercury', health: 'mars', love: 'venus' },
  'half-yearly': { overview: 'jupiter', ...slow },
  yearly: { overview: 'jupiter', ...slow },
};
const dates = (from, to) => {
  const [a, b] = [from, new Date(+to - 60000)].map((d) => format(d, { day: 'numeric', month: 'short' }));
  return a === b ? a : `${a} – ${b}`;
};
const changes = new Map();
/** Where a planet stands from start to end: [{ from, to, rashi }]. */
function stays(planet, start, end) {
  const key = planet + +start + +end;
  if (!changes.has(key)) {
    const moves = signChanges(planet, start, end);
    const first = planetAt(planet, start).rashi;
    changes.set(
      key,
      [start, ...moves.map((m) => m.at)].map((from, i) => ({
        from,
        to: moves[i]?.at ?? end,
        rashi: i ? moves[i - 1].to : first,
      })),
    );
  }
  return changes.get(key);
}
const standing = (planet, rashi, house) => `${grahas[planet]} in ${rashis[rashi]}, house ${house}`;
/** One part of a reading, split by date wherever its leading planet changes sign. */
function part(title, planet, sign, start, end, lines, tone) {
  const houses = new Map();
  for (const s of stays(planet, start, end)) {
    const house = houseFrom(sign, s.rashi);
    const entry = houses.get(house) ?? { house, rashi: s.rashi, when: [] };
    entry.when.push(dates(s.from, s.to));
    houses.set(house, entry);
  }
  const list = [...houses.values()];
  return {
    title,
    paragraphs: list.map(({ house, when }, i) => ({
      when: list.length > 1 ? when.join(' and ') : '',
      text: lines[house - 1] + (tone && i === list.length - 1 ? ' ' + tone : ''),
    })),
    note: list.map((s) => standing(planet, s.rashi, s.house)).join(' · '),
  };
}
const toneOf = (area, sky, sign) => {
  const planet = areas[area].karaka;
  const rashi = sky.find((p) => p.planet === planet).rashi;
  return isFavourable(planet, houseFrom(sign, rashi)) ? areas[area].good : areas[area].care;
};
/** One area of life for a sign across a year: the Career, Finance, Health and Education pages. */
export function areaYear(area, sign, value) {
  const [start, end] = periodRange('yearly', value);
  return part(areas[area].title, slow[area], sign, start, end, areas[area].houses);
}
const weekLords = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
const remedy = (planet) => ({
  title: 'Remedy',
  paragraphs: [{ when: '', text: lalKitab[planet].join(' ') }],
  note: `Linked to ${grahas[planet]}`,
});
/** A list of dated lines, for example the Moon's path through a week. */
const timeline = (title, sign, stops) => ({
  title,
  dates: stops.map((s) => {
    const house = houseFrom(sign, s.rashi);
    return {
      when: dates(s.from, s.to),
      label: `${grahas[s.planet]} in ${rashis[s.rashi]} · ${houseThemes[house - 1]}`,
      text: effects[s.planet][house - 1],
    };
  }),
});
const list = (title, text, items) => ({ title, paragraphs: text ? [{ when: '', text }] : [], items });
/** The complete horoscope for a sign: an ordered list of titled sections. */
export function horoscope(slug, sign, value) {
  const period = periodOf(slug);
  if (!rashis[sign]) throw Error('Choose a valid sign.');
  // A day is read from the sky at noon, so it has one clear message.
  const [start, end] = period === 'daily' ? [noon(value), noon(value)] : periodRange(period, value);
  const long = period === 'yearly' || period === 'half-yearly';
  const sky = skyAt(period === 'daily' ? noon(value) : new Date((+start + +end) / 2));
  const at = (planet) => {
    const p = sky.find((s) => s.planet === planet);
    return { ...p, house: houseFrom(sign, p.rashi) };
  };
  const read = (title, planet, lines, tone) => part(title, planet, sign, start, end, lines, tone);
  if (slug === 'love') {
    const moon = stays('moon', start, end);
    const pick = (houses) => moon.filter((s) => houses.includes(houseFrom(sign, s.rashi)));
    const lines = (stops) =>
      stops.map((s) => `${dates(s.from, s.to)}: ${houseThemes[houseFrom(sign, s.rashi) - 1]}`);
    const best = lines(pick([1, 5, 7, 11]));
    const careful = lines(pick([6, 8, 12]));
    return [
      read('Overview', 'venus', areas.love.houses, toneOf('love', sky, sign)),
      read('Affection', 'venus', effects.venus),
      read('Passion and Patience', 'mars', effects.mars),
      read('Talking It Through', 'mercury', effects.mercury),
      list('Days That Bring You Closer', best.length ? '' : 'Small, regular gestures work best this week.', best),
      list('Days to Be Patient', careful.length ? '' : 'No day asks for special care this week.', careful),
      remedy('venus'),
    ];
  }
  if (slug === 'lal-kitab')
    return ['jupiter', 'saturn', 'rahu', 'ketu'].map((planet) => ({
      ...read(grahas[planet], planet, effects[planet]),
      items: lalKitab[planet],
    }));
  const lead = leaders[period];
  const overview = read('Overview', lead.overview, effects[lead.overview]);
  const order = period === 'daily' || period === 'weekly' ? ['finance', 'career'] : ['career', 'finance'];
  const sections = [
    overview,
    ...[...order, 'health', 'family', 'love', 'education']
      .filter((area) => lead[area])
      .map((area) => read(areas[area].title, lead[area], areas[area].houses, long ? '' : toneOf(area, sky, sign))),
  ];
  // The same planetary position is named once, under the first part that uses it.
  const named = new Set();
  for (const s of sections) {
    if (named.has(s.note)) s.note = '';
    named.add(s.note);
  }
  if (period === 'daily') {
    sections.push(remedy(weekLords[noon(value).getUTCDay()]));
    const lord = nakshatraData[at('moon').nakshatra.index].lord.toLowerCase();
    sections.push({
      title: 'Tip of the Day',
      paragraphs: [{ when: '', text: profiles[lord].advice }],
      note: `Moon in ${at('moon').nakshatra.name} nakshatra`,
    });
    return sections;
  }
  const weakest =
    ['saturn', 'mars', 'sun', 'mercury', 'venus', 'jupiter'].find((p) => !isFavourable(p, at(p).house)) ?? 'jupiter';
  sections.push(remedy(weakest));
  if (period === 'weekly')
    sections.push(
      timeline('Day by Day With the Moon', sign, stays('moon', start, end).map((s) => ({ ...s, planet: 'moon' }))),
    );
  if (period === 'monthly') {
    const moves = ['sun', 'mercury', 'venus', 'mars']
      .flatMap((planet) => stays(planet, start, end).slice(1).map((s) => ({ ...s, planet })))
      .sort((a, b) => a.from - b.from);
    if (moves.length) sections.push(timeline('When the Month Shifts', sign, moves));
  }
  const turns = ['weekly', 'daily'].includes(period)
    ? []
    : ['mercury', 'venus', 'mars', 'jupiter', 'saturn']
        .flatMap((p) => stations(p, start, end))
        .sort((a, b) => a.at - b.at)
        .map(
          (r) =>
            `${format(r.at, { day: 'numeric', month: 'short', year: 'numeric' })}: ${grahas[r.planet]} turns ${r.type} in ${rashis[r.rashi]}`,
        );
  if (turns.length)
    sections.push(list('Dates to Note', 'Review and finish old work around these dates.', turns));
  return sections;
}
