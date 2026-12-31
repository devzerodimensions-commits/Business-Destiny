'use client';
import { useEffect, useRef, useState } from 'react';
import { LanguageSwitcher } from './language-switcher';
import { ArrowRight, ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';
import type { Content } from './page';
import { SiteImage } from './site-image';
import { HoroscopeIcon } from './horoscope-icons';
import { isCatalogueRoute } from '@/lib/catalogue.mjs';
import {
  calculatorCategories,
  calculatorMenu,
  horoscopeMenu,
  menuTargets,
  transitMenu,
} from '@/lib/site-menus.mjs';

type Link = { href: string; label: string; note?: string; image?: string; icon?: string; badge?: string };
const horoscopeLinks: Link[] = horoscopeMenu
  .slice(0, 11)
  .map((h) => ({ href: '/horoscope/' + h.slug, label: h.title, icon: h.slug, badge: h.badge }));
horoscopeLinks.splice(4, 0, {
  href: '/panchang-janmakshar#panchang',
  label: 'Today’s Panchang',
  icon: 'panchang',
}, {
  href: '/panchang-janmakshar#muhurat',
  label: 'Muhurat Finder',
  icon: 'panchang',
});
type MenuGroup = { title?: string; links: Link[] };
const menus: Record<string, { all: string; groups: MenuGroup[] }> = {
  '/transit': {
    all: 'See all planetary transits',
    groups: [
      {
        links: transitMenu.map((p) => ({
          href: '/transit/' + p.slug,
          label: p.title + ' Transit',
          note: p.sanskrit,
          image: `/media/planets/${p.slug}.webp`,
        })),
      },
    ],
  },
  '/horoscope': {
    all: 'View all Horoscopes',
    groups: [{ title: 'Horoscope', links: horoscopeLinks }],
  },
  '/calculators': {
    all: 'See all free calculators',
    groups: calculatorCategories.map((title) => ({
      title,
      links: calculatorMenu
        .filter((c) => c.category === title)
        .map((c) => ({
          href: '/calculators/' + c.slug,
          label: c.title.replace(/ Calculator$/, ''),
        })),
    })),
  },
};
export function SiteHeader({ c, route }: { c: Content; route: string }) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState('');
  const header = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    const close = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) setMenu('');
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Return focus to the control that opened the menu.
      const button = header.current?.querySelector<HTMLElement>('.nav-item.open > button');
      setMenu('');
      setOpen(false);
      button?.focus();
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
      document.removeEventListener('keydown', escape);
      clearTimeout(timer.current);
    };
  }, []);
  // Hover opens menus for a mouse only; touch and keyboard use the button.
  const hover = (target: string) => (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !matchMedia('(min-width: 1280px)').matches) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMenu(target), target ? 90 : 220);
  };
  const links = c.navigation.filter(
    (n) =>
      n.visible !== false &&
      (menuTargets.includes(n.target) ||
      c.sections.some((s) => s.id === n.target && s.visible) ||
      ['/blog', '/services', '/panchang-janmakshar'].includes(n.target) ||
      c.pages.some((p) => '/pages/' + p.slug === n.target && p.published)),
  );
  const close = () => {
    setOpen(false);
    setMenu('');
  };
  return (
    <header className="site-header" ref={header}>
      <div className="header wrap">
        <a href="/" className="brand">
          <SiteImage src={c.brand.logo} alt="Business Destiny logo" loading="eager" sizes="200px" />
          <span className="notranslate" translate="no">
            {c.brand.name}
            <small>{c.brand.descriptor}</small>
          </span>
        </a>
        <button
          type="button"
          className="menu iconbutton"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <LanguageSwitcher />
      <nav id="site-nav" className={open ? 'nav open' : 'nav'} aria-label="Main navigation">
        <div className="nav-inner">
          {links.map((n) => {
            const items = menus[n.target];
            const href =
              n.target === 'services' ? '/services' : n.target.startsWith('/') ? n.target : '/#' + n.target;
            const current =
              route === href ||
              (items && route.startsWith(n.target + '/')) ||
              (n.target === '/packages' && isCatalogueRoute(route))
                ? 'page'
                : undefined;
            if (!items)
              return (
                <a key={n.target} href={href} aria-current={current} onClick={close}>
                  {n.label}
                </a>
              );
            const shown = menu === n.target;
            const id = 'menu-' + n.target.slice(1);
            return (
              <div
                key={n.target}
                className={'nav-item' + (shown ? ' open' : '')}
                onPointerEnter={hover(n.target)}
                onPointerLeave={hover('')}
              >
                <button
                  type="button"
                  aria-expanded={shown}
                  aria-controls={id}
                  aria-current={current}
                  onClick={(e) => {
                    clearTimeout(timer.current);
                    // A mouse has already opened it by hovering, so keep it open.
                    const mouse =
                      e.detail > 0 && matchMedia('(hover: hover) and (min-width: 1280px)').matches;
                    setMenu(shown && !mouse ? '' : n.target);
                  }}
                >
                  {n.label}
                  <ChevronDown size={15} aria-hidden="true" />
                </button>
                <div id={id} className={'mega mega-' + n.target.slice(1)} hidden={!shown}>
                  <div className="mega-groups">
                    {items.groups.map((group, i) => (
                      <div key={i}>
                        {group.title && <strong>{group.title}</strong>}
                        <ul>
                          {group.links.map((link) => (
                            <li key={link.href}>
                              <a
                                href={link.href}
                                aria-current={route === link.href ? 'page' : undefined}
                                onClick={close}
                              >
                                {link.image && (
                                  <img src={link.image} width="34" height="34" alt="" loading="lazy" />
                                )}
                                {link.icon && <HoroscopeIcon slug={link.icon} />}
                                <span>
                                  {link.label}
                                  {link.badge && <em>{link.badge}</em>}
                                  {link.note && <small>{link.note}</small>}
                                </span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <a className="mega-all" href={n.target} onClick={close}>
                    {items.all}
                    <ArrowRight size={15} />
                  </a>
                </div>
              </div>
            );
          })}
          <a className="button small nav-cta" href="/#contact" onClick={close}>
            {c.labels.book}
            <ArrowUpRight size={16} />
          </a>
        </div>
      </nav>
      </div>
    </header>
  );
}
