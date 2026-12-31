import { useState } from 'react';
import { api } from './page';
import { usePaymentMode } from './razorpay';
import { orderNeeds, orderStatuses } from '@/lib/catalogue.mjs';
import './catalogue-editor.css';

export type EnquiryRecord = { id: string; created: number; data: Record<string, string> };
export const isOrder = (e: EnquiryRecord) => e.data.kind === 'order';

/** Admin → Orders. Requests sent from the order pages. */
export function OrdersPanel({ orders, loaded, reload, setStatus }: {
  orders: EnquiryRecord[];
  loaded: boolean;
  reload: () => Promise<void>;
  setStatus: (v: string) => void;
}) {
  const [filter, setFilter] = useState('All');
  const mode = usePaymentMode();
  const shown = orders.filter((o) => filter === 'All' || o.data.status === filter);
  return (
    <div className="editor-panel cat">
      <h2>Orders</h2>
      <p>Requests for premium tools, reports and consultations. Contact the client to confirm the details{mode === 'live' ? '' : ', fee and payment'}.</p>
      <p>
        <strong>Online payment: {mode === 'live' ? 'on' : mode === 'test' ? 'test mode' : 'off'}.</strong>{' '}
        {mode === 'live'
          ? 'Clients pay for packages marked “Pay online” through Razorpay. Packages with an enquiry form are still agreed with you.'
          : mode === 'test'
            ? 'Only you see the payment step, while you are signed in here. No real money moves.'
            : 'The website does not collect payment.'}
      </p>
      {!loaded ? (
        <p>Orders could not be loaded. Select Orders again to retry.</p>
      ) : !orders.length ? (
        <p>No orders yet.</p>
      ) : (
        <>
          <div className="cat-tabs" role="group" aria-label="Order status">
            {['All', ...orderStatuses].map((name) => (
              <button type="button" key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
                {name} ({name === 'All' ? orders.length : orders.filter((o) => o.data.status === name).length})
              </button>
            ))}
          </div>
          {!shown.length && <p>No orders with this status.</p>}
          {shown.map((o) => (
            <Order key={o.id + o.data.status} order={o} reload={reload} setStatus={setStatus} />
          ))}
        </>
      )}
    </div>
  );
}
function Order({ order: { id, created, data }, reload, setStatus }: { order: EnquiryRecord; reload: () => Promise<void>; setStatus: (v: string) => void }) {
  const [status, change] = useState(data.status);
  const [note, setNote] = useState(data.note || '');
  const [busy, setBusy] = useState(false);
  const digits = data.phone.replace(/\D/g, '');
  const details = [
    ['Email', data.email],
    ...Object.values(orderNeeds).flatMap((need) => need.fields.map(([name, label]) => [String(label), data[String(name)]])),
    ['Client’s notes', data.question],
    ['Online payment', data.paymentStatus && (data.paymentStatus === 'Confirming' ? 'Paid, waiting for Razorpay to confirm' : data.paymentStatus) + (data.paymentMode === 'test' ? ' (test, no real money)' : '')],
    ['Razorpay payment ID', data.paymentId],
    ['Email alert', data.emailStatus],
  ].filter(([, value]) => value);
  async function act(work: () => Promise<string>) {
    setBusy(true);
    try {
      const message = await work();
      await reload();
      setStatus(message);
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="cat-order">
      <header>
        <div>
          <h3>{data.service}</h3>
          <small>{data.category}</small>
        </div>
        <div>
          <strong>{data.price}</strong>
          <small>{data.reference} · {new Date(created).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</small>
        </div>
      </header>
      <p className="cat-client">
        <strong>{data.name}</strong>
        <a href={'tel:' + data.phone.replace(/[^\d+]/g, '')}>{data.phone}</a>
        <a href={'https://wa.me/' + (digits.length === 10 ? '91' + digits : digits)} target="_blank" rel="noreferrer">WhatsApp</a>
      </p>
      <dl>
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="cat-actions">
        <label>
          Status
          <select value={status} onChange={(e) => change(e.target.value)}>
            {orderStatuses.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>
          Private note
          <input value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button
          type="button"
          className="button small"
          disabled={busy || (status === data.status && note === (data.note || ''))}
          onClick={() => act(async () => {
            await api('admin/orders', { method: 'PUT', body: JSON.stringify({ id, status, note }) });
            return `Order ${data.reference} updated.`;
          })}
        >
          Update order
        </button>
        {data.paymentOrder && data.paymentStatus !== 'Paid' && (
          <button
            type="button"
            className="button outline small"
            disabled={busy}
            onClick={() => act(async () => {
              const r = await api('admin/orders/payment', { method: 'POST', body: JSON.stringify({ id }) });
              return r.status === 'Paid' ? `Payment received for ${data.reference}.` : `No completed payment for ${data.reference} yet.`;
            })}
          >
            Check payment
          </button>
        )}
        {data.emailStatus !== 'Accepted by email provider' && (
          <button
            type="button"
            className="button outline small"
            disabled={busy}
            onClick={() => act(async () => {
              const r = await api('admin/enquiries/retry-email', { method: 'POST', body: JSON.stringify({ id }) });
              return 'Email: ' + r.status;
            })}
          >
            Retry email alert
          </button>
        )}
      </div>
    </article>
  );
}
