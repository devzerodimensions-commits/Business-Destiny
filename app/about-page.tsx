'use client';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import type { CMSPage, Content, PageSection } from './page';
import { PageBlock } from './page-block';
import { ServiceIcon } from './service-icons';
import { SiteImage } from './site-image';
import { Ornament } from './reading-parts';
import './about.css';

/** A title written on two lines shows its second line in gold. */
function TwoTone({ title }: { title: string }) {
  const [first, ...rest] = title.split('\n');
  return (
    <>
      {first}
      {rest.length > 0 && <span> {rest.join(' ')}</span>}
    </>
  );
}
const paragraphs = (body: string) => body.split(/\n\s*\n/).filter(Boolean).map((p) => <p key={p}>{p}</p>);
function Action({ s }: { s: PageSection }) {
  if (!s.buttonLabel || !s.buttonUrl) return null;
  return (
    <a className="rs-button" href={s.buttonUrl}>
      {s.buttonLabel}
      <ArrowUpRight size={17} />
    </a>
  );
}
/** Text and pictures come from the About Us page in the admin; the lists come from the homepage sections. */
export default function AboutPage({ c, page }: { c: Content; page: CMSPage }) {
  const home = (id: string) => c.sections.find((s) => s.id === id);
  const disciplines = home('consultation-preparation');
  const steps = home('process');
  const expertise = home('about')?.items ?? [];
  const shown = page.sections.filter((s) => s.visible);
  const renderers: Record<string, (s: PageSection) => React.ReactNode> = {
    'about-hero': (s) => (
      <header className="rs-banner about-hero">
        <div className="wrap">
          <div>
            <h1>
              <TwoTone title={s.title} />
            </h1>
            <p>{s.description}</p>
            <Action s={s} />
          </div>
          {s.image && (
            <figure>
              <SiteImage src={s.image} alt={s.imageAlt} loading="eager" fetchPriority="high" sizes="(max-width: 900px) 100vw, 560px" />
              <figcaption>
                <strong>{c.founder.name}</strong>
                {c.founder.role}
              </figcaption>
            </figure>
          )}
        </div>
      </header>
    ),
    'about-philosophy': (s) => (
      <section className="about-philosophy">
        <div className="wrap">
          <h2>
            <TwoTone title={s.title} />
          </h2>
          <Ornament />
          {paragraphs(s.body)}
        </div>
      </section>
    ),
    'about-purpose': (s) => (
      <section className="about-purpose" aria-label={s.title}>
        <div className="wrap">
          {s.items.map((item) => (
            <article key={item.title}>
              {item.icon && <ServiceIcon name={item.icon} />}
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
      </section>
    ),
    'about-tradition': (s) => <Story s={s} />,
    'about-business': (s) => (
      <Story s={s} flip>
        <ul>
          {expertise.map((item) => (
            <li key={item.title}>
              <Check size={17} />
              {item.title}
            </li>
          ))}
        </ul>
      </Story>
    ),
    'about-principle': (s) => (
      <>
        <section className="about-principle">
          {s.image && <SiteImage src={s.image} alt={s.imageAlt} sizes="100vw" />}
          <div className="wrap">
            <h2>{s.title}</h2>
            <Ornament />
            {paragraphs(s.body)}
            <Action s={s} />
          </div>
        </section>
        {disciplines && disciplines.items.length > 0 && (
          <section className="about-list">
            <div className="wrap">
              <h2>
                {disciplines.title} <span>{disciplines.highlight}</span>
              </h2>
              <Ornament />
              <p>{disciplines.description}</p>
              <div>
                {disciplines.items.map((item) => {
                  const target = c.pages.find((p) => p.id === item.pageId && p.published && !p.trashedAt);
                  return (
                    <a key={item.title} href={target ? '/pages/' + target.slug : '/services'}>
                      {item.image && <SiteImage src={item.image} alt="" sizes="(max-width: 600px) 100vw, 300px" />}
                      <strong>{item.title}</strong>
                      <span>{item.description}</span>
                      <b>
                        Explore
                        <ArrowRight size={16} />
                      </b>
                    </a>
                  );
                })}
              </div>
            </div>
          </section>
        )}
        {steps && steps.items.length > 0 && (
          <section className="about-steps">
            <div className="wrap">
              <h2>
                {steps.title} <span>{steps.highlight}</span>
              </h2>
              <Ornament />
              <ol>
                {steps.items.map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}
        <section className="about-next">
          <div className="wrap">
            {[
              ['Personal consultation', 'Bring one clear question about your business, your premises or your plans.', '/#contact', c.labels.book, '/media/service-vastu.png'],
              ['Free astrology tools', 'Read today’s horoscope, follow the planets or create your Kundli.', '/calculators', 'Open free calculators', '/media/service-astrology.png'],
            ].map(([title, text, href, label, image]) => (
              <a key={title} href={href}>
                <span>
                  <strong>{title}</strong>
                  <span>{text}</span>
                  <b>
                    {label}
                    <ArrowRight size={16} />
                  </b>
                </span>
                <SiteImage src={image} alt="" sizes="300px" />
              </a>
            ))}
          </div>
        </section>
      </>
    ),
  };
  return (
    <div className="rs about">
      {shown[0]?.type !== 'hero' && <h1 className="wrap">{page.title}</h1>}
      {shown.map((s) => {
        const render = renderers[s.id];
        return <div key={s.id}>{render ? render(s) : <PageBlock section={s} />}</div>;
      })}
    </div>
  );
}
function Story({ s, flip, children }: { s: PageSection; flip?: boolean; children?: React.ReactNode }) {
  return (
    <section className={'about-story' + (flip ? ' flip' : '')}>
      <div className="wrap">
        <div>
          <h2>
            <TwoTone title={s.title} />
          </h2>
          <Ornament />
          {paragraphs(s.body)}
          {children}
          <Action s={s} />
        </div>
        {s.image && <SiteImage src={s.image} alt={s.imageAlt} sizes="(max-width: 900px) 100vw, 600px" />}
      </div>
    </section>
  );
}
