---
name: launify-n8n
description: Use Launify in n8n workflows with the community node @launify/n8n-nodes-launify to search addresses, look up companies and validate e-mails and phone numbers. Use when building or fixing an n8n automation that checks orders, leads, CRM contacts or form submissions with Launify.
---

# Launify in n8n

## Install

Self-hosted n8n: **Settings → Community nodes → Install** → `@launify/n8n-nodes-launify`. Use version 0.1.8 or newer; older ones return nothing for companies and fail on coordinates.

n8n Cloud installs only nodes verified by n8n. If Launify is not offered there, use the HTTP Request node as shown below.

## Credentials

Create a **Launify API** credential:

- **API Key** from the Launify administration → Integration,
- **Referer Domain**: a domain allowed for that key, such as `example.com`.

n8n tests both on save. *Forbidden* means they do not belong together.

## Operations

| Resource | Operation | Input | Output |
| --- | --- | --- | --- |
| Address | Search | text, country | one item per suggestion |
| Address | Search by Coordinates | latitude, longitude, country | one item per address, nearest first |
| Company | Search | name, registration number or VAT number, country | one item per company |
| Email | Validate | e-mail | one item with `success` and `data` |
| Phone | Validate | number, country | one item with `success` and `data` |

## What usually goes wrong

- **One order becomes ten items.** Address and company searches return several suggestions. Add a *Limit* node (1 item) or compare them before you continue, otherwise later nodes run ten times.
- **The workflow silently stops.** Nothing found means no items. Turn on **Settings → Always Output Data** on the Launify node and handle the empty case with an *If* node.
- **Invalid contacts pass through.** They are not errors. Branch on `{{ $json.data.valid }}`.
- **Original order data is gone.** The node outputs only the Launify answer. Refer back with `{{ $('New order').item.json.body.orderId }}` or use *Merge*.
- **The whole run fails on one bad row.** Set **On Error → Continue** on the Launify node for bulk runs.

## Example: check new orders

1. **Webhook** receives the order. Its data is under `$json.body`.
2. **Launify** → Address → Search: text `{{ $json.body.street }}, {{ $json.body.city }}`, country `{{ $json.body.country }}`, *Always Output Data* on and *On Error* set to continue.
3. **Code** compares street, house number and postcode with all suggestions and returns one item with `status`: `match`, `different`, `not_found` or `not_checked`.
4. **If** `status` is `match`: continue to shipping. Otherwise send the order to a person in Slack or by e-mail with both versions.

Let a person confirm changes. Do not rewrite the customer's address automatically.

A ready workflow is in [order-address-check.json](order-address-check.json). Import it, select the credential in *Search address* and replace the two last steps.

## Without the community node

**HTTP Request** node, method GET:

- URL: `https://addresses.service.launify.com/address_whisper`
- Query: `s`, `country`, `apiKey`
- Header: `Referer` = `https://example.com`

Keep the key in an n8n credential (*Query Auth*, name `apiKey`), not in the node. Other endpoints are in the **launify-api** skill.
