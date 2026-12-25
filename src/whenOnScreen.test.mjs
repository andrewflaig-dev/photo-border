import assert from 'node:assert/strict';
import { test } from 'node:test';
import { whenOnScreen } from './whenOnScreen.ts';

test('saving waits in the background and continues once the app is back', async () => {
  let change;
  let removed = false;
  const appState = { currentState: 'background', addEventListener: (_, listener) => ((change = listener), { remove: () => (removed = true) }) };
  let done = false;
  const wait = whenOnScreen(appState).then(() => (done = true));
  change('inactive');
  await new Promise(setImmediate);
  assert.equal(done, false);
  change('active');
  await wait;
  assert.ok(removed);
});
test('saving does not wait while the app is on screen', async () => {
  for (const currentState of ['active', 'inactive']) await whenOnScreen({ currentState, addEventListener: () => assert.fail('should not wait') });
});
