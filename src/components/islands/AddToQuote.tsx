import { useEffect, useRef, useState } from 'preact/hooks';
import { addToQuote, hydrateStores } from '~/lib/stores';

interface Props {
  id: string;
  name: string;
  kind?: 'product' | 'accessory';
  /** Shows a quantity stepper beside the button. */
  stepper?: boolean;
  variant?: 'primary' | 'secondary';
  small?: boolean;
  block?: boolean;
  label?: string;
}

export default function AddToQuote({
  id,
  name,
  kind = 'product',
  stepper = false,
  variant = 'secondary',
  small = false,
  block = false,
  label = 'Add to quote',
}: Props) {
  const [ready, setReady] = useState(false);
  const [added, setAdded] = useState(false);
  const [qty, setQty] = useState(1);
  const timer = useRef<number>(0);

  useEffect(() => {
    hydrateStores();
    setReady(true);
    return () => window.clearTimeout(timer.current);
  }, []);

  const cls = `btn btn-${variant}${small ? ' btn-small' : ''}${block ? ' btn-block' : ''}`;

  if (!ready) {
    return (
      <a
        class={cls}
        href={`/quote?add=${encodeURIComponent(id)}${kind === 'accessory' ? '&kind=accessory' : ''}`}
      >
        {label}
      </a>
    );
  }

  const onAdd = () => {
    addToQuote(id, kind, name, qty);
    setAdded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAdded(false), 2000);
  };

  const button = (
    <button type="button" class={cls} onClick={onAdd} data-added={added ? 'true' : undefined}>
      {added ? 'Added' : label}
    </button>
  );

  if (!stepper) return button;

  return (
    <div class="add-row">
      <div class="stepper" role="group" aria-label={`Quantity for ${name}`}>
        <button
          type="button"
          class="stepper-btn"
          aria-label="Decrease quantity"
          disabled={qty <= 1}
          onClick={() => setQty((q) => Math.max(1, q - 1))}
        >
          &minus;
        </button>
        <output class="stepper-value num" aria-live="off">
          {qty}
        </output>
        <button
          type="button"
          class="stepper-btn"
          aria-label="Increase quantity"
          disabled={qty >= 99}
          onClick={() => setQty((q) => Math.min(99, q + 1))}
        >
          +
        </button>
      </div>
      {button}
    </div>
  );
}
