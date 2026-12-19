// Page behaviour that is not the hook. The hook runs from an inline script in
// the <head> so it can never be stranded by a script that fails to arrive;
// everything slower than first paint lives here.
//
// Progressive enhancement, in that order:
//   1. No JS          -> every page is simply there. This file never runs.
//   2. Reduced motion -> this file runs, sees the preference, and does nothing.
//   3. Motion welcome -> sections ink in as you reach them.

(() => {
  const still = !('IntersectionObserver' in window)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) return;

  const root = document.documentElement;
  root.classList.add('js-reveal');

  const stagger = (el) => {
    el.querySelectorAll('[data-stagger] > *').forEach((child, i) => {
      child.style.setProperty('--i', String(Math.min(i, 12)));
    });
    // Plates are drawn from dozens of squares; ink them in by column so the
    // mark builds the way it would under a hand, not all at once.
    el.querySelectorAll('.plate-mark').forEach((mark) => {
      const cols = Number(getComputedStyle(mark).getPropertyValue('--cols')) || 10;
      [...mark.children].forEach((sq, i) => {
        sq.style.setProperty('--i', String((i % cols) + Math.floor(i / cols)));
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
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
