// Horoscopes assembled from the calculated sky: each reading uses the house a
// planet occupies from the chosen sign on that date.
import { skyAt, planetAt, signChanges, stations, houseFrom, yearRange } from './gochar.mjs';
import { effects, isFavourable, houseThemes } from './transit-texts.mjs';
import { rashis } from './vedic-astrology.mjs';
const day = 86400000;
const noon = (iso) => new Date(iso + 'T12:00:00+05:30');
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
const weights = {
  daily: { moon: 5, sun: 1, mercury: 1.5, venus: 1.5, mars: 1.5, jupiter: 1, saturn: 1 },
  weekly: { moon: 2, sun: 2, mercury: 2, venus: 2, mars: 2, jupiter: 1.5, saturn: 1.5 },
  monthly: { sun: 3, mercury: 2, venus: 2, mars: 2.5, jupiter: 2, saturn: 2, rahu: 1 },
  yearly: { jupiter: 4, saturn: 4, rahu: 2, ketu: 1.5 },
};
/** 1 to 5, from the share of weighted planets standing in favourable houses. */
export function score(sky, sign, period) {
  let sum = 0,
    total = 0;
  for (const [planet, weight] of Object.entries(weights[period])) {
    total += weight;
    const p = sky.find((s) => s.planet === planet);
    if (isFavourable(planet, houseFrom(sign, p.rashi))) sum += weight;
  }
  return 1 + Math.round((sum / total) * 4);
}
const section = (title, planet, sky, sign) => {
  const p = sky.find((s) => s.planet === planet);
  const house = houseFrom(sign, p.rashi);
  return {
    title,
    planet,
    house,
    rashi: p.rashi,
    retrograde: p.retrograde,
    theme: houseThemes[house - 1],
    favourable: isFavourable(planet, house),
    text: effects[planet][house - 1],
  };
};
const areas = {
  daily: [
    ['Your day', 'moon'],
    ['Business & communication', 'mercury'],
    ['Love & relationships', 'venus'],
    ['Energy & focus', 'mars'],
    ['Leadership & recognition', 'sun'],
  ],
  weekly: [
    ['Career & recognition', 'sun'],
    ['Business & money', 'mercury'],
    ['Love & relationships', 'venus'],
    ['Energy & competition', 'mars'],
  ],
  monthly: [
    ['Career & recognition', 'sun'],
    ['Business & money', 'mercury'],
    ['Love & relationships', 'venus'],
    ['Energy & property', 'mars'],
    ['Growth & guidance', 'jupiter'],
    ['Duties & discipline', 'saturn'],
  ],
  yearly: [
    ['Growth & opportunity', 'jupiter'],
    ['Work & responsibility', 'saturn'],
    ['Ambition & change', 'rahu'],
    ['Release & insight', 'ketu'],
  ],
};
const label = (d) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' }).format(d);
/** Houses a planet passes through between two instants. */
function path(planet, sign, start, end) {
  const changes = signChanges(planet, start, end);
  const stops = [start, ...changes.map((c) => c.at)];
  const first = planetAt(planet, start).rashi;
  return stops.map((from, i) => {
    const rashi = i ? changes[i - 1].to : first;
    const house = houseFrom(sign, rashi);
    return {
      from,
      to: changes[i]?.at ?? end,
      label: `${label(from)} – ${label(new Date(+(changes[i]?.at ?? end) - (changes[i] ? 0 : 1)))}`,
      planet,
      rashi,
      house,
      favourable: isFavourable(planet, house),
      text: effects[planet][house - 1],
    };
  });
}
export function horoscope(period, sign, value) {
  if (!weights[period] || !rashis[sign]) throw Error('Choose a valid sign and period.');
  let start, end;
  if (period === 'daily') {
    start = new Date(value + 'T00:00:00+05:30');
    end = new Date(+start + day);
  } else if (period === 'weekly') {
    start = new Date(weekOf(value)[0] + 'T00:00:00+05:30');
    end = new Date(+start + 7 * day);
  } else if (period === 'monthly') {
    const [y, m] = value.split('-').map(Number);
    start = new Date(`${value.slice(0, 7)}-01T00:00:00+05:30`);
    end = new Date(`${m === 12 ? y + 1 : y}-${String((m % 12) + 1).padStart(2, '0')}-01T00:00:00+05:30`);
  } else [start, end] = yearRange(Number(value.slice(0, 4)));
  const reference = period === 'daily' ? noon(value) : new Date((+start + +end) / 2);
  const sky = skyAt(reference);
  const journey =
    period === 'weekly'
      ? path('moon', sign, start, end)
      : period === 'monthly'
        ? ['sun', 'mercury', 'venus', 'mars'].flatMap((p) => path(p, sign, start, end).slice(1))
        : period === 'yearly'
          ? ['jupiter', 'saturn', 'rahu'].flatMap((p) => path(p, sign, start, end))
          : [];
  const retrogrades =
    period === 'daily' || period === 'weekly'
      ? []
      : ['mercury', 'venus', 'mars', 'jupiter', 'saturn'].flatMap((p) => stations(p, start, end));
  return {
    period,
    sign,
    start,
    end,
    score: score(sky, sign, period),
    sky,
    sections: areas[period].map(([title, planet]) => section(title, planet, sky, sign)),
    journey: period === 'weekly' ? journey : journey.sort((a, b) => a.from - b.from),
    retrogrades: retrogrades.sort((a, b) => a.at - b.at),
  };
}
/** A relationship view of the week: Venus, Mars and the Moon's best days. */
export function loveWeek(sign, value) {
  const week = horoscope('weekly', sign, value);
  const moon = week.journey;
  return {
    ...week,
    sections: [
      { ...section('Affection & harmony', 'venus', week.sky, sign) },
      { ...section('Passion & patience', 'mars', week.sky, sign) },
      { ...section('Talking it through', 'mercury', week.sky, sign) },
    ],
    best: moon.filter((m) => [1, 5, 7, 11].includes(m.house)),
    careful: moon.filter((m) => [6, 8, 12].includes(m.house)),
  };
}
/** From October onward people look ahead, so yearly pages lead with the coming year. */
export const featuredYear = (value = iso(new Date())) =>
  Number(value.slice(0, 4)) + (Number(value.slice(5, 7)) >= 10 ? 1 : 0);
