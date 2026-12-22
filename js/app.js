// Boot. Everything this file does is wiring — the work lives in the modules it
// pulls together:
//
//   router.js     hash -> view
//   chrome.js     the frame around the view: streak, tabs, rotation tip
//   lifecycle.js  what a view registers so navigating away stops it
//   updates.js    picking up a newly deployed version
//   handover.js   progress sent along by the app's old address
//
// See README for the rest of the layout.

import { unlockAudio } from './audio.js';
import { initOrientationTip, paintBuild, paintStreak } from './chrome.js';
import { receiveProgress } from './handover.js';
import { render } from './router.js';
import { registerServiceWorker } from './updates.js';

// First, so everything below sees the progress it brings.
receiveProgress();
initOrientationTip();

window.addEventListener('hashchange', render);
document.addEventListener('click', unlockAudio, { once: true });

if (!location.hash) location.hash = '#/learn';
render();
paintStreak();

registerServiceWorker();
// Shows nothing on a very first visit — there's no worker to ask yet — and the
// line appears from the next load on. Not worth waiting on registration for.
paintBuild();
