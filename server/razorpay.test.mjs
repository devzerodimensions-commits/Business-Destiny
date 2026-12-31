import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { handleAPI, passwordHash } from './api.mjs';

const secret = 'not-a-real-secret';
const sign = (order, payment, key = secret) => createHmac('sha256', key).update(`${order}|${payment}`).digest('hex');
const client = { name: 'Asha Patel', phone: '9000000000', email: 'asha@example.com', consent: 'on', birthDate: '1990-06-15', birthPlace: 'Ahmedabad' };

/** A website with its own database and a stand-in for Razorpay's server. */
async function website(t, keys) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(await readFile(new URL('../drizzle/0000_plain_black_crow.sql', import.meta.url), 'utf8'));
  const prepare = (query, args = []) => ({
    bind: (...v) => prepare(query, v),
    first: () => sql.prepare(query).get(...args) || null,
    all: () => ({ results: sql.prepare(query).all(...args) }),
    run: () => sql.prepare(query).run(...args),
  });
  const env = {
    DB: { prepare, batch: (s) => s.map((x) => x.run()) },
    ADMIN_SALT: 'salt',
    ADMIN_PASSWORD_HASH: await passwordHash('test-password-123', 'salt'),
    ...keys,
  };
  const razorpay = { down: false, calls: [], orders: [], payments: {} };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const path = String(url).replace('https://api.razorpay.com/v1/', '');
    razorpay.calls.push(options.method + ' ' + path);
    assert.equal(options.headers.Authorization, 'Basic ' + btoa(`${keys.RAZORPAY_KEY_ID}:${secret}`));
    if (razorpay.down) return Response.json({ error: { description: 'down' } }, { status: 503 });
    const input = options.body && JSON.parse(options.body);
    if (path === 'orders') {
      const id = 'order_' + (razorpay.orders.length + 1);
      razorpay.orders.push({ id, ...input });
      razorpay.payments[id] = [];
      return Response.json({ id });
    }
    const capture = path.match(/^payments\/(\w+)\/capture$/);
    if (capture) {
      const p = Object.values(razorpay.payments).flat().find((x) => x.id === capture[1]);
      assert.deepEqual(input, { amount: p.amount, currency: 'INR' });
      p.status = 'captured';
      return Response.json(p);
    }
    return Response.json({ items: razorpay.payments[path.split('/')[1]] });
  };
  t.after(() => {
    globalThis.fetch = realFetch;
    sql.close();
  });
  let cookie = '';
  const send = async (path, body, method = body ? 'POST' : 'GET') => {
    const r = await handleAPI(
      new Request('https://test.local/api/' + path, {
        method,
        headers: { origin: 'https://test.local', cookie, 'content-type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
      env,
    );
    return { status: r.status, body: await r.json(), headers: r.headers };
  };
  return {
    razorpay,
    send,
    order: async (product, more) => (await send('orders', { ...client, product, ...more })).body,
    saved: (id) => JSON.parse(sql.prepare('SELECT data FROM enquiries WHERE id=?').get(id).data),
    signIn: async () => {
      const r = await send('login', { username: 'admin', password: 'test-password-123' });
      cookie = r.headers.get('set-cookie').split(';')[0];
    },
  };
}
const live = { RAZORPAY_KEY_ID: 'rzp_live_example', RAZORPAY_KEY_SECRET: secret };

test('A fixed price is paid online and marked Paid only with a valid signature', async (t) => {
  const { razorpay, send, order, saved } = await website(t, live);
  assert.deepEqual((await send('payments')).body, { mode: 'live' });
  const placed = await order('destiny-insight', { amount: 1, paymentStatus: 'Paid', paymentOrder: 'order_x' });
  assert.deepEqual(placed.payment, { key: 'rzp_live_example', order: 'order_1', amount: 49900 });
  assert.equal(JSON.stringify(placed).includes(secret), false);
  assert.deepEqual(razorpay.orders[0], {
    id: 'order_1', amount: 49900, currency: 'INR', receipt: placed.reference,
    notes: { reference: placed.reference, package: 'Destiny Insight' },
  });
  assert.equal(saved(placed.id).paymentStatus, 'Not paid');
  razorpay.payments.order_1.push({ id: 'pay_1', status: 'authorized', amount: 49900, currency: 'INR' });
  for (const signature of ['', 'x', undefined, sign('order_1', 'pay_1', 'wrong'), sign('order_2', 'pay_1'), sign('order_1', 'pay_2')]) {
    const r = await send('orders/payment', { id: placed.id, razorpay_payment_id: 'pay_1', razorpay_signature: signature });
    assert.equal(r.status, 400, String(signature));
  }
  assert.equal(saved(placed.id).status, 'New');
  const done = await send('orders/payment', { id: placed.id, razorpay_payment_id: 'pay_1', razorpay_order_id: 'order_9', razorpay_signature: sign('order_1', 'pay_1') });
  assert.deepEqual(done.body, { status: 'Paid' });
  const { status, paymentStatus, paymentId, paymentMode } = saved(placed.id);
  assert.deepEqual([status, paymentStatus, paymentId, paymentMode], ['Paid', 'Paid', 'pay_1', 'live']);
  assert.equal(razorpay.payments.order_1[0].status, 'captured');
  // Asking again changes nothing and does not contact Razorpay.
  const calls = razorpay.calls.length;
  assert.deepEqual((await send('orders/payment', { id: placed.id })).body, { status: 'Paid' });
  assert.equal(razorpay.calls.length, calls);
});

test('Failed, short and missing payments do not count, and a late payment is found', async (t) => {
  const { razorpay, send, order, saved, signIn } = await website(t, live);
  const { id } = await order('destiny-roadmap');
  razorpay.payments.order_1.push(
    { id: 'pay_1', status: 'failed', amount: 99900, currency: 'INR' },
    { id: 'pay_2', status: 'captured', amount: 100, currency: 'INR' },
    { id: 'pay_3', status: 'captured', amount: 99900, currency: 'USD' },
    { id: 'pay_4', status: 'refunded', amount: 99900, currency: 'INR' },
  );
  assert.deepEqual((await send('orders/payment', { id })).body, { status: 'Not paid' });
  assert.equal((await send('orders/payment', { id: 'missing' })).status, 404);
  assert.equal((await send('admin/orders/payment', { id })).status, 401);
  await signIn();
  await send('admin/orders', { id, status: 'In progress', note: 'Called' }, 'PUT');
  razorpay.payments.order_1.push({ id: 'pay_5', status: 'captured', amount: 99900, currency: 'INR' });
  assert.deepEqual((await send('admin/orders/payment', { id })).body, { status: 'Paid' });
  // The owner's own status and note stay.
  const data = saved(id);
  assert.deepEqual([data.status, data.note, data.paymentStatus, data.paymentId], ['In progress', 'Called', 'Paid', 'pay_5']);
});

test('When Razorpay is down the order is kept and a signed payment waits for confirmation', async (t) => {
  const { razorpay, send, order, saved } = await website(t, live);
  const first = await order('destiny-insight');
  razorpay.down = true;
  const second = await order('destiny-insight');
  assert.ok(second.ok && !second.payment);
  assert.equal(saved(second.id).paymentOrder, undefined);
  assert.equal((await send('orders/payment', { id: second.id })).status, 404);
  assert.equal((await send('orders/payment', { id: first.id })).status, 502);
  const signed = { id: first.id, razorpay_payment_id: 'pay_1', razorpay_signature: sign('order_1', 'pay_1') };
  assert.deepEqual((await send('orders/payment', signed)).body, { status: 'Confirming' });
  assert.deepEqual([saved(first.id).status, saved(first.id).paymentId], ['New', 'pay_1']);
  razorpay.down = false;
  razorpay.payments.order_1.push({ id: 'pay_1', status: 'captured', amount: 49900, currency: 'INR' });
  assert.deepEqual((await send('orders/payment', { id: first.id })).body, { status: 'Paid' });
  assert.equal(saved(first.id).status, 'Paid');
});

test('Starting prices and quotations stay requests', async (t) => {
  const { razorpay, order } = await website(t, live);
  const site = { siteAddress: 'Surat', siteType: 'Flat', industry: 'Steel', preferredDate: '2099-01-01' };
  for (const product of ['lakshya-home-vastu', 'consultation-industrial-vastu', 'detailed-kundli']) {
    const placed = await order(product, site);
    assert.ok(placed.ok, product + JSON.stringify(placed));
    assert.equal(placed.payment, undefined, product);
  }
  assert.equal(razorpay.calls.length, 0);
});

test('Test keys offer payment to the signed-in owner only, and no keys means no payment', async (t) => {
  const { razorpay, send, order, saved, signIn } = await website(t, { ...live, RAZORPAY_KEY_ID: 'rzp_test_example' });
  assert.deepEqual((await send('payments')).body, { mode: '' });
  assert.equal((await order('destiny-insight')).payment, undefined);
  assert.equal(razorpay.calls.length, 0);
  await signIn();
  assert.deepEqual((await send('payments')).body, { mode: 'test' });
  const placed = await order('destiny-insight');
  assert.equal(placed.payment.key, 'rzp_test_example');
  assert.equal(saved(placed.id).paymentMode, 'test');
  const off = await website(t, {});
  await off.signIn();
  assert.deepEqual((await off.send('payments')).body, { mode: '' });
  assert.equal((await off.order('destiny-insight')).payment, undefined);
});
