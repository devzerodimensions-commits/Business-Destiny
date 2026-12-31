import defaults from '../content/default.json' with { type: 'json' };
import { menuTargets } from '../lib/site-menus.mjs';
import { earlierPaths, packagesPath, publicCatalogue, validateCatalogue } from '../lib/catalogue.mjs';
import { policyIds } from '../lib/policies.mjs';
import originalServicePages from '../content/service-pages-original.json' with { type: 'json' };
const gujarati = /[\u0A80-\u0AFF]/;
const recolour = {
  '#061426': '#0b2341',
  '#faf7ef': '#faf7f0',
  '#10263e': '#14273f',
};
// Revision 1 colours and the natural navy, gold and ivory that replaced them.
const natural = {
  '#06294a': '#0b2341',
  '#d19a3a': '#c39a4f',
  '#f4d27a': '#e6ca8c',
  '#f4f6f8': '#f7f3ea',
  '#f3f7fb': '#faf7f0',
  '#0b2a4a': '#14273f',
  '#0c3a64': '#17365a',
};
/** Only exact palette values change, so colours chosen by the owner are kept. */
const repaint = (value) =>
  typeof value === 'string'
    ? (natural[value.toLowerCase()] ?? value)
    : Array.isArray(value)
      ? value.map(repaint)
      : value && typeof value === 'object'
        ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, repaint(v)]))
        : value;
const soon = ' A fuller introduction from Tejas Parikh will be shared here soon.';
/** Adds the About Us page and points the existing About links at it. */
function addAboutPage(c) {
  const exists = c.pages.some((p) => p.id === 'about-us' || p.slug === 'about-us');
  if (!exists && c.pages.length >= 100) return { ...c, clientChangesRevision: 3 };
  const page = defaults.pages.find((p) => p.id === 'about-us');
  return {
    ...c,
    clientChangesRevision: 3,
    pages: exists ? c.pages : [...c.pages, structuredClone(page)],
    navigation: c.navigation.map((n) => (n.target === 'about' ? { ...n, target: '/pages/about-us' } : n)),
    footer: {
      ...c.footer,
      columns: c.footer.columns.map((column) => ({
        ...column,
        links: column.links.map((l) => (l.href === '/#about' ? { ...l, href: '/pages/about-us' } : l)),
      })),
    },
    sections: c.sections.map((s) =>
      s.id === 'about' && s.body?.endsWith(soon) ? { ...s, body: s.body.slice(0, -soon.length) } : s,
    ),
  };
}
/** The round Gochar, navy palette, new menus, English text and hidden prices.
 *  Runs once per saved website; later edits by the owner are kept. */
function applyClientChanges(c) {
  if (c.clientChangesRevision >= 3) return c;
  if (c.clientChangesRevision === 2) return addAboutPage(c);
  if (c.clientChangesRevision === 1) return addAboutPage(repaint(c));
  const starter = (id) => defaults.sections.find((s) => s.id === id);
  const navigation = c.navigation.map((n) =>
    gujarati.test(n.label)
      ? { ...n, label: defaults.navigation.find((d) => d.target === n.target)?.label ?? n.label }
      : n,
  );
  const added = defaults.navigation.filter(
    (d) => menuTargets.includes(d.target) && !navigation.some((n) => n.target === d.target),
  );
  const before = navigation.findIndex((n) => ['/panchang-janmakshar', 'contact'].includes(n.target));
  navigation.splice(before < 0 ? navigation.length : before, 0, ...structuredClone(added));
  const tools = defaults.footer.columns[1];
  const columns = c.footer.columns.map((column) => ({
    ...column,
    // The Panchang link moves into the new tools column.
    links: column.links.filter((l) => !gujarati.test(l.label)),
  }));
  if (columns.length < 4 && !columns.some((column) => column.title === tools.title))
    columns.splice(1, 0, structuredClone(tools));
  return addAboutPage({
    ...c,
    theme: {
      ...c.theme,
      background: defaults.theme.background,
      accent: defaults.theme.accent,
      sky: defaults.theme.sky,
    },
    chakra: {
      ...c.chakra,
      mode: 'gochar',
      accent: defaults.chakra.accent,
      highlight: defaults.chakra.highlight,
      surface: defaults.chakra.surface,
    },
    navigation: navigation.slice(0, 14),
    footer: { ...c.footer, columns },
    sections: c.sections.map((s) => {
      if (s.id === 'janmakshar-panchang' && gujarati.test(JSON.stringify(s)))
        return { ...structuredClone(starter(s.id)), visible: s.visible, image: s.image, imageAlt: s.imageAlt };
      if (s.id !== 'pricing') return s;
      return {
        ...s,
        body: s.body.startsWith('Indicative packages for this website preview') ? starter(s.id).body : s.body,
        items: s.items.map((item) => ({
          ...item,
          price: '',
          duration: '',
          features: item.features?.replace(
            /^One-to-one consultation$/m,
            '40-minute one-to-one consultation',
          ),
        })),
      };
    }),
    pages: c.pages.map((page) => ({
      ...page,
      sections: page.sections.map((s) =>
        s.design
          ? {
              ...s,
              design: {
                ...s.design,
                background: recolour[s.design.background?.toLowerCase()] ?? s.design.background,
                text: recolour[s.design.text?.toLowerCase()] ?? s.design.text,
              },
            }
          : s,
      ),
    })),
  });
}
const starterPlans = ['Focused clarity', 'Business consultation', 'Vastu consultation'];
/** Puts missing starter links back in their usual place and leaves the others alone. */
function withStarterLinks(navigation, targets) {
  const next = [...navigation];
  defaults.navigation.forEach((link, i) => {
    if (!targets.includes(link.target) || next.some((n) => n.target === link.target) || next.length >= 14) return;
    const earlier = defaults.navigation.slice(0, i).map((n) => n.target);
    const after = next.findLastIndex((n) => earlier.includes(n.target));
    next.splice(after + 1, 0, structuredClone(link));
  });
  return next;
}
// Fixed-price consultations can now be paid online, so this sentence is no longer right.
const earlierNote = 'Appointment times and site visits are confirmed with you before any payment.';
// Vastu and Muhurat reports have a fixed price now, so these two sentences changed.
const policyEdits = [
  ['For services priced on quotation, such as Vastu, Muhurat and site visits, we share', 'For services priced on quotation, such as site visits, we share'],
  ['- Where a price is marked “+” or “On request”, we', '- Where a price is a range, or is marked “+” or “On request”, we'],
];
/** Adds the terms, privacy and refund pages and the phone number once. Later edits and removals are kept. */
function addPolicies(c) {
  if (c.policyRevision >= 2) return c;
  if (c.policyRevision === 1)
    return {
      ...c,
      policyRevision: 2,
      pages: c.pages.map((page) =>
        policyIds.includes(page.id)
          ? {
              ...page,
              sections: page.sections.map((s) => ({
                ...s,
                body: policyEdits.reduce((body, [from, to]) => body.replace(from, to), s.body),
              })),
            }
          : page,
      ),
    };
  const missing = defaults.pages.filter(
    (page) => policyIds.includes(page.id) && !c.pages.some((p) => p.id === page.id || p.slug === page.slug),
  );
  return {
    ...c,
    policyRevision: 2,
    pages: [...c.pages, ...structuredClone(missing)].slice(0, Math.max(100, c.pages.length)),
    contact: { ...c.contact, phone: c.contact.phone || c.contact.whatsapp },
  };
}
/** Gives every header link a visible switch. Once, it also hides Free Calculators in the header and
 *  renames Packages to Instant Results. Later choices and labels by the owner are kept. */
function updateMenu(c) {
  const first = !(c.menuRevision >= 1);
  const rename = (link, path) =>
    first && path === packagesPath && link.label === 'Packages' ? { ...link, label: 'Instant Results' } : link;
  return {
    ...c,
    menuRevision: 1,
    navigation: c.navigation.map((n) => ({
      ...rename(n, n.target),
      visible: first && n.target === '/calculators' ? false : n.visible !== false,
    })),
    footer: {
      ...c.footer,
      columns: c.footer.columns.map((column) => ({ ...column, links: column.links.map((l) => rename(l, l.href)) })),
    },
  };
}
const fixedPrices = ['lakshya-home-vastu', 'lakshya-industrial-vastu', 'lakshya-muhurat'];
/** Adds the price list, one Instant Results link and the homepage overview.
 *  Revision 1 replaced most of the header with four links; revision 2 undoes that.
 *  Revision 3 corrects the consultation note. Revision 4 gives Vastu and Muhurat reports a fixed price.
 *  Runs once per saved website; later edits by the owner are kept. */
function addCatalogue(c) {
  const catalogue = structuredClone(c.catalogue ?? defaults.catalogue);
  if (!(c.catalogueRevision >= 3) && catalogue.consultation?.note === earlierNote)
    catalogue.consultation.note = defaults.catalogue.consultation.note;
  if (!(c.catalogueRevision >= 4) && catalogue.lakshya) {
    catalogue.lakshya.note = catalogue.lakshya.note.replace('A + sign shows a starting price. ', '');
    for (const item of catalogue.lakshya.groups.flatMap((g) => g.items))
      if (fixedPrices.includes(item.id)) item.from = false;
  }
  const next = { ...c, catalogue, catalogueRevision: 4 };
  if (c.catalogueRevision >= 2) return next;
  const undo = c.catalogueRevision === 1;
  const navigation = withStarterLinks(
    c.navigation.filter((n) => !earlierPaths.includes(n.target)),
    undo ? defaults.navigation.map((n) => n.target) : [packagesPath],
  );
  const sections = c.sections.map((s) =>
    undo && s.id === 'pricing' && s.items.every((i) => starterPlans.includes(i.title) && !i.price)
      ? { ...s, visible: true }
      : s,
  );
  if (!undo && !sections.some((s) => s.id === 'packages') && sections.length < 30) {
    const after = ['industries', 'hero'].map((id) => sections.findIndex((s) => s.id === id)).find((i) => i >= 0) ?? -1;
    sections.splice(after + 1, 0, structuredClone(defaults.sections.find((s) => s.id === 'packages')));
  }
  const packages = { label: 'Instant Results', href: packagesPath };
  const plans = { label: 'Consultations', href: '/#pricing' };
  const relink = (l) => {
    if (undo && l.href === '/destiny-reports') return [plans, packages];
    if (undo && earlierPaths.slice(2).includes(l.href)) return [];
    if (undo && l.href === '/astro-tools')
      return [{ label: l.label === 'Astro Tools' ? 'Free Calculators' : l.label, href: '/calculators' }];
    return !undo && l.href === '/#pricing' ? [l, packages] : [l];
  };
  return {
    ...next,
    navigation,
    sections,
    footer: {
      ...c.footer,
      columns: c.footer.columns.map((column) => ({
        ...column,
        links: column.links.flatMap(relink).slice(0, 15),
      })),
    },
  };
}
// Extend older saved websites without overwriting their existing content.
export function upgradeContent(content) {
  let sections = content.sections;
  if (!content.homepageRevision && Array.isArray(sections)) {
    sections = sections.map((s) =>
      s.id === 'about' &&
      (!s.image || s.image === '/media/business-destiny-hd.png')
        ? {
            ...s,
            image: '/media/tejas-parikh-portrait.png',
            imageAlt:
              'Tejas Parikh, Business Destiny founder and astrology consultant',
          }
        : s,
    );
    for (const [id, before] of [
      ['business-milestones', 'about'],
      ['consultation-preparation', 'pricing'],
    ]) {
      if (!sections.some((s) => s.id === id) && sections.length < 30) {
        const index = sections.findIndex((s) => s.id === before);
        sections.splice(
          index < 0 ? sections.length : index,
          0,
          structuredClone(defaults.sections.find((s) => s.id === id)),
        );
      }
    }
  }
  if ((content.homepageRevision ?? 0) < 3 && Array.isArray(sections)) {
    sections = sections.map((s) =>
      s.id === 'consultation-preparation'
        ? {
            ...structuredClone(defaults.sections.find((d) => d.id === s.id)),
            visible: s.visible,
          }
        : s,
    );
  }
  let updated = content;
  if ((content.homepageRevision ?? 0) < 4 && Array.isArray(sections)) {
    const replaced = [
      'hero',
      'industries',
      'services',
      'about',
      'process',
      'consultation-preparation',
      'contact',
    ];
    sections = sections.map((s) =>
      replaced.includes(s.id)
        ? {
            ...structuredClone(defaults.sections.find((d) => d.id === s.id)),
            visible: s.visible,
            ...(s.id === 'about'
              ? { image: s.image, imageAlt: s.imageAlt }
              : {}),
          }
        : s,
    );
    for (const id of ['industrial-questions', 'industrial-scenarios'])
      if (!sections.some((s) => s.id === id) && sections.length < 30) {
        const index = sections.findIndex((s) => s.id === 'about');
        sections.splice(
          index < 0 ? sections.length : index,
          0,
          structuredClone(defaults.sections.find((s) => s.id === id)),
        );
      }
    updated = {
      ...content,
      brand: {
        ...content.brand,
        descriptor: defaults.brand.descriptor,
        strapline: defaults.brand.strapline,
        availability: defaults.brand.availability,
      },
      heroNote: defaults.heroNote,
      artTag: defaults.artTag,
      labels: {
        ...content.labels,
        book: defaults.labels.book,
        explore: defaults.labels.explore,
      },
      footer: {
        ...content.footer,
        tagline: defaults.footer.tagline,
        note: defaults.footer.note,
        contactText: defaults.footer.contactText,
      },
      form: {
        ...content.form,
        fields: [
          ...(content.form?.fields || []),
          ...defaults.form.fields.filter(
            (f) => !content.form?.fields?.some((x) => x.name === f.name),
          ),
        ],
        questionLabel: defaults.form.questionLabel,
        questionPlaceholder: defaults.form.questionPlaceholder,
        consent: defaults.form.consent,
      },
    };
  }
  if (!content.businessChallengesRevision && Array.isArray(sections)) {
    sections = sections.map((s) =>
      s.id === 'services'
        ? {
            ...structuredClone(
              defaults.sections.find((d) => d.id === 'services'),
            ),
            visible: s.visible,
          }
        : s,
    );
  }
  let pages = [...(content.pages ?? [])];
  const media = [...(content.media ?? [])];
  if (!content.servicePagesRevision) {
    for (const page of defaults.pages) {
      if (
        pages.length < 100 &&
        !pages.some((p) => p.id === page.id || p.slug === page.slug)
      )
        pages.push(structuredClone(page));
    }
    sections = sections.map((s) =>
      s.id === 'consultation-preparation'
        ? {
            ...s,
            items: s.items.map((item) => {
              const page = pages.find((p) => p.title === item.title);
              return page ? { ...item, pageId: page.id } : item;
            }),
          }
        : s,
    );
    for (const image of defaults.media)
      if (media.length < 200 && !media.some((m) => m.image === image.image))
        media.push(structuredClone(image));
  }
  if (!content.serviceDesignRevision) {
    pages = pages.map((page) => {
      const original = originalServicePages.find((p) => p.id === page.id);
      const redesigned = defaults.pages.find((p) => p.id === page.id);
      if (!original || !redesigned || page.trashedAt) return page;
      // Upgrade only untouched starter sections; keep owner-authored content intact.
      return JSON.stringify(page.sections) === JSON.stringify(original.sections)
        ? { ...page, sections: structuredClone(redesigned.sections) }
        : page;
    });
  }
  if (!content.serviceColourRevision) {
    pages = pages.map((page) => {
      if (!defaults.pages.some((p) => p.id === page.id) || page.trashedAt)
        return page;
      let visibleIndex = 0;
      return {
        ...page,
        sections: page.sections.map((section) => {
          if (!section.visible) return section;
          const light = visibleIndex++ % 2 === 1;
          return {
            ...section,
            design: {
              ...section.design,
              background: light ? '#faf7ef' : '#061426',
              text: light ? '#10263e' : '#f4f6f8',
            },
          };
        }),
      };
    });
  }
  if (!content.businessServicePagesRevision) {
    for (const page of defaults.pages.filter((p) =>
      p.id.startsWith('business-service-'),
    )) {
      if (
        pages.length < 100 &&
        !pages.some((p) => p.id === page.id || p.slug === page.slug)
      )
        pages.push(structuredClone(page));
    }
    sections = sections.map((s) =>
      s.id === 'services'
        ? {
            ...s,
            items: s.items.map((item) => {
              const starter = defaults.sections
                .find((s) => s.id === 'services')
                .items.find((i) => i.title === item.title);
              return !item.pageId &&
                starter &&
                pages.some((p) => p.id === starter.pageId)
                ? { ...item, pageId: starter.pageId }
                : item;
            }),
          }
        : s,
    );
  }
  if (!content.requestedChangesRevision && Array.isArray(sections)) {
    sections = [...sections];
    for (const [id, before] of [['business-journey', 'industries'], ['janmakshar-panchang', 'pricing'], ['testimonials', 'faq']]) {
      if (!sections.some((s) => s.id === id)) {
        const index = sections.findIndex((s) => s.id === before);
        sections.splice(index < 0 ? sections.length : index, 0, structuredClone(defaults.sections.find((s) => s.id === id)));
      }
    }
    sections = sections.map((s) => s.id === 'about' ? {...s, ...Object.fromEntries(['title', 'highlight', 'description', 'body'].map((key) => [key, defaults.sections.find((s) => s.id === 'about')[key]]))} : s);
    updated = {...updated, brand: {...updated.brand, name: defaults.brand.name, strapline: defaults.brand.strapline}};
  }
  const navigation = content.navigationRevision ? [...content.navigation] : structuredClone(defaults.navigation);
  if (!content.requestedChangesRevision && !navigation.some((n) => n.target === 'janmakshar-panchang')) navigation.splice(Math.max(0, navigation.length - 1), 0, {label: 'Janmakshar & Panchang', target: 'janmakshar-panchang'});
  if (!content.gujaratiToolsRevision) {
    sections = sections.map((s) => s.id === 'janmakshar-panchang' ? {...structuredClone(defaults.sections.find((d) => d.id === s.id)), visible: s.visible} : s);
    const index = navigation.findIndex((n) => n.target === 'janmakshar-panchang');
    if (!navigation.some((n) => n.target === '/panchang-janmakshar')) {
      const link = {label: 'Panchang / Janmakshar', target: '/panchang-janmakshar'};
      if (index >= 0) navigation[index] = link;
      else navigation.push(link);
    }
  }
  return updateMenu(addPolicies(addCatalogue(applyClientChanges({
    ...updated,
    requestedChangesRevision: 1,
    gujaratiToolsRevision: 1,
    businessServicePagesRevision: 1,
    serviceColourRevision: 1,
    serviceDesignRevision: 1,
    businessChallengesRevision: 1,
    navigationRevision: 1,
    navigation,
    sections,
    chakra: {
      ...defaults.chakra,
      ...content.chakra,
      ...(!content.palmVisualRevision ? { mode: 'palm' } : {}),
    },
    palmVisualRevision: 1,
    // Fills in the WhatsApp number once; a number changed or cleared in the admin later is kept.
    contact: {
      ...defaults.contact,
      ...content.contact,
      ...(!content.whatsappRevision && !content.contact?.whatsapp ? { whatsapp: defaults.contact.whatsapp } : {}),
    },
    whatsappRevision: 1,
    heroEnquiry: {
      ...structuredClone(defaults.heroEnquiry),
      ...content.heroEnquiry,
      ...(!content.requestedChangesRevision ? {visible: false} : {}),
    },
    thankYou: { ...defaults.thankYou, ...content.thankYou },
    homepageRevision: Math.max(content.homepageRevision ?? 0, 4),
    pages,
    servicePagesRevision: 1,
    posts: content.posts ?? structuredClone(defaults.posts),
    media,
    blog: { ...defaults.blog, ...content.blog },
    footer: {
      ...defaults.footer,
      ...updated.footer,
      ...(!content.navigationRevision
        ? {
            columns: [
              structuredClone(defaults.footer.columns[0]),
              ...(updated.footer?.columns ?? defaults.footer.columns).slice(1),
            ],
          }
        : {}),
    },
  }))));
}
export function publicContent(content) {
  const c = upgradeContent(content);
  return {
    ...c,
    pages: c.pages.filter((p) => p.published && !p.trashedAt),
    navigation: c.navigation.filter(
      (n) =>
        n.visible &&
        !c.pages.some(
          (p) =>
            (!p.published || p.trashedAt) && n.target === '/pages/' + p.slug,
        ),
    ),
    footer: {
      ...c.footer,
      columns: c.footer.columns.map((col) => ({
        ...col,
        links: col.links.filter(
          (l) =>
            !c.pages.some(
              (p) =>
                (!p.published || p.trashedAt) && l.href === '/pages/' + p.slug,
            ),
        ),
      })),
    },
    posts: c.posts.filter((p) => p.published),
    catalogue: publicCatalogue(c.catalogue),
    media: [],
  };
}
export function validateCMS(c, fail) {
  validateCatalogue(c.catalogue, fail);
  const chakra = c.chakra;
  if (
    !chakra ||
    !['gochar', 'palm', 'zodiac', 'orrery', 'image', 'none'].includes(chakra.mode) ||
    !['clockwise', 'counterclockwise'].includes(chakra.direction)
  )
    fail('Choose a valid hero visual.');
  for (const key of [
    'faceOn',
    'autoRotate',
    'floating',
    'glow',
    'interactive',
    'useThemeColours',
  ])
    if (typeof chakra[key] !== 'boolean') fail('Invalid chakra option: ' + key);
  for (const [key, min, max] of [
    ['speed', 0, 3],
    ['scale', 0.6, 1.25],
    ['tilt', -30, 30],
  ])
    if (!Number.isFinite(chakra[key]) || chakra[key] < min || chakra[key] > max)
      fail('Invalid chakra ' + key);
  for (const key of ['accent', 'highlight', 'surface'])
    if (!/^#[0-9a-f]{6}$/i.test(chakra[key]))
      fail('Choose a valid chakra colour.');
  const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  for (const key of ['pages', 'posts']) {
    if (!Array.isArray(c[key]) || c[key].length > 100)
      fail('Use up to 100 ' + key + '.');
    const slugs = new Set(),
      ids = new Set();
    for (const item of c[key]) {
      if (
        !item ||
        typeof item.id !== 'string' ||
        ids.has(item.id) ||
        typeof item.slug !== 'string' ||
        item.slug.length > 100 ||
        !slugPattern.test(item.slug) ||
        slugs.has(item.slug)
      )
        fail(
          'Each ' +
            key +
            ' entry needs a unique ID and URL slug (lowercase letters, numbers and hyphens).',
        );
      ids.add(item.id);
      slugs.add(item.slug);
      if (
        typeof item.title !== 'string' ||
        !item.title.trim() ||
        typeof item.published !== 'boolean'
      )
        fail('Add a title and publication status.');
      if (key === 'posts') {
        for (const field of [
          'excerpt',
          'body',
          'category',
          'author',
          'date',
          'image',
          'imageAlt',
        ])
          if (typeof item[field] !== 'string') fail('Invalid post ' + field);
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(item.date) ||
          !Number.isFinite(Date.parse(item.date))
        )
          fail('Choose a valid post date.');
      } else {
        for (const field of ['trashedAt', 'updatedAt'])
          if (
            item[field] !== undefined &&
            (typeof item[field] !== 'string' ||
              !Number.isFinite(Date.parse(item[field])))
          )
            fail('Invalid page date.');
        if (!Array.isArray(item.sections) || item.sections.length > 30)
          fail('Use up to 30 sections per page.');
        const sectionIds = new Set();
        for (const section of item.sections) {
          if (
            !section ||
            typeof section.id !== 'string' ||
            sectionIds.has(section.id) ||
            typeof section.visible !== 'boolean' ||
            !['hero', 'text', 'image', 'cards', 'cta'].includes(section.type)
          )
            fail('Invalid page section.');
          sectionIds.add(section.id);
          if (section.design !== undefined) {
            const d = section.design;
            if (
              d?.layout !== undefined &&
              ![
                'standard',
                'editorial',
                'spotlight',
                'panorama',
                'numeric',
                'list',
                'timeline',
                'numbered',
                'questions',
                'reading',
                'banner',
              ].includes(d.layout)
            )
              fail('Choose a supported section layout.');
            if (
              !d ||
              !['left', 'center', 'right'].includes(d.align) ||
              !Number.isFinite(d.padding) ||
              d.padding < 0 ||
              d.padding > 100 ||
              ![1, 2, 3, 4].includes(d.columns)
            )
              fail('Invalid section design.');
            for (const key of ['background', 'text'])
              if (
                typeof d[key] !== 'string' ||
                (d[key] && !/^#[0-9a-f]{6}$/i.test(d[key]))
              )
                fail('Invalid section colour.');
          }
          for (const field of [
            'title',
            'description',
            'body',
            'image',
            'imageAlt',
            'buttonLabel',
            'buttonUrl',
          ])
            if (typeof section[field] !== 'string')
              fail('Invalid page section ' + field);
          if (
            !Array.isArray(section.items) ||
            section.items.length > 40 ||
            section.items.some(
              (i) =>
                !i ||
                typeof i.title !== 'string' ||
                typeof i.description !== 'string',
            )
          )
            fail('Invalid page cards.');
        }
      }
    }
  }
  if (
    !Array.isArray(c.media) ||
    c.media.length > 200 ||
    c.media.some(
      (m) =>
        !m ||
        typeof m.name !== 'string' ||
        typeof m.image !== 'string' ||
        typeof m.id !== 'string',
    )
  )
    fail('Invalid media library (up to 200 images).');
  if (
    !c.blog ||
    typeof c.blog.visible !== 'boolean' ||
    ['eyebrow', 'title', 'description', 'linkLabel', 'allLabel'].some(
      (k) => typeof c.blog[k] !== 'string',
    )
  )
    fail('Invalid journal settings.');
  if (
    !Array.isArray(c.footer.columns) ||
    c.footer.columns.length > 4 ||
    c.footer.columns.some(
      (col) =>
        !col ||
        typeof col.title !== 'string' ||
        !Array.isArray(col.links) ||
        col.links.length > 15 ||
        col.links.some(
          (l) =>
            !l || typeof l.label !== 'string' || typeof l.href !== 'string',
        ),
    )
  )
    fail('Invalid footer links.');
  function links(value) {
    if (!value || typeof value !== 'object') return;
    for (const [key, v] of Object.entries(value)) {
      if (
        ['href', 'buttonUrl'].includes(key) &&
        typeof v === 'string' &&
        v &&
        !/^(\/(?!\/)|#[a-z0-9-]|https:\/\/|mailto:|tel:)/i.test(v)
      )
        fail('Links must use a website path, HTTPS, email or phone URL.');
      if (v && typeof v === 'object') links(v);
    }
  }
  links(c);
}
