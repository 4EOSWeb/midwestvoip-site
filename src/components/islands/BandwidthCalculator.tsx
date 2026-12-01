import { useState } from 'preact/hooks';
import { MAX_CALLS, clampCalls, estimate, formatMbps } from '~/lib/bandwidth';

const VERDICT = {
  comfortable: {
    led: 'ok',
    label: 'Comfortable',
    text: 'Voice would use under a quarter of your slower direction.',
  },
  tight: {
    led: 'ringing',
    label: 'Tight',
    text: 'Voice would use a quarter to half of your slower direction. Other traffic may compete.',
  },
  'talk-to-us': {
    led: 'busy',
    label: 'Talk to us',
    text: 'Voice would use over half of your slower direction. Let us look at your connection.',
  },
} as const;

const toNumber = (v: string): number | undefined => {
  const n = Number(v);
  return v.trim() !== '' && Number.isFinite(n) ? n : undefined;
};

export default function BandwidthCalculator() {
  const [calls, setCalls] = useState(20);
  const [up, setUp] = useState('');
  const [down, setDown] = useState('');
  const result = estimate(calls, toNumber(up), toNumber(down));
  const need = formatMbps(result.needMbps);
  const verdict = result.verdict ? VERDICT[result.verdict] : undefined;

  return (
    <form class="bandwidth" onSubmit={(e) => e.preventDefault()} aria-label="Bandwidth calculator">
      <div class="bandwidth__inputs">
        <div class="field">
          <label class="field__label" htmlFor="bw-calls">
            Calls happening at the same time
          </label>
          <div class="bandwidth__calls">
            <input
              type="range"
              min={1}
              max={MAX_CALLS}
              value={calls}
              aria-label="Calls at the same time, slider"
              onInput={(e) => setCalls(clampCalls(Number(e.currentTarget.value)))}
            />
            <input
              id="bw-calls"
              class="field__control bandwidth__number"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_CALLS}
              value={calls}
              onInput={(e) => setCalls(clampCalls(Number(e.currentTarget.value)))}
            />
          </div>
          <p class="field__hint">
            From 1 to {MAX_CALLS}. Most offices use about a third as many calls as they have phones.
          </p>
        </div>
        <div class="field">
          <label class="field__label" htmlFor="bw-up">
            Internet upload speed, Mbps <span class="field__req">(optional)</span>
          </label>
          <input
            id="bw-up"
            class="field__control"
            type="number"
            inputMode="decimal"
            min={0}
            value={up}
            onInput={(e) => setUp(e.currentTarget.value)}
          />
        </div>
        <div class="field">
          <label class="field__label" htmlFor="bw-down">
            Internet download speed, Mbps <span class="field__req">(optional)</span>
          </label>
          <input
            id="bw-down"
            class="field__control"
            type="number"
            inputMode="decimal"
            min={0}
            value={down}
            onInput={(e) => setDown(e.currentTarget.value)}
          />
        </div>
      </div>
      <div class="bandwidth__result" role="status" aria-live="polite">
        <p class="bandwidth__need display">
          Voice needs about {need} Mbps up and {need} Mbps down.
        </p>
        {verdict && (
          <p class="bandwidth__verdict">
            <span class="led-wrap">
              <span class="led" data-state={verdict.led} data-size="lg" aria-hidden="true" />
              <strong class="led-label">{verdict.label}</strong>
            </span>
            <span>{verdict.text}</span>
          </p>
        )}
      </div>
      <p class="bandwidth__note">
        This is a planning estimate. Video calls, backups and streaming share the same connection.
        We measure your real usage during the walkthrough.
      </p>
    </form>
  );
}
