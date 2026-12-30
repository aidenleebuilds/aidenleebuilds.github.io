// Turns a brand logo supplied as flat artwork on white into one of this site's
// marks: a single blue silhouette on transparent, trimmed to its own ink.
//
//   node tools/logo.mjs assets/tedx.png assets/mark-tedx.png 320
//
// cutout.mjs floods the white in from the edges, which is right for artwork
// with white INSIDE it that has to survive — Mr. Money's eyes. A logo is the
// opposite case: the white inside a D or an E is the counter, and keeping it
// would fill the letter in solid. So alpha here comes from how far each pixel
// is from white, which drops every white out — enclosed or not — and keeps the
// anti-aliased edge as partial alpha instead of a staircase.
//
// Colour is then thrown away: every surviving pixel is set to --blue and only
// its alpha carries the shape. Four logos arrive in four different brand
// colours and have to leave as one mark, because the site has one accent and a
// recruiter should read these as a row of facts rather than a row of brands.
import { writeFile } from 'node:fs/promises';
import { serve } from './serve.mjs';
import { render } from '../test/browser.mjs';

// `crop` is x0,y0,x1,y1 as fractions of the source, applied before anything
// else. It is how a stacked lockup becomes just its symbol: 180 Degrees and
// the Red Cross both set their name under their mark, and at the size these
// run on the page that name is a smudge — while the panel's own title already
// says the organisation's name in full, so the symbol is the only part doing
// work. A wide wordmark like TEDx needs no crop and gets none.
const [src, out, width = '320', crop = '', blue = '#5C8CFF'] = process.argv.slice(2);
if (!src || !out) {
  console.error('usage: node tools/logo.mjs <source> <out.png> [width] [x0,y0,x1,y1] [#hex]');
  process.exit(1);
}
const box = crop ? crop.split(',').map(Number) : [0, 0, 1, 1];
if (box.length !== 4 || box.some((n) => !(n >= 0 && n <= 1))) {
  console.error('logo: crop must be four fractions between 0 and 1');
  process.exit(1);
}

const KEY = `(async () => {
  const img = new Image();
  img.src = ${JSON.stringify('/' + src)};
  await img.decode();

  const [bx0, by0, bx1, by1] = ${JSON.stringify(box)};
  const sx = Math.round(bx0 * img.width), sy = Math.round(by0 * img.height);
  const sw = Math.round((bx1 - bx0) * img.width);
  const sh = Math.round((by1 - by0) * img.height);

  const c = document.createElement('canvas');
  c.width = sw; c.height = sh;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  const id = ctx.getImageData(0, 0, c.width, c.height);
  const d = id.data;
  const W = c.width, H = c.height;

  const hex = ${JSON.stringify(blue)};
  const R = parseInt(hex.slice(1, 3), 16);
  const G = parseInt(hex.slice(3, 5), 16);
  const B = parseInt(hex.slice(5, 7), 16);

  // How far from white a pixel is, by its least channel: black and a saturated
  // red both read as fully inked, a pale tint reads as nearly gone. /0.85 so
  // anything already close to solid finishes solid rather than at 96%, which
  // is what keeps a mid-green globe from shipping see-through.
  let inked = 0;
  for (let i = 0; i < d.length; i += 4) {
    const src = d[i + 3] / 255;                       // respect a source alpha
    const min = Math.min(d[i], d[i + 1], d[i + 2]);
    const a = Math.min(1, (1 - min / 255) / 0.85) * src;
    d[i] = R; d[i + 1] = G; d[i + 2] = B;
    d[i + 3] = Math.round(a * 255);
    if (a > 0.5) inked++;
  }
  ctx.putImageData(id, 0, 0);

  // Trim to the ink. A logo arrives inside whatever white margin its PNG was
  // saved with, and those margins differ per file — left alone, three marks
  // set to the same width would read at three different sizes.
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (d[(y * W + x) * 4 + 3] < 12) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) throw new Error('logo: nothing survived the key — is the source on white?');
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;

  const w = ${Number(width)};
  const h = Math.round(w * ch / cw);
  const o = document.createElement('canvas');
  o.width = w; o.height = h;
  const octx = o.getContext('2d');
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(c, x0, y0, cw, ch, 0, 0, w, h);

  return { data: o.toDataURL('image/png'), w, h,
           trimmed: [W, H, cw, ch], inkedPct: Math.round(100 * inked / (W * H)) };
})()`;

const server = await serve(0, process.cwd());
const { value } = await render(`${server.origin}/index.html`, { script: KEY });
server.close();

const bytes = Buffer.from(value.data.split(',')[1], 'base64');
await writeFile(out, bytes);
const [sw, sh, cw, ch] = value.trimmed;
console.log(`wrote ${out} — ${value.w}x${value.h}, ${(bytes.length / 1024).toFixed(0)}KB, `
  + `trimmed ${sw}x${sh} to ${cw}x${ch}, ${value.inkedPct}% inked`);
