# Discovering what the docs do not cover

Read this when a task needs something the docs, Swagger and the public API do not offer: a GUI endpoint, a route, a selector, or what a GUI action really sends. Discovery takes minutes, so find things when needed rather than trusting long lists, and fix the bundled script when you find that something moved.

## The GUI's own endpoints

The GUI calls its server under `/api/internal/…`, `/api/Internal/…` and `/api/gui/…` on the GUI host (paths are case-insensitive). They take the GUI session cookie: the API token answers 401 on the GUI host, and the paths answer 404 on the API host. So call them with `fetch` inside a page opened with `openGui` (`call()` in `scripts/omnium.mjs` does that).

Two ways to find one:

1. **Record what the GUI sends.** Open the page with `openGui`, listen with `page.on('request')` for URLs containing `/api/`, do the action, and print method, path and the body's top-level keys (never the whole body: it can hold secrets). To see a save without saving, `page.route` the URL and `route.abort()` after reading `request.postDataJSON()`. A save often takes two requests (validate, then save) and extra fields such as an ETag from a response header; copy the GUI's exact sequence.
2. **Search the GUI's JavaScript.** Collect `script[src]` from the page, fetch each inside the page, and search for `api/internal`, `api/gui` or a word from the feature. The code around a match shows the method and the body's shape.

Then call it read-only first, compare the result with what the GUI shows, and only then write.

## Routes and settings paths

- The left menu's links are the routes: `[...document.querySelectorAll('a[href^="/"]')].map(a => a.getAttribute('href'))`. `page.url()` after a click tells where you are; pages change content without reloading, and breadcrumbs are not reliable.
- The settings hub is `/administration/administration?settingsPath=<path>`, where `root` is the whole settings JSON, a group is `root|<group>` and a leaf `root|<group>|<leaf>`. A leaf's JSON is the root key of the same name; read the hub's left tree for the names.
- An object's editor URL holds its id (`/orders/editorder/<id>`, `/carts/cart/<id>`, `/product/editProduct/<id>`, `/administration/customViews/product/<id>`).

## Selectors

- Prefer what a user sees: `getByRole`, `getByPlaceholder`, `getByText` with an exact match, scoped to a panel or dialog. Match Norwegian and English labels together (`/^(Lagre|Save)$/`), since the GUI follows the user's language.
- When a locator finds nothing, print what is really there: walk up from the visible text with `page.evaluate` and print tag, role and class of the parents. Omnium uses `span[role=button]` and `div.btn` for some buttons, and multiselect options whose accessible names differ from their text (filter `[role=option]` by `hasText` instead of `name`).
- Many pages render hidden copies of the same control (other tabs, closed dialogs): add `.filter({ visible: true })` before `.first()`.
- Wait for a response or a concrete element, not for time: `page.waitForResponse` on the request the action sends works where texts are unreliable.
- A screenshot (`page.screenshot({ path })` in the scratchpad, then read the image) settles what a page shows faster than guessing.
