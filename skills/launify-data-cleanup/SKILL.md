---
name: launify-data-cleanup
description: Clean, verify and standardise an existing list of customers, orders or suppliers (CSV export from a CRM, e-shop or spreadsheet) with Launify - addresses, e-mails, phone numbers and company IDs. Use for bulk address validation, deduplication preparation, fixing typos in e-mails, formatting phones to E.164, or completing company names and VAT numbers from official registers.
---

# Clean a customer list with Launify

Goal: a new file next to the original, with a suggestion and a status for each value, so a person can approve the changes. The original is never modified.

**Prerequisite:** `LAUNIFY_API_KEY` and `LAUNIFY_DOMAIN`. Otherwise use **launify-start**.

## 1. Look at the file without spreading it

It contains personal data. Read the header and a few rows to understand the format, and do not print whole lists into the conversation. Find out:

- which columns hold street, house number, city, postcode, country, e-mail, phone, company ID,
- whether the country is filled in, and in what form (`CZ`, `Czech Republic`, empty),
- whether the spreadsheet removed leading zeros from postcodes and company IDs.

## 2. Dry run

```bash
node scripts/clean.mjs customers.csv \
  --street street --city city --zip zip --country-column country \
  --email email --phone phone --company-id ico \
  --default-country CZ --dry-run
```

It makes no API calls and prints how many requests the real run needs. Duplicates are sent once.

**Tell the user this number and get a yes before running a large list.** Every request counts toward their plan. 15 address requests equal one billed address; e-mail, phone and company requests count one by one. See **launify-plans**.

## 3. Try 20 rows

```bash
node scripts/clean.mjs customers.csv ... --limit 20 --out sample.csv
```

Check the statuses with the user. If most addresses end up as `review`, a column is probably mapped wrong or the country is missing.

## 4. Full run

Remove `--limit`. The script stops at once on `403` and retries short outages. Rows it could not check get the status `error`.

## 5. Read the result

The original columns stay as they were. New columns start with `launify_`.

| Address status | Meaning | Action |
| --- | --- | --- |
| `verified` | Street, number and postcode match the registry | Safe to use the standardised form |
| `corrected` | Same street and number, but the city or postcode differ, or the street had a small typo | Approve in bulk after looking at samples |
| `review` | There is a similar address, but something important differs | A person decides |
| `not_found` | No result | Keep the original. It may be a new building |

| E-mail status | Meaning |
| --- | --- |
| `valid` | Deliverable as far as can be checked |
| `typo` | A correction is suggested in `launify_email_suggestion` |
| `invalid` | The domain or mailbox does not exist |
| `uncertain` | Cannot be confirmed. Do not delete these |

Phones get `valid` or `invalid`, the international format and the type. Companies get `found` or `not_found`, plus the official name, VAT number and whether they pay VAT.

## 6. Report

Give counts per status, a few typical examples with personal details masked, and a recommendation. Then let the user choose what goes back into their system. Import only approved rows, and back up the target first.

## Never

- Overwrite the source file or write straight into a CRM or shop database.
- Apply `review` or `typo` suggestions automatically.
- Delete customers because an e-mail is `uncertain` or an address is `not_found`.
