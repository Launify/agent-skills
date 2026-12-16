# Checkout autofill

**Situation:** customers type addresses by hand, parcels come back because of typos.

**Say:** "Add Launify address autocomplete and e-mail and phone checks to our checkout."

**Skills:** launify-start, launify-checkout

## What the agent does

1. Finds the platform and the field names in the checkout template.
2. Adds the script to the checkout page only and connects it to the country select.
3. Gives you a table to enter under **Integration → Input and output mapping list**:

| Direction | Type | Element type | Element name |
| --- | --- | --- | --- |
| input | address | id | `street` |
| output | street | id | `street` |
| output | city | id | `city` |
| output | postcode | id | `zip` |
| input | email | id | `email` |
| output | email | id | `email` |
| input | phone | id | `phone` |

4. Tests a full order, including a different delivery address and a hand-typed one.

## Result

The customer types "Národní 223", picks a suggestion, and street, city and postcode are filled in. `name@gmial.com` is corrected to `name@gmail.com`.

Start from the [example page](../skills/launify-checkout/assets/checkout.html).
