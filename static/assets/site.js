/* Three small behaviours: play an embed full screen, enlarge a picture,
   filter a grid by subject. Nothing else runs on this site. */

(function () {
  'use strict';

  /* ---- embeds: load only when asked ---- */
  function openEmbed(frameEl) {
    if (frameEl.dataset.loaded) return frameEl.querySelector('iframe');
    var stage = frameEl.querySelector('.gate__stage');
    var f = document.createElement('iframe');
    f.src = frameEl.dataset.embed;
    f.title = frameEl.dataset.title || 'Embedded experience';
    f.setAttribute('allow', 'accelerometer; autoplay; camera; clipboard-write; encrypted-media; fullscreen; gyroscope; magnetometer; microphone; picture-in-picture; xr-spatial-tracking');
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    stage.innerHTML = '';
    stage.appendChild(f);
    frameEl.dataset.loaded = '1';
    return f;
  }

  document.addEventListener('click', function (e) {
    var open = e.target.closest('.gate__open');
    if (!open) return;
    openEmbed(open.closest('.gate__frame'));
  });

  /* ---- embeds: full screen ---- */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-fullscreen]');
    if (!btn) return;
    var frameEl = btn.closest('.gate__frame');
    if (frameEl && !frameEl.dataset.loaded) openEmbed(frameEl);
    var stage = btn.closest('.gate').querySelector('.gate__stage');
    if (!stage) return;
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    if (stage.requestFullscreen) {
      stage.requestFullscreen().catch(function () {
        var f = stage.querySelector('iframe');
        if (f) window.open(f.src, '_blank', 'noopener');
      });
    }
  });

  /* ---- pictures: click to enlarge ---- */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = lb.querySelector('img');
    var lbCap = lb.querySelector('figcaption');
    var lastFocus = null;

    var set = [], at = -1, prev, next;
    prev = document.createElement('button'); prev.className = 'lb__nav lb__nav--prev'; prev.type = 'button'; prev.setAttribute('aria-label', 'Previous picture'); prev.textContent = '\u2039';
    next = document.createElement('button'); next.className = 'lb__nav lb__nav--next'; next.type = 'button'; next.setAttribute('aria-label', 'Next picture'); next.textContent = '\u203A';
    lb.appendChild(prev); lb.appendChild(next);
    function zoomAt(e) {
      if (lbImg.classList.contains('is-zoom')) { lbImg.classList.remove('is-zoom'); return; }
      var r = lbImg.getBoundingClientRect();
      lbImg.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%';
      lbImg.classList.add('is-zoom');
    }
    lbImg.addEventListener('mousemove', function (e) {
      if (!lbImg.classList.contains('is-zoom')) return;
      var r = lbImg.getBoundingClientRect(), w = r.width / 2.4, h = r.height / 2.4, x0 = r.left + (r.width - w) * 0, y0 = r.top;
      var bx = lbImg.offsetLeft, by = lbImg.offsetTop;
      var px = (e.clientX - (lb.getBoundingClientRect().left + bx)) / lbImg.offsetWidth * 100;
      var py = (e.clientY - (lb.getBoundingClientRect().top + by)) / lbImg.offsetHeight * 100;
      lbImg.style.transformOrigin = Math.max(0, Math.min(100, px)) + '% ' + Math.max(0, Math.min(100, py)) + '%';
    });
    function step(d) {
      if (at < 0 || set.length < 2) return;
      at = (at + d + set.length) % set.length; show(set[at]);
    }
    function show(img) {
      lbImg.classList.remove('is-zoom');
      lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt || '';
      var fig = img.closest('figure'), cap = fig && fig.querySelector('figcaption');
      lbCap.textContent = cap ? cap.textContent : (img.alt || '');
    }
    function open(img) {
      var group = img.closest('.reel__track');
      set = group ? Array.prototype.slice.call(group.querySelectorAll('img')) : [];
      at = set.indexOf(img); prev.hidden = next.hidden = set.length < 2;
      lastFocus = document.activeElement;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt || '';
      var fig = img.closest('figure');
      var cap = fig && fig.querySelector('figcaption');
      lbCap.textContent = cap ? cap.textContent : (img.alt || '');
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      lb.querySelector('[data-lb-close]').focus();
    }
    function close() {
      lb.hidden = true;
      lbImg.removeAttribute('src'); lbImg.classList.remove('is-zoom');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }

    document.addEventListener('click', function (e) {
      var img = e.target.closest('.gallery img, .shot img, .reel img');
      if (!img) { var item = e.target.closest('.reel__item'); if (item) img = item.querySelector('img'); }
      if (img && !img.closest('.lb')) { e.preventDefault(); open(img); return; }
      if (e.target === lbImg) { zoomAt(e); return; }
      var nav = e.target.closest('.lb__nav');
      if (nav) { step(nav.classList.contains('lb__nav--next') ? 1 : -1); return; }
      if (e.target.closest('[data-lb-close]') || e.target === lb) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !lb.hidden) close();
      if (!lb.hidden && e.key === 'ArrowRight') step(1);
      if (!lb.hidden && e.key === 'ArrowLeft') step(-1);
    });
  }

  /* ---- widgets: let each frame report its own height ---- */
  var frames = document.querySelectorAll('iframe[data-autosize]');
  if (frames.length) {
    frames.forEach(function (f) { f.style.height = '320px'; });
    window.addEventListener('message', function (e) {
      if (!e.data || e.data.type !== 'widget-height') return;
      frames.forEach(function (f) {
        if (f.contentWindow === e.source) f.style.height = Math.ceil(e.data.height) + 'px';
      });
    });
  }

  /* ---- contact: send the message without leaving the page ---- */
  document.querySelectorAll('form[data-deliver]').forEach(function (f) {
    var say = f.querySelector('.form__say'), btn = f.querySelector('button'), nx = f.querySelector('[data-next]');
    nx.value = new URL(nx.dataset.next, location.href).href;
    function trouble() {
      say.textContent = 'The message did not go through. You can write to me directly: ';
      var a = document.createElement('a'); a.href = 'mailto:' + f.dataset.direct; a.textContent = f.dataset.direct; say.appendChild(a);
    }
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (btn.disabled || f.elements._honey.value) return;
      var o = {}; new FormData(f).forEach(function (v, k) { if (k !== '_next' && k !== '_honey') o[k] = v; });
      btn.disabled = true; say.textContent = 'Sending...';
      fetch(f.dataset.deliver, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(o) })
        .then(function (r) { return r.json(); })
        .then(function (r) { if (String(r.success) === 'true') { f.reset(); nx.value = new URL(nx.dataset.next, location.href).href; say.textContent = 'Thank you! Your message was sent.'; } else trouble(); })
        .catch(trouble).then(function () { btn.disabled = false; });
    });
  });

  /* ---- two languages: the button turns the page, and the choice is kept ---- */
  (function () {
    var sides = document.querySelectorAll('.tongue'); if (!sides.length) return;
    function turn(l) { sides.forEach(function (s) { s.hidden = s.dataset.tongue !== l; }); }
    document.querySelectorAll('[data-turn]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
        turn(b.dataset.turn); history.replaceState(null, '', b.getAttribute('href')); document.documentElement.lang = b.dataset.turn;
        var other = document.querySelector('.tongue:not([hidden]) [data-turn]'); if (other) other.focus({ preventScroll: true });
      });
    });
    if (location.hash === '#he') turn('he');
  })();

  /* ---- the chain: fire each station as the wire front reaches it ---- */


  /* ---- grids: filter by subject ---- */
  document.querySelectorAll('[data-filters]').forEach(function (bar) {
    var grid = bar.parentElement.querySelector('[data-grid]');
    if (!grid) return;
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-tag]');
      if (!btn) return;
      var tag = btn.dataset.tag;
      bar.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      grid.querySelectorAll('.tile').forEach(function (tile) {
        var tags = (tile.dataset.tags || '').split('|');
        tile.hidden = tag !== '' && tags.indexOf(tag) === -1;
      });
    });
  });

  /* ---- the bench: pick up a tool, the work it made comes up ---- */
  var kits = Array.prototype.slice.call(document.querySelectorAll('.kit'));
  var shows = Array.prototype.slice.call(document.querySelectorAll('.show'));
  if (kits.length && shows.length) {
    /* fetch every still up front so the fade is a fade, not a load */
    shows.forEach(function (s) {
      Array.prototype.forEach.call(s.querySelectorAll('.shot'), function (img) {
        if (img.complete) return;
        img.addEventListener('load', function () {}, { once: true });
      });
    });

    /* a station with more than one still cycles them while it is up */
    var cycle = 0;
    function runShots(s) {
      clearInterval(cycle);
      var shots = Array.prototype.slice.call(s.querySelectorAll('.shot'));
      if (shots.length < 2) return;
      var every = +s.dataset.swap || 4200;
      var k = 0;
      shots.forEach(function (img, j) { img.classList.toggle('shot--on', j === 0); });
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      cycle = setInterval(function () {
        shots[k].classList.remove('shot--on');
        k = (k + 1) % shots.length;
        shots[k].classList.add('shot--on');
      }, every);
    }

    /* light the piece of kit under the cursor and dim the rest of the pile */
    var pile = document.querySelector('.pile');
    function spot(k) {
      if (!pile) return;
      pile.classList.add('lit');
      pile.style.setProperty('--sx', k.dataset.cx + '%');
      pile.style.setProperty('--sy', k.dataset.cy + '%');
      pile.style.setProperty('--sr', k.dataset.cr + '%');
      pile.style.setProperty('--accent', getComputedStyle(k).getPropertyValue('--accent'));
    }
    if (kits[0]) spot(kits[0]);

    var at = 0;
    function pick(i, focus) {
      spot(kits[i]);
      if (i === at) return;
      kits[at].setAttribute('aria-selected', 'false');
      kits[at].tabIndex = -1;
      shows[at].hidden = true;
      shows[at].classList.remove('swap');

      at = i;
      kits[at].setAttribute('aria-selected', 'true');
      kits[at].tabIndex = 0;
      if (focus) kits[at].focus();

      var s = shows[at];
      s.hidden = false;
      runShots(s);
      void s.offsetWidth;
      s.classList.add('swap');
    }

    if (shows[0]) runShots(shows[0]);

    kits.forEach(function (k, i) {
      k.addEventListener('mouseenter', function () { pick(i); });
      k.addEventListener('focus', function () { pick(i); });
      k.addEventListener('click', function () {
        pick(i);
        var go = shows[i].querySelector('.show__go');
        if (go && matchMedia('(hover: none)').matches) return;   /* tap once to look, again to open */
      });
      k.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % kits.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + kits.length) % kits.length;
        if (e.key === 'Enter' || e.key === ' ') {
          var go = shows[i].querySelector('.show__go');
          if (go) { e.preventDefault(); go.click(); }
        }
        if (n !== null) { e.preventDefault(); pick(n, true); }
      });
    });
  }

  /* ---- paint thrown across the page as you scroll ----
     Two filmed throws - a brush flick and a spray pass - each hue-rotated
     to the work's colours and mirrored so they come in from alternating
     sides. Black drops out with a screen blend, so only the paint shows. */
  var splat = document.querySelector('.splat');
  if (splat) {
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var base = splat.dataset.src || '';
    /* the clips were shot in one colour each; everything else is a rotation */
    /* dir is the edge the mark hugs in the clip as shot. The brush threw
       from the left; the can sprayed right to left, and cropping the hand
       off the right leaves its mass on the left too. */
    var CLIP = {
      flick: { src: 'flick', hue: 358, dir: -1 },   /* red, brush flick, mass on the left */
      spray: { src: 'spray', hue: 32,  dir: -1 },   /* amber, aerosol pass, mass on the left */
      lash:  { src: 'lash',  hue: 197, dir:  1 }    /* cyan, thrown in from the right */
    };
    var WANT = [330, 265, 38, 199, 0, 175, 350, 221];   /* the eight work colours */
    /* Seven kinds against two sides: the odd length keeps a gesture from
       always arriving on the same edge, so it never settles into a pattern. */
    var ORDER = ['flick', 'lash', 'spray', 'flick', 'lash', 'spray', 'lash'];

    var doc = document.getElementById('main') || document.body;
    var made = [];

    /* One throw per row of pictures, on exactly the band the covers occupy -
       not the text beneath them. Measured off the tiles, so the spacing
       follows the grid instead of being guessed at. */
    function pictureRows() {
      var main = document.getElementById('main');
      if (!main) return [];
      var top0 = main.getBoundingClientRect().top + (window.scrollY || 0);
      var rows = [];
      Array.prototype.forEach.call(main.querySelectorAll('.tile__frame'), function (f) {
        var r = f.getBoundingClientRect();
        var t = r.top + (window.scrollY || 0) - top0;
        var row = null;
        for (var i = 0; i < rows.length; i++) {
          if (Math.abs(rows[i].top - t) < 24) { row = rows[i]; break; }
        }
        if (row) { row.top = Math.min(row.top, t); row.bottom = Math.max(row.bottom, t + r.height); }
        else { rows.push({ top: t, bottom: t + r.height }); }
      });
      rows.sort(function (x, y) { return x.top - y.top; });
      return rows;
    }

    var lastRows = '';
    function build() {
      var rows = pictureRows().filter(function (r) {
        return r.top >= innerHeight * 0.9;               /* never above the fold */
      });
      /* the bench sizes itself after this first runs, and fonts and covers
         land later still, so only rebuild when the rows have actually moved */
      var sig = rows.map(function (r) { return Math.round(r.top) + ':' + Math.round(r.bottom); }).join();
      if (sig === lastRows) return;
      lastRows = sig;
      splat.innerHTML = ''; made = [];
      if (!rows.length) return;
      var count = rows.length;

      for (var i = 0; i < count; i++) {
        var kind = ORDER[i % ORDER.length];
        var clip = CLIP[kind];
        var side = i % 2 ? 1 : -1;                       /* one left, one right */
        var want = WANT[i % WANT.length];
        var turn = ((want - clip.hue) % 360 + 540) % 360 - 180;

        var v = document.createElement('video');
        v.className = 'splat__v';
        v.dataset.kind = kind;
        v.muted = true; v.defaultMuted = true; v.loop = false;
        v.playsInline = true; v.setAttribute('playsinline', '');
        v.setAttribute('webkit-playsinline', '');
        v.preload = 'none';
        v.disableRemotePlayback = true;
        v.setAttribute('aria-hidden', 'true');
        /* on a phone the whole clip is shown rather than cropped, so give the
           band a little room above and below the pictures to land in */
        var pad = innerWidth <= 760 ? (rows[i].bottom - rows[i].top) * 0.16 : 0;
        v.style.top = Math.round(rows[i].top - pad) + 'px';
        v.style.height = Math.round(rows[i].bottom - rows[i].top + pad * 2) + 'px';
        v.style.setProperty('--turn', turn.toFixed(0) + 'deg');
        v.style.setProperty('--flip', side === clip.dir ? 1 : -1);
        v.style.setProperty('--a', (0.72 + (i % 3) * 0.08).toFixed(2));

        /* mp4 only: vp9 came out bigger than h264 on grain this fine */
        var m = document.createElement('source'); m.src = base + clip.src + '.mp4'; m.type = 'video/mp4';
        v.appendChild(m);
        splat.appendChild(v);
        made.push(v);
      }

      /* load and run each throw only when you reach it; afterwards the paint
         stays on the last frame, landed */
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var v = e.target;
          if (!e.isIntersecting) return;
          io.unobserve(v);
          v.preload = 'auto';
          v.load();
          v.classList.add('in');
          if (still) {
            v.addEventListener('loadeddata', function () {
              try { v.currentTime = v.duration - 0.05; } catch (err) {}
            }, { once: true });
            return;
          }
          var go = v.play();
          if (go && go.catch) go.catch(function () {
            v.addEventListener('loadeddata', function () {
              try { v.currentTime = v.duration - 0.05; } catch (err) {}
            }, { once: true });
          });
        });
      }, { rootMargin: innerWidth <= 760 ? '0px 0px -30% 0px' : '0px 0px 18% 0px',
           threshold: 0.01 });
      made.forEach(function (v) { io.observe(v); });
    }

    function settle() { clearTimeout(splat._t); splat._t = setTimeout(build, 140); }
    build();
    addEventListener('resize', settle);
    addEventListener('load', settle);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
    /* the covers decide where the rows sit, so follow the grid as it changes */
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(settle);
      ro.observe(doc);
      var bi = document.querySelector('.bench__in');
      if (bi) ro.observe(bi);
    }
  }

  /* ---- the photograph takes exactly the height that is going spare,
         measured rather than guessed, so nothing lands under the fold ---- */
  var benchIn = document.querySelector('.bench__in');
  if (benchIn) {
    var fitting = false;
    function fitBench() {
      if (fitting) return;
      fitting = true;
      benchIn.style.removeProperty('--pile-h');
      var top = benchIn.getBoundingClientRect().top + (window.scrollY || 0);
      var room = Math.round(innerHeight - top - 18);
      /* below this the two-column layout has already stacked */
      if (innerWidth > 980) {
        benchIn.style.setProperty('--pile-h', Math.max(360, Math.min(900, room)) + 'px');
      }
      fitting = false;
    }
    fitBench();
    addEventListener('resize', fitBench);
    addEventListener('load', fitBench);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBench);
  }


  /* ---- nav menus: keyboard and touch get the same menu as the pointer ---- */
  var menus = Array.prototype.slice.call(document.querySelectorAll('[data-menu]'));
  menus.forEach(function (m) {
    var top = m.querySelector(':scope > a');
    var list = m.querySelector('.nav__menu');
    if (!top || !list) return;

    function open(on) {
      m.classList.toggle('open', on);
      top.setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    m.addEventListener('mouseenter', function () { open(true); });
    m.addEventListener('mouseleave', function () { open(false); });
    m.addEventListener('focusin', function () { open(true); });
    m.addEventListener('focusout', function (e) {
      if (!m.contains(e.relatedTarget)) open(false);
    });
    /* on a touch screen the first tap opens the menu, the second follows */
    top.addEventListener('click', function (e) {
      if (!matchMedia('(hover: none)').matches) return;
      if (!m.classList.contains('open')) { e.preventDefault(); open(true); }
    });
    m.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { open(false); top.focus(); }
      if (e.key === 'ArrowDown' && document.activeElement === top) {
        e.preventDefault(); open(true);
        var first = list.querySelector('a');
        if (first) first.focus();
      }
    });
  });
  document.addEventListener('click', function (e) {
    menus.forEach(function (m) {
      if (!m.contains(e.target)) { m.classList.remove('open'); }
    });
  });

  /* ---------------------------------------------------------------
     Reels. A row of frames you push: drag it with the pointer, nudge
     it with the arrows, and the next frame always sits part-way in.
     --------------------------------------------------------------- */
  document.querySelectorAll('.reel').forEach(function (reel) {
    var track = reel.querySelector('.reel__track');
    if (!track) return;

    /* drag to scroll */
    var down = false, startX = 0, startLeft = 0, moved = 0;
    track.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      down = true; moved = 0;
      startX = e.clientX; startLeft = track.scrollLeft;
      track.classList.add('is-dragging');
      track.style.scrollSnapType = 'none';
    });
    track.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 3) {
        e.preventDefault();
        /* hold the pointer only once it is a drag, so a plain click still reaches the picture */
        if (!track.hasPointerCapture || !track.hasPointerCapture(e.pointerId)) { try { track.setPointerCapture(e.pointerId); } catch (err) {} }
      }
      moved = Math.max(moved, Math.abs(dx));
      track.scrollLeft = startLeft - dx;
    });
    function release(e) {
      if (!down) return;
      down = false;
      track.classList.remove('is-dragging');
      track.style.scrollSnapType = '';
      try { track.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    track.addEventListener('pointerup', release);
    track.addEventListener('pointercancel', release);
    track.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });

  });


  /* ------------------------------------------------------------------
     The page measures its reader the way the tool measures an audience:
     a thin trace along the bottom of the window that rises with movement
     and spikes when you click, with a ring at the cursor for the punch.
     A finger counts as much as a mouse: a tap lands the same punch, and
     the trace answers a drag or a scroll. Nothing at all if motion is
     unwelcome.
     ------------------------------------------------------------------ */
  var FX = ' ' + (document.body.dataset.fx || '') + ' ';
  if (FX.indexOf(' punch ') > -1
      && !matchMedia('(prefers-reduced-motion: reduce)').matches) {

    var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

    var cv = document.createElement('canvas');
    cv.className = 'punchfx';
    document.body.appendChild(cv);
    var cx = cv.getContext('2d');

    var H = 70, dpr = Math.min(devicePixelRatio || 1, fine ? 2 : 1.5);
    var N = 0, buf = [], level = 0, target = 0;
    /* a finger is never "outside" the page the way a mouse can be */
    var lastY = scrollY, lastX = 0, lastPy = 0, moved = 0, inside = !fine;
    var rings = [];

    function size() {
      var w = innerWidth;
      cv.width = w * dpr; cv.height = H * dpr;
      cv.style.width = w + 'px'; cv.style.height = H + 'px';
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.max(80, Math.round(w / 3));
      if (n !== N) { buf = new Array(n).fill(0); N = n; }
    }
    size();
    addEventListener('resize', size);

    addEventListener('scroll', function () {
      target += Math.min(Math.abs(scrollY - lastY) / 90, 0.55);
      lastY = scrollY;
    }, { passive: true });

    addEventListener('pointermove', function (e) {
      inside = true;
      if (lastX) {
        var d = Math.hypot(e.clientX - lastX, e.clientY - lastPy);
        moved += Math.min(d / 260, 0.22);
      }
      lastX = e.clientX; lastPy = e.clientY;
    }, { passive: true });

    addEventListener('pointerleave', function () { if (fine) inside = false; });
    /* a finger lifting is not a hand leaving the page, so the trace stays */
    addEventListener('pointerup', function () { if (!fine) lastX = 0; }, { passive: true });

    addEventListener('pointerdown', function (e) {
      target += 1.15;                                   /* the punch itself */
      /* a laugh does not leave in a neat circle: a handful of fronts go
         their own way, each one or two or three lines travelling together */
      var fronts = [], n = 2 + Math.floor(Math.random() * 4);
      for (var f = 0; f < n; f++) {
        fronts.push({
          a: Math.random() * Math.PI * 2,
          w: 0.26 + Math.random() * 0.46,
          layers: 1 + Math.floor(Math.random() * 3),
          sp: 0.82 + Math.random() * 0.4
        });
      }
      rings.push({ x: e.clientX, y: e.clientY, t: 0, fronts: fronts });
      while (rings.length > 8) rings.shift();
    }, { passive: true });

    var ring = document.createElement('canvas');
    ring.className = 'punchfx punchfx--ring';
    document.body.appendChild(ring);
    var rx = ring.getContext('2d');
    function sizeRing() {
      ring.width = innerWidth * dpr; ring.height = innerHeight * dpr;
      ring.style.width = innerWidth + 'px'; ring.style.height = innerHeight + 'px';
      rx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    sizeRing();
    addEventListener('resize', sizeRing);

    function frame() {
      target += inside ? moved : 0;
      moved = 0;
      target *= 0.86;                                   /* the laugh dies down */
      level += (target - level) * 0.35;
      buf.push(Math.max(level, 0)); buf.shift();

      var w = innerWidth;
      cx.clearRect(0, 0, w, H);
      var step = w / (N - 1), base = H - 6;

      cx.beginPath();
      cx.moveTo(0, base);
      for (var i = 0; i < N; i++) cx.lineTo(i * step, base - Math.min(buf[i], 1.6) * (H - 14));
      cx.lineTo(w, base);
      var g = cx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(216,32,28,.26)');
      g.addColorStop(1, 'rgba(216,32,28,0)');
      cx.fillStyle = g; cx.fill();

      cx.beginPath();
      for (var j = 0; j < N; j++) {
        var y = base - Math.min(buf[j], 1.6) * (H - 14);
        j ? cx.lineTo(j * step, y) : cx.moveTo(0, y);
      }
      cx.strokeStyle = 'rgba(216,32,28,.72)'; cx.lineWidth = 1.4; cx.stroke();

      /* at rest the page keeps nothing of this: the trace fades away */
      var peak = 0;
      for (var q = 0; q < N; q++) if (buf[q] > peak) peak = buf[q];
      cv.style.opacity = Math.min(1, peak * 6).toFixed(3);

      rx.clearRect(0, 0, innerWidth, innerHeight);
      for (var k = rings.length - 1; k >= 0; k--) {
        var r = rings[k];
        r.t += 0.0055;                                  /* it takes its time */
        if (r.t >= 1) { rings.splice(k, 1); continue; }
        rx.lineCap = 'round'; rx.lineJoin = 'round';
        for (var fi = 0; fi < r.fronts.length; fi++) {
          var fr = r.fronts[fi];
          var e = 1 - Math.pow(1 - Math.min(r.t * fr.sp, 1), 2.2);
          var R = 6 + e * 132;
          var amp = 0.075 * (1 - r.t), spin = r.t * 0.7;
          for (var L = 0; L < fr.layers; L++) {
            var RR = R - L * 12;
            if (RR < 5) continue;
            rx.beginPath();
            for (var a2 = 0; a2 <= 56; a2++) {
              var th = fr.a - fr.w + (a2 / 56) * fr.w * 2;
              var rr = RR * (1 + amp * Math.cos(16 * th + spin));
              var px = r.x + rr * Math.cos(th), py = r.y + rr * Math.sin(th);
              a2 ? rx.lineTo(px, py) : rx.moveTo(px, py);
            }
            var fade = Math.pow(1 - r.t, 1.4) * (0.52 - L * 0.14);
            rx.strokeStyle = 'rgba(216,32,28,' + fade.toFixed(3) + ')';
            rx.lineWidth = (2.1 - L * 0.5) * (1 - r.t) + 0.35;
            rx.stroke();
          }
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- chains ----------
     Each chain is built link by link, every link hanging from the one above
     it. A knock at the top travels down the line, so the whole length moves
     and the ends lag behind, the way hanging iron does. Scrolling drags on
     it, a click knocks it, and otherwise it keeps a slow breath of its own. */
  if (FX.indexOf(' chains ') > -1
      && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var chains = [].slice.call(document.querySelectorAll('.chain'));
    if (chains.length && matchMedia('(min-width: 1151px)').matches) {
      document.body.classList.add('chains-live');
      var N = Math.ceil((innerHeight + 300) / 120) + 1;
      var ropes = chains.map(function (el, i) {
        el.innerHTML = '';
        var host = el, segs = [];
        for (var n = 0; n < N; n++) {
          var d = document.createElement('div');
          d.className = 'lnk';
          host.appendChild(d); host = d;
          segs.push({ el: d, a: 0, v: 0 });
        }
        return { segs: segs, ph: i * 2.3, sp: 0.00026 + i * 0.00007, pull: i ? -1 : 1 };
      });
      var lastY = scrollY, t0 = performance.now();

      var knock = function (f) {
        ropes.forEach(function (r) {
          r.segs[0].v += f * r.pull * 0.9;
          r.segs[Math.floor(r.segs.length / 3)].v += f * r.pull * 0.35;
        });
      };
      addEventListener('scroll', function () {
        var d = scrollY - lastY; lastY = scrollY;
        knock(Math.max(-90, Math.min(90, d)) * 0.030);
      }, { passive: true });
      addEventListener('pointerdown', function (e) {
        var w = innerWidth || 1;
        ropes.forEach(function (r, i) {
          var near = i ? e.clientX / w : 1 - e.clientX / w;   /* nearer, harder */
          var f = (0.25 + 0.95 * near) * (1.0 + Math.random() * 0.8) * r.pull;
          r.segs[0].v += f;
          r.segs[1 + Math.floor(Math.random() * (r.segs.length - 1))].v += f * 0.5;
        });
      }, { passive: true });

      (function frame(t) {
        var dt = Math.min(34, t - t0); t0 = t;
        var k = dt / 16.7;
        ropes.forEach(function (r) {
          r.segs[0].v += Math.sin(t * r.sp + r.ph) * 0.0026 * k;   /* its own breath */
          var segs = r.segs, prev = 0;
          for (var n = 0; n < segs.length; n++) {
            var c = segs[n];
            var up = n ? segs[n - 1].a : 0;                /* the link it hangs from */
            var dn = n + 1 < segs.length ? segs[n + 1].a : c.a;
            c.v += (up - c.a) * 0.0135 * k;                 /* pulled into line above */
            c.v += (dn - c.a) * 0.0042 * k;                 /* and dragged by the one below */
            c.v -= c.a * (0.0013 + n * 0.00035) * k;         /* the weight hanging true */
            c.v *= Math.pow(0.9930 - n * 0.0009, k);        /* the tail tires first */
          }
          /* smooth along the line, so neighbours cannot saw against each other */
          var vs = segs.map(function (c) { return c.v; });
          for (var m = 0; m < segs.length; m++) {
            var a0 = vs[m - 1] === undefined ? vs[m] : vs[m - 1];
            var b0 = vs[m + 1] === undefined ? vs[m] : vs[m + 1];
            segs[m].v = a0 * 0.15 + vs[m] * 0.70 + b0 * 0.15;
          }
          for (var n2 = 0; n2 < segs.length; n2++) {
            var g = segs[n2];
            g.a += g.v * k;
            if (g.a > 9) { g.a = 9; g.v *= -0.25; }
            if (g.a < -9) { g.a = -9; g.v *= -0.25; }
            var rel = Math.max(-2.2, Math.min(2.2, g.a - prev)); prev = g.a;
            g.el.style.setProperty('--sw', rel.toFixed(3) + 'deg');
          }
        });
        requestAnimationFrame(frame);
      })(t0);
    }
  }


  /* ---------- popcorn ----------
     Every so often one kernel flies in from the right along an arc and comes
     to rest on the top edge of a picture. Over the Scorsese headline it lands
     above the word "it". Every frame on the page is a ledge: the pointer
     shoves a kernel along it, and because the kernel has weight, a slow nudge
     moves it an inch and a fast swipe sends it off the end, where it falls.
     One at a time, never a shower. */
  if (FX.indexOf(' popcorn ') > -1
      && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var figs = [].slice.call(document.querySelectorAll('.article figure'))
      .filter(function (f) {
        var m = f.querySelector('img, video');
        /* the bucket has popcorn of its own */
        return m && !/htw-popcorn/.test(m.getAttribute('src') || '');
      });

    if (figs.length) {
      var SIZE = function () { return innerWidth < 760 ? 20 : 26; };
      var live = [], flying = 0, ticking = false;

      /* the page may be served under a base path, so take it from the stylesheet */
      var css = document.querySelector('link[rel="stylesheet"][href*="site.css"]');
      var BASE = css ? css.getAttribute('href').replace(/assets\/site\.css.*$/, '') : '';
      function make() {
        var el = document.createElement('img');
        el.className = 'kernel'; el.alt = '';
        el.src = BASE + 'assets/img/kernel-' + (1 + Math.floor(Math.random() * 3)) + '.png';
        return el;
      }

      /* the top edge is the ledge, so that is the line that has to be on screen */
      function inView(f) {
        var r = f.getBoundingClientRect();
        return r.top > 60 && r.top < innerHeight - 90 && r.width > 90;
      }

      function land(fig) {
        var m = fig.querySelector('img, video');
        var src = m.getAttribute('src') || '';
        /* the ledge is the picture's own top edge, not the figure box around it */
        var w = m.offsetWidth || fig.clientWidth, mo = m.offsetLeft || 0, size = SIZE();
        var frac = /scorsese-irishman-headline/.test(src) ? 0.80
                 : 0.18 + Math.random() * 0.64;
        var lx = mo + w * frac - size / 2, ly = (m.offsetTop || 0) - size + 4;
        var sx = mo + w + 90 + Math.random() * 70, sy = ly - 150 - Math.random() * 70;
        var cxp = (sx + lx) / 2, cyp = Math.min(sy, ly) - 70;

        var el = make(); fig.appendChild(el); flying++; fig.__hasK = true; fig.__had = true;
        var t0 = performance.now(), dur = 1150 + Math.random() * 450;
        var spin = (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 300);
        var rest = Math.random() * 24 - 12;
        (function fly(t) {
          var k = Math.min(1, (t - t0) / dur);
          var e = 1 - Math.pow(1 - k, 1.7), u = 1 - e;
          var x = u * u * sx + 2 * u * e * cxp + e * e * lx;
          var y = u * u * sy + 2 * u * e * cyp + e * e * ly;
          el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate('
            + (spin * u + rest * e).toFixed(1) + 'deg)';
          if (k < 1) requestAnimationFrame(fly);
          else {
            flying--;
            live.push({ el: el, fig: fig, x: lx, y: ly, vx: 0, rot: rest, size: size,
                        left: mo, right: mo + w,
                        mass: 0.85 + Math.random() * 0.3, fell: false });
          }
        })(t0);
      }

      function step(k, s) {
        if (k.fell) {                                   /* off the ledge, in the air */
          k.vy += 0.52 * s; k.x += k.vx * s; k.y += k.vy * s; k.rot += k.spin * s;
          k.el.style.transform = 'translate(' + k.x.toFixed(1) + 'px,' + k.y.toFixed(1) + 'px) rotate(' + k.rot.toFixed(1) + 'deg)';
          if (k.y > innerHeight + 60) { k.el.remove(); return false; }
          return true;
        }
        if (Math.abs(k.vx) > 0.04) {
          k.x += k.vx * s;
          k.rot += k.vx * 2.6 * s;                      /* it rolls as it goes */
          k.vx *= Math.pow(0.90, s);
          if (k.x + k.size < k.left + 2 || k.x > k.right - 2) {   /* past the end of the frame */
            var r = k.el.getBoundingClientRect();
            k.el.style.position = 'fixed';
            k.x = r.left; k.y = r.top; k.vy = 0;
            k.spin = (Math.random() - 0.5) * 10 + k.vx * 1.5;
            k.fell = true;
          }
          k.el.style.transform = 'translate(' + k.x.toFixed(1) + 'px,' + k.y.toFixed(1) + 'px) rotate(' + k.rot.toFixed(1) + 'deg)';
        } else k.vx = 0;
        return true;
      }

      function run() {
        if (ticking) return;
        ticking = true;
        var t0 = performance.now();
        (function frame(t) {
          var s = Math.min(34, t - t0) / 16.7; t0 = t;
          live = live.filter(function (k) { return step(k, s); });
          if (live.some(function (k) { return k.fell || Math.abs(k.vx) > 0.04; })) requestAnimationFrame(frame);
          else ticking = false;
        })(t0);
      }

      /* ---- pushing, by mouse or by finger ---- */
      function drop(k, vy0, spin) {
        var r = k.el.getBoundingClientRect();
        k.el.style.position = 'fixed';
        k.x = r.left; k.y = r.top; k.vy = vy0 || 0;
        k.spin = spin || (Math.random() - 0.5) * 12;
        k.fell = true;
      }
      function shove(k, dx, dy) {
        if (k.fell) return;
        /* a shove cannot throw it faster than the hand that shoved it, so a
           slow nudge inches it along and a quick swipe sends it off the end */
        var want = Math.max(-52, Math.min(52, dx)) * 0.92 / k.mass;
        k.vx = want > 0 ? Math.max(k.vx, want) : Math.min(k.vx, want);
        if (dy > 7 && Math.abs(dy) > Math.abs(dx)) drop(k, dy * 0.12);   /* swatted down */
      }
      function nearest(x, y, reach) {
        var best = null, bd = reach;
        live.forEach(function (k) {
          if (k.fell) return;
          var r = k.el.getBoundingClientRect();
          var d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
          if (d < bd) { bd = d; best = k; }
        });
        return best;
      }

      var px = null, py = 0;
      addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;            /* fingers are handled below */
        if (px === null) { px = e.clientX; py = e.clientY; return; }
        var dx = e.clientX - px, dy = e.clientY - py;
        px = e.clientX; py = e.clientY;
        if (!dx && !dy) return;
        live.forEach(function (k) {
          if (k.fell) return;
          var r = k.el.getBoundingClientRect();
          var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          /* measure to the whole path the pointer took since the last event,
             so a quick swipe does not jump straight over the kernel */
          var ax = px - dx, ay = py - dy, len2 = dx * dx + dy * dy;
          var t = len2 ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / len2)) : 0;
          if (Math.hypot(cx - (ax + dx * t), cy - (ay + dy * t)) > r.width * 0.8 + 10) return;
          shove(k, dx, dy);
        });
        run();
      }, { passive: true });

      /* A finger gets the same game. The page only stops scrolling while the
         touch actually started on a kernel, and a tap flicks it off. */
      if (matchMedia('(pointer: coarse)').matches) {
        var held = null, tx = 0, ty = 0, travelled = 0;
        addEventListener('touchstart', function (e) {
          var t = e.changedTouches[0];
          held = nearest(t.clientX, t.clientY, 44);
          tx = t.clientX; ty = t.clientY; travelled = 0;
        }, { passive: true });
        addEventListener('touchmove', function (e) {
          if (!held || held.fell) return;
          var t = e.touches[0];
          var dx = t.clientX - tx, dy = t.clientY - ty;
          tx = t.clientX; ty = t.clientY; travelled += Math.abs(dx) + Math.abs(dy);
          if (e.cancelable) e.preventDefault();
          shove(held, dx, dy); run();
        }, { passive: false });
        addEventListener('touchend', function () {
          if (held && !held.fell && travelled < 8) {      /* a tap tips it over */
            held.vx += (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 3);
            run();
          }
          held = null;
        }, { passive: true });
      }

      /* one picture at a time, with a pause between, so kernels arrive here
         and there rather than all at once */
      var queue = [];
      (function serve() {
        setTimeout(function () {
          queue = queue.filter(function (f) { return !f.__had; });
          if (!flying) {
            /* a picture waiting out of sight keeps its place in the queue */
            for (var i = 0; i < queue.length; i++) {
              if (inView(queue[i])) { land(queue.splice(i, 1)[0]); break; }
            }
          }
          serve();
        }, 900 + Math.random() * 1400);
      })();

      /* a picture is served once and once only, however often it scrolls past */
      function want(fig) {
        if (fig.__had || queue.indexOf(fig) > -1) return;
        queue.push(fig);
      }

      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) want(e.target); });
        }, { rootMargin: '-8% 0px -14% 0px', threshold: 0.35 });
        figs.forEach(function (f) { io.observe(f); });
      } else figs.forEach(want);


    }
  }


  /* ---------- the deck ----------
     The cards counted in the frame table fall past the reader as the page
     moves, down the clear ground either side of the column of text. Scrolling
     is what deals them, and the seven of diamonds turns up more than its share,
     which is the whole point of the piece. */
  if (FX.indexOf(' cards ') > -1
      && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var rain = document.querySelector('.rain');
    var column = document.querySelector('.article');
    if (rain && column) {
      var roomy = function () { return innerWidth >= 1000; };
      var DECK = ['7S','QD','5C','7C','KD','5S','2D','KH','4S','9D','9S','3S','8C','2C','9H','QS','JC','10C',
                  '7D','7D','7D','7D','7D'];     /* the trick card, more often */
      var cssLink = document.querySelector('link[rel="stylesheet"][href*="site.css"]');
      var ROOT = cssLink ? cssLink.getAttribute('href').replace(/assets\/site\.css.*$/, '') : '';
      var falling = [], lastY = scrollY, since = 0, side = Math.random() < 0.5, spinning = false;
      var BACK = ROOT + 'assets/img/cards/back.png';
      new Image().src = BACK;                       /* ready before the first turn */

      /* the clear ground is whatever the words and pictures do not use */
      function occupied() {
        var l = Infinity, r = 0;
        [].slice.call(column.children).forEach(function (el) {
          var m = el.tagName === 'FIGURE' ? el.querySelector('img, video') : null;
          var box = (m || el).getBoundingClientRect();
          if (box.width < 40 || box.bottom < -200 || box.top > innerHeight + 200) return;
          l = Math.min(l, box.left); r = Math.max(r, box.right);
        });
        if (l === Infinity) { var c = column.getBoundingClientRect(); l = c.left; r = c.right; }
        return { left: l, right: r };
      }

      function deal(pace) {
        var wide = roomy();
        if (falling.length > (wide ? 13 : 2)) return;
        var box = occupied();
        var w = wide ? 48 + Math.random() * 40 : 26 + Math.random() * 14, h = w * 1.4;
        var band = side ? [-w * 0.35, Math.max(-w * 0.35, box.left - w - 14)]
                        : [box.right + 10, innerWidth - w * 0.65];
        side = !side;
        /* a phone has no clear ground beside the words, so they fall behind
           them instead, smaller and fewer */
        var behind = false;
        if (band[1] <= band[0]) {
          if (wide) return;
          /* on a phone they keep to the edges of the screen, framing the
             column rather than crossing it */
          band = side ? [-w * 0.45, innerWidth * 0.10]
                      : [innerWidth * 0.90 - w * 0.55, innerWidth - w * 0.45];
          behind = true;
        }
        var el = document.createElement('img');
        el.className = 'card';
        var face = ROOT + 'assets/img/cards/' + DECK[Math.floor(Math.random() * DECK.length)] + '.svg';
        el.src = face;
        el.alt = '';
        el.style.width = w.toFixed(0) + 'px';
        rain.appendChild(el);
        falling.push({
          el: el, w: w, h: h, behind: behind, face: face, facing: true,
          x: band[0] + Math.random() * (band[1] - band[0]),
          y: -h - Math.random() * 120,
          vy: 1.1 + Math.random() * 1.3 + pace * 0.25,
          sway: 0.5 + Math.random() * 1.1, ph: Math.random() * 6.28,
          rot: Math.random() * 360, spin: (Math.random() - 0.5) * 2.4,
          tilt: Math.random() * 6.28, tsp: 0.012 + Math.random() * 0.02
        });
        spin();
      }

      function spin() {
        if (spinning) return;
        spinning = true;
        var t0 = performance.now();
        (function frame(t) {
          var s = Math.min(34, t - t0) / 16.7; t0 = t;
          falling = falling.filter(function (c) {
            c.y += c.vy * s * (1 + drag * 0.5);
            c.ph += 0.016 * s; c.rot += c.spin * s; c.tilt += c.tsp * s;
            var x = c.x + Math.sin(c.ph) * c.sway * 9;
            /* a card turning over catches the light edge on, and shows its
               back when it has gone past the turn */
            var cos = Math.cos(c.tilt), flat = Math.abs(cos);
            var facing = cos >= 0;
            if (facing !== c.facing) { c.facing = facing; c.el.src = facing ? c.face : BACK; }
            c.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px,0) rotate('
              + c.rot.toFixed(1) + 'deg) scaleX(' + (0.25 + 0.75 * flat).toFixed(3) + ')';
            /* behind the words on a phone, so they keep their distance */
            c.el.style.opacity = ((0.5 + 0.45 * flat) * (c.behind ? 0.5 : 1)).toFixed(2);
            if (c.y > innerHeight + c.h) { c.el.remove(); return false; }
            return true;
          });
          drag *= Math.pow(0.90, s);
          if (falling.length) requestAnimationFrame(frame); else spinning = false;
        })(t0);
      }

      /* scrolling deals them, and a fast scroll hurries the ones in the air */
      var drag = 0;
      addEventListener('scroll', function () {
        var d = scrollY - lastY; lastY = scrollY;
        since += Math.abs(d);
        drag = Math.min(2.6, drag + Math.abs(d) * 0.012);
        var every = roomy() ? 230 : 520;
        while (since > every) { since -= every; deal(Math.min(3, Math.abs(d) / 14)); }
      }, { passive: true });
    }
  }


  /* ---------- a page read as a book ----------
     The sheet is a window two pages wide and one page tall. Each part is set
     in columns the width of a page, so the words fill the page the reader
     meets first, carry to the facing page, and run on to the next spread.
     Turning slides that run by one spread, and the buttons never move. */
  var book = document.querySelector('.book');
  if (book) {
    var sheet = book.querySelector('.book__sheet');
    /* the cover first, then the parts in order */
    var leaves = [book.querySelector('.leaf--cover')]
      .concat([].slice.call(book.querySelectorAll('.book__sheet .leaf')))
      .filter(Boolean);
    var tabs = [].slice.call(book.querySelectorAll('.book__tab'));
    var count = book.querySelector('.book__count');
    var noA = book.querySelector('.book__no--first');
    var noB = book.querySelector('.book__no--second');
    var fwd = book.querySelector('.book__turn[data-step="1"]');
    var back = book.querySelector('.book__turn[data-step="-1"]');
    var cover = count ? (count.dataset.cover || 'Cover') : '';
    var rtl = book.dataset.rtl === '1';
    var spreads = [];
    var at = 0;

    function gap() {
      var g = parseFloat(getComputedStyle(book).getPropertyValue('--colgap'));
      return isNaN(g) ? 64 : g;
    }
    function page1() { return (sheet.clientWidth - gap()) / 2; }   /* one page wide */
    function frame() { return sheet.clientWidth + gap(); }          /* one spread on */

    /* how many pages each part runs to, at this width */
    function cast() {
      var narrow = !matchMedia('(min-width: 861px)').matches;
      var was = spreads[at];
      var g = gap(), fr = sheet.clientWidth + g;
      spreads = [];
      var page = 1;
      leaves.forEach(function (leaf, i) {
        var hidden = leaf.hidden;
        leaf.hidden = false;
        leaf.style.transform = '';
        var isCover = leaf.classList.contains('leaf--cover');
        var cols = Math.max(1, Math.round((leaf.scrollWidth + g) / (page1() + g)));
        var n = (isCover || narrow) ? 1 : Math.max(1, Math.ceil(cols / 2));
        for (var sp = 0; sp < n; sp++) {
          spreads.push({ leaf: leaf, part: i, sp: sp, page: page + sp * 2, cover: isCover });
        }
        if (!isCover) page += n * 2;     /* a part starts on a fresh spread */
        leaf.hidden = hidden;
      });
      var keep = 0;
      if (was) spreads.forEach(function (s, k) {
        if (s.part === was.part && s.sp <= was.sp) keep = k;
      });
      show(keep, 'first');
    }

    function show(n, how) {
      n = Math.max(0, Math.min(spreads.length - 1, n));
      var s = spreads[n];
      if (!s) return;
      at = n;
      leaves.forEach(function (l) { l.hidden = l !== s.leaf; });
      var slide = s.sp * frame();
      s.leaf.style.transform = s.cover ? ''
        : 'translateX(' + (rtl ? slide : -slide).toFixed(2) + 'px)';
      book.dataset.at = s.cover ? 0 : 1;
      tabs.forEach(function (t, i) {
        if (i === s.part) t.setAttribute('aria-current', 'true');
        else t.removeAttribute('aria-current');
      });
      back.disabled = n === 0;
      fwd.disabled = n === spreads.length - 1;
      if (count) count.textContent = s.cover ? cover : (s.part + ' / ' + (leaves.length - 1));
      if (noA && noB) {
        noA.textContent = s.cover ? '' : s.page;
        noB.textContent = s.cover ? '' : (s.page + 1);
      }
      if (how !== 'first') {
        /* bring the whole spread into view, so the buttons stay where the
           reader last saw them from one turn to the next */
        var r = book.getBoundingClientRect();
        var top = r.top + scrollY - Math.max(24, (innerHeight - r.height) / 2);
        if (r.top < 70 || r.bottom > innerHeight - 10) scrollTo({ top: top, behavior: 'smooth' });
        history.replaceState(null, '', '#part-' + s.part);
      }
    }

    /* ---- the turn itself: a sheet swinging on the spine ----
       Forward in Hebrew the left page lifts, so the new left page is
       uncovered as it rises; past the upright its other side comes down
       over the old right page. Mirrored for a book read the other way. */
    var TURN_MS = 620, turning = false;

    function colOf(sp, side) {          /* side: 'l' or 'r' */
      var base = sp * 2;
      if (rtl) return side === 'r' ? base : base + 1;
      return side === 'l' ? base : base + 1;
    }

    /* one page of a leaf, clipped to a page-wide window */
    function pageOf(leaf, col) {
      var wrap = document.createElement('div');
      wrap.className = 'flip__page';
      wrap.style.width = sheet.clientWidth + 'px';
      /* the players are swapped for boxes of exactly their size, so the
         copy breaks into columns at the very same places as the page */
      var was = leaf.hidden;
      leaf.hidden = false;
      var live = [].slice.call(leaf.querySelectorAll('iframe, video, audio'));
      var box = live.map(function (n) {
        var r = n.getBoundingClientRect();
        return { w: r.width, h: r.height };
      });
      var c = leaf.cloneNode(true);
      leaf.hidden = was;
      c.removeAttribute('hidden');
      c.style.transform = 'none';
      [].slice.call(c.querySelectorAll('iframe, video, audio, script')).forEach(function (n, k) {
        var d = document.createElement('div');
        var m = box[k] || { w: 0, h: 0 };
        d.style.cssText = 'width:' + m.w + 'px;height:' + m.h + 'px;background:#10100E;';
        n.parentNode.replaceChild(d, n);
      });
      [].slice.call(c.querySelectorAll('[id]')).forEach(function (n) { n.removeAttribute('id'); });
      wrap.appendChild(c);
      var off = col * (page1() + gap());
      if (rtl) { wrap.style.right = '0'; wrap.style.transform = 'translateX(' + off + 'px)'; }
      else { wrap.style.left = '0'; wrap.style.transform = 'translateX(' + (-off) + 'px)'; }
      return wrap;
    }

    function face(kind, leaf, col) {
      var f = document.createElement('div');
      f.className = 'flip__face flip__face--' + kind;
      f.appendChild(pageOf(leaf, col));
      return f;
    }
    function side(which, leaf, col) {
      var s = document.createElement('div');
      s.className = 'flip__side flip__side--' + which;
      s.appendChild(pageOf(leaf, col));
      return s;
    }

    function turn(to, dir) {
      to = Math.max(0, Math.min(spreads.length - 1, to));
      var from = spreads[at], nxt = spreads[to];
      var still = !matchMedia('(min-width: 861px)').matches ||
                  matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (turning || to === at || !from || !nxt) return;
      if (still) { show(to); return; }
      if (from.cover || nxt.cover) { coverTurn(to, dir); return; }

      turning = true;
      var liftRight = dir > 0 ? !rtl : rtl;
      var flip = document.createElement('div');
      flip.className = 'flip';
      flip.style.left = sheet.offsetLeft + 'px';
      flip.style.top = sheet.offsetTop + 'px';
      flip.style.width = sheet.offsetWidth + 'px';
      flip.style.height = sheet.offsetHeight + 'px';
      flip.style.setProperty('--pg', page1() + 'px');
      flip.style.setProperty('--hg', (gap() / 2) + 'px');
      flip.style.setProperty('--turn-ms', TURN_MS + 'ms');

      var sh = document.createElement('div');
      sh.className = 'flip__sheet flip__sheet--' + (liftRight ? 'r' : 'l');
      if (liftRight) {
        flip.appendChild(side('left', from.leaf, colOf(from.sp, 'l')));
        flip.appendChild(side('right', nxt.leaf, colOf(nxt.sp, 'r')));
        sh.appendChild(face('front', from.leaf, colOf(from.sp, 'r')));
        sh.appendChild(face('back', nxt.leaf, colOf(nxt.sp, 'l')));
      } else {
        flip.appendChild(side('left', nxt.leaf, colOf(nxt.sp, 'l')));
        flip.appendChild(side('right', from.leaf, colOf(from.sp, 'r')));
        sh.appendChild(face('front', from.leaf, colOf(from.sp, 'l')));
        sh.appendChild(face('back', nxt.leaf, colOf(nxt.sp, 'r')));
      }
      flip.appendChild(sh);
      sheet.parentNode.appendChild(flip);
      show(to);

      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          sh.style.transform = 'translateZ(1px) rotateY(' + (liftRight ? -180 : 180) + 'deg)';
        });
      });
      setTimeout(function () {
        if (flip.parentNode) flip.parentNode.removeChild(flip);
        turning = false;
      }, TURN_MS + 40);
    }

    /* the board of the cover swings on the spine too */
    function coverTurn(to, dir) {
      var cv = book.querySelector('.leaf--cover');
      var open = 'rotateY(' + (rtl ? 104 : -104) + 'deg)';
      turning = true;
      cv.style.transformOrigin = rtl ? '100% 50%' : '0% 50%';
      if (dir > 0) {                      /* opening: the board lifts away */
        var ghost = cv.cloneNode(true);
        ghost.style.pointerEvents = 'none';
        cv.parentNode.appendChild(ghost);
        show(to);
        requestAnimationFrame(function () {
          ghost.style.transition = 'transform ' + TURN_MS + 'ms cubic-bezier(.42,.02,.32,1), opacity 260ms ' + (TURN_MS - 240) + 'ms linear';
          ghost.style.transform = open;
          ghost.style.opacity = '0';
        });
        setTimeout(function () {
          if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
          turning = false;
        }, TURN_MS + 40);
      } else {                            /* closing: it comes back down */
        show(to);
        cv.style.transition = 'none';
        cv.style.transform = open;
        cv.style.opacity = '0';
        requestAnimationFrame(function () {
          cv.style.transition = 'transform ' + TURN_MS + 'ms cubic-bezier(.42,.02,.32,1), opacity 220ms linear';
          cv.style.transform = '';
          cv.style.opacity = '';
        });
        setTimeout(function () {
          cv.style.transition = ''; cv.style.transform = ''; cv.style.opacity = '';
          turning = false;
        }, TURN_MS + 40);
      }
    }

    function go(step) { turn(at + step, step); }
    function toPart(i) {
      for (var k = 0; k < spreads.length; k++) {
        if (spreads[k].part === i) { turn(k, k < at ? -1 : 1); return; }
      }
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () { toPart(+t.dataset.go); });
    });
    [].slice.call(book.querySelectorAll('.book__turn')).forEach(function (b2) {
      b2.addEventListener('click', function () { go(+b2.dataset.step); });
    });

    addEventListener('keydown', function (e) {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '') || e.metaKey || e.ctrlKey) return;
      if (e.key === 'ArrowRight') go(rtl ? -1 : 1);
      else if (e.key === 'ArrowLeft') go(rtl ? 1 : -1);
      else return;
      e.preventDefault();
    });

    var sx = null, sy = 0;
    book.addEventListener('touchstart', function (e) {
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, { passive: true });
    book.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      sx = null;
      if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return;   /* a scroll, not a turn */
      go((dx < 0) === rtl ? -1 : 1);
    }, { passive: true });

    var timer;
    addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(cast, 180); });
    addEventListener('load', function () { setTimeout(cast, 60); });
    cast();
    var hm = (location.hash || '').match(/^#part-(\d+)$/);
    if (hm) toPart(Math.min(leaves.length - 1, parseInt(hm[1], 10)));
  }


  /* ---- a picture with a second one under the pointer: a tap shows it on a phone ---- */
  document.addEventListener('click', function (e) {
    var f = e.target.closest('figure.swap');
    document.querySelectorAll('figure.swap.is-on').forEach(function (o) { if (o !== f) o.classList.remove('is-on'); });
    if (f && !e.target.closest('a')) f.classList.toggle('is-on');
  });

  /* ---- desert: sand blowing in the wind, and the sea parted above the footer ---- */
  if (/(^|\s)desert(\s|$)/.test(document.body.dataset.fx || '')) {
    var foot = document.querySelector('footer.foot'), sea = null;
    if (foot) {
      sea = document.createElement('div'); sea.className = 'redsea'; sea.setAttribute('aria-hidden', 'true');
      sea.innerHTML = '<div class="redsea__leap"><span></span></div><i class="redsea__splash redsea__splash--in"></i><i class="redsea__splash redsea__splash--out"></i>';
      foot.parentNode.insertBefore(sea, foot);
      /* the dolphin leaps once from one wall of water to the other, the first time the sea comes into view */
      if ('IntersectionObserver' in window) {
        var seen = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio > .55) { sea.classList.add('is-leaping'); seen.disconnect(); } });
        }, { threshold: [0, .55, .8] });
        seen.observe(sea);
      }
    }
    /* the sky over the top of the page, as far as the credits */
    var sky = document.createElement('div'); sky.className = 'desert-sky'; sky.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(sky, document.body.firstChild);
    function skyTo() {
      var ps = document.querySelectorAll('.article .prose p, .article .lede'), last = null;
      for (var i = 0; i < ps.length; i++) if (/Atias/.test(ps[i].textContent)) last = ps[i];
      var end = last ? last.getBoundingClientRect().bottom + window.scrollY : 600;
      sky.style.height = (end + 90) + 'px';
      return end + 90;
    }
    /* things in the sand along the page, set by hand so they do not read as a pattern:
       where on the page (0 to 1), which side, how big */
    (function () {
      var plan = [
        ['acacia', .04, 'L', 1.0], ['columns', .15, 'R', .95], ['scatter', .27, 'L', .8],
        ['bones', .4, 'R', 1.0], ['boulder', .52, 'L', .9], ['acacia', .63, 'R', .7],
        ['slab', .75, 'L', 1.0], ['basalt', .88, 'R', .85]
      ];
      var field = document.createElement('div'); field.className = 'dunes'; field.setAttribute('aria-hidden', 'true');
      document.body.appendChild(field);
      function lay() {
        var top = skyTo() + 40, bottom = (sea ? sea.offsetTop : document.documentElement.scrollHeight) - 140;
        field.innerHTML = '';
        plan.forEach(function (p, i) {
          var el = document.createElement('span');
          el.className = 'dunes__' + p[0] + (p[2] === 'R' ? ' is-right' : ' is-left');
          el.style.top = Math.round(top + p[1] * (bottom - top)) + 'px';
          el.style.transform = 'scale(' + p[3] + ')' + (p[2] === 'R' && (p[0] === 'acacia' || p[0] === 'bones' || p[0] === 'slab') ? ' scaleX(-1)' : '');
          field.appendChild(el);
        });
      }
      lay(); window.addEventListener('load', lay); window.addEventListener('resize', lay);
      if ('ResizeObserver' in window) { var lastH = 0; new ResizeObserver(function () { var h = document.body.offsetHeight; if (Math.abs(h - lastH) > 40) { lastH = h; lay(); } }).observe(document.body); }
    })();
    /* the tumbleweed keeps to the line of the page where it set out:
       each pass starts near the bottom of the screen, then scrolls with the page */
    Array.prototype.forEach.call(document.querySelectorAll('.desert__lane'), function (lane) {
      var weed = lane.querySelector('.desert__weed');
      function placeLane() {
        var y = window.scrollY + window.innerHeight * (0.7 + Math.random() * 0.2) - 160;
        var seaTop = document.querySelector('.redsea'), max = (seaTop ? seaTop.offsetTop : document.documentElement.scrollHeight) - 150;
        lane.style.top = Math.max(0, Math.min(y, max)) + 'px';
      }
      placeLane();
      weed.addEventListener('animationstart', placeLane);
      weed.addEventListener('animationiteration', placeLane);
    });
    var cv = document.querySelector('.desert__sand');
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (cv && cv.getContext && !still) {
      var cx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), grains = [], gust = 0, t = 0;
      var cols = ['246,232,200', '233,210,160', '201,164,106', '255,246,226'];
      function size() {
        W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var n = Math.round(Math.min(220, W * H / 7000));
        while (grains.length < n) grains.push(grain(true));
        grains.length = n;
      }
      function grain(any) {
        return { x: any ? Math.random() * W : -10 - Math.random() * 60, y: Math.random() * H,
                 v: .8 + Math.random() * 2.6, r: .6 + Math.random() * 1.6, a: .25 + Math.random() * .45,
                 c: cols[(Math.random() * cols.length) | 0], w: Math.random() * 6.28 };
      }
      function step() {
        t += 1; gust = .5 + .5 * Math.sin(t / 240) + .35 * Math.sin(t / 61);
        cx.clearRect(0, 0, W, H);
        for (var i = 0; i < grains.length; i++) {
          var g = grains[i], sp = g.v * (1 + gust * 1.4);
          g.x += sp; g.y += Math.sin((t + g.w * 50) / 38) * .35 + .08;
          if (g.x > W + 20 || g.y > H + 10) { grains[i] = grain(false); continue; }
          cx.strokeStyle = 'rgba(' + g.c + ',' + g.a + ')'; cx.lineWidth = g.r; cx.lineCap = 'round';
          cx.beginPath(); cx.moveTo(g.x, g.y); cx.lineTo(g.x - sp * 2.2, g.y - .3); cx.stroke();
        }
        requestAnimationFrame(step);
      }
      size(); window.addEventListener('resize', size); requestAnimationFrame(step);
    }
  }

  /* ---- the book before the mirror: drag to turn it, or pick a side ---- */
  document.querySelectorAll('.bookstage').forEach(function (st) {
    var sc = st.querySelector('.bk__scene'), btns = st.querySelectorAll('.bk__turns button');
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var a = -24, goal = -24, v = 0, held = false, lx = 0, sway = !calm, t0 = 0, seen = true, running = false;
    function paint(x) { sc.style.setProperty('--ry', x.toFixed(2) + 'deg'); }
    function mark(b) { btns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); }); }
    function near(d) { while (d - a > 180) d -= 360; while (d - a < -180) d += 360; return d; }
    function run() { if (!running) { running = true; requestAnimationFrame(step); } }
    function step(now) {
      if (!t0) t0 = now;
      if (!held) {
        if (Math.abs(v) > .05) { a += v; v *= .88; goal = a; }
        else { v = 0; a += (goal - a) * (calm ? 1 : .09); }
      }
      paint(a + (sway && !held ? Math.sin((now - t0) / 1500) * 9 : 0));
      if (seen && (sway || held || v || Math.abs(goal - a) > .05)) requestAnimationFrame(step); else running = false;
    }
    sc.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      held = true; sway = false; v = 0; lx = e.clientX; sc.classList.add('is-held'); mark(null);
      try { sc.setPointerCapture(e.pointerId); } catch (err) {} run();
    });
    sc.addEventListener('pointermove', function (e) { if (!held) return; v = (e.clientX - lx) * .5; lx = e.clientX; a += v; goal = a; v = Math.max(-7, Math.min(7, v)); });
    function drop() { held = false; sc.classList.remove('is-held'); if (calm) v = 0; run(); }
    sc.addEventListener('pointerup', drop); sc.addEventListener('pointercancel', drop);
    sc.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); sway = false; v = 0; goal += e.key === 'ArrowRight' ? 30 : -30; mark(null); run();
    });
    btns.forEach(function (b, i) {
      b.setAttribute('aria-pressed', i ? 'false' : 'true');
      b.addEventListener('click', function () { sway = false; v = 0; goal = near(+b.dataset.turn); mark(b); run(); });
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) run(); }).observe(sc);
    run();
  });
  /* the posts arrive one after another as their line comes into view */
  if ('IntersectionObserver' in window) document.querySelectorAll('.dated').forEach(function (d) {
    d.classList.add('is-armed');
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-seen'); io.unobserve(e.target); } }); }, { threshold: .15 });
    d.querySelectorAll('.dated__dots').forEach(function (g) {
      Array.prototype.forEach.call(g.children, function (x, i) { x.style.setProperty('--i', i); }); io.observe(g);
    });
  });

  /* ---- the wall of frames: point at one to hold it, or let them pass one a second ---- */
  document.querySelectorAll('.fw').forEach(function (fw) {
    var dir = fw.dataset.dir, N = +fw.dataset.n, SC = +fw.dataset.cols, img = fw.querySelector('.fw__screen img');
    var cv = fw.querySelector('canvas'), cx = cv.getContext('2d'), play = fw.querySelector('[data-play]');
    var at = +img.dataset.at, cols = SC, cw = 0, ch = 0, timer = 0, sheet = new Image(), want = '', names = [], name = fw.querySelector('.fw__name');
    function label(i) { if (names[i]) { name.textContent = names[i]; img.alt = 'A frame from ' + names[i]; } }
    fetch(dir + '/titles.json').then(function (r) { return r.json(); }).then(function (t) { names = t; label(at); }).catch(function () {});
    function url(i) { return dir + '/' + ('00' + i).slice(-3) + '.jpg'; }
    function draw() {
      if (!sheet.naturalWidth || !cw) return;
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
      for (var i = 0; i < N; i++) cx.drawImage(sheet, (i % SC) * 64, Math.floor(i / SC) * 36, 64, 36, (i % cols) * cw, Math.floor(i / cols) * ch, cw - 1, ch - 1);
      cx.lineWidth = Math.max(2, cw / 18); cx.strokeStyle = '#fff';
      cx.strokeRect((at % cols) * cw + 1, Math.floor(at / cols) * ch + 1, cw - 3, ch - 3);
    }
    function size() {
      var w = cv.clientWidth, d = Math.min(window.devicePixelRatio || 1, 2);
      cols = w < 560 ? 12 : w < 900 ? 24 : SC;
      cw = Math.floor(w * d / cols); ch = Math.round(cw * 9 / 16);
      cv.width = cw * cols; cv.height = ch * Math.ceil(N / cols); draw();
    }
    function show(i) {
      i = (i + N) % N; if (i === at) return; at = i; draw();
      var s = want = url(i), n = new Image();
      n.onload = function () { if (want === s) { img.src = s; label(i); } }; n.src = s;
    }
    function stop() { clearInterval(timer); timer = 0; play.setAttribute('aria-pressed', 'false'); play.textContent = 'Play slowly'; }
    function pick(e) {
      var r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * cols), y = Math.floor((e.clientY - r.top) / r.height * Math.ceil(N / cols)), i = y * cols + x;
      if (x >= 0 && x < cols && i >= 0 && i < N) { stop(); show(i); }
    }
    cv.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') pick(e); });
    cv.addEventListener('click', pick);
    play.addEventListener('click', function () {
      if (timer) { stop(); return; }
      play.setAttribute('aria-pressed', 'true'); play.textContent = 'Pause';
      show(at + 1); timer = setInterval(function () { show(at + 1); (new Image()).src = url((at + 1) % N); }, 1000);
    });
    fw.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { stop(); show(at + +b.dataset.go); }); });
    sheet.onload = size; sheet.src = dir + '/wall.jpg';
    window.addEventListener('resize', size); size();
  });

  /* ---- the flat: choose a room on the plan and its moment plays ---- */
  document.querySelectorAll('.flat').forEach(function (flat) {
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches, seen = false;
    function run() {
      flat.querySelectorAll('.flat__card').forEach(function (c) {
        var v = c.querySelector('video'); if (!v) return;
        if (c.hidden || !seen) { v.pause(); return; }
        if (!v.src) v.src = v.dataset.src;
        if (still) { v.controls = true; return; }
        var p = v.play(); if (p) p.catch(function () { v.controls = true; });
      });
    }
    function open(id) {
      flat.querySelectorAll('.flat__room').forEach(function (r) { r.setAttribute('aria-pressed', String(r.dataset.room === id)); });
      flat.querySelectorAll('.flat__card').forEach(function (c) { c.hidden = c.dataset.card !== id; });
      run();
    }
    flat.querySelectorAll('.flat__room').forEach(function (r) {
      r.addEventListener('click', function () { open(r.dataset.room); });
      r.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(r.dataset.room); } });
    });
    flat.querySelectorAll('video').forEach(function (v) { v.addEventListener('click', function () { if (v.controls) return; if (v.paused) v.play(); else v.pause(); }); });
    new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; run(); }, { threshold: .15 }).observe(flat);
  });

  /* ---- candles: one burns, goes out, and after a moment another is lit elsewhere ---- */
  if (/(^|\s)candles(\s|$)/.test(document.body.dataset.fx || '')) (function () {
    var box = document.createElement('div'); box.className = 'vigil'; box.setAttribute('aria-hidden', 'true');
    var glow = document.createElement('div'); glow.className = 'vigil__glow';
    var cv = document.createElement('canvas'); box.appendChild(glow); box.appendChild(cv); document.body.insertBefore(box, document.body.firstChild);
    var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return;
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* where they stand: across, down, and how near (as shares of the window) */
    var WIDE = [[.085, .84, 1], [.15, .43, .72], [.925, .58, .9], [.865, .95, 1.12], [.90, .30, .62]];
    var SLIM = [[.17, .92, .8], [.86, .80, .7], [.80, .40, .55], [.15, .52, .6], [.52, .97, .85]];
    var W = 10, H = 15, BASE = 7.2;            /* the picture, in candle radii */
    var VS = 'attribute vec2 a;varying vec2 p;void main(){p=(a*.5+.5)*vec2(10.,15.)-vec2(5.,7.2);gl_Position=vec4(a,0.,1.);}';
    var FS = [
      'precision highp float;varying vec2 p;uniform float t,lit,shine,ember,smoke,seed;',
      'float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
      'void main(){vec3 c=vec3(0.);float a=0.;',
      /* the wax: lit from within near the top, lost in the dark further down */
      'float top=.20*sqrt(max(0.,1.-p.x*p.x));float lip=.035*sin(p.x*5.+seed*9.)+.02*sin(p.x*11.+seed*4.);',
      'float body=smoothstep(1.,.975,abs(p.x))*smoothstep(.02,-.02,p.y-top-lip);',
      'float inPool=smoothstep(1.,.93,length(vec2(p.x/.9,(p.y-lip*.5)/.165)));',
      'float round=sqrt(max(0.,1.-p.x*p.x*.94));',
      'float d=min(0.,p.y);vec3 wax=vec3(1.,.60,.27)*exp(d*1.15)*(.72+.45*round)+vec3(.62,.36,.18)*exp(d*.34)*(.18+.62*round);',
      'wax*=.9+.12*n(vec2(p.x*3.+seed*7.,p.y*1.1));wax+=vec3(.5,.28,.1)*smoothstep(.10,.0,abs(p.y-top-lip+.03))*step(p.y,.3)*(1.-inPool);',
      'vec3 pool=mix(vec3(1.,.55,.2),vec3(1.,.84,.5),exp(-length(vec2(p.x,p.y*4.))*1.9));',
      'float fade=smoothstep(-6.6,-1.6,p.y);float la=body*fade*min(1.,shine*1.4);c=mix(wax,pool,inPool)*shine*body*fade;a=la;',
      /* the wick */
      'float wx=.05*sin(p.y*4.)*p.y;float wk=smoothstep(.05,.03,abs(p.x-wx))*step(-.02,p.y)*smoothstep(.44,.40,p.y);',
      'float vis=max(shine,ember*.5);c=mix(c,vec3(.10,.05,.03)*vis,wk*min(1.,vis*2.));a=max(a,wk*min(1.,vis*2.));',
      'float em=exp(-length((p-vec2(.05,.40))*vec2(1.,.8))*13.);c+=vec3(1.,.28,.05)*em*ember*1.5;a=max(a,em*ember);',
      /* the flame */
      'if(lit>.01){float HH=2.7*lit*(1.+.06*(n(vec2(t*2.3,seed))-.5)*2.);float y=(p.y-.16)/HH;',
      'float sw=(n(vec2(t*.9,seed+3.))-.5)*.55+(n(vec2(t*3.1,seed+8.))-.5)*.16;float x=p.x-.02-sw*max(y,0.)*max(y,0.)-(n(vec2(p.y*1.4-t*3.2,seed))-.5)*.16*max(y,0.);',
      'float yy=clamp(y,0.,1.);float w=.62*pow(lit,.6)*pow(yy,.55)*pow(1.-yy,.82)*1.55;',
      'float r=abs(x)/max(w,.001);float in1=smoothstep(1.,.45,r)*step(0.,y)*step(y,1.);float core=smoothstep(.95,.05,r)*smoothstep(.02,.35,y)*smoothstep(1.,.55,y);',
      'vec3 f=mix(vec3(1.,.42,.08),vec3(1.,.80,.36),smoothstep(0.,.7,in1));f=mix(f,vec3(1.,.96,.80),core);',
      'float low=smoothstep(.30,.02,y);f=mix(f,vec3(.20,.32,.95),low*.55*(1.-core));float fa=in1*mix(1.,.55,low);',
      'c=c*(1.-fa*.92)+f*fa;a=max(a,fa);',
      'float hr=length((p-vec2(sw*.3,.16+HH*.42))*vec2(1.,.62));float ha=exp(-hr*1.05)*.55*lit+exp(-hr*.42)*.16*lit;ha*=smoothstep(5.,2.6,abs(p.x))*smoothstep(7.6,4.,p.y)*smoothstep(-6.8,-1.,p.y);c+=vec3(1.,.52,.18)*ha;}',
      /* and what is left of it */
      'if(smoke>.001){float y=(p.y-.45);float up=smoothstep(0.,.3,y)*smoothstep(1.4+smoke*7.,.2+smoke*4.,y);',
      'float x=p.x-.05-(n(vec2(y*.75-t*.55,seed+5.))-.5)*(.25+y*.42)-(n(vec2(y*2.1-t*1.1,seed))-.5)*.12*y;float w=.05+y*.055;',
      'float s=exp(-x*x/(w*w))*up*(1.-smoke)*.34*smoothstep(0.,.06,smoke);c+=vec3(.62,.60,.60)*s;a=max(a,s*.4);}',
      'c=clamp(c,0.,1.);gl_FragColor=vec4(c,clamp(max(a,0.),0.,1.));}'
    ].join('\n');
    function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var at = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['t', 'lit', 'shine', 'ember', 'smoke', 'seed'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });

    var spot = -1, from = 0, seed = 0, born = 0, life = 0, last = 0;
    function place() {
      var vw = window.innerWidth, vh = window.innerHeight, s = (vw < 900 ? SLIM : WIDE)[spot];
      var R = Math.max(20, Math.min(44, vw * .026)) * s[2], w = R * W, hh = R * H, d = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.style.width = w + 'px'; cv.style.height = hh + 'px'; cv.width = Math.round(w * d); cv.height = Math.round(hh * d); gl.viewport(0, 0, cv.width, cv.height);
      var x = vw * s[0], y = from + vh * s[1];   /* it stands on the page, and scrolls away with it */
      cv.style.transform = 'translate(' + (x - w / 2) + 'px,' + (y - (H - BASE) * R) + 'px)';
      glow.style.transform = 'translate(' + x + 'px,' + (y - R * 1.4) + 'px) scale(' + (.55 + R / 80) + ')';
    }
    function next(now) {
      var n; do { n = Math.floor(Math.random() * 5); } while (n === spot);
      spot = n; from = window.scrollY; seed = Math.random() * 10; born = now; life = 9 + Math.random() * 5; place();
      box.dataset.spot = spot;
    }
    function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    var OUT = .55, REST = 4.6;                  /* going out, then ember, smoke and the dark */
    function draw(now) {
      var s = now - born, on = ease(s / 1.5), off = s - life, lit = on, ember = 0, smoke = 0;
      if (off > 0) {
        lit = Math.max(0, 1 - off / OUT); lit *= lit < 1 ? .75 + .25 * Math.sin(off * 40) * lit : 1;
        ember = off > OUT * .7 ? Math.exp(-(off - OUT * .7) * 1.1) : 0;
        smoke = Math.max(0, Math.min(1, (off - OUT * .7) / 3.4));
      }
      var fl = still ? 1 : .93 + .05 * Math.sin(now * 7.3 + seed) * Math.sin(now * 2.9) + .04 * Math.sin(now * 13.1);
      gl.uniform1f(U.t, still ? 1 : now); gl.uniform1f(U.lit, lit); gl.uniform1f(U.shine, lit * fl); gl.uniform1f(U.ember, ember); gl.uniform1f(U.smoke, smoke); gl.uniform1f(U.seed, seed);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
      glow.style.opacity = (lit * fl).toFixed(3);
      return off > REST;
    }
    if (still) { next(0); born = -9; life = 1e9; draw(0); window.addEventListener('resize', function () { place(); draw(0); }); return; }
    window.addEventListener('resize', function () { if (spot >= 0) place(); });
    (function loop(ms) {
      requestAnimationFrame(loop); if (ms - last < 30) return;
      var gap = ms - last; last = ms; if (gap > 1000) born += (gap - 33) / 1000;   /* the tab was away: do not skip ahead */
      if (spot < 0) next(ms / 1000);
      if (draw(ms / 1000)) next(ms / 1000);
    })(performance.now());
  })();
})();

  /* ---------- what a long look earns ----------
     Rest the pointer on a marked picture for as long as it asks, and a small
     file comes down. One per visit, and nothing at all if the browser would
     rather not: it is a secret, not a feature. */
  [].slice.call(document.querySelectorAll('[data-hold]')).forEach(function (fig) {
    var wait = parseInt(fig.dataset.hold, 10) || 4000;
    var timer = null, given = false;

    function give() {
      if (given) return;
      given = true;
      fig.classList.add('is-given');
      setTimeout(function () { fig.classList.remove('is-given'); }, 1400);
      try {
        var a = document.createElement('a'), url = null;
        if (fig.dataset.holdSrc) {
          a.href = fig.dataset.holdSrc;
        } else {
          var blob = new Blob([fig.dataset.holdText + '\n'], { type: 'text/plain;charset=utf-8' });
          url = URL.createObjectURL(blob);
          a.href = url;
        }
        a.download = fig.dataset.holdFile || 'note.txt';
        document.body.appendChild(a); a.click();
        setTimeout(function () { a.remove(); if (url) URL.revokeObjectURL(url); }, 2000);
      } catch (e) { /* then it stays a secret */ }
    }
    function start() { clearTimeout(timer); if (!given) timer = setTimeout(give, wait); }
    function stop() { clearTimeout(timer); }

    fig.addEventListener('mouseenter', start);
    fig.addEventListener('mouseleave', stop);
    fig.addEventListener('touchstart', start, { passive: true });
    fig.addEventListener('touchend', stop);
    fig.addEventListener('touchcancel', stop);
  });

  /* ---------- a print wears out while you watch it ----------
     Half a minute in, the scratches and the cue burns arrive; two minutes in,
     the whole thing has gone pale. */
  if ((' ' + (document.body.dataset.fx || '') + ' ').indexOf(' film ') > -1) {
    setTimeout(function () { document.body.classList.add('is-worn'); }, 30000);
    setTimeout(function () { document.body.classList.add('is-faded'); }, 120000);
  }

  /* the lead: fit a whole number of curls between its two plugs, so both ends meet */
  (function () {
    var cable = document.querySelector('.rig__cable');
    if (!cable) return;
    function fit() {
      var w = cable.offsetWidth, h = cable.offsetHeight;
      if (!w || !h) return;
      var base = w * 760 / 300;
      var n = Math.max(1, Math.round(h / base));
      cable.style.backgroundSize = w + 'px ' + (h / n) + 'px';
    }
    var screws = document.querySelector('.rig__screws');
    function trim() {                                  /* no half a screw at the end of the trail */
      if (!screws) return;
      var w = screws.offsetWidth, room = screws.offsetHeight;
      if (!w || !room) return;
      var base = w * 880 / 170;
      var n = Math.max(1, Math.round(room / base));
      screws.style.backgroundSize = w + 'px ' + (room / n) + 'px';
    }
    function fitAll() { fit(); trim(); }
    fitAll();
    window.addEventListener('resize', fitAll);
    window.addEventListener('load', fitAll);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
    setTimeout(fitAll, 400); setTimeout(fitAll, 1500);
  }());

  /* ---------- a click leaves a mark ----------
     The page is about interfaces, so the pointer is a digital one and every
     place it was pressed keeps a small red stamp for the rest of the visit. */
  if ((' ' + (document.body.dataset.fx || '') + ' ').indexOf(' cursor ') > -1) {
    var stamps = document.createElement('div');
    stamps.className = 'stamps';
    stamps.setAttribute('aria-hidden', 'true');
    document.body.appendChild(stamps);
    var down = false, lastX = 0, lastY = 0;
    function mark(x, y) {
      if (stamps.childNodes.length > 1200) stamps.removeChild(stamps.firstChild);
      var s = document.createElement('span');
      s.className = 'stamp';
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      stamps.appendChild(s);
      lastX = x; lastY = y;
    }
    document.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      down = true;
      mark(e.pageX, e.pageY);
    }, { passive: true });
    /* holding the button down draws a line of them, one every few pixels */
    document.addEventListener('pointermove', function (e) {
      if (!down) return;
      var x0 = lastX, y0 = lastY;
      var dx = e.pageX - x0, dy = e.pageY - y0;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < 13) return;
      var n = Math.min(Math.round(d / 13), 40);
      for (var i = 1; i <= n; i++) {
        mark(Math.round(x0 + dx * i / n), Math.round(y0 + dy * i / n));
      }
    }, { passive: true });
    function up() { down = false; }
    document.addEventListener('pointerup', up, { passive: true });
    document.addEventListener('pointercancel', up, { passive: true });
    window.addEventListener('blur', up);
  }

  /* ---------- the survey: where the crosshair stands, and how high ----------
     The page is a sheet of hill country, laid over the contour map behind the
     words. Every shade in that map is one contour band, read from a grid built
     from the picture itself, and each band climbed is another ten metres. The
     reading is given in degrees, on the scale of the real place it is drawn on. */
  if ((' ' + (document.body.dataset.fx || '') + ' ').indexOf(' survey ') > -1) {
    var LAT0 = 32.543704075092675, LON0 = 35.05895226068311;   /* the foot of the sheet */
    var SPAN = 0.1;                                            /* degrees across it */
    var TARGET = { lat: 32.622086075092675, lon: 35.13081626068311, tol: 0.0005, hold: 3000 };
    var grid = null, GW = 0, GH = 0, STEP = 10;

    var fix = document.createElement('div');
    fix.className = 'fix';
    fix.setAttribute('aria-hidden', 'true');
    fix.innerHTML = '<div>LAT <b class="fix__y">00.000000</b></div>'
                  + '<div>LON <b class="fix__x">00.000000</b></div>'
                  + '<div>ALT <b class="fix__alt"><span class="fix__a">0</span> m</b></div>';
    document.body.appendChild(fix);
    var elX = fix.querySelector('.fix__x'), elY = fix.querySelector('.fix__y'), elA = fix.querySelector('.fix__a');
    /* a pointer has a crosshair of its own; a finger is given one to look at */
    var xh = document.createElement('div');
    xh.className = 'xh';
    xh.setAttribute('aria-hidden', 'true');
    xh.innerHTML = '<i></i>';
    document.body.appendChild(xh);

    /* the heights live beside the map, so the path follows it on any base */
    var bg = (getComputedStyle(document.body).getPropertyValue('--bg') || '').match(/url\(['"]?([^'")]+)/);
    if (bg) {
      fetch(bg[1].replace(/[^/]+$/, 'hills-levels.json')).then(function (r) { return r.json(); }).then(function (j) {
        grid = j.d; GW = j.w; GH = j.h; STEP = j.step || 10;
      }).catch(function () { grid = null; });
    }

    function height(px, py) {
      if (!grid) return null;
      /* the map is drawn across the body's own box, not the window, and repeats */
      var scale = parseFloat(getComputedStyle(document.body).getPropertyValue('--map-scale')) || 1;
      var mapW = (document.body.clientWidth || document.documentElement.scrollWidth) * scale;
      var tileH = mapW * (GH / GW);
      var u = Math.min(.9999, Math.max(0, px / mapW));
      var v = (((py % tileH) + tileH) % tileH) / tileH;
      var ch = grid.charAt(Math.floor(v * GH) * GW + Math.floor(u * GW));
      var n = '0123456789a'.indexOf(ch);
      /* the lowest band of the map is the valley floor, ten metres below datum */
      return ((n < 0 ? 0 : n) - 1) * STEP;
    }

    var given = false, dwell = null;
    function give() {
      if (given) return;
      given = true;
      fix.classList.add('is-found');
      try {
        var blob = new Blob(['You did it\n'], { type: 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'you-did-it.txt';
        document.body.appendChild(a); a.click();
        setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 2000);
      } catch (e) { /* then the hill keeps it */ }
    }

    var raf = 0, cx = 0, cy = 0, seen = false;
    function draw() {
      raf = 0;
      if (!seen) return;
      var px = cx + window.pageXOffset, py = cy + window.pageYOffset;
      var docW = document.documentElement.scrollWidth;
      var docH = document.documentElement.scrollHeight;
      var lon = LON0 + (px / docW) * SPAN;
      var lat = LAT0 + ((docH - py) / docH) * SPAN;
      elY.textContent = lat.toFixed(6);
      elX.textContent = lon.toFixed(6);
      var h = height(px, py);
      elA.textContent = (h === null ? '--' : h);
      fix.classList.add('is-on');
      var near = Math.abs(lat - TARGET.lat) < TARGET.tol && Math.abs(lon - TARGET.lon) < TARGET.tol;
      fix.classList.toggle('is-near', near && !given);
      if (near && !given) {
        if (!dwell) dwell = setTimeout(give, TARGET.hold);
      } else if (dwell) {
        clearTimeout(dwell); dwell = null;
      }
    }
    function at(e) {
      cx = e.clientX; cy = e.clientY; seen = true;
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        xh.style.left = (cx + window.pageXOffset) + 'px';
        xh.style.top = (cy + window.pageYOffset) + 'px';
        xh.classList.add('is-on');
      }
      if (!raf) raf = requestAnimationFrame(draw);
    }
    document.addEventListener('pointermove', at, { passive: true });
    document.addEventListener('pointerdown', at, { passive: true });
    window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(draw); }, { passive: true });
    setTimeout(function () {
      if (seen) return;
      cx = window.innerWidth / 2; cy = window.innerHeight / 2; seen = true;
      draw();
    }, 700);
  }
