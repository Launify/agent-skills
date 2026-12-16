#!/usr/bin/env node
// Checks skill frontmatter, relative links, JSON files and accidentally committed keys.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname ?? '.', '..');
const errors = [];
const walk = (dir) => readdirSync(dir).filter((f) => f !== '.git' && f !== 'node_modules')
  .flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
const files = walk(root);

for (const name of readdirSync(join(root, 'skills'))) {
  const file = join(root, 'skills', name, 'SKILL.md');
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const front = text.match(/^---\nname: (.+)\ndescription: (.+)\n---\n/);
  if (!front) { errors.push(`${name}: missing or malformed frontmatter`); continue; }
  if (front[1] !== name) errors.push(`${name}: name does not match the folder`);
  if (front[2].length > 1024) errors.push(`${name}: description is longer than 1024 characters`);
  if (/: /.test(front[2])) errors.push(`${name}: ": " in the description breaks YAML`);
  if (text.split('\n').length > 500) errors.push(`${name}: longer than 500 lines, move details to references/`);
}

for (const file of files) {
  const name = relative(root, file);
  const text = readFileSync(file, 'utf8');
  if (file.endsWith('.json')) {
    try { JSON.parse(text); } catch (error) { errors.push(`${name}: ${error.message}`); }
  }
  if (file.endsWith('.md')) {
    for (const [, link] of text.matchAll(/\]\((?!https?:|mailto:|#)([^)#]+)(?:#[^)]*)?\)/g)) {
      const target = resolve(dirname(file), link);
      if (!existsSync(target)) errors.push(`${name}: broken link ${link}`);
      const parts = name.split(sep);
      if (parts[0] === 'skills' && !target.startsWith(join(root, 'skills', parts[1]) + sep)) errors.push(`${name}: ${link} leaves the skill folder`);
    }
  }
  if (basename(file) !== 'validate.mjs' && /(apiKey=|LAUNIFY_API_KEY=|new Launify\(["'])(?!YOUR_API_KEY)[A-Za-z0-9_-]{16,}/.test(text)) {
    errors.push(`${name}: looks like a real API key`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('All checks passed.');
