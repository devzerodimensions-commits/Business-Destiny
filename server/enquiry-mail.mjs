import { orderNeeds } from '../lib/catalogue.mjs';
const labels = {
  name: 'Name',
  phone: 'Contact number',
  email: 'Email',
  birthDate: 'Date of birth',
  birthPlace: 'Birth place',
  birthTime: 'Birth time',
  company: 'Company',
  industry: 'Industry',
  city: 'City',
  service: 'Service',
  question: 'Message',
};

const orderLabels = {
  reference: 'Order reference',
  service: 'Package',
  category: 'Category',
  price: 'Price',
  name: 'Name',
  phone: 'Contact number',
  email: 'Email',
  ...Object.fromEntries(
    Object.values(orderNeeds).flatMap((need) =>
      need.fields.map(([name, label]) => [name, label]),
    ),
  ),
  question: 'Notes',
};

// The destination and credentials are server-owned, never taken from form input.
export async function sendEnquiryMail(env, id, data, fetcher = fetch) {
  if (!env.RESEND_API_KEY || !env.ENQUIRY_FROM_EMAIL) return 'Not configured';
  const order = data.kind === 'order';
  try {
    const response = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `enquiry/${id}`,
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        from: env.ENQUIRY_FROM_EMAIL,
        to: [env.ENQUIRY_TO_EMAIL || 'dev01.zerodimensions@gmail.com'],
        subject: order
          ? `New Business Destiny order: ${data.service} (${data.reference})`
          : 'New Business Destiny consultation enquiry',
        ...(data.email ? { reply_to: data.email } : {}),
        text:
          `${order ? 'Order' : 'Consultation enquiry'} ${id}\n\n` +
          Object.entries(order ? orderLabels : labels)
            // An order lists only what that package asked for.
            .filter(([key]) => !order || data[key])
            .map(([key, label]) => `${label}: ${data[key] || 'Not provided'}`)
            .join('\n\n'),
      }),
    });
    if (!response.ok) return 'Delivery failed';
    const result = await response.json();
    return typeof result.id === 'string'
      ? 'Accepted by email provider'
      : 'Delivery failed';
  } catch {
    return 'Delivery failed';
  }
}
