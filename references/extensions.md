# GUI extensions, how the GUI saves, and reacting to changes

Read this before building a gadget (an iframe GUI extension) or a webhook that writes to an order or cart someone may have open, and before choosing between order validation, event subscriptions and manual workflow steps.

## How the GUI holds and saves data

- GUI pages that edit an object (carts, orders, and by the same design products, customers and the rest) load it once and keep it in memory. They do not poll: a change made through the API (by a gadget, a webhook step, an event handler) shows only after a reload. Support confirmed there is no way to trigger a reload from outside. The exceptions: the order page reloads by itself while the order is in status queue (a status with "read-only during workflow"), and running a manual workflow step from Run workflow refreshes the page.
- Assume every GUI save sends the page's whole in-memory object and overwrites what changed through the API since the page loaded, unless tested otherwise for that save. Verified examples follow.
- Cart page: every GUI save sends the whole in-memory cart (`POST /api/internal/cart/updateCartCustomer`, `saveCart`, `ValidateCart`), so it overwrites every field changed through the API since the page loaded. Verified: `requestedDeliveryDate` and `followUpDate` set through the API went back to the old values when the customer was chosen in the GUI, and an order created afterwards had no dates.
- Order page: saving edited lines (`POST /api/internal/Order/updateOrderLines/`) did not overwrite an order field changed through the API (`followUpDate`), and the page showed the new value after the save. Other order saves are not verified.
- An iframe gadget on the page is just as stale: it shows what it loaded until the page reloads.
- Test a flow the way back office runs it: create the cart in the GUI, set values in the gadget, then make the GUI's own saves (customer, order type, create order). API-created test data never has a page open, so it misses these overwrites.

## Gadgets that write through the API

- After a successful save, send the Omnium window to the object's page so it loads what the gadget saved: `window.top.location.href = new URL('<page path>', document.referrer).href`, for example `/carts/cart/<id>`, `/orders/editorder/<id>` or `/product/editProduct/<id>`. A cross-origin iframe may set `window.top.location.href`, but it cannot call `reload()` or read the top window's URL.
- Take the Omnium origin from `document.referrer` (Omnium sends only the origin, for example `https://test.omnium.no/`) or `location.ancestorOrigins[0]`. Do not build the URL from a server-side admin URL: one deployment of the gadget often serves both Dev and Test (the iframe hosts are the same), and a fixed URL sends Test users to Dev.
- Extension areas seen on the order page: `EditOrderInline` (inline iframe), `editorderSidebarLeft` (iframe in the left column), `orderEditManage` (an item in the Manage menu, calls a webhook) and `orderContextMenu` (the `...` menu at the top right, calls a webhook). Carts have `cartInline`, products `productInline`. Extensions filter on `marketIds` and `tags`; tags do not apply when a custom view selects the extension.
- The payload each area sends is documented under embedded applications (`references/sources.md`).

## Reacting to changes: which mechanism

| Mechanism | Fires on | Can change the order | Shows in an open page |
| --- | --- | --- | --- |
| Order validation | GUI: opening an order, saving its lines | No (see below) | At once: popup and order info |
| Event subscription | Almost every create, update and workflow step, from the GUI, the API and workflows | Yes, through the API | Only after a reload |
| Webhook workflow step | A status transition | Yes, through `orderPatch` | Yes, after the workflow |
| Manual workflow step | A user choosing it under Run workflow | Yes, it runs a step | Yes, the page refreshes |

### Order validation

- `orderSettings.isOrderValidationEnabled` turns it on; `isOrderValidationOnOpenEnabled` also runs it when an order is opened. The connector: `{ name: 'webhookOrderValidator', type: 'webhook', implementations: ['IWebhookOrderValidator'], properties: [{ key: 'WebhookEndpoint', value: <url> }], host: <url> }`. With `host` alone, Omnium answers InternalServerError without calling the endpoint.
- The GUI posts the order to `api/internal/order/ValidateOrder/` on open and after `updateOrderLines`. Saves through the API and gadgets do not trigger it. It applies to the whole tenant: `enabledForMarkets` does not scope it, so return valid at once for orders that are not yours.
- Response: `{ isValidatedSuccessful, validationErrors: [{ message, validationType, errorCode }], validationWarnings: [...], validationMessage, value }`. Errors show as a popup and in the order info; warnings show only in the order info, with a warning icon. Neither is written to the order's `errors` list.
- `value` replaces the whole order, and a status set through it runs no workflow steps. Without `value` nothing changes. Never return `value` from a validator that only checks.
- It does not block a save or a status change. A slow endpoint does not block the GUI. An endpoint that fails shows "Webhook validation failed with status ..." on every open and edit, in every market.

### Event subscriptions

- Full API: `GET/POST /api/EventSubscriptions`, `GET/PUT/DELETE /api/EventSubscriptions/{id}` (PUT replaces the whole object), `POST /api/EventSubscriptions/{id}/Test`, `GET /api/EventSubscriptions/Filters` (the filter values the tenant accepts, and which filters each object type supports). Secrets come back null; leave them null on PUT to keep them.
- Subscriptions are tenant data, shared by Dev and Test: one list, one URL each. Events from both environments arrive at the same URL, and the payload has no environment field.
- The payload is an envelope, not the object: `eventId`, `operationId`, `className`, `subClassName` (the order type), `objectId` or `objectIds`, `category`, `status`, `market`, `storeId`, `user`, `userId`, `origin` (`METHOD /path`), `tags`. Read the object through the API. A test event has `operationId` 0.
- Operation ids tell where a change came from: 210104 lines updated in the GUI, 310100 order patched through the API, 310101 status updated through the API, 250xxx inventory changed in the GUI, 350002 inventory updated through the API. Every workflow step also sends an event (category `Workflow`, about 15 per status change), so filter on `categories` (for example `Updated`).
- Filters: `classNames`, `subClassNames`, `statuses`, `categories`, `markets`, `stores`, `warehouseCodes`, `includedTags`/`excludedTags`, `includedUserUpdates`/`excludedUserUpdates`, `excludedOrigins`, `properties`, `operationId` (one), `query`. Not every class supports every filter: check `supportsMarketFilter` and `supportsWarehouseFilter` per class in `/Filters`. Inventory supports neither, so a handler gets every inventory change in the tenant; its `objectIds` are `<skuId>_<warehouseCode>`.
- Exclude your own API user (`excludedUserUpdates`) so a handler's own writes do not trigger it again. A webhook that a subscription calls still raises an event with its own patch unless its user is excluded, so make its patches idempotent.
- `useQueueDelivery: true` delivers through a queue: usually within seconds; through an ngrok tunnel to a local server, the first event after a quiet period took about two minutes on two days. Retries: 3 attempts (after 1 s, 5 s and 15 s); a 2xx, 400 or 404 is not retried. The test endpoint once answered NotFound for a Workers endpoint that worked; retry before debugging.

### Manual workflow steps

- `orderSettings.availableManualWorkflowSteps` lists steps users can run from Run workflow on any order, whatever its status. A `ChangeStatus` step to a status runs that status's whole workflow.
- The menu lists every step whatever its filters; `enabledForMarkets`, `disabledForMarkets` and `enabledForTags` are applied when the step runs, and a filtered step runs nothing. Scope a step with a tag to keep it from running on orders it must not touch.
- The label is the step's `translateKey`, translated through the language texts; without a text the raw key shows.

## Store and market defaults for new carts

- A market's `defaultStoreId` is the store of new carts in that market (ahead of the customer's stores, not ahead of the user's own store context). A store's `defaultOrderType` (store editor → Innstillinger → Ordreinnstillinger → Standard ordretype) is the order type of new carts in that store.
- "Ny handlekurv" takes the market from the top-bar Markets or Stores picker, and the tenant's default market when nothing is selected; the store then follows the market's default store, and the order type the store's default.
- Choosing a store with a default order type on an existing cart makes the GUI ask "Oppdater ordretype?" (Ja/Nei) before it saves; the store change is saved only when the dialog is answered.
- `defaultOrderType` cannot be set through the API: `PATCH /api/Stores/PatchStore` has no such field and ignores it, and `PUT /api/Stores` and `POST /api/Stores/Update` answer 200 without storing it. The PUT and the Update also overwrote the store's `created` with the current time; saving the store in the GUI put the original back. Set it in the GUI.

