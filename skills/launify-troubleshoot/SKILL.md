---
name: launify-troubleshoot
description: Diagnose a Launify integration that does not work - no suggestions, 403 errors, wrong country, empty fields after selecting an address, values missing in the submitted order, or validation marks not showing. Use whenever Launify is installed but misbehaves in a checkout, form, API call or n8n workflow.
---

# Launify does not work

Find the cause before changing code. Most problems are the domain, the field mapping or the country.

## 1. Ask Launify itself

In the browser console on the affected page, with the key from the page source:

```js
fetch("https://app.launify.com/api/v1/config?key=YOUR_API_KEY")
  .then((r) => r.json())
  .then((c) => console.log(c.projectConfig.isPluginEnabled, c.projectConfig.disabledReason, c.mappingGroups));
```

When `isPluginEnabled` is `false`, the script switches itself off **without any message**. `disabledReason` says why:

| Reason | Fix |
| --- | --- |
| `DOMAIN_NOT_ALLOWED` | Add this exact host to the key in **Integration**. List subdomains one by one |
| `NO_ALLOWED_DOMAINS` | The key has no domain yet |
| `INVALID_ORIGIN` | The page was opened from disk or inside a sandbox. Serve it over http(s) |
| `TRIAL_EXPIRED` | Choose a plan under **Billing** |
| `PROJECT_INACTIVE` | Activate the project in the list of projects |
| `SUBSCRIPTION_PAUSED` | Shopify billing needs attention |
| `ADDON_NOT_ACCEPTED` | Finish the add-on setup in Upgates |

## 2. Check that the mapped fields exist

Still in the console, on the page with the form visible:

```js
const { mappingGroups } = await (await fetch("https://app.launify.com/api/v1/config?key=YOUR_API_KEY")).json();
const find = { id: (n) => document.getElementById(n), name: (n) => document.querySelector(`[name="${n}"]`),
  class: (n) => document.querySelector("." + n), "data-attr": (n) => document.querySelector(`[data-launify-${n}]`) };
for (const [id, g] of Object.entries(mappingGroups))
  for (const dir of ["inputs", "outputs"])
    for (const f of g[dir] ?? [])
      console.log(find[f.element_type]?.(f.element_name) ? "ok     " : "MISSING", id, dir, f.type, f.element_type, f.element_name);
```

Every `MISSING` line is a wrong name in the mapping or a field that renders later.

## 3. Match the symptom

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Nothing happens, `launify.min.js` not in the Network tab | Script missing, GTM not submitted, blocked by consent or CSP | Load it, publish the container, allow the domains |
| Script loads, no suggestions | Step 1 or 2 | Domain or mapping |
| Works on production, not on staging or localhost | That host is not allowed | Add it to the key |
| Suggestions from a wrong country | Country not updated | Call `updateCountry()` when the select changes. Use `GB`, not `UK` |
| Fields appear later and get no suggestions | They were not there at `init()` | Call `init()` again after they render |
| Screen shows the address, the order is empty | React or similar ignores outside changes | Set state in the callback, see **launify-checkout** |
| City or postcode stays empty | Output not mapped, in another group, or field is `readonly` / `disabled` | Fix the mapping or unlock the field |
| House number in the wrong place | The shop has a separate number field | Output `details_street` and `details_house_orientation_number` |
| No green or red marks | Highlighting is off | **Project Settings → Validation highlighting** |
| Company search is silent | Country without company data | Only CZ, SK, FR, EE, LV, FI, NO, SI |
| Browser autofill covers the list | Browser autofill is allowed on that field | Turn it off in the field's mapping options |
| A real address is missing | New building or limited data in that country | Allow manual entry and report it to Launify |

## 4. API calls

```bash
curl -i -G 'https://addresses.service.launify.com/address_whisper' \
  -H "Referer: https://$LAUNIFY_DOMAIN" \
  --data-urlencode "apiKey=$LAUNIFY_API_KEY" --data-urlencode 's=Praha' --data-urlencode 'country=CZ'
```

- `403 Missing API key or domain`: the key or the `Referer` header was not sent.
- `403 Unauthorized` or `Invalid API key or origin not allowed`: both were sent but do not belong together, or the trial ended.
- `500`: `country` or `s` is missing.
- Works in curl but not in the browser: the page's domain is not allowed, or a `Referrer-Policy: no-referrer` header removes it.
- New key or domain: allow a few minutes before you look further.

With the **launify-api** skill installed, `node scripts/launify.mjs check` tests all four services at once.

## 5. Contact support

info@launify.com or the chat in the administration. Send the page URL, project name, country, an example of what was typed, and the `disabledReason`. Do not send customers' personal data.
