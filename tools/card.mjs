// Renders share-card.html and saves it as the picture every unfurled link
// shows. Run after changing the card or any of the words on it:
//
//   node tools/card.mjs [outfile]
//
// The card is generated from content.js like everything else, so this is the
// step that makes the image agree with the site again.
import { serve } from './serve.mjs';
import { render } from '../test/browser.mjs';

const out = process.argv[2] ?? 'assets/share-card.png';
const server = await serve(0, process.cwd());

const SETTLE = `(async () => {
  await document.fonts.ready;
  await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return [document.documentElement.scrollWidth, document.documentElement.scrollHeight];
})()`;

const { value } = await render(`${server.origin}/share-card.html`,
  { width: 1200, height: 630, screenshot: out, script: SETTLE });
server.close();

const [w, h] = value;
if (w !== 1200 || h !== 630) {
  console.error(`card is ${w}x${h}, not 1200x630 — the image will be cropped`);
  process.exit(1);
}
console.log(`wrote ${out} (${w}x${h})`);
