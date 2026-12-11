# Where to find information about Omnium

Read this when looking something up. Trust the live API and settings over every source below; they have holes. Compare, and record what the API does in the project's `CLAUDE.md`.

## Technical docs

- `https://docs.omnium.no/docs`. Areas: Order, Product, Inventory, Carts, Customer, Prices, Projects, Purchase Orders, Markets, Stores, Integrations, Connectors & Plugins, Configuration, Environments, Release Notes, Support. The page header links to the Swagger, the user docs and the status page, and offers a site search (⌘K).
- Workflow steps are documented per group under `/docs/Order/workflow-steps` (allocation, payment, inventory, shipments, enrichment, validation, export, notifications, customers, workflow, analytics, subscriptions, purchase-orders). The pages give a one-line description per step; the live catalogue (below) has the fuller text and the properties.
- Often used pages: GUI extensions `/docs/configuration/gui-extensions`, embedded applications `/docs/configuration/embedded-applications` (payload of each extension area), environments `/docs/Environments/test-dev`, rate limits `/docs/Environments/rate-limits`, markets `/docs/Markets/markets-config`, inventory `/docs/Inventory`.
- Release notes: `/docs/Releasenotes`. There is no RSS feed.

## API reference

- Swagger JSON: `https://apidev.omnium.no/docs/oms/docs.json`. Parse it with a script: paths, summaries, parameters and schemas. The same path on the other hosts is not verified.
- Live settings (see `references/api.md`): `GET /api/Settings/Catalog` (every workflow step with its description, statuses and properties, plus scheduled tasks, payment providers and connectors), `GET /api/Settings/TenantSettings`, `/OrderTypes`, `/OrderSettings`, `/CustomerSettings`, `/ScheduledTasks/Status`. Each environment answers on its own host.
- Where the Swagger and the behaviour disagree, the behaviour is the fact. Note the difference.

## User guides and the help center

- `https://help.omnium.no/hc/en-us` (Zendesk). Categories: user guides `categories/18757086649617`, FAQ `categories/18757058906385`, new features and updates `categories/26962797793169`, technical support `categories/37705869883537`.
- Articles (ids): Getting started with orderprocessing and workflows `21059991153809`; Getting Started with Configuration `37667554689553`; Custom Views `29888318883601`; Manage language settings `34287173586321`; Debugging orders with event logs and version history `27155736440209`; Mass updating orders to remove error messages `26786352918033`; Import and Export of JSON Data `34827267695505`; Technical Release Notes `36065750838801`; How to submit a feature request `47271796444305`; How to submit an issue/bug `47267220253201`; Keep track of your support cases `37708883920657`.
- Fetching many pages quickly answers HTTP 429: wait at least 2.5 s between page loads and read only the article needed.
- Tickets and the user's support cases need a login. Reading them and drafting new ones is in `references/tickets.md`.

## Release notes and status

- Technical release notes: the docs page above and the help center article `36065750838801`. Product news: the "New features and updates" category.
- Status: `https://status.omnium.no` reports full operation even during incidents, so it cannot confirm or rule out an outage.
- Release cadence: a new release every week, Dev → Test → Production on Tuesdays. Check the release notes when a behaviour differs between environments.

## Reading politely

- Read the one article or page that answers the question, then stop.
- Quote the source (address or article id) when stating a fact from it.
- Never put the content of a private ticket anywhere but the chat.
