import { useState } from 'preact/hooks';

type Mode = 'day' | 'after';

interface FlowNode {
  id: string;
  label: string;
  hint: string;
  text: string;
  term?: { id: string; label: string };
}

const NODES: FlowNode[] = [
  {
    id: 'caller',
    label: 'Caller',
    hint: 'Dials your number',
    text: 'A customer calls your main number. Nothing changes for them.',
  },
  {
    id: 'aa',
    label: 'Auto attendant',
    hint: '"Press 1 for sales"',
    text: 'A recorded greeting and menu answers first and sends the caller to the right place.',
    term: { id: 'auto-attendant', label: 'an auto attendant' },
  },
  {
    id: 'ring',
    label: 'Ring group',
    hint: 'Three phones ring',
    text: 'Several phones ring together, so whoever is free picks up.',
    term: { id: 'ring-group', label: 'a ring group' },
  },
  {
    id: 'queue',
    label: 'Call queue',
    hint: 'Hold message',
    text: 'If everyone is busy, the caller waits in line and hears your hold message.',
    term: { id: 'call-queue', label: 'a call queue' },
  },
  {
    id: 'vm',
    label: 'Voicemail',
    hint: 'Leave a message',
    text: 'If nobody answers, the caller can leave a message in the right mailbox.',
  },
  {
    id: 'email',
    label: 'Voicemail to email',
    hint: 'Message arrives as email',
    text: 'The message can also be sent to your inbox so you can listen from anywhere.',
  },
  {
    id: 'cell',
    label: 'Forward to cell',
    hint: 'After hours only',
    text: 'When the office is closed, the auto attendant sends calls to a cell phone you choose.',
  },
];

const ROUTES: Record<Mode, string[]> = {
  day: ['caller', 'aa', 'ring', 'queue', 'vm', 'email'],
  after: ['caller', 'aa', 'cell'],
};

const ROUTE_TEXT: Record<Mode, string> = {
  day: 'Caller, auto attendant, ring group, call queue, voicemail, then voicemail to email.',
  after: 'Caller, auto attendant, then forward to a cell phone.',
};

export default function CallFlow() {
  const [mode, setMode] = useState<Mode>('day');
  const [selected, setSelected] = useState('aa');
  const route = ROUTES[mode];
  const node = NODES.find((n) => n.id === selected) ?? NODES[1]!;

  const choose = (next: Mode) => {
    setMode(next);
    if (!ROUTES[next].includes(selected)) setSelected('aa');
  };

  return (
    <div class="callflow" data-mode={mode}>
      <div class="callflow__bar">
        <div class="segmented" role="group" aria-label="When the call arrives">
          <button
            type="button"
            class="segmented__btn"
            aria-pressed={mode === 'day'}
            onClick={() => choose('day')}
          >
            Business hours
          </button>
          <button
            type="button"
            class="segmented__btn"
            aria-pressed={mode === 'after'}
            onClick={() => choose('after')}
          >
            After hours
          </button>
        </div>
      </div>
      <div class="callflow__layout">
        <ol class="callflow__map" aria-label="Call route">
          {NODES.map((n) => {
            const on = route.includes(n.id);
            const step = route.indexOf(n.id);
            return (
              <li
                key={n.id}
                class="flow-node"
                data-node={n.id}
                data-on={on ? 'true' : 'false'}
                style={`--step:${Math.max(step, 0)}`}
              >
                <button
                  type="button"
                  class="flow-node__btn"
                  aria-pressed={selected === n.id}
                  onClick={() => setSelected(n.id)}
                >
                  <span class="led" data-state={on ? 'ok' : 'off'} aria-hidden="true" />
                  <span class="flow-node__label">{n.label}</span>
                  <span class="flow-node__hint">{n.hint}</span>
                  <span class="visually-hidden">
                    {on ? ' (on this route)' : ' (not on this route)'}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div class="callflow__panel" role="status" aria-live="polite">
          <h3 class="callflow__title">{node.label}</h3>
          <p>{node.text}</p>
          {node.term && (
            <p>
              <a href={`/learn#${node.term.id}`}>What is {node.term.label}?</a>
            </p>
          )}
        </div>
      </div>
      <details class="callflow__text">
        <summary>Read both routes as text</summary>
        <dl>
          <dt>Business hours</dt>
          <dd>{ROUTE_TEXT.day}</dd>
          <dt>After hours</dt>
          <dd>{ROUTE_TEXT.after}</dd>
        </dl>
      </details>
    </div>
  );
}
