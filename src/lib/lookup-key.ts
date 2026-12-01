export const lookupKey = (kind: 'product' | 'accessory', id: string): string =>
  kind === 'accessory' ? `accessory:${id}` : id;
