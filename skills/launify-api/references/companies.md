# Company API

`GET https://companies.service.launify.com/autocomplete`

Data comes from official business registers of **Czechia, Slovakia, France, Estonia, Latvia, Finland, Norway and Slovenia** (`CZ`, `SK`, `FR`, `EE`, `LV`, `FI`, `NO`, `SI`).

| Parameter | Notes |
| --- | --- |
| `identificationNumber` | Registration number, **digits only**. Letters or dashes return `400` |
| `vatNumber` | With the country prefix, e.g. `CZ27082440` |
| `companyName` | Beginning or part of the name |
| `country` | Send it whenever you know it. Without it, results mix all countries |
| `apiKey` | Required |

Send **one** of the first three.

```json
[
  {
    "identificationNumber": "27082440",
    "vatNumber": "CZ27082440",
    "vatPayer": true,
    "companyName": "Alza.cz a.s.",
    "registeredAddress": {
      "label": "Jankovcova 1522/53, Praha - Holešovice, 17000",
      "street": "Jankovcova 1522/53",
      "city": "Praha - Holešovice",
      "postcode": "17000",
      "country": "CZ",
      "details": { "housenumber": "1522", "orientationnumber": "53", "street": "Jankovcova", "city": "Praha" }
    }
  }
]
```

## Use it correctly

- **Prefer the registration number.** It identifies one company. Names do not: searching `Alza` also returns unrelated companies that merely start the same way. Let a person choose, or compare the address.
- **Keep leading zeros.** `07204591` stored as a number becomes `7204591` and is not found. Treat IDs as text and pad Czech and Slovak ones to 8 digits.
- A Finnish business ID such as `0109862-8` is searched without the dash and check digit: `0109862`.
- `vatPayer: false` means no VAT registration is known in the register data. For intra-EU invoicing without VAT, confirm the number in the EU VIES service, because that is the legally relevant check.
- `registeredAddress` is the registered office, not necessarily the delivery address.
- `[]` means not found. `404` means there is no data for that country.
