#!/usr/bin/env node
// Checks a CSV of customers against Launify and writes a new CSV with launify_* columns.
// Node 18+, no dependencies. The input file is never modified.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const USAGE = `Usage: clean.mjs <input.csv> [columns] [options]

Columns (names from the CSV header):
  --street, --house-number, --city, --zip, --country-column, --email, --phone, --company-id

Options:
  --default-country CZ   used when the country column is empty or missing
  --out cleaned.csv      default: <input>.launify.csv
  --limit 20             process only the first rows
  --concurrency 4        parallel requests, 1 to 8
  --dry-run              only count the requests

Environment: LAUNIFY_API_KEY, LAUNIFY_DOMAIN (a domain allowed for the key)`;

// --- CSV -------------------------------------------------------------------

export function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const firstLine = text.split(/\r?\n/, 1)[0];
  const delimiter = [',', ';', '\t'].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"' && field === '') quoted = true;
    else if (c === delimiter) { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += c;
  }
  if (field !== '' || row.length) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  return { delimiter, rows: rows.filter((r) => r.length > 1 || r[0] !== '') };
}

export function toCsv(rows, delimiter) {
  const cell = (value) => {
    const text = String(value ?? '');
    return /["\r\n]/.test(text) || text.includes(delimiter) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return '﻿' + rows.map((r) => r.map(cell).join(delimiter)).join('\r\n') + '\r\n';
}

// --- Comparing addresses ---------------------------------------------------

export const normalize = (text) => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/ł/g, 'l').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const compact = (text) => normalize(text).replaceAll(' ', '');

/** Splits "Národní 223/2" into the name and its numbers. */
export function splitStreet(text) {
  const match = String(text ?? '').trim().match(/^(.*?)[\s,]+(\d+\s?[a-zA-Z]?(?:\s?[/-]\s?\d+\s?[a-zA-Z]?)*)$/);
  return match
    ? { name: normalize(match[1]), numbers: match[2].split(/[/-]/).map(compact) }
    : { name: normalize(text), numbers: [] };
}

function distance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

/** Returns verified, corrected or review for one candidate. */
export function compareAddress(input, candidate) {
  const typed = splitStreet(input.street);
  const found = splitStreet(candidate.street);
  const numbers = [candidate.details?.housenumber, candidate.details?.orientationnumber, ...found.numbers].map(compact).filter(Boolean);
  if (!typed.numbers.length || !typed.numbers.every((n) => numbers.includes(n))) return 'review';

  const foundName = normalize(candidate.details?.street) || found.name;
  const sameStreet = typed.name === foundName || typed.name === found.name;
  const typo = !sameStreet && typed.name.length > 5 && distance(typed.name, foundName) <= 2;
  if (!sameStreet && !typo) return 'review';

  const samePostcode = Boolean(input.zip) && compact(input.zip) === compact(candidate.postcode);
  const cities = [candidate.city, candidate.details?.city, candidate.details?.municipality, candidate.details?.district].map(normalize).filter(Boolean);
  const city = normalize(input.city);
  const sameCity = Boolean(city) && cities.some((c) => c === city || c.startsWith(`${city} `) || city.startsWith(`${c} `));

  if (sameStreet && samePostcode && (sameCity || !city)) return 'verified';
  // The same street name exists in many towns, so the city or postcode has to agree
  return samePostcode || sameCity ? 'corrected' : 'review';
}

export function bestAddress(input, candidates) {
  const order = ['verified', 'corrected', 'review'];
  return candidates
    .map((candidate) => ({ candidate, status: compareAddress(input, candidate) }))
    .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))[0] ?? null;
}

export function emailStatus(data) {
  if (data.suggestion?.full) return 'typo';
  if (!data.valid) return 'invalid';
  return data.checks?.mailboxExists === true ? 'valid' : 'uncertain';
}

// --- API -------------------------------------------------------------------

class AccessError extends Error {}
const cache = new Map();

async function request(url, params) {
  const target = new URL(url);
  for (const [name, value] of Object.entries(params)) if (value) target.searchParams.set(name, value);
  target.searchParams.set('apiKey', process.env.LAUNIFY_API_KEY);
  const domain = process.env.LAUNIFY_DOMAIN.replace(/^https?:\/\//, '').replace(/\/.*$/, '');

  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(target, { headers: { Referer: `https://${domain}` }, signal: AbortSignal.timeout(15000) });
      if (res.status === 403) throw new AccessError();
      if (res.status === 404 || res.status === 400) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      if (error instanceof AccessError || attempt === 3) throw error;
      await new Promise((done) => setTimeout(done, attempt * 1000));
    }
  }
}

function cached(job) {
  if (!cache.has(job.key)) cache.set(job.key, request(job.url, job.params));
  return cache.get(job.key);
}

const job = (url, params) => ({ key: url + JSON.stringify(params), url, params });

// --- Rows ------------------------------------------------------------------

const COLUMNS = {
  address: ['launify_address_status', 'launify_street', 'launify_city', 'launify_zip', 'launify_country'],
  email: ['launify_email_status', 'launify_email_suggestion'],
  phone: ['launify_phone_status', 'launify_phone', 'launify_phone_type'],
  company: ['launify_company_status', 'launify_company_name', 'launify_vat_number', 'launify_vat_payer'],
};

/** Describes the requests one row needs, so a dry run can count them. */
export function plan(row) {
  const jobs = {};
  if (row.street && (row.city || row.zip) && row.country) {
    jobs.address = job('https://addresses.service.launify.com/address_whisper', { s: [row.street, row.city].filter(Boolean).join(', '), country: row.country });
  }
  if (row.email) jobs.email = job('https://emails.service.launify.com/api/validate/email', { email: row.email });
  if (row.phone) jobs.phone = job('https://telephones.service.launify.com/api/validate/phone', { phone: row.phone, country: row.country });
  const id = row.companyId.replace(/[\s-]/g, '');
  if (/^\d+$/.test(id) && row.country) {
    const padded = ['CZ', 'SK'].includes(row.country) ? id.padStart(8, '0') : id;
    jobs.company = job('https://companies.service.launify.com/autocomplete', { identificationNumber: padded, country: row.country });
  }
  return jobs;
}

const evaluate = {
  address(row, data) {
    const best = bestAddress(row, (data ?? []).filter((a) => a.country?.toUpperCase() === row.country));
    return best ? [best.status, best.candidate.street, best.candidate.city, best.candidate.postcode, best.candidate.country] : ['not_found'];
  },
  email(row, data) {
    return data?.data ? [emailStatus(data.data), data.data.suggestion?.full] : ['invalid'];
  },
  phone(row, data) {
    return data?.data?.valid ? ['valid', data.data.internationalPlain, data.data.type] : ['invalid'];
  },
  company(row, data) {
    const company = data?.[0];
    return company ? ['found', company.companyName, company.vatNumber, company.vatPayer ? 'yes' : 'no'] : ['not_found'];
  },
};

async function main() {
  let parsed;
  try {
    const text = ['street', 'house-number', 'city', 'zip', 'country-column', 'email', 'phone', 'company-id', 'default-country', 'out', 'limit', 'concurrency'];
    parsed = parseArgs({ allowPositionals: true, options: { ...Object.fromEntries(text.map((o) => [o, { type: 'string' }])), 'dry-run': { type: 'boolean' } } });
  } catch (error) {
    throw new Error(`${error.message}\n\n${USAGE}`);
  }
  const { values: o, positionals: [input] } = parsed;
  if (!input) throw new Error(USAGE);

  const out = o.out ?? `${input.replace(/\.csv$/i, '')}.launify.csv`;
  if (resolve(out) === resolve(input)) throw new Error('--out must differ from the input file.');
  if (!o['dry-run'] && existsSync(out)) throw new Error(`${out} already exists. Choose another --out.`);

  const { delimiter, rows: [header, ...all] } = parseCsv(readFileSync(input, 'utf8'));
  if (!header) throw new Error('The file is empty.');
  const limit = o.limit === undefined ? all.length : Number(o.limit);
  if (!Number.isInteger(limit) || limit < 1) throw new Error('--limit must be a positive whole number.');
  const rows = all.slice(0, limit);

  const index = (option) => {
    if (o[option] === undefined) return -1;
    const at = header.findIndex((h) => h.trim().toLowerCase() === o[option].trim().toLowerCase());
    if (at < 0) throw new Error(`Column "${o[option]}" is not in the header: ${header.join(', ')}`);
    return at;
  };
  const at = Object.fromEntries(['street', 'house-number', 'city', 'zip', 'country-column', 'email', 'phone', 'company-id'].map((c) => [c, index(c)]));
  if (Object.values(at).every((i) => i < 0)) throw new Error(`Name at least one column.\n\n${USAGE}`);

  const unknownCountries = new Set();
  const people = rows.map((r) => {
    const value = (column) => (at[column] < 0 ? '' : (r[at[column]] ?? '').trim());
    let country = (value('country-column') || o['default-country'] || '').toUpperCase();
    if (country === 'UK') country = 'GB';
    if (country && !/^[A-Z]{2}$/.test(country)) { unknownCountries.add(country); country = ''; }
    return {
      street: [value('street'), value('house-number')].filter(Boolean).join(' '),
      city: value('city'), zip: value('zip'), country,
      email: value('email'), phone: value('phone'), companyId: value('company-id'),
    };
  });
  if (unknownCountries.size) console.error(`Not two-letter country codes, address and company checks are skipped there: ${[...unknownCountries].slice(0, 10).join(', ')}`);

  const jobs = people.map(plan);
  const unique = { address: new Set(), email: new Set(), phone: new Set(), company: new Set() };
  for (const rowJobs of jobs) for (const [kind, j] of Object.entries(rowJobs)) unique[kind].add(j.key);
  console.error(`${rows.length} rows, requests needed: address ${unique.address.size} (about ${Math.ceil(unique.address.size / 15)} billed addresses), e-mail ${unique.email.size}, phone ${unique.phone.size}, company ${unique.company.size}`);
  if (o['dry-run']) return;
  if (!process.env.LAUNIFY_API_KEY || !process.env.LAUNIFY_DOMAIN) throw new Error('Set LAUNIFY_API_KEY and LAUNIFY_DOMAIN first.');

  const kinds = Object.keys(COLUMNS).filter((kind) => unique[kind].size);
  const results = new Array(rows.length);
  const counts = {};
  let next = 0;
  let stopped = false;
  const worker = async () => {
    while (next < rows.length && !stopped) {
      const i = next++;
      const cells = [];
      for (const kind of kinds) {
        let values = [''];
        if (jobs[i][kind]) {
          try {
            values = evaluate[kind](people[i], await cached(jobs[i][kind]));
          } catch (error) {
            if (error instanceof AccessError) { stopped = true; throw error; }
            values = ['error'];
          }
          const name = `${kind} ${values[0]}`;
          counts[name] = (counts[name] ?? 0) + 1;
        }
        cells.push(...COLUMNS[kind].map((_, n) => values[n] ?? ''));
      }
      results[i] = cells;
    }
  };
  const concurrency = Math.min(8, Math.max(1, Number(o.concurrency) || 4));
  await Promise.all(Array.from({ length: concurrency }, worker));

  const table = rows.map((r, i) => [...header.map((_, n) => r[n] ?? ''), ...results[i]]);
  writeFileSync(out, toCsv([[...header, ...kinds.flatMap((k) => COLUMNS[k])], ...table], delimiter), { flag: 'wx' });
  for (const [name, count] of Object.entries(counts).sort()) console.error(`  ${name}: ${count}`);
  console.error(`Written to ${out}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error instanceof AccessError
      ? '403: the API key does not match LAUNIFY_DOMAIN, or the project has no active trial or plan. Nothing was written.'
      : error.message);
    process.exit(1);
  });
}
