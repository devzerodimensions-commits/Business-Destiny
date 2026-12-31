import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpRight, Plus, Trash2 } from 'lucide-react';
import type { Catalogue, Content, FreeTool, Product } from './page';
import { orderNeeds, priceText } from '@/lib/catalogue.mjs';
import './catalogue-editor.css';

type Area = keyof Catalogue;
const areas: [Area, string, string][] = [
  ['tools', 'Astro Tools', 'astro-tools'],
  ['reports', 'Destiny Reports', 'destiny-reports'],
  ['lakshya', 'Lakshya Reports', 'lakshya-reports'],
  ['consultation', 'Consultation', 'consultation'],
];
const newId = (prefix: string) => prefix + '-' + crypto.randomUUID().slice(0, 8);
const newProduct = (prefix: string, needs: string[]): Product => ({
  id: newId(prefix), title: 'New package', description: '', price: 0, from: false,
  // Hidden until it is ready, so a half-finished package never reaches visitors.
  visible: false, featured: false, needs, pages: 0, duration: '', includes: '', features: '',
});

/** Admin → Instant Results & prices. Everything here is part of the draft until it is published. */
export function CatalogueEditor({ data, onChange }: { data: Content; onChange: (c: Content) => void }) {
  const [area, setArea] = useState<Area>('tools');
  const catalogue = data.catalogue;
  const set = <K extends Area>(key: K, value: Partial<Catalogue[K]>) =>
    onChange({ ...data, catalogue: { ...catalogue, [key]: { ...catalogue[key], ...value } } });
  const current = catalogue[area];
  const page = areas.find(([key]) => key === area)!;
  const text = (label: string, key: string, rows = 1) => (
    <Text
      label={label}
      rows={rows}
      value={(current as unknown as Record<string, string>)[key]}
      onChange={(v) => set(area, { [key]: v } as Partial<Catalogue[Area]>)}
    />
  );
  const products = (items: Product[], change: (items: Product[]) => void, kind: Area, prefix: string, needs: string[]) => (
    <ItemList
      items={items}
      onChange={change}
      add={() => newProduct(prefix, needs)}
      addLabel="Add package"
      summary={(item) => priceText(catalogue, { item, area: kind })}
    >
      {(item, patch) => <ProductFields item={item} patch={patch} area={kind} />}
    </ItemList>
  );
  return (
    <div className="editor-panel cat">
      <h2>Instant Results &amp; prices</h2>
      <p>
        These lists control the Instant Results page, the homepage overview and the order forms. Save a draft to preview, or
        publish to update the website.
      </p>
      <div className="cat-tabs" role="group" aria-label="Service area">
        {areas.map(([key, name]) => (
          <button type="button" key={key} aria-pressed={area === key} onClick={() => setArea(key)}>
            {name}
          </button>
        ))}
      </div>
      <details className="editor-group">
        <summary>Page heading and notes</summary>
        <div className="cat-fields">
          {text('Page title', 'title')}
          {text('Introduction', 'description', 2)}
          {area === 'tools' && (
            <>
              {text('Free tools heading', 'basicTitle')}
              {text('Free tools text', 'basicNote', 2)}
              {text('Premium tools heading', 'premiumTitle')}
              {text('Premium tools text', 'premiumNote', 2)}
            </>
          )}
          {text('Note at the bottom', 'note', 2)}
        </div>
        <a className="cat-open" href={'/packages?preview=1#' + page[2]} target="_blank" rel="noreferrer">
          Open this page with the saved draft <ArrowUpRight size={15} />
        </a>
      </details>
      {area === 'tools' && (
        <>
          <h3>Premium tools</h3>
          <p>
            Set the fee for each tool. While a price is 0, the website shows the range below and says the exact fee is
            confirmed with the client.
          </p>
          <div className="cat-fields cat-range">
            <Amount label="Lowest premium fee (₹)" value={catalogue.tools.premiumMin} onChange={(v) => set('tools', { premiumMin: v })} />
            <Amount label="Highest premium fee (₹)" value={catalogue.tools.premiumMax} onChange={(v) => set('tools', { premiumMax: v })} />
          </div>
          {products(catalogue.tools.premium, (premium) => set('tools', { premium }), 'tools', 'tool', ['birth'])}
          <h3>Complimentary tools</h3>
          <ItemList<FreeTool>
            items={catalogue.tools.basic}
            onChange={(basic) => set('tools', { basic })}
            add={() => ({ id: newId('free'), title: 'New tool', description: '', href: '/calculators/numerology', visible: false })}
            addLabel="Add free tool"
            summary={() => 'Free'}
          >
            {(item, patch) => (
              <>
                <Text label="Name" value={item.title} onChange={(title) => patch({ title })} />
                <Text label="Page it opens" value={item.href} onChange={(href) => patch({ href })} hint="For example /calculators/numerology" />
                <Text label="Short description" rows={2} value={item.description} onChange={(description) => patch({ description })} />
              </>
            )}
          </ItemList>
          <Check label="Show a link to all free calculators under these" checked={catalogue.tools.showMore} onChange={(showMore) => set('tools', { showMore })} />
        </>
      )}
      {area === 'reports' && (
        <>
          <h3>Reports</h3>
          {products(catalogue.reports.items, (items) => set('reports', { items }), 'reports', 'report', ['birth'])}
        </>
      )}
      {area === 'consultation' && (
        <>
          <h3>Sessions</h3>
          {products(catalogue.consultation.items, (items) => set('consultation', { items }), 'consultation', 'consultation', ['birth', 'schedule'])}
        </>
      )}
      {area === 'lakshya' &&
        catalogue.lakshya.groups.map((group, i) => {
          const change = (value: Partial<typeof group>) =>
            set('lakshya', { groups: catalogue.lakshya.groups.map((g, j) => (i === j ? { ...g, ...value } : g)) });
          return (
            <section key={i} className="cat-group">
              <div className="cat-fields">
                <Text label="Group name" value={group.title} onChange={(title) => change({ title })} />
              </div>
              {products(group.items, (items) => change({ items }), 'lakshya', 'lakshya', ['birth'])}
            </section>
          );
        })}
    </div>
  );
}

function ItemList<T extends { id: string; title: string; visible: boolean }>({
  items, onChange, add, addLabel, summary, children,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  add: () => T;
  addLabel: string;
  summary: (item: T) => string;
  children: (item: T, patch: (value: Partial<T>) => void) => ReactNode;
}) {
  const [open, setOpen] = useState('');
  function move(i: number, by: number) {
    const next = [...items];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  }
  return (
    <>
      <ul className="cat-list">
        {items.map((item, i) => {
          const patch = (value: Partial<T>) => onChange(items.map((x, j) => (i === j ? { ...x, ...value } : x)));
          const shown = open === item.id;
          return (
            <li key={item.id} className={item.visible ? undefined : 'is-hidden'}>
              <div className="cat-row">
                <button type="button" className="cat-name" aria-expanded={shown} onClick={() => setOpen(shown ? '' : item.id)}>
                  <strong>{item.title || 'Untitled'}</strong>
                  <span>{summary(item)}</span>
                  {!item.visible && <em>Hidden</em>}
                  <b>{shown ? 'Close' : 'Edit'}</b>
                </button>
                <button type="button" className="cat-icon" aria-label={`Move ${item.title} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
                <button type="button" className="cat-icon" aria-label={`Move ${item.title} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
              </div>
              {shown && (
                <div className="cat-fields">
                  {children(item, patch)}
                  <Check label="Show on the website" checked={item.visible} onChange={(visible) => patch({ visible } as Partial<T>)} />
                  <button
                    type="button"
                    className="cat-remove"
                    onClick={() => {
                      if (window.confirm(`Remove “${item.title}”? To keep it for later, untick “Show on the website” instead.`))
                        onChange(items.filter((_, j) => i !== j));
                    }}
                  >
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="button outline small"
        onClick={() => {
          const item = add();
          onChange([...items, item]);
          setOpen(item.id);
        }}
      >
        <Plus size={16} />
        {addLabel}
      </button>
    </>
  );
}
function ProductFields({ item, patch, area }: { item: Product; patch: (v: Partial<Product>) => void; area: Area }) {
  return (
    <>
      <Text label="Name" value={item.title} onChange={(title) => patch({ title })} />
      <Amount
        label="Price (₹)"
        value={item.price}
        onChange={(price) => patch({ price })}
        hint={area === 'tools' ? '0 shows the premium range' : '0 shows “On request”'}
        suggestions={area === 'tools' ? [49, 99, 149, 199] : undefined}
      />
      <Text label="Short description" rows={2} value={item.description} onChange={(description) => patch({ description })} />
      {area === 'consultation' && <Text label="Length" value={item.duration} onChange={(duration) => patch({ duration })} hint="For example 30 minutes" />}
      {['reports', 'lakshya'].includes(area) && <Amount label="PDF pages" value={item.pages} onChange={(pages) => patch({ pages })} hint="0 hides the page count" />}
      {area === 'reports' && <Text label="Line above the list" value={item.includes} onChange={(includes) => patch({ includes })} hint="For example: Everything in Insight, plus" />}
      <Text label="What is included (one per line)" rows={Math.max(3, item.features.split('\n').length)} value={item.features} onChange={(features) => patch({ features })} />
      <fieldset>
        <legend>Ask the client for</legend>
        {Object.entries(orderNeeds).map(([key, need]) => (
          <Check
            key={key}
            label={need.title}
            checked={item.needs.includes(key)}
            onChange={(on) => patch({ needs: Object.keys(orderNeeds).filter((k) => (k === key ? on : item.needs.includes(k))) })}
          />
        ))}
      </fieldset>
      {item.price > 0 && <Check label="This is a starting price (shows a + sign)" checked={item.from} onChange={(from) => patch({ from })} />}
      {area === 'reports' && <Check label="Mark as recommended" checked={item.featured} onChange={(featured) => patch({ featured })} />}
    </>
  );
}
function Text({ label, value, onChange, rows = 1, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  return (
    <label className={rows > 1 ? 'wide' : undefined}>
      {label}
      {rows > 1 ? (
        <textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && <small>{hint}</small>}
    </label>
  );
}
function Amount({ label, value, onChange, hint, suggestions }: { label: string; value: number; onChange: (v: number) => void; hint?: string; suggestions?: number[] }) {
  return (
    <div className="cat-amount">
      <label>
        {label}
        <input inputMode="numeric" value={value} onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '').slice(0, 8)))} />
      </label>
      {suggestions && (
        <div>
          {suggestions.map((n) => (
            <button type="button" key={n} aria-pressed={value === n} onClick={() => onChange(n)}>₹{n}</button>
          ))}
        </div>
      )}
      {hint && <small>{hint}</small>}
    </div>
  );
}
function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="cat-check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}
