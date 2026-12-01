import { useStore } from '@nanostores/preact';
import { useEffect } from 'preact/hooks';
import { hydrateStores, quoteCount } from '~/lib/stores';

interface Props {
  variant?: 'key' | 'bar';
}

export default function QuoteBadge({ variant = 'key' }: Props) {
  const count = useStore(quoteCount);
  useEffect(() => hydrateStores(), []);
  const label = `${count} ${count === 1 ? 'item' : 'items'} in your quote list`;
  return (
    <span class="quote-badge" data-variant={variant} data-count={count}>
      <span class="led" data-state={count > 0 ? 'ringing' : 'off'} aria-hidden="true" />
      <span class="quote-badge-count" aria-hidden="true">
        {count}
      </span>
      <span class="visually-hidden">{label}</span>
    </span>
  );
}
