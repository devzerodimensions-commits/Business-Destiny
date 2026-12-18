/**
 * The full daily Panchang: muhurtas, Choghadiya, Hora, Lagna, moon and
 * calendar details, built on the sunrise Panchang from vedic-astrology.mjs.
 * Rules follow the common North Indian (Drik) conventions; they were checked
 * against a published Panchang for Ahmedabad (see server/panchang-details.test.mjs).
 */
import {
  ascendant,
  dateFromJulianDay,
  equatorialFromEcliptic,
  julianDayFromDate,
  localSiderealTime,
  moonPosition,
  nextCrossing,
  normalizeDegrees,
  planetPosition,
  sunPosition,
  sunriseSunset,
  trueObliquity,
} from '@grahan/core';
import { lahiriAyanamsa } from '@grahan/vedic';
import { calculatePanchang, getCity, validatedDate } from './vedic-astrology.mjs';

const MIN = 60000;
const DAY = 86400000;
const jd = (date) => julianDayFromDate(date);
const at = (julian) => dateFromJulianDay(julian);
const add = (date, ms) => new Date(date.getTime() + ms);

export const moonSidereal = (j) => normalizeDegrees(moonPosition(j).apparentLongitude - lahiriAyanamsa(j));
export const sunSidereal = (j) => normalizeDegrees(sunPosition(j).apparentLongitude - lahiriAyanamsa(j));
const elongation = (j) =>
  normalizeDegrees(moonPosition(j).apparentLongitude - sunPosition(j).apparentLongitude);

/**
 * Consecutive spans of an increasing angle cut into equal steps, e.g. the
 * Moon's 27 nakshatras. Each span: { index, start, end } covering [from, to].
 */
export function spansOf(value, ratePerDay, step, from, to) {
  const count = Math.round(360 / step);
  const startJd = jd(from);
  let index = Math.floor(value(startJd) / step) % count;
  let start = at(nextCrossing(value, ratePerDay, index * step, startJd - (1.5 * step) / ratePerDay));
  const spans = [];
  while (start < to && spans.length < 200) {
    const next = (index + 1) % count;
    const end = at(nextCrossing(value, ratePerDay, next * step, jd(start) + 0.2 / ratePerDay));
    spans.push({ index, start, end });
    index = next;
    start = end;
  }
  return spans;
}

/** Parts of [start, end) that overlap [from, to). */
const clip = (start, end, from, to) =>
  end > from && start < to ? { start: start < from ? from : start, end: end > to ? to : end } : null;

/** Equal parts of a period, numbered from 1. */
const parts = (start, end, n) => {
  const size = (end - start) / n;
  return Array.from({ length: n }, (_, i) => ({
    start: new Date(start.getTime() + i * size),
    end: new Date(start.getTime() + (i + 1) * size),
  }));
};

// ---- Fixed tables -------------------------------------------------------

/** The 1/8 part of daylight for each weekday (0 = Sunday). */
const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMAGANDA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];
/** Dur Muhurtam: the 1/15 parts of the day ('n' = of the night). */
const DUR_MUHURTAM = [[14], [9, 12], [4, 'n7'], [8], [6, 12], [4, 9], [1, 2]];
/** Varjyam and Amrit Kalam begin this many ghatis (1/60) into each nakshatra. */
const VARJYAM = [50, 24, 30, 40, 14, 21, 30, 20, 32, 30, 20, 18, 21, 20, 14, 14, 10, 14, [20, 56], 24, 20, 10, 10, 18, 16, 24, 30];
const AMRIT = [42, 48, 54, 52, 38, 35, 54, 44, 56, 54, 44, 42, 45, 44, 38, 38, 34, 38, 44, 48, 44, 34, 34, 42, 40, 48, 54];
/** Nakshatras that make Sarvartha Siddhi Yoga with each weekday. */
const SARVARTHA = [
  [12, 18, 20, 11, 25, 7, 0],
  [21, 3, 4, 7, 16],
  [0, 25, 2, 8],
  [3, 16, 12, 2, 4],
  [26, 16, 0, 6, 7],
  [26, 16, 0, 6, 21],
  [21, 3, 14],
];
const AMRIT_SIDDHI = [12, 4, 0, 16, 7, 26, 3];
const GANDA_MOOLA = [0, 8, 9, 17, 18, 26];

export const choghadiyaNames = ['Udveg', 'Chal', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'];
/** What each Choghadiya means, in plain words. */
export const choghadiyaInfo = {
  Amrit: { quality: 'best', meaning: 'Best time. Good for every kind of work.' },
  Shubh: { quality: 'good', meaning: 'Good time. Suits ceremonies, puja and important starts.' },
  Labh: { quality: 'good', meaning: 'Time of gain. Good for business, trade and learning.' },
  Chal: { quality: 'neutral', meaning: 'Neutral time. Good for travel and routine work.' },
  Udveg: { quality: 'bad', meaning: 'Restless time. Avoid new work; fine for government work.' },
  Kaal: { quality: 'bad', meaning: 'Time of loss. Avoid new work and ceremonies.' },
  Rog: { quality: 'bad', meaning: 'Troubled time. Avoid new work, travel and dealings.' },
};
/** The order of hora lords. */
export const horaLords = ['Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter', 'Mars'];
const WEEKDAY_LORD = [0, 3, 6, 2, 5, 1, 4];
export const horaInfo = {
  Sun: { quality: 'neutral', meaning: 'Government work, meeting senior people, authority.' },
  Venus: { quality: 'good', meaning: 'Buying jewellery or luxury items, arts, relationships.' },
  Mercury: { quality: 'good', meaning: 'Business, trading, accounts, writing and agreements.' },
  Moon: { quality: 'good', meaning: 'Travel, public dealings, meeting people.' },
  Saturn: { quality: 'bad', meaning: 'Labour, repairs and old matters. Avoid new starts.' },
  Jupiter: { quality: 'best', meaning: 'Money matters, education, advice and religious work.' },
  Mars: { quality: 'bad', meaning: 'Courage, sports, disputes. Avoid new starts.' },
};
export const lunarMonths = [
  'Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada',
  'Ashwin', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna',
];
const RITU = [
  ['Vasant', 'Spring'], ['Grishma', 'Summer'], ['Varsha', 'Monsoon'],
  ['Sharad', 'Autumn'], ['Hemant', 'Pre-winter'], ['Shishir', 'Winter'],
];
export const directions = ['West', 'East', 'North', 'North', 'South', 'West', 'East'];
/** Good counts of the day's Moon sign from a person's own Moon sign. */
const CHANDRABALAM = [1, 3, 6, 7, 10, 11];
export const taraNames = ['Janma', 'Sampat', 'Vipat', 'Kshema', 'Pratyari', 'Sadhaka', 'Vadha', 'Mitra', 'Param Mitra'];
const GOOD_TARA = [1, 3, 5, 7, 8];

// ---- Sky helpers --------------------------------------------------------

/** Moon's altitude above the horizon, degrees. */
function moonAltitude(j, latitude, longitude) {
  const m = moonPosition(j);
  const eq = equatorialFromEcliptic(m.apparentLongitude, m.latitude, trueObliquity(j));
  const hourAngle = ((localSiderealTime(j, longitude) - eq.rightAscension) * Math.PI) / 180;
  const lat = (latitude * Math.PI) / 180;
  const dec = (eq.declination * Math.PI) / 180;
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hourAngle));
  // The Moon's centre on the true horizon as seen from the city (topocentric,
  // no refraction): the convention of the widely used Drik Panchang.
  const parallax = (Math.asin(6378.14 / m.distanceKm) * 180) / Math.PI;
  return (alt * 180) / Math.PI - parallax;
}

/** Moonrise and moonset between two instants, or null when there is none. */
export function moonRiseSet(from, to, latitude, longitude) {
  const f = (d) => moonAltitude(jd(d), latitude, longitude);
  let rise = null;
  let set = null;
  let a = from;
  let fa = f(a);
  for (let t = from.getTime() + 10 * MIN; t <= to.getTime() + 10 * MIN; t += 10 * MIN) {
    const b = new Date(Math.min(t, to.getTime()));
    const fb = f(b);
    if (fa < 0 !== fb < 0) {
      let lo = a;
      let hi = b;
      for (let i = 0; i < 20; i++) {
        const mid = new Date((lo.getTime() + hi.getTime()) / 2);
        if (f(mid) < 0 === fa < 0) lo = mid;
        else hi = mid;
      }
      if (fa < 0 && !rise) rise = hi;
      if (fa >= 0 && !set) set = hi;
    }
    a = b;
    fa = fb;
    if (b.getTime() >= to.getTime()) break;
  }
  return { moonrise: rise, moonset: set };
}

/** Sidereal rising sign (Udaya Lagna) spans between two instants. */
export function lagnaSpans(from, to, latitude, longitude) {
  const sign = (d) => {
    const j = jd(d);
    return Math.floor(normalizeDegrees(ascendant(j, latitude, longitude) - lahiriAyanamsa(j)) / 30);
  };
  const change = (a, b) => {
    const s = sign(a);
    let lo = a;
    let hi = b;
    for (let i = 0; i < 16; i++) {
      const mid = new Date((lo.getTime() + hi.getTime()) / 2);
      if (sign(mid) === s) lo = mid;
      else hi = mid;
    }
    return hi;
  };
  const spans = [];
  // Start from the beginning of the sign rising at `from`.
  let cursor = from;
  let current = sign(cursor);
  let back = from;
  while (sign(back) === current && from - back < 4 * 3600000) back = add(back, -5 * MIN);
  let start = sign(back) === current ? back : change(back, add(back, 5 * MIN));
  for (let t = from.getTime(); t < to.getTime() + 5 * MIN; t += 5 * MIN) {
    const d = new Date(t);
    const s = sign(d);
    if (s !== current) {
      const end = change(cursor, d);
      spans.push({ index: current, start, end });
      start = end;
      current = s;
    }
    cursor = d;
  }
  // Finish the last sign after `to`.
  let end = to;
  while (sign(end) === current) end = add(end, 5 * MIN);
  spans.push({ index: current, start, end: change(add(end, -5 * MIN), end) });
  return spans;
}

/** Last new moon at or before an instant, and the next one after it. */
function newMoons(date) {
  const j = jd(date);
  const guess = j - elongation(j) / 12.19 - 3;
  let previous = nextCrossing(elongation, 12.19, 0, guess);
  if (previous > j) previous = nextCrossing(elongation, 12.19, 0, guess - 30);
  const next = nextCrossing(elongation, 12.19, 0, previous + 20);
  return { previous, next };
}

/** Hindu lunar month and the year counts used across India. */
export function hinduCalendar(date, paksha) {
  const { previous, next } = newMoons(date);
  const startSign = Math.floor(sunSidereal(previous) / 30);
  const endSign = Math.floor(sunSidereal(next) / 30);
  const amanta = (startSign + 1) % 12;
  const adhik = startSign === endSign;
  const purnimanta = paksha === 'krishna' && !adhik ? (amanta + 1) % 12 : amanta;
  const civil = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: 'numeric' })
    .formatToParts(date)
    .reduce((o, p) => ({ ...o, [p.type]: Number(p.value) }), {});
  const year = civil.year;
  // Vikram Samvat begins with Chaitra; the Gujarati year begins with Kartika.
  const vikram = amanta >= 9 && civil.month <= 4 ? year + 56 : year + 57;
  const gujarati = amanta >= 7 && civil.month >= 10 ? year + 57 : year + 56;
  const sun = sunSidereal(jd(date));
  return {
    amanta: lunarMonths[amanta],
    purnimanta: lunarMonths[purnimanta],
    adhik,
    vikram,
    shaka: vikram - 135,
    gujarati,
    ritu: RITU[Math.floor(amanta / 2)],
    ayana: sun >= 270 || sun < 90 ? 'Uttarayana' : 'Dakshinayana',
    kharmas: Math.floor(sun / 30) === 8 || Math.floor(sun / 30) === 11,
  };
}

/** True when Jupiter or Venus is too close to the Sun (combust, "asta"). */
export function combustPlanets(date) {
  const j = jd(date);
  const sun = sunPosition(j).apparentLongitude;
  const out = [];
  const jup = planetPosition('jupiter', j);
  if (Math.abs(((jup.apparentLongitude - sun + 540) % 360) - 180) < 11) out.push('Jupiter');
  const ven = planetPosition('venus', j);
  if (Math.abs(((ven.apparentLongitude - sun + 540) % 360) - 180) < (ven.retrograde ? 8 : 10)) out.push('Venus');
  return out;
}

// ---- The day -------------------------------------------------------------

function previousSunset(value, city) {
  const d = validatedDate(value);
  d.setUTCDate(d.getUTCDate() - 1);
  const s = sunriseSunset({
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: city.timezone,
  }).sunset;
  return s.kind === 'rises' || s.kind === 'sets' ? s.date : null;
}

/**
 * Everything shown on the daily Panchang page for one date and city.
 * Times are Date instants; the Panchang day runs from sunrise to the next sunrise.
 * Set `light` to skip the slower Lagna and moonrise searches.
 */
export function panchangDay(value, cityId, { light = false } = {}) {
  const city = getCity(cityId);
  const p = calculatePanchang(value, cityId);
  if (!p.sunrise || !p.sunset) return { p, city, polar: true };
  const sunrise = p.sunrise;
  const sunset = p.sunset;
  const nextSunrise = p.window.end;
  const prevSunset = previousSunset(value, city) ?? add(sunrise, -12 * 3600000);
  const weekday = p.vaar.index;
  const day = sunset - sunrise;
  const night = nextSunrise - sunset;
  const dayM = day / 15;
  const nightM = night / 15;
  const prevNightM = (sunrise - prevSunset) / 15;
  const eighths = parts(sunrise, sunset, 8);
  const span = (start, end) => ({ start, end });

  // Moon, Sun and their divisions across the day (from a day before, for Varjyam).
  const from = sunrise;
  const to = nextSunrise;
  const naks = spansOf(moonSidereal, 13.176, 360 / 27, add(from, -DAY), to);
  const inDay = (list) =>
    list
      .map((s) => ({ ...s, ...clip(s.start, s.end, from, to) }))
      .filter((s) => s.end > from && s.start < to && s.end > s.start);
  const dayNaks = inDay(naks.filter((s) => s.end > from));
  const sunNak = Math.floor(sunSidereal(jd(sunrise)) / (360 / 27));

  // Muhurtas that come from fixed parts of the day.
  const muhurta = (n) => span(add(sunrise, (n - 1) * dayM), add(sunrise, n * dayM));
  const nightMuhurta = (n) => span(add(sunset, (n - 1) * nightM), add(sunset, n * nightM));
  const good = [
    { key: 'brahma', ...span(add(sunrise, -2 * prevNightM), add(sunrise, -prevNightM)) },
    { key: 'pratah', ...span(add(sunrise, -1.5 * prevNightM), sunrise) },
    weekday === 3 ? null : { key: 'abhijit', ...muhurta(8) },
    { key: 'vijaya', ...muhurta(11) },
    { key: 'godhuli', ...span(add(sunset, -0.05 * nightM), add(sunset, 0.45 * nightM)) },
    { key: 'sayahna', ...span(sunset, add(sunset, 1.5 * nightM)) },
    { key: 'nishita', ...nightMuhurta(8) },
  ].filter(Boolean);
  const bad = [
    { key: 'rahu', ...eighths[RAHU[weekday] - 1] },
    { key: 'yamaganda', ...eighths[YAMAGANDA[weekday] - 1] },
    { key: 'gulika', ...eighths[GULIKA[weekday] - 1] },
    ...DUR_MUHURTAM[weekday].map((n) => ({
      key: 'durMuhurtam',
      ...(typeof n === 'string' ? nightMuhurta(Number(n.slice(1))) : muhurta(n)),
    })),
  ];
  // Varjyam and Amrit Kalam: 4 ghatis at a fixed point in each nakshatra.
  for (const n of naks) {
    const length = n.end - n.start;
    const windowAt = (ghati) => span(add(n.start, (ghati / 60) * length), add(n.start, ((ghati + 4) / 60) * length));
    for (const g of [VARJYAM[n.index]].flat()) {
      const w = windowAt(g);
      if (clip(w.start, w.end, from, to)) bad.push({ key: 'varjyam', ...w });
    }
    const a = windowAt(AMRIT[n.index]);
    if (clip(a.start, a.end, from, to)) good.push({ key: 'amritKalam', ...a });
  }
  // Bhadra: the Vishti karana.
  for (const k of p.karana)
    if (k.name === 'Vishti') {
      const start = k.startsAt ?? from;
      bad.push({ key: 'bhadra', start, end: k.endsAt });
    }

  // Yogas made by the weekday, nakshatra and tithi.
  const yogas = [];
  for (const n of dayNaks) {
    const count = ((n.index - sunNak + 27) % 27) + 1;
    if (SARVARTHA[weekday].includes(n.index)) yogas.push({ key: 'sarvarthaSiddhi', ...span(n.start, n.end) });
    if (AMRIT_SIDDHI[weekday] === n.index) yogas.push({ key: 'amritSiddhi', ...span(n.start, n.end) });
    if ([4, 6, 9, 10, 13, 20].includes(count)) yogas.push({ key: 'raviYoga', ...span(n.start, n.end) });
    if (n.index === 7 && weekday === 4) yogas.push({ key: 'guruPushya', ...span(n.start, n.end) });
    if (n.index === 7 && weekday === 0) yogas.push({ key: 'raviPushya', ...span(n.start, n.end) });
    if (GANDA_MOOLA.includes(n.index)) bad.push({ key: 'gandaMoola', ...span(n.start, n.end) });
    if ([0, 2, 6].includes(weekday))
      for (const t of p.tithi) {
        const w = clip(t.startsAt ?? from, t.endsAt, n.start, n.end);
        if (!w || ![1, 6, 11].includes(t.index % 15)) continue;
        if ([4, 13, 22].includes(n.index)) yogas.push({ key: 'dwipushkar', ...w });
        if ([2, 6, 11, 15, 20, 24].includes(n.index)) yogas.push({ key: 'tripushkar', ...w });
      }
  }
  // Moon sign spans; Panchaka is the Moon in Kumbha and Meena.
  const moonSigns = inDay(spansOf(moonSidereal, 13.176, 30, from, to));
  for (const s of moonSigns) if (s.index >= 10) bad.push({ key: 'panchaka', ...span(s.start, s.end) });
  const merged = (list) =>
    list
      .sort((a, b) => a.start - b.start)
      .reduce((out, w) => {
        const last = out.findLast((o) => o.key === w.key);
        if (last && w.start <= last.end) last.end = w.end > last.end ? w.end : last.end;
        else out.push({ ...w });
        return out;
      }, []);

  // Choghadiya: 8 parts of the day and of the night.
  const dayStart = WEEKDAY_LORD[weekday];
  const nightStart = (dayStart + 5) % 7;
  const choghadiya = [
    ...eighths.map((w, i) => ({ ...w, part: 'day', name: choghadiyaNames[(dayStart + i) % 7] })),
    ...parts(sunset, nextSunrise, 8).map((w, i) => ({
      ...w,
      part: 'night',
      name: choghadiyaNames[(((nightStart - 2 * i) % 7) + 7) % 7],
    })),
  ];
  // Hora: 12 parts of the day and of the night, in the order of the hora lords.
  const firstLord = WEEKDAY_LORD[weekday];
  const hora = [...parts(sunrise, sunset, 12), ...parts(sunset, nextSunrise, 12)].map((w, i) => ({
    ...w,
    part: i < 12 ? 'day' : 'night',
    lord: horaLords[(firstLord + i) % 7],
  }));

  const sunSigns = inDay(spansOf(sunSidereal, 0.9856, 30, from, to));
  const sunNaks = inDay(spansOf(sunSidereal, 0.9856, 360 / 27, from, to));
  const sunPadas = inDay(spansOf(sunSidereal, 0.9856, 360 / 108, from, to));
  const padas = inDay(spansOf(moonSidereal, 13.176, 360 / 108, from, to));
  const calendar = hinduCalendar(sunrise, p.tithi[0].paksha);

  return {
    p,
    city,
    polar: false,
    sunrise,
    sunset,
    nextSunrise,
    dayLength: day,
    nightLength: night,
    madhyahna: add(sunrise, day / 2),
    ...(light ? { moonrise: null, moonset: null, lagna: [] } : moonRiseSet(from, to, city.latitude, city.longitude)),
    lagna: light ? [] : lagnaSpans(from, to, city.latitude, city.longitude),
    good: merged(good),
    bad: merged(bad),
    yogas: merged(yogas),
    choghadiya,
    hora,
    moonSigns,
    sunSigns,
    nakshatras: dayNaks,
    padas,
    sunNakshatras: sunNaks,
    sunPadas,
    calendar,
    dishaShool: directions[weekday],
    weekday,
  };
}

/** Rashis (0 = Mesha) whose Chandrabalam is good while the Moon is in `moonSign`. */
export function goodChandrabalam(moonSign) {
  return Array.from({ length: 12 }, (_, r) => r).filter((r) =>
    CHANDRABALAM.includes(((moonSign - r + 12) % 12) + 1),
  );
}
/** Tara (1–9) of the day's nakshatra counted from a birth nakshatra. */
export function tara(birthNakshatra, dayNakshatra) {
  const count = ((dayNakshatra - birthNakshatra + 27) % 27) + 1;
  const n = ((count - 1) % 9) + 1;
  return { number: n, name: taraNames[n - 1], good: GOOD_TARA.includes(n - 1) };
}

/**
 * Daytime windows good for starting new work: good Choghadiya and Abhijit
 * Muhurta, with Rahu Kaal, Yamaganda, Gulika, Dur Muhurtam, Varjyam and Bhadra taken out.
 */
export function bestTimes(d, minMinutes = 20) {
  const avoid = d.bad.filter((b) =>
    ['rahu', 'yamaganda', 'gulika', 'durMuhurtam', 'varjyam', 'bhadra'].includes(b.key),
  );
  const candidates = [
    ...d.choghadiya
      .filter((c) => c.part === 'day' && choghadiyaInfo[c.name].quality !== 'bad')
      .map((c) => ({ start: c.start, end: c.end, names: [c.name] })),
    ...d.good.filter((g) => g.key === 'abhijit').map((g) => ({ start: g.start, end: g.end, names: ['Abhijit'] })),
  ];
  let pieces = candidates;
  for (const b of avoid)
    pieces = pieces.flatMap((w) =>
      b.end <= w.start || b.start >= w.end
        ? [w]
        : [
            ...(b.start > w.start ? [{ ...w, end: b.start }] : []),
            ...(b.end < w.end ? [{ ...w, start: b.end }] : []),
          ],
    );
  return pieces
    .sort((a, b) => a.start - b.start)
    .reduce((out, w) => {
      const last = out[out.length - 1];
      if (last && w.start <= last.end) {
        if (w.end > last.end) last.end = w.end;
        last.names = [...new Set([...last.names, ...w.names])];
      } else out.push({ ...w });
      return out;
    }, [])
    .filter((w) => w.end - w.start >= minMinutes * MIN);
}

// ---- Muhurat finder ----------------------------------------------------

/** Tithi indexes (0–29): Shukla 2, 3, 5, 7, 10, 11, 13, Purnima; Krishna 1, 2, 3, 5. */
const GOOD_TITHIS = [1, 2, 4, 6, 9, 10, 12, 14, 15, 16, 17, 19];
/**
 * Traditional choices for common starts. `nakshatras` are indexes (0 = Ashwini),
 * `weekdays` 0 = Sunday. `strict` also leaves out Kharmas and, for moving
 * into a home, Chaturmas, Adhik month and the setting of Jupiter or Venus.
 */
export const muhuratPurposes = {
  business: {
    nakshatras: [0, 3, 4, 7, 11, 12, 13, 16, 20, 21, 25, 26],
    weekdays: [1, 3, 4, 5],
    tithis: GOOD_TITHIS,
    kharmas: true,
    steadyLagna: true,
  },
  property: {
    nakshatras: [3, 4, 6, 7, 11, 16, 20, 21, 22, 23, 25, 26],
    weekdays: [1, 3, 4, 5],
    tithis: GOOD_TITHIS,
    kharmas: false,
    steadyLagna: true,
  },
  vehicle: {
    nakshatras: [0, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26],
    weekdays: [0, 1, 3, 4, 5],
    tithis: GOOD_TITHIS,
    kharmas: false,
    steadyLagna: false,
  },
  grihaPravesh: {
    nakshatras: [3, 4, 11, 13, 16, 20, 22, 23, 25, 26],
    weekdays: [1, 3, 4, 5],
    tithis: [1, 2, 4, 6, 9, 10, 12, 14, 16, 17, 19],
    kharmas: true,
    chaturmas: true,
    combust: true,
    steadyLagna: true,
  },
};
/** Fixed rising signs (Vrishabha, Simha, Vrishchika, Kumbha) give steady results. */
export const steadySigns = [1, 4, 7, 10];
const AVOID_IN_MUHURAT = ['rahu', 'yamaganda', 'durMuhurtam', 'varjyam', 'bhadra'];

/** Chaturmas: Ashadha Shukla Ekadashi to Kartika Shukla Ekadashi (Amanta months). */
function inChaturmas(month, tithiIndex) {
  const m = lunarMonths.indexOf(month);
  if (m >= 4 && m <= 6) return true;
  if (m === 3) return tithiIndex >= 10 && tithiIndex < 15;
  if (m === 7) return tithiIndex < 10;
  return false;
}

/**
 * Good daytime windows (sunrise to sunset) in a month for a purpose.
 * `month` is 'YYYY-MM'. Days before `fromDate` (YYYY-MM-DD) are skipped.
 * Returns { days: [...], blocked: { kharmas, chaturmas, combust, adhik } } where
 * blocked counts the days left out for each seasonal reason.
 */
export function findMuhurats(purpose, month, cityId, fromDate = '') {
  const rules = muhuratPurposes[purpose];
  if (!rules) throw Error('Please choose what the muhurat is for.');
  if (!/^\d{4}-\d{2}$/.test(month)) throw Error('Please choose a valid month.');
  const [year, mon] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const blocked = { kharmas: 0, chaturmas: 0, combust: 0, adhik: 0 };
  const days = [];
  for (let n = 1; n <= daysInMonth; n++) {
    const value = `${month}-${String(n).padStart(2, '0')}`;
    if (value < fromDate) continue;
    const d = panchangDay(value, cityId, { light: true });
    if (d.polar || !rules.weekdays.includes(d.weekday)) continue;
    const c = d.calendar;
    if (rules.kharmas && c.kharmas) {
      blocked.kharmas++;
      continue;
    }
    if (rules.chaturmas && c.adhik) {
      blocked.adhik++;
      continue;
    }
    if (rules.chaturmas && inChaturmas(c.amanta, d.p.tithi[0].index)) {
      blocked.chaturmas++;
      continue;
    }
    if (rules.combust && combustPlanets(d.sunrise).length) {
      blocked.combust++;
      continue;
    }
    const tithis = d.p.tithi.map((t) => ({ index: t.index, start: t.startsAt ?? d.sunrise, end: t.endsAt }));
    let windows = [];
    for (const nak of d.nakshatras) {
      if (!rules.nakshatras.includes(nak.index)) continue;
      for (const t of tithis) {
        if (!rules.tithis.includes(t.index)) continue;
        const a = clip(nak.start, nak.end, t.start, t.end);
        const w = a && clip(a.start, a.end, d.sunrise, d.sunset);
        if (w) windows.push({ ...w, nakshatras: [nak.index], tithis: [t.index] });
      }
    }
    for (const b of d.bad.filter((x) => AVOID_IN_MUHURAT.includes(x.key)))
      windows = windows.flatMap((w) =>
        b.end <= w.start || b.start >= w.end
          ? [w]
          : [
              ...(b.start > w.start ? [{ ...w, end: b.start }] : []),
              ...(b.end < w.end ? [{ ...w, start: b.end }] : []),
            ],
      );
    windows = windows
      .sort((a, b) => a.start - b.start)
      .reduce((out, w) => {
        const last = out[out.length - 1];
        if (last && w.start - last.end < MIN) {
          last.end = w.end;
          last.nakshatras = [...new Set([...last.nakshatras, ...w.nakshatras])];
          last.tithis = [...new Set([...last.tithis, ...w.tithis])];
        } else out.push({ ...w });
        return out;
      }, [])
      .filter((w) => w.end - w.start >= 30 * MIN);
    if (!windows.length) continue;
    if (rules.steadyLagna) {
      const lagna = lagnaSpans(d.sunrise, d.sunset, d.city.latitude, d.city.longitude);
      for (const w of windows)
        w.steady = lagna
          .filter((l) => steadySigns.includes(l.index))
          .map((l) => ({ ...clip(l.start, l.end, w.start, w.end), sign: l.index }))
          .filter((l) => l.start && l.end - l.start >= 15 * MIN);
    }
    const yogas = d.yogas.filter((y) => windows.some((w) => clip(y.start, y.end, w.start, w.end)));
    days.push({ date: value, weekday: d.weekday, windows, yogas, month: c.amanta, paksha: d.p.tithi[0].paksha });
  }
  return { days, blocked };
}
