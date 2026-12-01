/** Planning number: kbps per call in each direction, including overhead. Confirm with the technical team. */
export const KBPS_PER_CALL = 100;
export const HEADROOM = 0.2;
export const MAX_CALLS = 200;

export type Verdict = 'comfortable' | 'tight' | 'talk-to-us';

export interface BandwidthResult {
  calls: number;
  /** Mbps needed in each direction, headroom included. */
  needMbps: number;
  verdict?: Verdict;
  /** Share of the slower direction that voice would use, from 0 up. */
  usage?: number;
}

export function clampCalls(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_CALLS, Math.max(1, Math.round(value)));
}

export function neededMbps(calls: number): number {
  return (clampCalls(calls) * KBPS_PER_CALL * (1 + HEADROOM)) / 1000;
}

export function verdictFor(usage: number): Verdict {
  if (usage < 0.25) return 'comfortable';
  if (usage <= 0.5) return 'tight';
  return 'talk-to-us';
}

/** Speeds are Mbps; leave one out (or pass 0 or less) when the visitor did not enter it. */
export function estimate(calls: number, upMbps?: number, downMbps?: number): BandwidthResult {
  const count = clampCalls(calls);
  const needMbps = neededMbps(count);
  const speeds = [upMbps, downMbps].filter(
    (s): s is number => typeof s === 'number' && Number.isFinite(s) && s > 0,
  );
  if (speeds.length === 0) return { calls: count, needMbps };
  const slowest = Math.min(...speeds);
  const usage = needMbps / slowest;
  return { calls: count, needMbps, usage, verdict: verdictFor(usage) };
}

export function formatMbps(value: number): string {
  return value < 10 ? value.toFixed(1) : String(Math.round(value));
}
