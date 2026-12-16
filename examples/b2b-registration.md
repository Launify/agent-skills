# B2B registration by company number

**Situation:** business customers retype their company name, VAT number and billing address, and invoices have mistakes.

**Say:** "When someone enters a company ID, fill in the name, VAT number and billing address."

**Skills:** launify-checkout for a web form, launify-api for a backend

## In a web form

Create a mapping group for the company fields: `company_name`, `company_identifier` and `company_vat_number` as both inputs and outputs, then `company_address`, `company_city` and `company_postcode` as outputs. No code is needed besides the script.

## In a backend

```js
export async function findCompany(id, country) {
  const url = new URL('https://companies.service.launify.com/autocomplete');
  url.search = new URLSearchParams({
    identificationNumber: id.replace(/\s/g, ''),
    country,
    apiKey: process.env.LAUNIFY_API_KEY,
  });
  const res = await fetch(url, {
    headers: { Referer: `https://${process.env.LAUNIFY_DOMAIN}` },
    signal: AbortSignal.timeout(5000),
  });
  if (res.status === 400 || res.status === 404) return null; // malformed ID or unsupported country
  if (!res.ok) throw new Error(`Launify responded ${res.status}`);

  const [company] = await res.json();
  return company && {
    name: company.companyName,
    vatNumber: company.vatNumber,
    vatPayer: company.vatPayer,
    street: company.registeredAddress.street,
    city: company.registeredAddress.city,
    postcode: company.registeredAddress.postcode,
  };
}
```

## Keep in mind

- Store IDs as text, otherwise leading zeros disappear.
- Let the customer edit the result. The registered office is often not the delivery address.
- Countries: CZ, SK, FR, EE, LV, FI, NO, SI. Elsewhere show an ordinary form.
- Before invoicing without VAT inside the EU, check the number in VIES.
