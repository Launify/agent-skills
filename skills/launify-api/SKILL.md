---
name: launify-api
description: Call the Launify HTTP API directly to search and structure addresses, reverse geocode coordinates, look up companies in official registers, and validate e-mails and phone numbers. Use when building a backend, mobile app, custom autocomplete UI, CRM enrichment or AI agent tool with Launify, or when an agent needs to verify a European address, company ID, VAT number, e-mail or phone number.
---

# Launify API

Plain `GET` requests that return JSON. For a normal web checkout use **launify-checkout** instead, because the script already does the work.

## Authentication

Every request needs both:

- `apiKey` in the query string,
- a `Referer` header with a domain allowed for that key. Browsers send it themselves. **Server code must set it**, otherwise the answer is `403`.

```bash
export LAUNIFY_API_KEY=...        # set by the user, never commit it
export LAUNIFY_DOMAIN=example.com # one of the key's allowed domains
```

No key yet? Use **launify-start**.

## Endpoints

| Task | URL | Parameters |
| --- | --- | --- |
| Search addresses | `https://addresses.service.launify.com/address_whisper` | `s`, `country`, optional `lat` + `lon` |
| Suggest one field | `https://addresses.service.launify.com/address_whisper/structured` | `searchType`, `country`, `street`, `city`, `zip`, ... |
| Nearest addresses | `https://addresses.service.launify.com/address_whisper/geocode` | `lat`, `lon`, `country` |
| Find a company | `https://companies.service.launify.com/autocomplete` | one of `companyName`, `identificationNumber`, `vatNumber`, plus `country` |
| Validate an e-mail | `https://emails.service.launify.com/api/validate/email` | `email`, optional `country` |
| Validate a phone | `https://telephones.service.launify.com/api/validate/phone` | `phone`, `country` |

Parameters, full responses and edge cases:
[addresses](references/addresses.md) · [companies](references/companies.md) · [contacts](references/contacts.md)

## Quick use from an agent

[scripts/launify.mjs](scripts/launify.mjs) needs only Node 18+. It reads the two environment variables and prints JSON.

```bash
node scripts/launify.mjs check
node scripts/launify.mjs address "Národní 223, Praha" --country CZ
node scripts/launify.mjs nearby 50.08125 14.41346 --country CZ
node scripts/launify.mjs company --id 27082440 --country CZ
node scripts/launify.mjs email test@gmial.com
node scripts/launify.mjs phone "777 123 456" --country CZ
```

Every call counts toward the user's plan. Look up what the task needs, and for a whole list use **launify-data-cleanup**.

## Rules that prevent wrong results

1. **Always send `country` for addresses**, as an uppercase ISO 3166-1 alpha-2 code. Without it the address service answers `500`.
2. **Check that the returned `country` is the one you asked for.** An unsupported or mistyped code can return addresses from another country instead of an error. `UK` is such a code, use `GB`.
3. **Suggestions are candidates, not proof.** The first result is the best guess. Compare street, number and postcode before you overwrite anyone's data.
4. **An empty array is a normal answer**, not a failure.
5. **Read `success` and `data.valid`, not the HTTP status.** An invalid e-mail or phone comes back as `200` with `"success": false`.
6. **Treat `null` as unknown.** `mailboxExists: null` does not mean the mailbox is missing.

## Errors

| Status | Meaning | Do |
| --- | --- | --- |
| `200` + `[]` | Nothing found | Loosen the query or accept it |
| `400` | Missing or malformed parameter | Fix the request, do not retry |
| `403` | Key and domain do not match, or the trial ended | Stop and tell the user; see **launify-troubleshoot** |
| `404` from companies | No company data for that country | Do not retry |
| `500` from addresses | Usually a missing `country` or `s` | Check parameters, then retry once or twice |

Use a timeout of about 5 seconds for interactive fields. If Launify does not answer, let the person continue by hand.

## Building your own autocomplete

- Wait 150–250 ms after the last keystroke and start at two characters.
- Cancel the previous request with `AbortController`, so an old answer cannot replace a newer one.
- Show `label`; store `street`, `city`, `postcode`, `country` and `details`.
- Support arrow keys, Enter and Escape, and keep manual entry possible.

```js
let controller;

async function suggest(text, country) {
  controller?.abort();
  if (text.trim().length < 2) return [];
  controller = new AbortController();

  const url = new URL("https://addresses.service.launify.com/address_whisper");
  url.search = new URLSearchParams({ s: text, country, apiKey: LAUNIFY_API_KEY });

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    return (await res.json()).filter((a) => a.country === country);
  } catch {
    return []; // aborted or offline: the customer can type the address
  }
}
```

## Server-side example

```python
import os, requests

def find_address(text, country):
    res = requests.get(
        "https://addresses.service.launify.com/address_whisper",
        params={"s": text, "country": country, "apiKey": os.environ["LAUNIFY_API_KEY"]},
        headers={"Referer": f"https://{os.environ['LAUNIFY_DOMAIN']}"},
        timeout=5,
    )
    res.raise_for_status()
    return [a for a in res.json() if a["country"] == country]
```

## Privacy

Addresses, e-mails and phone numbers are personal data. Send only the fields you need, do not write them to logs, and do not paste customer lists into the conversation.
