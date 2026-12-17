'use client';
import { useState, type ReactNode } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CalendarRange,
  Hash,
  Heart,
  Orbit,
  PawPrint,
  Sparkles,
  Star,
  Sun,
  WandSparkles,
} from 'lucide-react';
import { rashis, rashiSanskrit, indiaDate } from '@/lib/vedic-astrology.mjs';
import { horoscope, loveWeek, shiftDay, weekOf, featuredYear } from '@/lib/horoscope.mjs';
import { houseFrom } from '@/lib/gochar.mjs';
import { houseThemes, isFavourable } from '@/lib/transit-texts.mjs';
import { horoscopeMenu } from '@/lib/site-menus.mjs';
import { signTraits, lalKitab } from '@/lib/birth-data.mjs';
import { signLords } from '@/lib/personal-reading.mjs';
import { numbers, reduce, digitSum, dayNumber, personalYear } from '@/lib/numerology.mjs';
import {
  animals,
  chineseOutlook,
  chineseYear,
  chineseYearOf,
  lunarNewYear,
  signCards,
  yearCard,
} from '@/lib/yearly-traditions.mjs';
import { GuidanceNote, PageIntro, useCalculated, Verdict } from './transit-pages';
import { india, planetName, PlanetImage, shortDate, signFromSlug, signSlug, ZodiacGlyph } from './zodiac';

type Area = {
  title: string;
  planet: string;
  house: number;
  rashi: number;
  retrograde: boolean;
  favourable: boolean;
  text: string;
};
type Reading = Omit<ReturnType<typeof horoscope>, 'sections'> & { sections: Area[] };
const icons: Record<string, typeof Sun> = {
  daily: Sun,
  weekly: CalendarRange,
  monthly: CalendarDays,
  yearly: Orbit,
  love: Heart,
  'sun-sign': Star,
  'lal-kitab': BookOpen,
  numerology: Hash,
  tarot: WandSparkles,
  chinese: PawPrint,
};
// Approximate dates the Sun spends in each sidereal sign.
const sunDates = [
  '14 Apr – 14 May',
  '15 May – 14 Jun',
  '15 Jun – 15 Jul',
  '16 Jul – 16 Aug',
  '17 Aug – 16 Sep',
  '17 Sep – 16 Oct',
  '17 Oct – 15 Nov',
  '16 Nov – 15 Dec',
  '16 Dec – 13 Jan',
  '14 Jan – 12 Feb',
  '13 Feb – 13 Mar',
  '14 Mar – 13 Apr',
];
const noon = (iso: string) => new Date(iso + 'T12:00:00+05:30');
const longDate = (iso: string) =>
  india(noon(iso), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const monthName = (iso: string) => india(noon(iso), { month: 'long', year: 'numeric' });
const nextMonth = (iso: string) => {
  const [y, m] = iso.split('-').map(Number);
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
};
const title = (slug: string) => horoscopeMenu.find((h) => h.slug === slug)!;

export function HoroscopePages({ path }: { path: string }) {
  const [, , slug, detail] = path.split('/');
  if (!slug) return <Directory />;
  const sign = signFromSlug(detail);
  if (slug === 'tarot') return <Tarot />;
  if (slug === 'chinese') return <Chinese />;
  if (slug === 'numerology') return <Numerology />;
  if (!icons[slug])
    return (
      <PageIntro parent={['/horoscope', 'Horoscope']} eyebrow="HOROSCOPE" title="Horoscope not found.">
        <a className="button" href="/horoscope">
          See all horoscopes
          <ArrowRight size={17} />
        </a>
      </PageIntro>
    );
  return sign < 0 ? <ChooseSign slug={slug} /> : <SignReading slug={slug} sign={sign} key={slug + sign} />;
}
function Directory() {
  return (
    <>
      <PageIntro eyebrow="RASHIFAL" title="Horoscopes from" accent="today’s real sky.">
        <p>
          Each reading is worked out from where the planets are, counted from your sign. Daily pages
          change every day, without anyone having to update them.
        </p>
      </PageIntro>
      <section className="ex-section light">
        <div className="wrap">
          {['By date', 'By theme'].map((group) => (
            <div key={group}>
              <h2>{group === 'By date' ? 'Daily to yearly' : 'More ways to read your year'}</h2>
              <div className={'ex-grid ' + (group === 'By date' ? 'four' : 'three')}>
                {horoscopeMenu
                  .filter((h) => h.group === group)
                  .map((h) => {
                    const Icon = icons[h.slug];
                    return (
                      <a className="ex-card ex-link" key={h.slug} href={'/horoscope/' + h.slug}>
                        <Icon size={30} strokeWidth={1.4} />
                        <h3>{h.title}</h3>
                        <p>{h.short}</p>
                        <span>
                          Read now
                          <ArrowUpRight size={16} />
                        </span>
                      </a>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="ex-section">
        <div className="wrap">
          <h2>
            Today’s horoscope <em>by Moon sign</em>
          </h2>
          <SignGrid slug="daily" />
          <p className="ex-lead">
            Don’t know your Moon sign? <a href="/calculators/moon-sign">Find it free</a>, or check{' '}
            <a href="/panchang-janmakshar#panchang">today’s Panchang</a>.
          </p>
        </div>
      </section>
      <GuidanceNote />
    </>
  );
}
function SignGrid({ slug }: { slug: string }) {
  return (
    <div className="sign-grid">
      {rashis.map((name, i) => (
        <a key={name} href={`/horoscope/${slug}/${signSlug(i)}`}>
          <ZodiacGlyph sign={i} size={44} />
          <strong>{name}</strong>
          <small>{slug === 'sun-sign' ? sunDates[i] : rashiSanskrit[i]}</small>
        </a>
      ))}
    </div>
  );
}
const intros: Record<string, string> = {
  daily: 'The Moon changes sign about every 2¼ days and sets the mood. Choose your Moon sign to read yesterday, today or tomorrow.',
  weekly: 'See which days support work, money and relationships as the Moon moves through your week.',
  monthly: 'Career, business, relationships and energy, with the dates when the month shifts.',
  yearly: 'Jupiter, Saturn and Rahu shape the year. See which houses they cross, and when.',
  love: 'Venus, Mars and the Moon, read for affection, patience and honest conversation.',
  'sun-sign': 'These use the Vedic (sidereal) Sun sign, so it may be one sign earlier than the Western one you know.',
  'lal-kitab': 'The slow planets read in Lal Kitab style, with simple acts of care for each.',
};
function ChooseSign({ slug }: { slug: string }) {
  const item = title(slug);
  return (
    <>
      <PageIntro
        parent={['/horoscope', 'Horoscope']}
        eyebrow={slug === 'sun-sign' ? 'CHOOSE YOUR SUN SIGN' : 'CHOOSE YOUR MOON SIGN'}
        title={item.title}
      >
        <p>{intros[slug]}</p>
      </PageIntro>
      <section className="ex-section light">
        <div className="wrap">
          <SignGrid slug={slug} />
          {slug !== 'sun-sign' && (
            <p className="ex-lead">
              Don’t know your Moon sign? <a href="/calculators/moon-sign">Find it free</a>.
            </p>
          )}
        </div>
      </section>
      <GuidanceNote />
    </>
  );
}
const ratings = ['', 'Go gently', 'Keep it simple', 'Balanced', 'Good flow', 'Strong support'];
export function Rating({ score }: { score: number }) {
  return (
    <div className="ex-rating" role="img" aria-label={`${ratings[score]}, ${score} out of 5`}>
      <span>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} size={20} className={n <= score ? 'on' : ''} />
        ))}
      </span>
      <strong>{ratings[score]}</strong>
    </div>
  );
}
function Choices({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: [string, string][];
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="ex-tabs" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button type="button" key={key} aria-pressed={key === value} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}
function SignReading({ slug, sign }: { slug: string; sign: number }) {
  const today = indiaDate();
  const period = slug === 'love' ? 'weekly' : ['sun-sign', 'lal-kitab'].includes(slug) ? 'yearly' : slug;
  const thisYear = Number(today.slice(0, 4));
  const options: [string, string][] =
    period === 'daily'
      ? [
          [shiftDay(today, -1), 'Yesterday'],
          [today, 'Today'],
          [shiftDay(today, 1), 'Tomorrow'],
        ]
      : period === 'weekly'
        ? [
            [weekOf(today)[0], 'This week'],
            [shiftDay(weekOf(today)[0], 7), 'Next week'],
          ]
        : period === 'monthly'
          ? [
              [today.slice(0, 7) + '-01', monthName(today)],
              [nextMonth(today), monthName(nextMonth(today))],
            ]
          : [
              [thisYear + '-01-01', String(thisYear)],
              [thisYear + 1 + '-01-01', String(thisYear + 1)],
            ];
  const [value, setValue] = useState(
    () => ({ daily: today, yearly: featuredYear(today) + '-01-01' })[period] ?? options[0][0],
  );
  const reading = useCalculated<Reading & { best?: Reading['journey']; careful?: Reading['journey'] }>(
    () => (slug === 'love' ? loveWeek(sign, value) : horoscope(period, sign, value)),
    [slug, sign, value],
  );
  const item = title(slug);
  const heading =
    period === 'daily'
      ? longDate(value)
      : period === 'weekly'
        ? `${shortDate(noon(value))} – ${shortDate(noon(shiftDay(value, 6)))}`
        : period === 'monthly'
          ? monthName(value)
          : `Year ${value.slice(0, 4)}`;
  return (
    <>
      <PageIntro
        parent={['/horoscope/' + slug, item.title]}
        eyebrow={item.title.toUpperCase()}
        title={rashis[sign]}
        accent={`(${rashiSanskrit[sign]})`}
        aside={
          <div className="sign-emblem">
            <ZodiacGlyph sign={sign} size={150} />
          </div>
        }
      >
        <p>{signTraits[sign][1]}</p>
        <p className="ex-pace">
          {signTraits[sign][0]} sign · Ruled by {planetName(signLords[sign])}
          {slug === 'sun-sign' && ` · Sun in this sign ${sunDates[sign]}`}
        </p>
      </PageIntro>
      <section className="ex-section light">
        <div className="wrap">
          <div className="ex-heading">
            <div>
              <Choices value={value} options={options} onChange={setValue} label="Period" />
              <h2>{heading}</h2>
            </div>
            {reading && <Rating score={reading.score} />}
          </div>
          {!reading ? (
            <p role="status">Reading the sky…</p>
          ) : slug === 'love' ? (
            <Love reading={reading} />
          ) : slug === 'lal-kitab' ? (
            <LalKitab reading={reading} sign={sign} />
          ) : period === 'yearly' ? (
            <Yearly reading={reading} sign={sign} solar={slug === 'sun-sign'} />
          ) : (
            <>
              <Areas reading={reading} />
              {period === 'weekly' && <WeekPath items={reading.journey} />}
              {period === 'monthly' && <MonthShifts reading={reading} />}
            </>
          )}
        </div>
      </section>
      <section className="ex-section slim">
        <div className="wrap">
          <h2>Read another sign</h2>
          <div className="planet-links signs">
            {rashis.map((name, i) => (
              <a
                key={name}
                href={`/horoscope/${slug}/${signSlug(i)}`}
                aria-current={i === sign ? 'page' : undefined}
              >
                <ZodiacGlyph sign={i} size={24} />
                {name}
              </a>
            ))}
          </div>
          <div className="planet-links">
            {horoscopeMenu
              .filter((h) => h.slug !== slug && !['tarot', 'chinese', 'numerology'].includes(h.slug))
              .map((h) => (
                <a key={h.slug} href={`/horoscope/${h.slug}/${signSlug(sign)}`}>
                  {h.title}
                </a>
              ))}
          </div>
        </div>
      </section>
      <GuidanceNote />
    </>
  );
}
const places = (planet: string, rashi: number, house: number, retrograde?: boolean) =>
  `${planetName(planet)} in ${rashis[rashi]}, house ${house}${retrograde && !['rahu', 'ketu'].includes(planet) ? ', retrograde' : ''}`;
function Areas({ reading }: { reading: Reading }) {
  return (
    <div className="ex-grid two">
      {reading.sections.map((s: Area, i: number) => (
        <article className={'ex-card area' + (i || reading.sections.length % 2 === 0 ? '' : ' wide')} key={s.title}>
          <div className="ex-card-head">
            <PlanetImage planet={s.planet} size={46} />
            <h3>{s.title}</h3>
            <Verdict good={s.favourable} />
          </div>
          <p>{s.text}</p>
          <small className="ex-house">{places(s.planet, s.rashi, s.house, s.retrograde)}</small>
        </article>
      ))}
    </div>
  );
}
function dayRange(from: Date, to: Date) {
  const day = (d: Date) => india(d, { weekday: 'short', day: 'numeric', month: 'short' });
  const last = new Date(+to - 60000);
  return day(from) === day(last) ? day(from) : `${day(from)} – ${day(last)}`;
}
function WeekPath({ items }: { items: Reading['journey'] }) {
  return (
    <>
      <h3 className="ex-subhead">Day by day with the Moon</h3>
      <ol className="ex-timeline">
        {items.map((m) => (
          <li key={+m.from} className={m.favourable ? 'good' : 'care'}>
            <strong>{dayRange(m.from, m.to)}</strong>
            <div>
              <span>
                Moon in {rashis[m.rashi]} · {houseThemes[m.house - 1]}
              </span>
              <p>{m.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
function Retrogrades({ reading }: { reading: Reading }) {
  return reading.retrogrades.length ? (
    <ul className="ex-dates">
      {reading.retrogrades.map((r) => (
        <li key={r.planet + +r.at}>
          <PlanetImage planet={r.planet} size={28} />
          <span>
            <strong>{shortDate(r.at)}</strong> {planetName(r.planet)} turns {r.type} in{' '}
            {rashis[r.rashi]}
          </span>
        </li>
      ))}
    </ul>
  ) : null;
}
function MonthShifts({ reading }: { reading: Reading }) {
  if (!reading.journey.length && !reading.retrogrades.length) return null;
  return (
    <>
      <h3 className="ex-subhead">When the month shifts</h3>
      <ol className="ex-timeline">
        {reading.journey.map((m) => (
          <li key={m.planet + +m.from} className={m.favourable ? 'good' : 'care'}>
            <strong>{shortDate(m.from)}</strong>
            <div>
              <span>
                {planetName(m.planet)} enters {rashis[m.rashi]} · {houseThemes[m.house - 1]}
              </span>
              <p>{m.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Retrogrades reading={reading} />
    </>
  );
}
function Yearly({ reading, sign, solar }: { reading: Reading; sign: number; solar: boolean }) {
  const year = reading.start.getUTCFullYear() + 1;
  const names: Record<string, string> = {
    jupiter: 'Growth & opportunity',
    saturn: 'Work & responsibility',
    rahu: 'Ambition & change',
  };
  // The Sun repeats its path each year, so these are the sign's best months.
  const months = sunDates
    .map((dates, i) => ({ dates, house: houseFrom(sign, i), order: (i + 3) % 12 }))
    .filter((m) => isFavourable('sun', m.house))
    .sort((a, b) => a.order - b.order);
  return (
    <>
      {['jupiter', 'saturn', 'rahu'].map((planet) => (
        <div className="year-planet" key={planet}>
          <div className="year-planet-head">
            <PlanetImage planet={planet} size={68} />
            <div>
              <h3>{names[planet]}</h3>
              <a href={'/transit/' + planet}>{planetName(planet)} transit</a>
            </div>
          </div>
          <ol className="ex-timeline">
            {reading.journey
              .filter((m) => m.planet === planet)
              .map((m) => (
                <li key={+m.from} className={m.favourable ? 'good' : 'care'}>
                  <strong>{m.label}</strong>
                  <div>
                    <span>
                      {rashis[m.rashi]} · {houseThemes[m.house - 1]}
                    </span>
                    <p>{m.text}</p>
                  </div>
                </li>
              ))}
          </ol>
        </div>
      ))}
      <div className="ex-grid two">
        <div className="ex-card">
          <h3>{solar ? 'Your strongest months' : 'Months for visible work'}</h3>
          <p>The Sun supports {rashis[sign]} in houses 3, 6, 10 and 11:</p>
          <ul className="ex-dates">
            {months.map((m) => (
              <li key={m.house}>
                <Sparkles size={18} />
                <span>
                  <strong>{m.dates}</strong> {houseThemes[m.house - 1]}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="ex-card">
          <h3>Retrograde dates in {year}</h3>
          <p>Review, renegotiate and finish old work around these dates.</p>
          <Retrogrades reading={reading} />
        </div>
      </div>
    </>
  );
}
function Love({ reading }: { reading: Reading & { best?: Reading['journey']; careful?: Reading['journey'] } }) {
  const days = (items: Reading['journey'] | undefined, empty: string): ReactNode =>
    items?.length ? (
      <ul className="ex-dates">
        {items.map((m) => (
          <li key={+m.from}>
            <Heart size={18} />
            <span>
              <strong>{dayRange(m.from, m.to)}</strong> {houseThemes[m.house - 1]}
            </span>
          </li>
        ))}
      </ul>
    ) : (
      <p>{empty}</p>
    );
  return (
    <>
      <div className="ex-grid two">
        <div className="ex-card">
          <h3>Days that bring you closer</h3>
          {days(reading.best, 'No day stands out. Small, regular gestures work best this week.')}
        </div>
        <div className="ex-card">
          <h3>Days to be patient</h3>
          {days(reading.careful, 'No day asks for special care this week.')}
        </div>
      </div>
      <Areas reading={reading} />
    </>
  );
}
function LalKitab({ reading, sign }: { reading: Reading; sign: number }) {
  return (
    <div className="ex-grid two">
      {reading.sections.map((s: Area) => (
        <article className="ex-card" key={s.planet}>
          <div className="ex-card-head">
            <PlanetImage planet={s.planet} size={46} />
            <h3>{planetName(s.planet)}</h3>
            <Verdict good={s.favourable} />
          </div>
          <p>{s.text}</p>
          <strong className="ex-small-title">Simple remedies</strong>
          <ul className="ex-list">
            {lalKitab[s.planet as keyof typeof lalKitab].map((r: string) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <small className="ex-house">
            Mid-year position: house {houseFrom(sign, s.rashi)}, {rashis[s.rashi]}
          </small>
        </article>
      ))}
    </div>
  );
}
function YearChoices({ year, onChange }: { year: number; onChange: (y: number) => void }) {
  const now = Number(indiaDate().slice(0, 4));
  return (
    <Choices
      label="Year"
      value={String(year)}
      options={[now, now + 1].map((y) => [String(y), String(y)])}
      onChange={(y) => onChange(Number(y))}
    />
  );
}
function Numerology() {
  const [year, setYear] = useState(() => featuredYear());
  const [date, setDate] = useState('');
  const universal = reduce(digitSum(year)) as keyof typeof numbers;
  const own = date ? dayNumber(date) : 0;
  const personal = (date ? personalYear(date, year) : 1) as keyof typeof numbers;
  return (
    <>
      <PageIntro
        parent={['/horoscope', 'Horoscope']}
        eyebrow="NUMEROLOGY HOROSCOPE"
        title={`${year} by your`}
        accent="birth number."
      >
        <p>
          {year} adds up to {universal}, the number of {numbers[universal].planet}. Find your birth
          number below: born on the 15th, you are 1 + 5 = 6.
        </p>
        <label className="ex-inline-field">
          Your date of birth
          <input type="date" value={date} min="1900-01-01" max={indiaDate()} onChange={(e) => setDate(e.target.value)} />
        </label>
        {date && (
          <p role="status" className="ex-answer">
            Birth number {own}. Your personal year for {year} is {personal}:{' '}
            {numbers[personal].year}
          </p>
        )}
      </PageIntro>
      <section className="ex-section light">
        <div className="wrap">
          <div className="ex-heading">
            <h2>All nine birth numbers</h2>
            <YearChoices year={year} onChange={setYear} />
          </div>
          <div className="ex-grid three">
            {([1, 2, 3, 4, 5, 6, 7, 8, 9] as const).map((n) => {
              const theme = reduce(n + universal) as keyof typeof numbers;
              return (
                <article className={'ex-card' + (n === own ? ' chosen' : '')} key={n}>
                  <div className="ex-card-head">
                    <span className="big-number">{n}</span>
                    <h3>
                      {numbers[n].title}
                      <small>
                        Born on{' '}
                        {[n, n + 9, n + 18, n + 27].filter((d) => d < 32).join(', ')}
                      </small>
                    </h3>
                  </div>
                  <p>{numbers[theme].year}</p>
                  <small className="ex-house">
                    Year theme {theme} · Good day: {numbers[n].day}
                  </small>
                </article>
              );
            })}
          </div>
          <p className="ex-lead">
            Want the full picture? Try the{' '}
            <a href="/calculators/personal-year">Personal Year Calculator</a> or the{' '}
            <a href="/calculators/numerology">Numerology Calculator</a>.
          </p>
        </div>
      </section>
      <GuidanceNote />
    </>
  );
}
function Tarot() {
  const [year, setYear] = useState(() => featuredYear());
  const card = yearCard(year);
  return (
    <>
      <PageIntro
        parent={['/horoscope', 'Horoscope']}
        eyebrow="TAROT HOROSCOPE"
        title={`The ${year} card is`}
        accent={card.name + '.'}
        aside={
          <div className="tarot-card large">
            <span>{card.number}</span>
            <Sparkles size={70} strokeWidth={1} />
            <strong>{card.name}</strong>
          </div>
        }
      >
        <p>
          The digits of {year} add to {digitSum(year)}. Tarot readers treat it as {card.text}.
        </p>
        <YearChoices year={year} onChange={setYear} />
      </PageIntro>
      <section className="ex-section light">
        <div className="wrap">
          <h2>The card linked to your sign</h2>
          <p className="ex-lead">
            Each sign has a traditional Major Arcana card. Read yours next to the year card.
          </p>
          <div className="ex-grid two">
            {signCards.map((c, i) => (
              <article className="ex-card tarot-row" key={c.name}>
                <div className="tarot-card">
                  <span>{c.number}</span>
                  <ZodiacGlyph sign={i} size={42} />
                </div>
                <div>
                  <span className="ex-small-title">{rashis[i]}</span>
                  <h3>{c.name}</h3>
                  <strong>{c.theme}</strong>
                  <p>{c.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <GuidanceNote />
    </>
  );
}
function Chinese() {
  const [year, setYear] = useState(() => featuredYear());
  const [date, setDate] = useState('');
  const { animal, element } = chineseYear(year);
  const born = date ? chineseYearOf(date) : 0;
  const own = born ? chineseYear(born).animal : -1;
  return (
    <>
      <PageIntro
        parent={['/horoscope', 'Horoscope']}
        eyebrow="CHINESE HOROSCOPE"
        title={`${year} is the year of the`}
        accent={`${element} ${animals[animal].name}.`}
      >
        <p>
          It begins on {shortDate(noon(lunarNewYear(year)))}, at Lunar New Year. Enter your birth
          date to find your animal sign.
        </p>
        <label className="ex-inline-field">
          Your date of birth
          <input type="date" value={date} min="1901-01-01" max={indiaDate()} onChange={(e) => setDate(e.target.value)} />
        </label>
        {own >= 0 && (
          <p role="status" className="ex-answer">
            You are a {chineseYear(born).element} {animals[own].name}. {chineseOutlook(own, year).text}
          </p>
        )}
      </PageIntro>
      <section className="ex-section light">
        <div className="wrap">
          <div className="ex-heading">
            <h2>All 12 animal signs</h2>
            <YearChoices year={year} onChange={setYear} />
          </div>
          <div className="ex-grid three">
            {animals.map((a, i) => {
              const outlook = chineseOutlook(i, year);
              const first = 1948 + i;
              return (
                <article className={'ex-card' + (i === own ? ' chosen' : '')} key={a.name}>
                  <div className="ex-card-head">
                    <h3>
                      {a.name}
                      <small>{[1, 2, 3, 4, 5].map((n) => first + n * 12).join(', ')}</small>
                    </h3>
                    <span className={'ex-verdict ' + (outlook.score > 3 ? 'good' : 'care')}>
                      {outlook.title}
                    </span>
                  </div>
                  <p>{a.nature}</p>
                  <p>{outlook.text}</p>
                </article>
              );
            })}
          </div>
          <p className="ex-lead">
            Born in January or February? The animal year starts at Lunar New Year, so use the date
            box above.
          </p>
        </div>
      </section>
      <GuidanceNote />
    </>
  );
}
