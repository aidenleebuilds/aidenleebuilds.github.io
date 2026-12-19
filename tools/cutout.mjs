// Turns a flat-artwork source with a white field into a real cutout.
//
//   node tools/cutout.mjs assets/source/mr-money-mascot.png assets/mr-money.png 600
//
// Round 2 faked this with `mix-blend-mode: multiply`, which only works on a
// light ground. Round 3 is black, so the white has to actually leave.
//
// The white is removed by flooding in from the edges rather than by thresholding
// the whole image, so a white highlight inside the artwork — an eye, a tooth —
// survives. Boundary pixels keep partial alpha, so the edge stays soft instead
// of going to staircase.
import { writeFile } from 'node:fs/promises';
import { serve } from './serve.mjs';
import { render } from '../test/browser.mjs';

const [src, out, width = '600'] = process.argv.slice(2);
if (!src || !out) {
  console.error('usage: node tools/cutout.mjs <source> <out.png> [width]');
  process.exit(1);
}

const KEY = `(async () => {
  const img = new Image();
  img.src = ${JSON.stringify('/' + src)};
  await img.decode();

  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, c.width, c.height);
  const d = id.data;
  const W = c.width, H = c.height;
  const at = (x, y) => (y * W + x) * 4;
  const isField = (i) => d[i] > 232 && d[i + 1] > 232 && d[i + 2] > 232;

  // Flood the white field in from every edge pixel.
  const seen = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) { stack.push([x, 0], [x, H - 1]); }
  for (let y = 0; y < H; y++) { stack.push([0, y], [W - 1, y]); }
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const p = y * W + x;
    if (seen[p]) continue;
    const i = at(x, y);
    if (!isField(i)) continue;
    seen[p] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }

  // Everything the flood reached goes fully clear; the ring just inside it
  // keeps alpha in proportion to how far from white it already was.
  let cleared = 0, feathered = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x, i = at(x, y);
      if (seen[p]) { d[i + 3] = 0; cleared++; continue; }
      const touchesField = (x > 0 && seen[p - 1]) || (x < W - 1 && seen[p + 1])
        || (y > 0 && seen[p - W]) || (y < H - 1 && seen[p + W]);
      if (!touchesField) continue;
      const bright = (d[i] + d[i + 1] + d[i + 2]) / 3;
      if (bright <= 200) continue;
      d[i + 3] = Math.round(255 * Math.min(1, (255 - bright) / 55));
      feathered++;
    }
  }
  ctx.putImageData(id, 0, 0);

  // Downscale to the shipping width in one high-quality step.
  const w = ${Number(width)};
  const h = Math.round(w * H / W);
  const o = document.createElement('canvas');
  o.width = w; o.height = h;
  const octx = o.getContext('2d');
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(c, 0, 0, w, h);

  return { data: o.toDataURL('image/png'), w, h,
           clearedPct: Math.round(100 * cleared / (W * H)), feathered };
})()`;

const server = await serve(0, process.cwd());
const { value } = await render(`${server.origin}/index.html`, { script: KEY });
server.close();

const bytes = Buffer.from(value.data.split(',')[1], 'base64');
await writeFile(out, bytes);
console.log(`wrote ${out} — ${value.w}x${value.h}, ${(bytes.length / 1024).toFixed(0)}KB, `
  + `${value.clearedPct}% of the source keyed out, ${value.feathered} edge pixels feathered`);
