// Dot morph: changes a dot field from one image to the next (DOTS.md, "Changing images").
// Plain script, no libraries, about 2 KB. Only classes change; CSS does the motion with
// transform and fill transitions, so nothing runs per frame and nothing loops.
//   data-play="story": plays the frames once, in order, when the field comes into view,
//                      and stays on the last one.
//   data-play="hover": [data-morph-frame="n"] items inside the field's section show frame n
//                      on pointer enter or tap; leaving goes back to frame 0.
// With reduced motion, a story jumps to its last frame and changes are instant (CSS).
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var css = getComputedStyle(document.documentElement);
  function ms(name, fallback) { var v = parseFloat(css.getPropertyValue(name)); return isNaN(v) ? fallback : v; }
  var HOLD = ms("--dot-morph-hold", 700), ON = ms("--dot-morph-on", 220), OFF = ms("--dot-morph-off", 150), STEP = ms("--dot-morph-step", 40);

  function show(svg, n) {
    var frames = JSON.parse(svg.getAttribute("data-frames"));
    if (n < 0 || n >= frames.length || String(n) === svg.getAttribute("data-frame")) return 0;
    var lit = {}; frames[n].forEach(function (i) { lit[i] = true; });
    var order = 0;
    Array.prototype.forEach.call(svg.querySelectorAll("circle"), function (c, i) {
      var isOn = c.classList.contains("on");
      if (lit[i] && !isOn) { c.style.setProperty("--o", order++); c.classList.remove("off"); c.classList.add("on"); }
      else if (!lit[i] && isOn) { c.style.setProperty("--o", 0); c.classList.remove("on"); c.classList.add("off"); }
    });
    svg.setAttribute("data-frame", n);
    return OFF + ON + order * STEP; // how long this change takes: dark first, then the new dots in order
  }

  function story(svg) {
    var last = JSON.parse(svg.getAttribute("data-frames")).length - 1;
    if (reduce) { show(svg, last); return; }
    var n = 1;
    (function next() {
      var took = show(svg, n);
      if (n++ < last) setTimeout(next, took + HOLD);
    })();
  }

  var fields = document.querySelectorAll(".w11-dot-morph");
  if (!fields.length) return;
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { io.unobserve(e.target); story(e.target); }
    });
  }, { threshold: 0.6 }) : null;

  Array.prototype.forEach.call(fields, function (svg) {
    if (svg.getAttribute("data-play") === "story") {
      // drawn on its last frame (so it reads without JavaScript); set back to the start
      // without motion, then play when it comes into view
      if (reduce) return;
      svg.classList.add("w11-morph-instant");
      show(svg, 0);
      svg.getBoundingClientRect();
      svg.classList.remove("w11-morph-instant");
      if (io) io.observe(svg); else story(svg);
    }
    if (svg.getAttribute("data-play") === "hover") {
      var host = svg.closest("section") || document;
      Array.prototype.forEach.call(host.querySelectorAll("[data-morph-frame]"), function (el) {
        var n = parseInt(el.getAttribute("data-morph-frame"), 10);
        // a mouse points; a touch taps (so a scroll that starts on a row doesn't flicker the field)
        el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(svg, n); });
        el.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") show(svg, 0); });
        el.addEventListener("click", function () { show(svg, svg.getAttribute("data-frame") === String(n) ? 0 : n); });
      });
    }
  });
  window.w11DotMorph = show;
})();
