// Back-office steps in the Omnium GUI, found by role, label and visible text rather than coordinates.
// Labels are matched in Norwegian and English, since the GUI language follows the user.

const exact = (text) => new RegExp(`^\\s*(${text})\\s*$`, 'i');

/** Picks one market in the top-bar picker; new carts and lists follow it. */
export async function selectMarket(page, market) {
  await page.waitForLoadState('networkidle').catch(() => {});
  const picker = page.locator('.multiselect').filter({ has: page.locator('input[aria-placeholder="Markeder"]') });
  const chosen = async () => (await picker.locator('.multiselect-tag').allInnerTexts()).map((t) => t.trim());
  if ((await chosen()).join() === market) return;
  const clear = picker.locator('.multiselect-clear');
  if (await clear.isVisible().catch(() => false)) await clear.click();
  await picker.locator('input.multiselect-tags-search').click({ force: true });
  await page.getByRole('option').filter({ hasText: exact(market) }).filter({ visible: true }).first().click();
  // INFO: Escape cancels the choice; clicking outside the picker keeps it
  await page.locator('h1').first().click();
  await picker.locator('.multiselect-tag').filter({ hasText: market }).filter({ visible: true }).first().waitFor();
}

/** Creates a cart in the market and returns its id; the new cart is the active one. */
export async function newCart(page, market) {
  await page.goto(`${new URL(page.url()).origin}/carts`, { waitUntil: 'domcontentloaded' });
  await selectMarket(page, market);
  await page.getByText(exact('Ny handlekurv|New cart')).first().click();
  await page.waitForURL(/\/carts\/cart\//);
  await page.getByPlaceholder(/Søk i produkter|Search products/).waitFor();
  return page.url().split('/').pop();
}

/** Searches the cart's product list and returns how many products match. */
export async function searchProducts(page, query) {
  const input = page.getByPlaceholder(/Søk i produkter|Search products/);
  await input.fill(query);
  // INFO: A search without hits sometimes shows no message at all, so wait for the search response, not a text
  const response = page.waitForResponse((r) => /product/i.test(r.url()) && /search/i.test(r.url()) && r.request().method() === 'POST', { timeout: 30000 });
  await input.press('Enter');
  await response;
  await page.waitForLoadState('networkidle').catch(() => {});
  const shown = await page.getByText(/Viser \d+ av \d+ produkter|Showing \d+ of \d+/).first().textContent({ timeout: 2000 }).catch(() => null);
  const count = shown?.match(/av (\d+)|of (\d+)/);
  return count ? Number(count[1] ?? count[2]) : 0;
}

/** Adds one unit of the product whose title is `title` from the current search result. */
export async function addProduct(page, title) {
  const row = page.locator(`xpath=//*[normalize-space(text())="${title}"]/ancestor::*[.//*[@role="button" and normalize-space(.)="+"]][1]`);
  await row.getByRole('button', { name: '+' }).first().click();
  await page.getByText(/Handlekurven er tom|The cart is empty/).waitFor({ state: 'detached', timeout: 15000 });
}

/** Chooses a private or business customer through the Kunde panel. */
export async function chooseCustomer(page, { kind = 'private', search, option }) {
  const select = page.locator('.c-panel__header').filter({ hasText: /Kunde|Customer/ }).locator('.btn').filter({ hasText: exact('Velg|Select') });
  await select.filter({ visible: true }).first().click();
  const label = kind === 'business' ? 'Søk etter bedriftskunder' : 'Søk etter privatkunder';
  const target = page.locator(`input[aria-placeholder="${label}"], input[placeholder="${label}"]`).filter({ visible: true }).first();
  await target.click();
  await page.keyboard.type(search, { delay: 60 });
  await page.getByRole('option').filter({ hasText: option }).filter({ visible: true }).first().click();
  await page.getByRole('button', { name: exact('Bruk|Use') }).filter({ visible: true }).last().click();
  await page.waitForLoadState('networkidle').catch(() => {});
}

export async function openOrderDetailsTab(page) {
  await page.getByText(exact('Ordredetaljer|Order details')).first().click();
  await page.waitForLoadState('networkidle').catch(() => {});
}

/** What back office sees on the cart: order type, market, cart errors, whether an order can be created, and gadgets. */
export async function cartState(page) {
  const info = await page.evaluate(() => {
    const text = document.body.innerText;
    const field = (label) => (text.match(new RegExp(`${label}\\n([^\\n]*)`)) || [])[1]?.trim() ?? null;
    const errorBlock = (text.match(/Handlekurven har feil\n([\s\S]*?)(?:\n\n|Aktiver handlekurv|Opprett ordre)/) || [])[1];
    return { orderType: field('Ordretype'), market: field('Marked'), errors: errorBlock ? errorBlock.split('\n').map((s) => s.trim()).filter(Boolean) : [] };
  });
  const create = page.getByRole('button', { name: exact('Opprett ordre|Create order') }).filter({ visible: true }).first();
  const gadgets = page.frames().slice(1).map((frame) => frame.url().split('?')[0]);
  return { ...info, canCreateOrder: (await create.count()) ? await create.isEnabled() : false, gadgets };
}

/** Waits for the gadget iframe whose URL contains `urlPart` and returns its frame. */
export async function gadgetFrame(page, urlPart, timeout = 20000) {
  const deadline = Date.now() + timeout;
  let frame;
  while (!(frame = page.frames().find((f) => f.url().includes(urlPart))) && Date.now() < deadline) await page.waitForTimeout(500);
  if (!frame) throw new Error(`No gadget with "${urlPart}" in its URL on ${page.url()}; gadgets on the page: ${page.frames().slice(1).map((f) => f.url().split('?')[0]).join(', ') || 'none'}`);
  await frame.waitForLoadState('networkidle').catch(() => {});
  return frame;
}

/** Creates the order with the GUI's own button and confirmation, and returns the order id. */
export async function createOrder(page) {
  await page.getByRole('button', { name: exact('Opprett ordre|Create order') }).filter({ visible: true }).first().click();
  await page.getByRole('button', { name: exact('Ja, jeg er sikker|Yes, I am sure') }).filter({ visible: true }).first().click();
  await page.waitForURL(/\/orders\/editorder\//, { timeout: 30000 });
  return page.url().split('/').pop();
}
