import type { ReactNode } from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { CMSPage, Content } from './page';
import { policyPages } from '@/lib/policies.mjs';
import './horoscope.css';
import './policy-page.css';

/** **bold** and [link](/path) inside policy text. */
function rich(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\((?:\/(?!\/)|https:\/\/)[^)\s]*\))/).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    return link ? <a key={i} href={link[2]}>{link[1]}</a> : part;
  });
}
/** Lines that start with "- " become a list; a blank line starts a new paragraph. */
function PolicyText({ text }: { text: string }) {
  return text.split(/\n\s*\n/).map((block, i) => {
    const lines = block.split('\n');
    const intro = lines.filter((l) => !l.startsWith('- ')).join(' ');
    const list = lines.filter((l) => l.startsWith('- '));
    return (
      <div key={i}>
        {intro && <p>{rich(intro)}</p>}
        {list.length > 0 && <ul>{list.map((l, j) => <li key={j}>{rich(l.slice(2))}</li>)}</ul>}
      </div>
    );
  });
}
export default function PolicyPage({ page, c }: { page: CMSPage; c: Content }) {
  const [intro, ...parts] = page.sections.filter((s) => s.visible);
  const { email, phone, whatsapp, address } = c.contact;
  return (
    <article className="rs policy">
      <header>
        <div className="wrap">
          <h1>{page.title}</h1>
          {intro && <PolicyText text={intro.body} />}
          {page.updatedAt && (
            <p className="policy-date">
              Last updated: {new Date(page.updatedAt).toLocaleDateString('en-IN', { dateStyle: 'long', timeZone: 'Asia/Kolkata' })}
            </p>
          )}
        </div>
      </header>
      <div className="wrap policy-body">
        <nav aria-label="Our policies">
          {policyPages(c.pages).map((p) => (
            <a key={p.id} href={'/pages/' + p.slug} aria-current={p.id === page.id ? 'page' : undefined}>{p.title}</a>
          ))}
        </nav>
        <div>
          {parts.map((s) => (
            <section key={s.id} id={s.id}>
              <h2>{s.title}</h2>
              <PolicyText text={s.body} />
            </section>
          ))}
          <section id="policy-contact" className="policy-contact">
            <h2>Contact us</h2>
            <p><span><strong>{c.brand.name}</strong>, {c.founder.name}</span></p>
            {address && <p><MapPin size={17} aria-hidden="true" /> <span>{address}</span></p>}
            {phone && <p><Phone size={17} aria-hidden="true" /> <a href={'tel:' + phone.replace(/[^+0-9]/g, '')}>{phone}</a></p>}
            {email && <p><Mail size={17} aria-hidden="true" /> <a href={'mailto:' + email}>{email}</a></p>}
            {whatsapp && (
              <p><MessageCircle size={17} aria-hidden="true" /> <a href={'https://wa.me/' + whatsapp.replace(/\D/g, '')} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a></p>
            )}
          </section>
        </div>
      </div>
    </article>
  );
}
