# Address API

Base URL: `https://addresses.service.launify.com`. Encoding is UTF-8 and coordinates are WGS-84.

## Search: `GET /address_whisper`

| Parameter | Required | Notes |
| --- | --- | --- |
| `s` | yes | What the user typed. A street with number and city works best |
| `country` | yes | ISO code such as `CZ`. Requests without it fail with `500` |
| `lat`, `lon` | no | Ranks nearby results first |
| `apiKey` | yes | |

Returns usually up to 10 results, best first.

```json
[
  {
    "label": "Národní 223/2, Praha - Nové Město, 11000",
    "value": "Národní 223/2, Praha - Nové Město, 11000",
    "lon": 14.41346,
    "lat": 50.08125,
    "street": "Národní 223/2",
    "city": "Praha - Nové Město",
    "postcode": "11000",
    "country": "CZ",
    "details": {
      "housenumber": "223",
      "orientationnumber": "2",
      "street": "Národní",
      "city": "Praha",
      "district": "Nové Město",
      "postcode": "11000",
      "municipality": "",
      "province": "Hlavní město Praha",
      "county": "Hlavní město Praha",
      "state": "",
      "country": "CZ"
    }
  }
]
```

- `street` includes the number, `details.street` does not.
- `city` may include the district. For a carrier label `details.city` is often the better choice.
- Czech and Slovak addresses have two numbers: `housenumber` (popisné / súpisné) and `orientationnumber` (orientační / orientačné), written `223/2`. Customers often know only one of them.
- Villages may have no street. The address is then the village name and house number.
- Postcode spacing differs by source. Compare postcodes with spaces removed.
- Fields in `details` can be empty strings.

## One field at a time: `GET /address_whisper/structured`

`searchType` names the field being typed. The other fields act as filters.

| `searchType` | Completes | Useful filters |
| --- | --- | --- |
| `city` | `city` | `zip` |
| `street` | `street` | `city`, `zip` |
| `zip` | `zip` | `city` |
| `houseNumber` | `houseNumber` | `city`, `street` |
| `orientationNumber` | `orientationNumber` | `city`, `street` |
| `fullNumber` | `fullNumber`, e.g. `3104/1` | `city`, `street` |

```bash
curl -G 'https://addresses.service.launify.com/address_whisper/structured' \
  -H "Referer: https://$LAUNIFY_DOMAIN" \
  --data-urlencode "apiKey=$LAUNIFY_API_KEY" \
  --data-urlencode 'searchType=street' \
  --data-urlencode 'street=Nár' \
  --data-urlencode 'city=Praha' \
  --data-urlencode 'country=CZ'
```

The shape matches the search, with one difference: **`value` holds the completed field**, for example `11000` for `zip`. Each result also carries one sample address, so do not save the whole object when the user picked only a city. An unknown `searchType` returns `400`.

## Nearest addresses: `GET /address_whisper/geocode`

`lat`, `lon` and `country` are all required. Returns up to 10 addresses sorted by `distance` in metres.

```json
[
  {
    "street": "Národní 223/2",
    "city": "Praha - Nové Město",
    "postcode": "11000",
    "country": "CZ",
    "lon": 14.41346,
    "lat": 50.08125,
    "value": "Národní 223/2, Praha - Nové Město, 11000",
    "distance": 0.38,
    "details": { "housenumber": "223", "orientationnumber": "2", "street": "Národní" }
  }
]
```

There is no `label` here, use `value`. Let the person confirm the address, since phone GPS is often tens of metres off.

## Countries

More than 35 European countries. Current map: https://launify.com/en/address-autocomplete

- **Detailed address data**: CZ, SK, PL, AT, SI, CH, NL, DK, NO, SE, FI, IS, FR, IT, HR, HU, LV, EE, DE, BE, ES, PT
- **Good**: LU, CY, RO, LT
- **Limited, test with real addresses before relying on it**: BY, IE, GR, TR, AL, BA, ME, MD, GB, UA, BG

Where data is limited, house numbers may be missing and empty results are common. Keep manual entry easy there.
