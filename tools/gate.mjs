// Deploy gate: refuses to ship while any fact is still a draft.
import { draftNodes } from '../content.js';

export function gate(content) {
  const blocking = draftNodes(content);
  return { ok: blocking.length === 0, blocking };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { content } = await import('../content.js');
  const { ok, blocking } = gate(content);
  if (ok) {
    console.log('Deploy gate: PASS — no DRAFT facts remain.');
  } else {
    console.error(`Deploy gate: BLOCKED — ${blocking.length} DRAFT fact(s) still on the page:\n`);
    for (const d of blocking) console.error(`  • ${d.path}\n    ${d.text}\n`);
    console.error('Supply these in content.js, run `npm run sync`, then deploy.');
    process.exit(1);
  }
}
