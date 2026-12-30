// Page behaviour that is not the hook. The hook runs from an inline script in
// the <head> so it can never be stranded by a script that fails to arrive;
// everything slower than first paint lives here.
//
// Two independent jobs, because they answer to different readers:
//   • the picks are the index of a room. Every panel in the room is open, so
//     a pick is a jump down to one, and the row marks whichever panel is
//     being read. That is navigation, so it runs for everyone.
//   • the reveals ink panels and sections in as you reach them. That is
//     motion, so it checks first and does nothing when motion is unwelcome.
// With no JS at all, both degrade to the same page: every panel simply there,
// and the picks are ordinary anchors down to them.

// ---- The picks ------------------------------------------------------------
(() => {
  const list = document.querySelector('.picks');
  const panels = [...document.querySelectorAll('.panel')];
  if (!list || panels.length < 2) return;

  const picks = [...list.querySelectorAll('.pick')];
  const pickFor = new Map(picks.map((pick) => [pick.getAttribute('href').slice(1), pick]));

  const mark = (id) => {
    const target = pickFor.get(id);
    picks.forEach((pick) => {
      const on = pick === target;
      pick.classList.toggle('is-on', on);
      if (on) pick.setAttribute('aria-current', 'true');
      else pick.removeAttribute('aria-current');
    });
  };

  // Mark the panel being read. A band would leave the mark stale wherever no
  // panel happens to cross it — at the very top of the page, most of all — so
  // the mark is worked out from geometry: the last panel to have started above
  // the reading line, and the first panel before any of them has.
  let queued = false;
  const update = () => {
    queued = false;
    const line = innerHeight * 0.35;
    let current = panels[0];
    for (const panel of panels) {
      if (panel.getBoundingClientRect().top <= line) current = panel;
    }
    mark(current.id);
  };
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  update();
})();

// ---- The picks row, once it sticks ----------------------------------------
// The row is sticky in CSS alone, and works there with no script at all. Two
// things still need measuring, because CSS cannot do either:
//
//   • whether it is currently stuck. There is no selector for that state, so
//     an empty line rendered just above the bar is watched instead: when it
//     leaves the top of the screen the bar has caught, and it lays its ground
//     down so the panels do not show through it.
//   • how tall it is. A jump to a panel has to land the panel's title below
//     the bar rather than behind it, so the measured height is published as
//     --picks-h for the scroll-margin in styles.css to use.
(() => {
  const bar = document.querySelector('.picks-bar');
  const sentinel = document.querySelector('.picks-sentinel');
  if (!bar) return;

  const measure = () => {
    document.documentElement.style.setProperty('--picks-h', `${bar.offsetHeight}px`);
  };
  measure();
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(bar);
  else addEventListener('resize', measure);

  if (!sentinel || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(([entry]) => {
    bar.classList.toggle('is-stuck', !entry.isIntersecting);
  }, { threshold: 0 }).observe(sentinel);
})();

// ---- The still that becomes the talk --------------------------------------
// The play control is a real link to YouTube, so with no script it still takes
// a reader to the talk. With one, the click is taken here and the player is
// put in the still's place instead — which is also why nothing is requested
// from YouTube until someone actually asks: no player, no cookie, no request
// on a page that is mostly read by people who will never press it.
(() => {
  for (const figure of document.querySelectorAll('[data-video]')) {
    const play = figure.querySelector('.video-play');
    if (!play) continue;

    play.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();

      const frame = document.createElement('iframe');
      frame.className = 'video-frame';
      frame.src = `https://www.youtube-nocookie.com/embed/${figure.dataset.video}`
        + '?autoplay=1&rel=0';
      frame.title = figure.dataset.videoTitle || 'Video';
      frame.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';

      figure.replaceChildren(frame);
      figure.classList.remove('is-video');
      // The click came from a control that no longer exists, so focus would be
      // dropped back on the body. Hand it to the player instead.
      frame.focus({ preventScroll: true });
    });
  }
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
    // Panels are revealed too now that a room is one scroll rather than one
    // panel at a time — otherwise everything below the fold would play its
    // entrance to an empty seat.
    document.querySelectorAll('[data-reveal], .panels > .panel')
      .forEach((el) => observer.observe(el));
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();

// ---- Back to top ----------------------------------------------------------
// The link is href="#main" so it works with no script at all. With one, it
// goes to the true top rather than to the start of <main>, leaves no #main
// behind in the URL, and hands focus to the top of the page so a keyboard
// reader arrives where the button says they will — scrolling alone would move
// the view and leave their focus a thousand pixels down the room.
(() => {
  const link = document.querySelector('[data-to-top]');
  if (!link) return;
  const main = document.getElementById('main');

  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
    if (!main) return;
    main.setAttribute('tabindex', '-1');
    main.focus({ preventScroll: true });
    main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true });
  });
})();
