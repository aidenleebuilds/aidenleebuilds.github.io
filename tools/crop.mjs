// Cuts a small window out of a source image, for the three doors on the hub.
//
//   node tools/crop.mjs
//
// The front page carried no images at all: three bordered rectangles with a
// line icon each, which is the plainest thing on the site and the thing a
// recruiter looks at longest. Each door shows a crop of the room behind it
// now, so the hub shows the work instead of naming it.
//
// Chrome does the cutting, the same way tools/cutout.mjs and tools/card.mjs
// use it: the source is laid into a frame of the exact shipped size with
// object-fit: cover, and the frame is photographed. `focus` is the
// object-position, so each crop can be aimed at the part worth seeing.
import { writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { serve } from './serve.mjs';
import { render } from '../test/browser.mjs';
import { content } from '../content.js';
import { CROP } from './sync.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FRAME = '.crop-frame.html';

const server = await serve(0, process.cwd());
let made = 0;

for (const door of content.home.doors) {
  if (!door.shot) continue;
  const { from, src, focus = 'center' } = door.shot;
  // The frame is a real file served from the project root rather than a data:
  // URL — a data: document has an opaque origin and never fetched the picture,
  // which quietly produced three identical empty crops.
  const frame = join(ROOT, FRAME);
  // The harness emulates a mobile viewport under 600px wide, and without this
  // the frame laid out at 980px and photographed the picture at 43%.
  await writeFile(frame, `<!doctype html>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
      html,body { margin:0; background:#0A0B0D; }
      img { display:block; width:${CROP.width}px; height:${CROP.height}px;
            object-fit:cover; object-position:${focus}; }
    </style>
    <img src="/${from}" alt="">`);

  await render(`${server.origin}/${FRAME}`, {
    width: CROP.width, height: CROP.height, fullPage: false,
    format: 'webp', quality: CROP.quality, screenshot: src,
    script: `(async () => {
      const img = document.querySelector('img');
      if (!img.complete) await img.decode();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return [img.naturalWidth, img.naturalHeight];
    })()`,
  });
  made++;
  console.log(`cut ${src} from ${from} (${focus})`);
}

await rm(join(ROOT, FRAME), { force: true });
server.close();
console.log(`${made} crop${made === 1 ? '' : 's'}`);
