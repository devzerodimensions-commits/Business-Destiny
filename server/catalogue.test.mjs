import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { handleAPI, passwordHash } from './api.mjs';
import { publicContent, upgradeContent, validateCMS } from './cms.mjs';
import { sendEnquiryMail } from './enquiry-mail.mjs';
import { allProducts, findProduct, isCatalogueRoute, orderNeeds, payableOnline, priceText } from '../lib/catalogue.mjs';
import { calculatorMenu } from '../lib/site-menus.mjs';
import { calculators } from '../lib/calculators.mjs';
import defaults from '../content/default.json' with { type: 'json' };

const fail = (m) => { throw Error(m); };
const starter = defaults.catalogue;
const price = (id) => priceText(starter, findProduct(starter, id));

test('The starter price list matches the service map', () => {
  assert.equal(starter.tools.basic.length, 12);
  assert.equal(starter.tools.premium.length, 12);
  assert.deepEqual(starter.reports.items.map((i) => [i.price, i.pages]), [[499, 20], [999, 40], [1999, 80]]);
  assert.deepEqual(
    starter.lakshya.groups.map((g) => g.items.map((i) => i.price)),
    [[499, 499, 499], [499, 499, 499], [999, 999, 499], [1499, 2999, 499]],
  );
  assert.deepEqual(starter.consultation.items.map((i) => i.price), [4990, 9990, 19990, 29990, 0]);
  assert.equal(price('lakshya-industrial-vastu'), '₹2,999');
  assert.equal(price('consultation-industrial-vastu'), 'On request');
  assert.equal(price('detailed-kundli'), '₹49 – ₹199');
  for (const tool of starter.tools.basic) {
    const slug = tool.href.match(/^\/calculators\/(.+)$/)?.[1];
    assert.ok(slug ? calculatorMenu.some((c) => c.slug === slug) : tool.href.startsWith('/panchang-janmakshar'), tool.id);
  }
  assert.ok(isCatalogueRoute('/packages') && isCatalogueRoute('/astro-tools') && isCatalogueRoute('/order/destiny-insight') && !isCatalogueRoute('/order/') && !isCatalogueRoute('/orders'));
});

const before = () => {
  const old = structuredClone(defaults);
  delete old.catalogue;
  delete old.catalogueRevision;
  old.sections = old.sections.filter((s) => s.id !== 'packages');
  delete old.menuRevision;
  old.navigation = old.navigation.filter((n) => n.target !== '/packages').map(({ label, target }) => ({ label, target }));
  old.footer.columns[0].links = old.footer.columns[0].links.filter((l) => l.href !== '/packages');
  return old;
};
const shape = (c) => [c.navigation, c.footer.columns, c.sections.map((s) => [s.id, s.visible])];

test('A saved website keeps its menu and gains one Instant Results link', () => {
  const old = before();
  assert.deepEqual(old.navigation.map((n) => n.label), [
    'Home', 'About Us', 'Services', 'Our Expertise', 'Consultations', 'Horoscope', 'Free Calculators', 'Transit',
    'Panchang / Janmakshar', 'Contact Us',
  ]);
  const next = upgradeContent(old);
  validateCMS(next, fail);
  assert.deepEqual(shape(next), shape(defaults));
  // Later changes stay.
  next.navigation = next.navigation.filter((n) => n.target !== '/packages');
  next.catalogue.reports.items[0].price = 599;
  const again = upgradeContent(next);
  assert.equal(again.catalogue.reports.items[0].price, 599);
  assert.ok(!again.navigation.some((n) => n.target === '/packages'));
  // A menu the owner arranged is not touched apart from the new link.
  const own = before();
  own.navigation = [{ label: 'What we do', target: 'services' }, { label: 'Contact Us', target: 'contact' }];
  assert.deepEqual(upgradeContent(own).navigation.map((n) => n.label), ['What we do', 'Instant Results', 'Contact Us']);
});

test('Free Calculators leaves the header and Packages becomes Instant Results once', () => {
  const old = structuredClone(defaults);
  delete old.menuRevision;
  old.navigation = old.navigation.map(({ label, target }) => ({ label: target === '/packages' ? 'Packages' : label, target }));
  old.footer.columns[0].links.find((l) => l.href === '/packages').label = 'Packages';
  const next = upgradeContent(old);
  validateCMS(next, fail);
  assert.deepEqual(shape(next), shape(defaults));
  assert.deepEqual(next.navigation.filter((n) => !n.visible).map((n) => n.label), ['Free Calculators']);
  const header = (c) => publicContent(c).navigation.map((n) => n.label);
  assert.deepEqual(header(next), [
    'Home', 'About Us', 'Services', 'Our Expertise', 'Consultations', 'Instant Results', 'Horoscope', 'Transit',
    'Panchang / Janmakshar', 'Contact Us',
  ]);
  // The footer link and the owner's later choices stay.
  assert.ok(publicContent(next).footer.columns[1].links.some((l) => l.href === '/calculators'));
  next.navigation.find((n) => n.target === '/calculators').visible = true;
  next.navigation.find((n) => n.target === '/packages').label = 'Packages';
  assert.ok(header(next).includes('Free Calculators') && header(next).includes('Packages'));
});

test('A website saved with the four service links gets its earlier menu back', () => {
  const saved = structuredClone(defaults);
  saved.catalogueRevision = 1;
  saved.catalogue.reports.items[0].price = 599;
  saved.navigation = [
    ['Home', 'hero'], ['About Us', '/pages/about-us'], ['Astro Tools', '/astro-tools'], ['Destiny Reports', '/destiny-reports'],
    ['Lakshya Reports', '/lakshya-reports'], ['Consultation', '/consultation'], ['Horoscope', '/horoscope'], ['Transit', '/transit'],
    ['Contact Us', 'contact'],
  ].map(([label, target]) => ({ label, target }));
  saved.sections.find((s) => s.id === 'pricing').visible = false;
  const links = saved.footer.columns[0].links;
  links.splice(links.findIndex((l) => l.href === '/#pricing'), 2,
    { label: 'Destiny Reports', href: '/destiny-reports' }, { label: 'Lakshya Reports', href: '/lakshya-reports' }, { label: 'Consultation', href: '/consultation' });
  saved.footer.columns[1].links.find((l) => l.href === '/calculators').label = 'Astro Tools';
  saved.footer.columns[1].links.find((l) => l.href === '/calculators').href = '/astro-tools';
  const next = upgradeContent(saved);
  validateCMS(next, fail);
  assert.deepEqual(shape(next), shape(defaults));
  assert.equal(next.catalogue.reports.items[0].price, 599);
});

test('Vastu and Muhurat reports become payable once and the owner can bring the enquiry form back', () => {
  const ids = ['lakshya-home-vastu', 'lakshya-industrial-vastu', 'lakshya-muhurat'];
  const old = structuredClone(defaults);
  old.catalogueRevision = 3;
  old.policyRevision = 1;
  const items = (c) => allProducts(c.catalogue).map((p) => p.item);
  for (const item of items(old)) if (ids.includes(item.id)) item.from = true;
  old.catalogue.lakshya.note = 'A + sign shows a starting price. ' + old.catalogue.lakshya.note;
  const refund = (c) => c.pages.find((p) => p.id === 'refund-policy').sections[4];
  refund(old).body = 'For services priced on quotation, such as Vastu, Muhurat and site visits, we share the terms.';
  const next = upgradeContent(old);
  validateCMS(next, fail);
  assert.deepEqual(next.catalogue, defaults.catalogue);
  assert.equal(refund(next).body, 'For services priced on quotation, such as site visits, we share the terms.');
  // Everything is paid online except the premium tools and the site visit.
  assert.equal(items(next).filter(payableOnline).length, 19);
  assert.deepEqual(items(next).filter((i) => !payableOnline(i)).map((i) => i.id), [
    ...next.catalogue.tools.premium.map((i) => i.id), 'consultation-industrial-vastu',
  ]);
  const vastu = (c) => items(c).find((i) => i.id === ids[0]);
  vastu(next).from = true;
  assert.ok(!payableOnline(vastu(upgradeContent(next))));
});

test('Hidden packages never reach visitors and wrong price lists are refused', () => {
  const c = structuredClone(defaults);
  c.catalogue.reports.items[1].visible = false;
  c.catalogue.tools.basic[0].visible = false;
  c.catalogue.lakshya.groups[0].items.forEach((i) => (i.visible = false));
  const shown = publicContent(c).catalogue;
  assert.deepEqual(shown.reports.items.map((i) => i.id), ['destiny-insight', 'destiny-signature']);
  assert.equal(shown.tools.basic.length, 11);
  assert.equal(shown.lakshya.groups.length, 3);
  for (const change of [
    (x) => (x.reports.items[0].price = 49.5),
    (x) => (x.reports.items[0].price = -1),
    (x) => (x.reports.items[0].price = '499'),
    (x) => (x.reports.items[0].title = ' '),
    (x) => (x.reports.items[1].id = x.reports.items[0].id),
    (x) => (x.reports.items[0].needs = ['password']),
    (x) => (x.reports.items[0].needs = ['constructor']),
    (x) => (x.tools.basic[0].href = 'javascript:alert(1)'),
    (x) => (x.tools.basic[0].href = '//evil.example'),
    (x) => (x.tools.premiumMin = 500),
    (x) => delete x.lakshya.groups,
  ]) {
    const bad = structuredClone(defaults);
    change(bad.catalogue);
    assert.throws(() => validateCMS(bad, fail), String(change));
  }
});

test('Orders use the published price, ask for the right details and can be managed', async () => {
  const sql = new DatabaseSync(':memory:');
  sql.exec(await readFile(new URL('../drizzle/0000_plain_black_crow.sql', import.meta.url), 'utf8'));
  const prepare = (query, args = []) => ({
    bind: (...v) => prepare(query, v),
    first: () => sql.prepare(query).get(...args) || null,
    all: () => ({ results: sql.prepare(query).all(...args) }),
    run: () => sql.prepare(query).run(...args),
  });
  const env = {
    DB: { prepare, batch: (s) => s.map((x) => x.run()) },
    ADMIN_SALT: 'salt',
    ADMIN_PASSWORD_HASH: await passwordHash('test-password-123', 'salt'),
  };
  let cookie = '';
  let visitor = 1;
  const send = (path, method = 'GET', body) =>
    handleAPI(
      new Request('https://test.local/api/' + path, {
        method,
        headers: { origin: 'https://test.local', cookie, 'content-type': 'application/json', 'x-local-address': '10.0.0.' + visitor },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
      env,
    );
  const client = { name: 'Asha Patel', phone: '+91 90000 00000', email: 'asha@example.com', consent: 'on', birthDate: '1990-06-15', birthPlace: 'Ahmedabad' };
  const order = async (changes) => {
    visitor++;
    const r = await send('orders', 'POST', { ...client, ...changes });
    return [r.status, await r.json()];
  };
  let [status, body] = await order({ product: 'destiny-insight', price: '₹1', amount: 1, status: 'Paid', note: 'x', kind: 'enquiry' });
  assert.equal(status, 201);
  assert.match(body.reference, /^BD-[0-9A-F]{8}$/);
  assert.equal(body.price, '₹499');
  for (const [changes, message] of [
    [{ product: 'no-such-thing' }, /no longer available/],
    [{ product: 'destiny-insight', email: '' }, /email/],
    [{ product: 'destiny-insight', consent: '' }, /agree/],
    [{ product: 'destiny-insight', birthDate: '' }, /Date of birth/],
    [{ product: 'destiny-insight', birthDate: '2024-02-31' }, /valid date/],
    [{ product: 'destiny-insight', birthDate: '2999-01-01' }, /year/],
    [{ product: 'destiny-insight', birthTime: '25:00' }, /valid time/],
    [{ product: 'lakshya-partnership', industry: 'Steel' }, /Partner’s name/],
    [{ product: 'lakshya-home-vastu' }, /Property address/],
    [{ product: 'consultation-express', preferredDate: '2020-01-01' }, /from today/],
  ]) {
    [status, body] = await order(changes);
    assert.ok(status >= 400 && status < 500, JSON.stringify(changes));
    assert.match(body.error, message);
  }
  [status] = await order({ product: 'consultation-express', email: '', preferredDate: '2099-01-01' });
  assert.equal(status, 201);
  assert.deepEqual(await order({ product: 'destiny-insight', website: 'spam' }), [200, { ok: true }]);

  assert.equal((await send('admin/orders', 'PUT', { id: 'x', status: 'Paid', note: '' })).status, 401);
  const login = await send('login', 'POST', { username: 'admin', password: 'test-password-123' });
  cookie = login.headers.get('set-cookie').split(';')[0];
  let rows = await (await send('admin/enquiries')).json();
  assert.equal(rows.length, 2);
  const saved = rows.find((r) => r.data.product === 'destiny-insight');
  assert.equal(saved.data.kind, 'order');
  assert.equal(saved.data.amount, 499);
  assert.equal(saved.data.status, 'New');
  assert.equal(saved.data.note, '');
  assert.equal(saved.data.birthPlace, 'Ahmedabad');
  assert.equal((await send('admin/orders', 'PUT', { id: saved.id, status: 'Free', note: '' })).status, 400);
  assert.equal((await send('admin/orders', 'PUT', { id: 'missing', status: 'Paid', note: '' })).status, 404);
  assert.equal((await send('admin/orders', 'PUT', { id: saved.id, status: 'Paid', note: ' UPI received ' })).status, 200);
  rows = await (await send('admin/enquiries')).json();
  assert.deepEqual([rows.find((r) => r.id === saved.id).data.status, rows.find((r) => r.id === saved.id).data.note], ['Paid', 'UPI received']);
  // A published price change applies to the next order; hiding a package stops it.
  const next = structuredClone(defaults);
  next.catalogue.reports.items[0].price = 599;
  next.catalogue.reports.items[1].visible = false;
  assert.equal((await send('admin/content', 'PUT', { content: next, publish: true })).status, 200);
  assert.equal((await order({ product: 'destiny-insight' }))[1].price, '₹599');
  assert.equal((await order({ product: 'destiny-roadmap' }))[0], 404);
  sql.close();
});

test('The order email lists only what the package asked for', async () => {
  let sent;
  await sendEnquiryMail(
    { RESEND_API_KEY: 'k', ENQUIRY_FROM_EMAIL: 'Site <site@example.com>' },
    'id',
    { kind: 'order', service: 'Destiny Insight', reference: 'BD-1', price: '₹499', name: 'Asha', birthPlace: 'Surat' },
    async (url, options) => { sent = JSON.parse(options.body); return Response.json({ id: 'x' }); },
  );
  assert.equal(sent.subject, 'New Business Destiny order: Destiny Insight (BD-1)');
  assert.match(sent.text, /Price: ₹499/);
  assert.match(sent.text, /Place of birth: Surat/);
  assert.doesNotMatch(sent.text, /Not provided|Partner/);
});

test('Every package asks for known details and the new free tools agree with the birth chart', () => {
  for (const { item } of allProducts(starter)) assert.ok(item.needs.length && item.needs.every((n) => orderNeeds[n]), item.id);
  const run = (slug, v) => calculators.find((c) => c.slug === slug).run(v);
  const birth = { name: '', date: '1990-06-15', time: '10:30', place: 'ahmedabad' };
  assert.equal(run('ascendant', birth).headline, run('kundli', birth).headline);
  assert.match(run('sun-sign', { ...birth, date: '1990-06-10' }).headline, /^Taurus/);
  assert.ok(run('sun-sign', { ...birth, date: '1990-06-10' }).blocks[0].items.some(([k, v]) => k === 'Western Sun sign' && v === 'Gemini'));
  assert.match(run('mulank', { date: '1990-06-29' }).headline, /^2 /);
  assert.equal(run('lucky-number', { date: '1990-06-15' }).headline.split(', ').every((n) => +n > 0 && +n < 10), true);
  for (let i = 0; i < 24; i++) {
    const v = { ...birth, time: String(i).padStart(2, '0') + ':10' };
    const manglik = run('kundli', v).blocks[1].items.at(-1)[1] === 'Mars is in a Manglik house';
    assert.equal(run('mangal-dosha', v).headline === 'Present from the Lagna', manglik);
  }
});
