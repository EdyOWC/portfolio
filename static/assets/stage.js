/* The reel: binds the machine's timeline to the page scroll, and steps
   aside for anyone whose browser or settings cannot take it. */
const reel = document.getElementById('reel');
const canvas = document.getElementById('rig');
if (reel && canvas && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  import('./machine.js').then(({ buildMachine }) => {
    let m;
    try { m = buildMachine(canvas); } catch (e) { console.warn('machine: no webgl', e); return; }

    document.body.classList.add('has-rig');
    const copy = Array.prototype.slice.call(reel.querySelectorAll('.cue'));

    function size() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (w && h) m.resize(w, h);
    }
    let last = performance.now(), raf = 0, running = false;

    function tick(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const box = reel.getBoundingClientRect();
      const total = reel.offsetHeight - innerHeight;
      const t = total > 0 ? Math.max(0, Math.min(1, -box.top / total)) : 0;
      m.frame(t, dt);
      m.render();
      /* the words come forward as their stage arrives */
      copy.forEach(function (c) {
        const a = +c.dataset.from, b = +c.dataset.to;
        const on = t >= a + .012 && t < b - .012;
        c.classList.toggle('cue--on', on);
      });
      raf = running ? requestAnimationFrame(tick) : 0;
    }
    function start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(tick); } }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

    addEventListener('resize', size);
    size();

    /* only run while the reel is on screen */
    new IntersectionObserver(function (es) {
      es[0].isIntersecting ? start() : stop();
    }, { rootMargin: '120px' }).observe(reel);

    document.addEventListener('visibilitychange', function () {
      document.hidden ? stop() : start();
    });
  }).catch(function (e) { console.warn('machine: not loaded', e); });
}
