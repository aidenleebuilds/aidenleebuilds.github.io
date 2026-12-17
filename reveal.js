// Section reveals. Progressive enhancement, in that order:
//
//   1. No JS           -> the page is simply there. This file never runs.
//   2. Reduced motion  -> this file runs, sees the preference, and does nothing.
//   3. Motion welcome  -> sections wait below the fold and ink in as you reach them.
//
// The hiding lives behind the .js-reveal class on <html>, which only this file
// adds. Nothing ships pre-hidden, so a reader who never gets JS never loses a
// word of the page.

(() => {
  const root = document.documentElement;

  const still = !('IntersectionObserver' in window)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) return;

  root.classList.add('js-reveal');

  // Stagger children inside a group so a dense section lands row by row rather
  // than as one slab. Capped, so a long list never crawls.
  const stagger = (el) => {
    const group = el.querySelectorAll('[data-stagger] > *');
    group.forEach((child, i) => {
      child.style.setProperty('--i', String(Math.min(i, 12)));
    });
    // The plates are drawn from hundreds of squares; ink them in by column so
    // the mark builds the way it would under a hand, not all at once.
    el.querySelectorAll('.plate-mark').forEach((mark) => {
      const cols = Number(getComputedStyle(mark).getPropertyValue('--cols')) || 10;
      [...mark.children].forEach((sq, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        sq.style.setProperty('--i', String(col + row));
      });
    });
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      stagger(entry.target);
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);   // reveal once; never flicker back out
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });

  const start = () => {
    document.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el));
    // Anything already on screen at load has no scroll to wait for.
    document.querySelectorAll('.hero [data-stagger], .hero .plate-mark').forEach(() => {});
    stagger(document.querySelector('.hero') || document);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
