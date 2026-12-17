'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { rashis, rashiSanskrit, nakshatras, indiaDate } from '@/lib/vedic-astrology.mjs';
import { currentStay, houseFrom, yearEvents } from '@/lib/gochar.mjs';
import { transitMenu } from '@/lib/site-menus.mjs';
import { effects, isFavourable, profiles, retrogradeNotes } from '@/lib/transit-texts.mjs';
import GocharWheel from './gochar-wheel';
import {
  dms,
  india,
  planetName,
  PlanetImage,
  shortDate,
  shortTime,
  ZodiacGlyph,
} from './zodiac';

type Planet = keyof typeof profiles;
type Stay = ReturnType<typeof currentStay>;
/** Slow calculations run after the first paint, so the page appears at once. */
export function useCalculated<T>(calculate: () => T, keys: unknown[]): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setValue(calculate()), 0);
    return () => clearTimeout(timer);
  }, keys);
  return value;
}
export function PageIntro({
  parent,
  eyebrow,
  title,
  accent,
  children,
  aside,
}: {
  parent?: [string, string];
  eyebrow: string;
  title: string;
  accent?: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header className={'ex-hero' + (aside ? ' with-aside' : '')}>
      <div className="wrap">
        <div>
          <nav className="ex-crumbs" aria-label="Breadcrumb">
            <a href="/">Home</a>
            {parent && <a href={parent[0]}>{parent[1]}</a>}
          </nav>
          <div className="eyebrow">
            <span className="line" />
            {eyebrow}
          </div>
          <h1>
            {title} {accent && <em>{accent}</em>}
          </h1>
          {children}
        </div>
        {aside}
      </div>
    </header>
  );
}
export function GuidanceNote({ children }: { children?: ReactNode }) {
  return (
    <aside className="ex-note wrap">
      <p>
        {children} This is traditional interpretive guidance, not a prediction of results. For a
        reading of your own chart, speak with Tejas Parikh.
      </p>
      <a className="button" href="/#contact">
        Book a consultation
        <ArrowUpRight size={17} />
      </a>
    </aside>
  );
}
const until = (stay: Stay) =>
  stay.until ? `Until ${shortDate(stay.until)}, then ${rashis[stay.next!]}` : '';

export function TransitPages({ path }: { path: string }) {
  const slug = path.split('/')[2] as Planet | undefined;
  if (!slug) return <TransitIndex />;
  return profiles[slug] ? (
    <PlanetTransit planet={slug} />
  ) : (
    <PageIntro parent={['/transit', 'Transit']} eyebrow="TRANSIT" title="Planet not found.">
      <a className="button" href="/transit">
        See all transits
        <ArrowRight size={17} />
      </a>
    </PageIntro>
  );
}
function YearSwitch({ year, onChange }: { year: number; onChange: (y: number) => void }) {
  const now = Number(indiaDate().slice(0, 4));
  return (
    <div className="ex-tabs" role="group" aria-label="Year">
      {[now, now + 1].map((y) => (
        <button type="button" key={y} aria-pressed={y === year} onClick={() => onChange(y)}>
          {y}
        </button>
      ))}
    </div>
  );
}
function Events({ year, planets }: { year: number; planets?: string[] }) {
  const events = useCalculated(() => yearEvents(year, planets), [year, planets?.join()]);
  const now = new Date();
  const next = events?.findIndex((e) => e.at > now) ?? -1;
  if (!events) return <p role="status">Calculating {year} dates…</p>;
  return (
    <div className="ex-table">
      <table>
        <thead>
          <tr>
            <th scope="col">Date (IST)</th>
            <th scope="col">Planet</th>
            <th scope="col">What changes</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e, i) => (
            <tr
              key={e.planet + e.type + +e.at}
              className={e.at < now ? 'past' : i === next ? 'next' : undefined}
            >
              <td>
                {shortDate(e.at)}
                <small>{shortTime(e.at)}</small>
              </td>
              <td>
                <span className="ex-planet">
                  <PlanetImage planet={e.planet} size={28} />
                  {planetName(e.planet)}
                </span>
              </td>
              <td>
                {'to' in e
                  ? `${e.backward ? 'Moves back into' : 'Enters'} ${rashis[e.to]}`
                  : `Turns ${e.type} in ${rashis[e.rashi]}`}
                {i === next && <span className="ex-tag">Next</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function TransitIndex() {
  const [year, setYear] = useState(() => Number(indiaDate().slice(0, 4)));
  const stays = useCalculated(() => transitMenu.map((p) => currentStay(p.slug)), []);
  return (
    <>
      <PageIntro
        eyebrow="GOCHAR"
        title="Planetary transits,"
        accent="calculated live."
        aside={<GocharWheel link={false} />}
      >
        <p>
          Gochar is the movement of the nine grahas through the zodiac. See where each planet is
          now, when it moves, and what it means for your Moon sign.
        </p>
      </PageIntro>
      <section className="ex-section light">
        <div className="wrap">
          <h2>Where the planets are today</h2>
          <div className="ex-grid three">
            {transitMenu.map((p, i) => {
              const stay = stays?.[i];
              return (
                <a className="ex-card transit-card" key={p.slug} href={'/transit/' + p.slug}>
                  <PlanetImage planet={p.slug} size={64} />
                  <div>
                    <span>{p.sanskrit}</span>
                    <h3>
                      {p.title}
                      {stay && ` in ${rashis[stay.rashi]}`}
                    </h3>
                    <p>
                      {stay
                        ? `${dms(stay.degree)}${stay.retrograde ? ' · Retrograde' : ''}`
                        : 'Calculating…'}
                      <br />
                      {stay && until(stay)}
                    </p>
                  </div>
                  <ArrowUpRight size={18} />
                </a>
              );
            })}
          </div>
        </div>
      </section>
      <section className="ex-section">
        <div className="wrap">
          <div className="ex-heading">
            <div>
              <h2>Transit calendar {year}</h2>
              <p>Every sign change and retrograde, apart from the fast-moving Moon.</p>
            </div>
            <YearSwitch year={year} onChange={setYear} />
          </div>
          <Events year={year} />
        </div>
      </section>
      <GuidanceNote>Positions use the sidereal zodiac with the Lahiri ayanamsa.</GuidanceNote>
    </>
  );
}
function PlanetTransit({ planet }: { planet: Planet }) {
  const [year, setYear] = useState(() => Number(indiaDate().slice(0, 4)));
  const [sign, setSign] = useState(0);
  const stay = useCalculated(() => currentStay(planet), [planet]);
  const profile = profiles[planet];
  const item = transitMenu.find((p) => p.slug === planet)!;
  const moon = planet === 'moon';
  const article = planet === 'sun' || moon ? 'the ' : '';
  return (
    <>
      <PageIntro
        parent={['/transit', 'Transit']}
        eyebrow={item.sanskrit.toUpperCase()}
        title={item.title + ' transit'}
        accent={stay ? `in ${rashis[stay.rashi]}.` : ''}
        aside={
          <div className="planet-now">
            <PlanetImage planet={planet} size={176} />
            {stay ? (
              <dl>
                <div>
                  <dt>Position</dt>
                  <dd>
                    {dms(stay.degree)} {rashis[stay.rashi]}
                  </dd>
                </div>
                <div>
                  <dt>Nakshatra</dt>
                  <dd>{nakshatras[stay.nakshatra.index]}</dd>
                </div>
                <div>
                  <dt>Entered</dt>
                  <dd>{stay.since ? shortDate(stay.since) : '–'}</dd>
                </div>
                <div>
                  <dt>Moves to {stay.next === null ? 'next sign' : rashis[stay.next]}</dt>
                  <dd>{stay.until ? shortDate(stay.until) : '–'}</dd>
                </div>
                <div>
                  <dt>Motion</dt>
                  <dd>{stay.retrograde ? 'Retrograde' : 'Direct'}</dd>
                </div>
              </dl>
            ) : (
              <p role="status">Calculating…</p>
            )}
          </div>
        }
      >
        <p>{profile.intro}</p>
        <p className="ex-pace">
          {item.title} stays in a sign for {profile.pace}.
        </p>
      </PageIntro>
      <section className="ex-section light">
        <div className="wrap">
          <h2>
            What it means for your <em>Moon sign</em>
          </h2>
          <p className="ex-lead">
            Choose your Rashi. Not sure?{' '}
            <a href="/calculators/moon-sign">Find your Moon sign</a>.
          </p>
          <div className="sign-picker" role="group" aria-label="Moon sign">
            {rashis.map((name, i) => (
              <button type="button" key={name} aria-pressed={i === sign} onClick={() => setSign(i)}>
                <ZodiacGlyph sign={i} size={26} />
                {name}
              </button>
            ))}
          </div>
          {stay && (
            <SignEffect planet={planet} sign={sign} house={houseFrom(sign, stay.rashi)} />
          )}
          <h3 className="ex-subhead">All 12 signs at a glance</h3>
          <div className="ex-grid three">
            {stay &&
              rashis.map((name, i) => {
                const house = houseFrom(i, stay.rashi);
                return (
                  <article className="ex-card" key={name}>
                    <div className="ex-card-head">
                      <ZodiacGlyph sign={i} size={26} />
                      <h3>
                        {name}
                        <small>{rashiSanskrit[i]}</small>
                      </h3>
                      <Verdict good={isFavourable(planet, house)} />
                    </div>
                    <p>{effects[planet][house - 1]}</p>
                    <small className="ex-house">House {house} from the Moon</small>
                  </article>
                );
              })}
          </div>
        </div>
      </section>
      <section className="ex-section">
        <div className="wrap ex-columns">
          <div>
            <h2>{moon ? 'The Moon’s next moves' : `${item.title} transit dates`}</h2>
            {moon ? (
              <MoonDates />
            ) : (
              <>
                <YearSwitch year={year} onChange={setYear} />
                <Events year={year} planets={[planet]} />
              </>
            )}
          </div>
          <div className="ex-panel">
            <h3>Using this transit at work</h3>
            <p>
              <strong>Good areas to plan:</strong> {profile.work}
            </p>
            <p>
              <strong>Advice:</strong> {profile.advice}
            </p>
            <p>
              <strong>Supportive houses:</strong> {profile.favourable.join(', ')} from your Moon
              sign.
            </p>
            {planet in retrogradeNotes && (
              <p>
                <strong>When retrograde:</strong>{' '}
                {retrogradeNotes[planet as keyof typeof retrogradeNotes]}
              </p>
            )}
          </div>
        </div>
      </section>
      <section className="ex-section light slim">
        <div className="wrap">
          <h2>Other transits</h2>
          <div className="planet-links">
            {transitMenu
              .filter((p) => p.slug !== planet)
              .map((p) => (
                <a key={p.slug} href={'/transit/' + p.slug}>
                  <PlanetImage planet={p.slug} size={40} />
                  {p.title}
                </a>
              ))}
          </div>
        </div>
      </section>
      <GuidanceNote>
        Houses are counted from your Moon sign, the traditional way to read {article}
        {item.title}’s Gochar.
      </GuidanceNote>
    </>
  );
}
export function Verdict({ good }: { good: boolean }) {
  return <span className={'ex-verdict ' + (good ? 'good' : 'care')}>{good ? 'Supportive' : 'Take care'}</span>;
}
function SignEffect({ planet, sign, house }: { planet: Planet; sign: number; house: number }) {
  return (
    <div className="sign-effect" aria-live="polite">
      <ZodiacGlyph sign={sign} size={54} />
      <div>
        <div className="ex-card-head">
          <h3>
            {rashis[sign]}: {planetName(planet)} in house {house}
          </h3>
          <Verdict good={isFavourable(planet, house)} />
        </div>
        <p>{effects[planet][house - 1]}</p>
        <a className="textlink" href={'/horoscope/daily/' + rashis[sign].toLowerCase()}>
          Today’s {rashis[sign]} horoscope
          <ArrowRight size={16} />
        </a>
      </div>
    </div>
  );
}
function MoonDates() {
  const stays = useCalculated(() => {
    // Follow the Moon from stay to stay for about a fortnight.
    const list: Stay[] = [];
    let at = new Date();
    for (let i = 0; i < 7; i++) {
      const stay = currentStay('moon', at);
      list.push(stay);
      at = new Date(+stay.until! + 60000);
    }
    return list;
  }, []);
  if (!stays) return <p role="status">Calculating…</p>;
  const when = (d: Date) => `${india(d, { weekday: 'short', day: 'numeric', month: 'short' })}, ${shortTime(d)}`;
  return (
    <div className="ex-table">
      <table>
        <thead>
          <tr>
            <th scope="col">Moon in</th>
            <th scope="col">From (IST)</th>
            <th scope="col">To (IST)</th>
          </tr>
        </thead>
        <tbody>
          {stays.map((s, i) => (
            <tr key={+s.until!} className={i ? undefined : 'next'}>
              <td>
                {rashis[s.rashi]}
                {!i && <span className="ex-tag">Now</span>}
              </td>
              <td>{when(s.since!)}</td>
              <td>{when(s.until!)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
