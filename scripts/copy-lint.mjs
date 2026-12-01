#!/usr/bin/env node
/**
 * Copy lint (BUILD_PROMPT section 5.3): banned words and phrases in visible copy.
 * Scans src/ (astro, tsx, ts, mdx, content json and md) and public/llms.txt.
 */
import { readFile, readdir } from 'node:fs/promises';
import { join, extname, relative } from 'node:path';

const EXTS = new Set(['.astro', '.tsx', '.ts', '.mdx', '.md', '.json', '.txt']);
const APOS = "['\u2019]";

const BANNED = [
  /\bseamless(?:ly)?\b/i,
  /\bcutting-edge\b/i,
  /\bbleeding-edge\b/i,
  /\bstate-of-the-art\b/i,
  /\bnext-level\b/i,
  /\brevolutioni[sz]e[sd]?\b/i,
  /\brevolutionary\b/i,
  /\bgame-chang(?:er|ing)\b/i,
  /\belevat(?:e|es|ed|ing)\b/i,
  /\bunlock(?:s|ed|ing)?\b/i,
  /\bunleash(?:es|ed|ing)?\b/i,
  /\bempower(?:s|ed|ing|ment)?\b/i,
  /\bsupercharg(?:e|es|ed|ing)\b/i,
  /\bleverag(?:e|es|ed|ing)\b/i,
  /\brobust\b/i,
  /\bsynergy\b/i,
  /\bworld-class\b/i,
  /\bbest-in-class\b/i,
  /\bcrystal-clear\b/i,
  /\btop-notch\b/i,
  /\bone-stop shop\b/i,
  /\blook no further\b/i,
  new RegExp(`\\bwe${APOS}ve got you covered\\b`, 'i'),
  new RegExp(`\\bin today${APOS}s fast-paced world\\b`, 'i'),
  /\btake it to the next level\b/i,
];

const BAD_LABELS = [
  [/>\s*Submit\s*</, 'Button text "Submit" (say what happens)'],
  [/>\s*Click here\s*</i, '"Click here" link text'],
  [/>\s*Learn more\s*</i, 'Bare "Learn more" link text'],
  [/\u00b7/, 'Middle-dot meta string'],
];

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (EXTS.has(extname(entry.name))) out.push(full);
  }
  return out;
}

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

const hits = [];
const files = [
  ...(await walk('src')),
  ...(await walk('public').then((l) => l.filter((f) => f.endsWith('llms.txt')))),
];
for (const path of files) {
  const file = relative('.', path).replaceAll('\\', '/');
  if (file.startsWith('src/pages/dev/')) continue;
  const raw = await readFile(path, 'utf8');
  const body = file.endsWith('.astro')
    ? raw.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '')
    : raw;
  for (const re of BANNED) {
    const flags = re.flags.includes('g') ? re.flags : `${re.flags}g`;
    for (const m of body.matchAll(new RegExp(re.source, flags))) {
      hits.push({
        file,
        line: lineOf(raw, raw.indexOf(m[0])),
        message: `Banned word or phrase "${m[0]}"`,
      });
    }
  }
  for (const [re, message] of BAD_LABELS) {
    const m = body.match(re);
    if (m) hits.push({ file, line: lineOf(raw, raw.indexOf(m[0])), message });
  }
  if (file.endsWith('.astro') || file.endsWith('.mdx')) {
    const solutions = (body.match(/\bsolutions\b/gi) ?? []).length;
    if (solutions > 1)
      hits.push({
        file,
        line: 1,
        message: `"solutions" appears ${solutions} times (limit 1 per page)`,
      });
    const markup = body.replace(/^---[\s\S]*?\n---/m, '');
    const bangs = [...markup.matchAll(/>[^<>{}]*[A-Za-z]!(?:\s|<|$)[^<>{}]*</g)];
    if (bangs.length > 1)
      hits.push({
        file,
        line: lineOf(raw, raw.indexOf(bangs[1][0])),
        message: 'More than one exclamation mark in visible copy',
      });
  }
}

if (hits.length) {
  for (const h of hits) console.log(`${h.file}:${h.line}  ${h.message}`);
  console.log(`\n${hits.length} copy-lint hit(s).`);
  process.exit(1);
}
console.log('copy-lint: clean.');
