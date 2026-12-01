import { useEffect, useState } from 'preact/hooks';

interface Props {
  items: string[];
}

const KEY = 'mv-porting-ready';

export default function PortingChecklist({ items }: Props) {
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
      if (Array.isArray(saved)) setDone(saved.filter((s): s is string => typeof s === 'string'));
    } catch {
      setDone([]);
    }
  }, []);

  const toggle = (item: string) => {
    const next = done.includes(item) ? done.filter((d) => d !== item) : [...done, item];
    setDone(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Private browsing: the ticks last until the page closes.
    }
  };

  const count = items.filter((i) => done.includes(i)).length;
  return (
    <div class="checklist">
      <ul class="checklist__list">
        {items.map((item) => (
          <li key={item}>
            <label class="check">
              <input type="checkbox" checked={done.includes(item)} onChange={() => toggle(item)} />
              <span class="check__label">{item}</span>
            </label>
          </li>
        ))}
      </ul>
      <p class="checklist__count" role="status">
        {count} of {items.length} ready. Ticks stay on this device only.
      </p>
      <button type="button" class="btn btn-secondary no-print" onClick={() => window.print()}>
        Print this page
      </button>
    </div>
  );
}
