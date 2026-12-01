#!/usr/bin/env node
/**
 * Anti-slop scan (BUILD_PROMPT section 9.6). Fails on hard-banned CSS and markup patterns.
 * Every exception must be listed in ALLOW with a reason.
 */
import { readFile, readdir } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';

const ROOTS = ['src'];
const EXTS = new Set(['.css', '.astro', '.tsx', '.ts', '.mdx', '.json']);

/** Justified exceptions: [file regex, rule id, reason]. */
const ALLOW = [
  [
    /src\/components\/home\/HeroPhone\.astro$/,
    'gradient',
    'Soft radial glow of the phone LCD (brief 8.2)',
  ],
  [/src\/islands\/Phone3D\.tsx$/, 'gradient', 'Lighting on the 3D model (brief 8.2)'],
  [/src\/styles\/grain\.css$/, 'gradient', 'Static film grain overlay on ink sections (brief 8.2)'],
  [/src\/styles\/print\.css$/, 'spacing', 'Print stylesheet uses its own units'],
  [/src\/styles\/tokens\.css$/, 'spacing', 'Token definitions'],
  [/src\/pages\/dev\/kitchen-sink\.astro$/, 'spacing', 'Dev-only specimen page'],
];

const BANNED_DISPLAY = /^(inter|roboto|arial|open sans|poppins|montserrat|space grotesk)$/i;
const SPACING_REM = new Set([0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8, 10]);
const SPACING_PX = new Set([4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160]);
const EMOJI = /[\p{Emoji_Presentation}\uFE0F]/u;

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (EXTS.has(extname(entry.name))) out.push(full);
  }
  return out;
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) if (text.charCodeAt(i) === 10) line += 1;
  return line;
}

function cssRegions(file, text) {
  if (file.endsWith('.css')) return [{ start: 0, text }];
  const regions = [];
  for (const m of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g))
    regions.push({ start: m.index + m[0].indexOf(m[1]), text: m[1] });
  for (const m of text.matchAll(/style=(?:"([^"]*)"|\{`([^`]*)`\})/g)) {
    const body = m[1] ?? m[2] ?? '';
    regions.push({ start: m.index + m[0].indexOf(body), text: body });
  }
  return regions;
}

const hits = [];
function hit(file, text, index, rule, message) {
  const allowed = ALLOW.some(([re, id]) => re.test(file) && id === rule);
  if (!allowed) hits.push({ file, line: lineOf(text, index), rule, message });
}

for (const root of ROOTS) {
  for (const path of await walk(root)) {
    const file = relative('.', path).replaceAll('\\', '/');
    const text = await readFile(path, 'utf8');
    const isCodeLike = !file.endsWith('.json');

    if (
      ['.astro', '.mdx', '.tsx'].includes(extname(file)) ||
      (file.endsWith('.json') && file.includes('src/content/'))
    ) {
      const m = text.match(EMOJI);
      if (m) hit(file, text, m.index ?? 0, 'emoji', `Emoji character ${m[0]}`);
    }
    if (!isCodeLike) continue;

    for (const m of text.matchAll(/(linear|radial|conic)-gradient\(/g))
      hit(file, text, m.index, 'gradient', `${m[0]} is banned`);
    for (const m of text.matchAll(/(?<![\w-])#000(?:000)?(?![\w-])/gi))
      hit(file, text, m.index, 'pure-black', 'Pure black is banned; use the ink scale');
    for (const m of text.matchAll(/rgba?\(\s*0\s*[, ]\s*0\s*[, ]\s*0/g))
      hit(file, text, m.index, 'pure-black', 'Pure black rgb() is banned');
    for (const m of text.matchAll(/transition(?:-property)?\s*:\s*all\b/g))
      hit(file, text, m.index, 'transition-all', 'List exact transition properties');
    for (const m of text.matchAll(/text-transform\s*:\s*uppercase/g))
      hit(file, text, m.index, 'uppercase', 'No all-caps labels');
    for (const m of text.matchAll(/backdrop-filter/g))
      hit(file, text, m.index, 'backdrop-filter', 'No glassmorphism');
    for (const m of text.matchAll(/letter-spacing\s*:\s*(-?[\d.]+)(em|rem|px)/g)) {
      const value = Number(m[1]);
      const tooWide = m[2] === 'px' ? value > 0.32 : value > 0.02;
      if (tooWide)
        hit(file, text, m.index, 'letter-spacing', `letter-spacing ${m[1]}${m[2]} exceeds 0.02em`);
    }
    for (const m of text.matchAll(
      /cubic-bezier\(\s*[-\d.]+\s*,\s*([-\d.]+)\s*,\s*[-\d.]+\s*,\s*([-\d.]+)\s*\)/g,
    )) {
      if (Number(m[1]) > 1 || Number(m[1]) < 0 || Number(m[2]) > 1 || Number(m[2]) < 0) {
        hit(file, text, m.index, 'bezier', 'cubic-bezier overshoot (bounce) is banned');
      }
    }

    for (const region of cssRegions(file, text)) {
      for (const m of region.text.matchAll(/(?<![\w-])black(?![\w-])\s*[;}\n)]/g)) {
        hit(file, text, region.start + m.index, 'pure-black', '"black" color keyword is banned');
      }
      for (const m of region.text.matchAll(/(--font-display|font-family)\s*:\s*([^;}\n]+)/g)) {
        const first =
          (m[2] ?? '')
            .split(',')[0]
            ?.trim()
            .replace(/^['"]|['"]$/g, '') ?? '';
        if (BANNED_DISPLAY.test(first))
          hit(
            file,
            text,
            region.start + m.index,
            'banned-font',
            `${first} is a banned primary face`,
          );
      }
      for (const rule of region.text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const selector = (rule[1] ?? '').trim();
        const body = rule[2] ?? '';
        const base = region.start + (rule.index ?? 0);
        if (/btn|button/i.test(selector)) {
          for (const r of body.matchAll(/border-radius\s*:\s*([\d.]+)(px|rem)?/g)) {
            const px = r[2] === 'rem' ? Number(r[1]) * 16 : Number(r[1]);
            if (px >= 24)
              hit(
                file,
                text,
                base,
                'button-radius',
                `Button radius ${r[1]}${r[2] ?? ''} is too round`,
              );
          }
          if (/border-radius\s*:\s*var\(--radius-round\)/.test(body))
            hit(file, text, base, 'button-radius', 'Buttons never use --radius-round');
        }
        for (const d of body.matchAll(
          /(?:^|[;\s])((?:margin|padding)(?:-[a-z]+)*|gap|row-gap|column-gap)\s*:\s*([^;]+)/g,
        )) {
          const value = (d[2] ?? '').replace(/var\([^)]*\)/g, '').replace(/calc\([^)]*\)/g, '');
          for (const n of value.matchAll(/(-?[\d.]+)(px|rem)\b/g)) {
            const num = Math.abs(Number(n[1]));
            if (num === 0) continue;
            const ok =
              n[2] === 'px'
                ? num === 1 || num === 1.5 || SPACING_PX.has(num)
                : SPACING_REM.has(num);
            if (!ok) hit(file, text, base, 'spacing', `Off-scale spacing ${n[0]} in ${d[1]}`);
          }
        }
      }
    }
  }
}

if (hits.length) {
  hits.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  for (const h of hits) console.log(`${h.file}:${h.line}  [${h.rule}]  ${h.message}`);
  console.log(`\n${hits.length} slop-scan hit(s).`);
  process.exit(1);
}
console.log('slop-scan: clean.');
