/**
 * Hand-written validators shared by the browser and the server schemas, so the form never ships a
 * schema library to visitors and both sides always give the same message (decision D24).
 */
export interface Rule {
  test: (value: string) => boolean;
  message: string;
}

export const MESSAGE_MAX = 5000;

const digitsOnly = (s: string) => s.replace(/\D/g, '');

export const phoneOk = (s: string): boolean => {
  const d = digitsOnly(s);
  return d.length === 10 || (d.length === 11 && d.startsWith('1'));
};

export const emailOk = (s: string): boolean =>
  s.length <= 254 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(s);

const intInRange = (min: number, max: number) => (s: string) =>
  /^\d{1,6}$/.test(s.trim()) && Number(s) >= min && Number(s) <= max;

export const rules = {
  name: { test: (v) => v.trim().length >= 2 && v.length <= 100, message: 'Enter your name.' },
  company: {
    test: (v) => v.trim().length >= 1 && v.length <= 150,
    message: 'Enter your company name.',
  },
  email: {
    test: (v) => emailOk(v.trim()),
    message: 'Enter an email address like name@company.com.',
  },
  phone: {
    test: (v) => phoneOk(v),
    message: 'Enter a 10-digit phone number, like (260) 555-0100.',
  },
  desks: {
    test: intInRange(1, 5000),
    message: 'Enter how many desks or users, from 1 to 5,000.',
  },
  timeline: {
    test: (v) => ['asap', '30-days', '90-days', 'researching'].includes(v),
    message: 'Choose when you want to switch.',
  },
  topic: {
    test: (v) => ['new-system', 'phones-only', 'support', 'billing', 'other'].includes(v),
    message: 'Choose what we can help with.',
  },
  message: {
    test: (v) => v.trim().length >= 5 && v.length <= MESSAGE_MAX,
    message: 'Tell us a little about what you need.',
  },
  consent: { test: (v) => v === 'on', message: 'Check this box so we can contact you.' },
} satisfies Record<string, Rule>;

export const locationsRule: Rule = {
  test: (v) => v.trim() === '' || intInRange(1, 200)(v),
  message: 'Enter how many locations, from 1 to 200.',
};

export const optionalPhoneRule: Rule = {
  test: (v) => v.trim() === '' || phoneOk(v),
  message: rules.phone.message,
};

export const NOTES_MAX = 2000;

export type Errors = Record<string, string>;

type Values = Record<string, string | undefined>;

function run(values: Values, spec: Record<string, Rule>): Errors {
  const errors: Errors = {};
  for (const [field, rule] of Object.entries(spec)) {
    if (!rule.test(values[field] ?? '')) errors[field] = rule.message;
  }
  return errors;
}

export const quoteSpec: Record<string, Rule> = {
  name: rules.name,
  company: rules.company,
  email: rules.email,
  phone: rules.phone,
  desks: rules.desks,
  locations: locationsRule,
  timeline: rules.timeline,
  consent: rules.consent,
};

export const contactSpec: Record<string, Rule> = {
  name: rules.name,
  email: rules.email,
  phone: optionalPhoneRule,
  topic: rules.topic,
  message: rules.message,
  consent: rules.consent,
};

export const validateQuote = (values: Values): Errors => {
  const errors = run(values, quoteSpec);
  if ((values.notes ?? '').length > NOTES_MAX) {
    errors.notes = `Keep notes under ${NOTES_MAX.toLocaleString('en-US')} characters.`;
  }
  return errors;
};

export const validateContact = (values: Values): Errors => run(values, contactSpec);
