import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FinderProduct } from '../../src/lib/finder';

const dir = join(process.cwd(), 'src/content/products');

/** Real catalog JSON, with the schema defaults applied by hand. */
export function loadProducts(): FinderProduct[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .filter((f) => (JSON.parse(readFileSync(join(dir, f), 'utf8')).status ?? 'active') === 'active')
    .map((f) => {
      const raw = JSON.parse(readFileSync(join(dir, f), 'utf8'));
      return {
        id: f.replace(/\.json$/, ''),
        name: raw.name,
        category: raw.category,
        tier: raw.tier,
        mostChosen: raw.mostChosen ?? false,
        bestFor: raw.bestFor,
        roles: raw.roles,
        platforms: raw.platforms ?? [],
        needsPowerSupplyWithoutPoe: raw.needsPowerSupplyWithoutPoe ?? true,
        powerSupplyId: raw.powerSupplyId,
        expansionModuleId: raw.expansionModuleId,
        accessoryIds: raw.accessoryIds ?? [],
        attributes: raw.attributes ?? {},
      };
    });
}
