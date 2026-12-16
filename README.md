# Launify skills for Claude and AI agents

Ready-made skills that teach **Claude** and other **AI agents** to work with [Launify](https://launify.com): address autocomplete, company lookup, and e-mail and phone validation for e-shops, forms and customer data in Europe.

Instead of reading documentation, your agent gets tested instructions, field mappings, working code and the mistakes to avoid. It can guide you from sign-up to a working checkout.

```text
You:   Add address autocomplete to our checkout.
Agent: finds your form fields, adds the script, gives you the mapping to enter, and tests the result.
```

## Skills

| Skill | What the agent can do with it |
| --- | --- |
| [launify-start](skills/launify-start/SKILL.md) | Guide you through registration, the first project, the API key and allowed domains |
| [launify-checkout](skills/launify-checkout/SKILL.md) | Add Launify to a checkout or form, including React, Vue and shop platforms |
| [launify-api](skills/launify-api/SKILL.md) | Call the API from a backend, app or directly from the terminal |
| [launify-data-cleanup](skills/launify-data-cleanup/SKILL.md) | Check and standardise a CSV of customers |
| [launify-n8n](skills/launify-n8n/SKILL.md) | Build n8n workflows with the Launify node |
| [launify-troubleshoot](skills/launify-troubleshoot/SKILL.md) | Find out why suggestions or validation do not work |
| [launify-plans](skills/launify-plans/SKILL.md) | Estimate usage and pick a plan |

## Install

### Claude Code

```text
/plugin marketplace add Launify/agent-skills
/plugin install launify@launify
```

Then just describe what you need. Claude picks the right skill by itself.

### Claude app

Download this repository, zip one folder from `skills/` and upload it in the skills section of Claude's settings. Scripts that call the API need network access for the Launify domains.

### Other agents

Codex, Cursor, Gemini CLI, Copilot and others that support the `SKILL.md` format: copy the folders from `skills/` to the place your agent reads skills from.

```bash
git clone https://github.com/Launify/agent-skills.git
mkdir -p ~/.agents/skills && cp -R agent-skills/skills/* ~/.agents/skills/
```

If your agent has no skill support, point it at [AGENTS.md](AGENTS.md). It lists what to read for each task.

## Create a Launify account

1. Register at **https://app.launify.com/register**. You get 14 days free and need no payment card.
2. Create a project and choose your platform.
3. Under **Integration** create an API key and add the domains where it will be used, for example `example.com` and `localhost`.
4. For scripts and API calls, set two variables:

```bash
export LAUNIFY_API_KEY=...
export LAUNIFY_DOMAIN=example.com
```

On Shoptet, Upgates and Shopify, install the Launify add-on instead. It creates the account for you. Details are in [launify-start](skills/launify-start/SKILL.md).

Registration stays with you: agents are told not to sign up, accept terms or pay on your behalf.

## Use cases

| Say to your agent | Guide |
| --- | --- |
| "Add address autocomplete to our checkout" | [Checkout autofill](examples/checkout-autofill.md) |
| "Fill in company details from the registration number" | [B2B registration](examples/b2b-registration.md) |
| "Check the addresses in this customer export" | [Customer list cleanup](examples/customer-list-cleanup.md) |
| "Stop orders with a wrong address before shipping" | [Order check](examples/order-check-before-shipping.md) |
| "Let our support bot verify a new delivery address" | [Support agent](examples/support-agent.md) |
| "Find the address where the courier is standing" | [Address from location](examples/address-from-location.md) |

## Try it without a project

```bash
node skills/launify-api/scripts/launify.mjs check
node skills/launify-api/scripts/launify.mjs address "Národní 223, Praha" --country CZ
node skills/launify-api/scripts/launify.mjs company --id 27082440 --country CZ
```

Needs Node 18 or newer and nothing else.

## Coverage

- **Addresses:** more than 35 European countries. Detail differs by country, see [the overview](skills/launify-api/references/addresses.md#countries).
- **Companies:** official business registers of Czechia, Slovakia, France, Estonia, Latvia, Finland, Norway and Slovenia.
- **E-mails and phones:** international.

## Safety

- The API key belongs in environment variables, never in a repository. A key used in a web page is visible by design and works only on your allowed domains.
- The skills tell agents to ask before bulk runs, never to overwrite customer data, and to keep personal data out of logs and conversations.

## Contributing

Issues and pull requests are welcome. Run `node --test` and `node scripts/validate.mjs` before you send a change.

## Links

[Website](https://launify.com) · [API documentation](https://docs.launify.com) · [Integration guides](https://launify.com/en/integration) · [Pricing](https://launify.com/en/pricing) · [n8n node](https://github.com/Launify/n8n-nodes-launify) · info@launify.com

[MIT license](LICENSE)
