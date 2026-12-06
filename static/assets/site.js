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

  /* ---- paint thrown across the page as you scroll ----
     One splat at a time, alternating sides, each thrown in when you
     reach it. The point is to pull the eye down the page. */
  var splat = document.querySelector('.splat');
  if (splat) {
    var INKS = ['#EC1C8A', '#7C3AED', '#F59E0B', '#0EA5E9', '#DC2626', '#0D9488', '#F43F5E', '#2563EB'];
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* a thrown splat: a torn blob, a spray of droplets, and a few streaks
       running the way it was thrown */
    function ink(side, r) {
      /* a torn, spiky body rather than a balloon: the radius swings hard
         between neighbouring points, and a few tendrils run off it */
      var n = 15, p = [], i, a;
      for (i = 0; i < n; i++) {
        a = i / n * Math.PI * 2;
        var k = Math.pow(r(), 1.7);
        p.push([a, 20 + k * 40 + (i % 2 ? 10 : 0)]);
      }
      var d = '';
      for (i = 0; i <= n; i++) {
        var q = p[i % n], x = 100 + Math.cos(q[0]) * q[1], y = 100 + Math.sin(q[0]) * q[1];
        if (!i) { d = 'M' + x.toFixed(1) + ' ' + y.toFixed(1); continue; }
        var pr = p[(i - 1) % n];
        var ma = (pr[0] + q[0]) / 2, mr = (pr[1] + q[1]) / 2 * (0.74 + r() * 0.5);
        d += ' Q' + (100 + Math.cos(ma) * mr).toFixed(1) + ' ' + (100 + Math.sin(ma) * mr).toFixed(1) +
             ' ' + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      d += 'Z';

      var bits = '';
      /* tendrils: thin flicks leaving the body the way it was thrown */
      for (i = 0; i < 5; i++) {
        a = (r() - 0.5) * 1.5 + (side > 0 ? 0 : Math.PI);
        var from = 34 + r() * 18, len = 26 + r() * 74, w = 2.4 + r() * 5;
        var x1 = 100 + Math.cos(a) * from, y1 = 100 + Math.sin(a) * from;
        var x2 = 100 + Math.cos(a) * (from + len), y2 = 100 + Math.sin(a) * (from + len) + (r() - .5) * 22;
        bits += '<path d="M' + x1.toFixed(1) + ' ' + (y1 - w).toFixed(1) +
                ' Q' + ((x1 + x2) / 2).toFixed(1) + ' ' + ((y1 + y2) / 2 - w * 2).toFixed(1) +
                ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) +
                ' Q' + ((x1 + x2) / 2).toFixed(1) + ' ' + ((y1 + y2) / 2 + w).toFixed(1) +
                ' ' + x1.toFixed(1) + ' ' + (y1 + w).toFixed(1) + 'Z"/>';
      }
      /* spray: small, uneven, thrown further along than across */
      for (i = 0; i < 18; i++) {
        a = r() * Math.PI * 2;
        var reach = 46 + Math.pow(r(), 1.4) * 120;
        var rr = 0.9 + Math.pow(r(), 2.4) * 8;
        var sx = 100 + Math.cos(a) * reach * (side > 0 ? 1 : -1) * (0.7 + r() * 0.7);
        var sy = 100 + Math.sin(a) * reach * 0.5;
        bits += '<ellipse cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) +
                '" rx="' + (rr * (1 + r())).toFixed(1) + '" ry="' + rr.toFixed(1) + '"/>';
      }
      return '<svg viewBox="-40 0 280 200" xmlns="http://www.w3.org/2000/svg">' +
             '<g fill="currentColor"><path d="' + d + '"/>' + bits + '</g></svg>';
    }

    /* a small deterministic generator, so the page looks the same each visit */
    function rng(seed) {
      return function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    }

    var doc = document.getElementById('main') || document.body;
    var made = [];
    function build() {
      splat.innerHTML = ''; made = [];
      var tall = doc.scrollHeight;
      var count = Math.max(6, Math.min(20, Math.round(tall / 540)));
      for (var i = 0; i < count; i++) {
        var r = rng(i * 7919 + 13);
        var side = i % 2 ? 1 : -1;                   /* once from the left, once from the right */
        var hold = document.createElement('span');   /* outer: drift */
        var leaf = document.createElement('span');   /* inner: the throw */
        hold.className = 'splat__hold';
        leaf.className = 'splat__p';
        var size = 360 + r() * 520;
        leaf.style.width = size + 'px';
        leaf.style.color = INKS[i % INKS.length];
        leaf.style.setProperty('--a', (0.16 + r() * 0.17).toFixed(2));
        leaf.style.setProperty('--rot', ((r() - 0.5) * 70).toFixed(1) + 'deg');
        leaf.innerHTML = ink(side, r);
        hold.style.top = (6 + (i + r() * 0.5) * (94 / count)) + '%';
        hold.style.setProperty('--side', side);
        /* sit the splat off the edge it was thrown from */
        hold.style[side < 0 ? 'left' : 'right'] = (-size * (0.14 + r() * 0.2)) + 'px';
        hold.dataset.rate = (0.03 + r() * 0.1).toFixed(3);
        hold.appendChild(leaf);
        splat.appendChild(hold);
        made.push(hold);
      }
      if (still) made.forEach(function (h) { h.firstChild.classList.add('in'); });
      else {
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (e) {
            if (e.isIntersecting) { e.target.firstChild.classList.add('in'); io.unobserve(e.target); }
          });
        }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
        made.forEach(function (h) { io.observe(h); });
      }
    }
    build();

    if (!still) {
      var drifting = false;
      function drift() {
        drifting = false;
        var y = scrollY;
        for (var i = 0; i < made.length; i++) {
          var h = made[i];
          h.style.transform = 'translate3d(0,' + (-y * h.dataset.rate).toFixed(1) + 'px,0)';
        }
      }
      addEventListener('scroll', function () {
        if (!drifting) { drifting = true; requestAnimationFrame(drift); }
      }, { passive: true });
      drift();
    }
    addEventListener('resize', function () { clearTimeout(splat._t); splat._t = setTimeout(build, 250); });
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
