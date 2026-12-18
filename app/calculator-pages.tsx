'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, LockKeyhole, Printer, Star } from 'lucide-react';
import { indiaDate, places, rashis } from '@/lib/vedic-astrology.mjs';
import { calculators, findCalculator } from '@/lib/calculators.mjs';
import { calculatorCategories } from '@/lib/site-menus.mjs';
import { BirthChart, type ChartHouse } from './birth-chart';
import { CityOptions } from './city-options';
import { GuidanceNote } from './transit-pages';
import { CardRow, ConsultBanner, Faqs, Ornament } from './reading-parts';
import { calculatorTexts, sharedFaqs } from '@/lib/calculator-texts.mjs';
import type { Content } from './page';
import { shiftDay } from '@/lib/horoscope.mjs';

type Calculator = {
  slug: string;
  title: string;
  short: string;
  category: string;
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

const textOf = (slug: string) => calculatorTexts[slug as keyof typeof calculatorTexts];
const imageOf = (slug: string) => `/media/calc/${slug === 'favourable-alphabets-numbers' ? 'letters' : slug}.webp`;

export function CalculatorPages({ path, c }: { path: string; c: Content }) {
  const slug = path.split('/')[2];
  const calculator = slug && (findCalculator(slug) as unknown as Calculator | undefined);
  return calculator ? (
    <CalculatorPage key={slug} calculator={calculator} c={c} />
  ) : (
    <Catalogue missing={Boolean(slug)} />
  );
}
function Card({ calculator: c }: { calculator: Calculator }) {
  return (
    <a href={'/calculators/' + c.slug}>
      <span className="rs-art photo">
        <img src={imageOf(c.slug)} width="720" height="560" alt="" loading="lazy" decoding="async" />
      </span>
      <span className="rs-card-text">
        <small>{c.title}</small>
        <strong>{textOf(c.slug).hook}</strong>
        <span>{c.short}</span>
        <span className="rs-button">
          Try now for free
          <ArrowRight size={16} />
        </span>
      </span>
    </a>
  );
}
function Catalogue({ missing }: { missing: boolean }) {
  const [category, setCategory] = useState('All');
  const shown = list.filter((c) => category === 'All' || c.category === category);
  return (
    <div className="rs">
      <header className="rs-banner centred">
        <div className="wrap">
          <h1>{missing ? 'Calculator not found' : 'Understand your chart, know yourself'}</h1>
          <p>See what your planets and numbers say about love, work and purpose. {list.length} free calculators.</p>
          <div>
            <a className="rs-button" href="#all-calculators">
              Explore all calculators
            </a>
            <a className="rs-button ghost" href="/#contact">
              Consult Tejas Parikh
            </a>
          </div>
        </div>
      </header>
      <section className="rs-loved" id="all-calculators">
        <h2>Choose a Calculator</h2>
        <p>No sign-up, no phone number and no email</p>
        <div className="rs-tabs" role="group" aria-label="Kind of calculator">
          {['All', ...calculatorCategories].map((name) => (
            <button type="button" key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>
              {name}
            </button>
          ))}
        </div>
        <CardRow label="calculators" key={category}>
          {shown.map((c) => (
            <Card key={c.slug} calculator={c} />
          ))}
        </CardRow>
      </section>
      <section className="rs-explore all">
        <div className="wrap">
          <h2>
            All <span>Calculators</span>
          </h2>
          {calculatorCategories.map((name) => (
            <div className="rs-group" key={name}>
              <h3>{name}</h3>
              <div>
                {list
                  .filter((c) => c.category === name)
                  .map((c) => (
                    <a key={c.slug} href={'/calculators/' + c.slug}>
                      <img className="rs-thumb" src={imageOf(c.slug)} width="720" height="560" alt="" loading="lazy" decoding="async" />
                      <strong>{c.title}</strong>
                    </a>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      <GuidanceNote />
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
function CalculatorPage({ calculator, c }: { calculator: Calculator; c: Content }) {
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
  const copy = textOf(calculator.slug);
  const birth = fields.some((f) => f.type === 'time');
  const name = calculator.title.replace(/^Free /, '');
  const related = [
    ...list.filter((x) => x.category === calculator.category),
    ...list.filter((x) => x.category !== calculator.category),
  ]
    .filter((x) => x.slug !== calculator.slug)
    .slice(0, 8);
  const system = birth ? ['Lahiri', 'Indian standard'] : calculator.category === 'Love & family' ? ['For fun', 'No real verdict'] : ['1 to 9', 'Chaldean method'];
  if (calculator.slug === 'baby-names') system.splice(0, 2, 'By Rashi', 'Traditional letters');
  return (
    <div className="rs">
      <header className="rs-banner calc-banner">
        <div className="wrap">
          <div>
            <p className="calc-crumb">
              <a href="/calculators">Free Calculators</a> / {calculator.category}
            </p>
            <h1>{calculator.title}</h1>
            <p>{copy.line}</p>
            <ul className="calc-points">
              {[['Free', 'No sign-up'], ['Private', 'Stays with you'], system].map(([big, small]) => (
                <li key={big}>
                  <strong>{big}</strong>
                  {small}
                </li>
              ))}
            </ul>
          </div>
          <form className="calc-ticket" onSubmit={submit}>
            <h2>{name}</h2>
            <div className="rs-fields">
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
            </div>
            <button className="rs-button" disabled={busy}>
              <span key={busy ? 'busy' : 'idle'}>{busy ? 'Calculating…' : copy.cta}</span>
            </button>
            {error && (
              <p role="alert" className="rs-error">
                {error}
              </p>
            )}
            <p className="rs-private">
              <LockKeyhole size={14} />
              Worked out on your device. Nothing is sent or saved.
            </p>
          </form>
        </div>
      </header>
      {result && (
        <section className="ex-section light calc-section">
          <div className="wrap calc-result">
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
                <a className="rs-button" href={result.link[0]}>
                  {result.link[1]}
                  <ArrowUpRight size={17} />
                </a>
              )}
              <button type="button" className="rs-button plain" onClick={() => window.print()}>
                <Printer size={17} />
                Print
              </button>
            </div>
          </div>
        </section>
      )}
      <section className="rs-story">
        <div className="wrap">
          <div>
            <h2>
              What is the <span>{name}?</span>
            </h2>
            <Ornament />
            <p>{copy.what}</p>
            <h2>
              How does <span>it work?</span>
            </h2>
            <Ornament />
            <p>{copy.how}</p>
            {birth && (
              <p>Use the time on the birth certificate if you can, and choose the nearest city if yours is not listed.</p>
            )}
          </div>
          <img src={imageOf(calculator.slug)} width="720" height="560" alt="" loading="lazy" decoding="async" />
        </div>
        <div className="wrap">
          <ConsultBanner
            c={c}
            title="Is there a bigger question behind this?"
            text="Discuss your full birth chart and your plans in a personal consultation."
          />
        </div>
        <div className="wrap rs-uses">
          {copy.uses.map(([heading, text]) => (
            <div key={heading}>
              <h3>{heading}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>
      <Faqs items={[...copy.faqs, ...sharedFaqs]} />
      <section className="rs-loved">
        <h2>More Free Calculators</h2>
        <Ornament />
        <CardRow label="calculators">
          {related.map((x) => (
            <Card key={x.slug} calculator={x} />
          ))}
        </CardRow>
        <a className="rs-button" href="/calculators">
          View all {list.length} calculators
          <ArrowRight size={16} />
        </a>
      </section>
      <GuidanceNote />
    </div>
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
