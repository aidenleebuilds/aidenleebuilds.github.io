// Renders each share card and saves it as the picture an unfurled link shows.
// Run after changing a card or any of the words on one:
//
//   node tools/card.mjs
//
// The cards are generated from content.js like every other page here, so this
// is the step that makes the images agree with the site again. Which page uses
// which card is decided in sync.mjs; this only has to shoot them.
import { serve } from './serve.mjs';
import { render } from '../test/browser.mjs';
import { SHARE_CARDS } from './sync.mjs';

const SETTLE = `(async () => {
  await document.fonts.ready;
  await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return [document.documentElement.scrollWidth, document.documentElement.scrollHeight];
})()`;

const server = await serve(0, process.cwd());
let bad = 0;

for (const { source, image, width, height } of SHARE_CARDS) {
  const { value } = await render(`${server.origin}/${source}`,
    { width, height, screenshot: image, script: SETTLE });
  const [w, h] = value;
  if (w !== width || h !== height) {
    console.error(`${source} renders ${w}x${h}, not ${width}x${height} — the image will be cropped`);
    bad++;
    continue;
  }
  console.log(`wrote ${image} (${w}x${h}) from ${source}`);
}

server.close();
process.exit(bad ? 1 : 0);
