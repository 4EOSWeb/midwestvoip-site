/** Server-side environment lookup. Secrets are read at runtime, never bundled into client code. */
export function env(name: string): string | undefined {
  const fromProcess = typeof process !== 'undefined' ? process.env[name] : undefined;
  const value = fromProcess ?? (import.meta.env[name] as string | undefined);
  return value && value.length > 0 ? value : undefined;
}
