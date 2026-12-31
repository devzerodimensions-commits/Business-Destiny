// The service map: Astro Tools, Destiny Reports, Lakshya Reports and Consultation.
// The website, the admin panel and the server all read products through this file.
export const packagesPath = '/packages';
/** Each service had its own page at first. These links now open their part of the Packages page. */
export const earlierPaths = ['/astro-tools', '/destiny-reports', '/lakshya-reports', '/consultation'];
/** Order pages live at /order/<product id>. */
export const isCatalogueRoute = (path) =>
  path === packagesPath || earlierPaths.includes(path) || /^\/order\/[a-z0-9-]+$/.test(path);
export const orderStatuses = ['New', 'Contacted', 'Paid', 'In progress', 'Delivered', 'Cancelled'];

/** Details a product can ask for. Each field: name, label, input type, required, hint. */
export const orderNeeds = {
  birth: {
    title: 'Birth details',
    fields: [
      ['birthDate', 'Date of birth', 'date', true, ''],
      ['birthTime', 'Time of birth', 'time', false, 'Leave blank if you do not know it'],
      ['birthPlace', 'Place of birth', 'text', true, 'City, state and country'],
    ],
  },
  partner: {
    title: 'Partner’s birth details',
    fields: [
      ['partnerName', 'Partner’s name', 'text', true, ''],
      ['partnerBirthDate', 'Partner’s date of birth', 'date', true, ''],
      ['partnerBirthTime', 'Partner’s time of birth', 'time', false, 'Leave blank if you do not know it'],
      ['partnerBirthPlace', 'Partner’s place of birth', 'text', true, 'City, state and country'],
    ],
  },
  business: {
    title: 'Business details',
    fields: [
      ['company', 'Business name', 'text', false, 'Current name, or names you are considering'],
      ['industry', 'Industry', 'text', true, 'For example engineering or packaging'],
    ],
  },
  site: {
    title: 'Property details',
    fields: [
      ['siteAddress', 'Property address', 'text', true, 'Area, city and state'],
      ['siteType', 'Type of property', 'text', true, 'For example flat, bungalow, factory or office'],
      ['siteSize', 'Approximate size', 'text', false, 'For example 1,200 sq ft'],
    ],
  },
  event: {
    title: 'Your occasion',
    fields: [
      ['eventPurpose', 'What is the Muhurat for?', 'text', true, 'For example an opening, wedding or house warming'],
      ['eventDates', 'Preferred dates or month', 'text', true, 'For example 10 to 25 February'],
    ],
  },
  schedule: {
    title: 'Preferred appointment',
    fields: [
      ['preferredDate', 'Preferred date', 'date', true, ''],
      ['preferredTime', 'Preferred time', 'time', false, 'India time. We confirm the final slot with you'],
    ],
  },
};

/** Fixed prices are paid online. Everything else uses the enquiry form and is agreed first. */
export const payableOnline = (item) => item.price > 0 && !item.from;
export const formatPrice = (amount) => '₹' + Number(amount).toLocaleString('en-IN');
/** Every orderable product with the area it belongs to. */
export function allProducts(catalogue) {
  return [
    ...catalogue.tools.premium.map((item) => ({ item, area: 'tools', category: 'Astro Tools · Premium', back: '/packages#astro-tools' })),
    ...catalogue.reports.items.map((item) => ({ item, area: 'reports', category: 'Destiny Reports', back: '/packages#destiny-reports' })),
    ...catalogue.lakshya.groups.flatMap((group) =>
      group.items.map((item) => ({ item, area: 'lakshya', category: `Lakshya Reports · ${group.title}`, back: '/packages#lakshya-reports' })),
    ),
    ...catalogue.consultation.items.map((item) => ({ item, area: 'consultation', category: 'Personal Consultation', back: '/packages#consultation' })),
  ];
}
export const findProduct = (catalogue, id) =>
  allProducts(catalogue).find((p) => p.item.id === id && p.item.visible);
/** A price of 0 means it is not fixed: premium tools show their range, others "On request". */
export function priceText(catalogue, { item, area }) {
  if (item.price) return formatPrice(item.price) + (item.from ? '+' : '');
  const { premiumMin: min, premiumMax: max } = catalogue.tools;
  return area === 'tools' && min && max ? `${formatPrice(min)} – ${formatPrice(max)}` : 'On request';
}
/** Reports and tools are sent as files, so they need an email address. */
export const emailRequired = (area) => area !== 'consultation';

const today = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
const realDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + 'T00:00:00Z').toJSON()?.startsWith(v);
/** Reads the answers a product asks for. fail(message) reports the first problem. */
export function readOrderDetails(item, input, fail) {
  const data = {};
  for (const need of item.needs)
    for (const [name, label, type, required] of orderNeeds[need].fields) {
      const value = typeof input[name] === 'string' ? input[name].trim().slice(0, 180) : '';
      if (!value) {
        if (required) fail(`Please fill in: ${label}.`);
        continue;
      }
      if (type === 'date') {
        if (!realDate(value)) fail(`Please enter a valid date for: ${label}.`);
        if (name === 'preferredDate' ? value < today() : value > today() || value < '1900-01-01')
          fail(name === 'preferredDate' ? 'Choose a preferred date from today onwards.' : `Please check the year for: ${label}.`);
      }
      if (type === 'time' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) fail(`Please enter a valid time for: ${label}.`);
      data[name] = value;
    }
  return data;
}

/** What visitors receive: hidden entries are left out. */
export function publicCatalogue(c) {
  const shown = (items) => items.filter((i) => i.visible);
  return {
    ...c,
    tools: { ...c.tools, basic: shown(c.tools.basic), premium: shown(c.tools.premium) },
    reports: { ...c.reports, items: shown(c.reports.items) },
    lakshya: {
      ...c.lakshya,
      groups: c.lakshya.groups
        .map((g) => ({ ...g, items: shown(g.items) }))
        .filter((g) => g.items.length),
    },
    consultation: { ...c.consultation, items: shown(c.consultation.items) },
  };
}

export function validateCatalogue(c, fail) {
  const texts = (value, keys, what) => {
    if (!value || typeof value !== 'object') fail(`Invalid ${what}.`);
    for (const key of keys) if (typeof value[key] !== 'string') fail(`Invalid ${what}: ${key}.`);
  };
  const listOf = (value, max, what) => {
    if (!Array.isArray(value) || value.length > max) fail(`Use up to ${max} ${what}.`);
  };
  const amount = (value) => Number.isInteger(value) && value >= 0 && value <= 10000000;
  const ids = new Set();
  const entry = (item, what) => {
    texts(item, ['id', 'title', 'description'], what);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id) || item.id.length > 80 || ids.has(item.id))
      fail(`Each ${what} needs its own ID.`);
    ids.add(item.id);
    if (!item.title.trim()) fail(`Add a name for every ${what}.`);
    if (typeof item.visible !== 'boolean') fail(`Invalid ${what} visibility.`);
  };
  const product = (item) => {
    entry(item, 'package');
    texts(item, ['features', 'includes', 'duration'], 'package');
    if (!amount(item.price)) fail(`Enter the price of “${item.title}” as a whole number in rupees.`);
    if (!Number.isInteger(item.pages) || item.pages < 0 || item.pages > 1000)
      fail(`Enter the pages of “${item.title}” as a whole number.`);
    if (typeof item.from !== 'boolean' || typeof item.featured !== 'boolean') fail('Invalid package option.');
    if (
      !Array.isArray(item.needs) ||
      new Set(item.needs).size !== item.needs.length ||
      item.needs.some((n) => !Object.hasOwn(orderNeeds, n))
    )
      fail(`Choose valid order details for “${item.title}”.`);
  };
  if (!c || typeof c !== 'object') fail('Invalid packages and prices.');
  const heading = ['title', 'description', 'note'];
  texts(c.tools, [...heading, 'basicTitle', 'basicNote', 'premiumTitle', 'premiumNote'], 'Astro Tools text');
  texts(c.reports, heading, 'Destiny Reports text');
  texts(c.lakshya, heading, 'Lakshya Reports text');
  texts(c.consultation, heading, 'Consultation text');
  if (typeof c.tools.showMore !== 'boolean') fail('Invalid Astro Tools option.');
  if (!amount(c.tools.premiumMin) || !amount(c.tools.premiumMax) || c.tools.premiumMin > c.tools.premiumMax)
    fail('Enter a valid premium price range, lowest first.');
  listOf(c.tools.basic, 40, 'complimentary tools');
  for (const item of c.tools.basic) {
    entry(item, 'tool');
    if (typeof item.href !== 'string' || !/^(\/(?!\/)|https:\/\/)/.test(item.href))
      fail(`Add a website path or HTTPS link for “${item.title}”.`);
  }
  listOf(c.tools.premium, 40, 'premium tools');
  c.tools.premium.forEach(product);
  listOf(c.reports.items, 12, 'Destiny Reports');
  c.reports.items.forEach(product);
  listOf(c.lakshya.groups, 8, 'Lakshya Report groups');
  for (const group of c.lakshya.groups) {
    texts(group, ['title'], 'Lakshya Report group');
    listOf(group.items, 20, 'subjects in a group');
    group.items.forEach(product);
  }
  listOf(c.consultation.items, 12, 'consultations');
  c.consultation.items.forEach(product);
}
