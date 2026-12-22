// Progress sent along by the app's old address.
//
// Saved progress belongs to the address it was saved at, so moving to a new
// domain would start everyone over. The old address puts what it has in the
// link instead: #/moved/<the saved record>. That part of a link never leaves
// the browser, so this is still progress kept on the device.

import * as store from './store.js';

/** Take in progress the link carries, if any, and drop it from the address. */
export function receiveProgress() {
  const [, sent] = location.hash.match(/^#\/moved\/(.+)$/) || [];
  if (!sent) return;
  try {
    store.mergeProgress(JSON.parse(decodeURIComponent(sent)));
  } catch {
    // A link that got cut short. What's already saved here is untouched.
  }
  history.replaceState(null, '', '#/learn');
}
