'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Moon,
  MoonStar,
  Sun,
  Sunrise,
  Sunset,
  XCircle,
} from 'lucide-react';
import { CityOptions } from './city-options';
import { savedLanguage } from './language-switcher';
import {
  cities,
  getCity,
  karanas,
  nakshatras,
  rashiSanskrit,
  rashis,
  tithiName,
  weekdays,
  yogas,
} from '@/lib/vedic-astrology.mjs';
import {
  bestTimes,
  choghadiyaInfo,
  findMuhurats,
  goodChandrabalam,
  horaInfo,
  panchangDay,
  steadySigns,
  tara,
} from '@/lib/panchang-details.mjs';

// ---- Types for the calculation results ---------------------------------

type Window = { start: Date; end: Date };
type Keyed = Window & { key: string };
type Indexed = Window & { index: number };
type Span = { index: number; name?: string; paksha?: string; startsAt: Date | null; endsAt: Date };
interface Day {
  polar: boolean;
  city: { name: string; timezone: string };
  p: {
    vaar: { index: number };
    tithi: Span[];
    nakshatra: Span[];
    yoga: Span[];
    karana: (Span & { name: string })[];
  };
  sunrise: Date;
  sunset: Date;
  nextSunrise: Date;
  moonrise: Date | null;
  moonset: Date | null;
  dayLength: number;
  nightLength: number;
  madhyahna: Date;
  lagna: Indexed[];
  good: Keyed[];
  bad: Keyed[];
  yogas: Keyed[];
  choghadiya: (Window & { part: string; name: keyof typeof choghadiyaInfo })[];
  hora: (Window & { part: string; lord: keyof typeof horaInfo })[];
  moonSigns: Indexed[];
  sunSigns: Indexed[];
  nakshatras: Indexed[];
  padas: Indexed[];
  sunNakshatras: Indexed[];
  sunPadas: Indexed[];
  calendar: {
    amanta: string;
    purnimanta: string;
    adhik: boolean;
    vikram: number;
    shaka: number;
    gujarati: number;
    ritu: [string, string];
    ayana: string;
    kharmas: boolean;
  };
  dishaShool: string;
  weekday: number;
}
type Best = Window & { names: string[] };
type MuhuratWindow = Window & { nakshatras: number[]; tithis: number[]; steady?: (Window & { sign: number })[] };
interface MuhuratResult {
  days: { date: string; weekday: number; windows: MuhuratWindow[]; yogas: Keyed[]; month: string; paksha: string }[];
  blocked: { kharmas: number; chaturmas: number; combust: number; adhik: number };
}

// ---- Plain-language meanings (written for clients, not copied from any source) ----

export const timingText: Record<string, { name: string; text: string }> = {
  brahma: { name: 'Brahma Muhurta', text: 'Calm early-morning time before sunrise. Best for prayer, meditation and study.' },
  pratah: { name: 'Pratah Sandhya', text: 'Dawn twilight. The time for morning prayer.' },
  abhijit: { name: 'Abhijit Muhurta', text: 'The strong midday period. Good for starting important work on almost any day.' },
  vijaya: { name: 'Vijaya Muhurta', text: 'The “victory” time. Good for interviews, journeys and tasks you want to win.' },
  godhuli: { name: 'Godhuli Muhurta', text: 'Around sunset. Traditionally used for weddings and family functions.' },
  sayahna: { name: 'Sayahna Sandhya', text: 'Evening twilight. Time for evening prayer and lighting the lamp.' },
  amritKalam: { name: 'Amrit Kalam', text: 'A “nectar” period linked to the day’s Nakshatra. Good for any auspicious work.' },
  nishita: { name: 'Nishita Muhurta', text: 'The midnight period, used for night worship such as on Shivratri.' },
  sarvarthaSiddhi: { name: 'Sarvartha Siddhi Yoga', text: 'The weekday and Nakshatra combine well. Work started now is believed to succeed.' },
  amritSiddhi: { name: 'Amrit Siddhi Yoga', text: 'A very favourable weekday and Nakshatra pair. Good for important starts.' },
  raviYoga: { name: 'Ravi Yoga', text: 'The Sun’s strength removes many faults of the day. Good for most work.' },
  guruPushya: { name: 'Guru Pushya Yoga', text: 'Thursday with Pushya. Excellent for buying gold or property and starting a business.' },
  raviPushya: { name: 'Ravi Pushya Yoga', text: 'Sunday with Pushya. Good for purchases and new beginnings.' },
  dwipushkar: { name: 'Dwipushkar Yoga', text: 'What is done now is believed to happen twice. Good for buying; avoid selling or lending.' },
  tripushkar: { name: 'Tripushkar Yoga', text: 'What is done now is believed to happen three times. Good for buying; avoid losses.' },
  rahu: { name: 'Rahu Kaal', text: 'Ruled by Rahu. Do not start new work, deals or journeys now.' },
  yamaganda: { name: 'Yamaganda', text: 'An unfavourable period. Avoid new beginnings.' },
  gulika: { name: 'Gulika Kaal', text: 'Work done now tends to repeat. Avoid important starts and unpleasant tasks.' },
  durMuhurtam: { name: 'Dur Muhurtam', text: 'A short unfavourable period. Avoid ceremonies and new beginnings.' },
  varjyam: { name: 'Varjyam', text: 'A period to leave out, linked to the Nakshatra. Avoid auspicious work.' },
  bhadra: { name: 'Bhadra', text: 'The Vishti Karana. Avoid auspicious work, purchases and travel.' },
  gandaMoola: { name: 'Ganda Moola', text: 'The Moon at a junction Nakshatra. Avoid major starts; a child born now is given a small shanti puja.' },
  panchaka: { name: 'Panchaka', text: 'The Moon in Kumbha or Meena. Avoid roof work, buying wood and travel to the south.' },
};
const tithiGroups = [
  ['Nanda', 'joy', 'good for celebrations, art and family events'],
  ['Bhadra', 'well-being', 'good for business, buying and steady work'],
  ['Jaya', 'victory', 'good for courage, competition and legal matters'],
  ['Rikta', 'empty', 'avoid new starts and purchases'],
  ['Purna', 'complete', 'good for all auspicious work'],
];
const nakshatraNature: [string, string][] = [
  ['Kshipra (quick)', 'good for trade, travel, medicine and learning'],
  ['Ugra (fierce)', 'good for bold or tough tasks; avoid gentle beginnings'],
  ['Mishra (mixed)', 'good for routine and daily work'],
  ['Dhruva (fixed)', 'good for lasting things: buying property, laying foundations, planting'],
  ['Mridu (soft)', 'good for pleasant starts: friendship, arts, new clothes, ceremonies'],
  ['Tikshna (sharp)', 'good for cutting, ending or difficult tasks; avoid auspicious starts'],
  ['Chara (movable)', 'good for travel, vehicles and changes'],
];
const NAKSHATRA_NATURE = [0, 1, 2, 3, 4, 5, 6, 0, 5, 1, 1, 3, 0, 4, 6, 2, 4, 5, 5, 1, 3, 6, 6, 6, 1, 3, 4];
const HARD_YOGAS = [0, 5, 8, 9, 12, 14, 16, 18, 26];
const weekdayLords = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const directionText: Record<string, string> = {
  East: 'Avoid starting a journey towards the East today, unless it cannot be postponed.',
  West: 'Avoid starting a journey towards the West today, unless it cannot be postponed.',
  North: 'Avoid starting a journey towards the North today, unless it cannot be postponed.',
  South: 'Avoid starting a journey towards the South today, unless it cannot be postponed.',
};
const tithiIn = (index: number) => {
  const n = index % 15;
  return n === 14 || index === 29 ? 4 : n % 5;
};
const ASK_LINK = '/?service=' + encodeURIComponent('Right timing for major business decisions') + '#contact';
const rashiLabel = (i: number) => `${rashiSanskrit[i]} (${rashis[i]})`;
/** A word in brackets that only helps English readers; hidden once the page is translated. */
const Alt = ({ children }: { children: ReactNode }) => <span className="pd-alt"> ({children})</span>;
const Rashi = ({ i }: { i: number }) => (
  <>
    <span>{rashiSanskrit[i]}</span>
    <Alt>{rashis[i]}</Alt>
  </>
);

// ---- Time formatting ----------------------------------------------------

function useClock(timezone: string, date: string) {
  return useMemo(() => {
    const time = new Intl.DateTimeFormat('en-IN', { timeZone: timezone, hour: 'numeric', minute: '2-digit', hour12: true });
    const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' });
    const short = new Intl.DateTimeFormat('en-IN', { timeZone: timezone, day: 'numeric', month: 'short' });
    const clock = (d: Date) => time.format(new Date(Math.round(d.getTime() / 60000) * 60000)).toUpperCase();
    const at = (d: Date | null | undefined) => {
      if (!d) return '—';
      return dayKey.format(d) === date ? clock(d) : `${clock(d)}, ${short.format(d)}`;
    };
    const range = (w: Window) =>
      dayKey.format(w.start) === dayKey.format(w.end) && dayKey.format(w.start) !== date
        ? `${clock(w.start)} – ${at(w.end)}`
        : `${at(w.start)} – ${at(w.end)}`;
    return { at, range };
  }, [timezone, date]);
}
const duration = (ms: number) => {
  const m = Math.round(ms / 60000);
  return `${Math.floor(m / 60)} h ${m % 60} min`;
};
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  return now;
}
const within = (w: Window, t: Date) => w.start <= t && t < w.end;

// ---- Small pieces -------------------------------------------------------

function Quality({ q }: { q: string }) {
  const label = q === 'best' ? 'Best' : q === 'good' ? 'Good' : q === 'neutral' ? 'Okay' : 'Avoid';
  return <span className={'pd-chip pd-' + q}>{label}</span>;
}
function Section({ id, title, intro, children }: { id: string; title: ReactNode; intro?: string; children: ReactNode }) {
  return (
    <section className="pd-section" id={id}>
      <h2>{title}</h2>
      {intro && <p className="pd-intro">{intro}</p>}
      {children}
    </section>
  );
}
function jump(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---- The daily Panchang -------------------------------------------------

export function PanchangDetails({ date, city }: { date: string; city: string }) {
  const result = useMemo(() => {
    try {
      return { d: panchangDay(date, city) as unknown as Day, error: '' };
    } catch (e) {
      return { d: null, error: (e as Error).message };
    }
  }, [date, city]);
  const d = result.d;
  const tz = d ? d.city.timezone : 'Asia/Kolkata';
  const { at, range } = useClock(tz, date);
  const now = useNow();
  const [mySign, setMySign] = useState(-1);
  const [translated, setTranslated] = useState(false);
  const [myStar, setMyStar] = useState(-1);
  useEffect(() => {
    const s = Number(localStorage.getItem('bd-moon-sign') ?? -1);
    const n = Number(localStorage.getItem('bd-birth-star') ?? -1);
    if (s >= 0 && s < 12) setMySign(s);
    if (n >= 0 && n < 27) setMyStar(n);
    setTranslated(savedLanguage() !== 'en');
  }, []);
  if (result.error) return <p className="error" role="alert">{result.error}</p>;
  if (!d) return null;
  if (d.polar)
    return <p className="gu-note">The Sun does not rise or set at this place on this date, so a Panchang cannot be drawn.</p>;

  const p = d.p;
  const live = d.sunrise <= now && now < d.nextSunrise;
  const best = bestTimes(d as never) as unknown as Best[];
  const avoidKeys = ['rahu', 'yamaganda', 'gulika', 'durMuhurtam', 'varjyam', 'bhadra'];
  const avoid = d.bad.filter((b) => avoidKeys.includes(b.key));
  const goodList = [...d.good, ...d.yogas].sort((a, b) => +a.start - +b.start);
  const badList = [...d.bad].sort((a, b) => +a.start - +b.start);
  const nowChog = d.choghadiya.find((c) => within(c, now));
  const nowHora = d.hora.find((h) => within(h, now));
  const nowBad = avoid.filter((b) => within(b, now));
  const nextBest = best.find((b) => b.end > now);
  const isWednesday = d.weekday === 3;
  const span = (w: Window) =>
    w.start <= d.sunrise && w.end >= d.nextSunrise
      ? 'Whole day'
      : w.start <= d.sunrise
        ? `Sunrise – ${at(w.end)}`
        : w.end >= d.nextSunrise
          ? `${at(w.start)} – next sunrise`
          : range(w);
  const moonAtSunrise = d.moonSigns[0]?.index ?? 0;

  // Special days from the tithi and the Sun.
  const special: { name: string; when: string; text: string }[] = [];
  for (const t of p.tithi) {
    const w = { start: t.startsAt ?? d.sunrise, end: t.endsAt };
    const when = t.startsAt ? `from ${at(t.startsAt)}` : `until ${at(t.endsAt)}`;
    if (t.index === 10 || t.index === 25)
      special.push({ name: 'Ekadashi', when, text: 'The 11th lunar day. Many people fast and worship Lord Vishnu.' });
    if (t.index === 14) special.push({ name: 'Purnima (Full Moon)', when, text: 'Full Moon day. Good for puja, charity and Satyanarayan Katha.' });
    if (t.index === 29) special.push({ name: 'Amavasya (New Moon)', when, text: 'New Moon day. Used for remembering ancestors; new starts are avoided.' });
    if (t.index === 3) special.push({ name: 'Vinayaka Chaturthi', when, text: 'Shukla Chaturthi, a day for worship of Lord Ganesha.' });
    if (t.index === 18) special.push({ name: 'Sankashti Chaturthi', when, text: 'Krishna Chaturthi. Ganesha fast, broken after moonrise.' });
    if ((t.index === 12 || t.index === 27) && within(w, d.sunset))
      special.push({ name: 'Pradosh', when: 'at sunset', text: 'Trayodashi at sunset. Evening worship of Lord Shiva.' });
  }
  if (d.sunSigns.length > 1)
    special.push({
      name: `${rashiSanskrit[d.sunSigns[1].index]} Sankranti`,
      when: `at ${at(d.sunSigns[1].start)}`,
      text: `The Sun enters ${rashiLabel(d.sunSigns[1].index)}. A day for charity and holy baths.`,
    });

  const nav = [
    ['pd-glance', 'At a glance'],
    ['pd-limbs', 'Five limbs'],
    ['pd-good', 'Good times'],
    ['pd-bad', 'Times to avoid'],
    ['pd-choghadiya', 'Choghadiya'],
    ['pd-hora', 'Hora'],
    ['pd-lagna', 'Lagna'],
    ['pd-sky', 'Sun & Moon'],
    ['pd-calendar', 'Hindu calendar'],
    ['pd-personal', 'Is today good for me?'],
  ];

  return (
    <div className="pd">
      <div className="gu-day-heading">
        <div>
          <span className="eyebrow">
            {d.city.name} · {tz === 'Asia/Kolkata' ? 'Indian Standard Time' : 'Local time'}
          </span>
          <h2>
            {new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
              new Date(date + 'T12:00:00Z'),
            )}
          </h2>
          <p>
            {p.tithi[0].paksha === 'shukla' ? 'Shukla Paksha (Moon growing)' : 'Krishna Paksha (Moon shrinking)'} ·{' '}
            {d.calendar.amanta} month · Vikram Samvat {d.calendar.vikram}
          </p>
        </div>
        <div className="gu-sun-times pd-sky-times">
          <div><Sunrise /><span>Sunrise<strong>{at(d.sunrise)}</strong></span></div>
          <div><Sunset /><span>Sunset<strong>{at(d.sunset)}</strong></span></div>
          <div><Moon /><span>Moonrise<strong>{d.moonrise ? at(d.moonrise) : 'None'}</strong></span></div>
          <div><MoonStar /><span>Moonset<strong>{d.moonset ? at(d.moonset) : 'None'}</strong></span></div>
        </div>
      </div>

      <nav className="pd-nav" aria-label="Sections of the Panchang">
        {nav.map(([id, label]) => (
          <a key={id} href={'#' + id} onClick={(e) => { e.preventDefault(); jump(id); }}>
            {label}
          </a>
        ))}
      </nav>

      <section className="pd-glance" id="pd-glance">
        {live && (
          <div className="pd-now" aria-live="polite">
            <Clock size={22} />
            <div>
              <strong>Right now</strong>
              <p>
                {nowChog && (
                  <>
                    {nowChog.name} Choghadiya ({choghadiyaInfo[nowChog.name].quality === 'bad' ? 'not good' : 'good'}) ·{' '}
                  </>
                )}
                {nowHora && <>{nowHora.lord} Hora · </>}
                {nowBad.length
                  ? `${nowBad.map((b) => timingText[b.key].name).join(', ')} is on: avoid new starts until ${at(nowBad.map((b) => b.end).sort((a, b) => +b - +a)[0])}.`
                  : nextBest
                    ? within(nextBest, now)
                      ? `A good time to begin work: until ${at(nextBest.end)}.`
                      : `Next good time to begin work: ${range(nextBest)}.`
                    : 'No more good daytime periods today.'}
              </p>
            </div>
          </div>
        )}
        <div className="pd-glance-grid">
          <div className="pd-card pd-card-good">
            <h3><CheckCircle2 size={22} /> Good times to start new work</h3>
            <p className="pd-small">Good daytime Choghadiya and Abhijit Muhurta, with the periods to avoid already taken out.</p>
            {best.length ? (
              <ul>
                {best.map((b, i) => (
                  <li key={i}>
                    <strong>{range(b)}</strong>
                    <span>
                      {[
                        b.names.filter((n) => n !== 'Abhijit').join(' · ') + (b.names.some((n) => n !== 'Abhijit') ? ' Choghadiya' : ''),
                        b.names.includes('Abhijit') ? 'Abhijit Muhurta' : '',
                      ].filter(Boolean).join(' + ')}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No clear good time in the daytime today. If work cannot wait, use Abhijit Muhurta.</p>
            )}
            {d.yogas.length > 0 && (
              <div className="pd-yogas">
                {d.yogas.map((y, i) => (
                  <p key={i}><span className="pd-chip pd-best">{timingText[y.key].name}</span> {span(y)}</p>
                ))}
              </div>
            )}
          </div>
          <div className="pd-card pd-card-bad">
            <h3><XCircle size={22} /> Avoid starting anything new</h3>
            <ul>
              {avoid.sort((a, b) => +a.start - +b.start).map((b, i) => (
                <li key={i}>
                  <strong>{span(b)}</strong>
                  <span>{timingText[b.key].name}</span>
                </li>
              ))}
            </ul>
            <p className="pd-small">
              Do not travel towards the <strong>{d.dishaShool}</strong> today (Disha Shool).
              {d.calendar.kharmas && ' Kharmas is on: weddings, griha pravesh and business openings are usually postponed.'}
            </p>
          </div>
        </div>
        {special.length > 0 && (
          <div className="pd-special">
            {special.map((s, i) => (
              <p key={i}><strong>{s.name}</strong> <em>{s.when}</em> — {s.text}</p>
            ))}
          </div>
        )}
      </section>

      <Section
        id="pd-limbs"
        title="The five limbs of the day"
        intro="“Panchang” means five limbs. Together they tell the nature of the day. Each changes at its own time, so the time it ends is shown."
      >
        <div className="pd-limbs">
          <div className="gu-anga">
            <span>Tithi · lunar day</span>
            <h3>{tithiName(p.tithi[0].index)}</h3>
            <p className="pd-what">
              {tithiGroups[tithiIn(p.tithi[0].index)][0]} tithi ({tithiGroups[tithiIn(p.tithi[0].index)][1]}): {tithiGroups[tithiIn(p.tithi[0].index)][2]}.
            </p>
            {p.tithi.map((s, i) => <p key={i}>{i > 0 && <><span>then</span> <span>{tithiName(s.index)}</span> · </>}<span>until {at(s.endsAt)}</span></p>)}
          </div>
          <div className="gu-anga">
            <span>Nakshatra · the Moon’s star</span>
            <h3>{nakshatras[p.nakshatra[0].index]}</h3>
            <p className="pd-what">
              {nakshatraNature[NAKSHATRA_NATURE[p.nakshatra[0].index]][0]} Nakshatra: {nakshatraNature[NAKSHATRA_NATURE[p.nakshatra[0].index]][1]}.
            </p>
            {p.nakshatra.map((s, i) => <p key={i}>{i > 0 && <><span>then</span> <span>{nakshatras[s.index]}</span> · </>}<span>until {at(s.endsAt)}</span></p>)}
          </div>
          <div className="gu-anga">
            <span>Yoga · Sun and Moon together</span>
            <h3>{yogas[p.yoga[0].index]}</h3>
            <p className="pd-what">
              {HARD_YOGAS.includes(p.yoga[0].index) ? 'A difficult yoga: avoid important starts while it lasts.' : 'A helpful yoga for the work of the day.'}
            </p>
            {p.yoga.map((s, i) => <p key={i}>{i > 0 && <><span>then</span> <span>{yogas[s.index]}</span> · </>}<span>until {at(s.endsAt)}</span></p>)}
          </div>
          <div className="gu-anga">
            <span>Karana · half of a tithi</span>
            <h3>{karanas[p.karana[0].name as keyof typeof karanas] || p.karana[0].name}</h3>
            <p className="pd-what">
              {p.karana.some((k) => k.name === 'Vishti') ? 'Vishti (Bhadra) comes today: avoid auspicious work during it.' : 'No Bhadra today.'}
            </p>
            {p.karana.map((s, i) => (
              <p key={i}>{i > 0 && <><span>then</span> <span>{karanas[s.name as keyof typeof karanas] || s.name}</span> · </>}<span>until {at(s.endsAt)}</span></p>
            ))}
          </div>
          <div className="gu-anga">
            <span>Vaar · day of the week</span>
            <h3>{weekdays[d.weekday]}</h3>
            <p className="pd-what">Ruled by {weekdayLords[d.weekday]}. The weekday lord also rules the first Hora after sunrise.</p>
            <p>until sunrise, {at(d.nextSunrise)}</p>
          </div>
        </div>
      </Section>

      <Section id="pd-good" title={<>Good times<Alt>Shubh Muhurat</Alt></>} intro="Use these times for prayer, purchases and new beginnings.">
        <div className="gu-table-scroll">
          <table className="pd-table">
            <thead><tr><th>Name</th><th>Time</th><th>What it means</th></tr></thead>
            <tbody>
              {goodList.map((g, i) => (
                <tr key={i}>
                  <th>{timingText[g.key].name}</th>
                  <td className="pd-time">{span(g)}</td>
                  <td>{timingText[g.key].text}</td>
                </tr>
              ))}
              {isWednesday && (
                <tr>
                  <th>Abhijit Muhurta</th>
                  <td className="pd-time">Not used today</td>
                  <td>By tradition, Abhijit Muhurta is not used on Wednesdays.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="pd-bad" title={<>Times to avoid<Alt>Ashubh Samay</Alt></>} intro="Do not start new work, sign deals or begin journeys in these periods. Routine work can go on.">
        <div className="gu-table-scroll">
          <table className="pd-table pd-table-bad">
            <thead><tr><th>Name</th><th>Time</th><th>What it means</th></tr></thead>
            <tbody>
              {badList.map((b, i) => (
                <tr key={i}>
                  <th>{timingText[b.key].name}</th>
                  <td className="pd-time">{span(b)}</td>
                  <td>{timingText[b.key].text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        id="pd-choghadiya"
        title="Choghadiya"
        intro="The day and the night are each cut into eight parts. Amrit, Shubh and Labh are good for starting work, Chal is fine for travel, and Kaal, Rog and Udveg are best avoided."
      >
        <div className="pd-two">
          {(['day', 'night'] as const).map((part) => (
            <div key={part}>
              <h3 className="pd-sub">{part === 'day' ? <><Sun size={18} /> Day</> : <><Moon size={18} /> Night</>}</h3>
              <ul className="pd-rows">
                {d.choghadiya.filter((c) => c.part === part).map((c, i) => (
                  <li key={i} className={live && within(c, now) ? 'pd-current' : ''}>
                    <span className="pd-name">{c.name}</span>
                    <span className="pd-time">{range(c)}</span>
                    <Quality q={choghadiyaInfo[c.name].quality} />
                    <small>{choghadiyaInfo[c.name].meaning}</small>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section
        id="pd-hora"
        title={<>Hora<Alt>planetary hours</Alt></>}
        intro="Each hour of the day belongs to a planet. Pick the Hora that matches your work: Jupiter for money and advice, Mercury for business and paperwork, Venus for buying luxuries."
      >
        <div className="pd-two">
          {(['day', 'night'] as const).map((part) => (
            <div key={part}>
              <h3 className="pd-sub">{part === 'day' ? <><Sun size={18} /> Day</> : <><Moon size={18} /> Night</>}</h3>
              <ul className="pd-rows">
                {d.hora.filter((h) => h.part === part).map((h, i) => (
                  <li key={i} className={live && within(h, now) ? 'pd-current' : ''}>
                    <span className="pd-name">{h.lord}</span>
                    <span className="pd-time">{range(h)}</span>
                    <Quality q={horaInfo[h.lord].quality} />
                    <small>{horaInfo[h.lord].meaning}</small>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section
        id="pd-lagna"
        title={<>Udaya Lagna<Alt>rising sign</Alt></>}
        intro="The rashi rising in the east changes about every two hours. Sthira (fixed) rashis are preferred for opening a shop, buying property or moving into a home, so that the result lasts."
      >
        <ul className="pd-rows pd-lagna">
          {d.lagna.map((l, i) => (
            <li key={i} className={live && within(l, now) ? 'pd-current' : ''}>
              <span className="pd-name"><Rashi i={l.index} /></span>
              <span className="pd-time">{range(l)}</span>
              {steadySigns.includes(l.index) ? <span className="pd-chip pd-good">Steady</span> : <span />}
              <small>
                {steadySigns.includes(l.index)
                  ? 'Sthira (fixed) rashi: good for business opening, property and long-term work.'
                  : [0, 3, 6, 9].includes(l.index)
                    ? 'Chara (movable) rashi: good for travel and quick tasks.'
                    : 'Dwiswabhava (dual) rashi: good for learning, agreements and mixed work.'}
              </small>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="pd-sky" title="Sun, Moon and stars">
        <dl className="pd-facts">
          <div><dt><span>Moon sign</span><Alt>Chandra Rashi</Alt></dt><dd>{d.moonSigns.map((s, i) => <span key={i}><Rashi i={s.index} />{i < d.moonSigns.length - 1 ? ` until ${at(s.end)}, then ` : ''}</span>)}</dd></div>
          <div><dt><span>Sun sign</span><Alt>Surya Rashi</Alt></dt><dd>{d.sunSigns.map((s, i) => <span key={i}><Rashi i={s.index} />{i < d.sunSigns.length - 1 ? ` until ${at(s.end)}, then ` : ''}</span>)}</dd></div>
          <div><dt>Nakshatra and pada</dt><dd>{d.padas.map((s, i) => <span key={i} className="pd-line pd-parts"><span>{nakshatras[Math.floor(s.index / 4)]}</span><span>Pada</span><span>{(s.index % 4) + 1}</span><span>· until {at(s.end)}</span></span>)}</dd></div>
          <div><dt>Sun’s Nakshatra</dt><dd>{d.sunPadas.map((s, i) => <span key={i} className="pd-line pd-parts"><span>{nakshatras[Math.floor(s.index / 4)]}</span><span>Pada</span><span>{(s.index % 4) + 1}</span>{i < d.sunPadas.length - 1 && <span>· until {at(s.end)}</span>}</span>)}</dd></div>
          <div><dt>Length of day<Alt>Dinamana</Alt></dt><dd>{duration(d.dayLength)}</dd></div>
          <div><dt>Length of night<Alt>Ratrimana</Alt></dt><dd>{duration(d.nightLength)}</dd></div>
          <div><dt>Midday<Alt>Madhyahna</Alt></dt><dd>{at(d.madhyahna)}</dd></div>
        </dl>
      </Section>

      <Section id="pd-calendar" title="Hindu calendar">
        <dl className="pd-facts">
          <div><dt>Vikram Samvat</dt><dd>{d.calendar.vikram}</dd></div>
          <div><dt>Gujarati Samvat</dt><dd>{d.calendar.gujarati}</dd></div>
          <div><dt>Shaka Samvat</dt><dd>{d.calendar.shaka}</dd></div>
          <div>
            <dt>Lunar month</dt>
            <dd>
              {d.calendar.adhik ? 'Adhik ' : ''}{d.calendar.amanta} (Amanta, used in Gujarat)
              {d.calendar.purnimanta !== d.calendar.amanta && <span className="pd-line">{d.calendar.purnimanta} (Purnimanta, used in North India)</span>}
            </dd>
          </div>
          <div><dt>Paksha</dt><dd>{p.tithi[0].paksha === 'shukla' ? 'Shukla (bright half)' : 'Krishna (dark half)'}</dd></div>
          <div><dt><span>Season</span><Alt>Ritu</Alt></dt><dd><span>{d.calendar.ritu[0]}</span><Alt>{d.calendar.ritu[1]}</Alt></dd></div>
          <div><dt>Ayana</dt><dd>{d.calendar.ayana === 'Uttarayana' ? 'Uttarayana (Sun moving north)' : 'Dakshinayana (Sun moving south)'}</dd></div>
          <div><dt>Disha Shool</dt><dd><span>{d.dishaShool}</span><span className="pd-line pd-small">{directionText[d.dishaShool]}</span></dd></div>
        </dl>
      </Section>

      <Section
        id="pd-personal"
        title="Is today good for me?"
        intro="Choose your Moon sign and birth Nakshatra (from your Kundali). We check Chandrabalam (the Moon’s support) and Tarabalam (the star’s support) for you. Your choice is saved on this device only."
      >
        <div className="pd-personal">
          <div className="gu-toolbar">
            <label>
              Your Moon sign<Alt>Rashi</Alt>
              <select value={mySign} onChange={(e) => { setMySign(+e.target.value); localStorage.setItem('bd-moon-sign', e.target.value); }}>
                <option value={-1}>Choose…</option>
                {rashiSanskrit.map((_, i) => <option key={i} value={i}>{translated ? rashiSanskrit[i] : rashiLabel(i)}</option>)}
              </select>
            </label>
            <label>
              Your birth Nakshatra
              <select value={myStar} onChange={(e) => { setMyStar(+e.target.value); localStorage.setItem('bd-birth-star', e.target.value); }}>
                <option value={-1}>Choose…</option>
                {nakshatras.map((n, i) => <option key={i} value={i}>{n}</option>)}
              </select>
            </label>
          </div>
          <div className="pd-glance-grid">
            <div className="pd-card">
              <h3>Chandrabalam</h3>
              {mySign < 0 ? (
                <p className="pd-small">Choose your Moon sign to see this.</p>
              ) : (
                d.moonSigns.map((s, i) => {
                  const ok = (goodChandrabalam(s.index) as number[]).includes(mySign);
                  const eighth = (s.index - mySign + 12) % 12 === 7;
                  return (
                    <p key={i}>
                      <span className={'pd-chip ' + (ok ? 'pd-good' : 'pd-bad')}>{ok ? 'Good' : eighth ? 'Ashtama Chandra' : 'Weak'}</span>{' '}
                      {span(s)}: {ok ? 'the Moon supports you. Go ahead with important work.' : eighth ? 'the Moon is 8th from your sign. Stay careful and avoid big decisions.' : 'the Moon does not support you. Keep to routine work.'}
                    </p>
                  );
                })
              )}
            </div>
            <div className="pd-card">
              <h3>Tarabalam</h3>
              {myStar < 0 ? (
                <p className="pd-small">Choose your birth Nakshatra to see this.</p>
              ) : (
                d.nakshatras.map((s, i) => {
                  const t = tara(myStar, s.index);
                  return (
                    <p key={i}>
                      <span className={'pd-chip ' + (t.good ? 'pd-good' : 'pd-bad')}>{t.good ? 'Good' : 'Weak'}</span>{' '}
                      {span(s)}: {nakshatras[s.index]} is your {t.name} Tara. {t.good ? 'Favourable for you.' : 'Not favourable; avoid new starts.'}
                    </p>
                  );
                })
              )}
            </div>
          </div>
          <p className="gu-note">
            Don’t know your Moon sign or Nakshatra? Create your Janmakshar from the tab above, or{' '}
            <a href={ASK_LINK}>ask Tejas Parikh</a>.
          </p>
        </div>
      </Section>

      <p className="gu-note">
        The Panchang day runs from sunrise to the next sunrise. Timings are calculated for the selected city with the
        Lahiri ayanamsa; other Panchangs may differ by a minute or two. For marriage, griha pravesh or a business opening,
        a muhurat matched to your own Kundali is best.
      </p>
      <div className="actions pd-cta">
        <a className="button" href={ASK_LINK}>
          Ask for a personal muhurat <ArrowRight size={17} />
        </a>
      </div>
    </div>
  );
}

// ---- Muhurat finder -----------------------------------------------------

const purposes: { id: string; title: string; text: string }[] = [
  { id: 'business', title: 'Business or shop opening', text: 'Opening a shop, office, factory or a new business.' },
  { id: 'property', title: 'Property purchase', text: 'Buying land, a flat, a house or a shop; booking or registry.' },
  { id: 'vehicle', title: 'Vehicle purchase', text: 'Buying or taking delivery of a car, bike or other vehicle.' },
  { id: 'grihaPravesh', title: 'Griha Pravesh', text: 'Moving into a new home for the first time.' },
];
const monthValue = (date: string) => date.slice(0, 7);

export function MuhuratFinder({ city, setCity, today }: { city: string; setCity: (c: string) => void; today: string }) {
  const [purpose, setPurpose] = useState('business');
  const [month, setMonth] = useState(monthValue(today));
  const [result, setResult] = useState<{ data: MuhuratResult | null; error: string; key: string }>({ data: null, error: '', key: '' });
  const key = `${purpose}|${month}|${city}`;
  useEffect(() => {
    // Let the page paint first; a month takes a fraction of a second.
    const t = setTimeout(() => {
      try {
        setResult({ data: findMuhurats(purpose, month, city, month === monthValue(today) ? today : '') as unknown as MuhuratResult, error: '', key });
      } catch (e) {
        setResult({ data: null, error: (e as Error).message, key });
      }
    }, 30);
    return () => clearTimeout(t);
  }, [purpose, month, city, today, key]);
  const tz = getCity(city).timezone;
  const { range } = useClock(tz, '');
  const time = (w: Window) => range(w).replace(/, \d+ \w+/g, '');
  const changeMonth = (delta: number) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    const next = d.toISOString().slice(0, 7);
    if (next >= '1900-01' && next <= '2100-12') setMonth(next);
  };
  const r = result.key === key ? result.data : null;
  const chosen = purposes.find((p) => p.id === purpose)!;
  const dayLabel = (date: string) =>
    new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(date + 'T12:00:00Z'));
  const monthLabel = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(month + '-15T12:00:00Z'));
  return (
    <div className="pd pd-muhurat">
      <div className="pd-purposes" role="radiogroup" aria-label="What is the muhurat for?">
        {purposes.map((p) => (
          <button key={p.id} role="radio" aria-checked={purpose === p.id} onClick={() => setPurpose(p.id)}>
            <strong>{p.title}</strong>
            <span>{p.text}</span>
          </button>
        ))}
      </div>
      <div className="gu-toolbar">
        <label>
          Month
          <input type="month" value={month} min="1900-01" max="2100-12" onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </label>
        <label>
          City
          <select value={city} onChange={(e) => setCity(e.target.value)}>
            <CityOptions places={cities} />
          </select>
        </label>
        <div className="gu-day-buttons">
          <button aria-label="Previous month" onClick={() => changeMonth(-1)}>‹</button>
          <button onClick={() => setMonth(monthValue(today))}>This month</button>
          <button aria-label="Next month" onClick={() => changeMonth(1)}>›</button>
        </div>
      </div>
      <h2 className="pd-muhurat-title">
        {chosen.title} muhurat · {monthLabel}
      </h2>
      {result.error && result.key === key && <p className="error" role="alert">{result.error}</p>}
      {!r && !result.error && <p className="pd-small" aria-live="polite">Finding good dates…</p>}
      {r && (
        <>
          {(r.blocked.kharmas > 0 || r.blocked.chaturmas > 0 || r.blocked.combust > 0 || r.blocked.adhik > 0) && (
            <div className="pd-special">
              {r.blocked.kharmas > 0 && <p><strong>Kharmas</strong> — {r.blocked.kharmas} day(s) are not shown, because the Sun is in Dhanu or Meena and such starts are usually postponed.</p>}
              {r.blocked.chaturmas > 0 && <p><strong>Chaturmas</strong> — {r.blocked.chaturmas} day(s) are not shown. In these four holy months Lord Vishnu rests, so moving into a new home waits until Dev Uthani Ekadashi.</p>}
              {r.blocked.combust > 0 && <p><strong>Jupiter or Venus set</strong> — {r.blocked.combust} day(s) are not shown, because Jupiter or Venus is too close to the Sun and griha pravesh is avoided then.</p>}
              {r.blocked.adhik > 0 && <p><strong>Adhik month</strong> — {r.blocked.adhik} day(s) are not shown, because the extra lunar month is avoided for new homes.</p>}
            </div>
          )}
          {r.days.length === 0 ? (
            <div className="pd-empty">
              <p>No suitable daytime muhurat is left this month for {chosen.title.toLowerCase()}. Try the next month, or ask Tejas Parikh for a personal date.</p>
              <button className="button" onClick={() => changeMonth(1)}>
                See next month <ArrowRight size={17} />
              </button>
            </div>
          ) : (
            <ol className="pd-dates">
              {r.days.map((day) => (
                <li key={day.date} className="pd-card">
                  <div className="pd-date">
                    <strong>{dayLabel(day.date)}</strong>
                    <span>{day.paksha === 'shukla' ? 'Shukla' : 'Krishna'} Paksha · {day.month}</span>
                  </div>
                  <ul className="pd-windows">
                    {day.windows.map((w, i) => (
                      <li key={i}>
                        <span className="pd-time"><Clock size={16} /> {time(w)}</span>
                        <span className="pd-why">
                          {w.nakshatras.map((n) => `${nakshatras[n]} (${nakshatraNature[NAKSHATRA_NATURE[n]][0]} Nakshatra)`).join(' / ')} · {w.tithis.map((t) => tithiName(t)).join(' / ')} tithi
                        </span>
                        {w.steady && w.steady.length > 0 && (
                          <span className="pd-best-part">
                            Best part: {w.steady.map((s) => `${time(s)} (${rashiSanskrit[s.sign]} Lagna)`).join(', ')}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                  {day.yogas.length > 0 && (
                    <p className="pd-small">
                      {[...new Set(day.yogas.map((y) => y.key))].map((k) => (
                        <span key={k} className="pd-chip pd-best">{timingText[k].name}</span>
                      ))}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
          <div className="pd-how">
            <h3>How these dates are chosen</h3>
            <ul>
              <li>A suitable Nakshatra, Tithi and weekday for {chosen.title.toLowerCase()}.</li>
              <li>Rahu Kaal, Yamaganda, Dur Muhurtam, Varjyam and Bhadra are left out of these times.</li>
              {purpose === 'business' || purpose === 'grihaPravesh' ? <li>Days in Kharmas are not used.</li> : null}
              {purpose === 'grihaPravesh' && <li>Days in Chaturmas or an Adhik month, and days when Jupiter or Venus is set, are not used.</li>}
              {r.days.some((d) => d.windows.some((w) => w.steady)) && <li>“Best part” is when a Sthira (fixed) rashi is rising: Vrishabha, Simha, Vrishchika or Kumbha.</li>}
              <li>Only daytime, between sunrise and sunset, is shown.</li>
            </ul>
            <p>
              These are general dates for everyone. Your own Kundali, the Chandrabalam and Tarabalam of the people involved,
              and the direction of the place can change the best choice.
            </p>
            <a className="button" href={ASK_LINK}>
              Get a muhurat for your Kundali <ArrowRight size={17} />
            </a>
          </div>
        </>
      )}
    </div>
  );
}
