#!/usr/bin/env node
// Small Launify API client for agents and shell use. Node 18+, no dependencies.
// Reads LAUNIFY_API_KEY and LAUNIFY_DOMAIN from the environment and prints JSON.

import { parseArgs } from 'node:util';

const USAGE = `Usage:
  launify.mjs check
  launify.mjs address "<text>" --country CZ [--lat 50.08 --lon 14.41]
  launify.mjs structured <city|street|zip|houseNumber|orientationNumber|fullNumber> "<text>" --country CZ [--city X] [--street X] [--zip X]
  launify.mjs nearby <lat> <lon> --country CZ
  launify.mjs company (--id 27082440 | --vat CZ27082440 | --name "Alza") [--country CZ]
  launify.mjs email <address> [--country CZ]
  launify.mjs phone "<number>" [--country CZ]

Environment: LAUNIFY_API_KEY, LAUNIFY_DOMAIN (a domain allowed for the key)`;

const ADDRESS = 'https://addresses.service.launify.com/address_whisper';
const COMPANY = 'https://companies.service.launify.com/autocomplete';
const EMAIL = 'https://emails.service.launify.com/api/validate/email';
const PHONE = 'https://telephones.service.launify.com/api/validate/phone';

function fail(message, code = 1) {
  console.error(message);
  process.exit(code);
}

async function call(url, params) {
  const target = new URL(url);
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') target.searchParams.set(name, value);
  }
  target.searchParams.set('apiKey', process.env.LAUNIFY_API_KEY);

  const domain = process.env.LAUNIFY_DOMAIN.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  const res = await fetch(target, {
    headers: { Referer: `https://${domain}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text.slice(0, 200); }
  return { status: res.status, body };
}

async function print(url, params, keep = () => true) {
  const { status, body } = await call(url, params);
  if (status === 403) fail('403: the API key does not match LAUNIFY_DOMAIN, or the project has no active trial or plan.', 2);
  if (status === 404 && url === COMPANY) fail(`404: no company data for country ${params.country}. Available: CZ, SK, FR, EE, LV, FI, NO, SI.`, 2);
  if (status >= 400) fail(`${status}: ${JSON.stringify(body)}`, 2);
  console.log(JSON.stringify(Array.isArray(body) ? body.filter(keep) : body, null, 2));
}

async function check() {
  const services = {
    addresses: [ADDRESS, { s: 'Praha', country: 'CZ' }],
    companies: [COMPANY, { identificationNumber: '27082440', country: 'CZ' }],
    emails: [EMAIL, { email: 'info@launify.com' }],
    phones: [PHONE, { phone: '777123456', country: 'CZ' }],
  };
  let ok = true;
  for (const [name, [url, params]] of Object.entries(services)) {
    let result;
    try {
      const { status } = await call(url, params);
      result = status === 200 ? 'ok' : `failed (${status})`;
    } catch (error) {
      result = `unreachable (${error.cause?.code ?? error.name})`;
    }
    if (result !== 'ok') ok = false;
    console.log(`${name}: ${result}`);
  }
  if (!ok) fail('403 means the key and LAUNIFY_DOMAIN do not match, or the project has no active trial or plan.', 2);
}

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: Object.fromEntries(['country', 'lat', 'lon', 'city', 'street', 'zip', 'id', 'vat', 'name'].map((o) => [o, { type: 'string' }])),
  });
} catch (error) {
  fail(`${error.message}\n\n${USAGE}`);
}
const { values: o, positionals: [command, ...args] } = parsed;
const country = o.country?.toUpperCase();
const sameCountry = (item) => item.country?.toUpperCase() === country;

const needsCountry = ['address', 'structured', 'nearby'].includes(command);
if (!command || (command !== 'check' && command !== 'company' && !args[0])) fail(USAGE);
if (needsCountry && !/^[A-Z]{2}$/.test(country ?? '')) fail('--country is required, e.g. --country CZ');
if (country === 'UK') fail('Use --country GB for the United Kingdom');
if (!process.env.LAUNIFY_API_KEY || !process.env.LAUNIFY_DOMAIN) fail('Set LAUNIFY_API_KEY and LAUNIFY_DOMAIN first.');

try {
  switch (command) {
    case 'check':
      await check();
      break;
    case 'address':
      await print(ADDRESS, { s: args[0], country, lat: o.lat, lon: o.lon }, sameCountry);
      break;
    case 'structured':
      if (!args[1]) fail(USAGE);
      await print(`${ADDRESS}/structured`, { city: o.city, street: o.street, zip: o.zip, searchType: args[0], [args[0]]: args[1], country }, sameCountry);
      break;
    case 'nearby':
      if (!args[1]) fail(USAGE);
      await print(`${ADDRESS}/geocode`, { lat: args[0], lon: args[1], country }, sameCountry);
      break;
    case 'company':
      if ([o.id, o.vat, o.name].filter(Boolean).length !== 1) fail('Use exactly one of --id, --vat, --name');
      await print(COMPANY, { identificationNumber: o.id?.replace(/\s/g, ''), vatNumber: o.vat?.replace(/\s/g, ''), companyName: o.name, country });
      break;
    case 'email':
      await print(EMAIL, { email: args[0], country });
      break;
    case 'phone':
      await print(PHONE, { phone: args[0], country });
      break;
    default:
      fail(USAGE);
  }
} catch (error) {
  fail(`Request failed: ${error.cause?.code ?? error.message}`, 2);
}
