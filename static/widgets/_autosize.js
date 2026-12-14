// Each widget reports its height to the page that frames it.
(function () {
  function send() {
    /* Measure the content only. documentElement.scrollHeight is at least the
       height of the frame itself, so using it makes the frame grow every time
       it is resized, and a short widget runs away to thousands of pixels. */
    var b = document.body;
    var h = b ? Math.max(b.scrollHeight, Math.ceil(b.getBoundingClientRect().height)) : 0;
    parent.postMessage({ type: 'widget-height', height: h + 24 }, '*');
  }
  window.addEventListener('load', send);
  window.addEventListener('resize', send);
  if (window.ResizeObserver) new ResizeObserver(send).observe(document.documentElement);
  setInterval(send, 1000);
})();
