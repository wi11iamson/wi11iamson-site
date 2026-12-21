// Two small touches; the site works without them.
// 1. Reveal: each .w11-reveal part fades in as it enters view (CSS turns this off for reduced motion).
// 2. The Products menu closes on Escape or a click outside it.
(function () {
  window.w11Ready = true;
  var parts = document.querySelectorAll(".w11-reveal");
  if (!("IntersectionObserver" in window)) {
    parts.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); seen.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    parts.forEach(function (el) { seen.observe(el); });
  }
  var menus = document.querySelectorAll(".w11-menu");
  document.addEventListener("pointerdown", function (e) {
    menus.forEach(function (m) { if (m.open && !m.contains(e.target)) m.open = false; });
  });
  menus.forEach(function (m) {
    m.addEventListener("focusout", function (e) {
      if (m.open && e.relatedTarget && !m.contains(e.relatedTarget)) m.open = false;
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    menus.forEach(function (m) {
      if (!m.open) return;
      var inside = m.contains(document.activeElement);
      m.open = false;
      if (inside) m.querySelector("summary").focus();
    });
  });
})();
