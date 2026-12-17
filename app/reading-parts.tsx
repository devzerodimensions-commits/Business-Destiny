'use client';
import { useRef, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import type { Content } from './page';
import { SiteImage } from './site-image';
import './horoscope.css';
import './calculators.css';

export function Faqs({ items }: { items: string[][] }) {
  return (
    <section className="rs-faqs">
      <div>
        <h2>Frequently Asked Questions</h2>
        {items.map(([question, answer]) => (
          <details key={question}>
            <summary>
              {question}
              <Plus size={22} aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
/** A small star between two lines, under a heading. */
export const Ornament = () => <span className="rs-ornament" aria-hidden="true" />;
/** A sideways row of cards with arrow buttons. */
export function CardRow({ label, children }: { label: string; children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const slide = (direction: number) =>
    row.current?.scrollBy({ left: direction * row.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <>
      <div className="rs-cards" ref={row}>
        {children}
      </div>
      <div className="rs-slide">
        <button type="button" aria-label={'Previous ' + label} onClick={() => slide(-1)}>
          <ArrowLeft size={20} />
        </button>
        <button type="button" aria-label={'More ' + label} onClick={() => slide(1)}>
          <ArrowRight size={20} />
        </button>
      </div>
    </>
  );
}
/** Invites the reader to a consultation, with the founder's photo from the website content. */
export function ConsultBanner({ c, title, text }: { c: Content; title: string; text: string }) {
  const about = c.sections.find((s) => s.id === 'about');
  return (
    <aside className="rs-consult">
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
        <a className="rs-button" href="/#contact">
          Talk to {c.founder.name}
          <ArrowUpRight size={17} />
        </a>
      </div>
      {about?.image && <SiteImage src={about.image} alt={about.imageAlt} sizes="(max-width: 700px) 100vw, 480px" />}
    </aside>
  );
}
