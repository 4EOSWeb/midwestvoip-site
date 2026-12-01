import { z } from 'astro/zod';
import { NOTES_MAX, locationsRule, optionalPhoneRule, rules, type Rule } from './validation';

const text = (rule: Rule) =>
  z.string({ error: rule.message }).trim().refine(rule.test, { message: rule.message });

// Astro hands empty or missing form fields to the schema as null, and only unwraps a bare
// z.optional(); anything piped or defaulted needs null mapped to undefined first.
const orUndefined = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === null ? undefined : v), schema);

const optionalText = (max: number) =>
  orUndefined(
    z
      .string()
      .max(max)
      .optional()
      .transform((v) => (v ?? '').trim() || undefined),
  );

export const quoteInput = z.object({
  name: text(rules.name),
  company: text(rules.company),
  email: text(rules.email),
  phone: text(rules.phone),
  desks: text(rules.desks).transform(Number),
  locations: orUndefined(
    z
      .string()
      .optional()
      .refine((v) => locationsRule.test(v ?? ''), { message: locationsRule.message })
      .transform((v) => (v && v.trim() ? Number(v) : 1)),
  ),
  timeline: z.string({ error: rules.timeline.message }).refine(rules.timeline.test, {
    message: rules.timeline.message,
  }),
  currentProvider: optionalText(150),
  notes: orUndefined(
    z
      .string()
      .max(NOTES_MAX, {
        message: `Keep notes under ${NOTES_MAX.toLocaleString('en-US')} characters.`,
      })
      .optional()
      .transform((v) => (v ?? '').trim() || undefined),
  ),
  items: orUndefined(z.string().max(20000).default('[]')),
  services: z.array(z.string()).default([]),
  portingNumbers: orUndefined(
    z
      .string()
      .optional()
      .transform((v) => (v && /^\d{1,4}$/.test(v) ? Math.min(1000, Number(v)) : undefined)),
  ),
  finderAnswers: orUndefined(z.string().max(2000).optional()),
  consent: z.literal('on', { error: rules.consent.message }),
  website: orUndefined(z.string().optional()),
  startedAt: orUndefined(z.string().optional()),
  source: orUndefined(z.string().max(500).optional()),
  'cf-turnstile-response': orUndefined(z.string().optional()),
});

export const contactInput = z.object({
  name: text(rules.name),
  email: text(rules.email),
  phone: orUndefined(
    z
      .string()
      .optional()
      .refine((v) => optionalPhoneRule.test(v ?? ''), { message: optionalPhoneRule.message })
      .transform((v) => (v ?? '').trim() || undefined),
  ),
  company: optionalText(150),
  topic: z.string({ error: rules.topic.message }).refine(rules.topic.test, {
    message: rules.topic.message,
  }),
  message: text(rules.message),
  consent: z.literal('on', { error: rules.consent.message }),
  website: orUndefined(z.string().optional()),
  startedAt: orUndefined(z.string().optional()),
  source: orUndefined(z.string().max(500).optional()),
  'cf-turnstile-response': orUndefined(z.string().optional()),
});

export type QuoteInput = z.infer<typeof quoteInput>;
export type ContactInput = z.infer<typeof contactInput>;
