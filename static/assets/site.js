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
     Each splat is hurled from one edge and sprays the whole width of the
     page. They sit still in the page and scroll with it, and none of them
     lands above the fold. */
  var splat = document.querySelector('.splat');
  if (splat) {
    var INKS = ['#EC1C8A', '#7C3AED', '#F59E0B', '#0EA5E9', '#DC2626', '#0D9488', '#F43F5E', '#2563EB'];
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Drawn thrown-from-the-left; a right-hand throw is the same mark
       mirrored. The body lands near the edge it came from and the spray
       carries all the way across. */
    function ink(r, id, hue) {
      var W = 1200, H = 320 + Math.round(r() * 180), cx = 170, cy = H / 2, i, a;
      var LX = -300;                       /* where the brush was when it was flicked */

      /* Every mark is its own particle: it leaves the brush with the rest,
         flies its own distance, and stops when it hits the page. Far ones
         are in the air longer. Horizontal travel is near constant speed,
         vertical accelerates, so each one arcs. */
      function fly(shape, ex, ey) {
        var sx = (LX - ex).toFixed(0);
        var dist = ex - LX;
        var rise = -(55 + dist * 0.09 + r() * 70);
        var t = (0.52 + (dist / (W - LX)) * 1.45 + r() * 0.22).toFixed(2);
        var d = (r() * 0.1).toFixed(2);
        return '<g class="fx" style="--sx:' + sx + 'px;--t:' + t + 's;--d:' + d + 's">' +
               '<g class="fy" style="--sy:' + rise.toFixed(0) + 'px">' + shape + '</g></g>';
      }

      /* the body: torn, never round */
      var n = 15, p = [];
      for (i = 0; i < n; i++) {
        a = i / n * Math.PI * 2;
        p.push([a, 46 + Math.pow(r(), 1.7) * 86 + (i % 2 ? 18 : 0)]);
      }
      var d = '';
      for (i = 0; i <= n; i++) {
        var q = p[i % n], x = cx + Math.cos(q[0]) * q[1], y = cy + Math.sin(q[0]) * q[1];
        if (!i) { d = 'M' + x.toFixed(1) + ' ' + y.toFixed(1); continue; }
        var pr = p[(i - 1) % n];
        var ma = (pr[0] + q[0]) / 2, mr = (pr[1] + q[1]) / 2 * (0.72 + r() * 0.52);
        d += ' Q' + (cx + Math.cos(ma) * mr).toFixed(1) + ' ' + (cy + Math.sin(ma) * mr).toFixed(1) +
             ' ' + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      d += 'Z';

      var parts = [[ '<path d="' + d + '"/>', cx, cy ]];

      for (i = 0; i < 7; i++) {                       /* streaks */
        var x1 = 190 + r() * 120;
        var far = i < 2 ? (W - x1 - 120) : (W * 0.34);
        var x2 = x1 + 200 + r() * far;
        var sy2 = cy + (r() - 0.5) * H * 0.6;
        var th = (2 + Math.pow(r(), 1.6) * 12) * (i < 2 ? 0.42 : 1);
        parts.push(['<path d="M' + x1.toFixed(0) + ' ' + (sy2 - th).toFixed(1) +
          ' Q' + ((x1 + x2) / 2).toFixed(0) + ' ' + (sy2 - th * 2.4).toFixed(1) +
          ' ' + x2.toFixed(0) + ' ' + (sy2 + (r() - .5) * 26).toFixed(1) +
          ' Q' + ((x1 + x2) / 2).toFixed(0) + ' ' + (sy2 + th * 0.7).toFixed(1) +
          ' ' + x1.toFixed(0) + ' ' + (sy2 + th).toFixed(1) + 'Z"/>', (x1 + x2) / 2, sy2]);
      }
      for (i = 0; i < 34; i++) {                      /* spray */
        var t2 = Math.pow(r(), 0.72);
        var dx = 230 + t2 * (W - 240);
        var dy = cy + (r() - 0.5) * (H * 0.42 + t2 * H * 0.6);
        var rr = Math.max(0.9, (13 - t2 * 11.4) * (0.3 + r()));
        parts.push(['<ellipse cx="' + dx.toFixed(0) + '" cy="' + dy.toFixed(0) +
          '" rx="' + (rr * (1.1 + r() * 1.1)).toFixed(1) + '" ry="' + rr.toFixed(1) + '"/>', dx, dy]);
      }

      var flown = '', plain = '';
      for (i = 0; i < parts.length; i++) {
        flown += fly(parts[i][0], parts[i][1], parts[i][2]);
        plain += parts[i][0];
      }

      /* wet highlights on the body */
      var shine = '';
      for (i = 0; i < 5; i++) {
        var hx = cx - 42 + r() * 90, hy = cy - 56 + r() * 70;
        shine += '<ellipse cx="' + hx.toFixed(0) + '" cy="' + hy.toFixed(0) +
                 '" rx="' + (10 + r() * 34).toFixed(0) + '" ry="' + (4 + r() * 12).toFixed(0) +
                 '" transform="rotate(' + (-34 + r() * 38).toFixed(0) + ' ' + hx.toFixed(0) + ' ' + hy.toFixed(0) + ')"/>';
      }

      return '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<radialGradient id="g' + id + '" cx="26%" cy="30%" r="86%">' +
            '<stop offset="0%" stop-color="' + hue + '" stop-opacity="1"/>' +
            '<stop offset="46%" stop-color="' + hue + '" stop-opacity=".94"/>' +
            '<stop offset="100%" stop-color="#000" stop-opacity=".55"/>' +
          '</radialGradient>' +
          '<filter id="b' + id + '" x="-40%" y="-70%" width="180%" height="240%">' +
            '<feGaussianBlur stdDeviation="26"/></filter>' +
          '<filter id="s' + id + '" x="-20%" y="-40%" width="140%" height="180%">' +
            '<feGaussianBlur stdDeviation="7"/></filter>' +
        '</defs>' +
        /* the colour bleeding into the page — lands with the paint, so it is
           drawn from the same particles */
        '<g class="ink-bleed" fill="' + hue + '" opacity=".4" filter="url(#b' + id + ')">' + plain + '</g>' +
        /* the paint itself, every piece flying its own line */
        '<g class="ink-body" fill="url(#g' + id + ')">' + flown + '</g>' +
        /* the sheen on the body */
        '<g class="ink-shine" fill="#fff" opacity=".2" filter="url(#s' + id + ')">' + shine + '</g>' +
        '</svg>';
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
      /* nothing above the fold: the first one waits until the screen has turned */
      var from = innerHeight * 1.04;
      var room = tall - from - innerHeight * 0.3;
      if (room < 200) return;
      var count = Math.max(3, Math.min(14, Math.round(room / 620)));
      var step = room / count;
      for (var i = 0; i < count; i++) {
        var r = rng(i * 7919 + 13);
        var side = i % 2 ? 1 : -1;               /* once from the left, once from the right */
        var leaf = document.createElement('span');
        leaf.className = 'splat__p';
        leaf.style.setProperty('--a', (0.80 + r() * 0.2).toFixed(2));
        leaf.style.setProperty('--side', side);
        if (side > 0) leaf.dataset.flip = '1';
        leaf.style.top = Math.round(from + i * step + r() * step * 0.45) + 'px';
        leaf.innerHTML = ink(r, i, INKS[i % INKS.length]);
        splat.appendChild(leaf);
        made.push(leaf);
      }
      if (still) { made.forEach(function (l) { l.classList.add('in'); }); return; }
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
      made.forEach(function (l) { io.observe(l); });
    }
    build();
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
