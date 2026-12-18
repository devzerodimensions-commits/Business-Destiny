import test from 'node:test';
import assert from 'node:assert/strict';
import { bestTimes, goodChandrabalam, panchangDay, tara } from '../lib/panchang-details.mjs';

// Published timings for Ahmedabad, 18–24 December 2026 (Drik Panchang),
// local time. Our timings must agree within one minute.
const reference = {
  18: {
    sun: ['07:14', '17:58'], moon: ['13:12', '01:57'],
    good: { brahma: '05:28-06:21', pratah: '05:55-07:14', abhijit: '12:15-12:58', vijaya: '14:23-15:06', godhuli: '17:55-18:22', sayahna: '17:58-19:18', amritKalam: '11:14-12:52', nishita: '00:10-01:03' },
    bad: { rahu: '11:16-12:36', yamaganda: '15:17-16:38', gulika: '08:35-09:55', durMuhurtam: '09:23-10:06,12:58-13:41', varjyam: '04:04-05:39', gandaMoola: '16:10-07:15', panchaka: '07:14-07:15' },
    yogas: { sarvarthaSiddhi: '16:10-07:15', amritSiddhi: '16:10-07:15', raviYoga: '16:10-07:15' },
    lagna: ['07:09', '09:14', '11:01', '12:34', '14:05', '15:45', '17:43', '19:56', '22:12', '00:24', '02:35', '04:49', '07:05'],
  },
  19: {
    sun: ['07:15', '17:58'], moon: ['13:48', '02:56'],
    good: { brahma: '05:29-06:22', abhijit: '12:15-12:58', vijaya: '14:24-15:07', godhuli: '17:56-18:23', amritKalam: '13:35-15:10', nishita: '00:10-01:04' },
    bad: { rahu: '09:56-11:16', yamaganda: '13:57-15:18', gulika: '07:15-08:35', durMuhurtam: '07:15-08:41' },
    yogas: { raviYoga: '07:15-07:16' },
  },
  20: {
    sun: ['07:16', '17:59'], moon: ['14:28', '04:00'],
    good: { abhijit: '12:16-12:59', vijaya: '14:24-15:07', amritKalam: '08:02-09:34' },
    bad: { rahu: '16:38-17:59', yamaganda: '12:37-13:58', gulika: '15:18-16:38', durMuhurtam: '16:33-17:16', varjyam: '11:06-12:38,23:48-01:17', bhadra: '09:17-20:14' },
    yogas: { sarvarthaSiddhi: '07:16-14:55', raviYoga: '07:16-14:55' },
  },
  21: {
    sun: ['07:16', '17:59'], moon: ['15:16', '05:09'],
    good: { amritKalam: '08:42-10:11' },
    bad: { rahu: '08:36-09:57', yamaganda: '11:17-12:38', gulika: '13:58-15:19', durMuhurtam: '12:59-13:42,15:08-15:51', varjyam: '23:57-01:23' },
    yogas: {},
  },
  22: {
    sun: ['07:17', '18:00'], moon: ['16:12', '06:19'],
    good: { amritKalam: '08:35-10:02,05:07-06:31' },
    bad: { rahu: '15:19-16:39', yamaganda: '09:57-11:18', gulika: '12:38-13:59', durMuhurtam: '09:25-10:08,23:19-00:12', varjyam: '00:52-02:17' },
    yogas: { sarvarthaSiddhi: '07:17-10:45', raviYoga: '10:45-07:17' },
  },
  23: {
    sun: ['07:17', '18:00'], moon: ['17:16', null],
    good: { abhijit: null, vijaya: '14:26-15:09', amritKalam: '21:12-22:36' },
    bad: { rahu: '12:39-13:59', yamaganda: '08:37-09:58', gulika: '11:18-12:39', durMuhurtam: '12:17-13:00', varjyam: '12:49-14:13', bhadra: '10:47-20:53' },
    yogas: { sarvarthaSiddhi: '07:17-04:53', raviYoga: '07:17-07:56' },
  },
  24: {
    sun: ['07:18', '18:01'], moon: ['18:26', '07:26'],
    good: { abhijit: '12:18-13:01', amritKalam: '17:04-18:28' },
    bad: { rahu: '14:00-15:20', yamaganda: '07:18-08:38', gulika: '09:58-11:19', durMuhurtam: '10:52-11:35,15:09-15:52', varjyam: '12:12-13:35' },
    yogas: { sarvarthaSiddhi: '01:47-07:18' },
  },
};

const hm = (d) =>
  d &&
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }).format(
    new Date(Math.round(d.getTime() / 60000) * 60000),
  );
const minutes = (s) => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};
const near = (actual, expected, what) => {
  const diff = Math.abs(minutes(actual) - minutes(expected));
  assert.ok(Math.min(diff, 1440 - diff) <= 1, `${what}: ${actual} instead of ${expected}`);
};
const windows = (list, key) => list.filter((w) => w.key === key).map((w) => `${hm(w.start)}-${hm(w.end)}`);
const compare = (list, expected, what) => {
  for (const [key, value] of Object.entries(expected)) {
    const got = windows(list, key);
    if (value === null) {
      assert.equal(got.length, 0, `${what} ${key} should be absent`);
      continue;
    }
    const want = value.split(',');
    assert.equal(got.length, want.length, `${what} ${key}: ${got} instead of ${want}`);
    want.forEach((w, i) => {
      const [a, b] = w.split('-');
      const [c, d] = got[i].split('-');
      near(c, a, `${what} ${key} start`);
      near(d, b, `${what} ${key} end`);
    });
  }
};

for (const [day, r] of Object.entries(reference))
  test(`Panchang timings match the published Panchang for Ahmedabad, ${day} Dec 2026`, () => {
    const d = panchangDay(`2026-12-${day}`, 'ahmedabad');
    near(hm(d.sunrise), r.sun[0], 'sunrise');
    near(hm(d.sunset), r.sun[1], 'sunset');
    near(hm(d.moonrise), r.moon[0], 'moonrise');
    if (r.moon[1]) near(hm(d.moonset), r.moon[1], 'moonset');
    else assert.equal(d.moonset, null, 'no moonset');
    compare(d.good, r.good, `${day} Dec`);
    compare(d.bad, r.bad, `${day} Dec`);
    compare(d.yogas, r.yogas, `${day} Dec`);
    if (r.lagna) r.lagna.forEach((t, i) => near(hm(d.lagna[i].start), t, `lagna ${i}`));
  });

test('Choghadiya, Hora and calendar for Friday 18 Dec 2026', () => {
  const d = panchangDay('2026-12-18', 'ahmedabad');
  assert.deepEqual(
    d.choghadiya.map((c) => c.name),
    ['Chal', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg', 'Chal', 'Rog', 'Kaal', 'Labh', 'Udveg', 'Shubh', 'Amrit', 'Chal', 'Rog'],
  );
  near(hm(d.choghadiya[4].start), '12:36', 'Shubh starts');
  assert.equal(d.hora[0].lord, 'Venus');
  assert.equal(d.hora[1].lord, 'Mercury');
  assert.equal(d.hora[12].lord, 'Mars');
  assert.equal(d.calendar.amanta, 'Margashirsha');
  assert.equal(d.calendar.vikram, 2083);
  assert.equal(d.calendar.shaka, 1948);
  assert.equal(d.calendar.gujarati, 2083);
  assert.equal(d.calendar.ritu[0], 'Hemant');
  assert.equal(d.calendar.ayana, 'Dakshinayana');
  assert.equal(d.dishaShool, 'West');
  assert.deepEqual(goodChandrabalam(11), [1, 2, 5, 6, 9, 11]);
  assert.equal(tara(0, 25).good, true);
  assert.equal(tara(1, 25).good, false);
  assert.ok(bestTimes(d).length > 0);
  const krishna = panchangDay('2026-12-24', 'ahmedabad').calendar;
  assert.equal(krishna.amanta, 'Margashirsha');
  assert.equal(krishna.purnimanta, 'Pausha');
});

test('Hindu years change at Chaitra and at Kartika', () => {
  const june = panchangDay('2026-06-10', 'ahmedabad', { light: true }).calendar;
  assert.equal(june.vikram, 2083);
  assert.equal(june.gujarati, 2082);
  const january = panchangDay('2027-01-20', 'ahmedabad', { light: true }).calendar;
  assert.equal(january.vikram, 2083);
  assert.equal(january.gujarati, 2083);
});
