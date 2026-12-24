// One small touch; the site works without it.
// Reveal: each .w11-reveal part fades in as it enters view (shown at once for reduced motion).
(function () {
  window.w11Ready = true;
  // Reveal. Visible by default: without JavaScript .w11-js is never set, and the head script takes
  // it away if this file never runs. Here every part is shown at once for reduced motion or without
  // IntersectionObserver; otherwise as it enters view, and any part already above the bottom of the
  // screen (after a jump to an anchor, or a fast scroll the observer skipped) is shown on the next
  // scroll or resize, so nothing on screen is left faded.
  var parts = [].slice.call(document.querySelectorAll(".w11-reveal"));
  function show(el) { el.classList.add("is-in"); }
  function showAll() { parts.forEach(show); parts = []; }
  try {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) showAll();
    else {
      var seen = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); seen.unobserve(e.target); } });
      }, { threshold: 0.01 });
      parts.forEach(function (el) { seen.observe(el); });
      var queued = false;
      var sweep = function () {
        queued = false;
        var bottom = window.innerHeight || document.documentElement.clientHeight;
        parts = parts.filter(function (el) {
          if (el.getBoundingClientRect().top < bottom) { show(el); seen.unobserve(el); return false; }
          return true;
        });
        if (!parts.length) { window.removeEventListener("scroll", queue); window.removeEventListener("resize", queue); }
      };
      var queue = function () { if (!queued) { queued = true; window.requestAnimationFrame(sweep); } };
      window.addEventListener("scroll", queue, { passive: true });
      window.addEventListener("resize", queue);
      window.addEventListener("hashchange", queue);
      queue();
    }
  } catch (err) { showAll(); }
})();
