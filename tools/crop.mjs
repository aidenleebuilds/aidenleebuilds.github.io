// Cuts the small picture each door shows when you reach for it.
//
//   node tools/crop.mjs
//
// The hub is three bordered doors on black. Reaching for one lifts a crop of
// the room behind it — Spoka's own screen, a slide from the Duolingo deck, him
// on the TEDx stage — pinned above the door and gone when you leave. It is the
// work, shown only to a reader who asks, so the page stays as quiet as it is.
//
// Chrome does the cutting, the same way tools/cutout.mjs and tools/card.mjs
// already use it: the source is laid into a frame of the exact shipped size
// with object-fit: cover, and the frame is photographed. `focus` is the
// object-position, so each cut can be aimed at the part worth seeing.
import { writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { serve } from './serve.mjs';
import { render } from '../test/browser.mjs';
import { content } from '../content.js';
import { PEEK } from './sync.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FRAME = '.crop-frame.html';

const server = await serve(0, process.cwd());
let made = 0;

for (const door of content.home.doors) {
  if (!door.shot) continue;
  const { from, src, focus = 'center' } = door.shot;

  // A real file served from the project root, not a data: URL — a data:
  // document has an opaque origin and never fetches the picture, which
  // quietly produces an empty crop. And the harness emulates a mobile
  // viewport under 600px wide, so the frame has to say it is device-width or
  // it lays out at 980 and the picture is photographed at half size.
  const frame = join(ROOT, FRAME);
  await writeFile(frame, `<!doctype html>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
      html,body { margin:0; background:#0A0B0D; }
      img { display:block; width:${PEEK.width}px; height:${PEEK.height}px;
            object-fit:cover; object-position:${focus}; }
    </style>
    <img src="/${from}" alt="">`);

  await render(`${server.origin}/${FRAME}`, {
    width: PEEK.width, height: PEEK.height, fullPage: false,
    format: 'webp', quality: PEEK.quality, screenshot: src,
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
