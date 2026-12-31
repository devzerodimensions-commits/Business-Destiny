import { test } from 'node:test';
import assert from 'node:assert/strict';
import { policyIds, policyPages } from '../lib/policies.mjs';
import defaults from '../content/default.json' with { type: 'json' };
import originalServicePages from '../content/service-pages-original.json' with { type: 'json' };
import { upgradeContent, publicContent, validateCMS } from './cms.mjs';
import { handleAPI } from './api.mjs';
const fail = (message) => {
  throw Error(message);
};

test('Service redesign upgrades starter layouts while preserving owner edits and page status', () => {
  const content = structuredClone(defaults);
  delete content.serviceDesignRevision;
  content.pages = structuredClone(originalServicePages);
  content.pages[0].published = false;
  content.pages[1].sections[0].title = 'Owner-written headline';
  const next = upgradeContent(content);
  assert.equal(next.pages[0].sections[0].design.layout, 'editorial');
  assert.equal(next.pages[0].published, false);
  assert.equal(next.pages[1].sections[0].title, 'Owner-written headline');
  assert.equal(next.pages[2].sections[0].design.layout, 'panorama');
  validateCMS(next, fail);
  assert.deepEqual(upgradeContent(next).pages, next.pages);
});

test('Service pages seed once, link homepage cards and preserve admin edits and deletions', () => {
  const old = structuredClone(defaults);
  delete old.servicePagesRevision;
  old.pages = [];
  const next = upgradeContent(old);
  assert.equal(next.pages.length, defaults.pages.length);
  validateCMS(next, fail);
  assert.ok(
    next.sections
      .find((s) => s.id === 'consultation-preparation')
      .items.every((i) => next.pages.some((p) => p.id === i.pageId)),
  );
  next.pages[0].title = 'My edited service';
  next.pages[1].trashedAt = new Date().toISOString();
  next.pages.pop();
  const again = upgradeContent(next);
  assert.equal(again.pages.length, defaults.pages.length - 1);
  assert.equal(again.pages[0].title, 'My edited service');
  assert.equal(publicContent(again).pages.length, defaults.pages.length - 2);
});

test('Business services upgrade existing sites once without replacing edits or restoring deleted pages', () => {
  const old = structuredClone(defaults);
  delete old.businessServicePagesRevision;
  old.pages = old.pages.filter((p) => !p.id.startsWith('business-service-'));
  const items = old.sections.find((s) => s.id === 'services').items;
  for (const item of items) delete item.pageId;
  items[0].description = 'Owner description';
  const next = upgradeContent(old);
  const services = next.sections.find((s) => s.id === 'services').items;
  assert.equal(services[0].description, 'Owner description');
  assert.ok(
    services.every((item) =>
      next.pages.some((p) => p.id === item.pageId && p.sections.length === 6),
    ),
  );
  validateCMS(next, fail);
  next.pages.find((p) => p.id === services[0].pageId).published = false;
  next.pages = next.pages.filter((p) => p.id !== services[1].pageId);
  const again = upgradeContent(next);
  assert.deepEqual(again.pages, next.pages);
  assert.ok(
    !publicContent(again).pages.some(
      (p) => p.id === services[0].pageId || p.id === services[1].pageId,
    ),
  );
});
test('Homepage additions upgrade once and preserve later admin choices', () => {
  const old = structuredClone(defaults);
  delete old.homepageRevision;
  old.sections = old.sections.filter(
    (s) => !['business-milestones', 'consultation-preparation'].includes(s.id),
  );
  old.sections.find((s) => s.id === 'about').image =
    '/media/business-destiny-hd.png';
  const next = upgradeContent(old);
  assert.equal(next.sections.length, old.sections.length + 2);
  assert.equal(
    next.sections.find((s) => s.id === 'about').image,
    '/media/tejas-parikh-portrait.png',
  );
  assert.equal(
    old.sections.find((s) => s.id === 'about').image,
    '/media/business-destiny-hd.png',
  );
  next.sections.find((s) => s.id === 'business-milestones').visible = false;
  next.sections.find((s) => s.id === 'about').image = '/media/owner-photo.png';
  const again = upgradeContent(next);
  assert.equal(again.sections.length, next.sections.length);
  assert.equal(
    again.sections.find((s) => s.id === 'business-milestones').visible,
    false,
  );
  assert.equal(
    again.sections.find((s) => s.id === 'about').image,
    '/media/owner-photo.png',
  );
});
test('Consultation guide replaces the old section once and retains visibility', () => {
  const old = structuredClone(defaults);
  old.homepageRevision = 2;
  const section = old.sections.find((s) => s.id === 'consultation-preparation');
  section.title = 'Bring your questions.';
  section.visible = false;
  const updated = upgradeContent(old);
  const guide = updated.sections.find((s) => s.id === section.id);
  assert.equal(guide.title, 'Four disciplines.');
  assert.equal(guide.items.length, 4);
  assert.ok(guide.items.every((item) => item.image && item.imageAlt));
  assert.equal(guide.visible, false);
  guide.title = 'Owner edited heading';
  assert.equal(
    upgradeContent(updated).sections.find((s) => s.id === section.id).title,
    'Owner edited heading',
  );
});
test('Existing content upgrades without overwriting edits; public API excludes drafts and media inventory', async () => {
  const old = structuredClone(defaults);
  delete old.posts;
  delete old.pages;
  delete old.blog;
  delete old.media;
  delete old.footer.columns;
  old.footer.tagline = 'Owner custom footer';
  const c = upgradeContent(old);
  assert.equal(c.footer.tagline, 'Owner custom footer');
  assert.equal(c.posts.length, 3);
  assert.deepEqual(c.footer.columns, defaults.footer.columns);
  c.pages = [
    {
      id: 'one',
      slug: 'private-page',
      title: 'Secret page',
      published: false,
      sections: [],
    },
    {
      id: 'two',
      slug: 'public-page',
      title: 'Public page',
      published: true,
      sections: [],
    },
  ];
  c.posts[0].published = false;
  c.media = [{ id: 'm', name: 'Private inventory', image: '/media/test.png' }];
  validateCMS(c, fail);
  const response = await handleAPI(
    new Request('https://example.com/api/content'),
    {
      DB: {
        prepare() {
          return {
            bind() {
              return { first: () => ({ value: JSON.stringify(c) }) };
            },
          };
        },
      },
    },
  );
  assert.equal(response.status, 200);
  const visible = await response.json();
  assert.deepEqual(
    visible.pages.map((p) => p.slug),
    ['public-page'],
  );
  assert.equal(visible.posts.length, 2);
  assert.deepEqual(visible.media, []);
  assert.equal(c.pages.length, 2);
  assert.equal(publicContent(c).footer.tagline, 'Owner custom footer');
});
test('CMS rejects duplicate slugs, unsupported sections and unsafe links', () => {
  const c = structuredClone(defaults);
  validateCMS(c, fail);
  c.posts[1].slug = c.posts[0].slug;
  assert.throws(() => validateCMS(c, fail), /unique/);
  c.posts[1].slug = 'second-post';
  c.footer.columns[0].links[0].href = 'javascript:alert(1)';
  assert.throws(() => validateCMS(c, fail), /Links must/);
  c.footer.columns[0].links[0].href = '/';
  c.pages = [
    {
      id: 'p',
      title: 'Page',
      slug: 'my-page',
      published: false,
      sections: [{ id: 's', type: 'script', visible: true }],
    },
  ];
  assert.throws(() => validateCMS(c, fail), /Invalid page section/);
});

test('Chakra settings upgrade old content, preserve edits and reject unsafe ranges', () => {
  const old = structuredClone(defaults);
  delete old.chakra;
  const upgraded = upgradeContent(old);
  assert.deepEqual(upgraded.chakra, defaults.chakra);
  upgraded.chakra.speed = 2.4;
  upgraded.chakra.autoRotate = false;
  assert.equal(upgradeContent(upgraded).chakra.speed, 2.4);
  assert.equal(upgradeContent(upgraded).chakra.autoRotate, false);
  validateCMS(upgraded, fail);
  upgraded.chakra.scale = 99;
  assert.throws(() => validateCMS(upgraded, fail), /chakra scale/);
  upgraded.chakra.scale = 1;
  upgraded.chakra.surface = 'invalid';
  assert.throws(() => validateCMS(upgraded, fail), /chakra colour/);
});

test('Trashed pages stay in admin content but are excluded from public pages and menus', () => {
  const c = structuredClone(defaults);
  const page = {
    id: 'trash-test',
    slug: 'test-page',
    title: 'Test page',
    published: true,
    sections: [],
    trashedAt: new Date().toISOString(),
  };
  c.pages.push(page);
  c.navigation.push({ label: 'Test page', target: '/pages/test-page' });
  c.footer.columns[0].links.push({
    label: 'Test page',
    href: '/pages/test-page',
  });
  validateCMS(c, fail);
  const pub = publicContent(c);
  assert.ok(!pub.pages.some((p) => p.id === page.id));
  assert.ok(!pub.navigation.some((n) => n.target === '/pages/test-page'));
  assert.ok(
    !pub.footer.columns[0].links.some((l) => l.href === '/pages/test-page'),
  );
  assert.ok(c.pages.some((p) => p.id === page.id));
  delete page.trashedAt;
  assert.ok(publicContent(c).pages.some((p) => p.id === page.id));
  page.sections.push({
    id: 'block',
    type: 'text',
    visible: true,
    title: 'Title',
    description: '',
    body: '',
    image: '',
    imageAlt: '',
    buttonLabel: '',
    buttonUrl: '',
    items: [],
    design: {
      background: '#ffffff',
      text: '#123456',
      align: 'center',
      padding: 20,
      columns: 2,
    },
  });
  validateCMS(c, fail);
  page.sections[0].design.padding = -1;
  assert.throws(() => validateCMS(c, fail), /section design/);
});

test('Requested homepage changes migrate saved content once and preserve subsequent edits', () => {
  const old = structuredClone(defaults);
  delete old.requestedChangesRevision;
  old.heroEnquiry.visible = true;
  old.sections = old.sections.filter(s => !['business-journey', 'janmakshar-panchang', 'testimonials'].includes(s.id));
  old.navigation = old.navigation.filter(n => n.target !== 'janmakshar-panchang');
  const next = upgradeContent(old);
  assert.equal(next.heroEnquiry.visible, false);
  for (const id of ['business-journey', 'janmakshar-panchang', 'testimonials']) assert.equal(next.sections.filter(s => s.id === id).length, 1);
  assert.equal(next.navigation.filter(n => n.target === 'janmakshar-panchang').length, 1);
  next.sections.find(s => s.id === 'about').body = 'Approved copy from Tejas bhai';
  next.sections.find(s => s.id === 'testimonials').visible = false;
  const again = upgradeContent(next);
  assert.equal(again.sections.find(s => s.id === 'about').body, 'Approved copy from Tejas bhai');
  assert.equal(again.sections.find(s => s.id === 'testimonials').visible, false);
  validateCMS(again, fail);
});

test('Panchang tools migrate promotional content and navigation once',()=>{
 const old=structuredClone(defaults);delete old.gujaratiToolsRevision;
 old.navigation=old.navigation.map(n=>n.target==='/panchang-janmakshar'?{label:'Janmakshar & Panchang',target:'janmakshar-panchang'}:n);
 old.sections.find(s=>s.id==='janmakshar-panchang').title='Old promotional copy';
 const next=upgradeContent(old);assert.equal(next.navigation.filter(n=>n.target==='/panchang-janmakshar').length,1);assert.equal(next.sections.find(s=>s.id==='janmakshar-panchang').title,'Panchang & Janmakshar.');
 next.sections.find(s=>s.id==='janmakshar-panchang').title='Owner edit';assert.equal(upgradeContent(next).sections.find(s=>s.id==='janmakshar-panchang').title,'Owner edit');
});

test('Navy redesign upgrades a saved Gujarati website once and keeps later owner edits', () => {
  const old = structuredClone(defaults);
  delete old.clientChangesRevision;
  old.theme = { ...old.theme, background: '#061426', accent: '#d6a442', sky: '#f1d58e', roundness: 20 };
  old.chakra.mode = 'palm';
  old.navigation = old.navigation
    .filter((n) => !['/horoscope', '/calculators', '/transit'].includes(n.target))
    .map((n) => (n.target === '/panchang-janmakshar' ? { ...n, label: 'પંચાંગ / જન્માક્ષર' } : n));
  old.footer.columns = [
    { title: 'Quick links', links: [{ label: 'Home', href: '/#hero' }, { label: 'પંચાંગ / જન્માક્ષર', href: '/panchang-janmakshar' }] },
    { title: 'Owner column', links: [{ label: 'Office', href: '/#contact' }] },
  ];
  old.sections.find((s) => s.id === 'janmakshar-panchang').title = 'પંચાંગ અને જન્માક્ષર';
  const price = old.sections.find((s) => s.id === 'pricing');
  price.items[0].price = '₹1,100';
  price.items[1].duration = '/ 40 minutes';
  price.items[0].title = 'Owner package name';
  old.pages[0].sections[0].design = { ...old.pages[0].sections[0].design, background: '#061426', text: '#ff0000' };
  const next = upgradeContent(old);
  validateCMS(next, fail);
  assert.doesNotMatch(JSON.stringify(next), /[઀-૿]/);
  assert.equal(next.theme.background, defaults.theme.background);
  assert.equal(next.theme.roundness, 20);
  assert.equal(next.chakra.mode, 'gochar');
  assert.deepEqual(next.navigation.map((n) => n.target), defaults.navigation.map((n) => n.target));
  assert.deepEqual(next.footer.columns.map((c) => c.title), ['Quick links', 'Free astrology tools', 'Owner column']);
  const items = next.sections.find((s) => s.id === 'pricing').items;
  assert.ok(items.every((i) => i.price === '' && i.duration === ''));
  assert.equal(items[0].title, 'Owner package name');
  assert.equal(next.pages[0].sections[0].design.background, '#0b2341');
  assert.equal(next.pages[0].sections[0].design.text, '#ff0000');
  // A second load must respect whatever the owner changed afterwards.
  items[0].price = '₹2,500';
  next.theme.background = '#101010';
  next.chakra.mode = 'zodiac';
  next.navigation = next.navigation.filter((n) => n.target !== '/transit');
  const again = upgradeContent(next);
  assert.equal(again.sections.find((s) => s.id === 'pricing').items[0].price, '₹2,500');
  assert.equal(again.theme.background, '#101010');
  assert.equal(again.chakra.mode, 'zodiac');
  assert.ok(!again.navigation.some((n) => n.target === '/transit'));
});

test('A website saved with the first navy palette gets the natural one and keeps owner colours', () => {
  const old = structuredClone(defaults);
  old.clientChangesRevision = 1;
  old.theme = { ...old.theme, background: '#06294a', accent: '#8a1538', sky: '#f4d27a' };
  old.pages[0].sections[0].design = { ...old.pages[0].sections[0].design, background: '#06294A', text: '#ff0000' };
  const next = upgradeContent(old);
  validateCMS(next, fail);
  assert.equal(next.theme.background, defaults.theme.background);
  assert.equal(next.theme.sky, defaults.theme.sky);
  assert.equal(next.theme.accent, '#8a1538');
  assert.equal(next.pages[0].sections[0].design.background, '#0b2341');
  assert.equal(next.pages[0].sections[0].design.text, '#ff0000');
  // Choosing the older navy again later is respected.
  next.theme.background = '#06294a';
  assert.equal(upgradeContent(next).theme.background, '#06294a');
});

test('The About Us page is added once to saved websites and the owner can change or remove it', () => {
  const old = structuredClone(defaults);
  old.clientChangesRevision = 2;
  old.pages = old.pages.filter((p) => p.id !== 'about-us');
  old.navigation = old.navigation.map((n) =>
    n.target === '/pages/about-us' ? { label: 'Our story', target: 'about' } : n,
  );
  old.footer.columns[0].links = [{ label: 'About Us', href: '/#about' }];
  const next = upgradeContent(old);
  validateCMS(next, fail);
  assert.equal(next.pages.filter((p) => p.slug === 'about-us').length, 1);
  assert.deepEqual(next.navigation.find((n) => n.label === 'Our story').target, '/pages/about-us');
  assert.equal(next.footer.columns[0].links[0].href, '/pages/about-us');
  next.pages = next.pages.filter((p) => p.id !== 'about-us');
  assert.ok(!upgradeContent(next).pages.some((p) => p.id === 'about-us'));
});

test('Policy pages and the phone number are added once and stay under the owner’s control', () => {
  const old = structuredClone(defaults);
  delete old.policyRevision;
  old.pages = old.pages.filter((p) => !policyIds.includes(p.id));
  old.contact = { email: 'owner@example.com', phone: '', whatsapp: '+91 90000 00000' };
  const next = upgradeContent(old);
  validateCMS(next, fail);
  assert.deepEqual(policyPages(next.pages).map((p) => p.slug), ['terms-and-conditions', 'privacy-policy', 'refund-policy']);
  assert.deepEqual(next.contact, { email: 'owner@example.com', phone: '+91 90000 00000', whatsapp: '+91 90000 00000', address: '' });
  // Every link inside the policies opens a page that exists.
  for (const p of policyPages(next.pages))
    for (const s of p.sections)
      for (const [, href] of s.body.matchAll(/\]\(([^)]+)\)/g))
        assert.ok(next.pages.some((x) => '/pages/' + x.slug === href), href);
  next.contact.phone = '';
  next.pages.find((p) => p.id === 'terms-and-conditions').published = false;
  next.pages = next.pages.filter((p) => p.id !== 'privacy-policy');
  const again = upgradeContent(next);
  assert.equal(again.contact.phone, '');
  assert.deepEqual(policyPages(publicContent(again).pages).map((p) => p.id), ['refund-policy']);
});
