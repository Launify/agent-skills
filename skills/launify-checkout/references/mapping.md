# Field mapping

Set in the Launify administration: project → **Integration** → **Input and output mapping list**.

- **Input**: the customer types here and Launify suggests or validates.
- **Output**: Launify writes the chosen value here.
- One field is often both. The street field is usually input `address` **and** output `street`.
- **Mapping group**: one block of the form. Billing address, delivery address and company details are three groups. A chosen address fills only the outputs of its own group.

## How a field is found

| Element type | Element name | Matches |
| --- | --- | --- |
| `id` | `street` | `document.getElementById("street")` |
| `name` | `order[street]` | `[name="order[street]"]` |
| `class` | `js-street` | the first `.js-street` |
| `data-attribute` | `street` | `[data-launify-street]` |

Prefer `id` or `name`. Use the data attribute when ids are generated at build time: add `data-launify-street` to your own markup. Only the first match is used, so names must be unique on the page.

## Input types

| Type | Field |
| --- | --- |
| `address` | Single-line address search, usually the street field |
| `street`, `city`, `postcode` | Structured search, offered only when it is turned on in Project Settings |
| `email` | Domain suggestions and validation |
| `phone` | Validation and formatting |
| `company_name` | Company search by name |
| `company_identifier` | Company search by registration number (IČO, SIREN, ...) |
| `company_vat_number` | Company search by VAT number |
| `valid_field` | Content rules only: required, length, digits, letters, regular expression. For names and notes |

## Output types

**Address:** `address` (whole line), `street` (with number), `city`, `postcode`, `latitude`, `longitude`, `email`

**Address details:** `details_street` (name only), `details_house_number`, `details_orientation_number`, `details_house_orientation_number` (combined, e.g. `1522/53`), `details_city`, `details_district`, `details_municipality`, `details_county`, `details_province`, `details_state`, `details_country`

**Company:** `company_name`, `company_identifier`, `company_vat_number`, `company_address`, `company_city`, `company_postcode`, `company_details_street`, `company_details_house_number`, `company_details_orientation_number`, `company_details_house_orientation_number`, `company_details_country`, `company_country_extras_dic` (Slovak DIČ without the `SK` prefix)

## Typical setups

### Street with number in one field

| Direction | Type | Field |
| --- | --- | --- |
| input | `address` | street |
| output | `street` | street |
| output | `city` | city |
| output | `postcode` | postcode |
| input + output | `email` | email |
| input | `phone` | phone |

### House number in its own field

Same inputs, but write the parts separately: output `details_street` → street, output `details_house_orientation_number` → house number.

### Company details

A separate group:

| Direction | Type | Field |
| --- | --- | --- |
| input + output | `company_name` | company name |
| input + output | `company_identifier` | company ID |
| input + output | `company_vat_number` | VAT number |
| output | `company_address` | billing street |
| output | `company_city` | billing city |
| output | `company_postcode` | billing postcode |

Company data covers Czechia, Slovakia, France, Estonia, Latvia, Finland, Norway and Slovenia.

### Different delivery address

Copy the address group and point it at the delivery fields. If those fields appear later, call `init()` again once they are in the page.

## Options worth knowing

- **Phone format**: with or without the country code, with or without spaces. Match what the shop's backend and the carrier accept. **Mobile numbers only** rejects landlines.
- **VAT payers only**: marks numbers of non-payers as invalid.
- **Format postcode automatically**: `11000` becomes `110 00` (structured mode).
- **House number check per country**: turn it off for countries where addresses without a number are normal.
- **Browser autofill**: off by default on mapped fields so it does not cover the suggestions.

## Good to know

- Launify does not write into `readonly` or `disabled` fields.
- Green ticks and red crosses are separate switches in **Project Settings**, one each for phone, e-mail, address, company and custom fields.
- Colours, corners and flags are under **Theme**.
