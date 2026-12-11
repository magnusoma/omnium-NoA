// Calls Omnium's internal GUI endpoints from a logged-in page (see session.mjs). Secrets stay in the script.

async function call(page, method, path, body) {
  return page.evaluate(
    async ({ method, path, body }) => {
      const response = await fetch(path, {
        method,
        headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await response.text();
      if (!response.ok) throw new Error(`${method} ${path} answered ${response.status}: ${text.slice(0, 200)}`);
      return text ? JSON.parse(text) : null;
    },
    { method, path, body },
  );
}

/** The root settings with real secret values (the public API masks them) and the ETag that guards a save. */
export const getSettings = (page) =>
  page.evaluate(async () => {
    const response = await fetch('/api/gui/TenantSettings/GetTenantSettings/');
    if (!response.ok) throw new Error(`GetTenantSettings answered ${response.status}`);
    return { settings: await response.json(), eTag: response.headers.get('x-etag') };
  });

/**
 * Validates and publishes a whole root settings object, as the settings JSON dialog does. The ETag from getSettings
 * makes the save fail when the settings changed in between.
 */
export async function publishSettings(page, settings, eTag, comment = null) {
  await call(page, 'POST', '/api/gui/TenantSettings/ValidateTenantSettings/', settings);
  await call(page, 'POST', '/api/gui/TenantSettings/SaveFullTenantSettingsDraft/', {
    tenantSettings: settings,
    comment,
    isPublished: true,
    copyToOtherEnvironment: false,
    eTag,
  });
}

/** Custom texts of one language store as "key;text" strings. */
export const getTexts = (page, language) => call(page, 'GET', `/api/internal/settings/tenantCustomLanguageSettings/${language}`);

/** Adds or changes texts ("key;text"); cannot remove a key. */
export const patchTexts = (page, language, tenantId, texts) =>
  call(page, 'PATCH', `/api/internal/settings/patchTenantCustomLanguageSettings/${language}?tenantId=${tenantId}`, texts);

export const listCustomViews = (page, context = 'product') => call(page, 'GET', `/api/Internal/CustomDashboards/GetAll/?context=${context}`);
export const getCustomView = (page, id, context = 'product') => call(page, 'GET', `/api/internal/CustomDashboards/${id}?context=${context}`);
/** Creates or updates a whole custom view by its id. */
export const putCustomView = (page, view) => call(page, 'PUT', '/api/internal/CustomDashboards/', view);

const SECRET_KEY = /secret|password|token|apikey|api_key|connectionstring|authorization|^key$/i;

/** Lists the paths that differ between two JSON values, with secret-looking values masked. */
export function diffPaths(before, after, path = '') {
  const isSecret = (p) => SECRET_KEY.test(p.split(/[.[\]]/).filter(Boolean).at(-1) ?? '') || /value$/.test(p) && /secret|key|auth/i.test(p);
  const show = (p, v) => (v === undefined ? '∅' : isSecret(p) ? '<secret>' : JSON.stringify(v)?.slice(0, 60).replace(/([?&]key=)[^&"]+/g, '$1***'));
  if (typeof before !== typeof after || Array.isArray(before) !== Array.isArray(after) || before === null || after === null || typeof before !== 'object') {
    return JSON.stringify(before) === JSON.stringify(after) ? [] : [`${path}: ${show(path, before)} → ${show(path, after)}`];
  }
  const keys = Array.isArray(before) ? [...Array(Math.max(before.length, after.length)).keys()] : [...new Set([...Object.keys(before), ...Object.keys(after)])];
  return keys.flatMap((key) => {
    const label = before?.[key]?.name ?? before?.[key]?.key ?? before?.[key]?.marketId ?? after?.[key]?.name ?? after?.[key]?.key;
    const sub = Array.isArray(before) ? `${path}[${label ?? key}]` : `${path}.${key}`;
    return diffPaths(before?.[key], after?.[key], sub);
  });
}
