import { describe, expect, it } from 'vitest';
import {
  answersToParams,
  closestMessage,
  paramsToAnswers,
  recommend,
  stepFor,
  type FinderAnswers,
  type FinderProduct,
} from '../../src/lib/finder';
import { loadProducts } from '../helpers/catalog-fixture';

const products = loadProducts();

const base: FinderAnswers = { role: 'office', lines: 1, where: 'desk', must: [] };

const fake = (id: string, over: Partial<FinderProduct> = {}): FinderProduct => ({
  id,
  name: id,
  category: 'desk',
  mostChosen: false,
  bestFor: 'Testing',
  roles: ['office'],
  platforms: [],
  needsPowerSupplyWithoutPoe: true,
  accessoryIds: [],
  attributes: { lineKeys: 4 },
  ...over,
});

describe('recommend', () => {
  it('picks a Bluetooth phone for a 16-line front desk that needs Bluetooth', () => {
    const r = recommend(products, { role: 'front-desk', lines: 16, where: 'desk', must: ['bt'] });
    expect(r.kind).toBe('match');
    expect(r.top?.product.attributes.bluetooth).toBe(true);
    expect(r.top?.product.roles).toContain('front-desk');
    expect(r.top?.reasons.length).toBeGreaterThanOrEqual(2);
    expect(r.top?.reasons.length).toBeLessThanOrEqual(4);
    expect(r.runnerUp).toBeDefined();
  });

  it('suggests an expansion module for a front desk watching 17 or more lines', () => {
    const r = recommend(products, { role: 'front-desk', lines: 17, where: 'desk', must: [] });
    expect(r.advice.suggestions.some((s) => s.accessoryId.includes('exp'))).toBe(true);
  });

  it('suggests a power adapter, not a switch, for one phone on a non-PoE network', () => {
    const r = recommend(products, { ...base, poe: 'no' });
    expect(r.advice.suggestions.map((s) => s.accessoryId)).not.toContain('poe-switch');
    expect(r.advice.suggestions.length).toBeGreaterThan(0);
  });

  it('adds a note when PoE is unknown', () => {
    const r = recommend(products, { ...base, poe: 'unsure' });
    expect(r.advice.notes.length).toBe(1);
  });

  it('infers the conference category for the conference role', () => {
    const r = recommend(products, { role: 'conference', lines: 1, must: [] });
    expect(r.where).toBe('table');
    expect(r.top?.product.category).toBe('conference');
  });

  it('returns none when a category has no phones', () => {
    const r = recommend(products, { role: 'mobile', lines: 1, must: [] });
    expect(r.where).toBe('walking');
    expect(r.kind).toBe('none');
    expect(r.top).toBeUndefined();
  });

  it('treats must-haves as a hard filter when something satisfies them', () => {
    const r = recommend(products, { ...base, must: ['touch'] });
    expect(r.kind).toBe('match');
    expect(r.top?.product.attributes.display).toBe('touch');
  });

  it('falls back to the closest phone and names what is missing', () => {
    const r = recommend(products, {
      ...base,
      must: ['video', 'wifi', 'touch', 'bt', 'usb', 'gigabit'],
    });
    expect(r.kind).toBe('closest');
    expect(r.top?.missing.length).toBeGreaterThan(0);
    expect(closestMessage(r.top!)).toMatch(/closest/);
  });

  it('notes that compatibility will be confirmed when no phone lists the platform', () => {
    const r = recommend(products, { ...base, system: 'teams' });
    expect(r.notes).toContain("We'll confirm compatibility with your system.");
    expect(r.top).toBeDefined();
  });

  it('narrows to listed platforms when some phones list them', () => {
    const list = [
      fake('a', { platforms: ['microsoft-teams'] }),
      fake('b', { platforms: ['midwest-hosted'], attributes: { lineKeys: 12 } }),
    ];
    const r = recommend(list, { ...base, system: 'teams' });
    expect(r.top?.product.id).toBe('a');
    expect(r.notes).toHaveLength(0);
  });

  it('breaks ties by lower tier, then most chosen, then name', () => {
    const list = [
      fake('c', { tier: 'better' }),
      fake('b', { tier: 'good' }),
      fake('a', { tier: 'good', mostChosen: true }),
    ];
    const r = recommend(list, base);
    expect(r.top?.product.id).toBe('a');
    expect(r.runnerUp?.product.id).toBe('b');
  });

  it('penalizes a phone two tiers away from what the role needs', () => {
    const list = [fake('top', { tier: 'best' }), fake('mid', { tier: 'good' })];
    const r = recommend(list, { ...base, role: 'office' });
    expect(r.top?.product.id).toBe('mid');
  });

  it('is deterministic for identical input', () => {
    const a = recommend(products, { role: 'manager', lines: 6, where: 'desk', must: ['usb'] });
    const b = recommend(products, { role: 'manager', lines: 6, where: 'desk', must: ['usb'] });
    expect(a.top?.product.id).toBe(b.top?.product.id);
    expect(a.runnerUp?.product.id).toBe(b.runnerUp?.product.id);
  });
});

describe('finder URL state', () => {
  it('round-trips answers', () => {
    const q = answersToParams({
      role: 'front-desk',
      lines: 16,
      where: 'desk',
      must: ['bt', 'usb'],
      poe: 'no',
      system: 'teams',
    });
    const parsed = paramsToAnswers(q);
    expect(parsed).toMatchObject({
      role: 'front-desk',
      lines: 16,
      where: 'desk',
      must: ['bt', 'usb'],
      poe: 'no',
      system: 'teams',
      done: true,
    });
  });

  it('ignores junk values', () => {
    const parsed = paramsToAnswers('r=pirate&l=5&w=moon&m=bt,flying&p=maybe');
    expect(parsed.role).toBeUndefined();
    expect(parsed.lines).toBeUndefined();
    expect(parsed.where).toBeUndefined();
    expect(parsed.must).toEqual(['bt']);
    expect(parsed.poe).toBeUndefined();
  });

  it('resumes at the first unanswered question', () => {
    expect(stepFor(paramsToAnswers(''))).toBe('intro');
    expect(stepFor(paramsToAnswers('r=office'))).toBe('lines');
    expect(stepFor(paramsToAnswers('r=office&l=6'))).toBe('where');
    expect(stepFor(paramsToAnswers('r=mobile&l=1'))).toBe('must');
    expect(stepFor(paramsToAnswers('r=office&l=6&w=desk&m='))).toBe('extras');
    expect(stepFor(paramsToAnswers('r=office&l=6&w=desk&m=&x=1'))).toBe('result');
  });
});
