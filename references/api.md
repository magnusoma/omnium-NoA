# Omnium API: settings, test data and clean-up

Read this before calling the API.

## Calling it

`scripts/api.sh METHOD /path [body]` fetches a token and calls the API. The body is a file path or inline JSON. `OMNIUM_ENV` (`dev`, `test`, `prod`) picks the host, default Dev; `OMNIUM_API_BASE` overrides it. It reads `OMNIUM_API_CLIENT_ID` and `OMNIUM_API_CLIENT_SECRET` from the environment: export them in the same command, from where the project's `CLAUDE.md` says they are. The output is the body and then a line `HTTP <code>`; drop that line (`sed '$d'`) before parsing JSON.

## Reading settings

- `GET /api/Settings/TenantSettings` (everything, with `environment`), `/OrderTypes`, `/OrderSettings`, `/CustomerSettings` and `/Catalog` (every workflow step with what it does, the statuses it fits and its properties). Look a step up in the catalogue before changing a workflow.
- Every secret comes back as `•••`. `scripts/settings.mjs` reads the real values through the GUI (`references/settings.md`). There is no public write endpoint for settings or order types.

## Test data recipe (API)

Take the market, store and order type values from the live settings (`GET /api/Settings/TenantSettings`) or the project's `CLAUDE.md`.

1. `POST /api/Cart/CreateCart?marketId=<market>`
2. `POST /api/Cart/AddItemToCart?cartId=…&skuId=…&quantity=…&marketId=<market>&storeId=<store>&allowNoPriceItems=true` (query parameters, not a body)
3. `PATCH /api/Cart/{id}/PatchCart` with `orderType` (a new cart has none and the GUI shows the default type), `requestedDeliveryDate` / `followUpDate` (`YYYY-MM-DDT00:00:00Z`), and the customer and seller fields (`customerId`, `customerName`, `billingAddress`, `salesPersonId`, `salesPersonName`)
4. `POST /api/Cart/CreateOrderFromCart/{cartId}?orderType=<url-encoded order type>` (order type in the query, not the body; otherwise the order becomes the default type)
5. Status change: `POST /api/Orders/{id}/UpdateStatus` with `{"status":"<status>"}`.

Clean-up and bulk calls: `POST /api/Orders/Search` (`orderType`, `selectedMarkets: []`, `selectedStores: []`, `take`, `page`), `DELETE /api/Orders/{id}` (soft delete), `POST /api/Cart/Search` and `DELETE /api/Cart/{id}` (a cart that became an order answers 404), `DELETE /api/Inventory?warehouseIds=<code>` with a JSON array of skus, `DELETE /api/Products/DeleteMany` with a JSON array of ids, then `POST api/Inventory/RecalculateReservedInventory`. `POST /api/Products/SearchProducts` takes `{marketId, take, page}`.

## Verified behaviour

- Paging: `POST /api/Orders/Search` accepts at most `take` 100 (400 "pageSize to big"). `POST /api/PurchaseOrders/Search` counts pages from 1, `Cart/Search` and `Orders/Search` from 0. `Cart/Search` can return the same cart on two pages, so make ids unique before acting on them.
- Search lags writes by a few seconds: a cart created through the API is not found by `Cart/Search` straight away.
- Scroll endpoints for bulk reads: `POST /api/Products/Scroll`, `/api/Orders/Scroll`, `/api/PrivateCustomers/Scroll`, `/api/BusinessCustomers/Scroll`, each followed by `GET …/Scroll/{scrollId}` until a page is empty.
- Products: a product with no `marketIds` belongs to every market, and a market filter returns it. Search and scroll results leave `marketIds` out unless asked for: `excludedFields: {isEverythingExcluded: true}`, `includedFields: {specificFields: ['id', 'marketIds']}`. `PATCH /api/Products/PatchMany` with an `Id` and no `Language` writes to every language version and keeps the id; it moves `modified`, which reorders the GUI product list.
- Customers: `PATCH /api/PrivateCustomers/PatchManyPrivateCustomers` takes a JSON array (at most 100); `PATCH /api/BusinessCustomers/PatchManyBusinessCustomers` takes `{customers: [...]}` and is missing on Production, where `PATCH /api/BusinessCustomers/PatchBusinessCustomer` patches one customer. Both patches set `marketId`.
- Orders: `PATCH /api/Orders/{id}/PatchOrder` sets `marketId` but cannot set `completed` or `canceled`. `POST /api/Orders/Update?runWorkflow=false` with the full order sets them, and nothing else changes. The workflow steps `SetCompletedDate` and `SetCanceledDate` set them on a status change; `UpdateStatus` with `skipRunWorkflow: true` skips those steps, so the order gets no date. Each shipment's `orderStatusLog` lists every status with its timestamp, the source for a date set later. `completedFrom` / `completedTo` in the order search match only orders that have a completed date; the search has no filter on the canceled date.
- Purchase orders: `PATCH /api/PurchaseOrders/{id}` with `{id, marketId}`.
- Carts: deleting a cart that is already gone answers 404 "Cart does not exists".
- Stores: `PUT /api/Stores` with the whole store updates it but overwrites `created`; `POST /api/Stores` creates one (201). Both ignore `defaultOrderType`, which is set in the GUI store editor (store page, `...`, Rediger butikk, tab Innstillinger, Standard ordretype, Lagre butikk).
- Inventory: `POST /api/Inventory/Search` with `{warehouseCodes, isInStock, isScrollDisabled}` lists stock per sku.
- Event log: `POST /api/EventLog/Search` with `{eventLogModel: 'Product', createdFrom, take, page}` (take up to 1000) returns `userName` and `eventLogType` per event, which shows which users and integrations write a kind of object.
- Event subscriptions: `GET`, `POST`, `PUT /api/EventSubscriptions[/{id}]`. A request header named `X-Webhook-Secret` comes back with an empty value, and a `PUT` with that empty value keeps the stored secret; other header names such as `x-functions-key` come back in plain text. `isActive: false` pauses a subscription.
