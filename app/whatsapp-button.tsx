'use client';

/**
 * A round WhatsApp button fixed to the bottom-right corner of the page.
 * It shows only when a WhatsApp number is saved in the admin (Contact → WhatsApp).
 */
export function WhatsAppButton({ number, label }: { number: string; label: string }) {
  const digits = (number || '').replace(/\D/g, '');
  if (digits.length < 8) return null;
  const text = 'Hello Tejas Parekh, I would like to know about your services. Kindly connect to me!';
  return (
    <a
      className="whatsapp-float"
      href={`https://wa.me/${digits}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label || 'Chat on WhatsApp'}
      title={label || 'Chat on WhatsApp'}
    >
      <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
        <path
          fill="currentColor"
          d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.8-1.6l-.4-.2-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.7-1.8-3.7-1.8-5.8 0-5.9 4.9-10.6 10.9-10.6s10.9 4.8 10.9 10.6-4.9 10.5-10.9 10.5zm6-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.6.2 2.2.1.7-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"
        />
      </svg>
    </a>
  );
}
