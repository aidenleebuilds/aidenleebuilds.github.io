// Page behaviour that is not the hook. The hook runs from an inline script in
// the <head> so it can never be stranded by a script that fails to arrive;
// everything slower than first paint lives here.
//
// Two independent jobs, because they answer to different readers:
//   • the picks turn a stack of panels into one panel at a time. That is
//     navigation, so it runs for everyone, reduced motion included.
//   • the reveals ink sections in as you reach them. That is motion, so it
//     checks first and does nothing when motion is not welcome.
// With no JS at all, neither runs: every panel is simply there.

// ---- The picks ------------------------------------------------------------
(() => {
  const list = document.querySelector('.picks');
  const panels = [...document.querySelectorAll('.panel')];
  if (!list || panels.length < 2) return;

  const picks = [...list.querySelectorAll('.pick')];
  const idOf = (a) => a.getAttribute('href').slice(1);

  list.setAttribute('role', 'tablist');
  picks.forEach((pick) => {
    pick.setAttribute('role', 'tab');
    pick.setAttribute('aria-controls', idOf(pick));
  });
  panels.forEach((panel) => {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('tabindex', '0');
    panel.setAttribute('aria-labelledby', `pick-${panel.id}`);
  });

  const show = (id, { focus = false, push = true } = {}) => {
    const target = picks.find((p) => idOf(p) === id) ?? picks[0];
    const wanted = idOf(target);
    picks.forEach((pick) => {
      const on = pick === target;
      pick.classList.toggle('is-on', on);
      pick.setAttribute('aria-selected', String(on));
      // Only the open tab is in the tab order; the arrow keys walk the rest.
      pick.setAttribute('tabindex', on ? '0' : '-1');
    });
    panels.forEach((panel) => { panel.hidden = panel.id !== wanted; });
    if (push) history.replaceState(null, '', `#${wanted}`);
    if (focus) target.focus();
  };

  list.addEventListener('click', (ev) => {
    const pick = ev.target.closest('.pick');
    if (!pick) return;
    ev.preventDefault();
    show(idOf(pick));
  });

  list.addEventListener('keydown', (ev) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
    const jump = ev.key === 'Home' ? 0 : ev.key === 'End' ? picks.length - 1 : null;
    if (step === undefined && jump === null) return;
    ev.preventDefault();
    const here = picks.findIndex((p) => p.classList.contains('is-on'));
    const next = jump !== null ? jump : (here + step + picks.length) % picks.length;
    show(idOf(picks[next]), { focus: true });
  });

  // A link straight to one panel opens that panel, here and on every later
  // back/forward step.
  const fromHash = () => show(location.hash.slice(1) || idOf(picks[0]), { push: false });
  addEventListener('hashchange', fromHash);
  fromHash();
})();

// ---- The reveals ----------------------------------------------------------
(() => {
  const still = !('IntersectionObserver' in window)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) return;

  document.documentElement.classList.add('js-reveal');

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
