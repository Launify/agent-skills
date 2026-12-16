# Customer list cleanup

**Situation:** you are moving to a new CRM or sending a catalogue, and the old list is full of typos.

**Say:** "Check the addresses, e-mails and phones in customers.csv with Launify."

**Skill:** launify-data-cleanup

`customers.csv`

```csv
id,street,city,zip,country,email,phone,ico
1,Národní 223/2,Praha,110 00,CZ,info@launify.com,777 123 456,27082440
2,Jankovcova 1522/53,Praha,11000,CZ,test@gmial.com,12345,
3,Neexistující 9999,Praha,11000,CZ,,,
```

```bash
node skills/launify-data-cleanup/scripts/clean.mjs customers.csv \
  --street street --city city --zip zip --country-column country \
  --email email --phone phone --company-id ico --dry-run
```

The agent tells you how many requests the run needs, checks a sample, and processes the rest after your approval.

| id | Address | Why |
| --- | --- | --- |
| 1 | `verified` | Everything matches |
| 2 | `corrected` | The right postcode is 17000 |
| 3 | `review` | The street does not exist, only similar ones do |

Row 2 also gets `typo` with the suggestion `test@gmail.com` and an invalid phone. Your file stays untouched and you decide what to import.
