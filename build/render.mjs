/* =========================================================
   render.mjs, the whole site generator.
   Pure functions: content.json in, { path: html } out.
   Used by build.mjs (Node) and by build.html (browser).
   ========================================================= */

const FONTS = 'https://fonts.googleapis.com/css2?family=Spectral:ital,wght@0,200;0,300;0,400;0,500;0,600;1,300;1,400&family=Frank+Ruhl+Libre:wght@300;400;500;600&family=Jost:wght@400;500;600;700&family=Heebo:wght@400;500;700;800&family=Barlow:wght@500;600&family=Barlow+Semi+Condensed:wght@600;700&display=swap';

/* Permissions handed to every embedded frame. This is the whole reason
   for leaving a hosted portfolio builder: XR, camera, gyroscope, fullscreen. */
const IFRAME_ALLOW = 'accelerometer; autoplay; camera; clipboard-write; encrypted-media; fullscreen; gyroscope; magnetometer; microphone; picture-in-picture; xr-spatial-tracking';

/* Every internal link goes through u(). BASE is '' on a custom domain and
   '/portfolio' on the github.io project URL, so one build serves both. */
let BASE = '';
export function setBase(b) { BASE = (b || '').replace(/\/$/, ''); }
export const u = (path = '/') => BASE + (path.startsWith('/') ? path : '/' + path);

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
           .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* Markdown-lite for body copy: **bold**, *italic*, [text](href) */
function inline(s = '') {
  return esc(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, h) => `<a href="${/^https?:|^mailto:|^#/.test(h) ? h : u(h)}"${/^https?:/.test(h) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|\s)\*([^*\n]+)\*/g, '$1<em>$2</em>')
    /* " // " breaks a caption's line, the way a list under a picture needs */
    .replace(/\s\/\/\s/g, '<br>');
}

const paras = (s = '') =>
  s.split(/\n{2,}/).map(p => `<p>${inline(p.trim()).replace(/\n/g, '<br>')}</p>`).join('\n');

const isHe = (s = '') => /[֐-׿]/.test(s);
const dirAttr = (block, page) => {
  const d = block.dir || (block.lang === 'he' || page?.lang === 'he' || isHe(block.body || '') ? 'rtl' : null);
  return d === 'rtl' ? ' dir="rtl"' : '';
};

const host = (url) => { try { return new URL(url).host.replace(/^www\./, ''); } catch { return url; } };

/* Eight gel colours. A slug always lands on the same one, so a project keeps
   its colour across the whole site until a photograph replaces the cover. */
const TINTS = ['#7A2029', '#1F3A5F', '#33543C', '#8A5A1E', '#4B2F62', '#15555A', '#8C3F1D', '#3B4059'];
const tintFor = (slug = '') => {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return TINTS[h % TINTS.length];
};

/* Does anything on this page actually run or play? */
const playsIn = (p) => (p.blocks || []).some(b => ['embed', 'html'].includes(b.type));
const mediaCount = (p) => (p.blocks || []).filter(b => ['embed', 'html', 'youtube', 'vimeo', 'video'].includes(b.type)).length;

/* A tile: photograph if there is one, otherwise the title set large on its colour. */
/* A work served as its own finished page has no way back to the portfolio,
   so it opens in a new tab rather than stranding the visitor. */
const away = (p) => p.newTab ? ' target="_blank" rel="noopener"' : '';
/* a work that lives at its own address: every link to it goes there */
const dest = (p) => p.href ? esc(p.href) : u(p.slug);

function tile(p, { tall = false } = {}) {
  const he = p.lang === 'he' ? ' dir="rtl"' : '';
  /* Both covers are always in the markup. CSS shows the photograph when one
     loads and falls back to the typographic cover when it does not, so the
     grid is never full of grey rectangles. */
  const typed = `<span class="tile__type"${he}><span class="n">${esc((p.tags || [])[0] || p.year || '')}</span><h3>${esc(p.title)}</h3></span>`;
  const tileSrc = p.tileCover || p.cover;
  const tileFit = p.tileCover ? p.tileFit : p.coverFit;
  /* a tile can move: a clip stands in for the picture and loops on its own */
  const moving = /\.(mp4|webm)$/i.test(tileSrc || '');
  const photo = (p.hasCover !== false && p.cover)
    ? `${moving
        ? `<video src="${u(tileSrc)}" autoplay loop muted playsinline preload="metadata"${tileFit === 'contain' ? ' class="fit"' : ''}></video>`
        : `<img src="${u(tileSrc)}" alt="" loading="lazy" onerror="this.remove()"${tileFit === 'contain' ? ' class="fit"' : ''}>`}
       <span class="tile__over"><h3${he}>${esc(p.title)}</h3></span>`
    : '';
  return `<a class="tile${tall ? ' tile--tall' : ''}" href="${dest(p)}"${away(p)}${p.lang ? ` data-lang="${p.lang}"` : ''}${(p.tags || []).length ? ` data-tags="${esc(p.tags.join('|'))}"` : ''}>
  <span class="tile__frame" style="--tint:${p.coverBg || tintFor(p.slug)}${p.coverPos ? `;--pos:${esc(p.coverPos)}` : ''}${p.coverPosM ? `;--pos-m:${esc(p.coverPosM)}` : ''}">
    ${playsIn(p) ? '<span class="play"><span class="dot"></span>plays here</span>' : ''}
    ${typed}${photo}
  </span>
  <span class="tile__meta">
    <span class="y">${esc(p.year || '')}</span>
    ${(p.tags || []).map(t => `<span>${esc(t)}</span>`).join('')}
  </span>
  ${p.description && !p.hideDesc ? `<span class="tile__desc"${he}>${esc(p.description)}</span>` : ''}
</a>`;
}

/* Subject filter: real interaction, built from the tags that exist. */
function filters(pages) {
  /* Only subjects that group something. A filter that matches one item
     is a label, not a filter. */
  const count = {};
  pages.forEach(p => (p.tags || []).forEach(t => { count[t] = (count[t] || 0) + 1; }));
  const all = Object.keys(count).filter(t => count[t] > 1)
    .sort((a, b) => count[b] - count[a]).slice(0, 8);
  if (all.length < 2) return '';
  return `<div class="filters" data-filters>
  <button type="button" data-tag="" aria-pressed="true">Everything</button>
  ${all.map(t => `<button type="button" data-tag="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join('\n  ')}
</div>`;
}

/* ---------- blocks ---------- */

function gate({ src, title, ratio, tall, caption, note, kind, poster, defer }, extra = '') {
  const shape = tall ? ' gate--tall' : (ratio === '1/1' ? ' gate--square' : '');
  /* Tours and apps load straight away: the whole point is that the work runs
     inside the page. Video is deferred behind its own thumbnail, because a
     player that loads unbidden is just weight. */
  const stage = defer
    ? `<button class="gate__open" type="button"${poster ? ` style="background-image:${String(poster).split('|').map(x => `url(${esc(x)})`).join(',')}"` : ''}>
        <span class="gate__glyph" aria-hidden="true"></span>
        <span class="gate__label">${esc(title || 'Play')}</span>
        <span class="gate__host">${esc(kind || host(src))}</span>
      </button>`
    : `<iframe src="${esc(src)}" title="${esc(title || 'Embedded experience')}" loading="lazy"
         allow="${IFRAME_ALLOW}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;

  return `<div class="gate${shape}${extra}">
  <div class="gate__frame" data-embed="${esc(src)}" data-title="${esc(title || '')}"${defer ? '' : ' data-loaded="1"'}>
    <div class="gate__stage">${stage}</div>
    <div class="gate__bar">
      <span class="gate__src">${esc(kind || host(src))}</span>
      <span class="spacer"></span>
      <button class="gate__btn gate__btn--go" type="button" data-fullscreen>Open full screen</button>
      <a class="gate__btn" href="${esc(src)}" target="_blank" rel="noopener">New tab</a>
    </div>
  </div>
  ${caption ? `<p class="gate__cap"${isHe(caption) ? ' dir="rtl"' : ''}>${inline(caption)}</p>` : ''}
  ${note ? `<!-- note: ${esc(note).replace(/--+/g, '-')} -->` : ''}
</div>`;
}

function block(b, page) {
  switch (b.type) {
    case 'lede':
      return `<p class="lede"${dirAttr(b, page)}>${inline(b.body)}</p>`;

    case 'text':
      return `<div class="prose"${dirAttr(b, page)}>${paras(b.body)}</div>`;

    case 'heading':
      /* a warning has to register before it is read, so it can be set large */
      return `<h2${b.big ? ' class="shout"' : ''}${dirAttr(b, page)}>${inline(b.body)}</h2>`;

    case 'quote':
      return `<blockquote class="quote"${dirAttr(b, page)}>${paras(b.body)}${b.cite ? `<cite>${esc(b.cite)}</cite>` : ''}</blockquote>`;

    case 'list': {
      const tag = b.ordered ? 'ol' : 'ul';
      return `<${tag}${dirAttr(b, page)}>${b.items.map(i => `<li>${inline(i)}</li>`).join('')}</${tag}>`;
    }

    case 'credits':
      return `<div class="credits">${b.rows.map(([k, v]) =>
        `<div><span class="k">${inline(k)}</span><span class="v">${inline(v)}</span></div>`).join('')}</div>`;

    case 'image': {
      /* a silent loop is a picture that moves: same block, same caption, a
         tenth of the weight of the GIF it replaces */
      const loop = /\.(mp4|webm)$/i.test(b.src || '');
      const media = loop
        ? `<video src="${u(b.src)}"${b.poster ? ` poster="${u(b.poster)}"` : ''} autoplay loop muted playsinline preload="metadata" aria-label="${esc(b.alt || '')}"></video>`
        : `<img src="${u(b.src)}" alt="${esc(b.alt || '')}" loading="lazy" onerror="this.closest('figure').remove()">`;
      /* a picture that gives something to whoever lingers on it */
      const hold = b.hold
        ? ` data-hold="${b.hold.ms}" data-hold-file="${esc(b.hold.file)}"${
            b.hold.src ? ` data-hold-src="${u(b.hold.src)}"` : ` data-hold-text="${esc(b.hold.text)}"`}`
        : '';
      return `<figure class="shot${b.hold ? ' shot--hold' : ''}"${hold}${b.width ? ` style="max-width:${parseInt(b.width, 10)}px;margin-inline:auto"` : ''}>${media}${
        b.caption ? `<figcaption${isHe(b.caption) ? ' dir="rtl"' : ''}>${inline(b.caption)}</figcaption>` : ''}</figure>`;
    }

    /* a picture alongside the words it belongs to, stacking on a phone */
    case 'aside': {
      /* A rail of things set beside the words: pictures, loops, recordings,
         or an embedded video, stacked in one column next to the paragraphs. */
      const list = b.media || (b.image ? [b.image] : []);
      const rail = list.map(im => {
        const src = im.src || '';
        let el;
        if (/^youtube:/.test(src)) {
          const [, id, start] = src.match(/^youtube:([\w-]+)(?::(\d+))?$/) || [];
          el = `<div class="beside__tube"><iframe src="https://www.youtube.com/embed/${esc(id)}?rel=0${
            start ? `&amp;start=${start}` : ''}" title="${esc(im.caption || 'Video')}" loading="lazy"
            allow="autoplay; picture-in-picture" allowfullscreen
            sandbox="allow-same-origin allow-scripts allow-pointer-lock allow-forms allow-popups allow-popups-to-escape-sandbox"></iframe></div>`;
        } else if (/\.(mp3|m4a|wav|ogg)$/i.test(src)) {
          el = `<audio controls preload="none" src="${u(src)}"></audio>`;
        } else if (/\.(mp4|webm)$/i.test(src)) {
          el = `<video src="${u(src)}"${im.poster ? ` poster="${u(im.poster)}"` : ''} autoplay loop muted playsinline preload="metadata" aria-label="${esc(im.caption || '')}"></video>`;
        } else {
          el = `<img src="${u(src)}" alt="${esc(im.caption || '')}" loading="lazy" decoding="async">`;
        }
        return `<figure class="beside__fig">${el}${
          im.caption ? `<figcaption${isHe(im.caption) ? ' dir="rtl"' : ''}>${inline(im.caption)}</figcaption>` : ''}</figure>`;
      }).join('');
      const fig = `<div class="beside__rail">${rail}</div>`;
      const words = `<div class="beside__txt prose"${b.dir ? ` dir="${esc(b.dir)}"` : ''}>${
        b.body.split(/\n{2,}/).map(par =>
          `<p${isHe(par) !== (b.dir === 'rtl') ? ` dir="${isHe(par) ? 'rtl' : 'ltr'}"` : ''}>${inline(par)}</p>`
        ).join('')}</div>`;
      return `<div class="beside${b.side === 'left' ? ' beside--left' : ''}"${
        b.width ? ` style="--fig:${parseInt(b.width, 10)}px"` : ''}>${
        b.side === 'left' ? fig + words : words + fig}</div>`;
    }

    case 'pair':
      /* in Hebrew the row reads from the right, so the first one named is
         the first one seen */
      const rowCap = b.rowCaption
        ? `<p class="pair__cap"${isHe(b.rowCaption) ? ' dir="rtl"' : ''}>${inline(b.rowCaption)}</p>` : '';
      return `<div class="pair${b.fill ? ' pair--fill wide' : ''}${b.images.length > 2 ? ` pair--n${b.images.length}` : ''}"${
        (b.images.some(im => isHe(im.caption || '')) || isHe(b.rowCaption || '')) ? ' dir="rtl"' : ''}>${b.images.map(im => {
        const loop = /\.(mp4|webm)$/i.test(im.src || '');
        /* "a.jpg>>b.jpg" shows a, and b while the pointer rests on it (a tap on a phone) */
        const [first, alt] = (im.src || '').split('>>');
        if (alt) {
          return `<figure class="swap" tabindex="0"><img src="${u(first)}" alt="${esc(im.caption || '')}" loading="lazy"><img class="swap__alt" src="${u(alt)}" alt="" loading="lazy" aria-hidden="true">${
            im.caption ? `<figcaption${isHe(im.caption) ? ' dir="rtl"' : ''}>${inline(im.caption)}</figcaption>` : ''}</figure>`;
        }
        /* "short:ID" in a row: a YouTube Short in its own upright player, bare */
        if (/^short:[\w-]+$/.test(im.src || '')) {
          return `<figure class="pair__short"><iframe src="https://www.youtube.com/embed/${esc(im.src.slice(6))}" title="YouTube" loading="lazy" frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>`;
        }
        /* "clip.mp4|controls" in a row: a film with its sound, played by the visitor, no frame of ours */
        if (loop && im.caption === 'controls') {
          return `<figure><video src="${u(im.src)}" controls playsinline preload="metadata"${im.poster ? ` poster="${u(im.poster)}"` : ''}></video></figure>`;
        }
        const media = loop
          ? `<video src="${u(im.src)}" autoplay loop muted playsinline preload="metadata" aria-label="${esc(im.caption || '')}"></video>`
          : `<img src="${u(im.src)}" alt="${esc(im.caption || '')}" loading="lazy" onerror="this.closest('figure').remove()">`;
        return `<figure>${media}${
          im.caption ? `<figcaption${isHe(im.caption) ? ' dir="rtl"' : ''}>${inline(im.caption)}</figcaption>` : ''}</figure>`;
      }).join('')}</div>${rowCap}`;

    /* A carousel invites the hand: the next frame is always half in view,
       so the row reads as something to push rather than a block of images. */
    case 'carousel':
      return `<div class="reel"><div class="reel__track" tabindex="0" role="group" aria-label="${esc(b.label || 'Images')}">${
        b.images.map((im, i) => `<figure class="reel__item">
          <img src="${u(im.src)}" alt="${esc(im.alt || '')}" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async">
          ${im.caption ? `<figcaption${isHe(im.caption) ? ' dir="rtl"' : ''}>${inline(im.caption)}</figcaption>` : ''}
        </figure>`).join('')}</div>${b.caption ? `<p class="reel__cap">${inline(b.caption)}</p>` : ''}</div>`;

    /* Something the reader has to ask for. Closed by default, and it opens
       on its own without script, so the spoiler is never on screen by
       accident. */
    case 'reveal':
      return `<details class="reveal"${dirAttr(b, page)}>
        <summary>${inline(b.label || 'Show')}</summary>
        <div class="reveal__body">${
          b.items ? `<ul>${b.items.map(it => `<li>${inline(it)}</li>`).join('')}</ul>` : ''
        }${b.body ? paras(b.body) : ''}</div>
      </details>`;

    /* Deliberate emptiness: room the reader has to scroll through, so what
       follows cannot be caught out of the corner of an eye. */
    case 'spacer':
      return `<div class="standoff" style="--h:${b.vh ? parseInt(b.vh, 10) : 70}vh" aria-hidden="true"></div>`;

    /* a short aside to the reader: something they should know before they
       click, set apart from the argument of the page */
    case 'note':
      return `<p class="note"${b.dir ? ` dir="${esc(b.dir)}"` : ''}>${inline(b.body)}</p>`;

    /* one oversized button, the way the original page has it */
    /* a printed book standing before a mirror that shows the same side of it,
       as on its cover. Turned by hand: script moves --ry on the scene. */
    case 'book': {
      const faces = `<div class="bk__in"><i class="bk__f bk__f--front" style="background-image:url('${u(b.front)}')"></i><i class="bk__f bk__f--back" style="background-image:url('${u(b.back)}')"></i><i class="bk__f bk__f--spine" style="background-image:url('${u(b.spine)}')"></i><i class="bk__f bk__f--pages"></i><i class="bk__f bk__f--top"></i><i class="bk__f bk__f--foot"></i></div>`;
      return `<div class="bookstage"><div class="bk__scene" tabindex="0" role="img" aria-label="${esc(b.label || '')}">
  <div class="bk__frame"><div class="bk__glass"><div class="bk bk--echo">${faces}</div></div></div>
  <div class="bk__shelf"></div>
  <div class="bk bk--real">${faces}</div>
</div>
<div class="bk__turns" dir="rtl"><button type="button" data-turn="-24">כריכה קדמית</button><button type="button" data-turn="-90">שדרה</button><button type="button" data-turn="-180">כריכה אחורית</button></div></div>`;
    }

    /* every frame of a film standing still: a wall of small ones and one large */
    case 'frames':
      return `<div class="fw" data-dir="${u(b.dir)}" data-n="${b.n}" data-cols="${b.cols}">
  <div class="fw__screen"><img alt="A single frame from the film" src="${u(b.dir + '/' + String(b.start).padStart(3, '0') + '.jpg')}" data-at="${b.start}" width="432" height="243"><p class="fw__name" dir="auto"></p></div>
  <div class="fw__keys"><button type="button" data-go="-1" aria-label="Previous frame">\u2039</button><button type="button" data-play aria-pressed="false">Play slowly</button><button type="button" data-go="1" aria-label="Next frame">\u203A</button></div>
  <canvas class="fw__wall" role="img" aria-label="A wall of all the frames in the order of the film"></canvas>
</div>`;

    /* a flat you can walk through: the plan on one side, the room on the other */
    case 'plan': {
      const G = {
        eliot: ['0,0 370,0 370,392 0,392', 226, 215], kitchen: ['370,0 1000,0 1000,265 370,265', 640, 140],
        bathroom: ['370,265 800,265 800,392 370,392', 585, 336], hallway: ['0,392 485,392 485,535 0,535', 240, 471],
        liam: ['0,535 485,535 485,790 0,790', 260, 645], living: ['800,265 1000,265 1000,790 485,790 485,392 800,392', 745, 560] };
      const F = '<g class="flat__stuff" aria-hidden="true"><rect x="16" y="30" width="72" height="262" rx="10"/><rect x="124" y="28" width="176" height="62" rx="10"/><rect x="18" y="606" width="62" height="168" rx="10"/><rect x="205" y="708" width="262" height="66" rx="10"/><rect x="616" y="690" width="262" height="72" rx="10"/><path d="M840 0v34h76V0"/></g>';
      const first = b.rooms.find(x => x.id === b.start) || b.rooms[0];
      return `<div class="flat">
  <svg class="flat__plan" viewBox="-14 -14 1028 818" role="group" aria-label="Floor plan of the apartment">
    ${b.rooms.map(x => { const [p, tx, ty] = G[x.id]; return `<g class="flat__room" role="button" tabindex="0" aria-pressed="${x === first}" data-room="${x.id}" aria-label="${esc(x.name)}"><polygon points="${p}"/><text x="${tx}" y="${ty}">${esc(x.name)}</text></g>`; }).join('')}
    ${F}<path class="flat__wall" d="M0 0H1000V790H0ZM370 0V392H300M0 392H190M370 265H800V392H610M0 535H150M280 535H485V790"/>
  </svg>
  <div class="flat__view">${b.rooms.map(x => `<div class="flat__card" data-card="${x.id}"${x === first ? '' : ' hidden'}>${x.clip ? `<video muted loop playsinline preload="none" poster="${u(`assets/owc/${x.clip}.jpg`)}" data-src="${u(`assets/owc/${x.clip}.mp4`)}" aria-label="${esc(x.name)}, from the VR demo"></video>` : `<div class="flat__line"><p>${inline(x.line)}</p></div>`}<h3>${esc(x.name)}</h3><p>${inline(x.text)}</p></div>`).join('')}</div>
</div>`;
    }

    /* a history that has not happened yet */
    case 'years':
      return `<ol class="years">${b.rows.map(x => `<li class="years__${x.stage}"><b>${esc(x.year)}</b><span>${inline(x.text)}</span>${x.pin ? `<em>${inline(x.pin)}</em>` : ''}</li>`).join('')}</ol>`;

    /* the way through an exhibition, as long as each stop takes */
    case 'route':
      return `<ol class="route">${b.rows.map(x => `<li style="--m:${x.n}"><b>${x.n}<small> min</small></b><span>${inline(x.text)}</span></li>`).join('')}</ol>`;

    /* how many out of so many: one square each */
    case 'tally':
      return `<div class="tally">${b.rows.map(x => `<div><span class="tally__sq" aria-hidden="true">${Array.from({ length: b.of }, (_, i) => `<i${i < x.n ? ' class="on"' : ''}></i>`).join('')}</span><p><strong>${x.n} of ${b.of}</strong> ${inline(x.text)}</p></div>`).join('')}</div>`;

    /* dated lines; a line that names a number of posts gets one dot per hundred */
    case 'dated':
      return `<div class="dated" dir="rtl"><ol>${b.rows.map(x => `<li${x.n === 0 ? ' class="is-silent"' : ''}><time>${esc(x.date)}</time><div><p>${inline(x.text)}</p>${
        x.n ? `<span class="dated__dots" style="--n:${Math.max(1, Math.round(x.n / 100))}" aria-hidden="true">${'<i></i>'.repeat(Math.max(1, Math.round(x.n / 100)))}</span>` : ''}</div></li>`).join('')}</ol>${
        b.key ? `<p class="dated__key"><i></i>${inline(b.key)}</p>` : ''}</div>`;

    case 'button':
      return `<p class="bigbtn${b.tone ? ` bigbtn--${esc(b.tone)}` : ''}"><a href="${esc(b.href)}" target="_blank" rel="noopener">${esc(b.label)}</a></p>`;

    case 'download':
      return `<p class="bigbtn bigbtn--get"${isHe(b.label) ? ' dir="rtl"' : ''}><a href="${u(b.src)}" download>${esc(b.label)}</a></p>`;

    case 'gallery':
      return `<div class="gallery" data-cols="${b.columns || 2}">${b.images.map(im =>
        `<img src="${u(im.src)}" alt="${esc(im.alt || '')}" loading="lazy" onerror="this.remove()">`).join('')}</div>`;

    case 'video':
      return `<div class="gate"${b.width ? ` style="max-width:${parseInt(b.width, 10)}px"` : ''}><div class="gate__frame">
        <div class="gate__stage"><video controls preload="metadata"${b.poster ? ` poster="${u(b.poster)}"` : ''}>
          <source src="${u(b.src)}" type="video/mp4"></video></div></div>${
        b.caption ? `<p class="gate__cap">${inline(b.caption)}</p>` : ''}</div>`;

    case 'youtube':
      /* A Short plays in YouTube's own upright player, 315 by 560, with no
         frame of ours around it. */
      if (b.short || b.plain) {
        return `<div class="${b.short ? 'ytshort' : 'ytplain'}"${!b.short && b.width ? ` style="--yt:${parseInt(b.width, 10)}px"` : ''}>
          <iframe src="https://www.youtube.com/embed/${esc(b.id)}${b.start ? `?start=${parseInt(b.start, 10)}` : ''}" title="${esc(b.title || 'YouTube')}"
            width="${b.short ? 315 : 560}" height="${b.short ? 560 : 315}" loading="lazy" frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen></iframe>
          ${b.caption ? `<p class="gate__cap"${isHe(b.caption) ? ' dir="rtl"' : ''}>${inline(b.caption)}</p>` : ''}
        </div>`;
      }
      return gate({ src: `https://www.youtube-nocookie.com/embed/${b.id}?autoplay=1${b.start ? `&start=${b.start}` : ''}`,
        title: b.title, caption: b.caption, kind: 'YouTube',
        poster: b.poster ? u(b.poster) : `https://i.ytimg.com/vi/${b.id}/maxresdefault.jpg`,
        defer: true }, b.wide ? ' wide gate--huge' : '');

    case 'vimeo':
      return gate({ src: `https://player.vimeo.com/video/${b.id}`, title: b.title, caption: b.caption, kind: 'Vimeo', defer: true });

    case 'embed':
      return gate(b);

    /* Small interactive pieces that belong to one essay. Each is a plain
       HTML file in static/widgets/, framed so its CSS cannot leak. */
    /* a recording to listen to, with its own line of text */
    case 'audio':
      return `<figure class="sound">
  <audio controls preload="none" src="${u(b.src)}"></audio>
  ${b.caption ? `<figcaption${isHe(b.caption) ? ' dir="rtl"' : ''}>${inline(b.caption)}</figcaption>` : ''}
</figure>`;

    case 'widget':
      return `<figure class="widget">
  <iframe src="${u('widgets/' + b.name + '.html')}" title="${esc(b.caption || b.name)}" loading="lazy"
          data-autosize scrolling="no"></iframe>
  ${b.caption ? `<figcaption${isHe(b.caption) ? ' dir="rtl"' : ''}>${inline(b.caption)}</figcaption>` : ''}
</figure>`;

    /* Escape hatch: paste any provider's embed snippet verbatim. */
    case 'html':
      return `<div class="gate"><div class="gate__frame">
        <div class="gate__stage">${b.raw}</div></div>${b.caption ? `<p class="gate__cap">${inline(b.caption)}</p>` : ''}</div>`;

    /* A page that is the thing itself, not a write-up about it, opens with
       its own hero rather than the portfolio's title block. */
    case 'hero':
      return `<section class="lead"${dirAttr(b, page)}>
  <div class="wrap lead__in">
    ${b.eyebrow ? `<p class="lead__brow">${inline(b.eyebrow)}</p>` : ''}
    <h1 class="lead__title">${inline(b.title)}</h1>
    ${b.sub ? `<p class="lead__sub">${inline(b.sub)}</p>` : ''}
    ${b.cta ? `<p><a class="lead__cta" href="${esc(b.cta.href)}">${esc(b.cta.label)}</a></p>` : ''}
  </div>
</section>`;

    case 'features':
      return `<div class="feats"${dirAttr(b, page)}>${b.items.map(it =>
        `<div class="feat"><h3>${inline(it.title)}</h3><p>${inline(it.body)}</p></div>`).join('')}</div>`;

    case 'callout':
      return `<aside class="callout"${dirAttr(b, page)}>
  <h2>${inline(b.title)}</h2>
  ${b.body ? `<p>${inline(b.body)}</p>` : ''}
  <p class="callout__links">${(b.links || []).map(l =>
    `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('')}</p>
</aside>`;

    case 'link':
      return `<p><a class="cta" href="${esc(b.href)}"${/^https?:/.test(b.href) ? ' target="_blank" rel="noopener"' : ''}>${esc(b.label)}</a></p>`;

    /* Reminders stay in the content file and out of the page: a visitor
       should never read the scaffolding. */
    case 'todo':
      return `<!-- todo: ${esc(b.body).replace(/--+/g, '-')} -->`;

    default:
      return '';
  }
}

/* ---------- markdown essays ---------- */
/* Long pieces live in texts/<name>.md so they can be edited as prose.
   Supported: ## heading, > quote, - list, 1. list, @embed URL | caption,
   @youtube ID | caption, @image path | caption, plus **bold**, *italic*,
   [link](url). A blank line separates paragraphs. */
export function parseText(md, lang) {
  const blocks = [];
  let pendingAside = null;
  const flushAside = () => {
    const p = pendingAside; pendingAside = null;
    blocks.push({ type: 'aside', side: p.side, dir: p.dir, width: p.width,
      media: p.media, body: p.body.join('\n\n') });
  };
  const chunks = md.replace(/\r/g, '').split(/\n{2,}/).map(c => c.trim()).filter(Boolean)
    /* a run of @aside lines with no blank line between them is one rail */
    .reduce((out, c) => {
      const lines = c.split('\n').map(l => l.trim());
      if (lines.length > 1 && lines.every(l => /^@aside\s/.test(l))) out.push(...lines);
      else out.push(c);
      return out;
    }, []);
  let first = true;
  for (const c of chunks) {
    const rtl = lang === 'he' || /[\u0590-\u05FF]/.test(c);
    const dir = rtl ? 'rtl' : undefined;

    const marker = /^(@|##\s|>\s|\d{1,3}\.\s|[-*]\s)/.test(c);
    /* A picture set beside the words keeps taking paragraphs until the article
       turns to something else, so the column of text runs the figure's height
       instead of stopping short of it. */
    if (pendingAside && !marker) { pendingAside.body.push(c); first = false; continue; }
    /* another @aside right after one adds to the same rail, so do not close it */
    if (pendingAside && !/^@aside\s/.test(c)) flushAside();
    if (c === '@/aside') { if (pendingAside) flushAside(); continue; }

    let m;
    /* "@reel a.jpg || b.jpg" a row of pictures to push along; a click opens one large */
    if (c.startsWith('@reel ')) {
      const parts = c.slice(6).split('||').map(x => x.trim()).filter(Boolean);
      blocks.push({ type: 'carousel', images: parts.map(x => { const [src, cap] = x.split('|').map(y => y.trim()); return { src, alt: cap || '', caption: cap || '' }; }) });
      continue;
    }
    if (c.startsWith('@frames ')) {
      const [dir, n, cols, start] = c.slice(8).split('|').map(x => x.trim());
      blocks.push({ type: 'frames', dir, n: +n, cols: +cols, start: +start || 0 });
      continue;
    }
    if (c.startsWith('@plan ')) {
      const [head, ...ls] = c.split('\n');
      blocks.push({ type: 'plan', start: head.slice(6).trim(), rooms: ls.map(l => { const [id, name, clip, text, line] = l.split('|').map(x => x.trim()); return { id, name, clip, text, line }; }) });
      continue;
    }
    if (c.startsWith('@years')) {
      blocks.push({ type: 'years', rows: c.split('\n').slice(1).map(l => { const [stage, year, text, pin] = l.split('|').map(x => x.trim()); return { stage, year, text, pin }; }) });
      continue;
    }
    if (c.startsWith('@route')) {
      blocks.push({ type: 'route', rows: c.split('\n').slice(1).map(l => { const [n, text] = l.split('|').map(x => x.trim()); return { n: +n, text }; }) });
      continue;
    }
    if (c.startsWith('@tally ')) {
      const [head, ...ls] = c.split('\n');
      blocks.push({ type: 'tally', of: +head.slice(7), rows: ls.map(l => { const [n, text] = l.split('|').map(x => x.trim()); return { n: +n, text }; }) });
      continue;
    }
    if (c.startsWith('@book ')) {
      const [front, spine, back, label] = c.slice(6).split('|').map(x => x.trim());
      blocks.push({ type: 'book', front, spine, back, label });
      continue;
    }
    /* "@dated key" then one "date | words | number" to a line */
    if (c.startsWith('@dated')) {
      const [head, ...ls] = c.split('\n');
      blocks.push({ type: 'dated', key: head.slice(6).trim(), rows: ls.map(l => {
        const [date, text, n] = l.split('|').map(x => x.trim());
        return { date, text, n: n === undefined || n === '' ? undefined : +n };
      }) });
      continue;
    }
    if (c.startsWith('@pair ')) {
      let body = c.slice(6).trim();
      /* "@pair fill a|cap || b|cap" lets the two fill the wider column, for
         things that have to be read rather than glanced at */
      const fill = /^fill\s/.test(body);
      if (fill) body = body.replace(/^fill\s+/, '');
      const parts = body.split('||').map(x => x.trim()).filter(Boolean);
      blocks.push({ type: 'pair', fill, images: parts.map(x => {
        const [src, cap] = x.split('|').map(y => y.trim());
        return { src, caption: cap || '' };
      }) });
      continue;
    }
    /* "@image path =560 | caption" holds a picture to a width, for the ones
       that are a reference rather than the thing itself */
    if ((m = c.match(/^@(embed|youtube|vimeo|image|widget)\s+(\S+)\s*(?:=(\d+))?\s*(?:\|\s*([\s\S]+))?$/))) {
      const [, kind, ref, wide, caption] = m;
      const width = wide ? parseInt(wide, 10) : undefined;
      if (kind === 'embed') blocks.push({ type: 'embed', src: ref, title: caption || '', caption, tall: true });
      else if (kind === 'youtube') {
        const [id, start] = ref.split(':');
        const asked = /\bwide\b/.test(caption || '');
        /* "plain" hands the player over bare: no poster of ours, no bar */
        const bare = /\bplain\b/.test(caption || '');
        const text = (caption || '').replace(/\s*\b(wide|plain)\b\s*/g, ' ').trim();
        blocks.push({ type: 'youtube', id, start, caption: text || undefined, width,
          wide: asked || undefined, plain: bare || undefined, title: text || undefined });
      }
      else if (kind === 'vimeo') blocks.push({ type: 'vimeo', id: ref, caption });
      else if (kind === 'widget') blocks.push({ type: 'widget', name: ref, caption });
      else blocks.push({ type: 'image', src: ref, alt: caption || '', caption, width });
      continue;
    }
    /* "@hold name.txt | 4 | the words in it" hangs a small file on the
       picture just above, for whoever rests the pointer on it long enough */
    /* "@hold assets/img/x.png | 2" hands over a file that is already on the
       site, rather than a note written here */
    if ((m = c.match(/^@hold\s+(\S+)\s*\|\s*([\d.]+)\s*$/))) {
      const last = blocks[blocks.length - 1];
      if (last) last.hold = { src: m[1], file: m[1].split('/').pop(), ms: Math.round(parseFloat(m[2]) * 1000) };
      continue;
    }
    if ((m = c.match(/^@hold\s+(\S+)\s*\|\s*([\d.]+)\s*\|\s*([\s\S]+)$/))) {
      const last = blocks[blocks.length - 1];
      if (last) last.hold = { file: m[1], ms: Math.round(parseFloat(m[2]) * 1000), text: m[3].trim() };
      continue;
    }
    /* "@button url | label" a button out to somewhere else, opened in a new tab */
    if ((m = c.match(/^@button\s+(\S+)\s*(?:\|\s*([\s\S]+))?$/))) {
      blocks.push({ type: 'button', href: m[1], label: (m[2] || 'Open').trim() });
      continue;
    }
    /* "@cap words" a caption for the whole row of pictures just above */
    if ((m = c.match(/^@cap\s+([\s\S]+)$/))) {
      const last = blocks[blocks.length - 1];
      if (last) last.rowCaption = m[1].trim();
      continue;
    }
    /* "@download path | label" offers a file of the page to keep */
    if ((m = c.match(/^@download\s+(\S+)\s*(?:\|\s*([\s\S]+))?$/))) {
      blocks.push({ type: 'download', src: m[1], label: (m[2] || 'Download').trim() });
      continue;
    }
    /* "@leaf <name>" starts a new page of a page built as a book */
    if ((m = c.match(/^@leaf\s+([\s\S]+)$/))) {
      if (pendingAside) flushAside();
      blocks.push({ type: 'leaf', label: m[1].trim() });
      continue;
    }
    /* "@aside right path =420 | caption" sets a picture beside the paragraph
       that follows it, instead of pushing the text down the page */
    if ((m = c.match(/^@aside\s+(left|right)\s+(\S+)\s*(?:=(\d+))?\s*(?:\|\s*([\s\S]+))?$/))) {
      const item = { src: m[2], caption: m[4] || '' };
      /* several @aside lines in a row build one rail */
      if (pendingAside && pendingAside.side === m[1] && !pendingAside.body.length) {
        pendingAside.media.push(item);
        if (m[3]) pendingAside.width = parseInt(m[3], 10);
      } else {
        if (pendingAside) flushAside();
        pendingAside = { side: m[1], width: m[3] ? parseInt(m[3], 10) : undefined,
          media: [item], body: [], dir: lang === 'he' ? 'rtl' : 'ltr' };
      }
      continue;
    }
    if ((m = c.match(/^@audio\s+(\S+)\s*(?:\|\s*([\s\S]+))?$/))) {
      blocks.push({ type: 'audio', src: m[1], caption: m[2] });
      continue;
    }
    if ((m = c.match(/^@video\s+(\S+)\s*(?:=(\d+))?\s*(?:\|\s*([\s\S]+))?$/))) {
      blocks.push({ type: 'video', src: m[1], width: m[2] ? parseInt(m[2], 10) : undefined, caption: m[3] });
      continue;
    }
    if (c.startsWith('## ')) { blocks.push({ type: 'heading', body: c.slice(3), dir }); continue; }
    if (c.startsWith('> ')) {
      const lines = c.split('\n');
      const cite = lines[lines.length - 1].startsWith('> --') ? lines.pop().slice(5).trim() : null;
      blocks.push({ type: 'quote', body: lines.map(l => l.replace(/^>\s?/, '')).join('\n'), cite, dir });
      continue;
    }
    if (/^(\d{1,3}\.|[-*])\s/.test(c)) {
      const ordered = /^\d+\./.test(c);
      const items = c.split('\n').map(l => l.replace(/^(\d+\.|[-*])\s*/, '').trim()).filter(Boolean);
      blocks.push({ type: 'list', ordered, items, dir });
      continue;
    }
    if (first && c.length < 220) { blocks.push({ type: 'lede', body: c, dir }); first = false; continue; }
    first = false;
    blocks.push({ type: 'text', body: c, dir });
  }
  if (pendingAside) flushAside();
  return blocks;
}

/* Pages declare "text": "<name>"; the build swaps in the parsed file. */
export function hydrate(data, texts) {
  data.pages.forEach(p => {
    if (!p.text) return;
    if (texts[p.text + '.he']) p.blocksHe = parseText(texts[p.text + '.he'], 'he');
    const md = texts[p.text];
    if (md == null) return;
    p.blocks = [...parseText(md, p.lang), ...(p.blocks || []).filter(b => b.type !== 'todo')];
  });
  return data;
}

/* ---------- chrome ---------- */

/* What the page is, said in the words search engines read (schema.org) */
function ldFor(data, { page, path, url, og, title, description, he }) {
  const s = data.site, me = s.origin + '/#oded';
  const person = { '@type': 'Person', '@id': me, name: s.name, alternateName: s.alternateNames, url: s.origin + '/',
    image: s.origin + '/assets/img/about-headset.jpg', jobTitle: ['Interactive storyteller', 'Creative technologist', 'Director'],
    description: s.description, address: { '@type': 'PostalAddress', addressLocality: 'Tel Aviv', addressCountry: 'IL' },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Tel Aviv University, The Steve Tisch School of Film and Television' },
    knowsAbout: ['Virtual reality', 'WebXR', '360 virtual tours', 'Interactive film', 'Data visualization', 'Unity', 'Film studies'],
    knowsLanguage: ['he', 'en'], sameAs: s.social.map(x => x.href) };
  const g = [];
  if (path === 'index.html') g.push(person, { '@type': 'WebSite', '@id': s.origin + '/#site', url: s.origin + '/', name: s.name, alternateName: s.nameHe, inLanguage: ['en', 'he'], publisher: { '@id': me } });
  else if (!page || page.section === 'about') {
    const about = path.startsWith('about');
    if (about) g.push(person);
    g.push({ '@type': about ? 'ProfilePage' : path.startsWith('contact') ? 'ContactPage' : page ? 'WebPage' : 'CollectionPage', url, name: title, description, inLanguage: he ? 'he' : 'en', ...(about ? { mainEntity: { '@id': me } } : { about: { '@id': me } }) });
  } else {
    const sec = data.sections.find(x => x.id === page.section);
    g.push({ '@type': page.section === 'diaries' ? 'Article' : 'CreativeWork', url, mainEntityOfPage: url, name: page.title, headline: page.title, description, image: og,
      inLanguage: page.lang || s.lang, ...(page.year ? { dateCreated: String(page.year) } : {}), ...(page.tags?.length ? { keywords: page.tags.join(', ') } : {}),
      author: { '@type': 'Person', '@id': me, name: s.name, url: s.origin + '/' } });
    if (sec) g.push({ '@type': 'BreadcrumbList', itemListElement: [[s.name, ''], [sec.title, sec.slug + '/'], [page.title, page.slug + '/']].map(([name, h], i) => ({ '@type': 'ListItem', position: i + 1, name, item: s.origin + '/' + h })) });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c');
}

function head(data, { title, description, path, image, lang, theme, bg, bgTile, bgMark, bgMarkM, bgMark2, fx, frame, veil, wideLines, htmlLang, alternates }) {
  const s = data.site;
  /* GitHub serves every page at an address that ends in a slash; the address
     given to search engines is that one, so it is never a redirect */
  const at = path === 'index.html' ? '' : path.replace(/index\.html$/, '');
  const url = s.origin + '/' + at;
  const slug = at.split('/')[0];
  const page = data.pages.find(p => p.slug === slug);
  const he = (htmlLang || lang) === 'he';
  if (page && page.seo && !he) description = page.seo;
  if (page && he) description = (page.lang === 'he' ? page.seo : page.seoHe) || description;
  if (he) title = title.replace(`, ${s.name}`, `, ${s.nameHe}`);
  const own = `assets/share/${slug}.jpg`;
  const og = `${s.origin}/${slug && s.assetExists(own) ? own : 'assets/share/default.jpg'}`;
  const hidden = path === '404.html' || slug === 'thanks';
  return `<!doctype html>
<html lang="${htmlLang || lang || s.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${hidden ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url)}">`}${(alternates || []).map(([l, h]) => `\n<link rel="alternate" hreflang="${l}" href="${esc(s.origin + '/' + h)}">`).join('')}${s.googleVerification ? `\n<meta name="google-site-verification" content="${esc(s.googleVerification)}">` : ''}
<meta name="author" content="${esc(s.name)}">
<meta property="og:type" content="${page && page.section !== 'about' ? 'article' : 'website'}">
<meta property="og:locale" content="${he ? 'he_IL' : 'en_US'}">
<meta property="og:site_name" content="${esc(s.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(og)}">${hidden ? '' : `
<script type="application/ld+json">${ldFor(data, { page, path, url, og, title, description, he })}</script>`}
<meta name="theme-color" content="#FBFAF7">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<link rel="stylesheet" href="${u('assets/site.css')}${data.site.assetStamp ? '?v=' + data.site.assetStamp.css : ''}">
<link rel="icon" href="${u('favicon.ico')}" sizes="48x48">
<link rel="icon" href="${u('icon-192.png')}" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="${u('apple-touch-icon.png')}">
<script defer src="${u('assets/site.js')}${data.site.assetStamp ? '?v=' + data.site.assetStamp.js : ''}"></script>
</head>
<body${theme ? ` data-theme="${esc(theme)}"` : ''}${fx ? ` data-fx="${esc(fx)}"` : ''}${
  [bg ? 'has-bg' : '', bg && bgTile ? 'has-bg--tile' : '', frame ? 'has-frame' : '', lang === 'he' ? 'rtl-page' : '', wideLines ? 'wide-lines' : ''].filter(Boolean).length
    ? ` class="${[bg ? 'has-bg' : '', bg && bgTile ? 'has-bg--tile' : '', frame ? 'has-frame' : '', lang === 'he' ? 'rtl-page' : '', wideLines ? 'wide-lines' : ''].filter(Boolean).join(' ')}"` : ''
}${bg ? ` style="--bg:url('${esc(u(bg))}')${veil ? `;--veil:${esc(veil)}` : ''}${bgMark ? `;--mark:url('${esc(u(bgMark))}')` : ''}${bgMarkM ? `;--mark-m:url('${esc(u(bgMarkM))}')` : ''}${bgMark2 ? `;--mark2:url('${esc(u(bgMark2))}')` : ''}"` : ''}>
<a class="skip" href="#main">Skip to content</a>${
  /^|\s/.test(fx) && (' ' + fx + ' ').indexOf(' chains ') > -1
    ? '\n<div class="chain chain--l" aria-hidden="true"></div><div class="chain chain--r" aria-hidden="true"></div>' : ''}${
  (' ' + fx + ' ').indexOf(' smoke ') > -1
    ? '\n<div class="smoke" aria-hidden="true"><span></span><span></span><span></span><span></span></div>' : ''}${
  (' ' + fx + ' ').indexOf(' cards ') > -1
    ? '\n<div class="rain" aria-hidden="true"></div>' : ''}${
  (' ' + fx + ' ').indexOf(' rig ') > -1
    ? '\n<div class="rig" aria-hidden="true"><span class="rig__screws"></span><span class="rig__wrench"></span><span class="rig__driver"></span>'
      + '<span class="rig__cable"></span><span class="rig__plug rig__plug--top"></span>'
      + '<span class="rig__plug rig__plug--bottom"></span></div>' : ''}${
  (' ' + fx + ' ').indexOf(' film ') > -1
    ? '\n<div class="film" aria-hidden="true"><div class="film__roll"></div><div class="film__walk"></div><div class="film__wear"></div>'
      + '<div class="film__cue"></div><div class="film__fade"></div></div>' : ''}${
  (' ' + fx + ' ').indexOf(' dream ') > -1
    ? '\n<div class="dream" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>' : ''}${
  (' ' + fx + ' ').indexOf(' desert ') > -1
    ? '\n<div class="desert" aria-hidden="true"><canvas class="desert__sand"></canvas></div><div class="desert__lane" aria-hidden="true"><div class="desert__weed"><span></span></div></div><div class="desert__lane desert__lane--back" aria-hidden="true"><div class="desert__weed"><span></span></div></div>' : ''}`;
}

function mast(data, current) {
  const s = data.site;
  const bySlug = Object.fromEntries(data.sections.map(x => [x.slug, x]));

  const item = (n, i) => {
    const slug = String(n.href).replace(/^\//, '');
    const section = bySlug[slug];
    const pages = section ? data.pages.filter(p => p.section === section.id).sort(byYear) : [];
    const here = current === n.href ? ' aria-current="page"' : '';
    if (pages.length < 2) {
      return `<a href="${u(n.href)}"${here}>${esc(n.label)}</a>`;
    }
    /* a menu of what is in this section, so the work is one click from
       anywhere rather than two */
    return `<div class="nav__has" data-menu>
      <a href="${u(n.href)}"${here} aria-expanded="false" aria-controls="menu-${i}">${esc(n.label)}</a>
      <div class="nav__menu" id="menu-${i}" role="group" aria-label="${esc(n.label)}">
        ${pages.slice(0, 8).map(p => `<a href="${dest(p)}"${away(p)}>
          <span class="nav__y">${esc(p.year || '')}</span><span class="nav__t"${p.lang === 'he' ? ' dir="rtl"' : ''}>${esc(p.title)}</span></a>`).join('')}
        <a class="nav__all" href="${u(n.href)}">${pages.length > 8 ? `All ${pages.length}` : 'See the section'} →</a>
      </div>
    </div>`;
  };

  return `<header class="mast"><div class="mast__in">
  <a class="mast__name" href="${u('/')}">${esc(s.name)}</a>
  <nav class="mast__nav" aria-label="Main">
    ${s.nav.map(item).join('\n    ')}
  </nav>
</div></header>`;
}

function foot(data) {
  const s = data.site;
  return `<footer class="foot"><div class="wrap foot__in">
  <div class="foot__links">
    <a href="mailto:${esc(s.email)}">${esc(s.email)}</a>
    ${s.social.map(x => `<a href="${esc(x.href)}" target="_blank" rel="noopener">${esc(x.label)}</a>`).join('\n    ')}
  </div>
  <p class="foot__epi">${esc(s.epigraph)}</p>
</div></footer>
<div class="lb" id="lightbox" hidden role="dialog" aria-modal="true" aria-label="Enlarged image">
  <button class="lb__close" type="button" data-lb-close>Close</button>
  <figure style="margin:0"><img alt=""><figcaption></figcaption></figure>
</div>
</body>
</html>`;
}

/* ---------- pages ---------- */

/* A steady number in [0,1) for a pair of pages, so each page gets its own
   mix of neighbours that stays the same from one build to the next. */
function pairChance(a, b) {
  let h = 2166136261;
  const str = a + '|' + b;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 1000003) / 1000003;
}

function related(data, page) {
  /* Every page gets its own three from its section, spread so that each
     article is offered about as often as the others. A page can ask to be
     offered less with "recommend" below 1 (or never, with 0). */
  data._relatedPlan = data._relatedPlan || {};
  if (!data._relatedPlan[page.section]) {
    const pool = data.pages.filter(p => p.section === page.section);
    const offered = Object.fromEntries(pool.map(p => [p.slug, 0]));
    const plan = {};
    for (const cur of pool) {
      plan[cur.slug] = pool
        .filter(p => p.slug !== cur.slug && (p.recommend ?? 1) > 0)
        .map(p => ({ p, load: offered[p.slug] / (p.recommend ?? 1), tie: pairChance(cur.slug, p.slug) }))
        .sort((x, y) => x.load - y.load || x.tie - y.tie)
        .slice(0, 3)
        .map(x => x.p);
      plan[cur.slug].forEach(p => { offered[p.slug] += 1; });
    }
    data._relatedPlan[page.section] = plan;
  }
  const siblings = data._relatedPlan[page.section][page.slug] || [];
  if (!siblings.length) return '';
  return `<div class="wrap"><section class="related">
  <h2>Elsewhere in this section</h2>
  <div class="grid grid--3">${siblings.slice(0, 3).map(p => tile(p)).join('')}</div>
</section></div>`;
}

/* The metadata rail: what a journal puts above an article, not decoration.
   Built from fields that already exist, so it never invents anything. */
/* newest first, except where a page asks for a place of its own */
const byYear = (a, b) => (a.rank || 99) - (b.rank || 99)
  || String(b.year || '').localeCompare(String(a.year || ''));

function entryFor(data, p) {
  return `<a class="entry" href="${dest(p)}"${away(p)}${p.lang ? ` data-lang="${p.lang}"` : ''}>
  <span class="entry__year">${esc(p.year || '')}</span>
  <span>
    <h3 class="entry__title">${esc(p.title)}</h3>
    <p class="entry__desc">${esc(p.description || '')}</p>
  </span>
</a>`;
}

function listing(data, section, pages) {
  if (section.layout === 'list') return `<div class="entries">${pages.map(p => entryFor(data, p)).join('\n')}</div>`;
  const cols = section.layout === 'poster' ? 'grid--poster'
             : section.layout === 'grid' ? 'grid--3' : 'grid--2';
  return `<div class="grid ${cols}" data-grid>${pages.map(p => tile(p)).join('\n')}</div>`;
}

/* ---------- article ---------- */

function facts(data, page) {
  const rows = [];
  if (page.year) rows.push(['Year', esc(page.year)]);
  if (page.tags && page.tags.length) rows.push(['Subject', page.tags.map(esc).join(', ')]);
  const n = mediaCount(page);
  if (n) rows.push(['On this page', n === 1 ? 'One piece plays here' : `${n} pieces play here`]);
  if (!rows.length) return '';
  return `<div class="facts wide">${rows.map(([k, v]) =>
    `<div><span class="k">${k}</span><p class="v">${v}</p></div>`).join('')}</div>`;
}

/* Media and galleries break out of the text measure; prose stays narrow. */
const WIDE = new Set(['embed', 'html', 'youtube', 'vimeo', 'video', 'gallery', 'carousel', 'image', 'widget', 'pair', 'book', 'dated', 'frames', 'tally', 'plan', 'years', 'route']);

export function renderPage(data, page) {
  const s = data.site;
  const section = data.sections.find(x => x.id === page.section);
  const navHref = section ? u(section.slug) : u('/');

  /* Some works are not articles about a thing, they are the thing. Those
     set layout:"landing" and get their own hero instead of the title block,
     so arriving here is arriving at the work itself. */
  if (page.layout === 'landing') {
    const bs = page.blocks || [];
    return [
      head(data, {
        title: `${page.title}, ${s.name}`,
        description: page.description || s.description,
        path: `${page.slug}/index.html`,
        image: page.cover, lang: page.lang || s.lang, theme: page.theme, bg: page.bg, bgTile: page.bgTile, bgMark: page.bgMark, bgMarkM: page.bgMarkM, bgMark2: page.bgMark2, fx: page.fx, frame: page.frame, veil: page.veil
      }),
      mast(data, section ? '/' + section.slug : '/'),
      `<main id="main" class="landing"${(page.lang || s.lang) === 'he' ? ' dir="rtl"' : ''}>
  ${bs.map(b => b.type === 'hero'
      ? block(b, page)
      : `<div class="wrap"${b.id ? ` id="${esc(b.id)}"` : ''}>${
          WIDE.has(b.type) ? `<div class="wide">${block(b, page)}</div>` : block(b, page)}</div>`
    ).join('\n  ')}
  <div class="wrap"><a class="crumb crumb--end" href="${navHref}">${esc(section ? section.title : 'Back')}</a></div>
</main>`,
      related(data, page),
      foot(data)
    ].join('\n');
  }

  /* a page kept in two languages: both are here, one shows, a button turns */
  if (page.blocksHe) {
    const side = (l, title, blocks) => {
      const pg = l === 'he' ? { ...page, lang: 'he' } : page;
      return `<div class="tongue" data-tongue="${l}" lang="${l}" dir="${l === 'he' ? 'rtl' : 'ltr'}"${(l === 'he') === !!page.startHe ? '' : ' hidden'}>
  <div class="phead"><h1>${esc(title)}</h1><a class="tongue__turn" href="${u(page.slug + (l === 'he' ? '' : '/he'))}" lang="${l === 'he' ? 'en' : 'he'}" hreflang="${l === 'he' ? 'en' : 'he'}" data-turn="${l === 'he' ? 'en' : 'he'}">${l === 'he' ? 'English' : 'עברית'}</a></div>
  <div class="article">${blocks.map(b => WIDE.has(b.type) ? `<div class="wide">${block(b, pg)}</div>` : block(b, pg)).join('\n    ')}</div>
  </div>`;
    };
    return [
      head(data, { title: `${page.startHe ? page.titleHe : page.title}, ${s.name}`, description: page.description || s.description, path: `${page.slug}/${page.startHe ? 'he/' : ''}index.html`, htmlLang: page.startHe ? 'he' : 'en', alternates: [['en', page.slug + '/'], ['he', page.slug + '/he/'], ['x-default', page.slug + '/']], theme: page.theme }),
      mast(data, section ? '/' + section.slug : '/'),
      `<main id="main">
  <div class="wrap">
  <a class="crumb" href="${navHref}">${esc(section ? section.title : 'Back')}</a>
  ${side('en', page.title, page.blocks || [])}
  ${side('he', page.titleHe || page.title, page.blocksHe)}
  </div>
</main>`,
      related(data, page),
      foot(data)
    ].join('\n');
  }

  /* Lead with the work. The first thing that plays is pulled above the title
     and given the full width of the page; the rest stays in reading order. */
  const blocks = page.blocks || [];
  /* Some pages want the title first and the demo in its own section, the way
     the original was built. Those set "opener": false. */
  const first = page.opener === false ? -1
    : blocks.findIndex(b => ['embed', 'html', 'youtube', 'vimeo', 'video'].includes(b.type));
  const opener = first > -1 ? blocks[first] : null;
  let rest = first > -1 ? blocks.filter((_, i) => i !== first) : blocks;
  /* "leadIn" lifts the opening line out of the article and sets it under the
     title, where the description would be, links and all. */
  const leadAt = page.leadIn ? rest.findIndex(b => b.type === 'lede') : -1;
  const lead = leadAt > -1 ? rest[leadAt] : null;
  if (leadAt > -1) rest = rest.filter((_, i) => i !== leadAt);

  return [
    head(data, {
      title: `${page.title}, ${s.name}`,
      description: page.description || s.description,
      path: `${page.slug}/index.html`,
      image: page.cover,
      lang: page.lang || s.lang,
      theme: page.theme, bg: page.bg, bgTile: page.bgTile, bgMark: page.bgMark, bgMarkM: page.bgMarkM, bgMark2: page.bgMark2, fx: page.fx, frame: page.frame, veil: page.veil, wideLines: page.wideLines
    }),
    mast(data, section ? '/' + section.slug : '/'),
    `<main id="main">
  ${opener ? `<section class="opener"><div class="wrap">${block(opener, page)}</div></section>` : ''}
  <div class="wrap">
  <a class="crumb" href="${navHref}">${esc(section ? section.title : 'Back')}</a>
  <div class="phead">
    <h1${page.lang === 'he' ? ' dir="rtl"' : ''}>${esc(page.title)}</h1>
    ${lead ? `<p${page.lang === 'he' ? ' dir="rtl"' : ''}>${inline(lead.body)}</p>`
      : page.description && !page.leadIn ? `<p${page.lang === 'he' ? ' dir="rtl"' : ''}>${esc(page.description)}</p>` : ''}
  </div>
  <div class="article">
    ${facts(data, page)}
    ${(() => {
      const html = b => {
        const inner = block(b, page);
        return WIDE.has(b.type)
          ? `<div class="wide${b.wide ? ' wide--huge' : ''}">${inner}</div>` : inner;
      };
      if (!rest.some(b => b.type === 'leaf')) return rest.map(html).join('\n    ');
      /* a page built as a book: everything between two @leaf marks is one leaf,
         and only one leaf is open at a time */
      const leaves = [];
      rest.forEach(b => {
        if (b.type === 'leaf') leaves.push({ label: b.label, blocks: [] });
        else if (leaves.length) leaves[leaves.length - 1].blocks.push(b);
      });
      const rtl = (page.lang || data.site.lang) === 'he';
      /* the volume opens on its cover, so the first turn takes you inside */
      const cover = { label: rtl ? 'כריכה' : 'Cover', cover: true, blocks: [] };
      const all = [cover, ...leaves];
      const tabs = all.map((l, i) =>
        `<button type="button" class="book__tab${l.cover ? ' book__tab--cover' : ''}" data-go="${i}"${
          i ? '' : ' aria-current="true"'}>${esc(l.label)}</button>`).join('');
      /* an open book shows two pages. What is looked at goes on the page the
         reader meets first (the right one in Hebrew); what is read goes on the
         other. A leaf with nothing to look at keeps the facing page blank. */
      const SHOWN = new Set(['youtube', 'vimeo', 'embed', 'image', 'pair', 'gallery',
                             'video', 'audio', 'widget', 'carousel', 'html']);
      /* The cover lies over the whole board, outside the window of the sheet,
         so opening the book does not shift anything underneath it. */
      const coverSheet = `<section class="leaf leaf--cover" data-leaf="0" aria-label="${esc(cover.label)}">
      <span class="cover__rule" aria-hidden="true"></span>
      <h2 class="cover__title">${esc(page.title)}</h2>
      ${page.description ? `<p class="cover__sub">${esc(page.description)}</p>` : ''}
      <p class="cover__by">${esc(data.site.name || '')}</p>
    </section>`;
      /* The text runs on: it fills the page the reader meets first, carries
         over to the facing page and, if there is more, onto the next spread.
         The browser does the setting, in columns the width of a page. */
      /* On a phone a paragraph of several sentences reads as a wall, so each
         sentence is wrapped and set on its own line there. The words, their
         order and their punctuation are untouched; only the air changes. */
      const sentences = (inner) => {
        const out = [];
        let buf = '', depth = 0;
        for (let k = 0; k < inner.length; k++) {
          const ch = inner[k];
          buf += ch;
          if (ch === '<') {
            const close = inner[k + 1] === '/';
            const end = inner.indexOf('>', k);
            if (end < 0) continue;
            buf += inner.slice(k + 1, end + 1);
            depth += close ? -1 : (inner[end - 1] === '/' ? 0 : 1);
            k = end;
            continue;
          }
          if (depth === 0 && '.!?…'.includes(ch)) {
            let j = k + 1;
            while (j < inner.length && '"\u201d\u2019\')]'.includes(inner[j])) { buf += inner[j]; j++; }
            if (inner[j] === ' ' && /[\p{L}\p{N}"\u201c(]/u.test(inner[j + 1] || '')) {
              out.push(buf.trim()); buf = ''; k = j;
            } else { k = j - 1; }
          }
        }
        if (buf.trim()) out.push(buf.trim());
        return out.length < 2 ? null : out;
      };
      const airy = (markup) => markup.replace(/<p>([\s\S]*?)<\/p>/g, (m, inner) => {
        const parts = sentences(inner);
        return parts ? `<p>${parts.map(t => `<span class="sn">${t}</span>`).join(' ')}</p>` : m;
      });
      const sheets = leaves.map((l, i) =>
        `<section class="leaf" data-leaf="${i + 1}" hidden aria-label="${esc(l.label)}">
      ${airy(l.blocks.map(html).join('\n      '))}
    </section>`).join('\n    ');
      const fwd = rtl ? 'left' : 'right', back = rtl ? 'right' : 'left';
      return `<div class="book" data-rtl="${rtl ? '1' : '0'}" data-leaves="${all.length}">
    <div class="book__vol">
      <div class="book__edge book__edge--l" aria-hidden="true"></div>
      <div class="book__edge book__edge--r" aria-hidden="true"></div>
      <div class="book__paper">
        <nav class="book__tabs" aria-label="${rtl ? 'חלקי המאמר' : 'Parts'}">${tabs}</nav>
        <div class="book__sheet">
    ${sheets}
        </div>
    ${coverSheet}
        <span class="book__no book__no--first" aria-hidden="true"></span>
        <span class="book__no book__no--second" aria-hidden="true"></span>
        <div class="book__spine" aria-hidden="true"></div>
        <button type="button" class="book__turn book__turn--${fwd}" data-step="1"
          aria-label="${rtl ? 'הדף הבא' : 'Next page'}" title="${rtl ? 'הדף הבא' : 'Next page'}">
          <span aria-hidden="true">${rtl ? '‹' : '›'}</span></button>
        <button type="button" class="book__turn book__turn--${back}" data-step="-1" disabled
          aria-label="${rtl ? 'הדף הקודם' : 'Previous page'}" title="${rtl ? 'הדף הקודם' : 'Previous page'}">
          <span aria-hidden="true">${rtl ? '›' : '‹'}</span></button>
      </div>
    </div>
    <p class="book__count" data-total="${leaves.length}" data-cover="${esc(cover.label)}">${esc(cover.label)}</p>
  </div>`;
    })()}
  </div>
  </div>
</main>`,
    related(data, page),
    foot(data)
  ].join('\n');
}

export function renderSection(data, section) {
  const s = data.site;
  const pages = data.pages.filter(p => p.section === section.id).sort(byYear);
  return [
    head(data, {
      title: `${section.title}, ${s.name}`,
      description: section.intro || s.description,
      path: `${section.slug}/index.html`
    }),
    mast(data, '/' + section.slug),
    `<main id="main"><div class="wrap">
  <div class="phead">
    <h1>${esc(section.heading)}</h1>
    ${section.intro ? `<p>${inline(section.intro)}</p>` : ''}
  </div>
  ${section.layout === 'list' ? '' : filters(pages)}
  ${listing(data, section, pages)}
</div></main>`,
    foot(data)
  ].join('\n');
}


/* ---------- the chain reaction ---------- */
/* Each station is one link. The mechanism is inline SVG so it can be
   animated with a class, and every part that moves is driven by a CSS
   transition, the page stays still for anyone who asks it to. */
/* ---------------------------------------------------------------
   The bench. Eight pieces of kit, each one standing for the work it
   made. Drawn as one set: same weight of line, same flat fills, the
   work's own colour carried by the piece that made it.
   --------------------------------------------------------------- */
const TOOL = {
  cam360: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <rect class="t-fill" x="41" y="12" width="38" height="78" rx="9"/>
    <rect class="t-line" x="41" y="12" width="38" height="78" rx="9"/>
    <circle class="t-glass" cx="60" cy="36" r="15"/>
    <circle class="t-line" cx="60" cy="36" r="15"/>
    <circle class="t-spec" cx="54" cy="30" r="4.5"/>
    <rect class="t-led" x="52" y="76" width="16" height="4" rx="2"/>
    <path class="t-line" d="M60 90 v10 M60 100 l-16 12 M60 100 l16 12 M60 100 v12"/>
    <path class="t-line" d="M38 114 h12 M70 114 h12 M54 112 h12"/>
  </svg>`,

  eyetrack: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <rect class="t-fill" x="12" y="18" width="96" height="58" rx="5"/>
    <rect class="t-line" x="12" y="18" width="96" height="58" rx="5"/>
    <path class="t-screen" d="M19 25 h82 v44 h-82 z"/>
    <path class="t-line" d="M38 47 q22 -17 44 0 q-22 17 -44 0 Z"/>
    <circle class="t-spec" cx="60" cy="47" r="7"/>
    <circle class="t-line" cx="60" cy="47" r="7"/>
    <path class="t-line" d="M54 76 h12 v8 h-12 z"/>
    <rect class="t-fill" x="26" y="88" width="68" height="13" rx="6.5"/>
    <rect class="t-line" x="26" y="88" width="68" height="13" rx="6.5"/>
    <circle class="t-glass" cx="42" cy="94.5" r="3.6"/>
    <circle class="t-glass" cx="78" cy="94.5" r="3.6"/>
    <path class="t-line" d="M34 108 h52"/>
  </svg>`,

  camera: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <path class="t-fill" d="M12 44 h18 l7 -11 h30 l7 11 h34 q6 0 6 6 v40 q0 6 -6 6 H18 q-6 0 -6 -6 V50 q0 -6 6 -6 Z"/>
    <path class="t-line" d="M12 44 h18 l7 -11 h30 l7 11 h34 q6 0 6 6 v40 q0 6 -6 6 H18 q-6 0 -6 -6 V50 q0 -6 6 -6 Z"/>
    <circle class="t-glass" cx="62" cy="70" r="20"/>
    <circle class="t-line" cx="62" cy="70" r="20"/>
    <circle class="t-line" cx="62" cy="70" r="10"/>
    <circle class="t-spec" cx="55" cy="63" r="4"/>
    <rect class="t-led" x="90" y="50" width="12" height="6" rx="3"/>
    <rect class="t-line" x="22" y="52" width="14" height="7" rx="3"/>
  </svg>`,

  mouse: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <g class="t-grid">
      ${[0,1,2,3].map(r => [0,1,2,3,4].map(c =>
        `<rect x="${10 + c * 20}" y="${12 + r * 22}" width="15" height="17" rx="2"/>`).join('')).join('')}
    </g>
    <path class="t-fill" d="M60 40 q19 0 19 24 v16 q0 20 -19 20 t-19 -20 V64 q0 -24 19 -24 Z"/>
    <path class="t-line" d="M60 40 q19 0 19 24 v16 q0 20 -19 20 t-19 -20 V64 q0 -24 19 -24 Z"/>
    <path class="t-line" d="M60 40 v22 M41 62 h38"/>
    <rect class="t-led" x="57" y="46" width="6" height="11" rx="3"/>
  </svg>`,

  vr: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <path class="t-fill" d="M16 38 h88 q10 0 10 11 v20 q0 11 -10 11 H78 q-6 0 -8 -5 l-4 -7 q-3 -5 -6 0 l-4 7 q-2 5 -8 5 H16 q-10 0 -10 -11 V49 q0 -11 10 -11 Z"/>
    <path class="t-line" d="M16 38 h88 q10 0 10 11 v20 q0 11 -10 11 H78 q-6 0 -8 -5 l-4 -7 q-3 -5 -6 0 l-4 7 q-2 5 -8 5 H16 q-10 0 -10 -11 V49 q0 -11 10 -11 Z"/>
    <ellipse class="t-glass" cx="33" cy="56" rx="13" ry="9"/>
    <ellipse class="t-glass" cx="87" cy="56" rx="13" ry="9"/>
    <path class="t-line" d="M10 44 q-6 -14 14 -16 h72 q20 2 14 16"/>
    <path class="t-line" d="M14 72 q-4 14 10 18 M106 72 q4 14 -10 18"/>
  </svg>`,

  tablet: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <rect class="t-fill" x="16" y="12" width="68" height="96" rx="7"/>
    <rect class="t-line" x="16" y="12" width="68" height="96" rx="7"/>
    <rect class="t-screen" x="23" y="21" width="54" height="78" rx="2"/>
    <path class="t-line" d="M32 78 q10 -30 18 -18 t18 -26"/>
    <path class="t-fill" d="M96 18 l10 7 l-38 60 l-11 6 l2 -13 Z"/>
    <path class="t-line" d="M96 18 l10 7 l-38 60 l-11 6 l2 -13 Z M59 78 l11 7"/>
  </svg>`,

  monitor: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <rect class="t-fill" x="8" y="16" width="104" height="66" rx="5"/>
    <rect class="t-line" x="8" y="16" width="104" height="66" rx="5"/>
    <rect class="t-screen" x="15" y="23" width="90" height="52" rx="2"/>
    <g class="t-strip">
      ${[0,1,2,3,4,5].map(i => `<rect x="${19 + i * 15}" y="40" width="11" height="18" rx="1.5"/>`).join('')}
    </g>
    <path class="t-line" d="M52 82 h16 l3 13 h-22 z"/>
    <path class="t-line" d="M38 95 h44"/>
  </svg>`,

  gamepad: `<svg viewBox="0 0 120 120" aria-hidden="true">
    <path class="t-fill" d="M38 38 h44 q22 0 27 22 l6 26 q3 14 -10 16 q-11 2 -18 -8 l-8 -12 H41 l-8 12 q-7 10 -18 8 q-13 -2 -10 -16 l6 -26 q5 -22 27 -22 Z"/>
    <path class="t-line" d="M38 38 h44 q22 0 27 22 l6 26 q3 14 -10 16 q-11 2 -18 -8 l-8 -12 H41 l-8 12 q-7 10 -18 8 q-13 -2 -10 -16 l6 -26 q5 -22 27 -22 Z"/>
    <path class="t-line" d="M24 62 v16 M16 70 h16"/>
    <circle class="t-glass" cx="92" cy="62" r="5.5"/>
    <circle class="t-glass" cx="104" cy="74" r="5.5"/>
    <circle class="t-glass" cx="80" cy="74" r="5.5"/>
    <circle class="t-spec" cx="52" cy="84" r="7"/>
    <circle class="t-line" cx="52" cy="84" r="7"/>
  </svg>`
};

/* The bench: hover a piece of kit on the left and the work it made
   fades up on the right. Keyboard and touch pick it up too. */
export function renderBench(data) {
  const byslug = Object.fromEntries(data.pages.map(p => [p.slug, p]));
  const h = data.site.home;
  const rack = (h.rack || []).filter(r => r.href || byslug[r.slug]);
  if (!rack.length || !h.pile) return '';

  /* The kit is one photograph. Each piece of it is a target laid over the
     place where it actually lies, so hovering the thing itself brings up
     the work it made. */
  const hots = rack.map((r, i) => {
    const p = r.slug ? byslug[r.slug] : null;
    const name = r.title || (p && p.title) || r.label;
    const t = r.hit;
    return `<button class="kit" type="button" role="tab" id="kit-${i}"
      aria-selected="${i === 0}" aria-controls="show-${i}" tabindex="${i === 0 ? 0 : -1}"
      data-i="${i}" data-cx="${(t.x + t.w / 2).toFixed(2)}" data-cy="${(t.y + t.h / 2).toFixed(2)}"
      data-cr="${(Math.max(t.w, t.h * 0.72) / 2 + 3).toFixed(2)}"
      style="--accent:${esc(r.accent)};left:${t.x}%;top:${t.y}%;width:${t.w}%;height:${t.h}%;z-index:${r.z ?? i}">
      <span class="kit__tag">${esc(r.label)}</span>
      <span class="u-hide">${esc(name)}</span>
    </button>`;
  }).join('\n      ');

  const shows = rack.map((r, i) => {
    const p = r.slug ? byslug[r.slug] : null;
    const href = r.href || (p ? dest(p) : '#');
    const outside = !!r.href || (p && p.newTab);
    const title = r.title || (p && p.title) || r.label;
    const year = r.year || (p && p.year) || '';
    const tags = r.tags || (p && p.tags) || [];
    const text = r.blurb || (p && p.description) || '';
    const cover = r.cover || (p && p.hasCover ? p.cover : null);
    /* a station may show more than one still, swapping between them */
    const shots = (r.shots || (p && p.shots) || (cover ? [cover] : [])).filter(Boolean);
    const fit = (r.coverFit || (p && p.coverFit)) === 'contain' ? ' fit' : '';
    return `<article class="show" id="show-${i}" role="tabpanel" aria-labelledby="kit-${i}"
      data-i="${i}"${i === 0 ? '' : ' hidden'}${shots.length > 1 ? ' data-swap="4200"' : ''} style="--accent:${esc(r.accent)}">
      <div class="show__plate${cover ? '' : ' show__plate--none'}"${(p && (p.coverPos || p.coverPosM)) ? ` style="${p.coverPos ? `--pos:${esc(p.coverPos)};` : ''}${p.coverPosM ? `--pos-m:${esc(p.coverPosM)}` : ''}"` : ''}>
        ${cover
          ? shots.map((src, k) => `<img src="${u(src)}" alt="${k ? '' : esc(title)}"${k ? ' aria-hidden="true"' : ''} loading="${i === 0 && !k ? 'eager' : 'lazy'}" decoding="async" class="shot${k ? '' : ' shot--on'}${fit}">`).join('')
          : `<span class="show__none">${esc(title)}</span>`}
      </div>
      <div class="show__say">
        <div class="show__head">
          <p class="show__kit">${esc(r.label)}</p>
          <h2>${esc(title)}</h2>
          ${year || tags.length ? `<p class="show__meta">${esc(year)}${year && tags.length ? ' · ' : ''}${tags.slice(0, 3).map(esc).join(' · ')}</p>` : ''}
        </div>
        <div class="show__body">
          <p class="show__line">${inline(text)}</p>
          ${r.caption ? `<p class="show__cap">${inline(r.caption)}</p>` : ''}
          <a class="show__go" href="${href}"${outside ? ' target="_blank" rel="noopener"' : ''}>Open<span class="show__go-t"> ${esc(title)}</span>${outside ? ' ↗' : ''}</a>
        </div>
      </div>
    </article>`;
  }).join('\n    ');

  return `<section class="bench" id="bench">
  <div class="bench__in">
    <div class="pile" role="tablist" aria-label="Pick up a piece of kit">
      <div class="pile__frame">
      <picture>
        ${h.pileWebp ? `<source srcset="${u(h.pileWebp)}" type="image/webp">` : ''}
        <img class="pile__img" src="${u(h.pile)}" alt="${esc(h.pileAlt || '')}" width="1100" height="1640" fetchpriority="high" decoding="async">
      </picture>
      <span class="pile__veil" aria-hidden="true"></span>
      <span class="pile__ring" aria-hidden="true"></span>
      </div>
      ${hots}
    </div>
    <div class="stage">
    ${shows}
    </div>
  </div>
</section>`;
}

export function renderHome(data) {
  const s = data.site;
  const h = s.home;
  const work = data.pages.filter(p => p.section === 'work').sort(byYear);
  const lab = data.pages.filter(p => p.section === 'lab').sort(byYear);
  const allDiaries = data.pages.filter(p => p.section === 'diaries').sort(byYear);
  const diarySection = data.sections.find(x => x.id === 'diaries');

  return [
    head(data, { title: `${s.name}, ${s.tagline} | ${s.nameHe}`, description: s.description, path: 'index.html' }),
    mast(data, '/'),
    `<main id="main">
  <div class="splat" aria-hidden="true" data-src="${u('assets/video/')}"></div>
  <div class="scrim" aria-hidden="true"></div>
  <div class="wrap">
    <section class="hello hello--split">
      <h1>${esc(h.headline)} <span class="hello__role">${esc(h.statement)}</span></h1>
      ${h.intro ? `<p class="hello__intro">${inline(h.intro)}</p>` : ''}
    </section>
  </div>

  ${renderBench(data)}

  <div class="wrap">
    <section class="band band--first">
      <div class="band__head"><h2>Works</h2><a href="${u('work')}">All ${work.length}</a></div>
      <div class="grid grid--poster">${work.map(p => tile(p)).join('\n')}</div>
    </section>

    <section class="ways">
      ${[['lab', lab.length], ['diaries', allDiaries.length]].map(([id, n]) => {
        const sec = data.sections.find(x => x.id === id);
        return `<a class="way" href="${u(sec.slug)}">
          <h2>${esc(sec.title)}</h2>
          <p>${inline(sec.intro)}</p>
          <span class="way__go">All ${n} ${esc(sec.title.toLowerCase())} →</span>
        </a>`;
      }).join('')}
    </section>

    ${h.quote ? `<figure class="sendoff">
      <blockquote>${esc(h.quote)}</blockquote>
      <figcaption>${esc(h.quoteBy || '')}</figcaption>
    </figure>` : ''}
  </div>
</main>`,
    foot(data)
  ].join('\n');
}

export function renderAboutIndex(data) {
  const s = data.site;
  const pages = data.pages.filter(p => p.section === 'about');
  return [
    head(data, { title: `Hi, I'm Oded, ${s.name}`, description: `Who is Oded Y. Strauss (${s.nameHe}): interactive storyteller and activist from Tel Aviv, B.A. in film and television and M.F.A. in digital media from Tel Aviv University.`, path: 'about/index.html' }),
    mast(data, '/about'),
    `<main id="main"><div class="wrap">
  <div class="phead">
    <h1>${esc(s.home.headline)}</h1>
    <p>${esc(s.tagline)}. Based in ${esc(s.location)}.</p>
  </div>
  <div class="facts">
    ${s.home.facts.map(([k, v]) => `<div><span class="k">${esc(k)}</span><p class="v">${esc(v)}</p></div>`).join('\n    ')}
  </div>
  <section class="band">
    <div class="band__head"><h2>Longer</h2></div>
    <div class="grid grid--2">${pages.map(p => tile(p)).join('\n')}</div>
  </section>
</div></main>`,
    foot(data)
  ].join('\n');
}

export function renderContact(data) {
  const s = data.site;
  return [
    head(data, { title: `Contact, ${s.name}`, description: `Contact ${s.name} in ${s.location} about commissions, 360 virtual tours, VR, festivals, programs and teaching. Hebrew and English.`, path: 'contact/index.html', theme: 'calm' }),
    mast(data, '/contact'),
    `<main id="main"><div class="wrap">
  <div class="phead">
    <h1>Contact</h1>
    <p>Commissions, virtual tours, festival and program inquiries, teaching, or a coffee in Tel Aviv.</p>
  </div>
  <div class="facts">
    <div><span class="k">Email</span><p class="v"><a href="mailto:${esc(s.email)}" style="color:inherit">${esc(s.email)}</a></p></div>
    <div><span class="k">Based</span><p class="v">${esc(s.location)}</p></div>
    <div><span class="k">Languages</span><p class="v">Hebrew, English</p></div>
  </div>
  <div class="article" style="padding-top:2rem">
    <div>
      <form class="form" method="POST" action="${esc(s.formEndpoint)}" data-deliver="${esc(s.formEndpoint.replace('formsubmit.co/', 'formsubmit.co/ajax/'))}" data-direct="${esc(s.email)}">
        <label>Name <input type="text" name="name" required autocomplete="name" placeholder="Your name"></label>
        <label>Email address <input type="email" name="email" required autocomplete="email" placeholder="Your email address"></label>
        <label>Message <textarea name="message" required placeholder="Your message"></textarea></label>
        <input type="hidden" name="_subject" value="A message from ${esc(s.name)}'s site">
        <input type="hidden" name="_template" value="box">
        <input type="hidden" name="_next" value="" data-next="${u('thanks')}">
        <input type="text" name="_honey" class="form__trap" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button type="submit">Send message</button>
        <p class="form__say" role="status" aria-live="polite"></p>
      </form>
    </div>
  </div>
</div></main>`,
    foot(data)
  ].join('\n');
}

export function renderThanks(data) {
  const s = data.site;
  return [
    head(data, { title: `Message sent, ${s.name}`, description: 'Thank you.', path: 'thanks/index.html' }),
    mast(data, '/contact'),
    `<main id="main"><div class="wrap"><div class="phead">
  <h1>Message sent</h1>
  <p>Thank you. <a href="${u('work')}">Back to the works</a>.</p>
</div></div></main>`,
    foot(data)
  ].join('\n');
}

export function render404(data) {
  const s = data.site;
  return [
    head(data, { title: `Not found, ${s.name}`, description: 'Page not found.', path: '404.html' }),
    mast(data, ''),
    `<main id="main"><div class="wrap"><div class="phead">
  <h1>No page at this address</h1>
  <p>It moved, or it never existed. Try the <a href="${u('work')}">works</a>, the <a href="${u('media-diaries')}">media diaries</a>, or the <a href="${u('1-hour-projects')}">1-hour projects</a>.</p>
</div></div></main>`,
    foot(data)
  ].join('\n');
}

/* ---------- non-html outputs ---------- */

function sitemap(data) {
  const s = data.site;
  const urls = ['', ...data.sections.map(x => x.slug), 'contact', ...data.pages.flatMap(p => p.blocksHe ? [p.slug, p.slug + '/he'] : [p.slug])];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...new Set(urls)].map(u => `  <url><loc>${s.origin}/${u ? u + '/' : ''}</loc></url>`).join('\n')}
</urlset>`;
}

const robots = (data) => `User-agent: *\nAllow: /\n\nSitemap: ${data.site.origin}/sitemap.xml\n`;

/* Old Adobe Portfolio slugs are preserved one-for-one, so nothing to redirect
   except the two index aliases. Add a line here whenever you rename a slug. */
/* GitHub Pages serves 404.html for anything missing and has no redirect
   engine. If a slug is ever renamed, add a small stub page here. */
const cname = (data) => data.site.origin.replace(/^https?:\/\//, '').replace(/\/$/, '') + '\n';



/* A registration mark: the thing a projectionist lines a frame up against. */


/* ---------- the build ---------- */

export function buildAll(data) {
  const out = {};
  out['index.html'] = renderHome(data);
  out['404.html'] = render404(data);
  out['contact/index.html'] = renderContact(data);
  out['thanks/index.html'] = renderThanks(data);

  for (const section of data.sections) {
    out[`${section.slug}/index.html`] = section.id === 'about'
      ? renderAboutIndex(data)
      : renderSection(data, section);
  }
  for (const page of data.pages) {
    /* Some works already exist as a finished page of their own. Those are
       served verbatim from static/raw/ rather than poured into the article
       template, the page is the work, not a write-up about it. */
    if (page.rawPage) continue;
    out[`${page.slug}/index.html`] = renderPage(data, page);
    if (page.blocksHe) out[`${page.slug}/he/index.html`] = renderPage(data, { ...page, startHe: true });
  }

  out['sitemap.xml'] = sitemap(data);
  out['robots.txt'] = robots(data);
  /* GitHub Pages: a custom domain needs CNAME in the published output, and
     .nojekyll stops Jekyll from eating folders that begin with an underscore. */
  if (data.site.customDomain) out['CNAME'] = cname(data);
  out['.nojekyll'] = '';
  return out;
}
