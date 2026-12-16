# Support agent that verifies addresses

**Situation:** customers write to your chatbot to change a delivery address, and the bot saves whatever they type.

**Say:** "Give our support agent a tool that verifies addresses with Launify."

**Skill:** launify-api

## Tool definition for Claude

```js
const tools = [{
  name: 'find_address',
  description: 'Find real postal addresses that match what the customer wrote. Returns up to 5 candidates. Use it before saving any delivery address. An empty list means the address was not found, not that it is wrong.',
  input_schema: {
    type: 'object',
    properties: {
      text: { type: 'string', description: 'Street with number and city, e.g. "Národní 223, Praha"' },
      country: { type: 'string', description: 'ISO 3166-1 alpha-2, e.g. CZ. United Kingdom is GB.' },
    },
    required: ['text', 'country'],
  },
}];

async function findAddress({ text, country }) {
  const url = new URL('https://addresses.service.launify.com/address_whisper');
  url.search = new URLSearchParams({ s: text, country, apiKey: process.env.LAUNIFY_API_KEY });
  const res = await fetch(url, {
    headers: { Referer: `https://${process.env.LAUNIFY_DOMAIN}` },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return { error: 'Address check is unavailable. Continue without it.' };
  const found = (await res.json()).filter((a) => a.country === country);
  return found.slice(0, 5).map(({ street, city, postcode }) => ({ street, city, postcode }));
}
```

Keep the key in the tool's code. The model never needs to see it.

## Instructions for the bot

```text
Before saving a delivery address, call find_address.
- One clear match: read it back and ask the customer to confirm.
- Several matches: offer at most three.
- No match: ask once about the street and number. If the customer insists, save it as written and mark it for a person.
Never change an address without the customer's confirmation.
```

## Conversation

> **Customer:** Please send it to narodni 223 prague instead
> **Bot:** Do you mean Národní 223/2, 110 00 Praha - Nové Město?
> **Customer:** Yes
