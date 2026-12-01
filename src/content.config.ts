import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const roles = [
  'front-desk',
  'office',
  'manager',
  'executive',
  'mobile',
  'conference',
  'light-use',
] as const;
export const platforms = [
  'midwest-hosted',
  'on-premise-pbx',
  'microsoft-teams',
  'zoom-phone',
  'generic-sip',
] as const;
const priceDisplay = z.enum(['exact', 'from', 'included', 'quote']);

const products = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/products' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      brand: z.string(),
      model: z.string(),
      category: z.enum(['desk', 'cordless', 'conference', 'headset', 'paging', 'network']),
      tier: z.enum(['good', 'better', 'best']).optional(),
      featured: z.boolean().default(false),
      mostChosen: z.boolean().default(false),
      bestFor: z.string().max(90),
      summary: z.string().max(280),
      roles: z.array(z.enum(roles)).min(1),
      platforms: z.array(z.enum(platforms)).default([]),
      attributes: z.object({
        lineKeys: z.number().int().nonnegative().optional(),
        sipAccounts: z.number().int().nonnegative().optional(),
        display: z.enum(['none', 'mono', 'color', 'touch']).optional(),
        displaySizeIn: z.number().positive().optional(),
        wifi: z.boolean().default(false),
        bluetooth: z.boolean().default(false),
        usbHeadset: z.boolean().default(false),
        headsetJack: z.boolean().default(false),
        gigabit: z.boolean().default(false),
        poe: z.boolean().default(false),
        video: z.boolean().default(false),
        dect: z.boolean().default(false),
        expansionModule: z.boolean().default(false),
        hdVoice: z.boolean().default(false),
        rugged: z.boolean().default(false),
      }),
      specs: z
        .array(
          z.object({
            group: z.enum([
              'Display',
              'Audio',
              'Lines and keys',
              'Connectivity',
              'Power',
              'Headsets',
              'Physical',
              'In the box',
            ]),
            label: z.string(),
            value: z.string(),
          }),
        )
        .default([]),
      price: z.number().nonnegative().optional(),
      priceDisplay: priceDisplay.default('quote'),
      needsPowerSupplyWithoutPoe: z.boolean().default(true),
      powerSupplyId: z.string().optional(),
      expansionModuleId: z.string().optional(),
      accessoryIds: z.array(z.string()).default([]),
      images: z
        .array(z.object({ src: image(), alt: z.string(), credit: z.string().optional() }))
        .default([]),
      spinFrames: z.array(image()).optional(),
      model3d: z.string().optional(),
      documents: z
        .array(
          z.object({
            title: z.string(),
            href: z.string(),
            kind: z.enum(['datasheet', 'quick-start', 'user-guide', 'other']),
            sizeKb: z.number().optional(),
          }),
        )
        .default([]),
      legacyUrl: z.string().optional(),
      status: z.enum(['active', 'discontinued', 'draft']).default('active'),
      verified: z.boolean().default(false),
    }),
});

const accessories = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/accessories' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      kind: z.enum([
        'power-supply',
        'poe-switch',
        'expansion-module',
        'headset',
        'wall-mount',
        'other',
      ]),
      reason: z.string().max(120),
      compatibleWith: z.array(z.string()).default([]),
      price: z.number().nonnegative().optional(),
      priceDisplay: priceDisplay.default('quote'),
      image: image().optional(),
      verified: z.boolean().default(false),
    }),
});

const services = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/services' }),
  schema: z.object({
    title: z.string(),
    navLabel: z.string(),
    summary: z.string().max(160),
    order: z.number(),
    interactive: z
      .enum(['call-flow', 'closet', 'porting', 'bandwidth', 'analog', 'apps', 'training', 'plans'])
      .optional(),
    seoTitle: z.string().max(60),
    seoDescription: z.string().min(110).max(160),
    legacyUrl: z.string().optional(),
    verified: z.boolean().default(false),
  }),
});

const faqs = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/faqs' }),
  schema: z.object({
    question: z.string(),
    answer: z.string(),
    tags: z.array(
      z.enum([
        'home',
        'phones',
        'porting',
        'network',
        'support',
        'hosted',
        'on-premise',
        'pricing',
      ]),
    ),
    order: z.number().default(0),
    verified: z.boolean().default(false),
  }),
});

const glossary = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/glossary' }),
  schema: z.object({
    term: z.string(),
    short: z.string().max(180),
    aliases: z.array(z.string()).default([]),
  }),
});

const guides = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/guides' }),
  schema: z.object({
    title: z.string(),
    platform: z.string().optional(),
    models: z.array(z.string()).default([]),
    order: z.number().default(0),
    verified: z.boolean().default(false),
  }),
});

const team = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/team' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      role: z.string(),
      photo: image(),
      bio: z.string().max(300).optional(),
      order: z.number().default(0),
      consent: z.literal(true),
    }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/testimonials' }),
  schema: z.object({
    quote: z.string().max(300),
    name: z.string(),
    title: z.string(),
    company: z.string(),
    permissionDate: z.string(),
    source: z.string(),
    approved: z.literal(true),
  }),
});

export const collections = {
  products,
  accessories,
  services,
  faqs,
  glossary,
  guides,
  team,
  testimonials,
};
