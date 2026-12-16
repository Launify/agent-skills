---
name: launify-checkout
description: Add Launify address autocomplete, company lookup, e-mail and phone validation to a checkout or any web form using the Launify script, a platform add-on or Google Tag Manager, including field mapping and React/Vue/SPA forms. Use when integrating Launify into a website, e-shop, cart, registration or delivery form, or when mapping form fields to Launify.
---

# Launify in a checkout or web form

The script attaches to the fields that already exist. You do not build a suggestion list and you do not replace inputs. Which field does what is configured in the Launify administration, so most changes need no deploy.

**Prerequisite:** an API key with the site's domain allowed. If there is none, use **launify-start**.

## Work in this order

1. **Find the platform.** Shoptet, Upgates and Shopify use an add-on: do not paste the script there. See [references/platforms.md](references/platforms.md).
2. **Inspect the real form.** Open the checkout template or the rendered page and write down the `id` or `name` of each field: street, city, postcode, country, e-mail, phone, company name, company ID, VAT number. Do not guess them.
3. **Add the script** (below) to the checkout page only.
4. **Map the fields** in the administration. See [references/mapping.md](references/mapping.md). Give the user an exact table to enter, since an agent has no access to their administration.
5. **Keep the country in sync** with the form's country select.
6. **Test** with the checklist at the end.

## The script

```html
<script>
(function () {
  function init() {
    if (window.Launify) return;
    var s = document.createElement("script");
    s.src = "https://cdn.launify.com/launify.min.js";
    s.async = true;
    s.onload = function () {
      try {
        var launify = new Launify("YOUR_API_KEY");
        launify.updateCountry("CZ"); // ISO 3166-1 alpha-2, default country of the shop
        launify.init();
        window.launifyInstance = launify;
      } catch (e) { console.error(e); }
    };
    document.head.appendChild(s);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
</script>
```

The key is visible in the page source. That is expected: it only works from the allowed domains.

A complete page is in [assets/checkout.html](assets/checkout.html).

## Country

Suggestions come from one country at a time, so a wrong country looks like broken autocomplete.

```js
document.querySelector("#country").addEventListener("change", function (e) {
  window.launifyInstance.updateCountry(e.target.value); // "CZ", "SK", "PL", ...
});
```

- Pass a two-letter ISO code. If the select holds names or internal IDs, map them first.
- The United Kingdom is `GB`.
- **Project Settings → Automatic location by timezone** guesses the country when the form has none. Use `forceUpdateCountry("SK")` to override the guess.

## Reacting to a selected address

The second constructor argument runs after the customer picks an address:

```js
var launify = new Launify("YOUR_API_KEY", function (address) {
  // address.street, address.city, address.postcode, address.lat, address.lon
  // address.details.housenumber, .orientationnumber, .street, .city, .district, .country
  // address.unverified === true: the customer typed a house number the registry does not know
  recalculateShipping(address.postcode);
});
```

It fires for addresses, not for company, e-mail or phone fields.

## React, Vue and other dynamic forms

Two things go wrong in single-page apps:

1. **Fields mount after `init()`.** Launify looks the fields up once and does not watch the DOM. Call `init()` again after the form has rendered, for example when the customer opens "different delivery address". Already connected fields are skipped.
2. **Framework state does not notice the change.** React tracks inputs itself and ignores values written by outside scripts, so the form shows the address but submits an empty one. Write the result to your state in the callback.

A tested pattern with both solved: [references/spa.md](references/spa.md).

## Two ways to suggest an address

- **Single line** (default): the customer types into the street field and gets the whole address. Map that field as input `address`.
- **Structured**: postcode, city and street each suggest on their own and filter each other. Turn on **Project Settings → Structured address autocomplete**, then map inputs `street`, `city` and `postcode`.

Start with single line. Choose structured when the form asks for postcode or city first.

## Load less

- Load the script only where the form is, not on every page.
- Add `https://cdn.launify.com` and `https://*.launify.com` to the Content Security Policy if the site has one: `script-src` and `style-src` for the CDN, `img-src` for flags, `connect-src` for the services.

## Test before calling it done

- [ ] On an **allowed domain**, not a file opened from disk
- [ ] Typing two or more characters of a street shows suggestions
- [ ] Choosing one fills street, city and postcode
- [ ] The **submitted order** contains the values, not only the screen
- [ ] Changing the country changes the suggestions
- [ ] The different delivery address works too
- [ ] `name@gmial.com` is corrected to `gmail.com` after leaving the field
- [ ] A wrong phone number is marked, if highlighting is turned on
- [ ] A customer can still type an address by hand and finish the order
- [ ] It works on a phone-sized screen

Never make a suggestion mandatory. New buildings are missing from registries and those customers must be able to order.

If something fails, use **launify-troubleshoot**.
