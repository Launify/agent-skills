# Order check before shipping

**Situation:** wrong addresses are discovered by the courier, when it is expensive.

**Say:** "Check the address of every new order and alert us when it looks wrong."

**Skills:** launify-n8n, or launify-api for your own backend

## With n8n

Import [order-address-check.json](../skills/launify-n8n/order-address-check.json):

1. A webhook receives the order.
2. Launify looks the address up.
3. Street, house number and postcode are compared.
4. A matching order continues, any other goes to a person.

Test it with:

```bash
curl -X POST 'https://YOUR_N8N/webhook-test/order-address-check' \
  -H 'Content-Type: application/json' \
  -d '{"orderId":"1001","street":"Národní 223/2","city":"Praha","postcode":"110 00","country":"CZ"}'
```

## Keep in mind

- Flag, do not cancel. New buildings may be missing.
- Do not change the address yourself. Send the customer both versions and let them confirm.
- If Launify is unavailable, let the order through and check it later.
