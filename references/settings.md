# Omnium settings

Read this before reading, changing or comparing configuration.

## Reading and changing settings

- Two reads: `GET /api/Settings/TenantSettings` (API, every secret masked as `•••`) and the GUI's `GetTenantSettings` (real values, through `scripts/settings.mjs` or `getSettings` in `scripts/omnium.mjs`). An API read is therefore not a complete backup, and settings copied through the API carry `•••` literally.
- Change settings with `scripts/settings.mjs <env> <transform.mjs>`: the transform edits the object in code, the script prints a diff with secrets masked, and `--apply` publishes and reads back to verify. Publishing is two GUI calls, `ValidateTenantSettings` and then `SaveFullTenantSettingsDraft` with `{tenantSettings, comment, isPublished: true, copyToOtherEnvironment: false, eTag}`, where the ETag comes from the read's `x-etag` header. A stale ETag makes the save fail instead of overwriting someone else's change.
- Every publish is listed in the settings page's Version list (author, time, diff). Whether a version can be restored is not verified, so back up before publishing: save the read's JSON in the scratchpad.
- Mirror a change to another environment by running the same transform there, never with "Copy settings to test": that replaces every Test setting, including webhook hosts, extension URLs, gadget keys and market restrictions, and disables scheduled tasks.
- Finding a part of the settings: the hub at `/administration/administration?settingsPath=root|<group>|<leaf>` shows one part; its JSON is the root key with the leaf's name. What lives outside the settings JSON is in `references/data-map.md`.

## Settings that interact

- Shipment status: the badge on a shipment (`shipment.orderStatus`) changes only through workflow steps, so without a step it stays `New` while the order moves on. `UpdateShipmentStatus` (no properties) copies the order status onto the shipments on every transition and also works for custom status names; `ChangeShipmentOrderStatus` (`ToStatus`) does the same with an explicit value. Placed before `UpdateOrderLineReservedInventory`, `ChangeShipmentOrderStatus` left the lines unreserved in one test and `UpdateShipmentStatus` did not.
- Moving an order along inside the workflow: `ChangeStatus` steps with `enabledForTags` / `disabledForTags` (the way the Online order type does it) run the target status's own steps. A webhook step can tag the order and let `ChangeStatus` steps pick the status, instead of patching the status itself. Give a `ChangeStatus` step only `OrderStatus`: with `OrderType: None` it cleared the order type, and the next status change answered 500 "Could not update order".
- A webhook response deserialises enums as numbers: `shipmentsMergeMode: 'UpdateOnly'` is rejected ("Error exporting order"), `0` works. A webhook `orderPatch` can set `orderForm.shipments[].orderStatus` and the reserved fields of the shipment lines (`reservedInventory`, `reservedInventoryQuantity`) with `shipmentsMergeMode` UpdateOnly; the same patch sets the line on the order form.
- `UpdateOrderLineReservedInventory` marks a line reserved whenever stock is free, whatever the status, so Error and Cancelled orders can show reserved lines. The reserved totals are not affected: they are recalculated from the orders in statuses that count, and a recalculation left them unchanged.
- A `customView` extension needs both parts: the extension in `guiSettings.guiExtensions` and a custom view that selects it. Either one alone shows nothing.
- The dropdowns of the text stores list a market's language code; a language set up for one group of users stays editable in the GUI only while a market uses its code.
- A webhook step that answers with `orderPatch.status` sets the status without running the workflow steps of the new status. Steps on that status run only on an explicit transition (`POST /api/Orders/{id}/UpdateStatus`, or a status change in the GUI). The line reserved flag is set by `UpdateOrderLineReservedInventory`; a status counts in the reserved aggregate only when `isExcludedFromReservedInventory` is false.

## Custom views

A view has `area` (`ProductCreate`, `ProductQuickEdit`, `CartEdit`), `marketIds`, `guiExtensionName` (the `customView` extension it shows), `dashboardItems` (the fields; a default value is stored as `<Field>:omnium__defaultValue{<value>}`), `isActive` and `partitionKey` (`<tenant>_<context>`). A view copied unchanged keeps its id and works where an extension of that name exists.
