// Custom texts (language stores) through the GUI session.
//   node scripts/texts.mjs list <env> <language>
//   node scripts/texts.mjs copy <from-env> <to-env> <language> [--apply]      adds or changes the keys that differ
//   node scripts/texts.mjs set <env> <language> <key=text>... [--apply]
// Texts can be added and changed, never removed, through this endpoint.
import { getSettings, getTexts, patchTexts } from './omnium.mjs';
import { openGui, openProfile } from './session.mjs';

const apply = process.argv.includes('--apply');
const [command, ...rest] = process.argv.slice(2).filter((arg) => arg !== '--apply');
const toMap = (list) => new Map(list.map((entry) => [entry.slice(0, entry.indexOf(';')), entry.slice(entry.indexOf(';') + 1)]));

async function write(page, language, entries) {
  if (entries.some(([, text]) => text.includes(';'))) throw new Error('A text contains ";", which the endpoint splits on; use U+037E instead');
  const { settings } = await getSettings(page);
  await patchTexts(page, language, settings.tenantId, entries.map(([key, text]) => `${key};${text}`));
  const after = toMap(await getTexts(page, language));
  const missing = entries.filter(([key, text]) => after.get(key) !== text);
  console.log(missing.length ? `Written, but these differ afterwards: ${missing.map(([key]) => key).join(', ')}` : `Written and verified (${entries.length})`);
}

const browser = await openProfile();
try {
  if (command === 'list') {
    const [env, language] = rest;
    const texts = toMap(await getTexts(await openGui(browser, env), language));
    console.log(`${env} ${language}: ${texts.size} custom texts`);
    for (const [key, text] of texts) console.log(`  ${key} = ${text}`);
  } else if (command === 'copy') {
    const [from, to, language] = rest;
    const source = toMap(await getTexts(await openGui(browser, from), language));
    const targetPage = await openGui(browser, to);
    const target = toMap(await getTexts(targetPage, language));
    const changes = [...source].filter(([key, text]) => target.get(key) !== text);
    const onlyTarget = [...target.keys()].filter((key) => !source.has(key));
    for (const [key, text] of changes) console.log(`  ${key}: ${target.has(key) ? JSON.stringify(target.get(key)) : '∅'} → ${JSON.stringify(text)}`);
    if (onlyTarget.length) console.log(`  only on ${to} (left as is): ${onlyTarget.join(', ')}`);
    if (!changes.length) console.log(`${language}: identical on ${from} and ${to}`);
    else if (apply) await write(targetPage, language, changes);
    else console.log('Dry run: add --apply to write');
  } else if (command === 'set') {
    const [env, language, ...pairs] = rest;
    const entries = pairs.map((pair) => [pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1)]);
    for (const [key, text] of entries) console.log(`  ${key} → ${JSON.stringify(text)}`);
    if (apply) await write(await openGui(browser, env), language, entries);
    else console.log('Dry run: add --apply to write');
  } else {
    throw new Error('Usage: list <env> <language> | copy <from-env> <to-env> <language> [--apply] | set <env> <language> <key=text>... [--apply]');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
