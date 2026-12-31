import { useEffect, useState } from 'react';
import { api } from './page';

export type Payment = { key: string; order: string; amount: number };
export type PaymentStatus = 'Not paid' | 'Confirming' | 'Paid';
type Client = { name: string; email: string; phone: string };
type CheckoutAnswer = { razorpay_payment_id: string; razorpay_signature: string };

/** 'live', 'test' (only while signed in to the admin) or '' when online payment is off. */
export function usePaymentMode(off = false) {
  const [mode, setMode] = useState('');
  useEffect(() => {
    if (!off) api('payments').then((r) => setMode(r.mode), () => {});
  }, [off]);
  return mode;
}

let script: Promise<void> | null = null;
function loadCheckout() {
  return (script ??= new Promise<void>((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = 'https://checkout.razorpay.com/v1/checkout.js';
    tag.onload = () => resolve();
    tag.onerror = () => {
      tag.remove();
      script = null;
      reject(Error('The payment window could not open. Check your internet connection and try again.'));
    };
    document.head.appendChild(tag);
  }));
}
/** Opens Razorpay Checkout and resolves with the payment status our server confirmed. */
export async function pay({ id, service, payment, client }: { id: string; service: string; payment: Payment; client: Client }) {
  await loadCheckout();
  const digits = client.phone.replace(/[^\d+]/g, '');
  const confirm = async (answer?: CheckoutAnswer): Promise<PaymentStatus> =>
    (await api('orders/payment', { method: 'POST', body: JSON.stringify({ id, ...answer }) })).status;
  return new Promise<PaymentStatus>((resolve, reject) => {
    let answered = false;
    const checkout = new (window as any).Razorpay({
      key: payment.key,
      order_id: payment.order,
      amount: payment.amount,
      currency: 'INR',
      name: 'Business Destiny',
      description: service,
      prefill: { name: client.name, email: client.email, contact: digits.length === 10 ? '+91' + digits : digits },
      theme: { color: '#14273f' },
      handler: (answer: CheckoutAnswer) => {
        answered = true;
        const again = () => new Promise((r) => setTimeout(r, 2000)).then(() => confirm(answer));
        confirm(answer).catch(again).then(resolve, reject);
      },
      modal: {
        confirm_close: true,
        // A UPI payment can finish after the window is closed, so ask our server once more.
        ondismiss: () => {
          if (!answered) confirm().then(resolve, () => resolve('Not paid'));
        },
      },
    });
    checkout.open();
  });
}
