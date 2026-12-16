# Address from a location

**Situation:** a courier, technician or customer shares a position and you need a postal address.

**Say:** "Turn the GPS position in our app into an address."

**Skill:** launify-api

```js
export async function nearbyAddresses(lat, lon, country) {
  const url = new URL('https://addresses.service.launify.com/address_whisper/geocode');
  url.search = new URLSearchParams({ lat, lon, country, apiKey: process.env.LAUNIFY_API_KEY });
  const res = await fetch(url, {
    headers: { Referer: `https://${process.env.LAUNIFY_DOMAIN}` },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return [];
  return (await res.json()).filter((a) => a.distance <= 150); // metres
}
```

From the terminal:

```bash
node skills/launify-api/scripts/launify.mjs nearby 50.08125 14.41346 --country CZ
```

## Keep in mind

- Offer the nearest few and let the person choose. GPS in a city is easily one building off.
- The country is required. Near a border, ask for it.
- Ask for location permission only when the person taps "Use my location".
- On a website, **Project Settings → Location-based autocomplete** does this without code.
