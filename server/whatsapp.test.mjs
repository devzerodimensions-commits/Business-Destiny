import test from 'node:test';
import assert from 'node:assert/strict';
import defaults from '../content/default.json' with { type: 'json' };
import { upgradeContent } from './cms.mjs';

const saved = (contact, extra = {}) => ({ ...structuredClone(defaults), contact, ...extra });

test('an empty WhatsApp number is filled in once', () => {
  const c = upgradeContent(saved({ email: '', phone: '', whatsapp: '' }));
  assert.equal(c.contact.whatsapp, '+91 98796 23432');
  assert.equal(c.whatsappRevision, 1);
});

test('a number set or cleared in the admin is kept', () => {
  assert.equal(upgradeContent(saved({ email: '', phone: '', whatsapp: '+91 11111 22222' })).contact.whatsapp, '+91 11111 22222');
  assert.equal(upgradeContent(saved({ email: '', phone: '', whatsapp: '' }, { whatsappRevision: 1 })).contact.whatsapp, '');
});
