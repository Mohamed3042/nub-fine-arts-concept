/* ═══ 02-light.js ═══ */
/* Lights on, one system for the whole page.
   Every lamp-lit exhibit (.exhibit, .card) and the lit wall's top threshold (.lit-edge--top)
   switch on once, when they come into view: the hero's at load, the rest as you scroll.
   Exhibits that come into view together light one after another (right to left, in page
   order), --lights-stagger apart. Nothing re-runs when scrolling back.
   CSS keeps every light on unless html.js is set and the element lacks .is-lit, so with
   reduced motion, without JavaScript, or if this file fails, everything is simply lit. */
(function () {
  window.__nubLights = true;
  var targets = Array.prototype.slice.call(
    document.querySelectorAll('[data-room] .exhibit, [data-room] .card, .lit-edge--top'));
  if (!targets.length) return;

  function light(el) { el.classList.add('is-lit'); }

  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    targets.forEach(light);
    return;
  }

  var stagger = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lights-stagger')) || 160;
  var first = true;

  var io = new IntersectionObserver(function (entries) {
    var k = 0;
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      // the hero gets a longer, slower sequence at load; later rooms a short one
      el.style.setProperty('--d', Math.round((first ? 200 : 60) + k * (first ? stagger * 1.6 : stagger)) + 'ms');
      k += 1;
      light(el);
      io.unobserve(el);
    });
    if (k) first = false;
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });

  // Let the first paint show the dark room for a beat before the hero's lamps come on.
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      targets.forEach(function (el) { io.observe(el); });
    });
  });
})();

/* ═══ 03-scrollers.js ═══ */
/* Swipe rows (.hang__scroller, .dr-hang, .meidum__pan) carry tabindex="0" so a keyboard can
   scroll them on a phone. Where a row does not overflow (the desktop walls), it is not an
   extra tab stop. Re-checked when the viewport changes. */
(function () {
  var rows = Array.prototype.slice.call(document.querySelectorAll('.hang__scroller, .dr-hang, .meidum__pan'));
  if (!rows.length) return;
  function check() {
    rows.forEach(function (row) {
      var scrolls = /auto|scroll/.test(getComputedStyle(row).overflowX);
      if (scrolls && row.scrollWidth > row.clientWidth + 1) row.setAttribute('tabindex', '0');
      else row.removeAttribute('tabindex');
    });
  }
  check();
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(check, 150); });
  window.addEventListener('load', check);
})();

/* ═══ 11-header.js ═══ */
/* Header: compact once the hero has scrolled past */
(function () {
  var masthead = document.querySelector('[data-masthead]');
  var hero = document.querySelector('.hero');
  if (!masthead || !hero || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    masthead.classList.toggle('is-compact', !entries[0].isIntersecting);
  }, { rootMargin: '-55% 0px 0px 0px' });
  io.observe(hero);
})();

/* ═══ 13-programs.js ═══ */
/* Programs: department filter (aria-pressed) and the detail panel (<dialog>).
   Without JavaScript the cards link to the department texts listed under them. */
(function () {
  var section = document.getElementById('programs');
  if (!section) return;

  var cards = Array.prototype.slice.call(section.querySelectorAll('.card'));
  var buttons = Array.prototype.slice.call(section.querySelectorAll('.filter__btn'));

  // ── Filter: instant, no page jump ──
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var dept = btn.getAttribute('data-dept');
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      cards.forEach(function (card) {
        card.hidden = !(dept === 'all' || card.getAttribute('data-dept') === dept);
      });
    });
  });

  document.documentElement.classList.add('programs-filter');

  // ── Detail panel ── (without showModal the cards keep linking to the department texts)
  var panel = section.querySelector('[data-panel]');
  if (!panel || typeof panel.showModal !== 'function') return;

  var field = function (name) { return panel.querySelector('[data-panel-' + name + ']'); };
  var lastCard = null;

  function open(link) {
    var card = link.closest('.card');
    var dept = section.querySelector('.dept[data-dept="' + card.getAttribute('data-dept') + '"]');
    field('num').textContent = link.querySelector('.card__num').textContent;
    field('title').textContent = link.querySelector('.card__title').textContent;
    field('line').textContent = link.querySelector('.card__line').textContent;
    field('dept').textContent = dept.querySelector('.dept__name').textContent;
    // static, trusted markup from this page (keeps the <bdi> around "B-")
    field('study').innerHTML = dept.querySelector('[data-field="study"]').innerHTML;
    field('entry').innerHTML = dept.querySelector('[data-field="entry"]').innerHTML;

    var pic = link.querySelector('.card__pic').cloneNode(true);
    pic.removeAttribute('class');
    var img = pic.querySelector('img');
    img.loading = 'eager';
    img.sizes = '(min-width: 700px) 34rem, 100vw';
    pic.querySelector('source').sizes = img.sizes;
    var holder = field('pic');
    holder.replaceChildren(pic);

    lastCard = link;
    document.documentElement.classList.add('panel-open');
    panel.showModal();
    panel.querySelector('[data-panel-close]').focus();
  }

  function close() { if (panel.open) panel.close(); }

  cards.forEach(function (card) {
    var link = card.querySelector('[data-card]');
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', function (event) {
      event.preventDefault();
      open(link);
    });
  });

  panel.querySelector('[data-panel-close]').addEventListener('click', close);

  // A tap outside the sheet lands on the dialog element itself (its backdrop area). Close only
  // when the press both started and ended there, so a drag out of the sheet does not close it.
  var downOnBackdrop = false;
  panel.addEventListener('pointerdown', function (event) { downOnBackdrop = event.target === panel; });
  panel.addEventListener('click', function (event) {
    if (event.target === panel && downOnBackdrop) close();
    downOnBackdrop = false;
  });

  // Keep Tab inside the open panel: from its last control back to its first, and the reverse
  panel.addEventListener('keydown', function (event) {
    if (event.key !== 'Tab') return;
    var items = Array.prototype.filter.call(
      panel.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.getClientRects().length > 0; });
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  // Escape closes natively; 'close' fires for every route out
  panel.addEventListener('close', function () {
    document.documentElement.classList.remove('panel-open');
    if (lastCard) lastCard.focus();
  });

  // Everything is wired: the cards open the panel, so the department texts and card lines may hide.
  document.documentElement.classList.add('programs-ready');
})();

/* ═══ 17-admission.js ═══ */
/* Admission checker: three buttons pick the certificate track; the result region shows the
   matching plain result, and the plaques of programs closed to that track switch their lamps off.
   Without this script every result shows as plain text and every plaque is lit. */
(function () {
  var root = document.querySelector('[data-checker]');
  if (!root) return;
  var buttons = Array.prototype.slice.call(root.querySelectorAll('.checker__btn'));
  var result = root.querySelector('[data-checker-result]');
  var plaques = Array.prototype.slice.call(root.querySelectorAll('.lit-plaque'));
  // Which departments each track may enter (copy deck, section 3 and 7).
  var closed = { science: [], literary: ['decor'] };

  function choose(btn) {
    var track = btn.getAttribute('data-track');
    var source = root.querySelector('[data-result="' + track + '"] dd');
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
    if (source) {
      var p = document.createElement('p');
      p.className = 'checker__answer';
      p.innerHTML = source.innerHTML;
      result.replaceChildren(p);
    }
    root.setAttribute('data-track', track);
    plaques.forEach(function (pl) {
      var off = closed[track].indexOf(pl.getAttribute('data-dept')) !== -1;
      pl.classList.toggle('is-off', off);
    });
  }

  // Hidden copies of both answers share the live region's grid cell, so the board is always
  // as tall as the longest answer and nothing below it moves when a choice is made.
  var box = root.querySelector('[data-checker-box]');
  Array.prototype.forEach.call(root.querySelectorAll('[data-result] dd'), function (dd) {
    var s = document.createElement('p');
    s.className = 'checker__answer checker__sizer';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = dd.innerHTML;
    box.appendChild(s);
  });

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () { choose(btn); });
  });

  // Wired: show the buttons and the board, hide the plain answers.
  document.documentElement.classList.add('checker-ready');
})();
