'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Baby,
  BookOpen,
  CalendarDays,
  Car,
  ChartPie,
  CircleAlert,
  Compass,
  Flame,
  Gem,
  Grid3x3,
  Hash,
  Heart,
  HeartHandshake,
  History,
  Languages,
  Layers,
  LockKeyhole,
  Moon,
  Mountain,
  Orbit,
  Palette,
  Printer,
  Sparkles,
  Star,
  Flower2,
} from 'lucide-react';
import { indiaDate, places, rashis } from '@/lib/vedic-astrology.mjs';
import { calculators, findCalculator } from '@/lib/calculators.mjs';
import { calculatorCategories } from '@/lib/site-menus.mjs';
import { BirthChart, type ChartHouse } from './birth-chart';
import { CityOptions } from './city-options';
import { GuidanceNote, PageIntro } from './transit-pages';
import { shiftDay } from '@/lib/horoscope.mjs';

const icons: Record<string, typeof Star> = {
  chart: ChartPie,
  rings: HeartHandshake,
  moon: Moon,
  star: Star,
  layers: Layers,
  ring: Orbit,
  nodes: Sparkles,
  book: BookOpen,
  lamp: Flower2,
  bead: Gem,
  timeline: History,
  peaks: Mountain,
  numbers: Hash,
  letters: Languages,
  compass: Compass,
  calendar: CalendarDays,
  grid: Grid3x3,
  alert: CircleAlert,
  palette: Palette,
  car: Car,
  heart: Heart,
  flame: Flame,
  baby: Baby,
};
type Calculator = {
  slug: string;
  title: string;
  short: string;
  category: string;
  icon: string;
  about: string;
  fields: (string | { key?: string; type?: string; label?: string; required?: boolean; heading?: string })[];
  run: (v: Record<string, string>) => Result;
};
type Block = { type: string; title?: string } & Record<string, any>;
type Result = {
  label: string;
  headline: string;
  summary: string;
  blocks: Block[];
  link?: string[];
};
const list = calculators as unknown as Calculator[];

export function CalculatorPages({ path }: { path: string }) {
  const slug = path.split('/')[2];
  const calculator = slug && (findCalculator(slug) as unknown as Calculator | undefined);
  if (calculator) return <CalculatorPage key={slug} calculator={calculator} />;
  return (
    <>
      <PageIntro
        eyebrow="FREE CALCULATORS"
        title={slug ? 'Calculator not found.' : `${list.length} free calculators.`}
        accent={slug ? '' : 'No sign-up.'}
      >
        <p>
          Kundli, matching, numerology, lucky dates and more. No phone number or email needed, and
          your birth details stay on your device.
        </p>
      </PageIntro>
      {calculatorCategories.map((category, i) => (
        <section className={'ex-section' + (i % 2 ? '' : ' light')} key={category}>
          <div className="wrap">
            <h2>{category}</h2>
            <CalculatorCards items={list.filter((c) => c.category === category)} />
          </div>
        </section>
      ))}
      <GuidanceNote />
    </>
  );
}
function CalculatorCards({ items }: { items: Calculator[] }) {
  return (
    <div className="ex-grid four">
      {items.map((c) => {
        const Icon = icons[c.icon];
        return (
          <a className="ex-card ex-link" key={c.slug} href={'/calculators/' + c.slug}>
            <Icon size={30} strokeWidth={1.4} />
            <h3>{c.title}</h3>
            <p>{c.short}</p>
            <span>
              Calculate
              <ArrowUpRight size={16} />
            </span>
          </a>
        );
      })}
    </div>
  );
}
const labels: Record<string, string> = {
  name: 'Full name',
  date: 'Date of birth',
  time: 'Time of birth',
  place: 'Place of birth',
  gender: 'Gender',
  child: 'Gender',
  year: 'Year',
  month: 'Month',
  vehicle: 'Last 1 to 4 digits of the plate',
  letter: 'First letter',
  rashi: 'Moon sign (Rashi)',
  religion: 'Faith',
};
function Field({
  field,
  value,
  onChange,
}: {
  field: { key: string; type: string; label?: string; required?: boolean };
  value: string;
  onChange: (v: string) => void;
}) {
  const { key, type } = field;
  const optional = (type === 'name' && !field.required) || ['letter', 'rashi', 'religion', 'child'].includes(type);
  const label = field.label || labels[type];
  const common = {
    name: key,
    value,
    required: !optional,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  };
  const choose = (options: [string, string][]) => (
    <select {...common}>
      {options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  );
  return (
    <label>
      <span>
        {label}
        {type === 'name' && optional && <small> (optional)</small>}
      </span>
      {type === 'place' ? (
        <select {...common}>
          <CityOptions places={places} />
        </select>
      ) : type === 'gender' ? (
        choose([
          ['male', 'Male'],
          ['female', 'Female'],
        ])
      ) : type === 'child' ? (
        choose([
          ['', 'Any'],
          ['boy', 'Boy'],
          ['girl', 'Girl'],
        ])
      ) : type === 'letter' ? (
        choose([['', 'Any letter'], ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((l): [string, string] => [l, l])])
      ) : type === 'rashi' ? (
        choose([['', 'Any Rashi'], ...rashis.map((r, i): [string, string] => [String(i), r])])
      ) : type === 'religion' ? (
        choose([
          ['', 'Any'],
          ['hindu', 'Hindu'],
          ['jain', 'Jain'],
          ['sikh', 'Sikh'],
          ['muslim', 'Muslim'],
          ['christian', 'Christian'],
        ])
      ) : (
        <input
          {...common}
          type={{ date: 'date', time: 'time', year: 'number', month: 'month' }[type] || 'text'}
          {...(type === 'date' ? { min: '1900-01-01', max: indiaDate() } : {})}
          {...(type === 'year' ? { min: 1900, max: 2100 } : {})}
          {...(type === 'month' ? { placeholder: 'YYYY-MM', pattern: '\\d{4}-\\d{2}' } : {})}
          {...(type === 'vehicle'
            ? { inputMode: 'numeric' as const, pattern: '[0-9]{1,4}', maxLength: 4, placeholder: 'e.g. 4521' }
            : {})}
          {...(type === 'name' ? { maxLength: 80, autoComplete: 'off' } : {})}
        />
      )}
    </label>
  );
}
function CalculatorPage({ calculator }: { calculator: Calculator }) {
  const fields = calculator.fields.map((f) => (typeof f === 'string' ? { key: f, type: f } : f));
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      fields
        .filter((f) => f.key)
        .map((f) => [
          f.key!,
          { place: 'ahmedabad', gender: 'male', year: indiaDate().slice(0, 4), month: indiaDate().slice(0, 7) }[
            f.type!
          ] ?? '',
        ]),
    ),
  );
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (result) heading.current?.focus();
  }, [result]);
  function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    // Let the button repaint first: Sade Sati takes about a second.
    setTimeout(() => {
      try {
        setResult(calculator.run(values));
      } catch (e) {
        setResult(null);
        setError((e as Error).message);
      }
      setBusy(false);
    }, 30);
  }
  const Icon = icons[calculator.icon];
  const birth = fields.some((f) => f.type === 'time');
  const related = list
    .filter((c) => c.category === calculator.category && c.slug !== calculator.slug)
    .slice(0, 4);
  return (
    <>
      <PageIntro
        parent={['/calculators', 'Free Calculators']}
        eyebrow={calculator.category.toUpperCase()}
        title={calculator.title}
      >
        <p>{calculator.short}</p>
      </PageIntro>
      <section className="ex-section light calc-section">
        <div className="wrap calc-layout">
          <form className="calc-form" onSubmit={submit}>
            <div className="calc-form-head">
              <Icon size={28} strokeWidth={1.4} />
              <h2>Enter details</h2>
            </div>
            {fields.map((f, i) =>
              f.key ? (
                <Field
                  key={f.key}
                  field={f as { key: string; type: string }}
                  value={values[f.key]}
                  onChange={(v) => setValues({ ...values, [f.key!]: v })}
                />
              ) : (
                <h3 key={i}>{'heading' in f ? f.heading : ''}</h3>
              ),
            )}
            <button className="button" disabled={busy}>
              {busy ? 'Calculating…' : 'Calculate'}
              <ArrowRight size={17} />
            </button>
            {error && (
              <p role="alert" className="calc-error">
                {error}
              </p>
            )}
            <p className="calc-privacy">
              <LockKeyhole size={16} />
              Worked out on your device. Nothing you type here is sent or saved.
            </p>
          </form>
          <div className="calc-result">
            {result ? (
              <>
                <div className="calc-answer">
                  <span>{result.label}</span>
                  <h2 ref={heading} tabIndex={-1}>
                    {result.headline}
                  </h2>
                  <p>{result.summary}</p>
                </div>
                {result.blocks.map((b, i) => (
                  <BlockView key={i} block={b} />
                ))}
                <div className="calc-actions">
                  {result.link && (
                    <a className="button" href={result.link[0]}>
                      {result.link[1]}
                      <ArrowUpRight size={17} />
                    </a>
                  )}
                  <button type="button" className="button outline" onClick={() => window.print()}>
                    <Printer size={17} />
                    Print
                  </button>
                </div>
              </>
            ) : (
              <div className="calc-about">
                <Icon size={76} strokeWidth={0.9} />
                <h2>How it works</h2>
                <p>{calculator.about}</p>
                {birth && (
                  <p>
                    Use the time on the birth certificate if you can. A few minutes can change the
                    ascendant. Choose the nearest city if yours is not listed.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
        {result && (
          <div className="wrap">
            <p className="calc-method">
              <strong>How it works:</strong> {calculator.about}
            </p>
          </div>
        )}
      </section>
      <section className="ex-section">
        <div className="wrap">
          <div className="ex-heading">
            <h2>Related calculators</h2>
            <a className="textlink" href="/calculators">
              All {list.length} calculators
              <ArrowRight size={16} />
            </a>
          </div>
          <CalculatorCards items={related} />
        </div>
      </section>
      <GuidanceNote />
    </>
  );
}
function BlockView({ block: b }: { block: Block }) {
  const heading = b.title && <h3>{b.title}</h3>;
  if (b.type === 'facts')
    return (
      <div className="calc-block">
        {heading}
        <dl className="calc-facts">
          {b.items.map(([label, value]: [string, string], i: number) => (
            <div key={i}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  if (b.type === 'text')
    return (
      <div className="calc-block">
        {heading}
        <p>{b.text}</p>
      </div>
    );
  if (b.type === 'list')
    return (
      <div className="calc-block">
        {heading}
        <ul className="ex-list">
          {b.items.map((i: string) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    );
  if (b.type === 'table')
    return (
      <div className="calc-block">
        {heading}
        <div className="ex-table">
          <table>
            <thead>
              <tr>
                {b.head.map((h: string, i: number) => (
                  <th scope="col" key={i}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((row: (string | number)[], i: number) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  if (b.type === 'chart')
    return (
      <div className="calc-block calc-chart">
        {heading}
        <BirthChart bhavas={b.bhavas as ChartHouse[]} label={b.title} />
        <small>Numbers are signs: 1 Aries to 12 Pisces. The top diamond is the first house.</small>
      </div>
    );
  if (b.type === 'meter')
    return (
      <div className="calc-meter" aria-hidden="true">
        <span style={{ width: (b.value / b.max) * 100 + '%' }} />
      </div>
    );
  if (b.type === 'colours')
    return (
      <div className="calc-block">
        {heading}
        <ul className="calc-colours">
          {b.items.map(([name, hex]: [string, string]) => (
            <li key={name}>
              <span style={{ background: hex }} />
              {name}
            </li>
          ))}
        </ul>
      </div>
    );
  if (b.type === 'letters')
    return (
      <div className="calc-block">
        {heading}
        <ul className="calc-letters">
          {b.items.map(([letter, value]: [string, number], i: number) => (
            <li key={i}>
              {letter}
              <small>{value}</small>
            </li>
          ))}
        </ul>
      </div>
    );
  if (b.type === 'days')
    return (
      <div className="calc-block">
        {heading}
        <div className="calc-days">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <small key={d}>{d}</small>
          ))}
          {b.days.map((d: { day: number; weekday: number; number: number; relation: string }) => (
            <span
              key={d.day}
              className={d.relation === b.highlight ? b.highlight : undefined}
              style={d.day === 1 ? { gridColumnStart: d.weekday + 1 } : undefined}
              title={`${shiftDay(b.month + '-01', d.day - 1)}: root number ${d.number}, ${d.relation}`}
            >
              {d.day}
              <small>{d.number}</small>
            </span>
          ))}
        </div>
        <small>The small figure is the root number of each date.</small>
      </div>
    );
  if (b.type === 'grid')
    return (
      <div className="calc-block">
        {heading}
        <div className="calc-grid">
          {b.cells.map((c: { number: number; count: number }) => (
            <span
              key={c.number}
              className={c.count ? 'on' : ''}
              aria-label={`${c.number}: ${c.count ? c.count + ' time' + (c.count > 1 ? 's' : '') : 'missing'}`}
            >
              {c.count ? String(c.number).repeat(c.count) : c.number}
            </span>
          ))}
        </div>
      </div>
    );
  if (b.type === 'periods')
    return (
      <div className="calc-block">
        {heading}
        <ol className="calc-periods">
          {b.items.map(
            (p: { label: string; range?: string; text: string; active?: boolean; bright?: boolean }, i: number) => (
              <li key={i} className={(p.active ? 'active ' : '') + (p.bright ? 'bright' : '')}>
                <strong>
                  {p.label}
                  {p.active && <span className="ex-tag">{/^\d{4}/.test(p.label) ? 'Chosen' : 'Now'}</span>}
                  {p.bright && (
                    <span className="ex-tag gold">
                      <Star size={11} /> Memorable
                    </span>
                  )}
                </strong>
                {p.range && <span>{p.range}</span>}
                <p>{p.text}</p>
              </li>
            ),
          )}
        </ol>
      </div>
    );
  if (b.type === 'names')
    return (
      <ul className="calc-names">
        {b.items.map((n: { name: string; faith: string; gender: string }) => (
          <li key={n.name + n.faith + n.gender}>
            {n.name}
            <small>
              {n.gender} · {n.faith}
            </small>
          </li>
        ))}
      </ul>
    );
  return null;
}
