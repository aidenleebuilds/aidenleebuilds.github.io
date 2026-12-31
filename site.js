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

// ---- The light on the board -----------------------------------------------
// One light, and everything on the hub answers to the same one: the ground
// shows its grain where it falls, the chalk of his name warms and glows, a
// door's edge catches it on the side nearest the hand, and reaching for a door
// lifts the room behind it.
//
// Three gates, all of them hard: a script, a fine pointer, and a reader who has
// not asked for less motion. Nothing here is written into the page, so a phone
// downloads none of it, a no-script reader gets the page untouched, and there
// is nothing left at opacity 0 for anyone to find. The peek's picture is not
// requested until a pointer or a focus ring actually arrives.
(() => {
  const stage = document.querySelector('.front');
  if (!stage) return;                       // the hub only; a room is for reading
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const root = document.documentElement;
  const doors = [...stage.querySelectorAll('.door')];
  const chars = [...stage.querySelectorAll('.front-name .ch')];

  // One field, clipped to the board, holding both layers of the light.
  const field = document.createElement('div');
  field.className = 'lamp-field';
  const dust = document.createElement('div');
  dust.className = 'lamp-dust';
  field.append(dust);
  document.body.append(field);     // the light is the screen's, not <main>'s

  // The peek. One element, reused by whichever door is being reached for — and
  // built only where there is something to show. The 404 draws the same three
  // doors but asks for no pictures (it is served at paths that never existed,
  // so a relative one would point at a folder nobody has visited), and an <img>
  // standing ready with no src is simply a broken image.
  const peekable = doors.some((d) => d.dataset.peek);
  let peek = null, shot = null;
  if (peekable) {
    peek = document.createElement('div');
    peek.className = 'peek';
    shot = document.createElement('img');
    shot.decoding = 'async';
    peek.append(shot);
    stage.append(peek);
  }

  let open = null;
  const place = () => {
    if (!open || !peek) return;
    const d = open.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    peek.style.left = `${d.left - s.left + d.width / 2}px`;
    peek.style.top = `${d.top - s.top - 14}px`;
  };
  const show = (door) => {
    if (!peek || !door.dataset.peek) return;
    open = door;
    if (shot.getAttribute('src') !== door.dataset.peek) {
      shot.src = door.dataset.peek;                 // fetched on the first reach
      shot.alt = door.dataset.peekAlt || '';
    }
    place();
    peek.classList.add('is-on');
  };
  const hide = () => { peek?.classList.remove('is-on'); open = null; };

  for (const door of doors) {
    door.addEventListener('pointerenter', () => show(door));
    door.addEventListener('pointerleave', hide);
  }
  addEventListener('scroll', place, { passive: true });
  addEventListener('resize', place);

  // The lamp comes on over the middle of the board, then follows the hand.
  const first = stage.getBoundingClientRect();
  let mx = first.left + first.width / 2;
  let my = first.top + Math.min(320, first.height / 3);
  let gx = mx, gy = my, moved = false, radius = 150;

  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; moved = true; },
                   { passive: true });

  // A keyboard reader gets the same page, not a stripped one: the light goes
  // where focus goes, and the peek opens for it.
  addEventListener('focusin', (e) => {
    const el = e.target.closest('.door, .cta');
    if (!el || !stage.contains(el)) return;
    const b = el.getBoundingClientRect();
    mx = b.left + b.width / 2;
    my = b.top + b.height / 2;
    if (el.classList.contains('door')) show(el);
  });
  addEventListener('focusout', (e) => { if (e.target.closest('.door')) hide(); });

  const near = (x, y, b) => Math.hypot(x - (b.left + b.width / 2), y - (b.top + b.height / 2));

  const frame = () => {
    gx += (mx - gx) * 0.14;
    gy += (my - gy) * 0.14;
    // the field is fixed to the screen, so these are plain client coordinates
    root.style.setProperty('--lamp-x', `${gx}px`);
    root.style.setProperty('--lamp-y', `${gy}px`);
    // the lamp opens over the first second, then holds
    if (radius < 420) {
      radius = Math.min(420, radius + (420 - radius) * 0.045 + 1.2);
      root.style.setProperty('--lamp-r', `${radius.toFixed(1)}px`);
    }

    for (const c of chars) {
      const b = c.getBoundingClientRect();
      const d = near(gx, gy, b);
      c.style.setProperty('--lit', d < 300 ? ((1 - d / 300) ** 1.6).toFixed(3) : '0');
      // and the letters part as the hand passes under them
      if (moved) {
        const dx = mx - (b.left + b.width / 2);
        const dy = my - (b.top + b.height / 2);
        const dist = Math.hypot(dx, dy);
        const lift = dist < 190 ? (1 - dist / 190) ** 2 : 0;
        c.style.transform = lift
          ? `translate3d(${(-dx / 190) * 7 * lift}px,${-14 * lift}px,0)` : '';
      }
    }

    for (const door of doors) {
      const b = door.getBoundingClientRect();
      const d = near(gx, gy, b);
      door.style.setProperty('--rim', d < 420 ? (1 - d / 420).toFixed(3) : '0');
      door.style.setProperty('--rim-x', `${gx - b.left}px`);
      door.style.setProperty('--rim-y', `${gy - b.top}px`);
    }

    requestAnimationFrame(frame);
  };

  root.classList.add('lamp-in');
  requestAnimationFrame(frame);
  setTimeout(() => root.classList.remove('lamp-in'), 1400);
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
