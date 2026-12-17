// Gochar (planetary transits) on the sidereal Lahiri zodiac. Every position and
// date here is calculated; nothing is typed in by hand.
import {
  planetPosition,
  sunPosition,
  moonPosition,
  meanLunarNode,
  julianDayFromDate,
  dateFromJulianDay,
} from '@grahan/core';
import { siderealLongitude, nakshatra } from '@grahan/vedic';

export const planets = [
  'sun',
  'moon',
  'mars',
  'mercury',
  'jupiter',
  'venus',
  'saturn',
  'rahu',
  'ketu',
];
// Scan steps in days: short enough that no sign change or station is skipped.
const steps = { sun: 5, moon: 0.75, mars: 2, mercury: 1, jupiter: 4, venus: 1, saturn: 5, rahu: 10, ketu: 10 };

export function longitudeAt(planet, jd) {
  const tropical =
    planet === 'sun'
      ? sunPosition(jd).apparentLongitude
      : planet === 'moon'
        ? moonPosition(jd).apparentLongitude
        : planet === 'rahu'
          ? meanLunarNode(jd)
          : planet === 'ketu'
            ? meanLunarNode(jd) + 180
            : planetPosition(planet, jd).apparentLongitude;
  return siderealLongitude(tropical, jd);
}
export function isRetrograde(planet, jd) {
  if (planet === 'sun' || planet === 'moon') return false;
  if (planet === 'rahu' || planet === 'ketu') return true;
  return planetPosition(planet, jd).retrograde;
}
const signAt = (planet, jd) => Math.floor(longitudeAt(planet, jd) / 30) % 12;

export function planetAt(planet, date = new Date()) {
  const jd = julianDayFromDate(date);
  const longitude = longitudeAt(planet, jd);
  return {
    planet,
    longitude,
    rashi: Math.floor(longitude / 30) % 12,
    degree: longitude % 30,
    retrograde: isRetrograde(planet, jd),
    nakshatra: nakshatra(longitude),
  };
}
export const skyAt = (date = new Date()) => planets.map((p) => planetAt(p, date));

/** Narrow a change between two julian days down to about ten seconds. */
function refine(test, from, to) {
  const before = test(from);
  while (to - from > 1 / 8640) {
    const middle = (from + to) / 2;
    if (test(middle) === before) from = middle;
    else to = middle;
  }
  return to;
}
function scan(planet, start, end, read, step = steps[planet]) {
  const found = [];
  let jd = julianDayFromDate(start);
  const last = julianDayFromDate(end);
  let value = read(jd);
  while (jd < last) {
    const next = Math.min(jd + step, last);
    const nextValue = read(next);
    if (nextValue !== value) {
      const at = refine(read, jd, next);
      found.push({ at: dateFromJulianDay(at), from: value, to: nextValue });
    }
    jd = next;
    value = nextValue;
  }
  return found;
}
/** Every sign change of a planet, including retrograde returns to an earlier sign. */
export function signChanges(planet, start, end, step) {
  return scan(planet, start, end, (jd) => signAt(planet, jd), step).map((c) => ({
    ...c,
    planet,
    type: 'ingress',
    backward: planet !== 'rahu' && planet !== 'ketu' && (c.from + 11) % 12 === c.to,
  }));
}
/** Moments when Mercury, Venus, Mars, Jupiter or Saturn turn retrograde or direct. */
export function stations(planet, start, end) {
  if (['sun', 'moon', 'rahu', 'ketu'].includes(planet)) return [];
  return scan(planet, start, end, (jd) => isRetrograde(planet, jd)).map((s) => ({
    at: s.at,
    planet,
    type: s.to ? 'retrograde' : 'direct',
    rashi: signAt(planet, julianDayFromDate(s.at)),
  }));
}
const day = 86400000;
const reach = { sun: 40, moon: 4, mars: 260, mercury: 90, jupiter: 450, venus: 160, saturn: 1200, rahu: 620, ketu: 620 };
/** The stay in the current sign: when it began and when the planet next leaves. */
export function currentStay(planet, date = new Date()) {
  const span = reach[planet] * day;
  const past = signChanges(planet, new Date(+date - span), date);
  const ahead = signChanges(planet, date, new Date(+date + span));
  return {
    ...planetAt(planet, date),
    since: past.at(-1)?.at ?? null,
    until: ahead[0]?.at ?? null,
    next: ahead[0]?.to ?? null,
  };
}
/** Indian civil-year boundaries. */
export const yearRange = (year) => [
  new Date(`${year}-01-01T00:00:00+05:30`),
  new Date(`${year + 1}-01-01T00:00:00+05:30`),
];
export function yearEvents(year, list = planets.filter((p) => p !== 'moon')) {
  const [start, end] = yearRange(year);
  return list
    .flatMap((p) => [...signChanges(p, start, end), ...stations(p, start, end)])
    .sort((a, b) => a.at - b.at);
}
/** House of a sign counted inclusively from a reference sign, 1 to 12. */
export const houseFrom = (reference, rashi) => ((rashi - reference + 12) % 12) + 1;
