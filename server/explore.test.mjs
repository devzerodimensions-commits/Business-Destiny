import test from 'node:test';
import assert from 'node:assert/strict';
import { calculators, isManglik } from '../lib/calculators.mjs';
import { calculatorMenu, horoscopeMenu, menuTitle, transitMenu } from '../lib/site-menus.mjs';
import { currentStay, planets, signChanges, stations, yearEvents } from '../lib/gochar.mjs';
import { areaYear, defaultPeriod, horoscope, periodChoices, periodRange, weekOf } from '../lib/horoscope.mjs';
import { areas } from '../lib/horoscope-texts.mjs';
import { chineseYearOf, lunarNewYear } from '../lib/yearly-traditions.mjs';
import { effects } from '../lib/transit-texts.mjs';
import { flames, kuaNumber, nameTotal, destinyNumber } from '../lib/numerology.mjs';
import { indiaDate, rashis } from '../lib/vedic-astrology.mjs';

const ist = (d) => indiaDate(d);
const details = {
  name: 'Asha Patel', partner: 'Ravi Shah', date: '1990-06-15', time: '10:30', place: 'ahmedabad',
  year: '2027', month: '2027-02', gender: 'female', child: '', vehicle: '4521', letter: '', rashi: '', religion: '',
  boy_date: '1990-06-15', boy_time: '10:30', boy_place: 'ahmedabad',
  girl_date: '1993-02-02', girl_time: '18:05', girl_place: 'mumbai',
};
const run = (slug, changes = {}) => calculators.find((c) => c.slug === slug).run({ ...details, ...changes });

test('Every menu entry has a working calculator that returns a complete result', () => {
  assert.equal(calculatorMenu.length, 26);
  assert.equal(new Set(calculatorMenu.map((c) => c.slug)).size, 26);
  for (const c of calculators) {
    assert.ok(c.fields?.length && c.about && c.run, c.slug);
    const result = run(c.slug);
    assert.ok(result.label && result.headline && result.summary && Array.isArray(result.blocks), c.slug);
    assert.doesNotMatch(JSON.stringify(result), /undefined|NaN|\[object/, c.slug);
  }
});
test('Calculators hold together across birth dates, signs and places', () => {
  for (let i = 0; i < 60; i++) {
    const date = new Date(Date.UTC(1940, 0, 1) + i * 511 * 86400000).toISOString().slice(0, 10);
    const time = `${String((i * 7) % 24).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`;
    for (const c of calculators) {
      if (c.slug === 'sade-sati' && i % 6) continue;
      const result = c.run({ ...details, date, time, boy_date: date, boy_time: time });
      assert.doesNotMatch(JSON.stringify(result), /undefined|NaN|\[object/, c.slug + ' ' + date);
    }
  }
});
test('Invalid calculator input gives a clear message', () => {
  assert.throws(() => run('kundli', { date: '2199-01-01' }));
  assert.throws(() => run('kundli', { time: '25:00' }));
  assert.throws(() => run('name-number', { name: '123' }), /English letters/);
  assert.throws(() => run('lucky-vehicle-number', { vehicle: '0000' }), /1 to 4 digits/);
  assert.throws(() => run('personal-year', { year: '99' }), /1900 to 2100/);
  assert.throws(() => run('lucky-dates', { month: '2027-13' }), /month/);
});
test('Numerology follows the published method', () => {
  assert.equal(destinyNumber('1990-06-15'), 4);
  assert.equal(nameTotal('José'), nameTotal('Jose'));
  assert.equal(kuaNumber('1990-06-15', 'male'), 1);
  assert.equal(kuaNumber('1990-06-15', 'female'), 8);
  assert.equal(flames('Asha', 'Asha').identical, true);
});
test('Transit dates match the published 2026 and 2027 sidereal calendar', () => {
  const dates = (planet, year) =>
    yearEvents(year, [planet]).filter((e) => e.type === 'ingress').map((e) => [ist(e.at), rashis[e.to]]);
  assert.deepEqual(dates('jupiter', 2026), [['2026-06-02', 'Cancer'], ['2026-10-31', 'Leo']]);
  assert.deepEqual(dates('saturn', 2027), [['2027-06-03', 'Aries'], ['2027-10-20', 'Pisces']]);
  assert.equal(dates('sun', 2026).length, 12);
  assert.deepEqual(dates('sun', 2026)[0], ['2026-01-14', 'Capricorn']);
  assert.deepEqual(stations('sun', new Date('2026-01-01'), new Date('2027-01-01')), []);
});
test('A current stay begins and ends exactly where the planet changes sign', () => {
  const now = new Date('2026-12-17T06:00:00Z');
  for (const planet of planets) {
    const stay = currentStay(planet, now);
    assert.ok(stay.since < now && stay.until > now, planet);
    const changes = signChanges(planet, new Date(+stay.since - 60000), new Date(+stay.until + 60000));
    assert.equal(changes[0].to, stay.rashi, planet);
    assert.equal(changes.at(-1).from, stay.rashi, planet);
  }
});
test('Every sign has a reading for every period, with twelve effects per planet', () => {
  for (const planet of planets) assert.equal(effects[planet].filter(Boolean).length, 12, planet);
  for (let sign = 0; sign < 12; sign++)
    for (const slug of ['daily', 'weekly', 'monthly', 'half-yearly', 'yearly', 'love', 'sun-sign', 'lal-kitab']) {
      const sections = horoscope(slug, sign, defaultPeriod(slug, '2026-12-17'));
      assert.ok(sections.length >= 4, slug);
      assert.equal(new Set(sections.map((s) => s.title)).size, sections.length);
      for (const s of sections) {
        assert.ok(s.paragraphs?.length || s.items?.length || s.dates?.length, slug + ' ' + s.title);
        assert.doesNotMatch(JSON.stringify(s), /undefined|null|NaN/);
      }
    }
  for (const area of Object.values(areas)) assert.equal(area.houses.filter(Boolean).length, 12);
  for (const area of ['career', 'finance', 'health', 'education'])
    assert.ok(areaYear(area, 3, '2027-01-01').paragraphs.length);
  assert.deepEqual(
    horoscope('daily', 4, '2026-12-17').map((s) => s.title),
    ['Overview', 'Finances', 'Career', 'Health', 'Love Life', 'Remedy', 'Tip of the Day'],
  );
  assert.equal(periodRange('monthly', '2026-12-01')[1].toISOString(), '2026-12-31T18:30:00.000Z');
  assert.deepEqual(weekOf('2026-12-17'), ['2026-12-13', '2026-12-19']);
  assert.equal(periodChoices('daily', '2026-12-17')[2][0], '2026-12-18');
});
test('Lunar New Year uses the true new moon, including the near-midnight 2027 case', () => {
  for (const day of ['1985-02-20', '2000-02-05', '2026-02-17', '2027-02-06', '2028-01-26'])
    assert.equal(lunarNewYear(Number(day.slice(0, 4))), day);
  assert.equal(chineseYearOf('1990-01-26'), 1989);
  assert.equal(chineseYearOf('1990-01-27'), 1990);
});
test('Every menu page has its own title', () => {
  const paths = [
    ...transitMenu.map((p) => '/transit/' + p.slug),
    ...horoscopeMenu.map((h) => '/horoscope/' + h.slug),
    ...calculatorMenu.map((c) => '/calculators/' + c.slug),
  ];
  assert.equal(new Set(paths.map(menuTitle)).size, paths.length);
  assert.equal(menuTitle('/horoscope/daily/aries'), 'Aries Daily Horoscope');
  assert.equal(typeof isManglik, 'function');
});

test('Every calculator page has its own explanation, questions and picture', async () => {
  const { calculatorTexts } = await import('../lib/calculator-texts.mjs');
  const { calculatorMenu } = await import('../lib/site-menus.mjs');
  const { existsSync } = await import('node:fs');
  assert.deepEqual(Object.keys(calculatorTexts).sort(), calculatorMenu.map((c) => c.slug).sort());
  for (const [slug, t] of Object.entries(calculatorTexts)) {
    for (const key of ['hook', 'line', 'cta', 'what', 'how']) assert.ok(t[key], slug + ' ' + key);
    assert.equal(t.uses.length, 4, slug);
    assert.ok(t.faqs.length >= 2, slug);
    const file = slug === 'favourable-alphabets-numbers' ? 'letters' : slug;
    assert.ok(existsSync(new URL(`../public/media/calc/${file}.webp`, import.meta.url)), slug);
  }
});
