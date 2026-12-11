// Changes the root settings of an environment through a transform module, shows the diff and publishes with --apply.
//   node scripts/settings.mjs <dev|test|prod> <transform.mjs> [--apply]
// The transform exports default (settings, { env }) => settings, and may change the object in place.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { diffPaths, getSettings, publishSettings } from './omnium.mjs';
import { openGui, openProfile } from './session.mjs';

const [env, transformFile] = process.argv.slice(2);
const apply = process.argv.includes('--apply');
if (!env || !transformFile) throw new Error('Usage: node scripts/settings.mjs <dev|test|prod> <transform.mjs> [--apply]');
const transform = (await import(pathToFileURL(path.resolve(transformFile)).href)).default;

const context = await openProfile();
try {
  const page = await openGui(context, env);
  const { settings: before, eTag } = await getSettings(page);
  console.log(`${env}: environment ${before.environment}, tenant ${before.tenantId}`);
  const after = (await transform(structuredClone(before), { env })) ?? before;
  const changes = diffPaths(before, after);
  console.log(changes.length ? changes.join('\n') : 'No changes');
  if (apply && changes.length) {
    await publishSettings(page, after, eTag);
    const remaining = diffPaths(after, (await getSettings(page)).settings).filter((line) => !line.startsWith('.modified'));
    console.log(remaining.length ? `Published, but these differ afterwards:\n${remaining.join('\n')}` : 'Published and verified');
  } else if (changes.length) {
    console.log('Dry run: add --apply to publish');
  }
} finally {
  await context.close();
}
