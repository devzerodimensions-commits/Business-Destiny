'use client';
import { useEffect, useState, type FormEvent } from 'react';
import type { Kundali } from '@grahan/vedic';
import { KundaliGuide, KundaliAccuracy } from './kundali-guide';
import PersonalReading from './personal-reading';
import { BirthChart } from './birth-chart';
import { CityOptions } from './city-options';
import { MuhuratFinder, PanchangDetails } from './panchang-details';
import {
  CalendarDays,
  CalendarCheck,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Printer,
  Sparkles,
} from 'lucide-react';
import {
  cities,
  rashis,
  nakshatras,
  grahas,
  indiaDate,
  calculateBirthChart,
  getCity,
} from '@/lib/vedic-astrology.mjs';
const dateLabel = (value: string) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value + 'T12:00:00+05:30'));
export default function PanchangTools() {
  const [date, setDate] = useState(indiaDate);
  const [city, setCity] = useState('ahmedabad');
  useEffect(() => {
    let lastToday = indiaDate();
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      const now = new Date();
      const today = indiaDate(now);
      if (today !== lastToday) {
        const previousToday = lastToday;
        setDate((selected) => (selected === previousToday ? today : selected));
        setToday(today);
        lastToday = today;
      }
      clearTimeout(timer);
      const nextMidnight =
        new Date(today + 'T00:00:00+05:30').getTime() + 86400000;
      timer = setTimeout(
        refresh,
        Math.max(1000, nextMidnight - now.getTime() + 500),
      );
    };
    refresh();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  type Tab = 'panchang' | 'muhurat' | 'janmakshar';
  const [tab, setTab] = useState<Tab>(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash.slice(1) : '';
    return hash === 'janmakshar' || hash === 'muhurat' ? hash : 'panchang';
  });
  const [today, setToday] = useState(indiaDate);
  useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash.slice(1);
      if (hash === 'janmakshar' || hash === 'muhurat' || hash === 'panchang') setTab(hash);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const [birth, setBirth] = useState<{
    chart: Kundali;
    name: string;
    date: string;
    time: string;
    city: string;
  } | null>(null);
  const [birthError, setBirthError] = useState('');
  const [selectedHouse, setSelectedHouse] = useState(1);
  function changeDay(delta: number) {
    const d = new Date(date + 'T12:00:00Z');
    if (!Number.isFinite(d.getTime())) return;
    d.setUTCDate(d.getUTCDate() + delta);
    const next = d.toISOString().slice(0, 10);
    if (next >= '1900-01-01' && next <= '2100-12-31') setDate(next);
  }
  function createBirth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBirthError('');
    setBirth(null);
    setSelectedHouse(1);
    const f = new FormData(e.currentTarget);
    const value = (key: string) => String(f.get(key) || '');
    try {
      setBirth({
        chart: calculateBirthChart(value('date'), value('time'), value('city')),
        name: value('name'),
        date: value('date'),
        time: value('time'),
        city: value('city'),
      });
    } catch (e) {
      setBirthError((e as Error).message);
    }
  }
  return (
    <article className="gu-page" lang="en">
      <div className="gu-intro wrap">
        <a href="/" className="textlink">
          ← Home
        </a>
        <div className="eyebrow">BUSINESS DESTINY · VEDIC TOOLS</div>
        <h1>
          Panchang, <em>Muhurat</em> and Janmakshar
        </h1>
        <p>
          See today’s good and bad timings in simple words, find a muhurat for your business, property or vehicle,
          and create your personal Kundali.
        </p>
        <div className="gu-tabs" role="tablist" aria-label="Panchang, Muhurat and Janmakshar">
          <button
            id="panchang-tab"
            role="tab"
            aria-controls="panchang-panel"
            aria-selected={tab === 'panchang'}
            onClick={() => {
              setTab('panchang');
              history.replaceState(null, '', '#panchang');
            }}
          >
            <CalendarDays size={19} />
            Panchang
          </button>
          <button
            id="muhurat-tab"
            role="tab"
            aria-controls="muhurat-panel"
            aria-selected={tab === 'muhurat'}
            onClick={() => {
              setTab('muhurat');
              history.replaceState(null, '', '#muhurat');
            }}
          >
            <CalendarCheck size={19} />
            Muhurat
          </button>
          <button
            id="janmakshar-tab"
            role="tab"
            aria-controls="janmakshar-panel"
            aria-selected={tab === 'janmakshar'}
            onClick={() => {
              setTab('janmakshar');
              history.replaceState(null, '', '#janmakshar');
            }}
          >
            <Sparkles size={19} />
            Janmakshar
          </button>
        </div>
      </div>
      {tab === 'panchang' ? (
        <section
          className="gu-content wrap"
          id="panchang-panel"
          role="tabpanel"
          aria-labelledby="panchang-tab"
        >
          <div className="gu-toolbar">
            <label>
              Date
              <input
                type="date"
                value={date}
                min="1900-01-01"
                max="2100-12-31"
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label>
              City
              <select value={city} onChange={(e) => setCity(e.target.value)}>
                <CityOptions places={cities} />
              </select>
            </label>
            <div className="gu-day-buttons">
              <button aria-label="Previous day" onClick={() => changeDay(-1)}>
                <ChevronLeft />
              </button>
              <button onClick={() => setDate(indiaDate())}>Today’s Panchang</button>
              <button aria-label="Next day" onClick={() => changeDay(1)}>
                <ChevronRight />
              </button>
            </div>
          </div>
          <PanchangDetails date={date} city={city} />
        </section>
      ) : tab === 'muhurat' ? (
        <section
          className="gu-content wrap"
          id="muhurat-panel"
          role="tabpanel"
          aria-labelledby="muhurat-tab"
        >
          <div className="pd-muhurat-intro">
            <span className="eyebrow">FIND A GOOD DATE</span>
            <h2>Muhurat finder</h2>
            <p>
              Choose what you are planning and the month. We list the dates and times when the Nakshatra, Tithi and
              weekday suit that work, with the bad periods of the day already taken out.
            </p>
          </div>
          <MuhuratFinder city={city} setCity={setCity} today={today} />
        </section>
      ) : (
        <section
          className="gu-content wrap"
          id="janmakshar-panel"
          role="tabpanel"
          aria-labelledby="janmakshar-tab"
        >
          <div className="gu-birth-layout">
            <div>
              <span className="eyebrow">YOUR PERSONAL KUNDALI</span>
              <h2>Enter your birth details</h2>
              <p>
                See your ascendant, Moon sign, Nakshatra and planetary positions from your date,
                exact time and place of birth.
              </p>
              <form
                className="gu-birth-form"
                onSubmit={createBirth}
                onChange={() => {
                  setBirth(null);
                  setBirthError('');
                }}
              >
                <label>
                  Name (optional)
                  <input name="name" maxLength={100} placeholder="Your name" />
                </label>
                <div className="gu-form-row">
                  <label>
                    Date of birth
              <input
                      name="date"
                      type="date"
                      min="1900-01-01"
                      max={indiaDate()}
                      required
                    />
                  </label>
                  <label>
                    Time of birth
                    <input name="time" type="time" required />
                  </label>
                </div>
                <label>
                  Place of birth
                  <select name="city" required defaultValue="ahmedabad">
                    <CityOptions places={cities} />
                  </select>
                </label>
                <p className="gu-note">
                  An accurate birth time is needed. The calculation uses the centre of the selected
                  city. Your details are calculated on this device only; they are not sent or
                  stored.
                </p>
                <button className="button">
                  Create Janmakshar <ArrowRight size={18} />
                </button>
                {birthError && (
                  <p className="error" role="alert">
                    {birthError}
                  </p>
                )}
              </form>
            </div>
            <div className="gu-birth-preview">
              {birth ? (
                <>
                  <span className="eyebrow">BIRTH CHART (RASHI KUNDALI)</span>
                  <h3>{birth.name || 'Your Janmakshar'}</h3>
                  <p>
                    {dateLabel(birth.date)} · {birth.time} ·{' '}
                    {getCity(birth.city).name}
                  </p>
                  <BirthChart
                    bhavas={birth.chart.bhavas}
                    selected={selectedHouse}
                    onSelect={setSelectedHouse}
                  />
                  <small>
                    The numbers show the sign (1 = Aries). Planets are shown in their houses.
                  </small>
                  <a className="button outline reading-jump" href="#personal-reading">See the notes on strengths and relationships ↓</a>
                  <KundaliGuide
                    chart={birth.chart}
                    selected={selectedHouse}
                    onSelect={setSelectedHouse}
                  />
                </>
              ) : (
                <>
                  <Sparkles size={48} strokeWidth={1} />
                  <h3>Your Janmakshar starts here</h3>
                  <p>Fill in your birth details to see your Kundali, ascendant and planetary positions.</p>
                  <div className="gu-empty-orbit" aria-hidden="true">
                    ✦
                  </div>
                </>
              )}
            </div>
          </div>
          {birth && (
            <div className="gu-birth-results" aria-live="polite">
              <PersonalReading chart={birth.chart} />
              <div className="gu-summary">
                <div>
                  <span>Ascendant (Lagna)</span>
                  <h3>{rashis[birth.chart.lagna.rashi]}</h3>
                </div>
                <div>
                  <span>Moon sign (Rashi)</span>
                  <h3>{rashis[birth.chart.grahas[1].rashi]}</h3>
                </div>
                <div>
                  <span>Birth Nakshatra</span>
                  <h3>{nakshatras[birth.chart.grahas[1].nakshatra.index]}</h3>
                  <small>
                    Pada {birth.chart.grahas[1].nakshatra.pada}
                  </small>
                </div>
              </div>
              <h2>Planetary positions</h2>
              <div className="gu-table-scroll">
                <table>
                  <caption className="sr-only">
                    Signs and houses of the planets at birth
                  </caption>
                  <thead>
                    <tr>
                      <th>Planet</th>
                      <th>Sign</th>
                      <th>Degree</th>
                      <th>House</th>
                      <th>Nakshatra</th>
                    </tr>
                  </thead>
                  <tbody>
                    {birth.chart.grahas.map((g) => (
                      <tr key={g.graha}>
                        <th>
                          {grahas[g.graha]}
                          {g.retrograde ? ' (Retrograde)' : ''}
                        </th>
                        <td>{rashis[g.rashi]}</td>
                        <td>
                          {new Intl.NumberFormat('en-IN', {
                            maximumFractionDigits: 2,
                          }).format(g.degreeInRashi)}
                          °
                        </td>
                        <td>{g.bhava}</td>
                        <td>{nakshatras[g.nakshatra.index]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="gu-note">
                Lahiri ayanamsa · whole-sign houses · mean Rahu and Ketu. This Janmakshar is based on
                calculation. For a detailed traditional interpretation, you can consult Tejas
                Parikh.
              </p>
              <KundaliAccuracy chart={birth.chart} />
              <div className="actions">
                <button
                  className="button outline gu-print"
                  onClick={() => window.print()}
                >
                  <Printer size={17} />
                  Print / save as PDF
                </button>
                <a className="button" href="/?service=Janmakshar#contact">
                  Request a consultation <ArrowRight size={17} />
                </a>
              </div>
            </div>
          )}
        </section>
      )}
      <div className="gu-bottom wrap">
        <p>
          Business Destiny · Traditional knowledge, and a thoughtful start for your questions.
        </p>
        <small>
          Calculation source:{' '}
          <a
            href="https://github.com/svarbhanu/grahan"
            target="_blank"
            rel="noreferrer"
          >
            Grahan
          </a>
        </small>
      </div>
    </article>
  );
}
