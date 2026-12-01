import { describe, expect, it } from 'vitest';
import { adviseAccessories, accessoriesForProduct, type ProductLite } from '~/lib/accessories';

const phone = (over: Partial<ProductLite> = {}): ProductLite => ({
  id: 'p',
  roles: ['office'],
  needsPowerSupplyWithoutPoe: true,
  powerSupplyId: 'power-5v-1200ma',
  accessoryIds: [],
  attributes: {},
  ...over,
});

describe('adviseAccessories', () => {
  it('suggests one power supply per phone when PoE is "no"', () => {
    const a = adviseAccessories([{ product: phone(), qty: 3 }], { poe: 'no' });
    expect(a.suggestions).toEqual([
      expect.objectContaining({ accessoryId: 'power-5v-1200ma', qty: 3 }),
    ]);
  });

  it('groups power supplies by model', () => {
    const a = adviseAccessories(
      [
        { product: phone(), qty: 2 },
        { product: phone({ id: 'q', powerSupplyId: 'power-5v-2a' }), qty: 1 },
      ],
      { poe: 'no' },
    );
    expect(a.suggestions.map((s) => [s.accessoryId, s.qty])).toEqual([
      ['power-5v-1200ma', 2],
      ['power-5v-2a', 1],
    ]);
  });

  it('switches to a PoE switch at 8 phones', () => {
    const a = adviseAccessories([{ product: phone(), qty: 8 }], { poe: 'no' });
    expect(a.suggestions).toEqual([
      {
        accessoryId: 'poe-switch',
        qty: 1,
        reason: 'A PoE switch can power every phone through its network cable.',
      },
    ]);
    const b = adviseAccessories([{ product: phone(), qty: 7 }], { poe: 'no' });
    expect(b.suggestions[0]?.accessoryId).toBe('power-5v-1200ma');
  });

  it('counts phones across lines toward the threshold', () => {
    const a = adviseAccessories(
      [
        { product: phone(), qty: 5 },
        { product: phone({ id: 'q', powerSupplyId: 'power-5v-2a' }), qty: 3 },
      ],
      { poe: 'no' },
    );
    expect(a.suggestions.map((s) => s.accessoryId)).toEqual(['poe-switch']);
  });

  it('adds a note and no items when PoE is "not sure"', () => {
    const a = adviseAccessories([{ product: phone(), qty: 4 }], { poe: 'unsure' });
    expect(a.suggestions).toEqual([]);
    expect(a.notes).toEqual(["We'll check your switches during the walkthrough."]);
  });

  it('adds nothing when the visitor has PoE', () => {
    expect(adviseAccessories([{ product: phone(), qty: 4 }], { poe: 'yes' })).toEqual({
      suggestions: [],
      notes: [],
    });
  });

  it('skips phones that do not need power or have no power supply', () => {
    const a = adviseAccessories(
      [
        { product: phone({ needsPowerSupplyWithoutPoe: false }), qty: 2 },
        { product: phone({ powerSupplyId: undefined }), qty: 2 },
      ],
      { poe: 'no' },
    );
    expect(a.suggestions).toEqual([]);
  });

  it('suggests the expansion module for a front desk with 17 or more lines', () => {
    const p = phone({ roles: ['front-desk'], expansionModuleId: 'yealink-exp40' });
    expect(
      adviseAccessories([{ product: p, qty: 1 }], { role: 'front-desk', lines: 16 }).suggestions,
    ).toEqual([]);
    expect(
      adviseAccessories([{ product: p, qty: 1 }], { role: 'front-desk', lines: 17 }).suggestions[0]
        ?.accessoryId,
    ).toBe('yealink-exp40');
    expect(
      adviseAccessories([{ product: p, qty: 1 }], { role: 'office', lines: 30 }).suggestions,
    ).toEqual([]);
  });

  it('suggests a Bluetooth dongle only for phones without built-in Bluetooth', () => {
    const wired = phone({ id: 'a', accessoryIds: ['yealink-bt40', 'yealink-wf40'] });
    const wireless = phone({
      id: 'b',
      attributes: { bluetooth: true },
      accessoryIds: ['yealink-bt40'],
    });
    const a = adviseAccessories(
      [
        { product: wired, qty: 2 },
        { product: wireless, qty: 1 },
      ],
      { headset: ['bt'] },
    );
    expect(a.suggestions.map((s) => [s.accessoryId, s.qty])).toEqual([['yealink-bt40', 2]]);
  });
});

describe('accessoriesForProduct', () => {
  it('lists power, PoE switch, expansion and compatible accessories', () => {
    const items = accessoriesForProduct(
      phone({ expansionModuleId: 'yealink-exp40', accessoryIds: ['yealink-bt40'] }),
    );
    expect(items.map((i) => i.id)).toEqual([
      'power-5v-1200ma',
      'poe-switch',
      'yealink-exp40',
      'yealink-bt40',
    ]);
  });
});
