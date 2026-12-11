# omnium skill

A Claude Code skill for Omnium, the order management system: where to find information, how to discover what is not documented, scripts that read and change settings, custom views, texts and carts through the API and the back-office GUI, and the rules for changing anything.

- `SKILL.md`: the entry point, with setup
- `references/`: discovery, API, settings, extensions, languages, GUI, sources and tickets
- `scripts/`: `api.sh` and the Playwright scripts and libraries
- `evals/`: test cases for the skill; they run against the tenant of the project you start them from

Setup: `npm install`, then `node scripts/login.mjs dev test` once to save the GUI logins in the skill's browser profile.
