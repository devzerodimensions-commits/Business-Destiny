// Razorpay Standard Checkout, server side. The key secret is read from the
// environment and never leaves this file: the browser receives only the key ID.
const encoder = new TextEncoder();
const configured = (env) => env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET;

/** 'live', 'test' or '' when no keys are set. */
export function razorpayMode(env) {
  if (!configured(env)) return '';
  return env.RAZORPAY_KEY_ID.startsWith('rzp_live_') ? 'live' : 'test';
}
async function call(env, path, body) {
  const response = await fetch('https://api.razorpay.com/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization:
        'Basic ' + btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`),
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.timeout(10000),
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok)
    throw Error(
      `Razorpay ${response.status}: ${result.error?.description || 'no details'}`,
    );
  return result;
}
/** Registers the amount with Razorpay, so the browser cannot change it. */
export async function createPayment(env, { amount, reference, service }) {
  const order = await call(env, 'orders', {
    amount: amount * 100,
    currency: 'INR',
    receipt: reference,
    notes: { reference, package: service },
  });
  if (!/^order_\w+$/.test(order.id)) throw Error('Razorpay sent no order ID.');
  return order.id;
}
/** Razorpay signs "<order>|<payment>" with the key secret. */
export async function validSignature(env, order, payment, signature) {
  if (!/^[0-9a-f]{64}$/.test(signature)) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(env.RAZORPAY_KEY_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const bytes = Uint8Array.from(signature.match(/../g), (b) => parseInt(b, 16));
  return crypto.subtle.verify(
    'HMAC',
    key,
    bytes,
    encoder.encode(`${order}|${payment}`),
  );
}
/** Asks Razorpay for the money received on an order. Returns the payment ID or ''. */
export async function receivedPayment(env, order, amount) {
  const find = async (status) => {
    const { items = [] } = await call(env, `orders/${order}/payments`);
    return items.find(
      (p) =>
        p.status === status &&
        p.amount === amount * 100 &&
        p.currency === 'INR',
    );
  };
  const captured = await find('captured');
  if (captured) return captured.id;
  // An authorised payment is refunded by Razorpay unless it is captured.
  const authorised = await find('authorized');
  if (!authorised) return '';
  try {
    await call(env, `payments/${authorised.id}/capture`, {
      amount: amount * 100,
      currency: 'INR',
    });
    return authorised.id;
  } catch (e) {
    // Automatic capture may have finished in between.
    const now = await find('captured');
    if (now) return now.id;
    throw e;
  }
}
