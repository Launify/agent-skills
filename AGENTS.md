# Launify: instructions for AI agents

Launify autocompletes addresses and company details and validates e-mails and phone numbers. Read the file that fits the task before you write code.

| Task | Read |
| --- | --- |
| No account or API key yet | `skills/launify-start/SKILL.md` |
| Checkout, web form, shop platform, React, Vue | `skills/launify-checkout/SKILL.md` |
| Backend, mobile app, custom UI, single lookup | `skills/launify-api/SKILL.md` |
| CSV or CRM export to check | `skills/launify-data-cleanup/SKILL.md` |
| n8n workflow | `skills/launify-n8n/SKILL.md` |
| Something does not work | `skills/launify-troubleshoot/SKILL.md` |
| Price, limits, plan | `skills/launify-plans/SKILL.md` |

## Always

- The API key works only with an allowed domain. Server code must send `Referer: https://<allowed domain>`.
- Send `country` as a two-letter uppercase code. The United Kingdom is `GB`.
- `200` with `[]` means nothing was found. An invalid e-mail or phone is also `200`; read `success` and `data.valid`.
- A checkout must work without Launify. Never block an order because a lookup failed or returned nothing.
- Suggest corrections to a person. Do not overwrite customer data silently.

## Never

- Create an account, accept terms, solve a CAPTCHA or pay for the user.
- Commit or print an API key.
- Put personal data into logs or the conversation when a masked example is enough.
- Run a bulk job before telling the user how many requests it needs.

## Working on this repository

- Run `node --test` and `node scripts/validate.mjs`.
- Every skill folder must work on its own, because users copy them one by one. Refer to another skill by name, not by path.
- Check API claims against the live service before you write them down.
