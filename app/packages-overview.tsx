import { ArrowRight } from 'lucide-react';
import type { Content, Product } from './page';
import { formatPrice } from '@/lib/catalogue.mjs';

/** The homepage overview of the service map. Prices come from Instant Results & prices in the admin. */
export function PackagesOverview({ c, preview }: { c: Content; preview: boolean }) {
  const { tools, reports, lakshya, consultation } = c.catalogue;
  const link = (part: string) => '/packages' + (preview ? '?preview=1' : '') + '#' + part;
  const start = (items: Product[]) => {
    const prices = items.filter((i) => i.visible && i.price).map((i) => i.price);
    return prices.length ? 'From ' + formatPrice(Math.min(...prices)) : '';
  };
  const names = (items: { title: string; visible: boolean }[]) =>
    items.filter((i) => i.visible).map((i) => i.title);
  const areas = [
    { path: 'astro-tools', title: tools.title, price: 'Free to start', names: names(tools.basic).slice(0, 6), all: 'Open Astro Tools' },
    { path: 'destiny-reports', title: reports.title, price: start(reports.items), names: names(reports.items), all: 'Compare the reports' },
    { path: 'lakshya-reports', title: lakshya.title, price: start(lakshya.groups.flatMap((g) => g.items)), names: lakshya.groups.map((g) => g.title), all: 'Choose a subject' },
    { path: 'consultation', title: consultation.title, price: start(consultation.items), names: names(consultation.items), all: 'See the sessions' },
  ];
  return (
    <div className="packages-grid">
      {areas.map((a) => (
        <a key={a.path} href={link(a.path)}>
          <h3>{a.title}</h3>
          {a.price && <strong>{a.price}</strong>}
          <ul>
            {a.names.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
          <span className="textlink">
            {a.all}
            <ArrowRight size={17} aria-hidden="true" />
          </span>
        </a>
      ))}
    </div>
  );
}
