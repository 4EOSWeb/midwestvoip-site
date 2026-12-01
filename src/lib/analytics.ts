export type AnalyticsEvent =
  | 'click_to_call'
  | 'remote_support_clicked'
  | 'quote_item_added'
  | 'quote_submitted'
  | 'finder_completed'
  | 'filter_applied';

export type EventProps = Record<string, string | number | boolean>;

const PROVIDERS = ['none', 'plausible'] as const;
export type AnalyticsProvider = (typeof PROVIDERS)[number];

/** Unknown or unsupported providers fall back to none, so analytics never turns on by accident. */
export function resolveProvider(raw: string | undefined): AnalyticsProvider {
  const value = (raw ?? '').trim().toLowerCase();
  return (PROVIDERS as readonly string[]).includes(value) ? (value as AnalyticsProvider) : 'none';
}

export function shouldTrack(provider: AnalyticsProvider, globalPrivacyControl: boolean): boolean {
  return provider !== 'none' && !globalPrivacyControl;
}

const PERSONAL = /[^\s@]+@[^\s@]+|\+?\d[\d\s().-]{6,}\d/;

/** Keeps only short primitive values and drops anything that looks like an email or phone number. */
export function cleanProps(props: Record<string, unknown> = {}): EventProps {
  const out: EventProps = {};
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === 'number' || typeof value === 'boolean') out[key] = value;
    else if (typeof value === 'string' && value.length <= 80 && !PERSONAL.test(value))
      out[key] = value;
  }
  return out;
}

type PlausibleFn = (event: string, options?: { props?: EventProps }) => void;

export function track(event: AnalyticsEvent, props?: Record<string, unknown>): void {
  if (typeof document === 'undefined') return;
  const provider = resolveProvider(document.documentElement.dataset.analytics);
  const gpc = Boolean(
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl,
  );
  if (!shouldTrack(provider, gpc)) return;
  const plausible = (window as unknown as { plausible?: PlausibleFn }).plausible;
  plausible?.(event, { props: cleanProps(props) });
}
