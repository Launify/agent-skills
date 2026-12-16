# Platforms

Full illustrated guides: https://launify.com/en/integration

## Add-on, no script and no mapping

**Shoptet.** Shoptet administration → Shoptet Add-ons → Launify → *Order and Install* → *Configure*. The fields are mapped automatically. For another language version with its own administration choose *I already have an account* and enter the connection code from the **Integration** page of the first project.

**Upgates.** Add-ons → "Launify – Address Autocomplete" → *Activate*. Works in all languages of the shop.

**Shopify.** App Store → "Launify – Address autocomplete". Shopify allows apps in the checkout only on **Shopify Plus**; tell the user before they install. Then in Settings → Checkout → *Edit*:
1. add the blocks *Phone check* and *Email check* and switch **Validate** to True, because the default is False,
2. under the gear icon → *Address form* choose Launify as the autocompletion provider.

The editor preview shows no suggestions. Test in the real checkout. Billing goes through Shopify with its own prices.

## Account, key and a plugin

**WordPress / WooCommerce.** Download the plugin from https://launify.com/en/i/wordpress, upload it under Plugins → Add New Plugin → Upload Plugin, activate it and enter the key in Settings → Launify. Then map the fields.

**PrestaShop.** Create the project with the PrestaShop preset. Download the module from https://launify.com/en/i/prestashop, upload it under Modules and enter the key in its configuration. The default checkout uses the names `address1`, `city`, `postcode`, `email`. Turn on the non-standard cart option only for a custom checkout.

## Account, key and the script

**Shoper.** Dodatki i integracje → Integracje własne → *Stopka strony, przed zamknięciem `</body>`*. Field names: `street`, `city`, `postalCode`, `email`.

**Google Tag Manager.** New tag → Custom HTML → paste the script → trigger on the checkout pages → *Save* and **Submit**. An unsubmitted container is the most common reason nothing happens. A consent tool may also block the tag.

**Anything else.** Put the script in the checkout template and map the fields.
