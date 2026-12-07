/* GeoGrain project page: gallery (dataset picker, tile strips in carousels, compare dialog with a choice of both
 * sides) with deferred tile loading. Vanilla JS, no dependencies.
 * Runs after family.js (nav, hero, tabs, tables, lightbox, BibTeX), whose helpers it takes from window.Family.
 * Every module is opt-in through markup and silently does nothing when its markup is absent.
 * Built on the PanBase page's gallery script (itself from the GeoCR page), without its error maps and crops:
 * every GeoGrain tile is a whole generated image. */
(function () {
  'use strict';

  var F = window.Family;
  var $ = F.$, $$ = F.$$;
  var openDialog = F.openDialog, wireDialog = F.wireDialog, closeDialog = F.closeDialog;

  var ICON = {
    close: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    prev: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>',
    next: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>',
    split: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/></svg>'
  };

  /* ------------------------------------------------------------------
   * Deferred media.  <img data-src> inside [data-defer-media] is only
   *     requested once the block comes near the viewport (1500 px ahead,
   *     so on a desktop screen it starts with the page).  Then the current
   *     example of every tab panel is loaded, the one on screen first, so a
   *     tab switch never shows an empty tile; a moment later the examples
   *     either side of each current one follow, so the arrows never do
   *     either.  The rest load as the reader moves through them.
   * ------------------------------------------------------------------ */
  var deferRoots = [];
  function isShown(el, root) {
    for (var node = el; node && node !== root; node = node.parentElement) {
      if (node.hidden) return false;
      if (node.classList.contains('carousel-slide') && !node.classList.contains('is-active')) return false;
    }
    return true;
  }
  /* Load an image, hidden (.is-loading) until it has arrived. Every gallery file exists as AVIF
   * (about a quarter of the JPEG, visually identical) and as JPEG: the AVIF is tried first where
   * the browser supports it, and its JPEG if it fails. A failed request (GitHub Pages answers 429
   * for a few minutes when one address sends too many) is retried after 2, 4, 8, 16 and 32 s;
   * until then the image stays hidden instead of showing a broken-image icon. The tiles of an
   * example share one sheet, so they share one request, and so do their retries. */
  function candidates(jpg) {
    return F.avifOK() ? [F.avifUrl(jpg), jpg] : [jpg];
  }
  function loadWithRetry(img, urls, done) {
    var tries = 0, key = urls[urls.length - 1];        // the request is known by its JPEG
    urls = urls.slice();
    img._want = key;
    img.classList.add('is-loading');
    img.onload = function () {
      if (img._want !== key) return;
      img.classList.remove('is-loading');
      if (done) done();
    };
    img.onerror = function () {
      if (img._want !== key) return;
      if (urls.length > 1) { urls.shift(); img.src = urls[0]; return; }   // the AVIF failed: its JPEG
      if (tries >= 5) return;
      var wait = 2000 * Math.pow(2, tries++);
      setTimeout(function () {
        if (img._want === key) img.src = urls[0] + (urls[0].indexOf('?') < 0 ? '?' : '&') + 'retry=' + tries;
      }, wait);
    };
    img.src = urls[0];
  }
  function loadImg(img) {
    if (!img.hasAttribute('data-src')) return;
    img.removeAttribute('data-src');
    F.avif.then(function () { loadWithRetry(img, candidates(img.getAttribute('data-img'))); });
  }
  function loadSlide(slide) {
    if (slide) $$('img[data-src]', slide).forEach(loadImg);
  }

  /* 1024 px images ahead of the compare dialog, so that a click opens on the sharp images at once:
   * the GeoGrain and real images of the example on screen (a moment after its tiles), a tile's own
   * image as the pointer rests on it or it takes focus, and the rest of an example once its dialog
   * is open (to switch sides instantly). Each is one request, made once. */
  var fulls = {};                       // JPEG path -> { url: the file that loaded, ready }
  function prefetch(jpg) {
    if (!jpg || fulls[jpg]) return;
    var rec = fulls[jpg] = { url: null, ready: false }, urls = candidates(jpg), im = new Image();
    im.decoding = 'async';
    im.onload = function () { rec.url = urls[0]; rec.ready = true; };
    im.onerror = function () {
      if (urls.length > 1) { urls.shift(); im.src = urls[0]; } else delete fulls[jpg];   // retried on demand
    };
    im.src = urls[0];
  }
  function prefetchExample(slide, all) {
    if (!slide) return;
    $$(all ? '.tile img' : '.tile--ours img, .tile--gt img', slide).forEach(function (img) {
      prefetch(img.getAttribute('data-full'));
    });
  }
  function loadDeferred(root) {
    if (!root._near) return;
    $$('img[data-src]', root).forEach(function (img) {
      if (!img.closest('.carousel-slide') && isShown(img, root)) loadImg(img);
    });
    var cars = $$('[data-carousel]', root);
    cars.sort(function (a, b) { return (isShown(a, root) ? 0 : 1) - (isShown(b, root) ? 0 : 1); });
    cars.forEach(function (car) { loadSlide($('.carousel-slide.is-active', car)); });
    clearTimeout(root._ahead);
    root._ahead = setTimeout(function () {
      cars.forEach(function (car) {
        if (!isShown(car, root)) return;      // other datasets: their neighbours follow when shown
        var slides = $$('.carousel-slide', car), n = slides.length;
        var k = slides.indexOf($('.carousel-slide.is-active', car));
        if (k >= 0) prefetchExample(slides[k]);
        if (k < 0 || n < 2) return;
        loadSlide(slides[(k + 1) % n]);
        loadSlide(slides[(k - 1 + n) % n]);
      });
    }, 900);
  }
  function refreshDeferred(from) {
    deferRoots.forEach(function (r) {
      if (!from || r.contains(from) || from.contains(r)) loadDeferred(r);
    });
  }
  function initDeferred() {
    deferRoots = $$('[data-defer-media]');
    deferRoots.forEach(function (root) {
      if (!('IntersectionObserver' in window)) { root._near = true; return; }
      new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (en) {
          if (en.isIntersecting && !root._near) { root._near = true; obs.disconnect(); loadDeferred(root); }
        });
      }, { rootMargin: '1500px 0px' }).observe(root);
    });
  }

  // a tab switch (family.js) may reveal a panel whose tiles are still deferred
  document.addEventListener('family:tabselect', function (e) { refreshDeferred(e.target); });

  /* ------------------------------------------------------------------
   * Carousel  [data-carousel] > .carousel-viewport > .carousel-track
   *    > .carousel-slide.  Controls are generated: counter "Example k / N",
   *    dots, prev/next.  Keyboard arrows when focus is inside; swipe.
   * ------------------------------------------------------------------ */
  function initCarousels() {
    $$('[data-carousel]').forEach(function (root) {
      var viewport = $('.carousel-viewport', root);
      var track = $('.carousel-track', root);
      var slides = track ? $$('.carousel-slide', track) : [];
      var n = slides.length;
      if (!n) return;
      var label = root.getAttribute('data-label') || 'Slide';
      var index = 0;

      root.setAttribute('role', 'region');
      root.setAttribute('aria-roledescription', 'carousel');
      if (!root.hasAttribute('tabindex')) root.tabIndex = 0;
      slides.forEach(function (s, i) {
        s.setAttribute('role', 'group');
        s.setAttribute('aria-roledescription', 'slide');
        if (!s.hasAttribute('aria-label')) s.setAttribute('aria-label', label + ' ' + (i + 1) + ' of ' + n);
      });

      var controls = $('.carousel-controls', root);
      if (!controls) {
        controls = document.createElement('div');
        controls.className = 'carousel-controls';
        root.insertBefore(controls, root.firstChild);
      }
      var dotsHtml = '';
      for (var i = 0; i < n; i++) {
        dotsHtml += '<button type="button" class="carousel-dot" aria-label="' + label + ' ' + (i + 1) + '"></button>';
      }
      controls.innerHTML =
        '<p class="carousel-status" aria-live="polite"><span class="carousel-counter"></span><span class="carousel-title"></span></p>' +
        '<div class="carousel-nav">' +
          '<div class="carousel-dots">' + dotsHtml + '</div>' +
          '<button type="button" class="carousel-btn carousel-btn--bar carousel-prev" aria-label="Previous ' + label.toLowerCase() + '">' + ICON.prev + '</button>' +
          '<button type="button" class="carousel-btn carousel-btn--bar carousel-next" aria-label="Next ' + label.toLowerCase() + '">' + ICON.next + '</button>' +
        '</div>';
      var counter = $('.carousel-counter', controls), titleEl = $('.carousel-title', controls);
      var dots = $$('.carousel-dot', controls);
      // the main previous / next buttons: large, either side of the tiles, half way down them
      // (the small pair in the bar above is for phones, where the sides have no room)
      var stage = document.createElement('div');
      stage.className = 'carousel-stage';
      viewport.parentNode.insertBefore(stage, viewport);
      stage.appendChild(viewport);
      stage.insertAdjacentHTML('beforeend',
        '<button type="button" class="carousel-btn carousel-side carousel-prev" aria-label="Previous ' + label.toLowerCase() + '">' + ICON.prev + '</button>' +
        '<button type="button" class="carousel-btn carousel-side carousel-next" aria-label="Next ' + label.toLowerCase() + '">' + ICON.next + '</button>');
      if (n < 2) {
        $('.carousel-nav', controls).hidden = true;
        $$('.carousel-side', stage).forEach(function (b) { b.hidden = true; });
      }

      function offset(i) { return 'translateX(calc(' + (-100 * i) + '% - ' + (12 * i) + 'px))'; }
      function go(i) {
        var prev = slides[index];
        var active = document.activeElement;
        var hadFocus = !!(prev && active && prev.contains(active));
        var k0 = hadFocus ? $$('.tile-btn', prev).indexOf(active) : -1;
        index = (i + n) % n;
        track.style.transform = offset(index);
        slides.forEach(function (s, k) {
          var on = k === index;
          s.classList.toggle('is-active', on);
          s.setAttribute('aria-hidden', String(!on));
          if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
        });
        // keyboard users keep their place: the same tile on the new slide (or the carousel itself)
        if (hadFocus && slides[index] !== prev) {
          var target = (k0 >= 0 && $$('.tile-btn', slides[index])[k0]) || root;
          target.focus({ preventScroll: true });
        }
        dots.forEach(function (d, k) {
          if (k === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
        });
        counter.textContent = label + ' ' + (index + 1) + ' / ' + n;
        titleEl.textContent = slides[index].getAttribute('data-title') || '';
        refreshDeferred(root);
      }
      root.carouselGo = go;
      root.carouselStep = function (d) { go(index + d); };

      $$('.carousel-prev', root).forEach(function (b) { b.addEventListener('click', function () { go(index - 1); }); });
      $$('.carousel-next', root).forEach(function (b) { b.addEventListener('click', function () { go(index + 1); }); });
      dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });

      root.addEventListener('keydown', function (e) {
        if (e.target.closest('input, textarea, select, [role="tablist"], [contenteditable]')) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
      });

      // touch / pen swipe (mouse users have the buttons)
      var sw = null, suppressClick = false;
      viewport.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' || n < 2) return;
        sw = { x: e.clientX, y: e.clientY, id: e.pointerId, active: false };
      });
      viewport.addEventListener('pointermove', function (e) {
        if (!sw || e.pointerId !== sw.id) return;
        var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
        if (!sw.active) {
          if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            sw.active = true;
            root.classList.add('is-dragging');
            try { viewport.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
          } else if (Math.abs(dy) > 10) { sw = null; return; }
        }
        if (sw && sw.active) track.style.transform = 'translateX(calc(' + (-100 * index) + '% - ' + (12 * index) + 'px + ' + dx + 'px))';
      });
      function endSwipe(e) {
        if (!sw) return;
        var s = sw; sw = null;
        root.classList.remove('is-dragging');
        if (!s.active) return;
        var dx = e.clientX - s.x;
        suppressClick = true;
        setTimeout(function () { suppressClick = false; }, 60);
        if (e.type !== 'pointercancel' && Math.abs(dx) > Math.min(80, viewport.clientWidth * 0.15)) go(index + (dx < 0 ? 1 : -1));
        else go(index);
      }
      viewport.addEventListener('pointerup', endSwipe);
      viewport.addEventListener('pointercancel', endSwipe);
      viewport.addEventListener('click', function (e) {
        if (suppressClick) { e.preventDefault(); e.stopPropagation(); }
      }, true);

      go(0);
    });

    // the arrow keys change the example whenever a carousel is on screen, without clicking
    // into it first (inside it, its own handler above has already taken the key)
    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      var t = e.target;
      if (t && t.closest && t.closest('input, textarea, select, [contenteditable], [role="tablist"], [role="slider"], dialog, [data-carousel]')) return;
      if (document.querySelector('dialog[open]')) return;
      var vh = window.innerHeight, best = null, bestSeen = 0;
      $$('[data-carousel]').forEach(function (c) {
        if (!c.carouselStep || !c.getClientRects().length) return;
        var r = c.getBoundingClientRect();
        var seen = Math.min(r.bottom, vh) - Math.max(r.top, 0);
        if (seen > bestSeen) { bestSeen = seen; best = c; }
      });
      if (!best || bestSeen < Math.min(240, vh / 3)) return;
      e.preventDefault();
      best.carouselStep(e.key === 'ArrowLeft' ? -1 : 1);
    });
  }

  /* ------------------------------------------------------------------
   * Compare dialog: two images of an example with a drag divider.
   *    Left and right are picked from the example's tiles. Default: the
   *    clicked tile against GeoGrain; GeoGrain against the real image when
   *    GeoGrain or the real image is clicked.
   * ------------------------------------------------------------------ */
  var cmp = null;
  function tileInfo(tile) {
    var img = $('img', tile);
    var m = $('.tile-m', tile);
    return {
      tile: tile,
      name: m ? m.textContent.replace(/\s+/g, ' ').trim() : '',
      // the sheet as the tile loaded it (AVIF or JPEG), so the dialog's placeholder comes from the cache
      sheet: img.currentSrc || candidates(img.getAttribute('data-img'))[0],
      cell: +img.getAttribute('data-i') || 0,
      full: img.getAttribute('data-full'),
      px: +img.getAttribute('data-px') || 1024,
      ours: tile.classList.contains('tile--ours'),
      gt: tile.classList.contains('tile--gt'),
      input: tile.classList.contains('tile--input')
    };
  }

  function buildCompare() {
    var d = document.createElement('dialog');
    d.className = 'cmp';
    d.setAttribute('aria-labelledby', 'cmp-title');
    d.innerHTML =
      '<div class="cmp-head">' +
        '<div><p class="cmp-kicker"></p><h2 class="cmp-title" id="cmp-title"></h2></div>' +
        '<button type="button" class="icon-btn cmp-close" aria-label="Close">' + ICON.close + '</button>' +
      '</div>' +
      '<div class="cmp-body">' +
        '<input class="cmp-range visually-hidden" type="range" min="0" max="100" step="1" value="50" aria-label="Divider position (percent of the image showing the left side)">' +
        '<div class="cmp-stage">' +
          '<span class="cmp-ph cmp-ph--b" aria-hidden="true"></span>' +
          '<img class="cmp-img cmp-img--b" alt="" draggable="false" fetchpriority="high">' +
          '<span class="cmp-ph cmp-ph--a" aria-hidden="true"></span>' +
          '<img class="cmp-img cmp-img--a" alt="" draggable="false" fetchpriority="high">' +
          '<span class="cmp-label cmp-label--a"></span><span class="cmp-label cmp-label--b"></span>' +
          '<span class="cmp-handle" aria-hidden="true"><span class="cmp-knob">' + ICON.split + '</span></span>' +
        '</div>' +
        '<p class="cmp-note"></p>' +
        '<div class="cmp-pickers">' +
          '<label class="cmp-pick"><span class="cmp-pick-label">Left</span><select class="cmp-select" data-side="a"></select></label>' +
          '<button type="button" class="icon-btn cmp-swap" aria-label="Swap left and right">' + ICON.split + '</button>' +
          '<label class="cmp-pick"><span class="cmp-pick-label">Right</span><select class="cmp-select" data-side="b"></select></label>' +
        '</div>' +
        '<p class="cmp-hint"><span class="hint-pointer">Drag across the image or use <kbd>&larr;</kbd> <kbd>&rarr;</kbd> &middot; <kbd>Esc</kbd> closes</span>' +
          '<span class="hint-touch">Drag across the image to move the divider</span></p>' +
      '</div>';
    document.body.appendChild(d);
    var c = {
      dlg: d, stage: $('.cmp-stage', d), range: $('.cmp-range', d), a: $('.cmp-img--a', d), b: $('.cmp-img--b', d),
      pa: $('.cmp-ph--a', d), pb: $('.cmp-ph--b', d),
      la: $('.cmp-label--a', d), lb: $('.cmp-label--b', d), selA: $('.cmp-select[data-side="a"]', d),
      selB: $('.cmp-select[data-side="b"]', d), note: $('.cmp-note', d),
      kicker: $('.cmp-kicker', d), title: $('.cmp-title', d), items: [], ia: 0, ib: 0
    };
    function setPos(p) {
      p = Math.max(0, Math.min(100, p));
      c.stage.style.setProperty('--pos', p + '%');
      c.range.value = String(Math.round(p));
    }
    c.setPos = setPos;
    c.range.addEventListener('input', function () { setPos(+c.range.value); });
    var dragging = false;
    function fromEvent(e) {
      var r = c.stage.getBoundingClientRect();
      setPos(((e.clientX - r.left) / r.width) * 100);
    }
    c.stage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      dragging = true;
      try { c.stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      fromEvent(e);
    });
    c.stage.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
    ['pointerup', 'pointercancel'].forEach(function (t) {
      c.stage.addEventListener(t, function () { dragging = false; });
    });
    d.addEventListener('keydown', function (e) {
      if (e.target === c.range) return;                       // native range handles its keys
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (e.target.closest('select')) return;                // let the menus keep their keys
        e.preventDefault();
        setPos(+c.range.value + (e.key === 'ArrowLeft' ? -5 : 5));
      }
    });
    [c.selA, c.selB].forEach(function (sel) {
      sel.addEventListener('change', function () {
        if (sel === c.selA) c.ia = +sel.value; else c.ib = +sel.value;
        show();
      });
    });
    $('.cmp-swap', d).addEventListener('click', function () {
      var t = c.ia; c.ia = c.ib; c.ib = t;
      show();
    });
    $('.cmp-close', d).addEventListener('click', function () { closeDialog(d); });
    d.addEventListener('click', function (e) { if (e.target === d) closeDialog(d); });   // backdrop
    wireDialog(d);

    function show() {
      var A = c.items[c.ia], B = c.items[c.ib];
      if (!A || !B) return;
      var w = A.px + 'px';
      c.dlg.style.setProperty('--cmp-w', w);
      c.stage.style.setProperty('--cmp-w', w);
      // each side opens on its 1024 px image: at once when it was fetched ahead; otherwise as soon as it
      // arrives, with the tile from the example's sheet in its place if that takes more than 0.3 s
      [[c.pa, c.a, A], [c.pb, c.b, B]].forEach(function (s) {
        var ph = s[0], img = s[1], it = s[2];
        ph.style.backgroundImage = it.sheet ? 'url("' + it.sheet + '")' : 'none';
        ph.style.backgroundPosition = (it.cell * 100 / 9) + '% 0';
        img.alt = it.name;
        if (img._want === it.full) return;
        var rec = fulls[it.full];
        clearTimeout(ph._t);
        ph.classList.remove('is-shown');
        if (rec && rec.ready) {
          img._want = it.full; img.onload = img.onerror = null;
          img.classList.remove('is-loading');
          img.src = rec.url;
        } else {
          loadWithRetry(img, candidates(it.full));
          ph._t = setTimeout(function () { if (img.classList.contains('is-loading')) ph.classList.add('is-shown'); }, 300);
        }
      });
      c.la.textContent = A.name; c.la.classList.toggle('is-ours', A.ours);
      c.lb.textContent = B.name; c.lb.classList.toggle('is-ours', B.ours);
      c.title.innerHTML = '';
      c.title.appendChild(document.createTextNode(A.name + ' '));
      var vs = document.createElement('span'); vs.className = 'vs'; vs.textContent = 'vs';
      c.title.appendChild(vs);
      c.title.appendChild(document.createTextNode(' ' + B.name));
      [[c.selA, c.ia, c.ib], [c.selB, c.ib, c.ia]].forEach(function (r) {
        $$('option', r[0]).forEach(function (o) { o.disabled = +o.value === r[2]; });
        r[0].value = String(r[1]);
      });
    }
    c.show = show;
    return c;
  }

  function openCompare(strip, tile) {
    var slide = strip.closest('.carousel-slide');
    var tiles = $$('.tile', slide || strip);
    if (!cmp) cmp = buildCompare();
    var c = cmp;
    c.items = tiles.map(tileInfo);
    var ours = c.items.filter(function (x) { return x.ours; })[0];
    var gt = c.items.filter(function (x) { return x.gt; })[0];
    var clicked = c.items.filter(function (x) { return x.tile === tile; })[0] || c.items[0];
    if (clicked.ours || clicked.gt) { c.ia = c.items.indexOf(ours || clicked); c.ib = c.items.indexOf(gt || clicked); }
    else { c.ia = c.items.indexOf(clicked); c.ib = c.items.indexOf(ours || clicked); }
    if (c.ia === c.ib) c.ib = c.ia === 0 ? 1 : 0;
    c.note.textContent = strip.getAttribute('data-note') || '';
    c.kicker.textContent = (slide && slide.getAttribute('data-title')) || 'Comparison';
    [c.selA, c.selB].forEach(function (sel) {
      sel.innerHTML = '';
      [['Input and reference', true], ['Methods', false]].forEach(function (g) {
        var og = document.createElement('optgroup');
        og.label = g[0];
        c.items.forEach(function (it, i) {
          if ((it.gt || it.input) !== g[1]) return;
          var o = document.createElement('option');
          o.value = String(i);
          o.textContent = it.name;
          og.appendChild(o);
        });
        if (og.children.length) sel.appendChild(og);
      });
    });
    c.setPos(50);
    openDialog(c.dlg);
    c.show();
    c.range.focus({ preventScroll: true });
    // the other tiles of this example, so that switching either side is instant
    clearTimeout(c._rest);
    c._rest = setTimeout(function () { prefetchExample(slide || strip, true); }, 600);
  }

  /* Balanced rows: pick the column count auto-fill would use, then spread
   * the tiles evenly over the resulting rows (10 tiles at 8 per row -> 5 + 5
   * instead of 8 + 2).  Never upscales a tile beyond data-max-scale. */
  function balanceStrip(strip) {
    var tiles = $$('.tile', strip), N = tiles.length;
    var W = strip.clientWidth;
    if (!N || !W) return;
    var cs = getComputedStyle(strip);
    var min = parseFloat(cs.getPropertyValue('--tile-min')) || 140;
    min = Math.min(min, W / 2 - 6);
    var gap = parseFloat(cs.columnGap) || 10;
    var fit = Math.max(1, Math.floor((W + gap) / (min + gap)));
    var nat = parseFloat(strip.getAttribute('data-tile-px')) || 0;
    var maxScale = parseFloat(strip.getAttribute('data-max-scale')) || 1.6;
    var rows = Math.ceil(N / fit);
    var cols = Math.min(fit, Math.ceil(N / rows));
    while (nat && cols < fit && (W - gap * (cols - 1)) / cols > nat * maxScale + 12) cols++;
    strip.style.setProperty('--cols', String(cols));
    strip.setAttribute('data-cols', String(cols));
  }

  function initStrips() {
    var strips = $$('.strip');
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function (entries) {
        entries.forEach(function (en) { balanceStrip(en.target); });
      });
      strips.forEach(function (s) { ro.observe(s); });
    } else {
      strips.forEach(balanceStrip);
      window.addEventListener('resize', function () { strips.forEach(balanceStrip); });
    }
    document.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('.tile-btn');
      if (!btn) return;
      var strip = btn.closest('.strip');
      if (strip) openCompare(strip, btn.closest('.tile'));
    });
    // a tile about to be clicked: fetch its 1024 px image (and the example's GeoGrain and real image)
    ['pointerover', 'focusin'].forEach(function (type) {
      document.addEventListener(type, function (e) {
        var btn = e.target.closest && e.target.closest('.tile-btn');
        if (!btn || btn._pre) return;
        btn._pre = true;
        var img = $('img', btn);
        if (img) prefetch(img.getAttribute('data-full'));
        prefetchExample(btn.closest('.carousel-slide'));
      });
    });
  }

  /* ------------------------------------------------------------------
   * Captions (above 1100 px; below, each caption's title and the rest are
   *    on lines of their own anyway, style.css).  A caption just too long
   *    for one line takes a slightly tighter word space when that brings it
   *    onto one (.cap-tight).  A caption that needs two lines, and whose
   *    title and rest each fit on one, is set that way: the title on the
   *    first line, the rest on the second, both centred (.cap-split), so it
   *    never breaks mid-phrase.  Otherwise a caption
   *    whose last line would be a stub (a word or two) takes a slightly
   *    tighter word space when that is all it takes to lose the stub
   *    (.cap-tight); a two-line caption that still has one is set on two
   *    balanced, centred lines (.cap-balanced); a single line nearly as
   *    wide as its figure runs to both edges (.cap-full).  See style.css,
   *    section 8.  Run again when the width changes or a tab or disclosure
   *    shows hidden captions.
   * ------------------------------------------------------------------ */
  function lineCount(c) {
    var lh = parseFloat(getComputedStyle(c).lineHeight) || 20;
    return Math.round(c.getBoundingClientRect().height / lh);
  }
  function lastLineFill(c) {
    var cs = getComputedStyle(c), lh = parseFloat(cs.lineHeight) || 20;
    var box = c.getBoundingClientRect();
    var r = document.createRange();
    r.selectNodeContents(c);
    var left = Infinity, right = -Infinity;
    Array.prototype.forEach.call(r.getClientRects(), function (x) {
      if (!x.width || (x.top + x.bottom) / 2 < box.bottom - lh) return;
      left = Math.min(left, x.left); right = Math.max(right, x.right);
    });
    var inner = box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return right > left ? (right - left) / inner : 1;
  }
  function tidyCaptions() {
    var narrow = window.innerWidth <= 1100;   /* captions are flush left there (style.css) */
    $$('.figure > figcaption, .table-figure > figcaption').forEach(function (c) {
      c.classList.remove('cap-tight', 'cap-balanced', 'cap-full', 'cap-split', 'cap-short', 'cap-short-wide');
      if (!c.getClientRects().length) return;
      if (narrow) {
        // a short caption, its text on three lines at most (or a title alone: Table 5), is centred,
        // title and text (.cap-short); a longer one stays flush left, as the long captions of a
        // wide screen are justified. Counted as one running text (.cap-count), its paragraphs
        // (.seg-p) run on.
        var body = $('.cap-body', c);
        if (body) { c.classList.add('cap-count'); var n = lineCount(body); c.classList.remove('cap-count'); }
        if (!body || n <= 3) c.classList.add('cap-short');
        return;
      }
      var n = lineCount(c);
      // one line at a slightly tighter word space beats two
      if (n === 2) {
        c.classList.add('cap-tight');
        if (lineCount(c) === 1) n = 1; else c.classList.remove('cap-tight');
      }
      if (n >= 2 && $('.cap-body', c)) {
        c.classList.add('cap-split');
        if (lineCount(c) === 2) return;
        c.classList.remove('cap-split');
      }
      if (n >= 2 && lastLineFill(c) <= 0.25) {
        c.classList.add('cap-tight');
        if (lineCount(c) >= n) {
          c.classList.remove('cap-tight');
          if (n === 2) c.classList.add('cap-balanced');
        }
      }
      // a single line within a few per cent of the figure's width runs to both of its edges
      if (lineCount(c) === 1 && c.getBoundingClientRect().width >= 0.97 * c.parentElement.getBoundingClientRect().width) {
        c.classList.add('cap-full');
      }
    });
  }
  /* ------------------------------------------------------------------
   * Centred captions below 1100 px (.cap-short).  On a phone the title and
   *    each sentence (.seg) are blocks of their own (style.css), on a tablet
   *    the title and the text (or each paragraph of it, .seg-p).  Left to
   *    the browser, each would be balanced on its own, and Chrome and Safari
   *    balance differently (Chrome not at all after a forced break); neither
   *    sees the caption as a whole, so a title could end on a short line
   *    between two long ones.  Here the breaks of all of them are chosen
   *    together.  Each block takes the fewest lines it can (a title, one
   *    more where that evens the shape), breaking only where the page allows
   *    (not inside a phrase, .ph, or a name, .nowrap, nor at a no-break
   *    space); of all the ways to do that, the caption takes the one whose
   *    lines run most evenly from top to bottom: no line much shorter than
   *    the lines on either side of it (the title's last line included), no
   *    block ending on a stub, no line ending on "for", "on", "and", "the"
   *    and the like, each block's lines close in length, none running edge
   *    to edge, and, other things equal, breaks between sentences or at a
   *    marked place (.brk-t).  Set with <br class="cbr">, taken out again
   *    before the captions are measured anew (and hidden in the lightbox,
   *    which copies the caption).
   * ------------------------------------------------------------------ */
  var WEAK = /^(a|an|the|of|on|for|and|or|in|at|by|to|with|from|into|between|across|via|per|as|than|while|whose|which|that|where|when)$/i;
  var COLLAPSIBLE = /[ \t\n\r\f]/;
  // the atoms of a block (runs of text between places where a line may break), with their extent
  // on one unbroken line: [{text, left, right, brk: {node, at}}] (brk: the white space after the atom)
  function atoms(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false), node, list = [], cur = null;
    var marks = $$('.brk-t', el), seg = function (n) { var e = n.parentElement.closest('.seg'); return el.contains(e) ? e : null; };
    while ((node = walker.nextNode())) {
      var free = !/^(nowrap|pre)$/.test(getComputedStyle(node.parentElement).whiteSpace);
      for (var i = 0; i < node.data.length; i++) {
        var c = node.data.charAt(i);
        if (COLLAPSIBLE.test(c) && free) {
          if (cur && !cur.brk) cur.brk = { node: node, at: i };
          continue;
        }
        if (COLLAPSIBLE.test(c)) c = ' ';
        if (!cur || cur.brk) {
          var prev = cur;
          cur = { text: '', first: [node, i], last: null, brk: null, seg: seg(node), sense: false };
          // a break before this atom falls between two sentences, or at a marked place
          if (prev && (prev.seg !== cur.seg || marks.some(function (m) {
            return (prev.last[0].compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING) &&
                   (m.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);
          }))) cur.sense = true;
          list.push(cur);
        }
        cur.text += c; cur.last = [node, i];
      }
    }
    el.classList.add('cap-measure');                // one unbroken line
    void el.offsetWidth;                            // Safari's Range rects do not wait for the new layout
    var r = document.createRange();
    list.forEach(function (a) {
      r.setStart(a.first[0], a.first[1]); r.setEnd(a.first[0], a.first[1] + 1);
      var f = r.getClientRects(); a.left = f.length ? f[0].left : 0;
      r.setStart(a.last[0], a.last[1]); r.setEnd(a.last[0], a.last[1] + 1);
      var l = r.getClientRects(); a.right = l.length ? l[l.length - 1].right : a.left;
    });
    el.classList.remove('cap-measure');
    return list;
  }
  // every way to set a block on its fewest lines (or, with extra, on one more):
  // [{w: [widths], weak: n, sense: n, extra: 0|1, ends: [atom index of each line end]}]
  function settings(list, width, extra) {
    var n = list.length, fit = width - 0.5, out = [];
    if (!n) return out;
    var span = function (i, j) { return list[j].right - list[i].left; };
    var fewest = 1, from = 0;                       // the fewest lines: greedy
    for (var k = 1; k < n; k++) if (span(from, k) > fit) { fewest++; from = k; }
    for (var lines = fewest; lines <= Math.min(n, fewest + (extra ? 1 : 0)); lines++) (function walk(i, ends, ws) {
      if (ends.length === lines - 1) {
        if (span(i, n - 1) > fit && i < n - 1) return;
        var w = ws.concat([span(i, n - 1)]), weak = 0, sense = 0;
        ends.forEach(function (e) {
          var words = list[e].text.replace(/[^\w\s\u00A0-]/g, ' ').trim().split(/[\s\u00A0]+/);
          if (WEAK.test(words[words.length - 1] || '')) weak++;
          if (list[e + 1].sense) sense++;
        });
        out.push({ w: w, weak: weak, sense: sense, extra: lines - fewest, ends: ends.slice() });
        return;
      }
      for (var j = i; j < n - 1; j++) {
        if (span(i, j) > fit && j > i) break;
        walk(j + 1, ends.concat([j]), ws.concat([span(i, j)]));
      }
    })(0, [], []);
    return out;
  }
  function shapeCost(blocks, pick, width) {
    var seq = [], cost = 0;
    blocks.forEach(function (b, i) {
      var s = b.options[pick[i]], w = s.w.map(function (x) { return x / width; });
      cost += s.weak - 0.05 * s.sense + 0.15 * s.extra;
      // a line that runs (all but) edge to edge looks crammed, and a hair decides whether it fits
      w.forEach(function (x) { if (x > 0.97) cost += 0.3 * Math.min(1, (x - 0.97) / 0.03); });
      if (w.length > 1) {
        var max = Math.max.apply(null, w), mean = w.reduce(function (a, x) { return a + x; }, 0) / w.length;
        var last = w[w.length - 1];
        if (last < 0.5 * max) cost += 4 * Math.pow(0.5 * max - last, 2);
        w.forEach(function (x) { cost += 0.5 * Math.pow(x - mean, 2); });
      }
      seq = seq.concat(w);
    });
    for (var t = 1; t < seq.length - 1; t++) {
      if (seq[t] < seq[t - 1] && seq[t] < seq[t + 1]) cost += 8 * Math.pow(Math.min(seq[t - 1], seq[t + 1]) - seq[t], 2);
    }
    return cost;
  }
  function setCaption(c) {
    var body = $('.cap-body', c), phone = window.innerWidth <= 560;
    var parts = body ? $$(phone ? '.seg' : '.seg-p', body) : [];
    var els = [$('.cap-head', c)].concat(parts.length ? parts : (body ? [body] : [])).filter(Boolean);
    // the room the caption may take: its figure's (a caption is only as wide as its longest line)
    var fs = getComputedStyle(c.parentElement);
    var width = c.parentElement.clientWidth - parseFloat(fs.paddingLeft) - parseFloat(fs.paddingRight);
    // a title may take one line more than it needs, where that evens the caption's shape
    var blocks = els.map(function (el, i) { var a = atoms(el); return { el: el, atoms: a, options: settings(a, width, i === 0) }; });
    if (blocks.some(function (b) { return !b.options.length; })) return;
    var total = blocks.reduce(function (p, b) { return p * b.options.length; }, 1);
    var best = null, bestCost = Infinity, pick = blocks.map(function () { return 0; });
    if (total <= 20000) {
      (function walk(i) {
        if (i === blocks.length) {
          var k = shapeCost(blocks, pick, width);
          if (k < bestCost) { bestCost = k; best = pick.slice(); }
          return;
        }
        for (var o = 0; o < blocks[i].options.length; o++) { pick[i] = o; walk(i + 1); }
      })(0);
    } else {                                          // too many: block by block, each on its own
      best = blocks.map(function (b, i) {
        var bi = 0, bc = Infinity;
        b.options.forEach(function (o, k) { var p = pick.slice(); p[i] = k; var x = shapeCost([b], [k], width); if (x < bc) { bc = x; bi = k; } });
        return bi;
      });
    }
    // break after the white space that follows each line's last atom, last break first
    var brks = [];
    blocks.forEach(function (b, i) { b.options[best[i]].ends.forEach(function (e) { brks.push(b.atoms[e].brk); }); });
    brks.sort(function (x, y) {
      if (x.node === y.node) return y.at - x.at;
      return x.node.compareDocumentPosition(y.node) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : -1;
    });
    brks.forEach(function (b) {
      var node = b.node, at = b.at;
      while (at < node.data.length && COLLAPSIBLE.test(node.data.charAt(at))) at++;
      var br = document.createElement('br');
      br.className = 'cbr';
      if (at >= node.data.length) node.parentNode.insertBefore(br, node.nextSibling);
      else node.parentNode.insertBefore(br, node.splitText(at));
    });
    c.classList.add('cap-set');
  }
  function setCaptions() {
    if (window.innerWidth > 1100) return;
    $$('.figure > figcaption.cap-short, .table-figure > figcaption.cap-short').forEach(function (c) {
      if (c.getClientRects().length) setCaption(c);
    });
  }
  function unsetCaptions() {
    $$('figcaption br.cbr').forEach(function (br) { var p = br.parentNode; br.remove(); p.normalize(); });
    $$('figcaption.cap-set').forEach(function (c) { c.classList.remove('cap-set'); });
  }

  function initCaptions() {
    // the last-line ties are undone first, so the captions are measured with the page's own spaces
    var run = function () {
      window.requestAnimationFrame(function () {
        unbindLastLines(); unsetCaptions(); tidyCaptions(); setCaptions(); bindLastLines();
      });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
    var w = window.innerWidth, t = null;
    window.addEventListener('resize', function () {
      if (window.innerWidth === w) return;
      w = window.innerWidth; clearTimeout(t); t = setTimeout(run, 120);
    });
    document.addEventListener('family:tabselect', run);
    document.addEventListener('toggle', run, true);
    // the lightbox shows a copy of a caption at its own width: its last lines are seen to when it opens
    document.addEventListener('family:dialog', function (e) {
      if (e.detail && e.detail.open) window.requestAnimationFrame(bindLastLines);
    });
  }

  /* ------------------------------------------------------------------
   * No word alone on a last line where text is flush left: below 1100 px
   *    (style.css section 8) and, below 1304 px, the key points.  Lines
   *    there are filled one by one, so a block, or a part of a caption that
   *    starts a line of its own (.seg-p, .seg), can end on a single word.  When it
   *    does, the space before that word becomes a no-break space, which
   *    brings the word before it down too, unless that would leave the line
   *    above less than 55 % full: a hole worse than the stub.  Measured with
   *    the captions (initCaptions): once the fonts are in, and again when
   *    the width changes or hidden text is shown (the lightbox's copy of a
   *    caption, when it opens).  Centred text is balanced
   *    by the browser and the justified text of a wide screen keeps the
   *    page's own spaces.
   * ------------------------------------------------------------------ */
  var LAST_LINE = '.section-head .lead, .panel-intro, .table-note, .abstract p, .keypoints li > b, .keypoints li, ' +
                  ':is(.figure, .table-figure) > figcaption :is(.cap-head, .cap-body, .seg-p, .seg), ' +
                  '.lb-caption :is(.cap-head, .cap-body, .seg-p)';
  var SPACE = /[ \t\n\r\f]/, bound = [];
  // the text nodes of a block, without those of a key point's title (a block of its own)
  function textNodes(el) {
    var title = el.matches('.keypoints li') ? el.querySelector(':scope > b') : null;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false), nodes = [], node;
    while ((node = walker.nextNode())) if (!(title && title.contains(node))) nodes.push(node);
    return nodes;
  }
  // the last two words of a block and the white space between them: {gap: {node, at, text}, last: Range, prev: Range}
  function lastTwo(el) {
    var nodes = textNodes(el), pos = [];         // positions, last character first
    for (var i = nodes.length - 1; i >= 0; i--) for (var j = nodes[i].data.length - 1; j >= 0; j--) pos.push([nodes[i], j]);
    var k = 0, ch = function (q) { return pos[q][0].data.charAt(pos[q][1]); };
    while (k < pos.length && SPACE.test(ch(k))) k++;               // white space after the last word
    var lastEnd = k;
    while (k < pos.length && !SPACE.test(ch(k)) && ch(k) !== '\u00A0') k++;
    if (k >= pos.length || ch(k) === '\u00A0') return null;        // one word, or already tied
    var lastStart = k - 1, gapEnd = k;
    while (k < pos.length && SPACE.test(ch(k))) k++;
    var gapStart = k - 1;
    if (k >= pos.length || pos[gapStart][0] !== pos[gapEnd][0]) return null;   // the gap spans two text nodes
    var prevEnd = k;
    while (k < pos.length && !SPACE.test(ch(k)) && ch(k) !== '\u00A0') k++;
    var prevStart = k - 1, before = k < pos.length ? k : -1;
    function range(a, b) {                       // from position a (first character) to position b (last)
      var r = document.createRange();
      r.setStart(pos[a][0], pos[a][1]); r.setEnd(pos[b][0], pos[b][1] + 1);
      return r;
    }
    var node = pos[gapEnd][0], at = pos[gapStart][1];
    return { gap: { node: node, at: at, text: node.data.slice(at, pos[gapEnd][1] + 1) },
             last: range(lastStart, lastEnd), prev: range(prevStart, prevEnd),
             // the word before those two, whose end marks where the line above would end
             before: before < 0 ? null : (function () {
               var e = before; while (e < pos.length && SPACE.test(ch(e))) e++;
               return e < pos.length ? range(e, e) : null;
             })() };
  }
  function firstRect(r) { var rs = r.getClientRects(); return rs.length ? rs[0] : null; }
  function lastRect(r) { var rs = r.getClientRects(); return rs.length ? rs[rs.length - 1] : null; }
  // replaceData, not a new .data: that would move every Range in the node to its start
  function tie(g) {
    g.node.replaceData(g.at, g.text.length, '\u00A0');
    bound.push(g);
  }
  function unbindLastLines() {
    for (var i = bound.length - 1; i >= 0; i--) {              // last tied, first undone: offsets stay true
      var g = bound[i];
      if (g.node.data.charAt(g.at) === '\u00A0') g.node.replaceData(g.at, 1, g.text);
    }
    bound = [];
  }
  function bindLastLines() {
    var w = window.innerWidth;
    if (w > 1303) return;
    $$(LAST_LINE).forEach(function (el) {
      if (w > 1100 && !el.matches('.keypoints li, .keypoints li > b')) return;
      if (!el.getClientRects().length) return;
      var cs = getComputedStyle(el);
      if (!/^(block|list-item|flow-root)$/.test(cs.display) || !/^(left|start)$/.test(cs.textAlign)) return;
      var t = lastTwo(el);
      if (!t) return;
      void el.offsetWidth;                          // Safari's Range rects do not wait for the new layout
      var a = lastRect(t.prev), b = firstRect(t.last);
      if (!a || !b || b.top < a.bottom - 2) return;               // the last word shares its line
      tie(t.gap);
      void el.offsetWidth;
      // the line above now ends with the word before the two; keep the tie only if it stays well filled
      if (t.before) {
        var e = lastRect(t.before), box = el.getBoundingClientRect();
        var left = box.left + parseFloat(cs.paddingLeft), width = box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        var p = firstRect(t.prev);
        if (e && p && p.top > e.bottom - 2 && (e.right - left) / width < 0.55) {
          var g = bound.pop();
          g.node.replaceData(g.at, 1, g.text);
        }
      }
    });
  }

  /* ------------------------------------------------------------------
   * Tables too wide for their frame.  Before a table is left to scroll
   *    sideways it is fitted if a little room will do (style.css section
   *    7): a long label of its first column puts its second part (.lbl-2)
   *    on a line of its own, then the cells close up (fit-1: less padding,
   *    fit-2: also a slightly smaller type).  A table that still does not
   *    fit keeps the usual spacing and scrolls under its sticky first
   *    column, its long labels still split.  Measured again whenever its
   *    frame changes width: the window, or a tab or disclosure showing it.
   * ------------------------------------------------------------------ */
  function fitTable(t) {
    var sc = t.parentNode;
    if (!sc || !sc.clientWidth) return;                 // hidden: done when shown
    t.classList.remove('labels-split', 'fit-1', 'fit-2');
    function over() { return t.scrollWidth > sc.clientWidth + 1; }
    if (!over()) return;
    if ($('.lbl-2', t)) { t.classList.add('labels-split'); if (!over()) return; }
    t.classList.add('fit-1'); if (!over()) return;
    t.classList.add('fit-2'); if (!over()) return;
    t.classList.remove('fit-1', 'fit-2');
  }
  function initTableFit() {
    var tables = $$('.table-scroll > table.results');
    function all() { tables.forEach(fitTable); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(all); else all();
    if (!('ResizeObserver' in window)) { window.addEventListener('resize', all); return; }
    tables.forEach(function (t) {
      var w = -1;
      new ResizeObserver(function () {
        var now = t.parentNode.clientWidth;
        if (now !== w) { w = now; fitTable(t); }
      }).observe(t.parentNode);
    });
  }

  /* ------------------------------------------------------------------
   * Input mode.  A pointer press (touch, pen or mouse) marks the page
   *    .pointer-input and a key press clears it, so a container that
   *    Safari focused on a tap, or that a closing dialog handed focus
   *    back to, shows no focus ring (style.css); the keyboard keeps every
   *    ring.  Modifier keys alone change nothing.
   * ------------------------------------------------------------------ */
  function initInputMode() {
    var html = document.documentElement;
    document.addEventListener('pointerdown', function () { html.classList.add('pointer-input'); }, true);
    document.addEventListener('keydown', function (e) {
      if (/^(Shift|Control|Alt|Meta|CapsLock|Fn)$/.test(e.key)) return;
      html.classList.remove('pointer-input');
    }, true);
  }

  F.onReady(function () {
    initInputMode();
    initTableFit();
    initDeferred();
    initCarousels();
    initStrips();
    initCaptions();
  });
})();
