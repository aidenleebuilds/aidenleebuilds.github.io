// Full-page screenshots at the two sizes the brief gates every phase on.
//
//   node tools/shot.mjs <outdir> [page.html ...]
//
// Waits for fonts, lazy images, the hook and the page entrance to finish first —
// otherwise the capture photographs a half-animated page and lies about the
// design.
import { serve } from './serve.mjs';
import { render } from '../test/browser.mjs';

const [out = '.', ...rest] = process.argv.slice(2);
const pages = rest.length ? rest
  : ['index.html', 'projects.html', 'experience.html', 'about.html', 'hobbies.html'];
const SIZES = [{ name: 'desktop-1440x900', width: 1440, height: 900 },
               { name: 'phone-390x844', width: 390, height: 844 }];

const SETTLE = `(async () => {
  for (const img of document.querySelectorAll('img[loading="lazy"]')) img.loading = 'eager';
  await document.fonts.ready;
  await Promise.all([...document.images].filter((i) => !i.complete)
    .map((i) => i.decode().catch(() => {})));

  // The hook owns the first three seconds of the front page. Wait it out, then
  // let the entrance it hands off to finish.
  const intro = document.querySelector('.intro');
  if (intro) await new Promise((r) => setTimeout(r, Number(intro.dataset.total) + 120));

  // Sections reveal as they are scrolled to, so a capture taken from the top
  // would photograph empty boxes. Walk the page first, then come back.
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
for (const page of pages) {
  const slug = page.replace(/\.html$/, '');
  for (const s of SIZES) {
    const file = `${out}/${slug}-${s.name}.png`;
    const { value } = await render(`${server.origin}/${page}`,
      { ...s, screenshot: file, script: SETTLE });
    console.log(`wrote ${file} (page height ${value}px)`);
  }
}
server.close();
