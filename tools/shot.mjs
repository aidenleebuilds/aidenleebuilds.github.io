// Full-page screenshots at the two sizes the brief gates every phase on.
import { serve } from './serve.mjs';
import { render } from '../test/browser.mjs';

const OUT = process.argv[2] ?? '.';
const SIZES = [{ name: 'desktop-1440x900', width: 1440, height: 900 },
                { name: 'phone-390x844', width: 390, height: 844 }];

const server = await serve(0, process.cwd());
for (const s of SIZES) {
  const file = `${OUT}/${s.name}.png`;
  await render(`${server.origin}/index.html`, { ...s, screenshot: file });
  console.log(`wrote ${file}`);
}
server.close();
