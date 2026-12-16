# E-mail and phone API

Both return `200` even for invalid values. Decide by `success` and `data.valid`. A missing parameter returns `400`, a wrong key or domain `403`.

## E-mail: `GET https://emails.service.launify.com/api/validate/email`

Parameters: `email` (required), `country` (optional, sets the language of messages), `apiKey`.

```json
{
  "success": false,
  "data": {
    "valid": false,
    "email": "test@gmial.com",
    "country": "GB",
    "checks": {
      "format": true,
      "mxRecord": false,
      "phishing": false,
      "temporaryEmail": false,
      "mailboxExists": null,
      "catchAll": null
    },
    "health": null,
    "suggestion": {
      "full": "test@gmail.com",
      "domain": "gmail.com",
      "address": "test",
      "forceReplace": true
    },
    "error": "Domain does not exist. Did you mean: test@gmail.com?"
  }
}
```

| Field | Meaning |
| --- | --- |
| `checks.mxRecord` | The domain can receive mail |
| `checks.mailboxExists` | `true`, `false`, or `null` when the server does not say |
| `checks.catchAll` | `true`: the server accepts any address, so the mailbox cannot be confirmed |
| `checks.temporaryEmail`, `checks.phishing` | Known disposable or phishing domain. `false` means "not on the list", not "safe" |
| `health.score` | 0–100, higher is better. Can be `null` |
| `health.confidence` | e.g. `verified`, `probable`, `unknown`, `rejected` |
| `suggestion.full` | Corrected address |
| `suggestion.forceReplace` | `true`: the typed domain cannot work. `false`: it exists, so it may be right |
| `warning` | Valid, but worth a second look |

### What to do with the result

- `valid: true` without `suggestion`: accept.
- `suggestion` present: **ask** "Did you mean ...?". Do not replace it silently, not even in a database. `yahooo.com` exists and receives mail. (The checkout script corrects only domains that cannot work, while the customer still sees the field.)
- `mailboxExists: false`: ask the customer to check it.
- `null` or catch-all: accept. Blocking unknown results turns away real customers.

It also repairs a missing at sign: `danielseznam.cz` suggests `daniel@seznam.cz`.

Validation does not replace a confirmation e-mail where you need proof of ownership.

## Phone: `GET https://telephones.service.launify.com/api/validate/phone`

Parameters: `phone` (required), `country` (required for national numbers), `apiKey`. Encode `+` as `%2B`.

```json
{
  "success": true,
  "data": {
    "valid": true,
    "phoneNumber": "777123456",
    "country": "CZ",
    "type": "mobile",
    "internationalPlain": "+420777123456",
    "international": "+420 777 123 456",
    "nationalSpaced": "777 123 456",
    "nationalPlain": "777123456",
    "fullPlain": "420777123456",
    "fullSpaced": "420 777 123 456",
    "countryCallingCode": "420"
  }
}
```

- Store `internationalPlain` (E.164). Use the other formats only for display or for a system that needs them.
- `type` separates mobiles from landlines, which matters for SMS and couriers.
- A national number without `country` fails with `"error": "INVALID_COUNTRY"`.
- With an international number, `country` echoes what you sent. Use `countryCallingCode` to learn where the number belongs.
- `valid` means the number fits the numbering plan. It does not mean it is in service.

Dialling code of a country: `GET .../api/validate/phone/prefix?country=SK` returns `{"success":true,"data":{"country":"SK","prefix":"421"}}`.
