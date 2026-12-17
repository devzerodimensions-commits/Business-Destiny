'use client';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, LockKeyhole, Plus } from 'lucide-react';
import { birthInstant, indiaDate, places, rashis, rashiSanskrit } from '@/lib/vedic-astrology.mjs';
import {
  areaYear,
  defaultPeriod,
  featuredYear,
  horoscope,
  periodChoices,
  periodOf,
} from '@/lib/horoscope.mjs';
import { planetAt } from '@/lib/gochar.mjs';
import { faqs, intros, numberMonths, signCards } from '@/lib/horoscope-texts.mjs';
import { horoscopeMenu } from '@/lib/site-menus.mjs';
import { signTraits } from '@/lib/birth-data.mjs';
import { signLords } from '@/lib/personal-reading.mjs';
import { dayNumber, digitSum, numbers, reduce } from '@/lib/numerology.mjs';
import {
  animals,
  chineseOutlook,
  chineseYear,
  chineseYearOf,
  lunarNewYear,
  signCards as tarotCards,
  yearCard,
} from '@/lib/yearly-traditions.mjs';
import { CityOptions } from './city-options';
import { HoroscopeIcon } from './horoscope-icons';
import { GuidanceNote, useCalculated } from './transit-pages';
import { india, planetName, shortDate, signFromSlug, signSlug } from './zodiac';
import './horoscope.css';

type Section = {
  title: string;
  paragraphs?: { when: string; text: string }[];
  items?: string[];
  dates?: { when: string; label: string; text: string }[];
  note?: string;
};
const areaPages = ['career', 'finance', 'health', 'education'];
const bySign = horoscopeMenu.filter(
  (h) => !areaPages.includes(h.slug) && !['tarot', 'numerology', 'chinese'].includes(h.slug),
);
const titleOf = (slug: string) => horoscopeMenu.find((h) => h.slug === slug)!.title;
/** "Yearly Horoscope 2027" without the year, for pages where the reader picks it. */
const plainTitle = (slug: string) => titleOf(slug).replace(/ \d{4}$/, '');
const yearOptions = (): [string, string][] => {
  const now = Number(indiaDate().slice(0, 4));
  return [now, now + 1].map((y) => [String(y), String(y)]);
};

export function HoroscopePages({ path }: { path: string }) {
  const [, , slug, detail] = path.split('/');
  if (slug === 'tarot') return <Tarot />;
  if (slug === 'chinese') return <Chinese />;
  if (slug === 'numerology') return <Numerology />;
  if (areaPages.includes(slug)) return <AreaPage slug={slug} key={slug} />;
  if (!bySign.some((h) => h.slug === slug)) return <Directory />;
  const sign = signFromSlug(detail);
  return sign < 0 ? (
    <AllSigns slug={slug} key={slug} />
  ) : (
    <SignReading slug={slug} sign={sign} key={slug + sign} />
  );
}

/* Shared parts */
function SignImage({ sign, large }: { sign: number; large?: boolean }) {
  return (
    <img
      src={`/media/zodiac/${large ? '' : 'small/'}${signSlug(sign)}.webp`}
      width="144"
      height="144"
      alt=""
      decoding="async"
    />
  );
}
type Circle = { label: string; href: string; art: ReactNode; active?: boolean };
/** The banner at the top of each page: title and date plate, with a circle for every sign. */
function Banner({
  title,
  plate,
  circles,
  choices,
}: {
  title: string;
  plate: string;
  circles: Circle[];
  choices?: ReactNode;
}) {
  return (
    <header className="rs-banner">
      <div className="wrap">
        <div>
          <h1>{title}</h1>
          <p className="rs-plate">
            <span>{plate}</span>
          </p>
        </div>
        <div className="rs-signs">
          <nav aria-label="Choose a sign">
            {circles.map((c) => (
              <a key={c.label} href={c.href} aria-current={c.active ? 'page' : undefined}>
                <span className="rs-medal">{c.art}</span>
                {c.label}
              </a>
            ))}
          </nav>
          {choices}
        </div>
      </div>
    </header>
  );
}
const signCircles = (href: (sign: number) => string, active = -1): Circle[] =>
  rashis.map((label, i) => ({ label, href: href(i), art: <SignImage sign={i} />, active: i === active }));
function Choices({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[][];
  onChange: (v: string) => void;
}) {
  return (
    <div className="rs-choices" role="group" aria-label="Period">
      {options.map(([key, text]) => (
        <button type="button" key={key} aria-pressed={key === value} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}
const kinds = {
  moon: 'Know Your Moon Sign',
  sun: 'Know Your Sun Sign',
  animal: 'Know Your Animal Sign',
  number: 'Know Your Birth Number',
};
type Found = { text: string; art: ReactNode; link: [string, string] };
/** Finds the reader's sign on their own device. */
function KnowYourSign({ kind, slug }: { kind: keyof typeof kinds; slug: string }) {
  const [v, setV] = useState({ name: '', date: '', time: '', place: 'ahmedabad' });
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState('');
  const set = (key: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [key]: e.target.value });
  function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      setFound(find());
    } catch (e) {
      setFound(null);
      setError((e as Error).message);
    }
  }
  function find(): Found {
    const name = v.name.trim() ? v.name.trim() + ', your' : 'Your';
    if (kind === 'number') {
      const n = dayNumber(v.date);
      return { text: `${name} birth number is ${n}`, art: <b>{n}</b>, link: ['#number-' + n, 'See number ' + n] };
    }
    if (kind === 'animal') {
      const { animal, element } = chineseYear(chineseYearOf(v.date));
      const label = animals[animal].name;
      return {
        text: `${name} sign is the ${element} ${label}`,
        art: <b lang="zh">{characters[animal]}</b>,
        link: ['#' + label.toLowerCase(), 'Read about the ' + label],
      };
    }
    const sign =
      kind === 'sun'
        ? planetAt('sun', new Date(v.date + 'T12:00:00+05:30')).rashi
        : planetAt('moon', birthInstant(v.date, v.time, v.place)).rashi;
    const inPage = areaPages.includes(slug) || slug === 'tarot';
    return {
      text: `${name} ${kind === 'sun' ? 'Sun' : 'Moon'} sign is ${rashis[sign]} (${rashiSanskrit[sign]})`,
      art: <SignImage sign={sign} />,
      link: [inPage ? '#' + signSlug(sign) : `/horoscope/${slug}/${signSlug(sign)}`, `Read ${rashis[sign]}`],
    };
  }
  const birth = kind === 'moon';
  return (
    <section className="rs-know">
      <form onSubmit={submit}>
        <h2>{kinds[kind]}</h2>
        <div className="rs-fields">
          <label>
            Full name <small>(optional)</small>
            <input value={v.name} onChange={set('name')} autoComplete="name" maxLength={60} />
          </label>
          <label>
            Date of birth
            <input type="date" value={v.date} onChange={set('date')} min="1901-01-01" max={indiaDate()} required />
          </label>
          {birth && (
            <label>
              Time of birth
              <input type="time" value={v.time} onChange={set('time')} required />
            </label>
          )}
          {birth && (
            <label>
              Place of birth
              <select value={v.place} onChange={set('place')}>
                <CityOptions places={places} />
              </select>
            </label>
          )}
        </div>
        <button className="rs-button">Submit</button>
        {error && (
          <p role="alert" className="rs-error">
            {error}
          </p>
        )}
        {found && (
          <div className="rs-found" role="status">
            <span className="rs-medal">{found.art}</span>
            <strong>{found.text}</strong>
            <a className="rs-button" href={found.link[0]}>
              {found.link[1]}
              <ArrowRight size={16} />
            </a>
          </div>
        )}
        <p className="rs-private">
          <LockKeyhole size={14} />
          Worked out on your device. Nothing is sent or saved.
        </p>
      </form>
    </section>
  );
}
function Intro({ slug, children }: { slug: string; children?: ReactNode }) {
  const [heading, text] = intros[slug as keyof typeof intros];
  return (
    <div className="rs-intro">
      <h2>{heading}</h2>
      <p>{text}</p>
      {children}
    </div>
  );
}
/** Links to the other horoscopes, shown as a row of cards. */
function Explore({ slug, sign }: { slug: string; sign: number }) {
  const cards = ['daily', 'weekly', 'love', 'monthly', 'yearly', 'chinese'].filter((s) => s !== slug).slice(0, 5);
  return (
    <section className="rs-explore">
      <div className="wrap">
        <h2>
          Explore <span>Horoscope Prediction</span>
        </h2>
        <div>
          {cards.map((s) => (
            <a key={s} href={`/horoscope/${s}${s === 'chinese' ? '' : '/' + signSlug(sign)}`}>
              <HoroscopeIcon slug={s} size={56} />
              <strong>{plainTitle(s).replace('Yearly Horoscope', s === 'chinese' ? 'Horoscope' : 'Yearly Horoscope')}</strong>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
function Paragraphs({ list }: { list: Section['paragraphs'] }) {
  return list?.map((p) => (
    <p key={p.when + p.text}>
      {p.when && <b>{p.when}: </b>}
      {p.text}
    </p>
  ));
}
function Sections({ list }: { list: Section[] }) {
  return list.map((s) => (
    <section key={s.title}>
      <h3>{s.title}</h3>
      <Paragraphs list={s.paragraphs} />
      {s.items && s.items.length > 0 && (
        <ul>
          {s.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      {s.dates?.map((d) => (
        <p key={d.when + d.label}>
          <b>{d.when}: </b>
          {d.text} <small>({d.label})</small>
        </p>
      ))}
      {s.note && <small>{s.note}</small>}
    </section>
  ));
}
function Faqs() {
  return (
    <section className="rs-faqs">
      <div>
        <h2>Frequently Asked Questions</h2>
        {faqs.map(([question, answer]) => (
          <details key={question}>
            <summary>
              {question}
              <Plus size={22} aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/* Pages */
function Directory() {
  const [kind, setKind] = useState('daily');
  const row = useRef<HTMLDivElement>(null);
  const slide = (direction: number) =>
    row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.8, behavior: 'smooth' });
  const year = featuredYear();
  return (
    <div className="rs">
      <header className="rs-banner centred">
        <div className="wrap">
          <h1>Understand your horoscope, know yourself</h1>
          <p>See what today’s planets say about work, money, love and well-being for your sign.</p>
          <div>
            <a className="rs-button" href="#all-horoscopes">
              Explore all horoscopes
            </a>
            <a className="rs-button ghost" href="/#contact">
              Consult Tejas Parikh
            </a>
          </div>
        </div>
      </header>
      <section className="rs-loved">
        <h2>Choose Your Sign</h2>
        <p>Clear, simple guidance for every Moon sign</p>
        <div className="rs-tabs" role="group" aria-label="Kind of horoscope">
          {[
            ['daily', 'Daily'],
            ['weekly', 'Weekly'],
            ['monthly', 'Monthly'],
            ['yearly', String(year)],
          ].map(([key, label]) => (
            <button type="button" key={key} aria-pressed={kind === key} onClick={() => setKind(key)}>
              {label}
            </button>
          ))}
        </div>
        <div className="rs-cards" ref={row}>
          {signCards.map(([heading, text], i) => (
            <a key={heading} href={`/horoscope/${kind}/${signSlug(i)}`}>
              <span className="rs-art">
                <SignImage sign={i} large />
              </span>
              <span className="rs-card-text">
                <small>
                  {rashis[i]} · {rashiSanskrit[i]}
                </small>
                <strong>{heading}</strong>
                <span>{text}</span>
                <span className="rs-button">
                  Read now
                  <ArrowRight size={16} />
                </span>
              </span>
            </a>
          ))}
        </div>
        <div className="rs-slide">
          <button type="button" aria-label="Previous signs" onClick={() => slide(-1)}>
            <ArrowLeft size={20} />
          </button>
          <button type="button" aria-label="More signs" onClick={() => slide(1)}>
            <ArrowRight size={20} />
          </button>
        </div>
      </section>
      <section className="rs-explore all" id="all-horoscopes">
        <div className="wrap">
          <h2>
            All <span>Horoscopes</span>
          </h2>
          <div>
            {[...horoscopeMenu, { slug: 'panchang', title: 'Today’s Panchang', badge: '' }].map((h) => (
              <a
                key={h.slug}
                href={h.slug === 'panchang' ? '/panchang-janmakshar#panchang' : '/horoscope/' + h.slug}
              >
                <HoroscopeIcon slug={h.slug} size={52} />
                <strong>{h.title}</strong>
              </a>
            ))}
          </div>
        </div>
      </section>
      <KnowYourSign kind="moon" slug="daily" />
      <Faqs />
      <GuidanceNote />
    </div>
  );
}
function AllSigns({ slug }: { slug: string }) {
  const today = indiaDate();
  const plate = periodChoices(slug, today).find(([v]) => v === defaultPeriod(slug, today))![2];
  const period = periodOf(slug);
  const name = slug === 'daily' ? 'Today’s Horoscope' : plainTitle(slug);
  const links = ['daily', 'weekly', 'monthly', 'yearly'];
  if (!links.includes(slug)) links.unshift(slug);
  return (
    <div className="rs">
      <Banner title={name} plate={plate} circles={signCircles((i) => `/horoscope/${slug}/${signSlug(i)}`)} />
      <KnowYourSign kind={slug === 'sun-sign' ? 'sun' : 'moon'} slug={slug} />
      <div className="rs-body wrap">
        <Intro slug={slug} />
        {rashis.map((sign, i) => (
          <section key={sign} id={signSlug(i)}>
            <h3>
              {sign} {period === 'daily' ? 'Horoscope Today' : plainTitle(slug)}
            </h3>
            <p>
              {signTraits[i][1]} {sign} is {/^[AEIOU]/.test(signTraits[i][0]) ? 'an' : 'a'}{' '}
              {signTraits[i][0].toLowerCase()} sign ruled by {['sun', 'moon'].includes(signLords[i]) ? 'the ' : ''}
              {planetName(signLords[i])}.
            </p>
            <div className="rs-links">
              {links.map((s) => (
                <a className="rs-button" key={s} href={`/horoscope/${s}/${signSlug(i)}`}>
                  {sign} {titleOf(s).replace('Yearly Horoscope', s === 'yearly' ? 'Yearly Horoscope' : 'Yearly')}
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>
      <Faqs />
      <GuidanceNote />
    </div>
  );
}
function SignReading({ slug, sign }: { slug: string; sign: number }) {
  const today = indiaDate();
  const options = periodChoices(slug, today);
  const [value, setValue] = useState(() => defaultPeriod(slug, today));
  const chosen = options.find(([v]) => v === value) ?? options[0];
  const reading = useCalculated<Section[]>(() => horoscope(slug, sign, value), [slug, sign, value]);
  const name = rashis[sign];
  const title = slug === 'daily' ? `${name} Horoscope ${chosen[1]}` : `${name} ${plainTitle(slug)}`;
  return (
    <div className="rs">
      <Banner
        title={title}
        plate={chosen[2]}
        circles={signCircles((i) => `/horoscope/${slug}/${signSlug(i)}`, sign)}
        choices={<Choices value={value} options={options} onChange={setValue} />}
      />
      <Explore slug={slug} sign={sign} />
      <div className="rs-body wrap" aria-busy={!reading}>
        <h2>
          {name} <small>({rashiSanskrit[sign]})</small>
        </h2>
        {reading ? <Sections list={reading} /> : <p role="status">Reading the sky…</p>}
      </div>
      <Faqs />
      <GuidanceNote />
    </div>
  );
}
function AreaPage({ slug }: { slug: string }) {
  const [year, setYear] = useState(() => String(featuredYear()));
  const list = useCalculated<Section[]>(
    () => rashis.map((_, i) => areaYear(slug, i, year + '-01-01')),
    [slug, year],
  );
  return (
    <div className="rs">
      <Banner
        title={titleOf(slug)}
        plate={year + ' Horoscope'}
        circles={signCircles((i) => '#' + signSlug(i))}
        choices={<Choices value={year} options={yearOptions()} onChange={setYear} />}
      />
      <KnowYourSign kind="moon" slug={slug} />
      <div className="rs-body wrap">
        <Intro slug={slug} />
        {rashis.map((name, i) => (
          <section key={name} id={signSlug(i)}>
            <h3>
              {name}: {titleOf(slug)} {year}
            </h3>
            {list ? <Paragraphs list={list[i].paragraphs} /> : <p>Reading the sky…</p>}
            {list && <small>{list[i].note}</small>}
            <div className="rs-links">
              <a className="rs-button" href={`/horoscope/yearly/${signSlug(i)}`}>
                {name} Yearly Horoscope
              </a>
            </div>
          </section>
        ))}
      </div>
      <Faqs />
      <GuidanceNote />
    </div>
  );
}
function Tarot() {
  const [year, setYear] = useState(() => String(featuredYear()));
  const card = yearCard(Number(year));
  return (
    <div className="rs">
      <Banner
        title={`Tarot ${year}: One Card for Every Zodiac Sign`}
        plate={year + ' Tarot'}
        circles={signCircles((i) => '#' + signSlug(i))}
        choices={<Choices value={year} options={yearOptions()} onChange={setYear} />}
      />
      <KnowYourSign kind="moon" slug="tarot" />
      <div className="rs-body wrap">
        <Intro slug="tarot">
          <p>
            <b>
              The card of {year} is {card.name} ({card.number}).
            </b>{' '}
            The digits of {year} add to {digitSum(year)}. Tarot readers treat it as {card.text}.
          </p>
        </Intro>
        {tarotCards.map((c, i) => (
          <section key={c.name} id={signSlug(i)} className="rs-tarot">
            <div className="rs-tarot-card">
              <span>{c.number}</span>
              <SignImage sign={i} />
              <strong>{c.name}</strong>
            </div>
            <div>
              <h3>
                {rashis[i]} Tarot {year}
              </h3>
              <p>
                <b>
                  {c.name}: {c.theme}.
                </b>{' '}
                {c.text}
              </p>
              <p>Read next to {card.name}, the card of the year, it asks how this theme fits {card.text}.</p>
              <div className="rs-links">
                <a className="rs-button" href={`/horoscope/yearly/${signSlug(i)}`}>
                  {rashis[i]} Yearly Horoscope
                </a>
              </div>
            </div>
          </section>
        ))}
      </div>
      <Faqs />
      <GuidanceNote />
    </div>
  );
}
const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
function Numerology() {
  const today = indiaDate();
  const month = india(new Date(today + 'T12:00:00+05:30'), { month: 'long' });
  const [value, setValue] = useState(() => String(featuredYear()));
  const monthly = value === 'month';
  const year = monthly ? today.slice(0, 4) : value;
  const universal = reduce(digitSum(year) + (monthly ? Number(today.slice(5, 7)) : 0)) as keyof typeof numbers;
  return (
    <div className="rs">
      <Banner
        title={monthly ? 'Numerology Monthly Horoscope for Numbers 1 to 9' : `Numerology ${year} for Numbers 1 to 9`}
        plate={(monthly ? month : year) + ' Horoscope'}
        circles={digits.map((n) => ({ label: 'Number ' + n, href: '#number-' + n, art: <b>{n}</b> }))}
        choices={
          <Choices value={value} options={[['month', month], ...yearOptions()]} onChange={setValue} />
        }
      />
      <KnowYourSign kind="number" slug="numerology" />
      <div className="rs-body wrap">
        <Intro slug="numerology">
          <p>
            <b>
              {monthly ? `${month} ${year}` : year} carries the number {universal}
            </b>
            , which belongs to {numbers[universal].planet}.
          </p>
        </Intro>
        {digits.map((n) => {
          const theme = reduce(n + universal) as keyof typeof numbers;
          return (
            <section key={n} id={'number-' + n}>
              <h3>
                Number {n}: {numbers[n].title}
              </h3>
              <p>
                For people born on {[n, n + 9, n + 18, n + 27].filter((d) => d < 32).join(', ')}. {numbers[n].traits}
              </p>
              <p>
                <b>{monthly ? month : year}: </b>
                {monthly ? numberMonths[theme] : numbers[theme].year} {numbers[n].watch}
              </p>
              <small>
                Theme {theme} · Good day: {numbers[n].day} · Colours:{' '}
                {numbers[n].colours.map(([colour]) => colour.toLowerCase()).join(', ')}
              </small>
            </section>
          );
        })}
      </div>
      <Faqs />
      <GuidanceNote />
    </div>
  );
}
const characters = [...'鼠牛虎兔龙蛇马羊猴鸡狗猪'];
function Chinese() {
  const [year, setYear] = useState(() => String(featuredYear()));
  const { animal, element } = chineseYear(Number(year));
  return (
    <div className="rs">
      <Banner
        title={`Chinese Horoscope ${year}: Year of the ${element} ${animals[animal].name}`}
        plate={year + ' Horoscope'}
        circles={animals.map((a, i) => ({
          label: a.name,
          href: '#' + a.name.toLowerCase(),
          art: <b lang="zh">{characters[i]}</b>,
        }))}
        choices={<Choices value={year} options={yearOptions()} onChange={setYear} />}
      />
      <KnowYourSign kind="animal" slug="chinese" />
      <div className="rs-body wrap">
        <Intro slug="chinese">
          <p>
            <b>
              The year of the {element} {animals[animal].name} begins on{' '}
              {shortDate(new Date(lunarNewYear(Number(year)) + 'T12:00:00+05:30'))}
            </b>
            , at Lunar New Year. If you were born in January or February, use the form above to find
            your animal.
          </p>
        </Intro>
        {animals.map((a, i) => {
          const outlook = chineseOutlook(i, Number(year));
          return (
            <section key={a.name} id={a.name.toLowerCase()}>
              <h3>
                {a.name} Horoscope {year}
              </h3>
              <p>{a.nature}</p>
              <p>
                <b>{outlook.title}: </b>
                {outlook.text}
              </p>
              <small>Birth years: {[1, 2, 3, 4, 5].map((n) => 1948 + i + n * 12).join(', ')}</small>
            </section>
          );
        })}
      </div>
      <Faqs />
      <GuidanceNote />
    </div>
  );
}
