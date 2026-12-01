import {
  adviseAccessories,
  type AccessoryAdvice,
  type PoeAnswer,
  type ProductLite,
} from './accessories';

export type RoleId =
  'front-desk' | 'office' | 'manager' | 'executive' | 'mobile' | 'conference' | 'light-use';
export type Where = 'desk' | 'walking' | 'table';
export type Must = 'bt' | 'usb' | 'wifi' | 'color' | 'touch' | 'video' | 'gigabit';
export type SystemAnswer = 'midwest' | 'teams' | 'other' | 'unsure';
export type Tier = 'good' | 'better' | 'best';

export interface FinderAttributes {
  lineKeys?: number | undefined;
  display?: 'none' | 'mono' | 'color' | 'touch' | undefined;
  wifi?: boolean | undefined;
  bluetooth?: boolean | undefined;
  usbHeadset?: boolean | undefined;
  headsetJack?: boolean | undefined;
  gigabit?: boolean | undefined;
  poe?: boolean | undefined;
  video?: boolean | undefined;
  dect?: boolean | undefined;
  expansionModule?: boolean | undefined;
}

export interface FinderProduct extends Omit<ProductLite, 'attributes'> {
  name: string;
  category: 'desk' | 'cordless' | 'conference' | 'headset' | 'paging' | 'network';
  tier?: Tier | undefined;
  mostChosen: boolean;
  platforms: readonly string[];
  bestFor: string;
  attributes: FinderAttributes;
}

export interface FinderAnswers {
  role: RoleId;
  /** Lines or coworkers to watch: 1, 6, 16 or 17 (17 or more). */
  lines: 1 | 6 | 16 | 17;
  where?: Where | undefined;
  must: Must[];
  poe?: PoeAnswer | undefined;
  system?: SystemAnswer | undefined;
}

export const mustLabels: Record<Must, string> = {
  bt: 'Bluetooth headset',
  usb: 'USB headset',
  wifi: 'Wi-Fi instead of a network cable',
  color: 'a color screen',
  touch: 'a touchscreen',
  video: 'video calls',
  gigabit: 'a computer that plugs in through the phone',
};

const mustHas: Record<Must, string> = {
  bt: 'Bluetooth built in',
  usb: 'a USB headset port',
  wifi: 'Wi-Fi built in',
  color: 'a color screen',
  touch: 'a touchscreen',
  video: 'video calls',
  gigabit: 'gigabit ports for a computer',
};

export const rolePhrase: Record<RoleId, string> = {
  'front-desk': 'a busy front desk',
  office: 'everyday office desks',
  manager: 'managers',
  executive: 'executives',
  mobile: 'people on the move',
  conference: 'meeting rooms',
  'light-use': 'break rooms and lobbies',
};

export const roleTitle: Record<RoleId, string> = {
  'front-desk': 'front desk',
  office: 'office',
  manager: 'manager',
  executive: 'executive',
  mobile: 'team on the move',
  conference: 'conference room',
  'light-use': 'break room',
};

const linePhrase: Record<number, string> = {
  1: 'their own line',
  6: 'a few coworkers',
  16: 'a team',
  17: 'everyone',
};

const tierRank: Record<Tier, number> = { good: 0, better: 1, best: 2 };

const appropriateTiers: Record<RoleId, Tier[]> = {
  'front-desk': ['better', 'best'],
  office: ['good', 'better'],
  manager: ['better'],
  executive: ['best'],
  mobile: ['good', 'better'],
  conference: ['better', 'best'],
  'light-use': ['good'],
};

type Want = (a: FinderAttributes) => boolean;
const wants: Record<RoleId, Want[]> = {
  'front-desk': [
    (a) => a.display === 'color' || a.display === 'touch',
    (a) => (a.lineKeys ?? 0) >= 10,
    (a) => a.expansionModule === true,
    (a) => a.headsetJack === true,
  ],
  office: [
    (a) => a.display === 'color' || a.display === 'touch',
    (a) => a.gigabit === true,
    (a) => a.headsetJack === true,
  ],
  manager: [
    (a) => a.bluetooth === true,
    (a) => a.usbHeadset === true,
    (a) => a.wifi === true,
    (a) => a.display === 'color' || a.display === 'touch',
  ],
  executive: [
    (a) => a.display === 'touch',
    (a) => a.bluetooth === true,
    (a) => a.wifi === true,
    (a) => a.video === true,
  ],
  mobile: [(a) => a.dect === true],
  conference: [],
  'light-use': [(a) => a.poe === true],
};

const platformMap: Record<Exclude<SystemAnswer, 'unsure'>, string[]> = {
  midwest: ['midwest-hosted', 'on-premise-pbx'],
  teams: ['microsoft-teams'],
  other: ['generic-sip'],
};

export function meets(a: FinderAttributes, must: Must): boolean {
  switch (must) {
    case 'bt':
      return a.bluetooth === true;
    case 'usb':
      return a.usbHeadset === true;
    case 'wifi':
      return a.wifi === true;
    case 'color':
      return a.display === 'color' || a.display === 'touch';
    case 'touch':
      return a.display === 'touch';
    case 'video':
      return a.video === true;
    case 'gigabit':
      return a.gigabit === true;
  }
}

export function inferWhere(answers: Pick<FinderAnswers, 'role' | 'where'>): Where {
  if (answers.role === 'mobile') return 'walking';
  if (answers.role === 'conference') return 'table';
  return answers.where ?? 'desk';
}

const categoryFor: Record<Where, FinderProduct['category']> = {
  desk: 'desk',
  walking: 'cordless',
  table: 'conference',
};

export interface Scored {
  product: FinderProduct;
  score: number;
  reasons: string[];
  missing: Must[];
  addExpansion: boolean;
}

export interface FinderResult {
  kind: 'match' | 'closest' | 'none';
  top?: Scored | undefined;
  runnerUp?: Scored | undefined;
  notes: string[];
  advice: AccessoryAdvice;
  where: Where;
}

function tierDistance(tier: Tier | undefined, role: RoleId): number {
  if (!tier) return 0;
  return Math.min(...appropriateTiers[role].map((t) => Math.abs(tierRank[t] - tierRank[tier])));
}

export function scoreProduct(p: FinderProduct, answers: FinderAnswers): Scored {
  const a = p.attributes;
  const reasons: string[] = [];
  let score = 0;
  let addExpansion = false;

  if (p.roles.includes(answers.role)) {
    score += 40;
    reasons.push(`Made for ${rolePhrase[answers.role]}`);
  }

  const need = answers.lines;
  const keys = a.lineKeys;
  const covers = keys !== undefined && keys >= need;
  if (covers) {
    score += 20;
    reasons.push(`Has ${keys} line keys, enough for ${linePhrase[need]}`);
  }
  if ((need >= 17 || !covers) && a.expansionModule === true) {
    score += 10;
    addExpansion = true;
    reasons.push('Takes an expansion module if you need more keys');
  }

  const missing: Must[] = [];
  for (const m of answers.must) {
    if (meets(a, m)) {
      score += 8;
      reasons.push(`Has ${mustHas[m]}`);
    } else {
      missing.push(m);
    }
  }

  for (const want of wants[answers.role]) if (want(a)) score += 4;

  if (tierDistance(p.tier, answers.role) >= 2) score -= 10;

  if (reasons.length < 2) reasons.push(p.bestFor);

  return { product: p, score, reasons: reasons.slice(0, 4), missing, addExpansion };
}

const rankTier = (p: FinderProduct) => (p.tier ? tierRank[p.tier] : 9);

export function compareScored(x: Scored, y: Scored): number {
  return (
    y.score - x.score ||
    rankTier(x.product) - rankTier(y.product) ||
    Number(y.product.mostChosen) - Number(x.product.mostChosen) ||
    x.product.name.localeCompare(y.product.name, 'en', { numeric: true })
  );
}

export function recommend(
  products: readonly FinderProduct[],
  answers: FinderAnswers,
): FinderResult {
  const where = inferWhere(answers);
  const notes: string[] = [];
  const empty: AccessoryAdvice = { suggestions: [], notes: [] };

  let candidates = products.filter((p) => p.category === categoryFor[where]);
  if (candidates.length === 0) return { kind: 'none', notes, advice: empty, where };

  if (answers.system && answers.system !== 'unsure') {
    const wanted = platformMap[answers.system];
    const matching = candidates.filter((p) => p.platforms.some((x) => wanted.includes(x)));
    if (matching.length > 0) candidates = matching;
    else notes.push("We'll confirm compatibility with your system.");
  }

  let kind: FinderResult['kind'] = 'match';
  if (answers.must.length > 0) {
    const strict = candidates.filter((p) => answers.must.every((m) => meets(p.attributes, m)));
    if (strict.length > 0) candidates = strict;
    else kind = 'closest';
  }

  const ranked = candidates.map((p) => scoreProduct(p, answers)).sort(compareScored);
  const top = ranked[0];
  const runnerUp = ranked[1];
  if (!top) return { kind: 'none', notes, advice: empty, where };

  if (top.missing.length === 0) kind = 'match';

  const advice = adviseAccessories([{ product: top.product, qty: 1 }], {
    poe: answers.poe,
    role: answers.role,
    lines: answers.lines,
    headset: answers.must.filter((m) => m === 'bt' || m === 'usb'),
  });
  if (top.addExpansion && answers.role !== 'front-desk') {
    const id = top.product.expansionModuleId;
    if (id && !advice.suggestions.some((s) => s.accessoryId === id)) {
      advice.suggestions.push({
        accessoryId: id,
        qty: 1,
        reason: 'You watch more lines than this phone has keys, so add a side panel of extra keys.',
      });
    }
  }

  return { kind, top, runnerUp, notes, advice, where };
}

export function closestMessage(top: Scored): string {
  const names = top.missing.map((m) => mustHas[m]);
  const list =
    names.length > 1
      ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}`
      : (names[0] ?? 'everything');
  return `No phone has everything on your list. This one comes closest: it doesn't have ${list}.`;
}

/** Answers are mirrored in the URL: ?r=front-desk&l=16&w=desk&m=bt,usb&p=no&s=teams */
export function answersToParams(a: Partial<FinderAnswers> & { done?: boolean }): URLSearchParams {
  const q = new URLSearchParams();
  if (a.role) q.set('r', a.role);
  if (a.lines) q.set('l', String(a.lines));
  if (a.where) q.set('w', a.where);
  if (a.must) q.set('m', a.must.join(','));
  if (a.poe) q.set('p', a.poe);
  if (a.system) q.set('s', a.system);
  if (a.done) q.set('x', '1');
  return q;
}

const ROLES: readonly string[] = [
  'front-desk',
  'office',
  'manager',
  'executive',
  'mobile',
  'conference',
  'light-use',
];
const MUSTS: readonly string[] = ['bt', 'usb', 'wifi', 'color', 'touch', 'video', 'gigabit'];

export interface ParsedAnswers {
  role?: RoleId;
  lines?: FinderAnswers['lines'];
  where?: Where;
  must?: Must[];
  poe?: PoeAnswer;
  system?: SystemAnswer;
  done: boolean;
}

export function paramsToAnswers(search: string | URLSearchParams): ParsedAnswers {
  const q = typeof search === 'string' ? new URLSearchParams(search) : search;
  const out: ParsedAnswers = { done: false };
  const r = q.get('r');
  if (r && ROLES.includes(r)) out.role = r as RoleId;
  const l = Number(q.get('l'));
  if (l === 1 || l === 6 || l === 16 || l === 17) out.lines = l;
  const w = q.get('w');
  if (w === 'desk' || w === 'walking' || w === 'table') out.where = w;
  const m = q.get('m');
  if (m !== null) out.must = [...new Set(m.split(',').filter((x) => MUSTS.includes(x)))] as Must[];
  const p = q.get('p');
  if (p === 'yes' || p === 'no' || p === 'unsure') out.poe = p;
  const s = q.get('s');
  if (s === 'midwest' || s === 'teams' || s === 'other' || s === 'unsure') out.system = s;
  out.done = q.has('x') || out.poe !== undefined || out.system !== undefined;
  return out;
}

export type FinderStep = 'intro' | 'role' | 'lines' | 'where' | 'must' | 'extras' | 'result';

/** The first screen that still needs an answer, so a shared or reloaded URL resumes where it left off. */
export function stepFor(parsed: ParsedAnswers): FinderStep {
  if (!parsed.role) return 'intro';
  if (!parsed.lines) return 'lines';
  const inferred = parsed.role === 'mobile' || parsed.role === 'conference';
  if (!inferred && !parsed.where) return 'where';
  if (parsed.must === undefined) return 'must';
  if (!parsed.done) return 'extras';
  return 'result';
}
