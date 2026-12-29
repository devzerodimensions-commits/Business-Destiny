'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, Check, Clock, FileText, LockKeyhole, MapPin } from 'lucide-react';
import { api, type Content, type Product } from './page';
import { Ornament } from './reading-parts';
import { emailRequired, findProduct, orderNeeds, priceText } from '@/lib/catalogue.mjs';
import { calculatorCategories, calculatorImage, calculatorMenu } from '@/lib/site-menus.mjs';
import './packages.css';

export default function PackagePages({ path, c, preview }: { path: string; c: Content; preview: boolean }) {
  const [, area, id] = path.split('/');
  return (
    <div className="rs pk">
      {area === 'order' ? (
        <OrderPage key={id} id={id} c={c} preview={preview} />
      ) : area === 'destiny-reports' ? (
        <DestinyReports c={c} preview={preview} />
      ) : area === 'lakshya-reports' ? (
        <LakshyaReports c={c} preview={preview} />
      ) : area === 'consultation' ? (
        <Consultation c={c} preview={preview} />
      ) : (
        <AstroTools c={c} preview={preview} />
      )}
    </div>
  );
}
const visible = <T extends { visible: boolean }>(items: T[]) => items.filter((i) => i.visible);
const orderHref = (item: Product, preview: boolean) => '/order/' + item.id + (preview ? '?preview=1' : '');
function Banner({ title, text }: { title: string; text: string }) {
  return (
    <header className="rs-banner centred pk-banner">
      <div className="wrap">
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
    </header>
  );
}
function Price({ c, item, area }: { c: Content; item: Product; area: string }) {
  return <span className="pk-price">{priceText(c.catalogue, { item, area })}</span>;
}
function Steps({ steps, note }: { steps: string[][]; note?: string }) {
  return (
    <section className="pk-steps">
      <div className="wrap">
        <h2>How it works</h2>
        <Ornament />
        <ol>
          {steps.map(([title, text]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        {note && <p className="pk-note">{note}</p>}
      </div>
    </section>
  );
}
const reportSteps = [
  ['Send your details', 'Choose a report and fill in one short form. No payment is taken on this website.'],
  ['We confirm with you', 'We call or message you to check the details, the fee and how to pay.'],
  ['Receive your PDF', 'Your report is prepared from your own chart and sent to your email.'],
];

function AstroTools({ c, preview }: { c: Content; preview: boolean }) {
  const { tools } = c.catalogue;
  const basic = visible(tools.basic);
  const premium = visible(tools.premium);
  const used = new Set(basic.map((t) => t.href));
  const more = calculatorMenu.filter((x) => !used.has('/calculators/' + x.slug));
  return (
    <>
      <Banner title={tools.title} text={tools.description} />
      {basic.length > 0 && (
        <section className="pk-section" id="basic">
          <div className="wrap">
            <div className="pk-heading">
              <h2>{tools.basicTitle}</h2>
              <span className="pk-tag">Complimentary</span>
              <p>{tools.basicNote}</p>
            </div>
            <ul className="pk-tools">
              {basic.map((t) => {
                const slug = t.href.match(/^\/calculators\/([a-z0-9-]+)$/)?.[1];
                return (
                  <li key={t.id}>
                    <a href={t.href}>
                      <img
                        src={slug ? calculatorImage(slug) : '/media/calc/lucky-dates.webp'}
                        width="720"
                        height="560"
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                      <span>
                        <strong>{t.title}</strong>
                        <span>{t.description}</span>
                      </span>
                      <ArrowRight size={18} aria-hidden="true" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
      {premium.length > 0 && (
        <section className="pk-section pk-dark" id="premium">
          <div className="wrap">
            <div className="pk-heading">
              <h2>{tools.premiumTitle}</h2>
              <span className="pk-tag">{priceText(c.catalogue, { item: { price: 0 }, area: 'tools' })}</span>
              <p>{tools.premiumNote}</p>
            </div>
            <ul className="pk-premium">
              {premium.map((item) => (
                <li key={item.id}>
                  <a href={orderHref(item, preview)}>
                    <strong>{item.title}</strong>
                    <span>{item.description}</span>
                    <span className="pk-row">
                      <Price c={c} item={item} area="tools" />
                      <b>
                        Request
                        <ArrowRight size={16} aria-hidden="true" />
                      </b>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            {tools.note && <p className="pk-note">{tools.note}</p>}
          </div>
        </section>
      )}
      {tools.showMore && more.length > 0 && (
        <section className="pk-section" id="more-tools">
          <div className="wrap">
            <div className="pk-heading">
              <h2>More free tools</h2>
              <p>Smaller calculators for numbers, names, dates and planets.</p>
            </div>
            <div className="pk-more">
              {calculatorCategories.map((category) => {
                const items = more.filter((x) => x.category === category);
                return items.length ? (
                  <div key={category}>
                    <h3>{category}</h3>
                    <ul>
                      {items.map((x) => (
                        <li key={x.slug}>
                          <a href={'/calculators/' + x.slug}>{x.title.replace(/ Calculator$/, '')}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null;
              })}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

function DestinyReports({ c, preview }: { c: Content; preview: boolean }) {
  const { reports } = c.catalogue;
  return (
    <>
      <Banner title={reports.title} text={reports.description} />
      <section className="pk-section">
        <div className="wrap pk-tiers">
          {visible(reports.items).map((item) => (
            <article key={item.id} id={item.id} className={item.featured ? 'featured' : undefined}>
              {item.featured && <span className="pk-flag">Recommended</span>}
              <h2>{item.title}</h2>
              <p>{item.description}</p>
              <div className="pk-tier-price">
                <Price c={c} item={item} area="reports" />
                {item.pages > 0 && (
                  <span>
                    <FileText size={17} aria-hidden="true" />
                    {item.pages} pages
                  </span>
                )}
              </div>
              <a className="rs-button" href={orderHref(item, preview)}>
                Get {item.title}
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
              <Features item={item} />
            </article>
          ))}
        </div>
      </section>
      <Steps steps={reportSteps} note={reports.note} />
    </>
  );
}
function Features({ item }: { item: Product }) {
  const features = item.features.split('\n').filter((f) => f.trim());
  if (!features.length) return null;
  return (
    <div className="pk-features">
      {item.includes && <strong>{item.includes}</strong>}
      <ul>
        {features.map((f) => (
          <li key={f}>
            <Check size={17} aria-hidden="true" />
            {f}
          </li>
        ))}
      </ul>
    </div>
  );
}

function LakshyaReports({ c, preview }: { c: Content; preview: boolean }) {
  const { lakshya } = c.catalogue;
  return (
    <>
      <Banner title={lakshya.title} text={lakshya.description} />
      <section className="pk-section">
        <div className="wrap pk-subjects">
          {lakshya.groups.map((group) => {
            const items = visible(group.items);
            return items.length ? (
              <section key={group.title}>
                <h2>{group.title}</h2>
                <ul>
                  {items.map((item) => (
                    <li key={item.id}>
                      <a href={orderHref(item, preview)}>
                        <span>
                          <strong>{item.title}</strong>
                          <span>{item.description}</span>
                        </span>
                        <Price c={c} item={item} area="lakshya" />
                        <ArrowRight size={18} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null;
          })}
        </div>
      </section>
      <Steps steps={reportSteps} note={lakshya.note} />
    </>
  );
}

function Consultation({ c, preview }: { c: Content; preview: boolean }) {
  const { consultation } = c.catalogue;
  return (
    <>
      <Banner title={consultation.title} text={consultation.description} />
      <section className="pk-section">
        <div className="wrap">
          <ul className="pk-sessions">
            {visible(consultation.items).map((item) => {
              const visit = item.needs.includes('site');
              const Icon = visit ? MapPin : Clock;
              return (
                <li key={item.id} id={item.id}>
                  <h2>{item.title}</h2>
                  {item.duration && (
                    <span className="pk-duration">
                      <Icon size={17} aria-hidden="true" />
                      {item.duration}
                    </span>
                  )}
                  <p>{item.description}</p>
                  <Features item={item} />
                  <Price c={c} item={item} area="consultation" />
                  <a className="rs-button" href={orderHref(item, preview)} aria-label={`${visit ? 'Request a visit' : 'Book'}: ${item.title}`}>
                    {visit ? 'Request a visit' : 'Book'}
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <Steps
        steps={[
          ['Choose your session', 'Pick a length and tell us the date and time that suit you.'],
          ['We confirm the slot', `We contact you to agree the appointment, the fee and how to pay.`],
          [`Speak to ${c.founder.name}`, 'Bring your main questions. Your birth details are studied before you talk.'],
        ]}
        note={consultation.note}
      />
    </>
  );
}

type Receipt = { reference: string; service: string; category: string; price: string };
const inputType: Record<string, string> = { date: 'date', time: 'time' };
function OrderPage({ id, c, preview }: { id: string; c: Content; preview: boolean }) {
  const product = findProduct(c.catalogue, id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (receipt) heading.current?.focus();
  }, [receipt]);
  if (!product)
    return (
      <section className="pk-section pk-done">
        <div className="wrap">
          <h1>This package is not available</h1>
          <p>It may have been renamed or removed. Please choose another one.</p>
          <a className="rs-button" href="/destiny-reports">See Destiny Reports</a>
          <a className="rs-button plain" href="/consultation">See consultations</a>
        </div>
      </section>
    );
  const { item, area, category, back } = product;
  const price = priceText(c.catalogue, product);
  const Icon = item.pages > 0 ? FileText : item.needs.includes('site') ? MapPin : Clock;
  if (receipt) {
    const digits = (c.contact.whatsapp || '').replace(/\D/g, '');
    const text = `Hello, I have requested ${receipt.service} (${receipt.category}). My reference is ${receipt.reference}.`;
    return (
      <section className="pk-section pk-done">
        <div className="wrap">
          <span className="pk-tick">
            <Check size={34} aria-hidden="true" />
          </span>
          <h1 ref={heading} tabIndex={-1}>Your request has been received</h1>
          <p>
            Thank you. We will contact you to confirm your details{receipt.price === 'On request' ? ' and share a quotation' : ', the fee and how to pay'}. No payment has been taken.
          </p>
          <dl>
            <div><dt>Reference</dt><dd className="notranslate" translate="no">{receipt.reference}</dd></div>
            <div><dt>Package</dt><dd>{receipt.service}</dd></div>
            <div><dt>Price</dt><dd>{receipt.price}</dd></div>
          </dl>
          {digits.length > 7 && (
            <a className="rs-button" href={`https://wa.me/${digits}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
              Continue on WhatsApp
              <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          )}
          <a className="rs-button plain" href="/">Back to home</a>
        </div>
      </section>
    );
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      setReceipt(await api('orders', { method: 'POST', body: JSON.stringify({ ...values, product: item.id }) }));
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const needsPlan = item.needs.includes('site');
  return (
    <section className="pk-section pk-order">
      <div className="wrap">
        <form onSubmit={submit}>
          <p className="pk-crumb">
            <a href={back + (preview ? '?preview=1' : '')}>{category}</a>
          </p>
          <h1>{area === 'consultation' ? `${item.title} consultation` : item.title}</h1>
          <fieldset>
            <legend>Your details</legend>
            <label>
              <span>Full name *</span>
              <input name="name" required maxLength={180} autoComplete="name" />
            </label>
            <label>
              <span>Mobile number *</span>
              <input name="phone" type="tel" required maxLength={40} autoComplete="tel" placeholder="+91" />
            </label>
            <label>
              <span>Email address {emailRequired(area) ? '*' : <small>(optional)</small>}</span>
              <input name="email" type="email" required={emailRequired(area)} maxLength={180} autoComplete="email" />
              {emailRequired(area) && <small>We send your PDF here</small>}
            </label>
          </fieldset>
          {(item.needs as (keyof typeof orderNeeds)[]).map((need) => (
            <fieldset key={need}>
              <legend>{orderNeeds[need].title}</legend>
              {(orderNeeds[need].fields as [string, string, string, boolean, string][]).map(([name, label, type, required, hint]) => (
                <label key={name}>
                  <span>
                    {label} {required ? '*' : <small>(optional)</small>}
                  </span>
                  <input
                    name={name}
                    type={inputType[type] || 'text'}
                    required={required}
                    maxLength={180}
                    {...(type === 'date' ? dateLimits(name) : {})}
                  />
                  {hint && <small>{hint}</small>}
                </label>
              ))}
            </fieldset>
          ))}
          <fieldset>
            <legend>Anything we should know?</legend>
            <label className="wide">
              <span>
                Your questions or notes <small>(optional)</small>
              </span>
              <textarea name="question" rows={4} maxLength={3000} />
              {needsPlan && <small>We will ask for your site plan or layout on WhatsApp or email.</small>}
            </label>
          </fieldset>
          <input name="website" tabIndex={-1} autoComplete="off" className="honeypot" aria-hidden="true" />
          <label className="pk-consent">
            <input type="checkbox" name="consent" required />
            <span>I agree that my details may be used to prepare this order and contact me about it.</span>
          </label>
          {error && <p role="alert" className="rs-error">{error}</p>}
          <button className="rs-button" disabled={busy || preview}>
            <span key={busy ? 'busy' : 'idle'}>{busy ? 'Sending…' : preview ? 'Ordering is off in preview' : 'Send my request'}</span>
          </button>
          <p className="rs-private">
            <LockKeyhole size={14} aria-hidden="true" />
            No payment is taken here. We confirm everything with you first.
          </p>
        </form>
        <aside>
          <small>{category}</small>
          <h2>{item.title}</h2>
          <span className="pk-price">{price}</span>
          {(item.pages > 0 || item.duration) && (
            <span className="pk-duration">
              <Icon size={17} aria-hidden="true" />
              {item.pages > 0 ? `${item.pages}-page PDF` : item.duration}
            </span>
          )}
          <p>{item.description}</p>
          <Features item={item} />
          {!item.price && area === 'tools' && <p className="pk-small">{c.catalogue.tools.note}</p>}
          {item.from && <p className="pk-small">This is a starting price. The final fee depends on the size and scope.</p>}
        </aside>
      </div>
    </section>
  );
}
function dateLimits(name: string) {
  const today = new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
  return name === 'preferredDate' ? { min: today } : { min: '1900-01-01', max: today };
}
