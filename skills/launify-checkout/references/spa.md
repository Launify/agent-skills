# React, Vue and other single-page apps

Two rules: connect the fields **after** they render, and take the result from the **callback** into your state.

## Load the script once

```js
// launify.js
let loading;

export function loadLaunify() {
  if (window.Launify) return Promise.resolve(window.Launify);
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.launify.com/launify.min.js";
    script.async = true;
    script.onload = () => resolve(window.Launify);
    script.onerror = reject;
    document.head.appendChild(script);
  });
  return loading;
}
```

## React

```jsx
import { useEffect, useRef, useState } from "react";
import { loadLaunify } from "./launify";

export function AddressForm({ apiKey }) {
  const [country, setCountry] = useState("CZ");
  const [address, setAddress] = useState({ street: "", city: "", postcode: "" });
  const launify = useRef(null);
  const countryRef = useRef(country);

  useEffect(() => {
    let active = true;
    loadLaunify()
      .then((Launify) => {
        if (!active) return;
        launify.current = new Launify(apiKey, (selected) => {
          if (!active) return;
          // React does not see values written by outside scripts, so set them here
          setAddress({
            street: selected.street,
            city: selected.city,
            postcode: selected.postcode,
          });
        });
        launify.current.updateCountry(countryRef.current);
        launify.current.init();
      })
      .catch(() => {}); // the form must keep working without suggestions
    return () => { active = false; };
  }, [apiKey]);

  useEffect(() => {
    countryRef.current = country;
    launify.current?.updateCountry(country);
  }, [country]);

  const edit = (field) => (e) => setAddress((a) => ({ ...a, [field]: e.target.value }));

  return (
    <>
      <select value={country} onChange={(e) => setCountry(e.target.value)}>
        <option value="CZ">Czechia</option>
        <option value="SK">Slovakia</option>
      </select>
      <input id="street" value={address.street} onChange={edit("street")} />
      <input id="city" value={address.city} onChange={edit("city")} />
      <input id="zip" value={address.postcode} onChange={edit("postcode")} />
    </>
  );
}
```

Map `street`, `city` and `zip` by `id` in the administration.

## Vue

Do the same in `onMounted`, and assign to your `ref` or `reactive` state in the callback. `v-model` also picks up the `input` event Launify sends, but the callback works in every version.

## Fields that appear later

```js
setShowDelivery(true);
// after the new fields are in the DOM (useEffect, nextTick)
launify.current.init(); // connects only fields that are not connected yet
```

## Server rendering

`Launify` needs `window`. Load it in `useEffect` or `onMounted`, never at module level. In Next.js the component needs `"use client"`.

## Full control instead

For your own suggestion list, or in React Native, call the API directly. See the **launify-api** skill.
