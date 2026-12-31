'use client';
import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, Check, Clock, CreditCard, FileText, LockKeyhole, MapPin } from 'lucide-react';
import { api, type Content, type Product } from './page';
import { Ornament } from './reading-parts';
import { pay, usePaymentMode, type Payment, type PaymentStatus } from './razorpay';
import { emailRequired, findProduct, orderNeeds, payableOnline, priceText } from '@/lib/catalogue.mjs';
import { calculatorImage } from '@/lib/site-menus.mjs';
import { policyPages } from '@/lib/policies.mjs';
import './packages.css';

/** /packages shows every service on one page; /order/<id> is the request form.
 *  Links to the earlier separate pages open the matching part of /packages. */
export default function PackagePages({ path, c, preview }: { path: string; c: Content; preview: boolean }) {
  const [, area, id] = path.split('/');
  return (
    <div className="rs pk">
      {area === 'order' ? (
        <OrderPage key={id} id={id} c={c} preview={preview} />
      ) : (
        <Packages start={area === 'packages' ? '' : area} c={c} preview={preview} />
      )}
    </div>
  );
}
function Packages({ start, c, preview }: { start: string; c: Content; preview: boolean }) {
  const { tools, reports, lakshya, consultation } = c.catalogue;
  const online = Boolean(usePaymentMode(preview));
  const steps = online ? paidSteps : requestSteps;
  const parts = [
    { id: 'astro-tools', copy: tools, shown: visible<{ visible: boolean }>([...tools.basic, ...tools.premium]).length, body: <AstroTools c={c} preview={preview} online={online} /> },
    { id: 'destiny-reports', copy: reports, shown: visible(reports.items).length, body: <DestinyReports c={c} preview={preview} online={online} /> },
    { id: 'lakshya-reports', copy: lakshya, shown: visible(lakshya.groups.flatMap((g) => g.items)).length, body: <LakshyaReports c={c} preview={preview} online={online} /> },
    { id: 'consultation', copy: consultation, shown: visible(consultation.items).length, body: <Consultation c={c} preview={preview} online={online} /> },
  ].filter((part) => part.shown);
  useEffect(() => {
    // This page arrives after the browser has already looked for the #part.
    const target = start || decodeURIComponent(location.hash.slice(1));
    if (start) history.replaceState(null, '', '/packages' + location.search + '#' + start);
    if (target) document.getElementById(target)?.scrollIntoView({ behavior: 'instant' });
  }, [start]);
  return (
    <>
      <header className="rs-banner centred pk-banner">
        <div className="wrap">
          <h1>Instant Results</h1>
          <p>Free tools, personal reports and consultations with {c.founder.name}, with every price in one place.</p>
        </div>
      </header>
      <nav className="pk-jump" aria-label="Instant Results on this page">
        <div className="wrap">
          {parts.map((part) => (
            <a key={part.id} href={'#' + part.id}>{part.copy.title}</a>
          ))}
        </div>
      </nav>
      {parts.map((part) => (
        <section key={part.id} id={part.id} className="pk-part">
          <div className="wrap pk-title">
            <h2>{part.copy.title}</h2>
            <Ornament />
            <p>{part.copy.description}</p>
          </div>
          {part.body}
          {part.copy.note && <p className="wrap pk-note">{part.copy.note}</p>}
        </section>
      ))}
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
        </div>
      </section>
    </>
  );
}
const paidSteps = [
  ['Order and pay', 'Choose a package, fill in one short form and pay by UPI, card or net banking. If the price is not fixed, we send you a quotation first.'],
  ['We confirm with you', 'We contact you to check the details and agree the appointment if there is one.'],
  ['Receive your report or call', 'Your PDF is sent to your email in 3 to 5 working days, or we speak at the time we agreed.'],
];
const requestSteps = [
  ['Send your details', 'Choose a package and fill in one short form. No payment is taken on this website.'],
  ['We confirm with you', 'We contact you to agree the details, the appointment if there is one, the fee and how to pay.'],
  ['Receive your report or call', 'Your PDF is sent to your email, or we speak at the time we agreed.'],
];
const visible = <T extends { visible: boolean }>(items: T[]) => items.filter((i) => i.visible);
const orderHref = (item: Product, preview: boolean) => '/order/' + item.id + (preview ? '?preview=1' : '');
function Price({ c, item, area }: { c: Content; item: Product; area: string }) {
  return <span className="pk-price">{priceText(c.catalogue, { item, area })}</span>;
}
type ListProps = { c: Content; preview: boolean; online: boolean };
/** What the button of a package does: pay on this website, or the enquiry form. */
function action(item: Product, online: boolean, paid: string, enquiry: string) {
  const label = online && payableOnline(item) ? paid : enquiry;
  // The key lets the browser's translation swap the words safely.
  return { label, text: <span key={label}>{label}</span> };
}
function AstroTools({ c, preview, online }: ListProps) {
  const { tools } = c.catalogue;
  const basic = visible(tools.basic);
  const premium = visible(tools.premium);
  return (
    <>
      {basic.length > 0 && (
        <div className="pk-basic">
          <div className="wrap">
            <div className="pk-heading">
              <h3>{tools.basicTitle}</h3>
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
            {tools.showMore && (
              <a className="rs-button plain" href="/calculators">
                See all free calculators
                <ArrowRight size={17} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      )}
      {premium.length > 0 && (
        <div className="pk-dark">
          <div className="wrap">
            <div className="pk-heading">
              <h3>{tools.premiumTitle}</h3>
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
                        {action(item, online, 'Buy now', 'Enquire now').text}
                        <ArrowRight size={16} aria-hidden="true" />
                      </b>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}

function DestinyReports({ c, preview, online }: ListProps) {
  const { reports } = c.catalogue;
  return (
        <div className="wrap pk-tiers">
          {visible(reports.items).map((item) => (
            <article key={item.id} id={item.id} className={item.featured ? 'featured' : undefined}>
              {item.featured && <span className="pk-flag">Recommended</span>}
              <h3>{item.title}</h3>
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
              <a className="rs-button" href={orderHref(item, preview)} aria-label={`${action(item, online, 'Buy now', 'Get this report').label}: ${item.title}`}>
                {action(item, online, 'Buy now', 'Get this report').text}
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
              <Features item={item} />
            </article>
          ))}
        </div>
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

function LakshyaReports({ c, preview, online }: ListProps) {
  const { lakshya } = c.catalogue;
  return (
        <div className="wrap pk-subjects">
          {lakshya.groups.map((group) => {
            const items = visible(group.items);
            return items.length ? (
              <section key={group.title}>
                <h3>{group.title}</h3>
                <ul>
                  {items.map((item) => (
                    <li key={item.id}>
                      <a href={orderHref(item, preview)}>
                        <span>
                          <strong>{item.title}</strong>
                          <span>{item.description}</span>
                        </span>
                        <span className="pk-buy">
                          <Price c={c} item={item} area="lakshya" />
                          {action(item, online, 'Buy now', 'Order').text}
                        </span>
                        <ArrowRight size={18} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null;
          })}
        </div>
  );
}

function Consultation({ c, preview, online }: ListProps) {
  const { consultation } = c.catalogue;
  return (
        <div className="wrap">
          <ul className="pk-sessions">
            {visible(consultation.items).map((item) => {
              const visit = item.needs.includes('site');
              const Icon = visit ? MapPin : Clock;
              const button = action(item, online, 'Book and pay', visit ? 'Enquire now' : 'Book');
              return (
                <li key={item.id} id={item.id}>
                  <h3>{item.title}</h3>
                  {item.duration && (
                    <span className="pk-duration">
                      <Icon size={17} aria-hidden="true" />
                      {item.duration}
                    </span>
                  )}
                  <p>{item.description}</p>
                  <Features item={item} />
                  <Price c={c} item={item} area="consultation" />
                  <a className="rs-button" href={orderHref(item, preview)} aria-label={`${button.label}: ${item.title}`}>
                    {button.text}
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
  );
}

type Receipt = {
  id: string;
  reference: string;
  service: string;
  category: string;
  price: string;
  payment?: Payment;
  client: { name: string; email: string; phone: string };
};
const inputType: Record<string, string> = { date: 'date', time: 'time' };
function OrderPage({ id, c, preview }: { id: string; c: Content; preview: boolean }) {
  const product = findProduct(c.catalogue, id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [paid, setPaid] = useState<PaymentStatus>('Not paid');
  const mode = usePaymentMode(preview);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (receipt) heading.current?.focus();
  }, [receipt, paid]);
  if (!product)
    return (
      <section className="pk-section pk-done">
        <div className="wrap">
          <h1>This package is not available</h1>
          <p>It may have been renamed or removed. Please choose another one.</p>
          <a className="rs-button" href="/packages">See Instant Results</a>
        </div>
      </section>
    );
  const { item, area, category, back } = product;
  const price = priceText(c.catalogue, product);
  const Icon = item.pages > 0 ? FileText : item.needs.includes('site') ? MapPin : Clock;
  async function checkout(order: Receipt) {
    if (!order.payment) return;
    setBusy(true);
    setError('');
    try {
      setPaid(await pay({ ...order, payment: order.payment }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (receipt) {
    const due = receipt.payment && paid === 'Not paid';
    const settled = receipt.payment && !due;
    const digits = (c.contact.whatsapp || '').replace(/\D/g, '');
    const text = `Hello, I have ${settled ? 'paid for' : 'requested'} ${receipt.service} (${receipt.category}). My reference is ${receipt.reference}.`;
    return (
      <section className="pk-section pk-done">
        <div className="wrap">
          <span className="pk-tick">
            {due ? <CreditCard size={32} aria-hidden="true" /> : <Check size={34} aria-hidden="true" />}
          </span>
          <h1 key={due ? 'due' : 'done'} ref={heading} tabIndex={-1}>
            {due ? 'Your order is saved' : settled ? 'Payment received' : 'Your request has been received'}
          </h1>
          <p key={due ? 'due-text' : 'done-text'}>
            {due
              ? 'Your payment is not complete yet. Pay now to confirm this order, or contact us if you need help.'
              : settled
                ? 'Thank you. Your order is confirmed and we will contact you about the next step. Please keep your reference.'
                : `Thank you. We will contact you to confirm your details${receipt.price === 'On request' ? ' and share a quotation' : ', the fee and how to pay'}. No payment has been taken.`}
          </p>
          <dl>
            <div><dt>Reference</dt><dd className="notranslate" translate="no">{receipt.reference}</dd></div>
            <div><dt>Package</dt><dd>{receipt.service}</dd></div>
            <div><dt>{settled ? 'Paid' : 'Price'}</dt><dd>{receipt.price}</dd></div>
          </dl>
          {error && <p role="alert" className="rs-error">{error}</p>}
          {due && (
            <button type="button" className="rs-button" disabled={busy} onClick={() => checkout(receipt)}>
              <span key={busy ? 'busy' : 'idle'}>{busy ? 'Payment window is open…' : `Pay ${receipt.price} now`}</span>
            </button>
          )}
          {digits.length > 7 && (
            <a className={due ? 'rs-button plain' : 'rs-button'} href={`https://wa.me/${digits}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">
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
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError('');
    try {
      const saved = await api('orders', { method: 'POST', body: JSON.stringify({ ...values, product: item.id }) });
      const order: Receipt = { ...saved, client: { name: values.name, email: values.email, phone: values.phone } };
      setReceipt(order);
      window.scrollTo({ top: 0 });
      await checkout(order);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const payNow = mode && payableOnline(item);
  const policies = policyPages(c.pages);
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
            <span>
              I agree that my details may be used to prepare this order and contact me about it
              {policies.length > 0 && ', and I accept the '}
              {policies.map((p, i) => (
                <Fragment key={p.id}>
                  {i > 0 && (i === policies.length - 1 ? ' and ' : ', ')}
                  <a href={'/pages/' + p.slug} target="_blank" rel="noopener">{p.title}</a>
                </Fragment>
              ))}
              .
            </span>
          </label>
          {error && <p role="alert" className="rs-error">{error}</p>}
          <button className="rs-button" disabled={busy || preview}>
            <span key={busy ? 'busy' : payNow ? 'pay' : 'idle'}>{busy ? 'Sending…' : preview ? 'Ordering is off in preview' : payNow ? `Continue to pay ${price}` : 'Send my request'}</span>
          </button>
          <p className="rs-private">
            <LockKeyhole size={14} aria-hidden="true" />
            <span key={payNow ? 'pay' : 'idle'}>
              {payNow
                ? 'Pay by UPI, card or net banking through Razorpay. We never see your card or bank details.'
                : 'No payment is taken here. We confirm everything with you first.'}
            </span>
          </p>
          {payNow && mode === 'test' && (
            <p className="pk-test">
              <strong>Test mode.</strong> Only you see this payment step, because you are signed in to the admin. Visitors still send a request. No real money moves.
            </p>
          )}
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
