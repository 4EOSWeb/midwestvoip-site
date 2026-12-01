import type { Checked } from './site';

/** The three phones shown as "good, better, best". {{VERIFY: which three models}} */
export const tierTrio: Checked<{ good: string; better: string; best: string }> = {
  value: { good: 'yealink-t42s', better: 'yealink-t46s', best: 'yealink-t48s' },
  verified: false,
};

/** When this many phones need power adapters, suggest one PoE switch instead. {{VERIFY: threshold and wording with the technical team}} */
export const poeSwitchThreshold = 8;
