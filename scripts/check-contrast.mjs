#!/usr/bin/env node
/**
 * WCAG 2.2 AA contrast check for every text/background and UI-edge pair in the design system.
 * Reads tokens from src/styles/tokens.css, fails (exit 1) if any pair misses its minimum,
 * and writes the hex equivalents and the contrast table into DESIGN.md between markers.
 * Usage: node scripts/check-contrast.mjs [--no-write]
 */
import { readFile, writeFile } from 'node:fs/promises';
import { parse, clampChroma, formatHex, wcagContrast } from 'culori';

const css = await readFile('src/styles/tokens.css', 'utf8');
const raw = new Map();
for (const m of css.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) raw.set(m[1], m[2].trim());

function resolve(name, seen = new Set()) {
  if (seen.has(name)) throw new Error(`Circular token ${name}`);
  seen.add(name);
  const value = raw.get(name);
  if (value === undefined) throw new Error(`Unknown token --${name}`);
  const ref = value.match(/^var\(--([a-z0-9-]+)\)$/);
  return ref ? resolve(ref[1], seen) : value;
}

function hex(name) {
  const color = parse(resolve(name));
  if (!color) throw new Error(`Cannot parse --${name}`);
  return formatHex(clampChroma(color, color.mode === 'oklch' ? 'oklch' : 'rgb'));
}

// [foreground, background, minimum ratio, use]
const pairs = [
  ['text', 'surface', 4.5, 'Body text on paper'],
  ['text', 'surface-alt', 4.5, 'Body text on alternate paper'],
  ['text', 'surface-sunken', 4.5, 'Body text on sunken paper (readouts, plinth)'],
  ['text-muted', 'surface', 4.5, 'Muted text on paper'],
  ['text-muted', 'surface-alt', 4.5, 'Muted text on alternate paper'],
  ['text-muted', 'surface-sunken', 4.5, 'Muted text on sunken paper'],
  ['status-ok-text', 'surface', 4.5, 'Green status text on paper'],
  ['status-ok-text', 'surface-sunken', 4.5, 'Green status text on sunken paper'],
  ['status-error-text', 'surface', 4.5, 'Red error text on paper'],
  ['status-error-text', 'surface-sunken', 4.5, 'Red error text on sunken paper'],
  ['action-text', 'action', 4.5, 'Button label on amber'],
  ['action-text', 'action-hover', 4.5, 'Button label on amber hover'],
  ['ink-950', 'ring-100', 4.5, 'Verify tag text'],
  ['paper', 'ink-900', 4.5, 'Selected chip on paper'],
  ['text-on-ink', 'surface-ink', 4.5, 'Body text on ink'],
  ['text-on-ink', 'surface-ink-raised', 4.5, 'Body text on raised ink'],
  ['text-on-ink-muted', 'surface-ink', 4.5, 'Muted text on ink'],
  ['text-on-ink-muted', 'surface-ink-raised', 4.5, 'Muted text on raised ink'],
  ['line-green', 'surface-ink', 4.5, 'Green status text on ink'],
  ['line-green', 'surface-ink-raised', 4.5, 'Green status text on raised ink'],
  ['busy-red-on-ink', 'surface-ink', 4.5, 'Red error text on ink'],
  ['busy-red-on-ink', 'surface-ink-raised', 4.5, 'Red error text on raised ink'],
  ['ink-950', 'text-on-ink', 4.5, 'Selected chip on ink'],
  ['border-strong', 'surface', 3, 'Field and chip edge on paper'],
  ['border-strong', 'surface-alt', 3, 'Field and chip edge on alternate paper'],
  ['focus', 'surface', 3, 'Focus ring on paper'],
  ['focus', 'surface-alt', 3, 'Focus ring on alternate paper'],
  ['focus-on-ink', 'surface-ink', 3, 'Focus ring on ink'],
  ['focus-on-ink', 'surface-ink-raised', 3, 'Focus ring on raised ink'],
  ['ink-500', 'surface-ink', 3, 'Field and chip edge on ink'],
  ['status-error-text', 'surface', 3, 'Error field border on paper'],
  ['action', 'surface-ink', 3, 'Amber fill against ink (button edge)'],
  ['ink-400', 'surface-ink', 3, 'Off-state LED ring on ink'],
  ['ink-500', 'surface', 3, 'Off-state LED ring on paper'],
];

let failures = 0;
const rows = pairs.map(([fg, bg, min, use]) => {
  const ratio = wcagContrast(hex(fg), hex(bg));
  const pass = ratio >= min;
  if (!pass) failures += 1;
  return { fg, bg, min, use, ratio, pass };
});

const tokenNames = [...raw.keys()].filter((n) => /^(ink|paper|ring|line-green|busy-red)/.test(n));
const hexTable = [
  '| Token | Value | Hex |',
  '|---|---|---|',
  ...tokenNames.map((n) => `| \`--${n}\` | \`${resolve(n)}\` | \`${hex(n)}\` |`),
].join('\n');
const contrastTable = [
  '| Foreground | Background | Use | Needs | Ratio | Result |',
  '|---|---|---|---|---|---|',
  ...rows.map(
    (r) =>
      `| \`${r.fg}\` ${hex(r.fg)} | \`${r.bg}\` ${hex(r.bg)} | ${r.use} | ${r.min}:1 | ${r.ratio.toFixed(2)}:1 | ${r.pass ? 'Pass' : 'FAIL'} |`,
  ),
].join('\n');

for (const r of rows) {
  const flag = r.pass ? 'ok  ' : 'FAIL';
  console.log(
    `${flag} ${r.ratio.toFixed(2).padStart(5)}:1 (need ${r.min})  ${r.fg} on ${r.bg}  ${r.use}`,
  );
}
console.log(`\n${rows.length - failures}/${rows.length} pairs pass.`);

if (!process.argv.includes('--no-write')) {
  let design;
  try {
    design = await readFile('DESIGN.md', 'utf8');
  } catch {
    design = null;
  }
  if (design) {
    const replaceBlock = (text, tag, body) =>
      text.replace(
        new RegExp(`(<!-- ${tag}:start -->)[\\s\\S]*?(<!-- ${tag}:end -->)`),
        `$1\n${body}\n$2`,
      );
    design = replaceBlock(replaceBlock(design, 'hex', hexTable), 'contrast', contrastTable);
    await writeFile('DESIGN.md', design);
  }
}

process.exit(failures ? 1 : 0);
