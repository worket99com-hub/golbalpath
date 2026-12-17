#!/usr/bin/env node
// Lists every fact whose checked_on is more than 90 days old. Never fails the build.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { daysSince } from '../src/lib/freshness.ts';

const MAX_DAYS = 90;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function load(file) {
  const text = readFileSync(file, 'utf8');
  if (file.endsWith('.json')) return JSON.parse(text);
  if (file.endsWith('.yaml') || file.endsWith('.yml')) return parse(text);
  if (file.endsWith('.md')) {
    const m = text.match(/^---\n([\s\S]*?)\n---/);
    return m ? parse(m[1]) : null;
  }
  return null;
}

function collect(node, path, out) {
  if (Array.isArray(node)) node.forEach((n, i) => collect(n, [...path, String(i)], out));
  else if (node && typeof node === 'object') {
    if (typeof node.checked_on === 'string') out.push({ field: path.length ? path.join('.') : '(page)', checked_on: node.checked_on });
    for (const [k, v] of Object.entries(node)) if (k !== 'checked_on') collect(v, [...path, k], out);
  }
}

export function findStale(srcDir, today = new Date(), maxDays = MAX_DAYS) {
  const rows = [];
  for (const file of walk(srcDir).sort()) {
    const data = load(file);
    if (!data) continue;
    const facts = [];
    collect(data, [], facts);
    for (const f of facts) {
      const days = daysSince(f.checked_on, today);
      if (days > maxDays) rows.push({ file: relative(srcDir, file).split('\\').join('/'), field: f.field, checked_on: f.checked_on, days });
    }
  }
  return rows;
}

export function formatReport(rows) {
  if (rows.length === 0) return 'No facts older than 90 days.';
  return rows.map((r) => `${r.file} — ${r.field} — ${r.checked_on} — ${r.days} days`).join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const src = join(fileURLToPath(new URL('..', import.meta.url)), 'src');
  console.log(formatReport(findStale(src)));
}
