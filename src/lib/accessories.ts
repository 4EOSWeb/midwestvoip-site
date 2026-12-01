import { poeSwitchThreshold } from '~/config/catalog';

export interface ProductLite {
  id: string;
  roles: readonly string[];
  needsPowerSupplyWithoutPoe: boolean;
  powerSupplyId?: string | undefined;
  expansionModuleId?: string | undefined;
  accessoryIds: readonly string[];
  attributes: { bluetooth?: boolean | undefined; poe?: boolean | undefined };
}

export type PoeAnswer = 'yes' | 'no' | 'unsure';

export interface AccessoryContext {
  poe?: PoeAnswer | undefined;
  role?: string | undefined;
  /** Lines the front desk needs to watch. */
  lines?: number | undefined;
  /** Must-have headset connections, for example ["bt", "usb"]. */
  headset?: readonly string[] | undefined;
}

export interface Suggestion {
  accessoryId: string;
  qty: number;
  reason: string;
}

export interface AccessoryAdvice {
  suggestions: Suggestion[];
  notes: string[];
}

export const POE_SWITCH_ID = 'poe-switch';
export const POE_SWITCH_NOTE = 'A PoE switch can power every phone through its network cable.';
export const POE_UNSURE_NOTE = "We'll check your switches during the walkthrough.";
const EXPANSION_LINE_THRESHOLD = 17;

/** Rules from the brief, section 16.3.3. Nothing is ever added silently: these are suggestions the visitor can add or skip. */
export function adviseAccessories(
  lines: readonly { product: ProductLite; qty: number }[],
  context: AccessoryContext = {},
): AccessoryAdvice {
  const suggestions: Suggestion[] = [];
  const notes: string[] = [];

  if (context.poe === 'no') {
    const needPower = lines.filter(
      (l) => l.product.needsPowerSupplyWithoutPoe && l.product.powerSupplyId,
    );
    const total = needPower.reduce((n, l) => n + l.qty, 0);
    if (total >= poeSwitchThreshold) {
      suggestions.push({ accessoryId: POE_SWITCH_ID, qty: 1, reason: POE_SWITCH_NOTE });
    } else {
      const byId = new Map<string, number>();
      for (const l of needPower) {
        const id = l.product.powerSupplyId as string;
        byId.set(id, (byId.get(id) ?? 0) + l.qty);
      }
      for (const [accessoryId, qty] of byId) {
        suggestions.push({
          accessoryId,
          qty,
          reason: "Your switches don't power phones, so each phone needs its own power adapter.",
        });
      }
    }
  } else if (context.poe === 'unsure') {
    notes.push(POE_UNSURE_NOTE);
  }

  if (context.role === 'front-desk' && (context.lines ?? 0) >= EXPANSION_LINE_THRESHOLD) {
    const seen = new Set<string>();
    for (const l of lines) {
      const id = l.product.expansionModuleId;
      if (id && !seen.has(id)) {
        seen.add(id);
        suggestions.push({
          accessoryId: id,
          qty: 1,
          reason: 'You watch 17 or more lines, so add a side panel of extra keys.',
        });
      }
    }
  }

  if (context.headset?.includes('bt')) {
    const seen = new Set<string>();
    for (const l of lines) {
      if (l.product.attributes.bluetooth) continue;
      for (const id of l.product.accessoryIds) {
        if (/bt/.test(id) && !seen.has(id)) {
          seen.add(id);
          suggestions.push({
            accessoryId: id,
            qty: l.qty,
            reason: 'This phone needs a Bluetooth dongle to use a Bluetooth headset.',
          });
        }
      }
    }
  }

  return { suggestions, notes };
}

/** For a single product page: what a visitor might also need, without a quote context. */
export function accessoriesForProduct(product: ProductLite): { id: string; reason: string }[] {
  const out: { id: string; reason: string }[] = [];
  if (product.powerSupplyId && product.needsPowerSupplyWithoutPoe) {
    out.push({ id: product.powerSupplyId, reason: "If your switches don't power phones." });
  }
  if (product.needsPowerSupplyWithoutPoe) out.push({ id: POE_SWITCH_ID, reason: POE_SWITCH_NOTE });
  if (product.expansionModuleId) {
    out.push({
      id: product.expansionModuleId,
      reason: 'For receptionists who watch many extensions.',
    });
  }
  for (const id of product.accessoryIds) out.push({ id, reason: '' });
  return out;
}
