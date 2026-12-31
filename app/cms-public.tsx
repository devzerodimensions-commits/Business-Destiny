import { PageBlock } from './page-block';
import { SiteImage } from './site-image';
import { ArrowRight, ArrowUpRight, Mail, Phone } from 'lucide-react';
import type { Content } from './page';
import PolicyPage from './policy-page';
import { policyIds, policyPages } from '@/lib/policies.mjs';
import {
  ServicesDirectory,
  ServiceNavigation,
  availableServices,
  serviceHref,
} from './services-directory';
export function BlogCards({
  c,
  all = false,
  preview = false,
}: {
  c: Content;
  all?: boolean;
  preview?: boolean;
}) {
  const posts = c.posts
    .filter((p) => preview || p.published)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!all && (!c.blog.visible || !posts.length)) return null;
  return (
    <section className="journal-section wrap" id="journal">
      <div className="journal-heading">
        <div>
          <div className="eyebrow">{c.blog.eyebrow}</div>
          <h2>{c.blog.title}</h2>
          <p>{c.blog.description}</p>
        </div>
        {!all && (
          <a
            className="textlink"
            href={'/blog' + (preview ? '?preview=1' : '')}
          >
            {c.blog.allLabel}
            <ArrowUpRight size={18} />
          </a>
        )}
      </div>
      <div className="journal-grid">
        {(all ? posts : posts.slice(0, 3)).map((p) => (
          <article className="journal-card" key={p.id}>
            <a
              href={'/blog/' + p.slug + (preview ? '?preview=1' : '')}
              tabIndex={-1}
              aria-hidden="true"
            >
              {p.image && <SiteImage src={p.image} alt={p.imageAlt} sizes="(max-width: 700px) 100vw, 33vw" />}
            </a>
            <div>
              <span className="journal-category">{p.category}</span>
              <h3>
                <a href={'/blog/' + p.slug + (preview ? '?preview=1' : '')}>
                  {p.title}
                </a>
              </h3>
              <p>{p.excerpt}</p>
              <a
                className="textlink"
                href={'/blog/' + p.slug + (preview ? '?preview=1' : '')}
              >
                {c.blog.linkLabel}
                <ArrowRight size={17} />
              </a>
            </div>
          </article>
        ))}
      </div>
      {!posts.length && <p>No articles have been published yet.</p>}
    </section>
  );
}
export function ContentRoute({
  c,
  path,
  preview,
}: {
  c: Content;
  path: string;
  preview: boolean;
}) {
  if (path === '/services')
    return <ServicesDirectory c={c} preview={preview} />;
  if (path === '/blog') return <BlogCards c={c} all preview={preview} />;
  const post = path.startsWith('/blog/')
    ? c.posts.find(
        (p) => '/blog/' + p.slug === path && (preview || p.published),
      )
    : null;
  if (post)
    return (
      <article className="article-page wrap">
        <a className="textlink" href={'/blog' + (preview ? '?preview=1' : '')}>
          ← All articles
        </a>
        <div className="eyebrow">{post.category}</div>
        <h1>{post.title}</h1>
        <p className="article-meta">
          {post.author} · <time dateTime={post.date}>{post.date}</time>
        </p>
        <p className="article-intro">{post.excerpt}</p>
        {post.image && (
          <SiteImage className="article-image" src={post.image} alt={post.imageAlt} loading="eager" />
        )}
        <div className="article-body">
          {post.body.split(/\n\s*\n/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </article>
    );
  const page = c.pages.find(
    (p) =>
      '/pages/' + p.slug === path && !p.trashedAt && (preview || p.published),
  );
  if (page && policyIds.includes(page.id)) return <PolicyPage page={page} c={c} />;
  if (page)
    return (
      <div
        className={
          'dynamic-page' +
          (page.sections.some((s) => s.type === 'hero')
            ? ' service-detail-page'
            : '')
        }
      >
        <header className="wrap page-title">
          <a
            className="textlink"
            href={'/services' + (preview ? '?preview=1' : '')}
          >
            ← All services
          </a>
          <div className="eyebrow">{c.brand.name}</div>
          <h1>{page.title}</h1>
        </header>
        {availableServices(c, preview).some((p) => p.id === page.id) && (
          <ServiceNavigation page={page} preview={preview} />
        )}
        {page.sections
          .filter((s) => s.visible)
          .map((s) => (
            <PageBlock key={s.id} section={s} />
          ))}
        {availableServices(c, preview).some((p) => p.id === page.id) && (
          <section className="related-services wrap">
            <div className="eyebrow">KEEP EXPLORING</div>
            <h2>Another perspective for your business.</h2>
            <div>
              {availableServices(c, preview)
                .filter(
                  (p) =>
                    p.id !== page.id &&
                    p.id.startsWith('business-service-') ===
                      page.id.startsWith('business-service-'),
                )
                .slice(0, 3)
                .map((p) => (
                  <a key={p.id} href={serviceHref(p, preview)}>
                    {p.title}
                    <ArrowUpRight size={20} />
                  </a>
                ))}
            </div>
            <a
              className="textlink"
              href={'/services' + (preview ? '?preview=1' : '')}
            >
              View all services <ArrowRight size={17} />
            </a>
          </section>
        )}
      </div>
    );
  return (
    <div className="wrap page-title">
      <h1>Page not found</h1>
      <p>This page is unavailable or has not been published.</p>
      <a className="button" href="/">
        Back to home
      </a>
    </div>
  );
}
export function SiteFooter({ c }: { c: Content }) {
  const policies = policyPages(c.pages);
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-callout">
          <div>
            <div className="eyebrow">{c.brand.name}</div>
            <h2>{c.footer.tagline}</h2>
          </div>
          <a className="button" href="/#contact">
            {c.labels.book}
            <ArrowUpRight size={19} />
          </a>
        </div>
        <div className="footer-columns">
          <div className="footer-business">
            <a href="/">
              <SiteImage src={c.brand.logo} alt={c.brand.name} sizes="200px" />
            </a>
            <p>{c.brand.strapline}</p>
            <small>{c.footer.note}</small>
          </div>
          {c.footer.columns.map((col, i) => (
            <div key={i}>
              <h3>{col.title}</h3>
              <nav aria-label={col.title}>
                {col.links.map((link, j) => (
                  <a
                    key={j}
                    href={
                      link.href === '/#services' && link.label === 'Services'
                        ? '/services'
                        : link.href
                    }
                  >
                    {link.label}
                  </a>
                ))}
              </nav>
            </div>
          ))}
          <div className="footer-contact">
            <h3>{c.footer.contactTitle}</h3>
            <p>{c.footer.contactText}</p>
            {c.contact.email && (
              <a href={'mailto:' + c.contact.email}>
                <Mail size={16} />
                {c.contact.email}
              </a>
            )}
            {c.contact.phone && (
              <a href={'tel:' + c.contact.phone.replace(/[^+0-9]/g, '')}>
                <Phone size={16} />
                {c.contact.phone}
              </a>
            )}
            {c.contact.address && <p>{c.contact.address}</p>}
            <a className="textlink" href="/#contact">
              {c.labels.book}
              <ArrowRight size={16} />
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {c.brand.name}. {c.footer.rights}
          </span>
          {policies.length > 0 && (
            <nav className="footer-policies" aria-label="Policies">
              {policies.map((p) => (
                <a key={p.id} href={'/pages/' + p.slug}>{p.title}</a>
              ))}
            </nav>
          )}
          <a href="/admin">Admin login</a>
        </div>
      </div>
    </footer>
  );
}
