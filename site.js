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

// ---- The address, taken in one click --------------------------------------
// content.js has said since round 3 why the address is printed under the
// button: "a mailto: on a machine with no mail client set up does nothing at
// all, silently — a reader on a locked-down work laptop has to be able to copy
// it instead." That reader still had to drag-select it by hand. One press now
// takes the whole thing.
//
// The control is built here rather than written into the page, so a reader
// with no script is never handed a button that cannot do anything — they get
// the same `user-select: all` paragraph they always did. And if the clipboard
// is refused, which on a locked-down laptop is exactly the reader this is for,
// it selects the address instead of claiming a copy that did not happen.
(() => {
  for (const note of document.querySelectorAll('.cta-note')) {
    const address = note.textContent.trim();
    if (!address) continue;

    const text = document.createElement('span');
    text.className = 'cta-copy-text';
    text.textContent = address;

    // The confirmation, drawn rather than written — in the same 48-unit
    // geometry, 2.5-unit stroke and square ends as every other mark here. It
    // carries no text, so the no-script page and this one still say exactly
    // the same words, which is a rule the whole site is held to.
    const tick = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    tick.setAttribute('class', 'icon cta-copy-tick');
    tick.setAttribute('viewBox', '0 0 48 48');
    tick.setAttribute('fill', 'none');
    tick.setAttribute('stroke', 'currentColor');
    tick.setAttribute('stroke-width', '2.5');
    tick.setAttribute('stroke-linecap', 'square');
    tick.setAttribute('stroke-linejoin', 'miter');
    tick.setAttribute('aria-hidden', 'true');
    tick.setAttribute('focusable', 'false');
    const stroke = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    stroke.setAttribute('d', 'M8 25l11 11L40 15');
    tick.append(stroke);

    const copy = document.createElement('button');
    copy.type = 'button';                 // never submit a form it may land in
    copy.className = 'cta-copy';
    copy.setAttribute('aria-label', `Copy email address ${address}`);
    copy.append(tick, text);

    const said = document.createElement('span');
    said.className = 'cta-copy-said';
    said.setAttribute('aria-live', 'polite');

    note.replaceChildren(copy, said);

    let timer;
    copy.addEventListener('click', async () => {
      clearTimeout(timer);
      try {
        // Throws synchronously where navigator.clipboard does not exist at
        // all, and rejects where it exists and is denied. Both land here.
        await navigator.clipboard.writeText(address);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(text);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        return;
      }
      copy.classList.add('is-copied');
      said.textContent = 'Copied';
      // Then hand the address back. A control stuck on "Copied" tells the next
      // reader nothing, and announces nothing the next time it is pressed.
      timer = setTimeout(() => {
        copy.classList.remove('is-copied');
        said.textContent = '';
      }, 2000);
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
