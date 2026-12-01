export const allowPlaceholders: boolean =
  import.meta.env.DEV || (process.env.ALLOW_PLACEHOLDERS ?? '').toLowerCase() === 'true';
