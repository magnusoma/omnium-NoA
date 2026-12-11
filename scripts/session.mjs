// Opens the skill's own browser profile, where the user's Omnium logins persist between runs.
import { chromium } from 'playwright';
import os from 'node:os';
import path from 'node:path';

export const PROFILE_DIR = path.join(os.homedir(), '.cache', 'omnium-skill', 'profile');

export const GUI_HOSTS = {
  dev: 'https://dev.omnium.no',
  test: 'https://test.omnium.no',
  prod: 'https://oms.omnium.no',
};

export function openProfile({ headless = true } = {}) {
  // INFO: The full Chromium (channel chromium) also in headless mode, as the headless shell does not fill in saved logins
  return chromium.launchPersistentContext(PROFILE_DIR, { channel: 'chromium', headless, viewport: { width: 1600, height: 1000 } });
}

/** Opens the GUI of an environment and returns the page, or throws when the profile is not logged in there. */
export async function openGui(context, env) {
  const host = GUI_HOSTS[env];
  if (!host) throw new Error(`Unknown environment "${env}", expected one of ${Object.keys(GUI_HOSTS).join(', ')}`);
  const page = await context.newPage();
  await page.goto(host + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle').catch(() => {});
  if (!page.url().startsWith(host)) await signInWithSavedLogin(page, host, env);
  return page;
}

/**
 * Clicks Sign in on Omnium's login page once the profile's saved login has filled in the fields. Never types
 * credentials: without a saved login the user logs in once with login.mjs.
 */
async function signInWithSavedLogin(page, host, env) {
  const notLoggedIn = `Not logged in to ${env}: run "node scripts/login.mjs ${env}" and save the login in the browser`;
  const password = page.locator('input[type=password]').first();
  await password.waitFor({ timeout: 15000 }).catch(() => {});
  if (!(await password.count())) throw new Error(notLoggedIn);
  // INFO: Chromium fills saved logins in shortly after the form appears
  await page.waitForFunction(() => [...document.querySelectorAll('input[type=password]')].some((input) => input.value), null, { timeout: 10000 }).catch(() => {});
  if (!(await password.inputValue())) throw new Error(notLoggedIn);
  await page.getByRole('button', { name: /^(sign in|logg inn)$/i }).first().click();
  await page.waitForURL((url) => url.href.startsWith(host), { timeout: 30000 }).catch(() => {});
  if (!page.url().startsWith(host)) throw new Error(notLoggedIn);
  await page.waitForLoadState('networkidle').catch(() => {});
}
