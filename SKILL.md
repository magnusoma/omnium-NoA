---
name: omnium
description: Omnium order management system (OMS) configuration, environments and back-office GUI. Use for any Omnium question or task: where to find docs, Swagger, user guides and tickets; reading, changing, comparing or copying settings, custom views, language texts, event subscriptions and stores between Dev, Test and Production; prices, price lists, promotions, campaigns, vouchers, customer groups, projects and subscriptions; which data the environments share; navigating the GUI and finding its internal endpoints; testing a flow as back office. Also use when the user only names an order type, market, workflow or tenant.
---

# Omnium

The live system wins over every document, this one included; when a note here is wrong, fix it.

## Environments

| | GUI | API |
| --- | --- | --- |
| Dev | `https://dev.omnium.no` | `https://apidev.omnium.no` |
| Test | `https://test.omnium.no` | `https://apitest.omnium.no` |
| Production | `https://oms.omnium.no` | `https://api.omnium.no` |

Dev and Test share all tenant data (orders, products, customers, custom views, event subscriptions, GUI and API users, roles) and have separate settings. Production is separate in everything. Releases move Dev → Test → Production weekly, so versions can differ. `references/data-map.md` says what lives where.

## Where to find what

- How an area works: `https://docs.omnium.no/docs`. How back office does something: `https://help.omnium.no/hc/en-us`. Article ids, release notes and status: `references/sources.md`.
- Endpoints: Swagger `https://apidev.omnium.no/docs/oms/docs.json` (parse it with a script). Workflow steps: `GET /api/Settings/Catalog`.
- Configuration: the settings JSON (`references/settings.md`) and the data outside it (`references/data-map.md`).
- What the GUI does that nothing documents: record its network calls or search its JavaScript (`references/discovery.md`), then call the same endpoints yourself.
- The user's support tickets: read-only and private (`references/tickets.md`).
- One tenant's credentials, test data and hard-won facts: the Omnium section of the project's `CLAUDE.md`; read everything else live. When the project names no credentials, ask the user once where they are.

## Tools

Setup once: `npm install` here, then `node scripts/login.mjs dev test`; the user saves the logins in that window, and the scripts sign in by themselves afterwards. One browser script at a time.

- `scripts/api.sh METHOD /path [body]`: the public API (`OMNIUM_ENV=dev|test|prod`, credentials from the project).
- `scripts/settings.mjs`, `custom-views.mjs`, `texts.mjs`: read, diff and copy configuration through the GUI's endpoints; they write only with `--apply`.
- `scripts/session.mjs` (`openGui`), `omnium.mjs` (internal endpoints), `backoffice.mjs` (cart and order steps): building blocks for one-off scripts.

Prefer the public API, then the GUI's endpoints, then clicking (`references/gui.md`).

## Rules

- Never print secrets (env files, Doppler, gadget keys, webhook secrets, cookies, passwords); the real settings contain them in plain text. Never type credentials.
- Dev changes a task needs are approved by the task. Test and Production need the user's yes for each change. Back up first and verify afterwards that only the intended parts changed.
- Name and delete the test data you create. Data you did not create needs a yes before you change or delete it.
- Check GUI-dependent things yourself (switch the GUI language, open the page) instead of handing the check to the user.
- Testing as back office: propose a user story of a couple of sentences (who does what in the GUI, what should hold) and wait for the user's go before creating data. Then run it in the GUI, because pages write stale copies back and break flows the API passes (`references/extensions.md`).
- When Omnium itself is broken, rule out our own setup, check for known issues, and offer once to draft a ticket (`references/tickets.md`). Never submit it.

## References

`data-map.md` what lives where and parity · `settings.md` settings and how they interact · `discovery.md` finding endpoints, routes and selectors · `gui.md` GUI behaviour that trips automation · `api.md` API quirks, test data, clean-up · `extensions.md` gadgets, stale pages, validation, event subscriptions · `languages.md` texts and languages · `sources.md` docs and help center · `tickets.md` support tickets
