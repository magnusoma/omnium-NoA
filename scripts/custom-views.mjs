// Custom views through the GUI session.
//   node scripts/custom-views.mjs list <env> [context]
//   node scripts/custom-views.mjs copy <from-env> <to-env> <name>... [--context product] [--apply]
// copy writes the source's whole view to the target (same id) and verifies it; without --apply it only shows the diff.
import { diffPaths, getCustomView, listCustomViews, putCustomView } from './omnium.mjs';
import { openGui, openProfile } from './session.mjs';

const args = process.argv.slice(2).filter((arg) => arg !== '--apply');
const apply = process.argv.includes('--apply');
const contextIndex = args.indexOf('--context');
const viewContext = contextIndex >= 0 ? args.splice(contextIndex, 2)[1] : 'product';
const [command, ...rest] = args;

const browser = await openProfile();
try {
  if (command === 'list') {
    const [env, context = viewContext] = rest;
    const page = await openGui(browser, env);
    const views = await listCustomViews(page, context);
    console.log(`${env}: ${views.length} ${context} custom views`);
    for (const view of views) {
      console.log(`  ${view.name} | ${view.area} | ${view.isActive ? 'active' : 'inactive'} | ${(view.marketIds ?? []).join(',') || 'all markets'} | extension ${view.guiExtensionName ?? '-'}`);
    }
  } else if (command === 'copy') {
    const [from, to, ...names] = rest;
    if (!from || !to || !names.length) throw new Error('Usage: copy <from-env> <to-env> <name>... [--apply]');
    const source = await openGui(browser, from);
    const target = await openGui(browser, to);
    const sourceList = await listCustomViews(source, viewContext);
    const targetList = await listCustomViews(target, viewContext);
    for (const name of names) {
      const summary = sourceList.find((view) => view.name === name);
      if (!summary) { console.log(`${name}: not found on ${from}`); continue; }
      const view = await getCustomView(source, summary.id, viewContext);
      const existing = targetList.find((v) => v.id === view.id) ? await getCustomView(target, view.id, viewContext) : null;
      const strip = ({ created, modified, ...rest }) => rest;
      const changes = existing ? diffPaths(strip(existing), strip(view)) : ['new on ' + to];
      console.log(`${name}: ${changes.length ? changes.slice(0, 10).join('; ') + (changes.length > 10 ? ` … ${changes.length - 10} more` : '') : 'identical'}`);
      if (apply && changes.length) {
        await putCustomView(target, view);
        const after = await getCustomView(target, view.id, viewContext);
        console.log(`  ${JSON.stringify(strip(after)) === JSON.stringify(strip(view)) ? 'written and verified' : 'written, but differs when read back'}`);
      }
    }
    if (!apply) console.log('Dry run: add --apply to write');
  } else {
    throw new Error('Usage: list <env> [context] | copy <from-env> <to-env> <name>... [--context product] [--apply]');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
