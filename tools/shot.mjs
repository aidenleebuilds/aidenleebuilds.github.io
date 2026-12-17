// Full-page screenshots at the two sizes the brief gates every phase on.
// Waits for fonts, lazy images and the hero entrance to finish first — otherwise
// the capture shows a half-animated page and lies about the design.
import { serve } from './serve.mjs';
import { render } from '../test/browser.mjs';

const OUT = process.argv[2] ?? '.';
const SIZES = [{ name: 'desktop-1440x900', width: 1440, height: 900 },
               { name: 'phone-390x844', width: 390, height: 844 }];

const SETTLE = `(async () => {
  for (const img of document.querySelectorAll('img[loading="lazy"]')) img.loading = 'eager';
  await document.fonts.ready;
  await Promise.all([...document.images].filter((i) => !i.complete)
    .map((i) => i.decode().catch(() => {})));

  // Sections reveal as they are scrolled to, so a capture taken from the top
  // would photograph four empty boxes. Walk the whole page first to trigger
  // every observer, then come back and let the motion finish.
  const step = Math.round(innerHeight * 0.75);
  for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
    window.scrollTo({ top: y, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 60));
  }
  window.scrollTo({ top: 0, behavior: 'instant' });

  await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})));
  await new Promise((r) => setTimeout(r, 250));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return document.documentElement.scrollHeight;
})()`;

const server = await serve(0, process.cwd());
for (const s of SIZES) {
  const file = `${OUT}/${s.name}.png`;
  const { value } = await render(`${server.origin}/index.html`,
    { ...s, screenshot: file, script: SETTLE });
  console.log(`wrote ${file} (page height ${value}px)`);
}
server.close();
