import { describe, expect, it } from 'vitest';
import { contactInput, quoteInput } from '../../src/lib/schemas';
import { validateContact, validateQuote } from '../../src/lib/validation';

const good = {
  name: 'Pat Smith',
  company: 'Acme',
  email: 'pat@acme.test',
  phone: '(260) 555-0100',
  desks: '12',
  locations: '1',
  timeline: 'asap',
  consent: 'on',
  startedAt: '1',
};

const cases: [string, Record<string, string>, string[]][] = [
  ['valid', {}, []],
  ['short name', { name: 'P' }, ['name']],
  ['blank company', { company: '  ' }, ['company']],
  ['bad email', { email: 'pat@acme' }, ['email']],
  ['short phone', { phone: '555-0100' }, ['phone']],
  ['11-digit phone with leading 1', { phone: '1 (260) 555-0100' }, []],
  ['desks zero', { desks: '0' }, ['desks']],
  ['desks too large', { desks: '5001' }, ['desks']],
  ['desks text', { desks: 'many' }, ['desks']],
  ['locations blank defaults to 1', { locations: '' }, []],
  ['locations too large', { locations: '201' }, ['locations']],
  ['bad timeline', { timeline: 'someday' }, ['timeline']],
  ['no consent', { consent: '' }, ['consent']],
  ['several problems', { name: '', email: 'x', desks: '' }, ['name', 'email', 'desks']],
];

describe('quote validation parity', () => {
  it.each(cases)('%s', (_label, patch, expected) => {
    const values = { ...good, ...patch };
    const client = Object.keys(validateQuote(values)).sort();
    const parsed = quoteInput.safeParse(values);
    const server = parsed.success
      ? []
      : [...new Set(parsed.error.issues.map((i) => String(i.path[0])))].sort();
    expect(client).toEqual([...expected].sort());
    expect(server).toEqual([...expected].sort());
  });

  it('gives the same message on both sides', () => {
    const values = { ...good, email: 'nope' };
    const parsed = quoteInput.safeParse(values);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0]?.message).toBe(validateQuote(values).email);
    }
  });

  it('coerces numbers and defaults locations', () => {
    const parsed = quoteInput.parse({ ...good, locations: '' });
    expect(parsed.desks).toBe(12);
    expect(parsed.locations).toBe(1);
  });

  it('rejects notes over 2,000 characters', () => {
    const values = { ...good, notes: 'x'.repeat(2001) };
    expect(validateQuote(values).notes).toBeDefined();
    expect(quoteInput.safeParse(values).success).toBe(false);
  });
});

describe('contact validation parity', () => {
  const ok = {
    name: 'Lee Ng',
    email: 'lee@x.test',
    topic: 'support',
    message: 'Phones are down',
    consent: 'on',
  };
  it('accepts a valid message with no phone', () => {
    expect(validateContact(ok)).toEqual({});
    expect(contactInput.safeParse(ok).success).toBe(true);
  });
  it('flags a bad optional phone and a missing message', () => {
    const bad = { ...ok, phone: '123', message: '' };
    expect(Object.keys(validateContact(bad)).sort()).toEqual(['message', 'phone']);
    expect(contactInput.safeParse(bad).success).toBe(false);
  });
});

describe('empty form fields arrive from Astro as null', () => {
  it('accepts null for optional quote and contact fields', () => {
    const quote = quoteInput.safeParse({
      name: 'Pat Smith',
      company: 'Acme',
      email: 'pat@acme.test',
      phone: '(260) 555-0100',
      desks: '12',
      locations: null,
      timeline: '30-days',
      currentProvider: null,
      notes: null,
      items: null,
      portingNumbers: null,
      finderAnswers: null,
      consent: 'on',
    });
    expect(quote.success).toBe(true);
    const contact = contactInput.safeParse({
      name: 'Pat Smith',
      email: 'pat@acme.test',
      phone: null,
      company: null,
      topic: 'new-system',
      message: 'Hello there, I have a question.',
      consent: 'on',
    });
    expect(contact.success).toBe(true);
  });
});
