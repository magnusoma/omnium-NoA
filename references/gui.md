# Working in the Omnium GUI

Read this when clicking through the GUI with Playwright: back-office tests, and pages without an API. `references/discovery.md` says how to find routes and selectors; this file holds the behaviour that trips automation.

## Running

- Use the bundled session (`openProfile`, `openGui` in `scripts/session.mjs`) from a short Node script; it signs in with the saved login. Pass `openProfile({ headless: false })` when the user wants to watch, and slow the steps down so they can follow.
- Pages load slowly (a logo splash for seconds): wait for a concrete element or response.
- Reload after changing configuration or data, and before testing: an open page keeps what it loaded, and its own saves write that stale copy back (`references/extensions.md`).
- Dates in the GUI are mm/dd/yyyy. Labels follow the user's GUI language (user menu at the top right → LANGUAGE).

## Top bar pickers

- Markets and Stores are multi-selects (`input.multiselect-tags-search` with `aria-placeholder` "Markeder"/"Markets" and "Butikker"/"Stores"). Empty means all. They list only what the user can access; with access to one market, the Markets picker is hidden.
- Choosing an option and then pressing Escape cancels it; click outside the picker to keep it. `selectMarket` in `scripts/backoffice.mjs` does this.
- The selection filters the order and product lists, decides the market of a new cart, and survives reloads. Clear it after use, or lists silently show part of the data.

## Dialogs and menus

- `...` menus close between separate calls: open the menu and click the item in the same script.
- Delete and status confirmations are SweetAlert dialogs ("Ja, jeg er sikker"/"Yes, I'm sure") that do not name the object, so delete from the object's own page.
- Order page: the green "Sett til …"/"Set to …" button opens a status dialog (Oppdater), then a result dialog (Lukk) that blocks clicks until closed.
- Leaving a page with unsaved changes raises a `beforeunload` dialog; accepting it discards the edit.

## Iframes (gadgets)

- GUI extensions render as iframes; find them in `page.frames()` by URL (`gadgetFrame` in `scripts/backoffice.mjs`). Omnium adds `pid` and `sku` to a product gadget's URL; `sku` is empty on a product with variants, and choosing a variant changes the page URL without reloading the iframe.
- A gadget behind an ngrok tunnel shows ngrok's warning page until someone clicks through it once in that browser profile.

## Settings editor

- Prefer `scripts/settings.mjs`. In the GUI, a hub editor change needs two clicks to save: the page's `...` menu → "Lagre og publiser"/"Save and publish", then the editor's own button of the same name. Never click Delete in that menu, next to "Copy settings to test".
- The custom view editor saves every change within seconds, without a Save button. Never click its fields on a real view; use `scripts/custom-views.mjs`.
