import { useState } from 'preact/hooks';

interface Unit {
  id: string;
  label: string;
  short: string;
  text: string;
  term?: { id: string; label: string };
  ports: number;
}

const UNITS: Unit[] = [
  {
    id: 'firewall',
    label: 'Firewall',
    short: 'Guards the connection',
    text: 'Sits between your office and the internet. We add SIP rules so only expected phone traffic gets through.',
    term: { id: 'sip-firewall', label: 'a SIP firewall' },
    ports: 4,
  },
  {
    id: 'pbx',
    label: 'Phone system (PBX)',
    short: 'Routes every call',
    text: 'The server that decides where each call goes: who rings, what plays and where voicemail lands.',
    term: { id: 'pbx', label: 'a PBX' },
    ports: 2,
  },
  {
    id: 'switch',
    label: 'PoE switch',
    short: 'Connects and powers phones',
    text: 'Each phone plugs into this switch. One network cable carries calls and power, so most desks need no power adapter.',
    term: { id: 'poe', label: 'PoE' },
    ports: 12,
  },
  {
    id: 'patch',
    label: 'Patch panel',
    short: 'Keeps cables tidy',
    text: 'The wall cables from every desk end here, labeled, so changes take minutes instead of guesswork.',
    ports: 12,
  },
];

export default function NetworkCloset() {
  const [selected, setSelected] = useState('pbx');
  const unit = UNITS.find((u) => u.id === selected) ?? UNITS[1]!;
  return (
    <div class="closet">
      <ul class="closet__rack" aria-label="Equipment rack, top to bottom">
        {UNITS.map((u) => (
          <li key={u.id}>
            <button
              type="button"
              class="rack-unit"
              data-unit={u.id}
              aria-pressed={selected === u.id}
              onClick={() => setSelected(u.id)}
            >
              <span class="rack-unit__name">{u.label}</span>
              <span class="rack-unit__short">{u.short}</span>
              <span class="rack-unit__ports" aria-hidden="true">
                {Array.from({ length: u.ports }, (_, i) => (
                  <span key={i} class="rack-port" />
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div class="closet__panel" role="status" aria-live="polite">
        <h3 class="callflow__title">{unit.label}</h3>
        <p>{unit.text}</p>
        {unit.term && (
          <p>
            <a href={`/learn#${unit.term.id}`}>What is {unit.term.label}?</a>
          </p>
        )}
      </div>
    </div>
  );
}
