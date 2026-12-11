// Opens a visible window with the skill's profile on the given environments, so the user can log in.
// The window stays open until the user closes it; the logins remain in the profile.
import { GUI_HOSTS, openProfile } from './session.mjs';

const envs = process.argv.slice(2).length ? process.argv.slice(2) : ['dev', 'test'];
const context = await openProfile({ headless: false });
for (const env of envs) {
  const page = await context.newPage();
  await page.goto(GUI_HOSTS[env]);
}
console.log(`Log in on ${envs.join(', ')} in the window, then close it.`);
await new Promise((resolve) => context.on('close', resolve));
console.log('Window closed; logins are kept in the profile.');
