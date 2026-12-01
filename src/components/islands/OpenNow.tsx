import { useEffect, useState } from 'preact/hooks';
import { getOpenStatus } from '~/lib/hours';
import type { HoursConfig } from '~/config/site';

interface Props {
  config: HoursConfig;
  fallback: string;
  /** Shown instead of live status while hours are unverified placeholders. */
  unverified?: boolean;
}

const LED_STATE = { open: 'ok', 'closing-soon': 'ringing', closed: 'off' } as const;

export default function OpenNow({ config, fallback, unverified = false }: Props) {
  const [label, setLabel] = useState<string>(fallback);
  const [state, setState] = useState<'open' | 'closing-soon' | 'closed' | null>(null);

  useEffect(() => {
    const update = () => {
      if (document.visibilityState === 'hidden') return;
      const status = getOpenStatus(new Date(), config);
      setLabel(status.label);
      setState(status.state);
    };
    update();
    const id = window.setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, [config]);

  return (
    <span class="led-wrap open-now" data-unverified={unverified ? 'true' : undefined}>
      <span class="led" data-state={state ? LED_STATE[state] : 'off'} aria-hidden="true" />
      <span class="led-label">{label}</span>
    </span>
  );
}
