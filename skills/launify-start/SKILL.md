---
name: launify-start
description: Set up Launify from zero - create an account, a project and an API key, allow the right domains, and pick how to integrate. Use when someone wants to start with Launify, sign up, get or find an API key, begin the free trial, or asks "how do I add address autocomplete to my shop" and has no Launify account yet.
---

# Start with Launify

Launify autocompletes addresses and company details and validates e-mails and phone numbers, mainly in e-commerce checkouts. This skill takes the user from no account to a working API key.

## Who does what

The account holder does these steps in the browser. Guide them, then take over once the key exists.

- **Do not create the account for them.** Signing up means accepting the terms, choosing a password and passing a bot check. All three belong to the person.
- Never ask for their password, and never ask them to paste a card number into the chat.
- The API key belongs in an environment variable or their platform's settings, not in a commit.

## 1. Choose the path first

Ask which platform the site runs on, because it decides whether a manual account is needed at all.

| Platform | What to do | Manual account and key? |
| --- | --- | --- |
| Shoptet | Install the Launify add-on from Shoptet Add-ons | No, the add-on creates the account |
| Upgates | Activate "Launify – Address Autocomplete" in Add-ons | No |
| Shopify | Install "Launify – Address autocomplete" from the App Store. Checkout features need **Shopify Plus** | No |
| Shoper, PrestaShop, WordPress / WooCommerce | Account, key, then plugin or script | Yes |
| Own site, other platform, Google Tag Manager | Account, key, then script | Yes |
| Backend, n8n, scripts, data cleanup | Account, key, then API | Yes |

Installing the add-on first avoids ending up with two accounts for one shop.

## 2. Create the account

1. Open https://app.launify.com/register
2. Sign up with name, e-mail and password, or with Google.
3. The user lands on the list of projects.

No payment card is needed. Every new project gets a **14-day free trial**. On Upgates the trial is 100 address suggestions instead.

## 3. Create a project

1. Click **Create new project** and enter a name.
2. Pick the **mapping preset** for the platform. It pre-fills which form fields Launify should use. Choose the default for a custom site.

One project is one billing unit with its own plan. Several domains or language versions of the same shop belong in **one** project, because a plan covers unlimited domains. Separate clients belong in separate projects.

## 4. Create the API key

1. In the project open **Integration** and click **Create a key**.
2. Name it, for example `production-checkout`.
3. Add **every domain** the key will be used from, confirming each with Enter.

Domain rules that save a support ticket later:

- Enter the bare host: `example.com`. Leave out `https://`, paths and `www.`, which is ignored when matching.
- Add each subdomain as its own exact entry, such as `checkout.example.com` and `staging.example.com`.
- Add `localhost` for local development.
- For server-side use, add the domain you will send in the `Referer` header.

The key works **only together with an allowed domain**. A correct key from another domain gets `403`.

## 5. Verify before building anything

```bash
export LAUNIFY_API_KEY=...        # the user sets this themselves
export LAUNIFY_DOMAIN=example.com # one of the allowed domains

curl -G 'https://addresses.service.launify.com/address_whisper' \
  -H "Referer: https://$LAUNIFY_DOMAIN" \
  --data-urlencode "apiKey=$LAUNIFY_API_KEY" \
  --data-urlencode 's=Národní 223' \
  --data-urlencode 'country=CZ'
```

- A JSON array with addresses: done.
- `403`: the key and domain do not match. Check the allowed domains for typos. A new key can take a few minutes to become active, so retry before changing anything.

## 6. Continue with the right skill

- Checkout or web form: **launify-checkout**
- Backend, mobile app or custom UI: **launify-api**
- Cleaning an existing customer list: **launify-data-cleanup**
- n8n workflow: **launify-n8n**
- Which plan to choose: **launify-plans**
- Something does not work: **launify-troubleshoot**

## After the trial

When the trial ends without a chosen plan, suggestions stop but the shop and its checkout keep working. The user picks a plan in the app under **Billing**. Say this early if the project goes live near the end of the trial.
