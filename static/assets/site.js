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

    function open(img) {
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
      lbImg.removeAttribute('src');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    }

    document.addEventListener('click', function (e) {
      var img = e.target.closest('.gallery img, .shot img');
      if (img) { e.preventDefault(); open(img); return; }
      if (e.target.closest('[data-lb-close]') || e.target === lb) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !lb.hidden) close();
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

  /* ---- contact: compose in the visitor's own mail app ---- */
  var mf = document.querySelector('form[data-mailto]');
  if (mf) {
    mf.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(mf);
      var body = f.get('message') + '\n\n\u2014 ' + f.get('name');
      window.location.href = 'mailto:' + mf.dataset.mailto +
        '?subject=' + encodeURIComponent(f.get('subject')) +
        '&body=' + encodeURIComponent(body);
    });
  }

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
    /* fetch every picture up front so the fade is a fade, not a load */
    shows.forEach(function (s) {
      var img = s.querySelector('img');
      if (!img) return;
      if (img.complete) img.classList.add('in');
      else img.addEventListener('load', function () { img.classList.add('in'); });
    });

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
      var img = s.querySelector('img');
      if (img) {
        img.classList.remove('in');
        /* let the browser paint the cleared state, then fade it back up */
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            if (img.complete) img.classList.add('in');
            else img.addEventListener('load', function () { img.classList.add('in'); }, { once: true });
          });
        });
      }
      void s.offsetWidth;
      s.classList.add('swap');
    }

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

  /* ---- paint thrown across the page as you scroll ---- */
  var splat = document.querySelector('.splat');
  if (splat && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var HUES = ['#EC1C8A', '#7C3AED', '#F59E0B', '#0EA5E9', '#DC2626', '#0D9488', '#F43F5E', '#2563EB'];
    var blobs = [];
    for (var i = 0; i < 9; i++) {
      var b = document.createElement('b');
      var size = 150 + Math.random() * 360;
      b.style.width = b.style.height = size + 'px';
      b.style.background = HUES[i % HUES.length];
      b.style.setProperty('--soft', (26 + Math.random() * 54) + 'px');
      b.style.setProperty('--a', (0.10 + Math.random() * 0.15).toFixed(2));
      b.style.top = (Math.random() * 90 - 8) + '%';
      splat.appendChild(b);
      blobs.push({
        el: b,
        /* each one crosses the screen at its own speed and drifts as it goes */
        from: Math.random() < .5 ? -1 : 1,
        rate: 0.22 + Math.random() * 1.15,
        off: Math.random() * 2400,
        bob: 20 + Math.random() * 90,
        wob: 0.004 + Math.random() * 0.01
      });
    }
    var w = innerWidth, tick = false;
    addEventListener('resize', function () { w = innerWidth; });
    function fling() {
      tick = false;
      var y = scrollY;
      for (var i = 0; i < blobs.length; i++) {
        var o = blobs[i];
        var x = o.from * (((y * o.rate + o.off) % (w + 900)) - 450);
        var dy = Math.sin((y + o.off) * o.wob) * o.bob;
        o.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
      }
    }
    addEventListener('scroll', function () {
      if (!tick) { tick = true; requestAnimationFrame(fling); }
    }, { passive: true });
    fling();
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

})();
