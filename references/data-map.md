# Where configuration and data live

Read this before reading, comparing, copying or backing up anything, and before bringing one environment to parity with another. Settings are only one of several places: a comparison of the settings alone misses the rest.

"Shared (probe)" means a record created on Dev was read on Test at once; "shared (same ids)" means both environments return identical data and no write was tried; "unknown" means the tenant had no data and no probe was made.

| What | Where it lives | Dev and Test | Read | Write |
| --- | --- | --- | --- | --- |
| Settings JSON: markets, market groups, order types and workflows, GUI extensions, GUI languages, connectors, scheduled tasks, product types, store groups and roles, number series, rounding, allocation profiles | Per environment | Separate | `GET /api/Settings/TenantSettings` (secrets masked), `scripts/settings.mjs` (real) | `scripts/settings.mjs --apply` |
| Feature settings for the areas below: `productSettings.priceManagement` and price flags, `promotionManagement`, `customerClubSettings` (tiers, bonus), `projectSettings`, `orderSettings.subscriptionSettings` (subscription statuses and their workflows), `caseSettings`, `accountingSettings`, `purchaseOrderSettings` | Settings JSON | Separate | As above | As above |
| Custom views | Tenant data | Shared | `scripts/custom-views.mjs list` | `scripts/custom-views.mjs copy` |
| Custom language texts | Text stores per language code | Not settled: check both | `scripts/texts.mjs list` | `scripts/texts.mjs set` / `copy` (add and change only) |
| Event subscriptions | Tenant data | Shared | `GET /api/EventSubscriptions` | `POST`, `PUT /api/EventSubscriptions[/{id}]` |
| Stores | Tenant data | Shared (probe); after a delete on Dev, Test's `GET /api/Stores/{id}` returned the store for more than 10 minutes while its list did not | `GET /api/Stores[/{id}]` | `POST`, `PUT /api/Stores`, `DELETE /api/Stores/{id}`; `defaultOrderType` only in the store editor |
| Price lists and price list items | Tenant data | Shared (probe) | `POST /api/PriceLists/SearchPriceLists`, `POST /api/PriceListItems/Search` | `POST /api/PriceLists/AddPriceList`, `AddPriceListItems`; delete with the GUI's `DELETE /api/internal/priceLists/{id}`: the public `DELETE /api/PriceLists/{id}` answers 200 and keeps the list |
| Product prices | On the product (`PUT /api/Prices/AddMany`) | Shared with the product they are stored on (no prices on the tenant to compare); `AddMany` for a product that does not exist answers 200 `updatedProductCount: 1` and stores nothing | `POST /api/Prices/Search` | `PUT /api/Prices/AddMany`, `DELETE /api/Prices` (array body) |
| Cost prices | Tenant data | Shared (probe) | `POST /api/CostPrices/Search` | `PUT /api/CostPrices/AddMany` (the amount field is `cost`), `DELETE /api/CostPrices` (array body) |
| Promotions | Tenant data | Shared (probe) | `POST /api/Promotions/Search`, `GET /api/Promotions/{id}` | `POST /api/Promotions` (needs `promotionData`; the 400 has no message), `DELETE /api/Promotions/{id}` |
| Campaigns | Tenant data | Shared (probe) | `POST /api/Campaigns/Search` | `POST /api/Campaigns` (status `Planning`, `Active`, `Completed` or `Archived`), `DELETE /api/Campaigns/{id}` |
| Vouchers | Tenant data | Shared (probe) | `POST /api/Vouchers/Search` | `PUT /api/Vouchers` (answers 201 with no id: search for it), `DELETE /api/Vouchers/{id}` |
| Gift cards | Tenant data | Unknown; no create endpoint | `POST /api/GiftCard/Search` | GUI `/orders/giftCards` |
| Customer groups | Tenant data | Shared (probe) | `POST /api/CustomerGroups/CustomerGroups/Search` | `PUT /api/CustomerGroups/CustomerGroups/Add`, `DELETE /api/CustomerGroups/CustomerGroups/{id}` |
| Property options | Tenant data | Shared (probe) | `POST /api/PropertyOptions/Search`, `GET /api/PropertyOptions/groups` | `POST /api/PropertyOptions`, `DELETE /api/PropertyOptions/{id}` |
| Cases | Tenant data | Shared (probe); a delete sets status `Deleted`, keeps the case readable by id and hides it from search | `POST /api/Cases/Search` | `POST`, `PUT /api/Cases`, `DELETE /api/Cases/{id}` |
| Projects and project types | Tenant data | Unknown; a project needs a project type, and project types have no delete endpoint | `POST /api/Projects/Search`, `GET /api/ProjectTypes/GetAll` | `GET /api/Projects/Create?projectTypeId=…`, `PATCH /api/ProjectTypes` |
| Subscriptions | Tenant data | Unknown; a subscription runs the workflow steps of its status | `POST /api/Subscriptions/Search` | `POST`, `PUT /api/Subscriptions` |
| Message templates | `/administration/notifications` | Shared (same ids) | GUI session `GET /api/internal/notification/Get` | GUI |
| API users, users, roles, access rights | `/administration/…` pages | Shared: one GUI login works on both; roles shared (same ids) | `GET /api/User/GetAll`, `GET /api/Role/GetAll` | GUI, `PUT /api/User` |
| Product categories, suppliers, cart templates, comments, deliveries, pick lists, inventory counts, reorder suggestions | Tenant data | Shared (same ids) | The controller's `Search` or `GET` | Public API |
| Orders, carts, products, customers, inventory, purchase orders | Tenant data | Shared | Public API | Public API |

Production is separate from Dev and Test in every row.

## Export and import

- Configuration → Export, tab JSON, lists most kinds of data (custom views, event subscriptions, notifications, stores, orders, products and more). Types such as custom views need their ids, one per line. Import overwrites documents with the same id, so export first.
- For settings, the backup is the JSON `scripts/settings.mjs` reads; the settings page's Version list shows every publish with author and diff.
- Data outside the settings JSON has no version list: back it up (export or a script's read) before changing it.

## Parity between environments

- Compare each row above, not only the settings. Leave each environment's own values: hosts, secrets, scheduled tasks (disabled outside one environment), the `environment` field and invites.
- Copy settings with a transform that edits the target's own settings, never with "Copy settings to test" (it replaces every Test setting, including hosts and keys). A market copied from another environment brings masked connector secrets: take the values from an existing market of the target.
- An older Production version drops fields it does not know when it saves; the diff after the save shows them.
