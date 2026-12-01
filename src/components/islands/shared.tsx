import type { LookupItem } from '~/lib/lookup';

export function priceText(item: Pick<LookupItem, 'price' | 'priceDisplay'> | undefined): string {
  if (!item) return '';
  const money =
    item.price === undefined
      ? ''
      : `$${item.price.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  if (item.priceDisplay === 'exact' && money) return money;
  if (item.priceDisplay === 'from' && money) return `From ${money}`;
  if (item.priceDisplay === 'included') return 'Included with your plan';
  return 'Priced with your quote';
}

interface ThumbProps {
  item: LookupItem | undefined;
  size?: number;
  class?: string;
}

export function Thumb({ item, size = 64, class: className }: ThumbProps) {
  if (!item?.thumb) {
    return (
      <span
        class={`thumb thumb--empty ${className ?? ''}`}
        style={`inline-size:${size}px;block-size:${size}px`}
        aria-hidden="true"
      />
    );
  }
  return (
    <img
      class={`thumb ${className ?? ''}`}
      src={item.thumb.src}
      width={item.thumb.width}
      height={item.thumb.height}
      alt=""
      loading="lazy"
      decoding="async"
      style={`inline-size:${size}px;block-size:${size}px`}
    />
  );
}
